import { prepareTextForSpeech, splitTextIntoSpeechChunks } from "./offlineModels";

export type TtsEngine = "device" | "piper";

export type PiperTamilVoiceId = "valluvar" | "hemalatha";

export interface PiperVoiceSpec {
  id: PiperTamilVoiceId;
  modelKey: string;
  label: string;
  genderLabel: string;
  sizeBytes: number;
  sizeLabel: string;
  onnxUrl: string;
  configUrl: string;
  defaultSpeed: number;
  description: string;
}

export interface PiperModelConfig {
  audio: {
    sample_rate: number;
    quality?: string;
  };
  espeak: {
    voice: string;
  };
  inference: {
    noise_scale: number;
    length_scale: number;
    noise_w: number;
  };
  num_speakers?: number;
}

export const PIPER_TTS_CACHE_NAME = "piper-tts-v1";

export const PIPER_RUNTIME_ASSETS = {
  phonemizeJs: "/piper/piper_phonemize.js",
  phonemizeWasm: "/piper/piper_phonemize.wasm",
  phonemizeData: "/piper/piper_phonemize.data",
  ortWasm: "/piper/ort-wasm-simd-threaded.wasm",
} as const;

export const PIPER_TAMIL_VOICES: Record<PiperTamilVoiceId, PiperVoiceSpec> = {
  valluvar: {
    id: "valluvar",
    modelKey: "ta_IN-ValluvarNeural-medium",
    label: "Valluvar",
    genderLabel: "Male",
    sizeBytes: 63511038,
    sizeLabel: "61 MB",
    onnxUrl:
      "https://huggingface.co/Jeyaram-K/piper-tamil-voices/resolve/main/ta_IN-ValluvarNeural-medium/ta_IN-ValluvarNeural-medium.onnx",
    configUrl:
      "https://huggingface.co/Jeyaram-K/piper-tamil-voices/resolve/main/ta_IN-ValluvarNeural-medium/ta_IN-ValluvarNeural-medium.onnx.json",
    defaultSpeed: 1.0,
    description: "Trained 2,200+ epochs · recommended offline Tamil voice",
  },
  hemalatha: {
    id: "hemalatha",
    modelKey: "ta_IN-HemaLatha-medium",
    label: "HemaLatha",
    genderLabel: "Female",
    sizeBytes: 63516051,
    sizeLabel: "61 MB",
    onnxUrl:
      "https://huggingface.co/Jeyaram-K/piper-tamil-voices/resolve/main/ta_IN-HemaLatha-medium/ta_IN-HemaLatha-medium.onnx",
    configUrl:
      "https://huggingface.co/Jeyaram-K/piper-tamil-voices/resolve/main/ta_IN-HemaLatha-medium/ta_IN-HemaLatha-medium.onnx.json",
    defaultSpeed: 1.0,
    description: "Optional secondary female Tamil voice",
  },
};

export const PIPER_TAMIL_VOICE_LIST: PiperVoiceSpec[] = [
  PIPER_TAMIL_VOICES.valluvar,
  PIPER_TAMIL_VOICES.hemalatha,
];

export function getPiperVoiceSpec(voiceId: PiperTamilVoiceId): PiperVoiceSpec {
  return PIPER_TAMIL_VOICES[voiceId] ?? PIPER_TAMIL_VOICES.valluvar;
}

export function getPiperCacheUrl(key: string): string {
  return `/__piper_cache__/${key}`;
}

export function preparePiperTextChunks(text: string, maxChunkLen = 180): string[] {
  const cleaned = prepareTextForSpeech(text);
  if (!cleaned) return [];
  return splitTextIntoSpeechChunks(cleaned, maxChunkLen);
}

/**
 * Computes normalized Piper VITS tensor payloads from phoneme IDs and voice config.
 * Speed > 1.0 lowers length_scale (faster speech); speed < 1.0 raises it (slower).
 */
export function buildPiperInferenceParams(
  phonemeIds: number[],
  config: PiperModelConfig,
  speed = 1.0,
): {
  inputData: BigInt64Array;
  inputLengths: BigInt64Array;
  scales: Float32Array;
  sampleRate: number;
  hasSpeakers: boolean;
} {
  if (!Array.isArray(phonemeIds) || phonemeIds.length === 0) {
    throw new Error("Piper phonemizer returned no phoneme IDs.");
  }
  const safeSpeed = Number.isFinite(speed) ? Math.max(0.5, Math.min(2.0, speed)) : 1.0;
  const baseLength = config.inference?.length_scale ?? 1.0;
  const lengthScale = Math.max(0.45, Math.min(2.2, baseLength / safeSpeed));
  const noiseScale = config.inference?.noise_scale ?? 0.667;
  const noiseW = config.inference?.noise_w ?? 0.8;

  return {
    inputData: BigInt64Array.from(phonemeIds.map((id) => BigInt(id))),
    inputLengths: BigInt64Array.from([BigInt(phonemeIds.length)]),
    scales: new Float32Array([noiseScale, lengthScale, noiseW]),
    sampleRate: config.audio?.sample_rate || 22050,
    hasSpeakers: (config.num_speakers ?? 1) > 1,
  };
}

/**
 * Encodes mono Float32 PCM audio in [-1, 1] into a standard 16-bit PCM WAV ArrayBuffer.
 */
export function encodePcmFloat32ToWav(
  samples: Float32Array,
  sampleRate = 22050,
): ArrayBuffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return buffer;
}

/**
 * Buffers streamed LLM token deltas and emits complete sentences as soon as
 * punctuation arrives, letting Voice Mode start speaking sentence 1 while the
 * model is still decoding sentence 2+.
 */
export class SentenceStreamBuffer {
  private buffer = "";
  private readonly minChars: number;
  private readonly maxChars: number;

  constructor(opts?: { minChars?: number; maxChars?: number }) {
    this.minChars = opts?.minChars ?? 18;
    this.maxChars = opts?.maxChars ?? 170;
  }

  push(delta: string): string[] {
    if (!delta) return [];
    this.buffer += delta;
    const ready: string[] = [];

    for (;;) {
      const boundary = this.findBoundaryIndex();
      if (boundary === -1) break;
      const raw = this.buffer.slice(0, boundary + 1);
      this.buffer = this.buffer.slice(boundary + 1);
      const cleaned = prepareTextForSpeech(raw);
      if (cleaned) ready.push(cleaned);
    }

    // Safety release for long unpunctuated runs so TTS doesn't wait forever
    if (this.buffer.length >= this.maxChars) {
      const splitAt = this.buffer.lastIndexOf(" ", this.maxChars);
      if (splitAt >= this.minChars) {
        const raw = this.buffer.slice(0, splitAt);
        this.buffer = this.buffer.slice(splitAt + 1);
        const cleaned = prepareTextForSpeech(raw);
        if (cleaned) ready.push(cleaned);
      }
    }

    return ready;
  }

  flush(): string[] {
    const cleaned = prepareTextForSpeech(this.buffer);
    this.buffer = "";
    return cleaned ? [cleaned] : [];
  }

  reset(): void {
    this.buffer = "";
  }

  private findBoundaryIndex(): number {
    for (let i = 0; i < this.buffer.length; i++) {
      const ch = this.buffer[i];
      const isTerm = ch === "." || ch === "!" || ch === "?" || ch === "।" || ch === "\n";
      if (!isTerm) continue;
      if (i + 1 < this.minChars) continue;
      // Avoid splitting mid-number (e.g. "3.14") or mid-ellipsis ("...")
      if (ch === ".") {
        const prev = i > 0 ? this.buffer[i - 1] : "";
        const next = i + 1 < this.buffer.length ? this.buffer[i + 1] : "";
        if (/\d/.test(prev) && /\d/.test(next)) continue;
        if (next === ".") continue;
        // Wait for one trailing char (space/newline/end) so abbreviations/decimals resolve cleanly
        if (next && !/\s/.test(next)) continue;
        if (!next) continue;
      }
      return i;
    }
    return -1;
  }
}

export interface BoundedCache<T> {
  get: (key: string) => T | undefined;
  set: (key: string, value: T) => void;
  clear: () => void;
  size: () => number;
}

/**
 * Tiny bounded LRU cache used to cache synthesized Piper WAV blobs so replaying
 * recent replies is instant without leaking phone memory.
 */
export function createBoundedAudioCache<T>(
  maxEntries = 18,
  onEvict?: (key: string, value: T) => void,
): BoundedCache<T> {
  const cap = Math.max(1, Math.floor(maxEntries));
  const map = new Map<string, T>();

  return {
    get(key: string) {
      if (!map.has(key)) return undefined;
      const val = map.get(key) as T;
      map.delete(key);
      map.set(key, val);
      return val;
    },
    set(key: string, value: T) {
      if (map.has(key)) {
        map.delete(key);
      } else if (map.size >= cap) {
        const oldestKey = map.keys().next().value;
        if (oldestKey !== undefined) {
          const oldestVal = map.get(oldestKey) as T;
          map.delete(oldestKey);
          onEvict?.(oldestKey, oldestVal);
        }
      }
      map.set(key, value);
    },
    clear() {
      if (onEvict) {
        for (const [k, v] of map.entries()) onEvict(k, v);
      }
      map.clear();
    },
    size() {
      return map.size;
    },
  };
}

