import { useCallback, useEffect, useRef, useState } from "react";
import { usePiperTts } from "./usePiperTts";
import { useTinyAsr } from "./useTinyAsr";
import { synthesizeWithPiper } from "../services/piperTtsRuntime";
import {
  startTinyAsrLiveSession,
  type TinyAsrLiveSession,
} from "../services/tinyAsrRuntime";
import type { ChatLanguage } from "../types/gallery";
import {
  getSpeechLangCode,
  pickSpeechVoice,
  prepareTextForSpeech,
  splitTextIntoSpeechChunks,
} from "../utils/offlineModels";
import {
  preparePiperTextChunks,
  type PiperTamilVoiceId,
} from "../utils/piperTts";
import { sanitizeVoiceTranscript } from "../utils/tinyAsr";
import {
  hasAndroidNativeTts,
  speakChunksWithAndroidTts,
  stopAndroidNativeTts,
} from "../utils/androidTts";

interface BrowserSpeechRecognitionResult {
  readonly 0: { readonly transcript: string };
}
interface BrowserSpeechRecognitionEvent {
  readonly results: ArrayLike<BrowserSpeechRecognitionResult>;
}
interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function useTutorSpeech() {
  const piper = usePiperTts();
  const tinyAsr = useTinyAsr();

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [speechRate, setSpeechRate] = useState<0.75 | 1.0 | 1.25>(1.0);
  const [selectedPiperVoice] = useState<PiperTamilVoiceId>("valluvar");

  const runIdRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const tinySessionRef = useRef<TinyAsrLiveSession | null>(null);

  const stopSpeaking = useCallback(() => {
    runIdRef.current += 1;
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore audio stop error
      }
      audioRef.current = null;
    }
    stopAndroidNativeTts();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore synthesis cancel error
      }
    }
    activeUtteranceRef.current = null;
    setIsSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    if (tinySessionRef.current) {
      try {
        void tinySessionRef.current.stop();
      } catch {
        // ignore
      }
      tinySessionRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const stopAll = useCallback(() => {
    stopSpeaking();
    stopListening();
  }, [stopSpeaking, stopListening]);

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  const playWavBlob = useCallback((wavBlob: Blob, runId: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (runId !== runIdRef.current) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(wavBlob);
      const audio = new Audio(url);
      audioRef.current = audio;

      const finish = (ok: boolean) => {
        if (audioRef.current === audio) audioRef.current = null;
        URL.revokeObjectURL(url);
        resolve(ok);
      };

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      void audio.play().catch(() => finish(false));
    });
  }, []);

  const speakWithDeviceTts = useCallback(
    async (text: string, lang: ChatLanguage, runId: number, rate: number): Promise<boolean> => {
      if (hasAndroidNativeTts()) {
        const res = await speakChunksWithAndroidTts(
          text,
          lang,
          (lang === "ta" ? 0.94 : 0.98) * rate,
          () => runId !== runIdRef.current,
        );
        if (res === "ok") return true;
        if (res === "cancelled") return false;
      }
      return new Promise((resolve) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          resolve(false);
          return;
        }
        const synth = window.speechSynthesis;
        const clean = prepareTextForSpeech(text);
        if (!clean) {
          resolve(true);
          return;
        }
        const chunks = splitTextIntoSpeechChunks(clean, 140);
        if (chunks.length === 0) {
          resolve(true);
          return;
        }

        const voices = synth.getVoices();
        const picked =
          pickSpeechVoice(voices, lang, { requireLocal: true }) ??
          pickSpeechVoice(voices, lang);
        const langCode = getSpeechLangCode(lang);

        try {
          synth.cancel();
        } catch {
          // ignore
        }

        const speakChunk = (idx: number) => {
          if (runId !== runIdRef.current) {
            resolve(false);
            return;
          }
          if (idx >= chunks.length) {
            activeUtteranceRef.current = null;
            resolve(true);
            return;
          }
          const utt = new SpeechSynthesisUtterance(chunks[idx]);
          utt.lang = picked?.lang || langCode;
          utt.rate = (lang === "ta" ? 0.94 : 0.98) * rate;
          if (picked) {
            const fullVoice = voices.find((v) => v.name === picked.name && v.lang === picked.lang);
            if (fullVoice) utt.voice = fullVoice;
          }
          activeUtteranceRef.current = utt;
          utt.onend = () => speakChunk(idx + 1);
          utt.onerror = () => {
            activeUtteranceRef.current = null;
            resolve(false);
          };
          try {
            synth.speak(utt);
          } catch {
            activeUtteranceRef.current = null;
            resolve(false);
          }
        };

        // Brief cancel settle delay improves reliability on Android WebView / Chrome
        window.setTimeout(() => speakChunk(0), 140);
      });
    },
    [],
  );

  const speak = useCallback(
    async (text: string, lang: ChatLanguage, rateOverride?: 0.75 | 1.0 | 1.25): Promise<boolean> => {
      stopListening();
      stopSpeaking();
      setVoiceError(null);
      const runId = runIdRef.current;
      const rate = rateOverride ?? speechRate;
      const cleaned = prepareTextForSpeech(text);
      if (!cleaned) return false;

      setIsSpeaking(true);
      try {
        // Use offline Piper Tamil neural voice automatically when cached
        if (lang === "ta" && piper.cachedVoices[selectedPiperVoice]) {
          const chunks = preparePiperTextChunks(cleaned, 150);
          let nextBlobPromise: Promise<Blob> | null =
            chunks.length > 0
              ? synthesizeWithPiper(chunks[0], selectedPiperVoice, { speed: rate })
              : null;

          for (let i = 0; i < chunks.length; i += 1) {
            if (runId !== runIdRef.current) return false;
            const currentBlob = nextBlobPromise
              ? await nextBlobPromise
              : await synthesizeWithPiper(chunks[i], selectedPiperVoice, { speed: rate });
            if (i + 1 < chunks.length) {
              nextBlobPromise = synthesizeWithPiper(chunks[i + 1], selectedPiperVoice, { speed: rate });
              nextBlobPromise.catch(() => {});
            } else {
              nextBlobPromise = null;
            }
            const ok = await playWavBlob(currentBlob, runId);
            if (!ok) break;
          }
          return runId === runIdRef.current;
        }

        const ok = await speakWithDeviceTts(cleaned, lang, runId, rate);
        if (!ok && runId === runIdRef.current) {
          setVoiceError(
            lang === "ta"
              ? "Offline Tamil voice not ready yet. Download Piper Tamil voice in AI Chat settings or install Tamil TTS on Android."
              : "Device speech voice unavailable on this browser. You can still read and tap.",
          );
        }
        return ok;
      } catch {
        if (runId === runIdRef.current) {
          setVoiceError(
            lang === "ta"
              ? "Tamil audio playback failed. Switching to screen captions."
              : "Audio playback unavailable. You can continue reading on screen.",
          );
        }
        return false;
      } finally {
        if (runId === runIdRef.current) {
          setIsSpeaking(false);
        }
      }
    },
    [
      piper.cachedVoices,
      playWavBlob,
      selectedPiperVoice,
      speakWithDeviceTts,
      speechRate,
      stopListening,
      stopSpeaking,
    ],
  );

  const listenOnce = useCallback(
    async (
      lang: ChatLanguage,
      onFinalTranscript: (transcript: string) => void,
      onNoMatchOrError?: (reason: string) => void,
    ) => {
      stopSpeaking();
      stopListening();
      setVoiceError(null);
      setLiveTranscript("");

      // Prefer offline TinyASR when downloaded for this language
      if (tinyAsr.cachedMap[lang]) {
        setIsListening(true);
        let settled = false;
        let finalCaptured = "";
        try {
          const session = await startTinyAsrLiveSession(lang, {
            onTranscript: (text) => {
              finalCaptured = sanitizeVoiceTranscript(text);
              setLiveTranscript(finalCaptured);
            },
            onError: (err) => {
              if (!settled) {
                settled = true;
                tinySessionRef.current = null;
                setIsListening(false);
                const msg =
                  (err instanceof Error ? err.message : String(err || "")) ||
                  "Microphone recognition paused.";
                setVoiceError(msg);
                onNoMatchOrError?.(msg);
              }
            },
          });
          tinySessionRef.current = session;
          // Auto-finish after a short comfortable answer window (6.5 s)
          window.setTimeout(() => {
            if (settled || tinySessionRef.current !== session) return;
            settled = true;
            tinySessionRef.current = null;
            setIsListening(false);
            void session.stop().then((resultText) => {
              const cleaned = sanitizeVoiceTranscript(resultText || finalCaptured);
              if (cleaned.trim()) {
                onFinalTranscript(cleaned);
              } else {
                onNoMatchOrError?.("no_speech");
              }
            });
          }, 6500);
          return;
        } catch {
          tinySessionRef.current = null;
          setIsListening(false);
          // Fall through cleanly to browser speech recognition
        }
      }

      const isNative = Boolean(
        (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
      );
      if (isNative && navigator.mediaDevices?.getUserMedia) {
        try {
          const probeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          probeStream.getTracks().forEach((t) => t.stop());
        } catch {
          const msg =
            "Microphone permission is blocked. Open Android Settings → Apps → Indic Voice Tutor → Permissions → Microphone → Allow.";
          setVoiceError(msg);
          onNoMatchOrError?.(msg);
          return;
        }
      }

      const w = window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      };
      const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!RecognitionCtor) {
        const msg =
          isNative && !tinyAsr.cachedMap[lang]
            ? "Download the offline TinyASR pack inside AI Chat settings for offline voice recognition, or tap any button below."
            : "Voice mic isn't available in this browser — use the large tap buttons below.";
        setVoiceError(msg);
        onNoMatchOrError?.(msg);
        return;
      }

      const rec = new RecognitionCtor();
      rec.lang = lang === "ta" ? "ta-IN" : "en-IN";
      rec.interimResults = true;
      rec.maxAlternatives = 3;
      recognitionRef.current = rec;
      setIsListening(true);

      let latest = "";
      let delivered = false;

      rec.onresult = (ev) => {
        const idx = ev.results.length - 1;
        if (idx >= 0) {
          latest = sanitizeVoiceTranscript(ev.results[idx][0]?.transcript || "");
          setLiveTranscript(latest);
        }
      };

      rec.onerror = (ev) => {
        if (delivered) return;
        delivered = true;
        recognitionRef.current = null;
        setIsListening(false);
        const errCode = ev.error || "mic_error";
        if (errCode !== "aborted") {
          setVoiceError(
            errCode === "no-speech"
              ? "Didn't catch that — tap the mic to speak again or tap a button."
              : "Mic unavailable or noisy room — tap any button to keep learning.",
          );
          onNoMatchOrError?.(errCode);
        }
      };

      rec.onend = () => {
        if (delivered) return;
        delivered = true;
        recognitionRef.current = null;
        setIsListening(false);
        if (latest.trim()) {
          onFinalTranscript(latest.trim());
        } else {
          onNoMatchOrError?.("no_speech");
        }
      };

      try {
        rec.start();
      } catch {
        delivered = true;
        recognitionRef.current = null;
        setIsListening(false);
        const msg = "Could not start microphone — please use the tap buttons.";
        setVoiceError(msg);
        onNoMatchOrError?.(msg);
      }
    },
    [stopListening, stopSpeaking, tinyAsr.cachedMap],
  );

  return {
    isSpeaking,
    isListening,
    voiceError,
    setVoiceError,
    liveTranscript,
    setLiveTranscript,
    speechRate,
    setSpeechRate,
    piperReady: piper.cachedVoices[selectedPiperVoice],
    piperDownloading: piper.downloadingVoiceId === selectedPiperVoice,
    piperDownloadProgress: piper.downloadProgress,
    downloadPiperVoice: () => piper.downloadVoice(selectedPiperVoice),
    tinyAsrReady: tinyAsr.cachedMap,
    speak,
    stopSpeaking,
    listenOnce,
    stopListening,
    stopAll,
  };
}
