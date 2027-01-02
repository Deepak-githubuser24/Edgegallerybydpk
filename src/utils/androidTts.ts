import type { ChatLanguage } from "../types/gallery";
import { getSpeechLangCode, splitTextIntoSpeechChunks } from "./offlineModels";

interface AndroidTtsBridge {
  isAvailable?: () => boolean;
  speak: (text: string, lang: string, rate: number, uttId: string) => boolean;
  stop: () => void;
  isSpeaking?: () => boolean;
}

type AndroidTtsCallback = (ok: boolean) => void;

type AndroidWindow = Window & {
  AndroidTTS?: AndroidTtsBridge;
  __onAndroidTtsDone?: (uttId: string, ok: boolean) => void;
};

const pendingCallbacks = new Map<string, AndroidTtsCallback>();
let listenerInstalled = false;
let seqCounter = 0;

function getAndroidWindow(): AndroidWindow | null {
  if (typeof window === "undefined") return null;
  return window as AndroidWindow;
}

function ensureCallbackInstalled(): void {
  const win = getAndroidWindow();
  if (!win || listenerInstalled) return;
  listenerInstalled = true;
  win.__onAndroidTtsDone = (uttId: string, ok: boolean) => {
    const cb = pendingCallbacks.get(uttId);
    if (!cb) return;
    pendingCallbacks.delete(uttId);
    cb(Boolean(ok));
  };
}

/**
 * Returns true when running inside the Capacitor Android APK with our native
 * `android.speech.tts.TextToSpeech` JavaScript bridge attached and initialized.
 */
export function hasAndroidNativeTts(): boolean {
  const bridge = getAndroidWindow()?.AndroidTTS;
  if (!bridge || typeof bridge.speak !== "function" || typeof bridge.stop !== "function") {
    return false;
  }
  try {
    return typeof bridge.isAvailable === "function" ? Boolean(bridge.isAvailable()) : true;
  } catch {
    return false;
  }
}

export function stopAndroidNativeTts(): void {
  const bridge = getAndroidWindow()?.AndroidTTS;
  if (bridge && typeof bridge.stop === "function") {
    try {
      bridge.stop();
    } catch {
      // Ignore bridge shutdown edge cases
    }
  }
  if (pendingCallbacks.size > 0) {
    const waiters = Array.from(pendingCallbacks.values());
    pendingCallbacks.clear();
    for (const resolve of waiters) {
      resolve(false);
    }
  }
}

/**
 * Speaks text sentence-by-sentence through Android's native TextToSpeech engine,
 * bypassing Android System WebView's frequently silent `window.speechSynthesis`.
 */
export async function speakChunksWithAndroidTts(
  rawText: string,
  language: ChatLanguage,
  rate: number,
  isCancelled: () => boolean,
  onStart?: () => void,
): Promise<"ok" | "error" | "cancelled"> {
  const bridge = getAndroidWindow()?.AndroidTTS;
  if (!bridge || !hasAndroidNativeTts()) return "error";

  const chunks = splitTextIntoSpeechChunks(rawText, 240);
  if (chunks.length === 0) return "ok";

  ensureCallbackInstalled();
  const langCode = getSpeechLangCode(language);
  const clampedRate = Math.max(0.5, Math.min(2.0, rate));

  stopAndroidNativeTts();
  let notifiedStart = false;

  for (const chunk of chunks) {
    if (isCancelled()) return "cancelled";

    const uttId = `utt_${Date.now()}_${++seqCounter}`;
    const ok = await new Promise<boolean>((resolve) => {
      let settled = false;
      const done = (result: boolean) => {
        if (settled) return;
        settled = true;
        pendingCallbacks.delete(uttId);
        window.clearTimeout(safetyTimer);
        resolve(result);
      };

      pendingCallbacks.set(uttId, done);

      const maxMs = Math.max(
        10000,
        Math.min(45000, Math.round((chunk.length / Math.max(0.5, clampedRate)) * 200)),
      );
      const safetyTimer = window.setTimeout(() => done(true), maxMs);

      try {
        const accepted = bridge.speak(chunk, langCode, clampedRate, uttId);
        if (!accepted) {
          done(false);
          return;
        }
        if (!notifiedStart) {
          notifiedStart = true;
          onStart?.();
        }
      } catch {
        done(false);
      }
    });

    if (!ok) {
      return isCancelled() ? "cancelled" : "error";
    }
  }

  return "ok";
}

/**
 * Pure helper exposed for unit testing callback routing in Node.
 */
export function __testDispatchAndroidTtsDone(uttId: string, ok: boolean): boolean {
  const cb = pendingCallbacks.get(uttId);
  if (!cb) return false;
  pendingCallbacks.delete(uttId);
  cb(ok);
  return true;
}
