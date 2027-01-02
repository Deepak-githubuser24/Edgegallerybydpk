import type { ChatLanguage } from "../types/gallery";
import {
  buildTinyAsrTranscript,
  getTinyAsrPackForLanguage,
  isGzipBuffer,
  TINYASR_CACHE_NAME,
  TINYASR_PACKS,
  type TinyAsrEvent,
  type TinyAsrWord,
} from "../utils/tinyAsr";

export interface TinyAsrLiveSession {
  stop: () => Promise<string>;
}

export interface TinyAsrLiveCallbacks {
  onStatus?: (message: string) => void;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError?: (error: Error) => void;
}

interface WorkerWaiter {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
}

let worker: Worker | null = null;
let workerReadyPromise: Promise<Worker> | null = null;
const loadedModels = new Set<string>();
const pendingWaiters: {
  loaded?: Record<string, WorkerWaiter[]>;
  started?: WorkerWaiter[];
  stopped?: WorkerWaiter[];
} = {};

let activeEventHandler: ((ev: TinyAsrEvent[]) => void) | null = null;
let activeErrorHandler: ((err: Error) => void) | null = null;

async function gunzipBuffer(buf: ArrayBuffer): Promise<ArrayBuffer> {
  if (!isGzipBuffer(buf)) return buf;
  if (typeof DecompressionStream !== "function") {
    throw new Error("Your browser does not support gzip decompression required by TinyASR.");
  }
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}

async function fetchBestWasm(): Promise<ArrayBuffer> {
  const tryFetch = async (url: string): Promise<ArrayBuffer | null> => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  };
  const relaxed = await tryFetch("/tinyasr/tinyasr-relaxed.wasm");
  if (relaxed && WebAssembly.validate(relaxed)) {
    return relaxed;
  }
  const plain = await tryFetch("/tinyasr/tinyasr.wasm");
  if (!plain) {
    throw new Error("Could not load TinyASR WebAssembly runtime (/tinyasr/tinyasr.wasm).");
  }
  return plain;
}

function getCacheUrl(file: string): string {
  return `/__tinyasr_cache__/${file}`;
}

export async function getTinyAsrCachedMap(): Promise<Record<ChatLanguage, boolean>> {
  const result: Record<ChatLanguage, boolean> = { en: false, ta: false };
  if (typeof caches === "undefined") return result;
  try {
    const cache = await caches.open(TINYASR_CACHE_NAME);
    for (const lang of Object.keys(TINYASR_PACKS) as ChatLanguage[]) {
      const pack = TINYASR_PACKS[lang];
      const hit = await cache.match(getCacheUrl(pack.file));
      result[lang] = Boolean(hit);
    }
  } catch {
    // Ignore storage inspection failures
  }
  return result;
}

export async function downloadTinyAsrPack(
  language: ChatLanguage,
  onProgress?: (progress: number, statusText: string) => void,
): Promise<void> {
  const pack = getTinyAsrPackForLanguage(language);
  onProgress?.(0, `Connecting to Hugging Face for ${pack.label}...`);
  const res = await fetch(pack.url);
  if (!res.ok) {
    throw new Error(`Failed to download ${pack.label} (HTTP ${res.status}).`);
  }

  const contentLengthHeader = res.headers.get("content-length");
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : pack.sizeBytes;
  const reader = res.body?.getReader();
  let finalBytes: Uint8Array;

  if (reader) {
    const chunks: Uint8Array[] = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        const pct = totalBytes > 0 ? Math.min(0.96, received / totalBytes) : 0.5;
        onProgress?.(
          pct,
          `Downloading ${pack.label}: ${(received / 1048576).toFixed(1)} / ${(totalBytes / 1048576).toFixed(1)} MB`,
        );
      }
    }
    finalBytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      finalBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
  } else {
    const raw = await res.arrayBuffer();
    finalBytes = new Uint8Array(raw);
  }

  if (finalBytes.byteLength < 1024 * 1024) {
    throw new Error(`${pack.label} download looks incomplete (${finalBytes.byteLength} bytes).`);
  }

  onProgress?.(0.98, `Saving ${pack.label} for offline use...`);
  const cache = await caches.open(TINYASR_CACHE_NAME);
  await cache.put(
    getCacheUrl(pack.file),
    new Response(finalBytes.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/gzip",
        "Content-Length": String(finalBytes.byteLength),
      },
    }),
  );
  // Request persistent storage so Android doesn't evict the offline pack.
  void navigator.storage?.persist?.().catch(() => {});
  onProgress?.(1, `${pack.label} ready offline.`);
}

export async function removeTinyAsrPack(language: ChatLanguage): Promise<void> {
  const pack = getTinyAsrPackForLanguage(language);
  if (typeof caches !== "undefined") {
    const cache = await caches.open(TINYASR_CACHE_NAME);
    await cache.delete(getCacheUrl(pack.file));
  }
}

async function readCachedPackUnzipped(language: ChatLanguage): Promise<ArrayBuffer> {
  const pack = getTinyAsrPackForLanguage(language);
  const cache = await caches.open(TINYASR_CACHE_NAME);
  const res = await cache.match(getCacheUrl(pack.file));
  if (!res) {
    throw new Error(`${pack.label} (${pack.sizeLabel}) isn't downloaded yet.`);
  }
  const gzBuf = await res.arrayBuffer();
  return gunzipBuffer(gzBuf);
}

function rejectAllWaiters(err: Error): void {
  for (const key of Object.keys(pendingWaiters.loaded ?? {})) {
    for (const w of pendingWaiters.loaded?.[key] ?? []) w.reject(err);
  }
  pendingWaiters.loaded = {};
  for (const w of pendingWaiters.started ?? []) w.reject(err);
  pendingWaiters.started = [];
  for (const w of pendingWaiters.stopped ?? []) w.reject(err);
  pendingWaiters.stopped = [];
}

async function ensureWorkerReady(): Promise<Worker> {
  if (worker && workerReadyPromise) {
    return workerReadyPromise;
  }

  workerReadyPromise = (async () => {
    const [wasm, vadRes] = await Promise.all([
      fetchBestWasm(),
      fetch("/tinyasr/silero_vad.onnx"),
    ]);
    if (!vadRes.ok) {
      throw new Error("Could not load TinyASR VAD asset (/tinyasr/silero_vad.onnx).");
    }
    const vad = await vadRes.arrayBuffer();

    const w = new Worker("/tinyasr/tinyasr-worker.js");
    worker = w;

    await new Promise<void>((resolve, reject) => {
      const onInitMessage = (ev: MessageEvent) => {
        const msg = ev.data as { type: string; text?: string };
        if (msg.type === "ready") {
          w.removeEventListener("message", onInitMessage);
          resolve();
        } else if (msg.type === "error") {
          w.removeEventListener("message", onInitMessage);
          reject(new Error(msg.text || "TinyASR failed to initialize."));
        }
      };
      const onInitError = (ev: ErrorEvent) => {
        w.removeEventListener("message", onInitMessage);
        w.removeEventListener("error", onInitError);
        reject(new Error(ev.message || "TinyASR worker crashed during startup."));
      };
      w.addEventListener("message", onInitMessage);
      w.addEventListener("error", onInitError);
      w.postMessage({ type: "init", wasm, vad }, [wasm, vad]);
    });

    w.addEventListener("error", (ev: ErrorEvent) => {
      const err = new Error(ev.message || "TinyASR worker encountered a runtime error.");
      rejectAllWaiters(err);
      activeErrorHandler?.(err);
    });

    w.addEventListener("message", (ev: MessageEvent) => {
      const msg = ev.data as {
        type: string;
        file?: string;
        ev?: TinyAsrEvent[];
        text?: string;
      };
      if (msg.type === "loaded" && msg.file) {
        loadedModels.add(msg.file);
        const list = pendingWaiters.loaded?.[msg.file] ?? [];
        delete pendingWaiters.loaded?.[msg.file];
        for (const item of list) item.resolve(true);
      } else if (msg.type === "started") {
        const list = pendingWaiters.started ?? [];
        pendingWaiters.started = [];
        for (const item of list) item.resolve(true);
      } else if (msg.type === "stopped") {
        const list = pendingWaiters.stopped ?? [];
        pendingWaiters.stopped = [];
        for (const item of list) item.resolve(true);
      } else if (msg.type === "events" && msg.ev) {
        activeEventHandler?.(msg.ev);
      } else if (msg.type === "error") {
        const err = new Error(msg.text || "TinyASR transcription error.");
        rejectAllWaiters(err);
        activeErrorHandler?.(err);
      }
    });

    return w;
  })().catch((err) => {
    worker?.terminate();
    worker = null;
    workerReadyPromise = null;
    loadedModels.clear();
    throw err;
  });

  return workerReadyPromise;
}

async function ensureModelLoaded(language: ChatLanguage): Promise<Worker> {
  const pack = getTinyAsrPackForLanguage(language);
  const w = await ensureWorkerReady();
  if (loadedModels.has(pack.file)) return w;

  const modelBuf = await readCachedPackUnzipped(language);
  await new Promise<void>((resolve, reject) => {
    pendingWaiters.loaded = pendingWaiters.loaded ?? {};
    pendingWaiters.loaded[pack.file] = pendingWaiters.loaded[pack.file] ?? [];
    pendingWaiters.loaded[pack.file].push({
      resolve: () => resolve(),
      reject,
    });
    w.postMessage({ type: "model", file: pack.file, buf: modelBuf }, [modelBuf]);
  });
  return w;
}

async function openMic16kHz(onChunk: (samples: Float32Array) => void): Promise<{
  close: () => void;
}> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  const ctx = new AudioContext();
  let workletUrl: string | null = null;
  let workletNode: AudioWorkletNode | null = null;
  let processor: ScriptProcessorNode | null = null;
  let silentGain: GainNode | null = null;
  const source = ctx.createMediaStreamSource(stream);

  const cleanup = () => {
    try {
      source.disconnect();
    } catch {
      // ignore
    }
    try {
      if (workletNode) {
        workletNode.port.onmessage = null;
        workletNode.disconnect();
        workletNode = null;
      }
    } catch {
      // ignore
    }
    try {
      processor?.disconnect();
    } catch {
      // ignore
    }
    try {
      silentGain?.disconnect();
    } catch {
      // ignore
    }
    stream.getTracks().forEach((t) => t.stop());
    if (workletUrl) {
      URL.revokeObjectURL(workletUrl);
      workletUrl = null;
    }
    void ctx.close().catch(() => {});
  };

  try {
    if (ctx.audioWorklet) {
      const procCode = `
        class TinyAsrResampler extends AudioWorkletProcessor {
          constructor() {
            super();
            this.r = sampleRate / 16000;
            this.t = 0;
            this.p = 0;
            this.q = 0;
            this.out = [];
          }
          process(inputs) {
            const ch = inputs[0] && inputs[0][0];
            if (!ch) return true;
            const r = this.r, n = ch.length;
            const smooth = new Float32Array(n);
            for (let j = 0; j < n; j++) {
              const a = j > 0 ? ch[j - 1] : this.p;
              const b = ch[j];
              const d = j + 1 < n ? ch[j + 1] : ch[j];
              smooth[j] = r >= 2 ? (a + b + d) / 3 : b;
            }
            let t = this.t;
            while (t < n - 1) {
              const k = Math.floor(t);
              const frac = t - k;
              const a = k < 0 ? this.q : smooth[k];
              this.out.push(a + (smooth[k + 1] - a) * frac);
              t += r;
            }
            this.t = t - n;
            this.p = ch[n - 1];
            this.q = smooth[n - 1];
            if (this.out.length >= 640) {
              const chunk = Float32Array.from(this.out);
              this.out = [];
              this.port.postMessage(chunk, [chunk.buffer]);
            }
            return true;
          }
        }
        registerProcessor("tinyasr-resampler", TinyAsrResampler);
      `;
      workletUrl = URL.createObjectURL(new Blob([procCode], { type: "text/javascript" }));
      await ctx.audioWorklet.addModule(workletUrl);
      const node = new AudioWorkletNode(ctx, "tinyasr-resampler");
      workletNode = node;
      node.port.onmessage = (ev: MessageEvent<Float32Array>) => onChunk(ev.data);
      source.connect(node);
    } else {
      throw new Error("AudioWorklet unavailable");
    }
  } catch {
    // Fallback for older mobile WebViews: ScriptProcessorNode linear resampling to 16 kHz.
    // Route through a zero-gain node so raw mic audio never plays back out the speakers.
    const ratio = ctx.sampleRate / 16000;
    let t = 0;
    let out: number[] = [];
    processor = ctx.createScriptProcessor(2048, 1, 1);
    processor.onaudioprocess = (ev) => {
      const ch = ev.inputBuffer.getChannelData(0);
      const n = ch.length;
      while (t < n - 1) {
        const k = Math.floor(t);
        const frac = t - k;
        out.push(ch[k] + (ch[k + 1] - ch[k]) * frac);
        t += ratio;
      }
      t -= n;
      if (out.length >= 640) {
        onChunk(Float32Array.from(out));
        out = [];
      }
    };
    silentGain = ctx.createGain();
    silentGain.gain.value = 0;
    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(ctx.destination);
  }

  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  return { close: cleanup };
}

export async function startTinyAsrLiveSession(
  language: ChatLanguage,
  callbacks: TinyAsrLiveCallbacks,
): Promise<TinyAsrLiveSession> {
  const pack = getTinyAsrPackForLanguage(language);
  callbacks.onStatus?.(`Loading TinyASR (${pack.label})...`);
  const w = await ensureModelLoaded(language);

  const committed: TinyAsrWord[] = [];
  let openWords: TinyAsrWord[] = [];
  let tailWords: TinyAsrWord[] = [];
  let stopped = false;

  const emitTranscript = (isFinal: boolean) => {
    const text = buildTinyAsrTranscript(committed, openWords, tailWords);
    if (text || isFinal) {
      callbacks.onTranscript(text, isFinal);
    }
  };

  activeEventHandler = (events: TinyAsrEvent[]) => {
    for (const ev of events) {
      if (ev.type === "commit" && ev.words) {
        committed.push(...ev.words);
        openWords = [];
        tailWords = [];
      } else if (ev.type === "replace" && ev.words) {
        committed.splice(0, committed.length, ...ev.words);
        openWords = [];
        tailWords = [];
      } else if (ev.type === "partial") {
        openWords = ev.open ?? [];
        tailWords = ev.tail ?? [];
      }
    }
    emitTranscript(false);
  };

  activeErrorHandler = (err: Error) => {
    callbacks.onError?.(err);
  };

  await new Promise<void>((resolve, reject) => {
    pendingWaiters.started = pendingWaiters.started ?? [];
    pendingWaiters.started.push({ resolve: () => resolve(), reject });
    w.postMessage({ type: "start", file: pack.file, lang: pack.langCode });
  });

  let mic: { close: () => void };
  try {
    mic = await openMic16kHz((chunk) => {
      if (!stopped) {
        w.postMessage({ type: "audio", x: chunk }, [chunk.buffer]);
      }
    });
  } catch (err) {
    w.postMessage({ type: "stop" });
    activeEventHandler = null;
    activeErrorHandler = null;
    throw err;
  }

  callbacks.onStatus?.(`TinyASR listening (${pack.langCode === "ta" ? "தமிழ்" : "EN"})...`);

  return {
    stop: async () => {
      if (stopped) {
        return buildTinyAsrTranscript(committed, openWords, tailWords);
      }
      stopped = true;
      mic.close();
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => resolve(), 2500);
        pendingWaiters.stopped = pendingWaiters.stopped ?? [];
        pendingWaiters.stopped.push({
          resolve: () => {
            clearTimeout(timeout);
            resolve();
          },
          reject: () => {
            clearTimeout(timeout);
            resolve();
          },
        });
        w.postMessage({ type: "stop" });
      });
      const finalText = buildTinyAsrTranscript(committed, openWords, tailWords);
      emitTranscript(true);
      activeEventHandler = null;
      activeErrorHandler = null;
      return finalText;
    },
  };
}
