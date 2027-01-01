// Self-contained Web Worker for Telegram TinyASR (Apache 2.0) running single-thread
// SIMD128 WebAssembly. Works reliably on mobile Chrome and inside iframes without
// requiring SharedArrayBuffer / crossOriginIsolated headers.

let MEM = null;
let x = null;
let vad = null;
let S = 0;
let M = 0;
const models = {};
const BEAM = 1; // Greedy full-context pass (faster in WASM with low RAM)

const mem = () => new Uint8Array(MEM.buffer);

function readCStr(ptr) {
  if (!ptr) return null;
  const bytes = mem();
  let end = ptr;
  while (bytes[end]) end++;
  return new TextDecoder().decode(bytes.subarray(ptr, end));
}

function putBytes(bytes) {
  const ptr = x.tinyasr_alloc(bytes.length);
  mem().set(bytes, ptr);
  return [ptr, bytes.length];
}

function putCStr(text) {
  return putBytes(new TextEncoder().encode((text || "") + "\0"));
}

function freeBuf(pair) {
  x.tinyasr_dealloc(pair[0], pair[1]);
}

function withPcm(samples, fn) {
  const ptr = x.tinyasr_alloc(samples.length * 4);
  new Float32Array(MEM.buffer, ptr, samples.length).set(samples);
  try {
    return fn(ptr);
  } finally {
    x.tinyasr_dealloc(ptr, samples.length * 4);
  }
}

function loadModel(file, buf) {
  if (models[file]) return;
  const modelBuf = putBytes(new Uint8Array(buf));
  const vadBuf = putBytes(vad);
  const errPtr = x.tinyasr_alloc(256);
  mem()[errPtr] = 0;
  const m = x.tinyasr_load(modelBuf[0], modelBuf[1], vadBuf[0], vadBuf[1], errPtr, 256);
  freeBuf(modelBuf);
  freeBuf(vadBuf);
  const errMsg = readCStr(errPtr);
  x.tinyasr_dealloc(errPtr, 256);
  if (!m) {
    throw new Error(errMsg || "Could not load TinyASR model " + file);
  }
  models[file] = m;
}

function createSession(lang) {
  const langBuf = putCStr(lang);
  const errPtr = x.tinyasr_alloc(512);
  mem()[errPtr] = 0;
  const s = x.tinyasr_session_new(M, langBuf[0], x.tinyasr_clock(), BEAM, 0, errPtr, 512);
  const errMsg = readCStr(errPtr);
  freeBuf(langBuf);
  x.tinyasr_dealloc(errPtr, 512);
  if (!s) {
    throw new Error(errMsg || "Could not start TinyASR session for " + lang);
  }
  return s;
}

function finishSession() {
  if (!S) return [];
  const raw = readCStr(x.tinyasr_session_finish(S));
  x.tinyasr_session_free(S);
  S = 0;
  return raw ? JSON.parse(raw) : [];
}

self.onmessage = async (ev) => {
  const msg = ev.data;
  try {
    if (msg.type === "init") {
      vad = new Uint8Array(msg.vad);
      const mod = new WebAssembly.Module(msg.wasm);
      const inst = new WebAssembly.Instance(mod, {
        env: { now: () => performance.now() / 1000 },
      });
      x = inst.exports;
      MEM = x.memory;
      self.postMessage({ type: "ready" });
    } else if (msg.type === "model") {
      const start = performance.now();
      loadModel(msg.file, msg.buf);
      self.postMessage({
        type: "loaded",
        file: msg.file,
        ms: Math.round(performance.now() - start),
      });
    } else if (msg.type === "start") {
      const prev = finishSession();
      if (prev.length) {
        self.postMessage({ type: "events", ev: prev });
      }
      M = models[msg.file];
      if (!M) {
        throw new Error("TinyASR model not loaded: " + msg.file);
      }
      S = createSession(msg.lang);
      self.postMessage({ type: "started" });
    } else if (msg.type === "audio") {
      if (!S) return;
      const raw = readCStr(withPcm(msg.x, (ptr) => x.tinyasr_session_push(S, ptr, msg.x.length)));
      if (raw) {
        self.postMessage({ type: "events", ev: JSON.parse(raw) });
      }
    } else if (msg.type === "stop") {
      const finalEvents = finishSession();
      if (finalEvents.length) {
        self.postMessage({ type: "events", ev: finalEvents });
      }
      self.postMessage({ type: "stopped" });
    }
  } catch (err) {
    self.postMessage({
      type: "error",
      text: err instanceof Error ? err.message : String(err),
    });
  }
};
