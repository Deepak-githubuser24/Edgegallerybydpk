import type * as OrtTypes from "onnxruntime-web";
import {
  buildPiperInferenceParams,
  createBoundedAudioCache,
  encodePcmFloat32ToWav,
  getPiperCacheUrl,
  getPiperVoiceSpec,
  PIPER_RUNTIME_ASSETS,
  PIPER_TAMIL_VOICE_LIST,
  PIPER_TTS_CACHE_NAME,
  type PiperModelConfig,
  type PiperTamilVoiceId,
} from "../utils/piperTts";

interface PiperPhonemizeInstance {
  callMain: (args: string[]) => number;
}

type CreatePiperPhonemizeFn = (opts: {
  locateFile: (file: string) => string;
  print?: (line: string) => void;
  printErr?: (line: string) => void;
}) => Promise<PiperPhonemizeInstance>;

declare global {
  interface Window {
    createPiperPhonemize?: CreatePiperPhonemizeFn;
  }
}

export interface PiperCacheStatus {
  runtimeReady: boolean;
  voices: Record<PiperTamilVoiceId, boolean>;
}

const RUNTIME_CACHE_KEYS = {
  phonemizeWasm: "runtime-piper-phonemize.wasm",
  phonemizeData: "runtime-piper-phonemize.data",
  ortWasm: "runtime-ort-wasm-simd-threaded.wasm",
} as const;

let phonemizeScriptPromise: Promise<CreatePiperPhonemizeFn> | null = null;
let cachedPhonemizeWasmUrl: string | null = null;
let cachedPhonemizeDataUrl: string | null = null;
let activePhonemizeMod: PiperPhonemizeInstance | null = null;
let activePhonemizeLines: string[] = [];
let activePhonemizeStderr = "";
let ortModulePromise: Promise<typeof OrtTypes> | null = null;
let activeSession: OrtTypes.InferenceSession | null = null;
let activeSessionVoiceId: PiperTamilVoiceId | null = null;
let activeSessionConfig: PiperModelConfig | null = null;
let inferChain: Promise<void> = Promise.resolve();
const wavCache = createBoundedAudioCache<Blob>(20);

function runInferExclusive<T>(fn: () => Promise<T>): Promise<T> {
  const next = inferChain.then(fn, fn);
  inferChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function voiceOnnxCacheKey(voiceId: PiperTamilVoiceId): string {
  return `${getPiperVoiceSpec(voiceId).modelKey}.onnx`;
}

function voiceConfigCacheKey(voiceId: PiperTamilVoiceId): string {
  return `${getPiperVoiceSpec(voiceId).modelKey}.onnx.json`;
}

export async function getPiperCacheStatus(): Promise<PiperCacheStatus> {
  const status: PiperCacheStatus = {
    runtimeReady: false,
    voices: { valluvar: false, hemalatha: false },
  };
  if (typeof caches === "undefined") return status;

  try {
    const cache = await caches.open(PIPER_TTS_CACHE_NAME);
    const [pw, pd, ow] = await Promise.all([
      cache.match(getPiperCacheUrl(RUNTIME_CACHE_KEYS.phonemizeWasm)),
      cache.match(getPiperCacheUrl(RUNTIME_CACHE_KEYS.phonemizeData)),
      cache.match(getPiperCacheUrl(RUNTIME_CACHE_KEYS.ortWasm)),
    ]);
    status.runtimeReady = Boolean(pw && pd && ow);

    for (const voice of PIPER_TAMIL_VOICE_LIST) {
      const [onnxHit, cfgHit] = await Promise.all([
        cache.match(getPiperCacheUrl(voiceOnnxCacheKey(voice.id))),
        cache.match(getPiperCacheUrl(voiceConfigCacheKey(voice.id))),
      ]);
      status.voices[voice.id] = Boolean(onnxHit && cfgHit);
    }
  } catch {
    // Ignore cache inspection errors on restricted contexts
  }
  return status;
}

async function fetchWithProgress(
  url: string,
  expectedBytes: number,
  label: string,
  progressStart: number,
  progressEnd: number,
  onProgress?: (progress: number, statusText: string) => void,
): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${label} (HTTP ${res.status}).`);
  }

  const contentLen = res.headers.get("content-length");
  const total = contentLen ? Number(contentLen) : expectedBytes;
  const reader = res.body?.getReader();

  if (!reader) {
    const buf = new Uint8Array(await res.arrayBuffer());
    onProgress?.(progressEnd, `${label} downloaded.`);
    return buf;
  }

  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      const frac = total > 0 ? Math.min(1, received / total) : 0.5;
      const pct = progressStart + (progressEnd - progressStart) * frac;
      onProgress?.(
        pct,
        `${label}: ${(received / 1048576).toFixed(1)} / ${(Math.max(total, received) / 1048576).toFixed(1)} MB`,
      );
    }
  }

  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export async function downloadPiperTamilVoice(
  voiceId: PiperTamilVoiceId,
  onProgress?: (progress: number, statusText: string) => void,
): Promise<void> {
  if (typeof caches === "undefined") {
    throw new Error("Offline Cache Storage is unavailable in this browser.");
  }

  const spec = getPiperVoiceSpec(voiceId);
  const cache = await caches.open(PIPER_TTS_CACHE_NAME);

  // 1. Cache local Piper phonemizer + ONNX Runtime WASM assets for full Airplane Mode support.
  const ensureRuntimeAsset = async (
    cacheKey: string,
    url: string,
    expectedBytes: number,
    mimeType: string,
    label: string,
    start: number,
    end: number,
  ) => {
    const hit = await cache.match(getPiperCacheUrl(cacheKey));
    if (hit) {
      onProgress?.(end, `${label} ready.`);
      return;
    }
    const bytes = await fetchWithProgress(url, expectedBytes, label, start, end, onProgress);
    await cache.put(
      getPiperCacheUrl(cacheKey),
      new Response(bytes.buffer as ArrayBuffer, {
        headers: {
          "Content-Type": mimeType,
          "Content-Length": String(bytes.byteLength),
        },
      }),
    );
  };

  await ensureRuntimeAsset(
    RUNTIME_CACHE_KEYS.phonemizeWasm,
    PIPER_RUNTIME_ASSETS.phonemizeWasm,
    635212,
    "application/wasm",
    "Preparing Tamil phonemizer",
    0.0,
    0.03,
  );
  await ensureRuntimeAsset(
    RUNTIME_CACHE_KEYS.phonemizeData,
    PIPER_RUNTIME_ASSETS.phonemizeData,
    18077249,
    "application/octet-stream",
    "Caching Tamil speech dictionary",
    0.03,
    0.16,
  );
  await ensureRuntimeAsset(
    RUNTIME_CACHE_KEYS.ortWasm,
    PIPER_RUNTIME_ASSETS.ortWasm,
    15000000,
    "application/wasm",
    "Caching speech runtime",
    0.16,
    0.28,
  );

  // 2. Download voice config JSON
  onProgress?.(0.29, `Downloading ${spec.label} config...`);
  const cfgRes = await fetch(spec.configUrl);
  if (!cfgRes.ok) {
    throw new Error(`Failed to download ${spec.label} voice config (HTTP ${cfgRes.status}).`);
  }
  const cfgText = await cfgRes.text();
  // Validate JSON before storing
  JSON.parse(cfgText);
  await cache.put(
    getPiperCacheUrl(voiceConfigCacheKey(voiceId)),
    new Response(cfgText, {
      headers: { "Content-Type": "application/json" },
    }),
  );

  // 3. Download neural ONNX voice model (60.6 MB)
  const modelBytes = await fetchWithProgress(
    spec.onnxUrl,
    spec.sizeBytes,
    `Downloading ${spec.label} (${spec.sizeLabel})`,
    0.3,
    0.97,
    onProgress,
  );
  if (modelBytes.byteLength < 10 * 1024 * 1024) {
    throw new Error(`${spec.label} download looks incomplete (${modelBytes.byteLength} bytes).`);
  }

  onProgress?.(0.98, `Saving ${spec.label} for offline use...`);
  await cache.put(
    getPiperCacheUrl(voiceOnnxCacheKey(voiceId)),
    new Response(modelBytes.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(modelBytes.byteLength),
      },
    }),
  );

  void navigator.storage?.persist?.().catch(() => {});
  onProgress?.(1, `${spec.label} Tamil voice ready offline.`);
}

export async function removePiperTamilVoice(voiceId: PiperTamilVoiceId): Promise<void> {
  if (activeSessionVoiceId === voiceId) {
    await disposePiperSession();
  }
  if (typeof caches === "undefined") return;
  const cache = await caches.open(PIPER_TTS_CACHE_NAME);
  await Promise.all([
    cache.delete(getPiperCacheUrl(voiceOnnxCacheKey(voiceId))),
    cache.delete(getPiperCacheUrl(voiceConfigCacheKey(voiceId))),
  ]);

  const remaining = await getPiperCacheStatus();
  const anyVoiceLeft = PIPER_TAMIL_VOICE_LIST.some((v) => remaining.voices[v.id]);
  if (!anyVoiceLeft) {
    await Promise.all([
      cache.delete(getPiperCacheUrl(RUNTIME_CACHE_KEYS.phonemizeWasm)),
      cache.delete(getPiperCacheUrl(RUNTIME_CACHE_KEYS.phonemizeData)),
      cache.delete(getPiperCacheUrl(RUNTIME_CACHE_KEYS.ortWasm)),
    ]);
    if (cachedPhonemizeWasmUrl) {
      URL.revokeObjectURL(cachedPhonemizeWasmUrl);
      cachedPhonemizeWasmUrl = null;
    }
    if (cachedPhonemizeDataUrl) {
      URL.revokeObjectURL(cachedPhonemizeDataUrl);
      cachedPhonemizeDataUrl = null;
    }
  }
}

export async function disposePiperSession(): Promise<void> {
  const s = activeSession;
  activeSession = null;
  activeSessionVoiceId = null;
  activeSessionConfig = null;
  activePhonemizeMod = null;
  activePhonemizeLines = [];
  activePhonemizeStderr = "";
  wavCache.clear();
  if (s) {
    try {
      await s.release();
    } catch {
      // Ignore cleanup errors
    }
  }
}

function loadPhonemizeFactory(): Promise<CreatePiperPhonemizeFn> {
  if (window.createPiperPhonemize) {
    return Promise.resolve(window.createPiperPhonemize);
  }
  if (phonemizeScriptPromise) return phonemizeScriptPromise;

  phonemizeScriptPromise = new Promise<CreatePiperPhonemizeFn>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PIPER_RUNTIME_ASSETS.phonemizeJs;
    script.async = true;
    script.onload = () => {
      if (typeof window.createPiperPhonemize === "function") {
        resolve(window.createPiperPhonemize);
      } else {
        phonemizeScriptPromise = null;
        reject(new Error("Piper phonemizer script loaded without createPiperPhonemize."));
      }
    };
    script.onerror = () => {
      phonemizeScriptPromise = null;
      reject(new Error("Could not load offline Piper phonemizer script."));
    };
    document.head.appendChild(script);
  });

  return phonemizeScriptPromise;
}

async function getCachedAssetBlobUrl(
  cacheKey: string,
  fallbackUrl: string,
  mimeType: string,
): Promise<string> {
  if (typeof caches !== "undefined") {
    const cache = await caches.open(PIPER_TTS_CACHE_NAME);
    const hit = await cache.match(getPiperCacheUrl(cacheKey));
    if (hit) {
      const buf = await hit.arrayBuffer();
      return URL.createObjectURL(new Blob([buf], { type: mimeType }));
    }
  }
  return fallbackUrl;
}

async function ensurePhonemizeInstance(): Promise<PiperPhonemizeInstance> {
  if (activePhonemizeMod) return activePhonemizeMod;

  const createPhonemize = await loadPhonemizeFactory();

  if (!cachedPhonemizeWasmUrl) {
    cachedPhonemizeWasmUrl = await getCachedAssetBlobUrl(
      RUNTIME_CACHE_KEYS.phonemizeWasm,
      PIPER_RUNTIME_ASSETS.phonemizeWasm,
      "application/wasm",
    );
  }
  if (!cachedPhonemizeDataUrl) {
    cachedPhonemizeDataUrl = await getCachedAssetBlobUrl(
      RUNTIME_CACHE_KEYS.phonemizeData,
      PIPER_RUNTIME_ASSETS.phonemizeData,
      "application/octet-stream",
    );
  }

  const wasmUrl = cachedPhonemizeWasmUrl;
  const dataUrl = cachedPhonemizeDataUrl;
  const mod = await createPhonemize({
    locateFile: (file: string) => {
      if (file.endsWith(".wasm")) return wasmUrl;
      if (file.endsWith(".data")) return dataUrl;
      return file;
    },
    print: (line: string) => {
      if (line && line.trim()) activePhonemizeLines.push(line.trim());
    },
    printErr: (line: string) => {
      if (line && line.trim()) activePhonemizeStderr = line.trim();
    },
  });
  activePhonemizeMod = mod;
  return mod;
}

async function phonemizeTamilText(text: string, espeakVoice = "ta"): Promise<number[]> {
  const mod = await ensurePhonemizeInstance();
  const input = JSON.stringify([{ text: text.trim() }]);
  activePhonemizeLines = [];
  activePhonemizeStderr = "";

  try {
    mod.callMain([
      "-l",
      espeakVoice,
      "--input",
      input,
      "--espeak_data",
      "/espeak-ng-data",
    ]);
  } catch (err) {
    // Reset cached WASM instance if callMain ever throws so next attempt recovers cleanly
    activePhonemizeMod = null;
    throw err;
  }

  const ids: number[] = [];
  for (const line of activePhonemizeLines) {
    try {
      const parsed = JSON.parse(line) as { phoneme_ids?: number[] };
      if (Array.isArray(parsed.phoneme_ids)) {
        ids.push(...parsed.phoneme_ids);
      }
    } catch {
      // Ignore non-JSON log lines
    }
  }

  if (ids.length === 0) {
    throw new Error(activePhonemizeStderr || "Piper phonemizer produced no Tamil phoneme IDs.");
  }
  return ids;
}

async function getOrtModule(): Promise<typeof OrtTypes> {
  if (ortModulePromise) return ortModulePromise;

  ortModulePromise = (async () => {
    const ort = (await import("onnxruntime-web/wasm")) as unknown as typeof OrtTypes;
    // Scale up to 4 WASM threads when crossOriginIsolated (COOP/COEP), otherwise safe single-thread.
    const isolated = typeof globalThis !== "undefined" && globalThis.crossOriginIsolated;
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2;
    ort.env.wasm.numThreads = isolated ? Math.max(1, Math.min(4, cores)) : 1;
    ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = "/piper/";

    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(PIPER_TTS_CACHE_NAME);
        const hit = await cache.match(getPiperCacheUrl(RUNTIME_CACHE_KEYS.ortWasm));
        if (hit) {
          ort.env.wasm.wasmBinary = await hit.arrayBuffer();
        }
      } catch {
        // Fallback to /piper/ URL if Cache read fails
      }
    }
    return ort;
  })().catch((err) => {
    ortModulePromise = null;
    throw err;
  });

  return ortModulePromise;
}

async function ensureVoiceSession(
  voiceId: PiperTamilVoiceId,
  onStatus?: (message: string) => void,
): Promise<{ ort: typeof OrtTypes; session: OrtTypes.InferenceSession; config: PiperModelConfig }> {
  const ort = await getOrtModule();
  if (activeSession && activeSessionVoiceId === voiceId && activeSessionConfig) {
    return { ort, session: activeSession, config: activeSessionConfig };
  }

  await disposePiperSession();

  if (typeof caches === "undefined") {
    throw new Error("Offline Cache Storage is unavailable.");
  }
  const spec = getPiperVoiceSpec(voiceId);
  onStatus?.(`Loading offline ${spec.label} Tamil voice...`);

  const cache = await caches.open(PIPER_TTS_CACHE_NAME);
  const [onnxRes, cfgRes] = await Promise.all([
    cache.match(getPiperCacheUrl(voiceOnnxCacheKey(voiceId))),
    cache.match(getPiperCacheUrl(voiceConfigCacheKey(voiceId))),
  ]);
  if (!onnxRes || !cfgRes) {
    throw new Error(`${spec.label} (${spec.sizeLabel}) isn't downloaded yet.`);
  }

  const [modelBuf, config] = await Promise.all([
    onnxRes.arrayBuffer(),
    cfgRes.json() as Promise<PiperModelConfig>,
  ]);

  const session = await ort.InferenceSession.create(modelBuf, {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "all",
  });

  activeSession = session;
  activeSessionVoiceId = voiceId;
  activeSessionConfig = config;
  return { ort, session, config };
}

export async function synthesizeWithPiper(
  text: string,
  voiceId: PiperTamilVoiceId = "valluvar",
  opts?: {
    speed?: number;
    onStatus?: (message: string) => void;
  },
): Promise<Blob> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Cannot synthesize empty text.");
  }

  const safeSpeed = Number.isFinite(opts?.speed) ? Number(opts?.speed) : 1.0;
  const cacheKey = `${voiceId}|${safeSpeed.toFixed(2)}|${trimmed}`;
  const cached = wavCache.get(cacheKey);
  if (cached) return cached;

  return runInferExclusive(async () => {
    const cachedAgain = wavCache.get(cacheKey);
    if (cachedAgain) return cachedAgain;

    const { ort, session, config } = await ensureVoiceSession(voiceId, opts?.onStatus);
    opts?.onStatus?.("Synthesizing Tamil voice offline...");

    const phonemeIds = await phonemizeTamilText(trimmed, config.espeak?.voice || "ta");
    const params = buildPiperInferenceParams(phonemeIds, config, safeSpeed);

    const feeds: Record<string, OrtTypes.Tensor> = {
      input: new ort.Tensor("int64", params.inputData, [1, phonemeIds.length]),
      input_lengths: new ort.Tensor("int64", params.inputLengths, [1]),
      scales: new ort.Tensor("float32", params.scales, [3]),
    };
    if (params.hasSpeakers) {
      feeds.sid = new ort.Tensor("int64", BigInt64Array.from([0n]), [1]);
    }

    const outputs = await session.run(feeds);
    const audioTensor = outputs.output ?? Object.values(outputs)[0];
    if (!audioTensor?.data) {
      throw new Error("Piper voice model returned no audio samples.");
    }

    const pcm =
      audioTensor.data instanceof Float32Array
        ? audioTensor.data
        : Float32Array.from(audioTensor.data as ArrayLike<number>);
    const wavBuf = encodePcmFloat32ToWav(pcm, params.sampleRate);
    const blob = new Blob([wavBuf], { type: "audio/wav" });
    wavCache.set(cacheKey, blob);
    return blob;
  });
}
