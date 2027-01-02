import {
  ArrowDown,
  ArrowLeft,
  AudioWaveform,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Info,
  Loader2,
  MessageSquare,
  Mic,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  Plus,
  Send,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MODEL_ALLOWLIST } from "../data/catalog";
import { useOfflineModels } from "../hooks/useOfflineModels";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { usePiperTts } from "../hooks/usePiperTts";
import { useTinyAsr } from "../hooks/useTinyAsr";
import { synthesizeWithPiper } from "../services/piperTtsRuntime";
import {
  startTinyAsrLiveSession,
  type TinyAsrLiveSession,
} from "../services/tinyAsrRuntime";
import { streamOfflineChat } from "../services/webllmRuntime";
import { streamCpuOfflineChat } from "../services/wllamaRuntime";
import {
  getPiperVoiceSpec,
  preparePiperTextChunks,
  SentenceStreamBuffer,
  type PiperTamilVoiceId,
  type TtsEngine,
} from "../utils/piperTts";
import { getTinyAsrPackForLanguage, sanitizeVoiceTranscript, type SttEngine } from "../utils/tinyAsr";
import type {
  Accelerator,
  ChatLanguage,
  ChatMessage,
  ChatThread,
  ThinkingLevel,
} from "../types/gallery";
import type { TutorHandoffPayload } from "../types/tutor";
import {
  deriveThreadTitle,
  formatDurationMs,
  loadStoredJson,
  saveStoredJson,
} from "../utils/galleryLogic";
import {
  approxTokenCount,
  buildContinuationPrompt,
  cleanTrailingIncompleteFragment,
  getCpuChatConfig,
  getSpeechLangCode,
  isGpuDeviceLostError,
  pickSpeechVoice,
  prepareTextForSpeech,
  sanitizeChatTurns,
  splitTextIntoSpeechChunks,
  stripContinuationOverlap,
} from "../utils/offlineModels";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";
import {
  hasAndroidNativeTts,
  speakChunksWithAndroidTts,
  stopAndroidNativeTts,
} from "../utils/androidTts";
import { buildOcrAugmentedPrompt, extractTextFromImage } from "../services/offlineOcr";
import { registerBackHandler } from "../utils/backNavigation";
import { ChatSettingsPanel } from "./ChatSettingsPanel";
import { FormattedText } from "./FormattedText";
import { VoiceModeOverlay } from "./VoiceModeOverlay";

const STORAGE_KEY = "edge-gallery-chat-threads-v1";
const SPEEDS = [0.75, 1.0, 1.25, 1.5, 2.0];
const PRIMARY_MODEL = MODEL_ALLOWLIST[0];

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

interface AiChatViewProps {
  defaultModel: "gemini-helium" | "gemini-3.5-flash-lite";
  defaultThinkingLevel: ThinkingLevel;
  accelerator: Accelerator;
  showMetrics: boolean;
  resetToken: number;
  activeModelId?: string;
  modelSelectToken?: number;
  tutorHandoff?: TutorHandoffPayload | null;
  onConsumeTutorHandoff?: () => void;
  onBack?: () => void;
}

const STARTER_PROMPTS_EN = [
  "Can you write a poem of four lines?",
  "Give me 3 simple tips to stay productive today.",
  "Explain what quantization means in one short paragraph.",
];

const STARTER_PROMPTS_TA = [
  "நான்கு வரிகளில் ஒரு கவிதை எழுது.",
  "காலை வணக்கம்! நீங்கள் எப்படி இருக்கிறீர்கள்?",
  "தமிழில் ஒரு சிறிய நீதிக் கதை சொல்லு.",
];

function normalizeThread(t: ChatThread): ChatThread {
  const isLegacyTamilQ3 = t.offlineModelId === "tamil-lm-2b-instruct-cpu";
  const matched = isLegacyTamilQ3
    ? PRIMARY_MODEL
    : (MODEL_ALLOWLIST.find((m) => m.offlineWebLlmId === t.offlineModelId) ??
      MODEL_ALLOWLIST.find((m) => m.displayName === t.modelDisplayName) ??
      PRIMARY_MODEL);
  const isMlc = Boolean(matched.offlineWebLlmId?.endsWith("-MLC"));
  return {
    ...t,
    model: matched.runtimeModelId as "gemini-helium" | "gemini-3.5-flash-lite",
    modelDisplayName: matched.displayName,
    offlineModelId: matched.offlineWebLlmId,
    offlineEngine: isMlc ? (t.offlineEngine ?? "cpu") : "cpu",
    language: t.language === "ta" ? "ta" : "en",
  };
}

function createNewThread(
  model: "gemini-helium" | "gemini-3.5-flash-lite" = PRIMARY_MODEL.runtimeModelId as
    | "gemini-helium"
    | "gemini-3.5-flash-lite",
  thinkingLevel: ThinkingLevel = "low",
  modelDisplayName = PRIMARY_MODEL.displayName,
  offlineModelId = PRIMARY_MODEL.offlineWebLlmId,
  offlineEngine: "webgpu" | "cpu" = "cpu",
  language: ChatLanguage = "en",
): ChatThread {
  return {
    id: `thr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: "New conversation",
    model,
    modelDisplayName,
    offlineModelId,
    offlineEngine,
    language,
    thinkingLevel,
    messages: [],
    updatedAt: Date.now(),
  };
}

export function AiChatView({
  defaultModel,
  defaultThinkingLevel,
  accelerator,
  showMetrics,
  resetToken,
  activeModelId,
  modelSelectToken = 0,
  tutorHandoff = null,
  onConsumeTutorHandoff,
  onBack,
}: AiChatViewProps) {
  const {
    cachedMap,
    cpuCachedMap,
    downloadingId,
    downloadPercent,
    downloadText,
    errorMap,
    downloadModel,
    downloadCpuModel,
  } = useOfflineModels();
  const isOnline = useOnlineStatus();
  const tinyAsr = useTinyAsr();
  const piperTts = usePiperTts();
  const [sttEngine, setSttEngine] = useState<SttEngine>(() => {
    const saved = loadStoredJson<SttEngine>("edge_gallery_stt_engine_v1", "browser");
    return saved === "tinyasr" ? "tinyasr" : "browser";
  });
  const [ttsEngine, setTtsEngine] = useState<TtsEngine>(() => {
    const saved = loadStoredJson<TtsEngine>("edge_gallery_tts_engine_v1", "piper");
    return saved === "device" ? "device" : "piper";
  });
  const [piperVoiceId, setPiperVoiceId] = useState<PiperTamilVoiceId>(() => {
    const saved = loadStoredJson<PiperTamilVoiceId>("edge_gallery_piper_voice_v1", "valluvar");
    return saved === "hemalatha" ? "hemalatha" : "valluvar";
  });

  const chatModels = useMemo(
    () =>
      MODEL_ALLOWLIST.filter(
        (m) =>
          m.runtimeModelId === "gemini-helium" || m.runtimeModelId === "gemini-3.5-flash-lite",
      ),
    [],
  );
  const offlineChatModels = useMemo(
    () => chatModels.filter((m) => Boolean(m.offlineWebLlmId)),
    [chatModels],
  );
  const cloudChatModels = useMemo(
    () => chatModels.filter((m) => !m.offlineWebLlmId),
    [chatModels],
  );

  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = loadStoredJson<ChatThread[]>(STORAGE_KEY, []);
    if (saved.length > 0) return saved.map(normalizeThread);
    return [createNewThread(defaultModel, defaultThinkingLevel)];
  });
  const [activeId, setActiveId] = useState<string>(() => threads[0]?.id ?? "");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [offlineStatus, setOfflineStatus] = useState<string | null>(null);
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [showHistory, setShowHistory] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showStatsInfo, setShowStatsInfo] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // Attachment & ASR dictation
  const [attachedImage, setAttachedImage] = useState<{ dataUrl: string; mime: string } | null>(
    null,
  );
  const [recordingAsr, setRecordingAsr] = useState(false);
  const [asrLoading, setAsrLoading] = useState(false);
  const [asrError, setAsrError] = useState<string | null>(null);
  const [asrStatus, setAsrStatus] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const tinyAsrSessionRef = useRef<TinyAsrLiveSession | null>(null);
  const asrPrefixRef = useRef<string>("");
  const asrChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // TTS Playback Bar state (matching screenshot 1)
  const [ttsVisible, setTtsVisible] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [ttsSpeedIdx, setTtsSpeedIdx] = useState(1); // 1.0x
  const [ttsMsgIndex, setTtsMsgIndex] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Record<string, string>>({});

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Hands-free Voice Chat loop state & refs
  const [voiceChatActive, setVoiceChatActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceCaption, setVoiceCaption] = useState("");
  const [voiceThinkingSeconds, setVoiceThinkingSeconds] = useState(0);
  const [hasLocalTtsVoice, setHasLocalTtsVoice] = useState(true);
  const [continuingMsgId, setContinuingMsgId] = useState<string | null>(null);
  const [voiceChatPhase, setVoiceChatPhase] = useState<
    "idle" | "listening" | "thinking" | "speaking"
  >("idle");
  const voiceChatActiveRef = useRef(false);
  const voiceMutedRef = useRef(false);
  const voiceChatPhaseRef = useRef<"idle" | "listening" | "thinking" | "speaking">("idle");
  const voiceSilenceTimerRef = useRef<number | null>(null);
  const voiceResumeTimerRef = useRef<number | null>(null);
  const ttsRunIdRef = useRef(0);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voiceTranscriptRef = useRef("");
  const voiceSentInTurnRef = useRef(false);
  const handleSendRef = useRef<(overridePrompt?: string) => Promise<void>>(async () => {});
  const startVoiceTurnRef = useRef<() => Promise<void>>(async () => {});

  const clearVoiceTimers = () => {
    if (voiceSilenceTimerRef.current !== null) {
      window.clearTimeout(voiceSilenceTimerRef.current);
      voiceSilenceTimerRef.current = null;
    }
    if (voiceResumeTimerRef.current !== null) {
      window.clearTimeout(voiceResumeTimerRef.current);
      voiceResumeTimerRef.current = null;
    }
  };

  const setVoicePhaseSafe = (phase: "idle" | "listening" | "thinking" | "speaking") => {
    voiceChatPhaseRef.current = phase;
    setVoiceChatPhase(phase);
  };

  useEffect(() => {
    if (resetToken > 0) {
      const fresh = createNewThread(defaultModel, defaultThinkingLevel);
      setThreads([fresh]);
      setActiveId(fresh.id);
    }
  }, [resetToken, defaultModel, defaultThinkingLevel]);

  useEffect(() => {
    saveStoredJson(STORAGE_KEY, threads);
  }, [threads]);

  useEffect(() => {
    saveStoredJson("edge_gallery_stt_engine_v1", sttEngine);
  }, [sttEngine]);

  useEffect(() => {
    saveStoredJson("edge_gallery_tts_engine_v1", ttsEngine);
  }, [ttsEngine]);

  useEffect(() => {
    saveStoredJson("edge_gallery_piper_voice_v1", piperVoiceId);
  }, [piperVoiceId]);

  useEffect(() => {
    return () => {
      voiceChatActiveRef.current = false;
      clearVoiceTimers();
      abortRef.current?.abort();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      audioRef.current?.pause();
      recognitionRef.current?.stop();
      void tinyAsrSessionRef.current?.stop();
      stopAndroidNativeTts();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (modelSelectToken <= 0 || !activeModelId) return;
    const chosen = chatModels.find((m) => m.id === activeModelId);
    if (!chosen || !activeId) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeId
          ? {
              ...t,
              model: chosen.runtimeModelId as "gemini-helium" | "gemini-3.5-flash-lite",
              modelDisplayName: chosen.displayName,
              offlineModelId: chosen.offlineWebLlmId,
            }
          : t,
      ),
    );
  }, [modelSelectToken, activeModelId, activeId, chatModels]);

  useEffect(() => {
    if (!tutorHandoff) return;
    const chosen =
      chatModels.find((m) => m.id === activeModelId) ?? PRIMARY_MODEL;
    const fresh = createNewThread(
      chosen.runtimeModelId as "gemini-helium" | "gemini-3.5-flash-lite",
      defaultThinkingLevel,
      chosen.displayName,
      chosen.offlineWebLlmId,
      "cpu",
      tutorHandoff.language,
    );
    fresh.title = `${tutorHandoff.chapterTitle} — ${tutorHandoff.conceptTitle}`.slice(0, 56);
    setThreads((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    const tanglishDirective = tutorHandoff.preferTanglish
      ? "Reply in simple, friendly Tanglish (mix of easy Tamil and English science terms)."
      : tutorHandoff.language === "ta"
        ? "எளிய தமிழில் பதில் சொல்லுங்கள்."
        : "Reply in simple, friendly English.";
    setInput(
      `Lesson context (${tutorHandoff.conceptTitle}): ${tutorHandoff.snippet}\n\n${tanglishDirective}\n\n${tutorHandoff.question}`,
    );
    onConsumeTutorHandoff?.();
  }, [tutorHandoff, activeModelId, chatModels, defaultThinkingLevel, onConsumeTutorHandoff]);

  const activeThread = threads.find((t) => t.id === activeId) ?? threads[0];
  const assistantMessages = useMemo(
    () => activeThread?.messages.filter((m) => m.role === "assistant" && m.text) ?? [],
    [activeThread],
  );

  const selectedModelSpec =
    (activeThread?.offlineModelId
      ? chatModels.find((m) => m.offlineWebLlmId === activeThread.offlineModelId)
      : undefined) ??
    chatModels.find((m) => m.displayName === activeThread?.modelDisplayName) ??
    chatModels.find((m) => m.runtimeModelId === activeThread?.model) ??
    chatModels[0];

  const isOfflineMode = Boolean(activeThread?.offlineModelId);
  const hasGgufSupport = Boolean(selectedModelSpec.offlineGgufUrl);
  const hasWebGpuSupport = Boolean(selectedModelSpec.offlineWebLlmId?.endsWith("-MLC"));
  const isCpuOfflineMode = Boolean(
    isOfflineMode &&
      selectedModelSpec.offlineGgufUrl &&
      (!hasWebGpuSupport || activeThread?.offlineEngine === "cpu"),
  );
  const isOfflineModelCached = Boolean(
    isCpuOfflineMode
      ? selectedModelSpec.offlineGgufUrl && cpuCachedMap[selectedModelSpec.offlineGgufUrl]
      : activeThread?.offlineModelId && cachedMap[activeThread.offlineModelId],
  );
  const isThisDownloading = Boolean(
    isCpuOfflineMode
      ? selectedModelSpec.offlineGgufUrl && downloadingId === selectedModelSpec.offlineGgufUrl
      : activeThread?.offlineModelId && downloadingId === activeThread.offlineModelId,
  );
  const firstCachedOfflineSpec = useMemo(
    () =>
      offlineChatModels.find(
        (m) =>
          (m.offlineWebLlmId && cachedMap[m.offlineWebLlmId]) ||
          (m.offlineGgufUrl && cpuCachedMap[m.offlineGgufUrl]),
      ),
    [offlineChatModels, cachedMap, cpuCachedMap],
  );
  const activeLanguage: ChatLanguage = activeThread?.language === "ta" ? "ta" : "en";
  const isTamil = activeLanguage === "ta";
  const starterPrompts = isTamil ? STARTER_PROMPTS_TA : STARTER_PROMPTS_EN;
  const isBrowserOffline = !isOnline;

  const lastAssistantMetrics = useMemo(() => {
    for (let i = (activeThread?.messages.length ?? 0) - 1; i >= 0; i--) {
      const m = activeThread.messages[i];
      if (m.role === "assistant" && m.metrics) return m.metrics;
    }
    return undefined;
  }, [activeThread]);

  const contextTokensUsed = useMemo(() => {
    return activeThread?.messages.reduce((sum, m) => sum + approxTokenCount(m.text), 0) ?? 0;
  }, [activeThread]);

  // Track elapsed seconds while offline CPU model is thinking inside Voice Mode
  useEffect(() => {
    if (!voiceChatActive || voiceChatPhase !== "thinking") {
      setVoiceThinkingSeconds(0);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      setVoiceThinkingSeconds(Math.max(1, Math.floor((Date.now() - start) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [voiceChatActive, voiceChatPhase]);

  // Check whether the device has native Android TTS or a local SpeechSynthesis voice
  useEffect(() => {
    if (hasAndroidNativeTts()) {
      setHasLocalTtsVoice(true);
      return;
    }
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setHasLocalTtsVoice(false);
      return;
    }
    const synth = window.speechSynthesis;
    const check = () => {
      const voices = synth.getVoices();
      if (voices.length === 0) return; // wait until populated
      setHasLocalTtsVoice(
        Boolean(pickSpeechVoice(voices, activeLanguage, { requireLocal: isBrowserOffline })),
      );
    };
    check();
    synth.addEventListener("voiceschanged", check);
    return () => synth.removeEventListener("voiceschanged", check);
  }, [activeLanguage, isBrowserOffline]);

  const cpuChatConfig = useMemo(
    () =>
      getCpuChatConfig(selectedModelSpec.offlineGgufUrl ?? "", activeLanguage, {
        thinkingLevel: activeThread?.thinkingLevel,
        voiceMode: voiceChatActive,
      }),
    [
      selectedModelSpec.offlineGgufUrl,
      activeLanguage,
      activeThread?.thinkingLevel,
      voiceChatActive,
    ],
  );
  const maxContextTokens = isCpuOfflineMode ? cpuChatConfig.nCtx : 4000;
  const contextPct = Math.min(100, Math.round((contextTokensUsed / maxContextTokens) * 100));
  const trimMarkerPct = isCpuOfflineMode
    ? Math.min(95, Math.round((cpuChatConfig.historyTokenBudget / maxContextTokens) * 100))
    : 75;

  const updateThread = (threadId: string, updater: (t: ChatThread) => ChatThread) => {
    setThreads((prev) => prev.map((t) => (t.id === threadId ? updater(t) : t)));
  };

  const scrollToBottom = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distance > 240);
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    const fresh = createNewThread(
      PRIMARY_MODEL.runtimeModelId as "gemini-helium" | "gemini-3.5-flash-lite",
      activeThread?.thinkingLevel ?? defaultThinkingLevel,
      PRIMARY_MODEL.displayName,
      PRIMARY_MODEL.offlineWebLlmId,
      activeThread?.offlineEngine ?? "cpu",
      activeLanguage,
    );
    setThreads((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setShowHistory(false);
    setTtsVisible(false);
    audioRef.current?.pause();
    stopAndroidNativeTts();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsPlaying(false);
  };

  const handleDeleteThread = (threadId: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId);
      if (remaining.length === 0) {
        const fresh = createNewThread(defaultModel, defaultThinkingLevel);
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === threadId) setActiveId(remaining[0].id);
      return remaining;
    });
  };

  const loadBrowserVoices = async (): Promise<SpeechSynthesisVoice[]> => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
    const synth = window.speechSynthesis;
    const immediate = synth.getVoices();
    if (immediate.length > 0) return immediate;
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(synth.getVoices()), 800);
      const onChange = () => {
        clearTimeout(timer);
        synth.removeEventListener("voiceschanged", onChange);
        resolve(synth.getVoices());
      };
      synth.addEventListener("voiceschanged", onChange);
    });
  };

  /**
   * Unlocks Android Chrome's SpeechSynthesis queue inside a user tap gesture
   * so replies generated 30–60s later can speak aloud reliably.
   */
  const unlockSpeechSynthesis = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.resume();
      const primer = new SpeechSynthesisUtterance(" ");
      primer.volume = 0;
      primer.rate = 10;
      primer.lang = getSpeechLangCode(activeLanguage);
      synth.speak(primer);
    } catch {
      // Ignore if device blocks empty primer
    }
  };

  /**
   * Speaks text via device SpeechSynthesis in Android-safe sentence chunks
   * with a cancel delay + resume + watchdog timer so playback never stalls silently.
   */
  const speakChunksLocally = async (
    rawText: string,
    lang: ChatLanguage,
    matchedVoice: SpeechSynthesisVoice | undefined,
    rate: number,
    runId: number,
  ): Promise<"ok" | "error" | "cancelled"> => {
    // Prefer Android's native TextToSpeech bridge inside the APK because WebView's
    // window.speechSynthesis is frequently silent/disabled on OEM Android builds.
    if (hasAndroidNativeTts()) {
      const nativeRes = await speakChunksWithAndroidTts(
        rawText,
        lang,
        rate,
        () => ttsRunIdRef.current !== runId,
        () => setTtsPlaying(true),
      );
      if (nativeRes === "ok" || nativeRes === "cancelled") {
        return nativeRes;
      }
      // If native TTS reports missing data (e.g., missing Tamil pack), fall through to WebView TTS.
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) return "error";
    const synth = window.speechSynthesis;
    const chunks = splitTextIntoSpeechChunks(rawText, 170);
    if (chunks.length === 0) return "ok";

    synth.cancel();
    // Wait briefly so Android releases the mic/AudioContext route & clears Chromium's cancelled TTS queue.
    await new Promise((resolve) => window.setTimeout(resolve, 180));
    if (ttsRunIdRef.current !== runId) return "cancelled";
    synth.resume();

    const speechLang = matchedVoice?.lang || getSpeechLangCode(lang);
    for (const chunk of chunks) {
      if (ttsRunIdRef.current !== runId) return "cancelled";
      const ok = await new Promise<boolean>((resolve) => {
        let settled = false;
        let started = false;
        const done = (result: boolean) => {
          if (settled) return;
          settled = true;
          activeUtteranceRef.current = null;
          window.clearTimeout(startWatchdog);
          window.clearTimeout(maxWatchdog);
          resolve(result);
        };
        const utter = new SpeechSynthesisUtterance(chunk);
        // Keep strong ref so Android Chrome does not garbage-collect the utterance mid-sentence.
        activeUtteranceRef.current = utter;
        utter.lang = speechLang;
        if (matchedVoice) utter.voice = matchedVoice;
        utter.rate = rate;
        utter.volume = 1;
        utter.onstart = () => {
          started = true;
          setTtsPlaying(true);
        };
        utter.onend = () => done(true);
        utter.onerror = () => done(false);

        const startWatchdog = window.setTimeout(() => {
          if (!started) done(false);
        }, 4000);
        // Upper safety bound based on chunk length so Voice Mode never freezes in "speaking"
        const maxMs = Math.max(8000, Math.min(35000, Math.round((chunk.length / Math.max(0.6, rate)) * 180)));
        const maxWatchdog = window.setTimeout(() => done(started), maxMs);

        try {
          synth.resume();
          synth.speak(utter);
        } catch {
          done(false);
        }
      });
      if (!ok) {
        return ttsRunIdRef.current !== runId ? "cancelled" : "error";
      }
    }
    return "ok";
  };

  /**
   * Plays a synthesized WAV blob cleanly and revokes its object URL immediately on end/cancel.
   */
  const playWavBlob = (wavBlob: Blob, runId: number): Promise<boolean> => {
    const url = URL.createObjectURL(wavBlob);
    return new Promise<boolean>((resolve) => {
      const audio = new Audio(url);
      audioRef.current = audio;
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        URL.revokeObjectURL(url);
        if (audioRef.current === audio) audioRef.current = null;
        resolve(ok);
      };
      audio.onplay = () => {
        if (ttsRunIdRef.current === runId) setTtsPlaying(true);
      };
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
    });
  };

  /**
   * Synthesizes and plays Tamil speech completely offline via Piper VITS ONNX + WASM.
   * Pipelines chunk synthesis (prefetches chunk i+1 while chunk i plays) to remove gaps.
   */
  const speakChunksWithPiper = async (
    rawText: string,
    voiceId: PiperTamilVoiceId,
    rate: number,
    runId: number,
  ): Promise<"ok" | "error" | "cancelled"> => {
    const chunks = preparePiperTextChunks(rawText, 180);
    if (chunks.length === 0) return "ok";

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const synthesizeSafe = (chunkText: string) =>
      synthesizeWithPiper(chunkText, voiceId, {
        speed: rate,
        onStatus: (msg) => {
          if (ttsRunIdRef.current === runId) setOfflineStatus(msg);
        },
      });

    let nextPromise: Promise<Blob> | null = synthesizeSafe(chunks[0]);

    for (let i = 0; i < chunks.length; i++) {
      if (ttsRunIdRef.current !== runId) return "cancelled";
      setTtsLoading(true);
      let wavBlob: Blob;
      try {
        wavBlob = await (nextPromise ?? synthesizeSafe(chunks[i]));
      } catch (err) {
        if (ttsRunIdRef.current === runId) {
          setTtsLoading(false);
          setOfflineStatus(null);
          setTtsError(
            err instanceof Error ? err.message : "Offline Tamil Piper synthesis failed.",
          );
        }
        return "error";
      }
      if (ttsRunIdRef.current !== runId) return "cancelled";
      setTtsLoading(false);
      setOfflineStatus(null);

      // Kick off synthesis of the next sentence BEFORE awaiting playback of the current one
      if (i + 1 < chunks.length) {
        nextPromise = synthesizeSafe(chunks[i + 1]);
        // Prevent unhandled rejection if current chunk cancels early
        nextPromise.catch(() => {});
      } else {
        nextPromise = null;
      }

      const played = await playWavBlob(wavBlob, runId);
      if (!played) {
        return ttsRunIdRef.current !== runId ? "cancelled" : "error";
      }
    }
    return "ok";
  };

  /**
   * Streams completed sentences from the LLM into a non-blocking speech queue so
   * Voice Mode starts speaking sentence 1 while sentence 2+ is still decoding.
   */
  const createStreamingVoiceSpeaker = (onAllDone: () => void) => {
    const runId = ++ttsRunIdRef.current;
    const sentenceBuffer = new SentenceStreamBuffer({ minChars: 18, maxChars: 170 });
    const usePiper = isTamil && ttsEngine === "piper" && Boolean(piperTts.cachedVoices[piperVoiceId]);
    const queue: Array<{ text: string; piperPromise?: Promise<Blob> }> = [];
    let ended = false;
    let cancelled = false;
    let draining = false;
    let startedAny = false;
    let hadError = false;
    let finishCalled = false;

    const finishOnce = () => {
      if (finishCalled) return;
      finishCalled = true;
      setTtsPlaying(false);
      setTtsLoading(false);
      if (!cancelled && ttsRunIdRef.current === runId) {
        onAllDone();
      }
    };

    const enqueueSentence = (sentence: string) => {
      if (cancelled || ttsRunIdRef.current !== runId) return;
      const clean = sentence.trim();
      if (!clean) return;
      startedAny = true;
      const item: { text: string; piperPromise?: Promise<Blob> } = { text: clean };
      if (usePiper) {
        item.piperPromise = synthesizeWithPiper(clean, piperVoiceId, {
          speed: SPEEDS[ttsSpeedIdx],
        });
        item.piperPromise.catch(() => {});
      }
      queue.push(item);
      if (voiceChatActiveRef.current && voiceChatPhaseRef.current !== "speaking") {
        setVoicePhaseSafe("speaking");
      }
      void drain();
    };

    const drain = async () => {
      if (draining) return;
      draining = true;
      try {
        while (!cancelled && ttsRunIdRef.current === runId && queue.length > 0) {
          const item = queue.shift()!;
          if (usePiper && item.piperPromise) {
            try {
              const wav = await item.piperPromise;
              if (cancelled || ttsRunIdRef.current !== runId) return;
              const ok = await playWavBlob(wav, runId);
              if (!ok && !cancelled && ttsRunIdRef.current === runId) {
                hadError = true;
                break;
              }
              continue;
            } catch {
              // Fall back to local/online speech for this sentence if Piper throws
              hadError = true;
              break;
            }
          }

          if (hasAndroidNativeTts() || (typeof window !== "undefined" && "speechSynthesis" in window)) {
            const matchedVoice =
              !hasAndroidNativeTts() && typeof window !== "undefined" && "speechSynthesis" in window
                ? await loadBrowserVoices().then(
                    (voices) =>
                      pickSpeechVoice(voices, activeLanguage, { requireLocal: isBrowserOffline }) ??
                      pickSpeechVoice(voices, activeLanguage),
                  )
                : undefined;
            const res = await speakChunksLocally(
              item.text,
              activeLanguage,
              matchedVoice,
              SPEEDS[ttsSpeedIdx],
              runId,
            );
            if (res === "cancelled") return;
            if (res === "error") {
              hadError = true;
              break;
            }
            continue;
          }
          hadError = true;
          break;
        }
      } finally {
        draining = false;
        if (!cancelled && ended && queue.length === 0 && !hadError) {
          finishOnce();
        }
      }
    };

    return {
      pushDelta: (delta: string) => {
        if (!voiceChatActiveRef.current || cancelled) return;
        for (const s of sentenceBuffer.push(delta)) {
          enqueueSentence(s);
        }
      },
      finish: async (fullText: string) => {
        if (cancelled) return;
        for (const s of sentenceBuffer.flush()) {
          enqueueSentence(s);
        }
        ended = true;
        if (!startedAny) {
          if (fullText.trim()) {
            setVoicePhaseSafe("speaking");
            void speakTextAndThen(fullText, onAllDone);
          } else {
            finishOnce();
          }
          return;
        }
        if (hadError) {
          // If streaming playback failed mid-way, don't hang in "speaking"
          finishOnce();
          return;
        }
        if (!draining && queue.length === 0) {
          finishOnce();
        }
      },
      cancel: () => {
        cancelled = true;
        queue.length = 0;
        sentenceBuffer.reset();
        if (ttsRunIdRef.current === runId) {
          ttsRunIdRef.current++;
        }
      },
    };
  };

  const playTtsForIndex = async (idx: number) => {
    if (assistantMessages.length === 0) return;
    const clampedIdx = Math.max(0, Math.min(assistantMessages.length - 1, idx));
    const targetMsg = assistantMessages[clampedIdx];
    if (!targetMsg) return;

    const runId = ++ttsRunIdRef.current;
    setTtsVisible(true);
    setTtsMsgIndex(clampedIdx);
    setTtsError(null);

    if (audioRef.current) {
      audioRef.current.pause();
    }
    const cleanSpeech = prepareTextForSpeech(targetMsg.text);
    const hasRemoteApi = !isBrowserOffline && !isCapacitorNativeApp();
    const playServerTts = async (): Promise<boolean> => {
      if (!hasRemoteApi) return false;
      let dataUrl = ttsCacheRef.current[`${targetMsg.id}-${activeLanguage}`];
      if (!dataUrl) {
        setTtsLoading(true);
        try {
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: cleanSpeech,
              language: isTamil ? "ta-IN" : "en-US",
            }),
          });
          const data = await safeParseJsonResponse<{
            audioBase64?: string;
            mimeType?: string;
            error?: string;
          }>(res, "Online voice synthesis is unavailable inside the offline app.");
          if (!res.ok || !data.audioBase64) {
            throw new Error(data.error || "Speech synthesis failed.");
          }
          dataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
          ttsCacheRef.current[`${targetMsg.id}-${activeLanguage}`] = dataUrl;
        } catch (err) {
          setTtsError(err instanceof Error ? err.message : "TTS unavailable.");
          return false;
        } finally {
          setTtsLoading(false);
        }
      }
      if (ttsRunIdRef.current !== runId) return false;
      const audio = new Audio(dataUrl);
      audio.playbackRate = SPEEDS[ttsSpeedIdx];
      audio.onended = () => setTtsPlaying(false);
      audio.onpause = () => setTtsPlaying(false);
      audio.onplay = () => setTtsPlaying(true);
      audioRef.current = audio;
      await audio.play();
      return true;
    };

    if (isTamil && ttsEngine === "piper" && piperTts.cachedVoices[piperVoiceId]) {
      const piperRes = await speakChunksWithPiper(
        targetMsg.text,
        piperVoiceId,
        SPEEDS[ttsSpeedIdx],
        runId,
      );
      if (ttsRunIdRef.current === runId) setTtsPlaying(false);
      if (piperRes === "ok" || piperRes === "cancelled") return;
      // Fall through to device / server TTS if Piper encounters a runtime error
    }

    if (hasAndroidNativeTts() || (typeof window !== "undefined" && "speechSynthesis" in window)) {
      let matchedVoice: SpeechSynthesisVoice | undefined;
      if (hasAndroidNativeTts()) {
        setHasLocalTtsVoice(true);
      } else {
        const voices = await loadBrowserVoices();
        matchedVoice =
          pickSpeechVoice(voices, activeLanguage, { requireLocal: isBrowserOffline }) ??
          pickSpeechVoice(voices, activeLanguage);
        setHasLocalTtsVoice(Boolean(matchedVoice) || voices.length === 0);
      }

      const res = await speakChunksLocally(
        targetMsg.text,
        activeLanguage,
        matchedVoice,
        SPEEDS[ttsSpeedIdx],
        runId,
      );
      if (ttsRunIdRef.current === runId) setTtsPlaying(false);
      if (res === "ok" || res === "cancelled") return;
    }

    if (hasRemoteApi) {
      await playServerTts();
      return;
    }

    setTtsError(
      isTamil
        ? "Offline Tamil voice unavailable. Download Piper Tamil voice or install Tamil in Android Text-to-speech settings."
        : "Offline English voice unavailable. Check Android Settings → Text-to-speech output.",
    );
  };

  const stopVoiceChat = () => {
    ttsRunIdRef.current++;
    voiceChatActiveRef.current = false;
    voiceMutedRef.current = false;
    setVoiceChatActive(false);
    setVoiceMuted(false);
    setVoiceCaption("");
    setVoicePhaseSafe("idle");
    clearVoiceTimers();
    setRecordingAsr(false);
    setAsrStatus(null);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (tinyAsrSessionRef.current) {
      const s = tinyAsrSessionRef.current;
      tinyAsrSessionRef.current = null;
      void s.stop();
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    stopAndroidNativeTts();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsPlaying(false);
  };

  const stopVoiceChatRef = useRef(stopVoiceChat);
  stopVoiceChatRef.current = stopVoiceChat;
  useEffect(() => {
    return registerBackHandler(() => {
      if (voiceChatActiveRef.current) {
        stopVoiceChatRef.current();
        return true;
      }
      return false;
    });
  }, []);

  const speakTextAndThen = async (text: string, onDone: () => void) => {
    const cleanText = prepareTextForSpeech(text);
    if (!cleanText) {
      onDone();
      return;
    }
    const runId = ++ttsRunIdRef.current;
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      setTtsPlaying(false);
      if (ttsRunIdRef.current === runId) {
        onDone();
      }
    };

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const hasRemoteApi = !isBrowserOffline && !isCapacitorNativeApp();
    const playOnlineFallback = async (): Promise<boolean> => {
      if (!hasRemoteApi) return false;
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: cleanText,
            language: isTamil ? "ta-IN" : "en-US",
          }),
        });
        const data = await safeParseJsonResponse<{ audioBase64?: string; mimeType?: string }>(
          res,
          "Online voice synthesis is unavailable inside the offline app.",
        );
        if (!res.ok || !data.audioBase64 || ttsRunIdRef.current !== runId) return false;
        const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
        audio.playbackRate = SPEEDS[ttsSpeedIdx];
        audio.onplay = () => setTtsPlaying(true);
        audio.onended = finishOnce;
        audio.onerror = finishOnce;
        audioRef.current = audio;
        await audio.play();
        return true;
      } catch {
        return false;
      }
    };

    if (isTamil && ttsEngine === "piper" && piperTts.cachedVoices[piperVoiceId]) {
      setTtsError(null);
      const piperResult = await speakChunksWithPiper(
        text,
        piperVoiceId,
        SPEEDS[ttsSpeedIdx],
        runId,
      );
      if (piperResult === "ok") {
        finishOnce();
        return;
      }
      if (piperResult === "cancelled") return;
    }

    if (hasAndroidNativeTts() || (typeof window !== "undefined" && "speechSynthesis" in window)) {
      let matchedVoice: SpeechSynthesisVoice | undefined;
      if (hasAndroidNativeTts()) {
        setHasLocalTtsVoice(true);
      } else {
        const voices = await loadBrowserVoices();
        matchedVoice =
          pickSpeechVoice(voices, activeLanguage, { requireLocal: isBrowserOffline }) ??
          pickSpeechVoice(voices, activeLanguage);
        if (voices.length > 0) {
          setHasLocalTtsVoice(Boolean(matchedVoice));
        }
      }

      setTtsError(null);
      const result = await speakChunksLocally(
        text,
        activeLanguage,
        matchedVoice,
        SPEEDS[ttsSpeedIdx],
        runId,
      );
      if (result === "ok") {
        finishOnce();
        return;
      }
      if (result === "cancelled") return;
    }

    if (hasRemoteApi) {
      const ok = await playOnlineFallback();
      if (ok) return;
    }

    setTtsError(
      isTamil
        ? "Offline Tamil voice unavailable. Install Tamil voice data in Android settings."
        : "Offline voice unavailable on this device.",
    );
    finishOnce();
  };

  const handleTestVoice = () => {
    setTtsError(null);
    unlockSpeechSynthesis();
    const sample = isTamil
      ? "வணக்கம்! குரல் வெளியீடு சரியாக இயங்குகிறது."
      : "Hello! Voice output is working properly.";
    setVoicePhaseSafe("speaking");
    void speakTextAndThen(sample, () => {
      if (!voiceChatActiveRef.current) return;
      setVoicePhaseSafe("listening");
      if (!voiceMutedRef.current) {
        void startVoiceTurnRef.current();
      }
    });
  };

  const startVoiceTurn = async () => {
    if (!voiceChatActiveRef.current) return;
    clearVoiceTimers();
    voiceTranscriptRef.current = "";
    voiceSentInTurnRef.current = false;
    setAsrError(null);
    setVoicePhaseSafe("listening");
    if (voiceMutedRef.current) {
      return;
    }

    // Prefer downloaded TinyASR pack when selected for offline Tamil/English
    if (sttEngine === "tinyasr" && tinyAsr.cachedMap[activeLanguage]) {
      try {
        const session = await startTinyAsrLiveSession(activeLanguage, {
          onStatus: (msg) => setAsrStatus(msg),
          onTranscript: (text, isFinal) => {
            if (isFinal || !voiceChatActiveRef.current || voiceMutedRef.current || voiceSentInTurnRef.current) {
              return;
            }
            const clean = sanitizeVoiceTranscript(text);
            if (!clean) return;
            // Ignore duplicate identical partials so TinyASR background VAD frames don't reset the silence timer forever.
            if (clean === voiceTranscriptRef.current) return;
            voiceTranscriptRef.current = clean;
            setVoiceCaption(clean);
            setInput(clean);
            if (voiceSilenceTimerRef.current !== null) {
              window.clearTimeout(voiceSilenceTimerRef.current);
            }
            // Auto-send after 1.4s without any new words
            voiceSilenceTimerRef.current = window.setTimeout(async () => {
              if (!voiceChatActiveRef.current || voiceSentInTurnRef.current) return;
              const finalDraft = sanitizeVoiceTranscript(voiceTranscriptRef.current);
              if (!finalDraft) return;
              voiceSentInTurnRef.current = true;
              const activeSession = tinyAsrSessionRef.current;
              tinyAsrSessionRef.current = null;
              setRecordingAsr(false);
              setAsrStatus(null);
              const finalized = activeSession
                ? sanitizeVoiceTranscript(await activeSession.stop())
                : finalDraft;
              const promptToSend = finalized || finalDraft;
              if (voiceChatActiveRef.current && promptToSend) {
                setVoiceCaption(promptToSend);
                setInput("");
                setVoicePhaseSafe("thinking");
                await handleSendRef.current(promptToSend);
              }
            }, 1400);
          },
          onError: (err) => {
            setAsrError(err.message);
            stopVoiceChat();
          },
        });
        if (!voiceChatActiveRef.current) {
          void session.stop();
          return;
        }
        tinyAsrSessionRef.current = session;
        setRecordingAsr(true);
        return;
      } catch (err) {
        setAsrError(err instanceof Error ? err.message : "Could not start TinyASR Voice Chat.");
        stopVoiceChat();
        return;
      }
    }

    // Native browser SpeechRecognition (handles automatic end-of-utterance on Android Chrome)
    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => BrowserSpeechRecognition;
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).SpeechRecognition ??
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      setAsrError(
        isTamil
          ? "Voice Chat needs TinyASR (download pack in Settings) or Chrome SpeechRecognition."
          : "Voice Chat needs Chrome SpeechRecognition or a downloaded TinyASR pack.",
      );
      stopVoiceChat();
      return;
    }

    try {
      const rec = new SpeechRecCtor();
      rec.lang = getSpeechLangCode(activeLanguage);
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        if (!voiceChatActiveRef.current || voiceSentInTurnRef.current || voiceMutedRef.current) {
          return;
        }
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          voiceSentInTurnRef.current = true;
          setRecordingAsr(false);
          setVoiceCaption(transcript);
          setInput("");
          setVoicePhaseSafe("thinking");
          void handleSendRef.current(transcript);
        }
      };
      rec.onerror = (ev) => {
        setRecordingAsr(false);
        if (ev.error === "not-allowed") {
          setAsrError("Microphone permission denied.");
          stopVoiceChat();
          return;
        }
        if (ev.error === "network" && isBrowserOffline) {
          setAsrError(
            isTamil
              ? "Offline Tamil STT needs TinyASR pack (Settings) or Android Tamil speech pack."
              : "Offline STT needs TinyASR pack (Settings) or Android speech pack.",
          );
          stopVoiceChat();
          return;
        }
        if (
          voiceChatActiveRef.current &&
          !voiceMutedRef.current &&
          (ev.error === "no-speech" || ev.error === "aborted")
        ) {
          voiceResumeTimerRef.current = window.setTimeout(() => {
            if (
              voiceChatActiveRef.current &&
              !voiceMutedRef.current &&
              voiceChatPhaseRef.current === "listening"
            ) {
              void startVoiceTurnRef.current();
            }
          }, 450);
        }
      };
      rec.onend = () => {
        setRecordingAsr(false);
        recognitionRef.current = null;
        if (
          voiceChatActiveRef.current &&
          !voiceMutedRef.current &&
          !voiceSentInTurnRef.current &&
          voiceChatPhaseRef.current === "listening"
        ) {
          voiceResumeTimerRef.current = window.setTimeout(() => {
            if (
              voiceChatActiveRef.current &&
              !voiceMutedRef.current &&
              !voiceSentInTurnRef.current &&
              voiceChatPhaseRef.current === "listening"
            ) {
              void startVoiceTurnRef.current();
            }
          }, 450);
        }
      };
      recognitionRef.current = rec;
      setRecordingAsr(true);
      rec.start();
    } catch {
      stopVoiceChat();
    }
  };

  startVoiceTurnRef.current = startVoiceTurn;

  const toggleVoiceChat = () => {
    if (voiceChatActiveRef.current) {
      stopVoiceChat();
      return;
    }
    unlockSpeechSynthesis();
    setTtsError(null);
    setAsrError(null);
    setVoiceCaption("");
    voiceMutedRef.current = false;
    setVoiceMuted(false);
    voiceChatActiveRef.current = true;
    setVoiceChatActive(true);
    void startVoiceTurn();
  };

  const toggleVoiceMute = () => {
    if (!voiceChatActiveRef.current) return;
    if (voiceMutedRef.current) {
      unlockSpeechSynthesis();
      voiceMutedRef.current = false;
      setVoiceMuted(false);
      void startVoiceTurnRef.current();
      return;
    }
    voiceMutedRef.current = true;
    setVoiceMuted(true);
    clearVoiceTimers();
    setRecordingAsr(false);
    setAsrStatus(null);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (tinyAsrSessionRef.current) {
      const s = tinyAsrSessionRef.current;
      tinyAsrSessionRef.current = null;
      void s.stop();
    }
  };

  const stopSpeakingAndResume = () => {
    ttsRunIdRef.current++;
    audioRef.current?.pause();
    stopAndroidNativeTts();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsPlaying(false);
    if (!voiceChatActiveRef.current) return;
    if (voiceMutedRef.current) {
      setVoicePhaseSafe("listening");
    } else {
      void startVoiceTurnRef.current();
    }
  };

  const sendVoiceText = (text: string) => {
    const clean = sanitizeVoiceTranscript(text);
    if (!clean) return;
    unlockSpeechSynthesis();
    clearVoiceTimers();
    voiceSentInTurnRef.current = true;
    setRecordingAsr(false);
    setAsrStatus(null);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (tinyAsrSessionRef.current) {
      const s = tinyAsrSessionRef.current;
      tinyAsrSessionRef.current = null;
      void s.stop();
    }
    setVoiceCaption(clean);
    setInput("");
    setVoicePhaseSafe("thinking");
    void handleSendRef.current(clean);
  };

  const restartVoiceListenerSoon = () => {
    if (!voiceChatActiveRef.current || voiceChatPhaseRef.current !== "listening") return;
    clearVoiceTimers();
    setRecordingAsr(false);
    setAsrStatus(null);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (tinyAsrSessionRef.current) {
      const s = tinyAsrSessionRef.current;
      tinyAsrSessionRef.current = null;
      void s.stop();
    }
    if (voiceMutedRef.current) return;
    voiceResumeTimerRef.current = window.setTimeout(() => {
      if (
        voiceChatActiveRef.current &&
        !voiceMutedRef.current &&
        voiceChatPhaseRef.current === "listening"
      ) {
        void startVoiceTurnRef.current();
      }
    }, 80);
  };

  const togglePlayPause = () => {
    if (ttsPlaying) {
      audioRef.current?.pause();
      stopAndroidNativeTts();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setTtsPlaying(false);
    } else if (audioRef.current && audioRef.current.paused && audioRef.current.currentTime > 0) {
      audioRef.current.playbackRate = SPEEDS[ttsSpeedIdx];
      void audioRef.current.play();
    } else {
      void playTtsForIndex(
        assistantMessages.length > 0 ? Math.min(ttsMsgIndex, assistantMessages.length - 1) : 0,
      );
    }
  };

  const cycleSpeed = () => {
    const nextIdx = (ttsSpeedIdx + 1) % SPEEDS.length;
    setTtsSpeedIdx(nextIdx);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[nextIdx];
  };

  const jumpToSpoken = () => {
    const msg = assistantMessages[ttsMsgIndex];
    if (!msg) return;
    messageRefs.current[msg.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const toggleAsrDictation = async () => {
    setAsrError(null);
    setAsrStatus(null);
    if (recordingAsr) {
      if (tinyAsrSessionRef.current) {
        const session = tinyAsrSessionRef.current;
        tinyAsrSessionRef.current = null;
        setAsrLoading(true);
        setAsrStatus("Finalizing transcript...");
        try {
          await session.stop();
        } finally {
          setAsrLoading(false);
          setAsrStatus(null);
          setRecordingAsr(false);
        }
        return;
      }
      recognitionRef.current?.stop();
      recorderRef.current?.stop();
      setRecordingAsr(false);
      return;
    }

    // Optional offline Telegram TinyASR engine (WASM, ~33–39 MB pack)
    if (sttEngine === "tinyasr") {
      const pack = getTinyAsrPackForLanguage(activeLanguage);
      if (!tinyAsr.cachedMap[activeLanguage]) {
        setAsrError(
          `Download the TinyASR ${pack.label} (${pack.sizeLabel}) below to use offline speech-to-text.`,
        );
        return;
      }
      setAsrLoading(true);
      asrPrefixRef.current = input.trim();
      try {
        const session = await startTinyAsrLiveSession(activeLanguage, {
          onStatus: (msg) => setAsrStatus(msg),
          onTranscript: (text) => {
            if (!text) return;
            const prefix = asrPrefixRef.current;
            setInput(prefix ? `${prefix} ${text}` : text);
          },
          onError: (err) => {
            setAsrError(err.message);
            setAsrStatus(null);
            setRecordingAsr(false);
            setAsrLoading(false);
            tinyAsrSessionRef.current = null;
          },
        });
        tinyAsrSessionRef.current = session;
        setRecordingAsr(true);
      } catch (err) {
        setAsrError(
          err instanceof Error ? err.message : "Could not start TinyASR offline microphone.",
        );
        setAsrStatus(null);
      } finally {
        setAsrLoading(false);
      }
      return;
    }

    // Use native browser SpeechRecognition first (supports ta-IN Tamil & en-IN on Android Chrome, works offline with Google voice pack)
    const SpeechRecCtor = (
      window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      }
    ).SpeechRecognition ??
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).webkitSpeechRecognition;

    if (SpeechRecCtor) {
      try {
        const rec = new SpeechRecCtor();
        rec.lang = getSpeechLangCode(activeLanguage);
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
          if (transcript) {
            setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        };
        rec.onerror = (ev) => {
          setRecordingAsr(false);
          if (ev.error === "not-allowed") {
            setAsrError("Microphone permission denied.");
          } else if (ev.error === "network" && isBrowserOffline) {
            setAsrError(
              isTamil
                ? "Offline Tamil STT requires the Tamil speech pack in Android Google Speech Services settings."
                : "Offline STT requires an offline speech pack in Android Google Speech Services settings.",
            );
          } else if (ev.error !== "aborted" && ev.error !== "no-speech") {
            setAsrError(`Speech input error: ${ev.error || "unavailable"}.`);
          }
        };
        rec.onend = () => {
          setRecordingAsr(false);
          recognitionRef.current = null;
        };
        recognitionRef.current = rec;
        setRecordingAsr(true);
        rec.start();
        return;
      } catch {
        setRecordingAsr(false);
      }
    }

    if (isBrowserOffline || isCapacitorNativeApp()) {
      setAsrError(
        isCapacitorNativeApp()
          ? isTamil
            ? "Offline app-ல் online speech API இல்லை. Settings-ல் TinyASR pack download செய்யவும் அல்லது தமிழில் தட்டச்சு செய்யவும்."
            : "Online transcription isn't available inside the standalone APK. Download the offline TinyASR pack in Settings or use Android voice typing."
          : isTamil
            ? "Offline speech recognition is unavailable in this browser. Connect online or type in Tamil."
            : "Offline speech recognition is unavailable in this browser.",
      );
      return;
    }

    // Online fallback via /api/audio/transcribe
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      asrChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) asrChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(asrChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result !== "string") return;
          const b64 = reader.result.split(",")[1];
          if (!b64) return;
          setAsrLoading(true);
          try {
            const res = await fetch("/api/audio/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: b64,
                mimeType: blob.type || "audio/webm",
                task: "transcribe",
              }),
            });
            const data = await safeParseJsonResponse<{ text?: string; error?: string }>(
              res,
              "Online transcription server is unavailable right now.",
            );
            if (!res.ok) throw new Error(data.error || "ASR failed");
            if (data.text) {
              setInput((prev) => (prev ? `${prev} ${data.text}` : data.text ?? ""));
            }
          } catch (err) {
            setAsrError(err instanceof Error ? err.message : "Speech recognition failed.");
          } finally {
            setAsrLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      setRecordingAsr(true);
    } catch {
      setAsrError("Microphone permission denied or unavailable.");
    }
  };

  const handleImageAttach = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedImage({ dataUrl: reader.result, mime: file.type || "image/jpeg" });
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleContinueMessage = async (assistantMsgId: string) => {
    if (streaming || !activeThread || !isCpuOfflineMode || !selectedModelSpec.offlineGgufUrl) {
      return;
    }
    const targetMsg = activeThread.messages.find((m) => m.id === assistantMsgId);
    if (!targetMsg || !targetMsg.text.trim()) return;

    const targetThreadId = activeThread.id;
    const baseText = cleanTrailingIncompleteFragment(targetMsg.text);
    const continuePrompt = buildContinuationPrompt(baseText, activeLanguage);
    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    setContinuingMsgId(assistantMsgId);
    setOfflineStatus("Continuing story without repeating…");

    // Show cleaned base text immediately (removes broken foreign-script cutoff fragment)
    if (baseText !== targetMsg.text) {
      updateThread(targetThreadId, (t) => ({
        ...t,
        messages: t.messages.map((m) =>
          m.id === assistantMsgId ? { ...m, text: baseText } : m,
        ),
      }));
    }

    let streamedAdd = "";
    try {
      const result = await streamCpuOfflineChat(
        selectedModelSpec.offlineGgufUrl,
        [{ role: "user", text: continuePrompt }],
        {
          modelLabel: selectedModelSpec.displayName,
          language: activeLanguage,
          thinkingLevel: activeThread.thinkingLevel,
          voiceMode: false,
          isContinuation: true,
          signal: controller.signal,
          onStatus: (status) => setOfflineStatus(status),
          onDelta: (delta) => {
            setOfflineStatus(null);
            streamedAdd += delta;
            const deduped = stripContinuationOverlap(baseText, streamedAdd);
            const needsSpace =
              baseText.length > 0 &&
              deduped.length > 0 &&
              !/\s$/.test(baseText) &&
              !/^[\s.,!?।]/.test(deduped);
            updateThread(targetThreadId, (t) => ({
              ...t,
              messages: t.messages.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, text: `${baseText}${needsSpace ? " " : ""}${deduped}` }
                  : m,
              ),
            }));
          },
        },
      );
      const finalDeduped = stripContinuationOverlap(baseText, result.text);
      const needsSpace =
        baseText.length > 0 &&
        finalDeduped.length > 0 &&
        !/\s$/.test(baseText) &&
        !/^[\s.,!?।]/.test(finalDeduped);
      updateThread(targetThreadId, (t) => ({
        ...t,
        updatedAt: Date.now(),
        messages: t.messages.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                text: `${baseText}${needsSpace ? " " : ""}${finalDeduped}`.trim(),
                metrics: result.metrics,
                truncated: result.truncated && finalDeduped.length > 0,
              }
            : m,
        ),
      }));
    } catch (err) {
      updateThread(targetThreadId, (t) => ({
        ...t,
        messages: t.messages.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                truncated: false,
                error:
                  err instanceof Error ? err.message : "Could not continue this message.",
              }
            : m,
        ),
      }));
    } finally {
      setStreaming(false);
      setContinuingMsgId(null);
      setOfflineStatus(null);
      abortRef.current = null;
    }
  };

  const handleSend = async (promptOverride?: string) => {
    const prompt = (promptOverride ?? input).trim();
    if ((!prompt && !attachedImage) || streaming || !activeThread) return;

    const targetThreadId = activeThread.id;
    const sentImage = attachedImage;
    const userMsg: ChatMessage = {
      id: `m-u-${Date.now()}`,
      role: "user",
      text: prompt || "Analyze this attached image.",
      imagePreviewUrl: sentImage?.dataUrl,
      createdAt: Date.now(),
    };


    const assistantId = `m-a-${Date.now()}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      thought: "",
      createdAt: Date.now(),
    };

    setInput("");
    setAttachedImage(null);
    setStreaming(true);

    updateThread(targetThreadId, (t) => ({
      ...t,
      title: t.messages.length === 0 ? deriveThreadTitle(userMsg.text) : t.title,
      messages: [...t.messages, userMsg, assistantMsg],
      updatedAt: Date.now(),
    }));

    setTimeout(scrollToBottom, 40);

    let effectiveUserPrompt = userMsg.text;
    let ocrReadMeta: { chars: number; lang: string; text: string } | null = null;

    // If an image is attached:
    // - On web with cloud vision server: use /api/vision
    // - On offline/APK/text-only local CPU models: extract text with on-device OCR (Tesseract.js)
    //   and pass it straight to the local LLM so screenshots, notes & textbook pages actually work!
    if (sentImage) {
      const useOfflineOcr =
        isOfflineMode || isCpuOfflineMode || isCapacitorNativeApp() || isBrowserOffline;
      if (!useOfflineOcr) {
        try {
          const res = await fetch("/api/vision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: userMsg.text,
              imageBase64: sentImage.dataUrl.split(",")[1],
              mimeType: sentImage.mime,
              model: activeThread.model,
              thinkingLevel: activeThread.thinkingLevel,
            }),
          });
          const data = await safeParseJsonResponse<{
            text?: string;
            thought?: string;
            metrics?: ChatMessage["metrics"];
            error?: string;
          }>(
            res,
            "Image analysis requires the online server with a vision model and is unavailable in offline mode.",
          );
          if (!res.ok) throw new Error(data.error || "Image analysis failed.");
          updateThread(targetThreadId, (t) => ({
            ...t,
            messages: t.messages.map((m) =>
              m.id === assistantId
                ? { ...m, text: data.text ?? "", thought: data.thought, metrics: data.metrics }
                : m,
            ),
          }));
        } catch (err) {
          updateThread(targetThreadId, (t) => ({
            ...t,
            messages: t.messages.map((m) =>
              m.id === assistantId
                ? { ...m, error: err instanceof Error ? err.message : "Vision request failed." }
                : m,
            ),
          }));
        } finally {
          setStreaming(false);
        }
        return;
      }

      try {
        const ocrResult = await extractTextFromImage(
          sentImage.dataUrl,
          activeLanguage,
          (status) => setOfflineStatus(status),
        );
        if (!ocrResult.isReadable) {
          updateThread(targetThreadId, (t) => ({
            ...t,
            messages: t.messages.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    error:
                      "I couldn't read clear text from this image in offline mode. Offline OCR works best on clear screenshots, documents, and textbook pages — not stylized graphics or photos. For full visual image understanding, please use the online web app with a vision model.",
                  }
                : m,
            ),
          }));
          setStreaming(false);
          setOfflineStatus(null);
          return;
        }
        effectiveUserPrompt = buildOcrAugmentedPrompt(
          ocrResult.text,
          userMsg.text,
          activeLanguage,
        );
        ocrReadMeta = {
          chars: ocrResult.text.length,
          lang: ocrResult.langUsed,
          text: ocrResult.text,
        };
        setOfflineStatus("Text read from image. Generating answer…");
      } catch (err) {
        updateThread(targetThreadId, (t) => ({
          ...t,
          messages: t.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  error:
                    err instanceof Error && /fetch|network|load/i.test(err.message)
                      ? "First-time OCR needs a quick internet connection (~4 MB language pack), then works completely offline. Please connect once and retry."
                      : `Could not read text from this image: ${err instanceof Error ? err.message : "OCR failed."}`,
                }
              : m,
          ),
        }));
        setStreaming(false);
        setOfflineStatus(null);
        return;
      }

      // If no local offline model is selected (e.g. cloud model inside offline APK),
      // return the extracted OCR text directly instead of failing!
      if (!activeThread.offlineModelId && ocrReadMeta) {
        const ocrText = ocrReadMeta.text;
        updateThread(targetThreadId, (t) => ({
          ...t,
          updatedAt: Date.now(),
          messages: t.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: `**Text read from image (on-device OCR):**\n\n${ocrText}`,
                }
              : m,
          ),
        }));
        setStreaming(false);
        setOfflineStatus(null);
        return;
      }
    }

    const historyPayload = sanitizeChatTurns(
      [...activeThread.messages, { role: "user" as const, text: effectiveUserPrompt }]
        .filter((m) => m.text.trim().length > 0 && !("error" in m && m.error))
        .map((m) => ({
          role: m.role,
          text: m.text,
        })),
    );

    const controller = new AbortController();
    abortRef.current = controller;

    // Route offline WebGPU/CPU models locally (works completely offline once cached)
    if (activeThread.offlineModelId) {
      if (ocrReadMeta) {
        const preview = ocrReadMeta.text.slice(0, 600);
        const metaLang = ocrReadMeta.lang;
        const hasMore = ocrReadMeta.text.length > 600;
        updateThread(targetThreadId, (t) => ({
          ...t,
          messages: t.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  thought: `Text read on-device via OCR (${metaLang}):\n\n${preview}${hasMore ? "…" : ""}`,
                }
              : m,
          ),
        }));
      }

      const resumeAfterSpeaking = () => {
        if (!voiceChatActiveRef.current) return;
        if (voiceMutedRef.current) {
          setVoicePhaseSafe("listening");
          return;
        }
        voiceResumeTimerRef.current = window.setTimeout(() => {
          if (voiceChatActiveRef.current && !voiceMutedRef.current) {
            void startVoiceTurnRef.current();
          }
        }, 350);
      };
      const streamingSpeaker = voiceChatActiveRef.current
        ? createStreamingVoiceSpeaker(resumeAfterSpeaking)
        : null;

      try {
        if (isCpuOfflineMode && selectedModelSpec.offlineGgufUrl) {
          setOfflineStatus("Loading local model on CPU (WebAssembly)…");
          const result = await streamCpuOfflineChat(
            selectedModelSpec.offlineGgufUrl,
            historyPayload,
            {
              modelLabel: selectedModelSpec.displayName,
              language: activeLanguage,
              thinkingLevel: activeThread.thinkingLevel,
              voiceMode: voiceChatActiveRef.current,
              signal: controller.signal,
              onStatus: (status) => {
                setOfflineStatus(status);
              },
              onDelta: (delta) => {
                setOfflineStatus(null);
                streamingSpeaker?.pushDelta(delta);
                updateThread(targetThreadId, (t) => ({
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantId ? { ...m, text: m.text + delta } : m,
                  ),
                }));
              },
            },
          );
          updateThread(targetThreadId, (t) => ({
            ...t,
            updatedAt: Date.now(),
            messages: t.messages.map((m) =>
              m.id === assistantId
                ? { ...m, metrics: result.metrics, truncated: result.truncated }
                : m,
            ),
          }));
          setTtsVisible(true);
          setTtsMsgIndex(assistantMessages.length);
          if (streamingSpeaker) {
            void streamingSpeaker.finish(result.text);
          } else if (voiceChatActiveRef.current) {
            resumeAfterSpeaking();
          }
        } else {
          setOfflineStatus("Loading local model onto WebGPU…");
          const result = await streamOfflineChat(activeThread.offlineModelId, historyPayload, {
            fallbackF32Id: selectedModelSpec.offlineFallbackF32Id,
            hasCpuFallback: hasGgufSupport,
            language: activeLanguage,
            signal: controller.signal,
            onStatus: (status) => {
              setOfflineStatus(status);
            },
            onResetDelta: () => {
              streamingSpeaker?.cancel();
              updateThread(targetThreadId, (t) => ({
                ...t,
                messages: t.messages.map((m) => (m.id === assistantId ? { ...m, text: "" } : m)),
              }));
            },
            onDelta: (delta) => {
              setOfflineStatus(null);
              streamingSpeaker?.pushDelta(delta);
              updateThread(targetThreadId, (t) => ({
                ...t,
                messages: t.messages.map((m) =>
                  m.id === assistantId ? { ...m, text: m.text + delta } : m,
                ),
              }));
            },
          });
          updateThread(targetThreadId, (t) => ({
            ...t,
            updatedAt: Date.now(),
            messages: t.messages.map((m) =>
              m.id === assistantId ? { ...m, metrics: result.metrics } : m,
            ),
          }));
          setTtsVisible(true);
          setTtsMsgIndex(assistantMessages.length);
          if (streamingSpeaker) {
            void streamingSpeaker.finish(result.text);
          } else if (voiceChatActiveRef.current) {
            resumeAfterSpeaking();
          }
        }
      } catch (err) {
        streamingSpeaker?.cancel();
        const rawErr =
          err instanceof Error ? err.message : "Local offline inference failed on this device.";
        const wasAborted =
          controller.signal.aborted ||
          (err as { name?: string })?.name === "AbortError" ||
          /operation aborted|aborted/i.test(rawErr);
        if (voiceChatActiveRef.current && !wasAborted) {
          stopVoiceChat();
        }
        updateThread(targetThreadId, (t) => ({
          ...t,
          messages: t.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  error: wasAborted ? "Stopped." : rawErr,
                }
              : m,
          ),
        }));
      } finally {
        setStreaming(false);
        setOfflineStatus(null);
        abortRef.current = null;
      }
      return;
    }

    // Give a clear actionable error when attempting to call a cloud model while offline or in the standalone APK
    if (isBrowserOffline || isCapacitorNativeApp()) {
      updateThread(targetThreadId, (t) => ({
        ...t,
        messages: t.messages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                error: firstCachedOfflineSpec
                  ? `${selectedModelSpec.displayName} is a cloud model and requires the web server. Switch to ${firstCachedOfflineSpec.displayName} (Ready offline).`
                  : `${selectedModelSpec.displayName} is a cloud model and requires the web server. Download an offline model in Model Manager to chat inside this app.`,
              }
            : m,
        ),
      }));
      setStreaming(false);
      abortRef.current = null;
      return;
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: historyPayload,
          model: activeThread.model,
          thinkingLevel: activeThread.thinkingLevel,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errData = await safeParseJsonResponse<{ error?: string }>(
          response,
          `Cloud chat server returned an unexpected response (${response.status}).`,
        ).catch(() => ({ error: undefined }));
        throw new Error(errData.error || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          const event = JSON.parse(payloadStr) as {
            type: "text" | "thought" | "done" | "error";
            delta?: string;
            message?: string;
            metrics?: ChatMessage["metrics"];
          };

          if (event.type === "text" && event.delta) {
            updateThread(targetThreadId, (t) => ({
              ...t,
              messages: t.messages.map((m) =>
                m.id === assistantId ? { ...m, text: m.text + event.delta } : m,
              ),
            }));
          } else if (event.type === "thought" && event.delta) {
            setExpandedThoughts((prev) =>
              prev[assistantId] === undefined ? { ...prev, [assistantId]: true } : prev,
            );
            updateThread(targetThreadId, (t) => ({
              ...t,
              messages: t.messages.map((m) =>
                m.id === assistantId
                  ? { ...m, thought: (m.thought ?? "") + event.delta }
                  : m,
              ),
            }));
          } else if (event.type === "done" && event.metrics) {
            updateThread(targetThreadId, (t) => ({
              ...t,
              updatedAt: Date.now(),
              messages: t.messages.map((m) =>
                m.id === assistantId ? { ...m, metrics: event.metrics } : m,
              ),
            }));
            setTtsVisible(true);
            setTtsMsgIndex(assistantMessages.length);
          } else if (event.type === "error") {
            updateThread(targetThreadId, (t) => ({
              ...t,
              messages: t.messages.map((m) =>
                m.id === assistantId
                  ? { ...m, error: event.message || "Generation failed." }
                  : m,
              ),
            }));
          }
        }
      }
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") {
        updateThread(targetThreadId, (t) => ({
          ...t,
          messages: t.messages.map((m) =>
            m.id === assistantId && !m.text ? { ...m, error: "Generation stopped." } : m,
          ),
        }));
      } else {
        const rawMsg = err instanceof Error ? err.message : "Failed to reach server.";
        const isFetchError =
          err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(rawMsg);
        const friendlyMsg = isFetchError
          ? firstCachedOfflineSpec
            ? `Cannot reach the cloud server for ${selectedModelSpec.displayName}. Check your connection or switch to ${firstCachedOfflineSpec.displayName} (Ready offline).`
            : `Cannot reach the cloud server for ${selectedModelSpec.displayName}. Check your internet connection or download an offline WebGPU model in Model Manager.`
          : rawMsg;
        updateThread(targetThreadId, (t) => ({
          ...t,
          messages: t.messages.map((m) =>
            m.id === assistantId ? { ...m, error: friendlyMsg } : m,
          ),
        }));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  handleSendRef.current = handleSend;

  if (!activeThread) return null;

  const latestAssistantMsg = assistantMessages[assistantMessages.length - 1];
  const estInputTokens = Math.max(
    1,
    Math.round(
      (activeThread.messages
        .filter((m) => m.role === "user")
        .reduce((s, m) => s + m.text.length, 0) || 0) / 4,
    ),
  );
  const estOutputTokens =
    streaming && latestAssistantMsg && !latestAssistantMsg.metrics
      ? approxTokenCount(latestAssistantMsg.text)
      : (lastAssistantMetrics?.approxTokens ?? 0);

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white dark:bg-[#0D1117]">
      {/* Authentic Google AI Edge Gallery AI Chat Sub-Header */}
      <div className="shrink-0 border-b border-[#ECEEF2] bg-white px-3 py-2.5 sm:px-5 dark:border-[#222834] dark:bg-[#141922]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Gallery"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1F2937] hover:bg-[#F3F4F6] dark:text-[#E6EDF3] dark:hover:bg-[#1E2530]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 flex-col items-center">
            <div className="flex items-center gap-1.5 text-[15px] font-semibold text-[#C74E31] dark:text-[#F29979]">
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span className="font-display whitespace-nowrap">AI Chat</span>
            </div>

            <div className="mt-1 flex items-center gap-1.5 rounded-full bg-[#F1F3F6] px-2.5 py-0.5 dark:bg-[#1D2430]">
              <Download
                className={`h-3 w-3 shrink-0 ${
                  isOfflineModelCached
                    ? "text-[#0F9D58] dark:text-[#6DD58C]"
                    : "text-[#C74E31] dark:text-[#F29979]"
                }`}
              />
              {chatModels.length > 1 ? (
                <select
                  aria-label="Select offline chat model"
                  value={selectedModelSpec.id}
                  onChange={(e) => {
                    const chosen = chatModels.find((m) => m.id === e.target.value);
                    if (!chosen) return;
                    const isMlc = Boolean(chosen.offlineWebLlmId?.endsWith("-MLC"));
                    updateThread(activeThread.id, (t) => ({
                      ...t,
                      model: chosen.runtimeModelId as "gemini-helium" | "gemini-3.5-flash-lite",
                      modelDisplayName: chosen.displayName,
                      offlineModelId: chosen.offlineWebLlmId,
                      offlineEngine: isMlc ? t.offlineEngine ?? "cpu" : "cpu",
                    }));
                  }}
                  className="max-w-[230px] cursor-pointer truncate bg-transparent pr-1 text-xs font-medium text-[#1F2937] focus:outline-none sm:max-w-[300px] dark:text-[#E6EDF3]"
                >
                  {chatModels.map((m) => {
                    const ready = Boolean(m.offlineGgufUrl && cpuCachedMap[m.offlineGgufUrl]);
                    return (
                      <option
                        key={m.id}
                        value={m.id}
                        className="bg-white text-[#111827] dark:bg-[#141922] dark:text-[#E6EDF3]"
                      >
                        {m.displayName} ({m.sizeLabel}){ready ? " · Ready" : ""}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <span className="max-w-[240px] truncate text-xs font-medium text-[#1F2937] sm:max-w-[320px] dark:text-[#E6EDF3]">
                  {selectedModelSpec.displayName}
                  {isOfflineModelCached ? " (Ready)" : ""}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setShowConfig((v) => !v)}
              aria-label="Chat model settings"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                showConfig
                  ? "bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]"
                  : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
              }`}
            >
              <SlidersHorizontal className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              aria-label="Conversation history"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                showHistory
                  ? "bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]"
                  : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
              }`}
            >
              <History className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Optional Thinking level quick popover */}
        {showConfig && (
          <ChatSettingsPanel
            thinkingLevel={activeThread.thinkingLevel}
            isCpuOfflineMode={isCpuOfflineMode}
            isOfflineMode={isOfflineMode}
            hasGgufSupport={hasGgufSupport}
            hasWebGpuSupport={hasWebGpuSupport}
            activeLanguage={activeLanguage}
            sttEngine={sttEngine}
            tinyAsrCached={Boolean(tinyAsr.cachedMap[activeLanguage])}
            tinyAsrDownloading={tinyAsr.downloadingLang === activeLanguage}
            tinyAsrProgress={tinyAsr.downloadProgress}
            ttsEngine={ttsEngine}
            piperVoiceId={piperVoiceId}
            piperCached={Boolean(piperTts.cachedVoices[piperVoiceId])}
            piperDownloading={piperTts.downloadingVoiceId === piperVoiceId}
            piperProgress={piperTts.downloadProgress}
            onSelectThinkingLevel={(lvl) =>
              updateThread(activeThread.id, (t) => ({ ...t, thinkingLevel: lvl }))
            }
            onSelectLanguage={(lang) =>
              updateThread(activeThread.id, (t) => ({ ...t, language: lang }))
            }
            onSelectSttEngine={(eng) => {
              setAsrError(null);
              setSttEngine(eng);
            }}
            onDownloadTinyAsr={() => {
              setAsrError(null);
              void tinyAsr.downloadPack(activeLanguage);
            }}
            onRemoveTinyAsr={() => void tinyAsr.removePack(activeLanguage)}
            onSelectTtsEngine={(eng) => {
              setTtsError(null);
              setTtsEngine(eng);
            }}
            onSelectPiperVoice={setPiperVoiceId}
            onDownloadPiper={() => {
              setTtsError(null);
              void piperTts.downloadVoice(piperVoiceId);
            }}
            onRemovePiper={() => void piperTts.removeVoice(piperVoiceId)}
            onSelectOfflineEngine={(eng) =>
              updateThread(activeThread.id, (t) => ({ ...t, offlineEngine: eng }))
            }
          />
        )}

        {/* Authentic TTS Audio Control Bar (Screenshot 1) */}
        {(ttsVisible || assistantMessages.length > 0) && (
          <div className="mx-auto mt-2.5 flex max-w-3xl flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={togglePlayPause}
              disabled={ttsLoading || assistantMessages.length === 0}
              aria-label={ttsPlaying ? "Pause speech playback" : "Play assistant speech"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#D7E7FA] text-[#1A5FB4] transition-colors hover:bg-[#C1D8F5] disabled:opacity-50 dark:bg-[#1E334D] dark:text-[#86B7FE]"
            >
              {ttsLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : ttsPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void playTtsForIndex(ttsMsgIndex - 1)}
              disabled={ttsMsgIndex <= 0 || ttsLoading}
              aria-label="Previous spoken reply"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F3F6] text-[#4B5563] hover:bg-[#E2E6EC] disabled:opacity-40 dark:bg-[#1D2430] dark:text-[#9AA5B4]"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void playTtsForIndex(ttsMsgIndex + 1)}
              disabled={ttsMsgIndex >= assistantMessages.length - 1 || ttsLoading}
              aria-label="Next spoken reply"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F3F6] text-[#4B5563] hover:bg-[#E2E6EC] disabled:opacity-40 dark:bg-[#1D2430] dark:text-[#9AA5B4]"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={jumpToSpoken}
              className="h-8 rounded-full bg-[#D7E7FA] px-3 text-xs font-medium text-[#1A5FB4] transition-colors hover:bg-[#C1D8F5] dark:bg-[#1E334D] dark:text-[#86B7FE]"
            >
              Jump to spoken
            </button>
            <button
              type="button"
              onClick={cycleSpeed}
              className="h-8 rounded-full bg-[#F1F3F6] px-2.5 font-mono text-xs font-medium tabular-nums text-[#374151] hover:bg-[#E2E6EC] dark:bg-[#1D2430] dark:text-[#C9D1D9]"
            >
              {SPEEDS[ttsSpeedIdx].toFixed(SPEEDS[ttsSpeedIdx] % 1 === 0 ? 1 : 2)}x
            </button>
            <button
              type="button"
              onClick={() => {
                ttsRunIdRef.current++;
                audioRef.current?.pause();
                stopAndroidNativeTts();
                if (typeof window !== "undefined" && "speechSynthesis" in window) {
                  window.speechSynthesis.cancel();
                }
                setTtsPlaying(false);
                setTtsVisible(false);
              }}
              aria-label="Close audio bar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1F2937] text-white hover:bg-[#111827] dark:bg-[#E6EDF3] dark:text-[#0D1117]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {ttsError && (
          <p className="mx-auto mt-1.5 max-w-3xl text-center text-xs text-[#C5221F] dark:text-[#F28B82]">
            {ttsError}
          </p>
        )}
      </div>

      {/* History Slide-Over Drawer */}
      {showHistory && (
        <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-label="Chat history">
          <button
            type="button"
            onClick={() => setShowHistory(false)}
            aria-label="Dismiss history"
            className="fixed inset-0 bg-black/30"
          />
          <div className="relative z-10 flex h-full w-72 flex-col border-l border-[#E4E7EC] bg-white p-4 shadow-xl dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex items-center justify-between pb-3">
              <span className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Chat History
              </span>
              <button
                type="button"
                onClick={handleNewChat}
                className="rounded-lg bg-[#1A73E8] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#1557B0]"
              >
                New chat
              </button>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto">
              {threads.map((thr) => (
                <div
                  key={thr.id}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-2 ${
                    thr.id === activeThread.id
                      ? "bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]"
                      : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1C2330]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(thr.id);
                      setShowHistory(false);
                    }}
                    className="min-w-0 flex-1 truncate text-left text-xs font-medium"
                  >
                    {thr.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteThread(thr.id)}
                    aria-label={`Delete ${thr.title}`}
                    className="rounded p-1 text-[#6B7280] hover:text-[#C5221F]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Scrollable Chat Stream */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative flex-1 overflow-y-auto px-4 py-5 sm:px-6"
      >
        {activeThread.messages.length === 0 ? (
          <div className="mx-auto flex min-h-full max-w-xl flex-col items-center py-4 text-center">
            <div className="my-auto w-full">
              <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F8FAFC]">
                {isTamil ? "தமிழில் உரையாடுங்கள்" : "Offline AI Chat"}
              </h2>
              <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
                {isTamil
                  ? `${selectedModelSpec.displayName} (${selectedModelSpec.sizeLabel}) — தமிழ், Tanglish மற்றும் ஆங்கிலம்.`
                  : `Running ${selectedModelSpec.displayName} (${selectedModelSpec.sizeLabel}) offline on CPU with Tamil, English & Voice Chat.`}
              </p>
              <div className="mt-5 grid w-full gap-2">
                {starterPrompts.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void handleSend(sample)}
                    className="rounded-xl border border-[#E4E7EC] bg-[#FAFBFC] px-4 py-3 text-left text-sm text-[#374151] transition-colors hover:border-[#4D6E94]/50 hover:bg-[#F2F6FA] dark:border-[#242B37] dark:bg-[#141922] dark:text-[#C9D1D9]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-5">
            {activeThread.messages.map((msg) => {
              const isUser = msg.role === "user";
              const thoughtOpen = Boolean(expandedThoughts[msg.id]);

              return (
                <div
                  key={msg.id}
                  ref={(el) => {
                    messageRefs.current[msg.id] = el;
                  }}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  {isUser ? (
                    <>
                      <span className="mb-1 pr-1 text-[11px] font-medium text-[#6B7280] dark:text-[#8B949E]">
                        You
                      </span>
                      <div className="max-w-[85%] space-y-2 rounded-2xl bg-[#4D6E94] px-4 py-2.5 text-[14.5px] leading-relaxed text-white">
                        {msg.imagePreviewUrl && (
                          <img
                            src={msg.imagePreviewUrl}
                            alt="User attachment"
                            className="max-h-48 rounded-lg object-cover"
                          />
                        )}
                        <div>{msg.text}</div>
                      </div>
                    </>
                  ) : (
                    <div className="w-full space-y-2">
                      <span className="block text-[11.5px] font-semibold text-[#1F2937] dark:text-[#E6EDF3]">
                        {msg.metrics?.executionMode === "offline-cpu"
                          ? "Model on CPU · Offline"
                          : msg.metrics?.executionMode === "offline-webgpu"
                            ? "Model on WebGPU · Offline"
                            : isCpuOfflineMode
                              ? "Model on CPU · Offline"
                              : isOfflineMode
                                ? "Model on WebGPU · Offline"
                                : `Model on ${accelerator}`}
                      </span>

                      {msg.thought && (
                        <div>
                          <button
                            type="button"
                            aria-expanded={thoughtOpen}
                            onClick={() =>
                              setExpandedThoughts((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }))
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#374151] hover:text-[#111827] dark:text-[#C9D1D9]"
                          >
                            <span>Show thinking</span>
                            {thoughtOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {thoughtOpen && (
                            <div className="mt-2 ml-1 border-l border-[#D0D5DD] pl-3.5 text-[13px] leading-relaxed whitespace-pre-wrap text-[#4B5563] dark:border-[#303948] dark:text-[#9AA5B4]">
                              {msg.thought}
                            </div>
                          )}
                        </div>
                      )}

                      {msg.error ? (
                        <div className="space-y-2 rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                          <div>{msg.error}</div>
                          {isOfflineMode &&
                            !isCpuOfflineMode &&
                            hasGgufSupport &&
                            isGpuDeviceLostError(msg.error) && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateThread(activeThread.id, (t) => ({
                                    ...t,
                                    offlineEngine: "cpu",
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F9D58] px-3 py-1 text-xs font-medium text-white hover:bg-[#0B8043]"
                              >
                                Switch to CPU Safe Mode ({selectedModelSpec.offlineGgufSizeLabel})
                              </button>
                            )}
                        </div>
                      ) : msg.text ? (
                        <div className="space-y-2">
                          <FormattedText content={msg.text} />
                          {msg.truncated && !streaming && (
                            <button
                              type="button"
                              disabled={continuingMsgId === msg.id}
                              onClick={() => void handleContinueMessage(msg.id)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D5DD] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#1A73E8] transition-colors hover:bg-[#E8F0FE] disabled:opacity-60 dark:border-[#303948] dark:bg-[#161D29] dark:text-[#7BB4FF] dark:hover:bg-[#1E2A3D]"
                            >
                              {continuingMsgId === msg.id && (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              )}
                              <span>{isTamil ? "தொடர்ந்து எழுது (Continue)" : "Continue"}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-sm text-[#6B7280] dark:text-[#8B949E]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1A73E8]" />
                          <span>{offlineStatus || "Thinking…"}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Pinned Telemetry Strip + Floating Composer */}
      <div className="relative shrink-0 bg-white px-3 pt-2 pb-3 sm:px-5 dark:bg-[#0D1117]">
        {showScrollBtn && (
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            className="absolute -top-11 right-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#93C5FD]/60 bg-[#C7DFFB]/95 text-[#1A5FB4] shadow-md backdrop-blur hover:bg-[#B2D2FA] dark:border-[#2F4F75] dark:bg-[#1E334D]/95 dark:text-[#86B7FE]"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        )}
        <div className="mx-auto max-w-3xl space-y-2.5">
          {showMetrics && (
            <div className="space-y-1.5 px-1 [@media(max-height:520px)]:hidden">
              <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                <div>
                  <div className="text-[#6B7280] dark:text-[#8B949E]">Speed</div>
                  <div className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {lastAssistantMetrics?.tokensPerSec ?? "—"} tok/s{" "}
                    <span className="font-normal text-[#6B7280]">decode</span>
                  </div>
                  <div className="text-[10.5px] text-[#6B7280] dark:text-[#8B949E]">
                    TTFT: {formatDurationMs(lastAssistantMetrics?.ttftMs)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6B7280] dark:text-[#8B949E]">Tokens</div>
                  <div className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {estInputTokens} in / {estOutputTokens} out
                  </div>
                  <div className="text-[10.5px] text-[#6B7280] dark:text-[#8B949E]">
                    {estInputTokens + estOutputTokens} total
                  </div>
                </div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[#6B7280] dark:text-[#8B949E]">Profile</div>
                    <div className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {selectedModelSpec.sizeLabel}
                    </div>
                    <div className="text-[10.5px] text-[#6B7280] dark:text-[#8B949E]">
                      {selectedModelSpec.minMemoryGb} GB target RAM
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowStatsInfo((v) => !v)}
                    aria-label="Runtime stats info"
                    className="rounded-full p-1 text-[#6B7280] hover:bg-[#F3F4F6] dark:text-[#8B949E]"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {showStatsInfo && (
                <p className="rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] text-[#4B5563] dark:bg-[#141922] dark:text-[#9AA5B4]">
                  {isCpuOfflineMode
                    ? "Speed and TTFT are measured live from the local CPU WebAssembly (llama.cpp) engine on your device."
                    : isOfflineMode
                      ? "Speed and TTFT are measured live from the local WebGPU engine on your device."
                      : "Speed and TTFT are measured live from the server stream. Profile size reflects the selected Edge Gallery model card."}
                </p>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-[#6B7280] dark:text-[#8B949E]">Context</span>
                  <span className="font-medium text-[#374151] dark:text-[#C9D1D9]">
                    {contextTokensUsed} / {maxContextTokens} ({contextPct}%)
                  </span>
                </div>
                <div className="relative h-1 w-full overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#242B37]">
                  <div
                    className="h-full rounded-full bg-[#1A73E8] transition-all"
                    style={{ width: `${Math.max(contextPct, contextTokensUsed > 0 ? 2 : 0)}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-px bg-[#98A2B3]"
                    style={{ left: `${trimMarkerPct}%` }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-0.5 text-right text-[10px] text-[#6B7280] dark:text-[#8B949E]">
                  {isCpuOfflineMode
                    ? `Auto-trim (~${cpuChatConfig.historyTokenBudget} tok history)`
                    : "75% compress"}
                </div>
              </div>
            </div>
          )}

          {asrStatus && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F9D58] dark:text-[#6DD58C]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#0F9D58]" />
              <span>{asrStatus}</span>
            </div>
          )}

          {asrError && (
            <div className="text-xs text-[#C5221F] dark:text-[#F28B82]">{asrError}</div>
          )}

          {!showConfig && sttEngine === "tinyasr" && !tinyAsr.cachedMap[activeLanguage] && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#C6EBD5] bg-[#EEFBF3] px-3.5 py-2.5 text-xs dark:border-[#1E4A31] dark:bg-[#10261A]">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-[#0B6B38] dark:text-[#6DD58C]">
                  {tinyAsr.downloadingLang === activeLanguage
                    ? tinyAsr.downloadText || "Downloading TinyASR pack..."
                    : `TinyASR ${getTinyAsrPackForLanguage(activeLanguage).label} (${getTinyAsrPackForLanguage(activeLanguage).sizeLabel}) for offline ${isTamil ? "Tamil" : "English"} STT`}
                </div>
                {tinyAsr.downloadError && (
                  <div className="mt-0.5 text-[#C5221F] dark:text-[#F28B82]">
                    {tinyAsr.downloadError}
                  </div>
                )}
                {tinyAsr.downloadingLang === activeLanguage && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#CBEBD8] dark:bg-[#1A3E2A]">
                    <div
                      className="h-full rounded-full bg-[#0F9D58] transition-all"
                      style={{ width: `${Math.max(2, Math.round(tinyAsr.downloadProgress * 100))}%` }}
                    />
                  </div>
                )}
              </div>
              {tinyAsr.downloadingLang !== activeLanguage && (
                <button
                  type="button"
                  onClick={() => {
                    setAsrError(null);
                    void tinyAsr.downloadPack(activeLanguage);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0F9D58] px-3.5 py-1.5 font-medium text-white hover:bg-[#0B8043]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download STT</span>
                </button>
              )}
            </div>
          )}

          {!showConfig && isTamil && ttsEngine === "piper" && !piperTts.cachedVoices[piperVoiceId] && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#C6EBD5] bg-[#EEFBF3] px-3.5 py-2.5 text-xs dark:border-[#1E4A31] dark:bg-[#10261A]">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-[#0B6B38] dark:text-[#6DD58C]">
                  {piperTts.downloadingVoiceId === piperVoiceId
                    ? piperTts.downloadText || "Downloading Piper Tamil voice..."
                    : `Piper ${getPiperVoiceSpec(piperVoiceId).label} (${getPiperVoiceSpec(piperVoiceId).sizeLabel}) for offline Tamil voice replies`}
                </div>
                {piperTts.downloadError && (
                  <div className="mt-0.5 text-[#C5221F] dark:text-[#F28B82]">
                    {piperTts.downloadError}
                  </div>
                )}
                {piperTts.downloadingVoiceId === piperVoiceId && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#CBEBD8] dark:bg-[#1A3E2A]">
                    <div
                      className="h-full rounded-full bg-[#0F9D58] transition-all"
                      style={{
                        width: `${Math.max(2, Math.round(piperTts.downloadProgress * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </div>
              {piperTts.downloadingVoiceId !== piperVoiceId && (
                <button
                  type="button"
                  onClick={() => {
                    setTtsError(null);
                    void piperTts.downloadVoice(piperVoiceId);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0F9D58] px-3.5 py-1.5 font-medium text-white hover:bg-[#0B8043]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download TTS</span>
                </button>
              )}
            </div>
          )}

          {isBrowserOffline && !isOfflineMode && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#F5C689] bg-[#FEF7EC] px-3.5 py-2.5 text-xs dark:border-[#634014] dark:bg-[#2B1F11]">
              <span className="text-[#9A5300] dark:text-[#F6C177]">
                {firstCachedOfflineSpec
                  ? `You're offline — ${selectedModelSpec.displayName} needs internet.`
                  : `You're offline — ${selectedModelSpec.displayName} needs internet. Download a local model while online.`}
              </span>
              {firstCachedOfflineSpec && (
                <button
                  type="button"
                  onClick={() =>
                    updateThread(activeThread.id, (t) => {
                      const hasCpuCache = Boolean(
                        firstCachedOfflineSpec.offlineGgufUrl &&
                          cpuCachedMap[firstCachedOfflineSpec.offlineGgufUrl],
                      );
                      const hasGpuCache = Boolean(
                        firstCachedOfflineSpec.offlineWebLlmId &&
                          cachedMap[firstCachedOfflineSpec.offlineWebLlmId],
                      );
                      return {
                        ...t,
                        model: firstCachedOfflineSpec.runtimeModelId as
                          | "gemini-helium"
                          | "gemini-3.5-flash-lite",
                        modelDisplayName: firstCachedOfflineSpec.displayName,
                        offlineModelId: firstCachedOfflineSpec.offlineWebLlmId,
                        offlineEngine: hasCpuCache && !hasGpuCache ? "cpu" : "webgpu",
                      };
                    })
                  }
                  className="shrink-0 rounded-full bg-[#B06000] px-3 py-1 font-medium text-white hover:bg-[#8E4D00]"
                >
                  Use {firstCachedOfflineSpec.displayName}
                </button>
              )}
            </div>
          )}

          {isOfflineMode && !isOfflineModelCached && activeThread.offlineModelId && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#DCE6F7] bg-[#F3F7FD] px-3.5 py-2.5 text-xs dark:border-[#243855] dark:bg-[#162235]">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-[#0B57D0] dark:text-[#86B7FE]">
                  {isThisDownloading
                    ? `${downloadText || "Downloading model…"} (${downloadPercent}%)`
                    : isCpuOfflineMode
                      ? `${selectedModelSpec.displayName} (${selectedModelSpec.offlineGgufSizeLabel || "GGUF"}) isn't downloaded for CPU Safe Mode yet`
                      : `${selectedModelSpec.displayName} (${selectedModelSpec.offlineSizeLabel || selectedModelSpec.sizeLabel}) isn't cached yet`}
                </div>
                {errorMap[activeThread.offlineModelId] && (
                  <div className="mt-0.5 text-[#C5221F] dark:text-[#F28B82]">
                    {errorMap[activeThread.offlineModelId]}
                  </div>
                )}
                {isThisDownloading && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#D7E7FA] dark:bg-[#22344F]">
                    <div
                      className="h-full rounded-full bg-[#1A73E8] transition-all"
                      style={{ width: `${Math.max(2, downloadPercent)}%` }}
                    />
                  </div>
                )}
              </div>
              {!isThisDownloading && (
                <button
                  type="button"
                  onClick={() => {
                    if (isCpuOfflineMode && selectedModelSpec.offlineGgufUrl) {
                      void downloadCpuModel(
                        activeThread.offlineModelId!,
                        selectedModelSpec.offlineGgufUrl,
                      );
                    } else {
                      void downloadModel(activeThread.offlineModelId!);
                    }
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1A73E8] px-3.5 py-1.5 font-medium text-white hover:bg-[#1557B0]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isCpuOfflineMode ? "Download CPU GGUF" : "Download"}</span>
                </button>
              )}
            </div>
          )}

          {/* Inline green banner replaced by full-screen VoiceModeOverlay */}

          {/* Floating rounded composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="rounded-2xl border border-[#DCE1E8] bg-white p-3 shadow-sm dark:border-[#2A3240] dark:bg-[#141922]"
          >
            {attachedImage && (
              <div className="mb-2 flex items-center gap-2">
                <img
                  src={attachedImage.dataUrl}
                  alt="Attached preview"
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  className="text-xs text-[#C5221F] hover:underline"
                >
                  Remove image
                </button>
              </div>
            )}

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              rows={1}
              placeholder={isTamil ? "தமிழில் தட்டச்சு செய்க..." : "Type prompt..."}
              aria-label="Type prompt"
              className="max-h-28 min-h-[28px] w-full resize-none bg-transparent px-1 text-[14.5px] text-[#111827] placeholder-[#6B7280] focus:outline-none dark:text-[#E6EDF3]"
            />

            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageAttach(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach image"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D0D5DD] text-[#374151] hover:bg-[#F3F4F6] dark:border-[#303948] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void togglePlayPause()}
                  disabled={assistantMessages.length === 0}
                  aria-label="Play latest response aloud"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#DCE9FA] text-[#1A5FB4] hover:bg-[#C7DFFB] disabled:opacity-45 dark:bg-[#1E334D] dark:text-[#86B7FE]"
                >
                  <AudioWaveform className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateThread(activeThread.id, (t) => ({
                      ...t,
                      language: isTamil ? "en" : "ta",
                    }))
                  }
                  aria-label="Toggle Tamil or English language"
                  className={`inline-flex h-8 items-center rounded-full px-2.5 text-[11.5px] font-semibold transition-colors ${
                    isTamil
                      ? "bg-[#1A73E8] text-white"
                      : "border border-[#D0D5DD] text-[#374151] hover:bg-[#F3F4F6] dark:border-[#303948] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
                  }`}
                >
                  {isTamil ? "தமிழ்" : "EN"}
                </button>
                <button
                  type="button"
                  onClick={toggleVoiceChat}
                  aria-label={voiceChatActive ? "End hands-free voice chat" : "Start hands-free voice chat"}
                  className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold transition-colors ${
                    voiceChatActive
                      ? "bg-[#D93025] text-white"
                      : "border border-[#D0D5DD] text-[#0F9D58] hover:bg-[#EFFAF3] dark:border-[#303948] dark:text-[#6DD58C] dark:hover:bg-[#10261A]"
                  }`}
                >
                  {voiceChatActive ? (
                    <>
                      <PhoneOff className="h-3.5 w-3.5" />
                      <span>End</span>
                    </>
                  ) : (
                    <>
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>Voice</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void toggleAsrDictation()}
                  disabled={asrLoading}
                  aria-label={recordingAsr ? "Stop voice dictation" : "Start voice dictation"}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    recordingAsr
                      ? "bg-[#D93025] text-white"
                      : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
                  }`}
                >
                  {asrLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : recordingAsr ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Mic className="h-4.5 w-4.5" />
                  )}
                </button>

                {streaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop generation"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#D93025] text-white hover:bg-[#B3261E]"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim() && !attachedImage}
                    aria-label="Send message"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E69D89] text-white transition-colors hover:bg-[#C74E31] disabled:opacity-50 enabled:bg-[#C74E31]"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      <VoiceModeOverlay
        open={voiceChatActive}
        phase={voiceChatPhase}
        muted={voiceMuted}
        language={activeLanguage}
        sttEngine={sttEngine}
        tinyAsrReady={Boolean(tinyAsr.cachedMap[activeLanguage])}
        models={offlineChatModels.length > 0 ? offlineChatModels : chatModels}
        selectedModelId={selectedModelSpec.id}
        liveTranscript={voiceCaption}
        latestReply={assistantMessages[assistantMessages.length - 1]?.text ?? ""}
        statusHint={offlineStatus ?? asrStatus}
        errorMessage={asrError ?? ttsError}
        thinkingSeconds={voiceThinkingSeconds}
        ttsVoiceAvailable={hasLocalTtsVoice}
        ttsEngine={ttsEngine}
        piperReady={Boolean(piperTts.cachedVoices[piperVoiceId])}
        piperDownloading={piperTts.downloadingVoiceId === piperVoiceId}
        piperDownloadProgress={piperTts.downloadProgress}
        piperVoiceLabel={getPiperVoiceSpec(piperVoiceId).label}
        onToggleMute={toggleVoiceMute}
        onClose={stopVoiceChat}
        onOpenHistory={() => {
          stopVoiceChat();
          setShowHistory(true);
        }}
        onSelectLanguage={(lang) => {
          setAsrError(null);
          setTtsError(null);
          updateThread(activeThread.id, (t) => ({ ...t, language: lang }));
          restartVoiceListenerSoon();
        }}
        onSelectSttEngine={(eng) => {
          setAsrError(null);
          setSttEngine(eng);
          restartVoiceListenerSoon();
        }}
        onSelectTtsEngine={(eng) => {
          setTtsError(null);
          setTtsEngine(eng);
        }}
        onDownloadPiper={() => {
          setTtsError(null);
          void piperTts.downloadVoice(piperVoiceId);
        }}
        onSelectModel={(modelId) => {
          const chosen = chatModels.find((m) => m.id === modelId);
          if (!chosen) return;
          const isMlc = Boolean(chosen.offlineWebLlmId?.endsWith("-MLC"));
          updateThread(activeThread.id, (t) => ({
            ...t,
            model: chosen.runtimeModelId as "gemini-helium" | "gemini-3.5-flash-lite",
            modelDisplayName: chosen.displayName,
            offlineModelId: chosen.offlineWebLlmId,
            offlineEngine: isMlc ? t.offlineEngine ?? "cpu" : "cpu",
          }));
        }}
        onSendText={sendVoiceText}
        onStopSpeaking={stopSpeakingAndResume}
        onTestVoice={handleTestVoice}
      />
    </div>
  );
}
