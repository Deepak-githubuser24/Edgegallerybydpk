import {
  AlignLeft,
  Mic,
  MicOff,
  Plus,
  Send,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import { useState } from "react";
import type { ChatLanguage, EdgeModelSpec } from "../types/gallery";
import type { TtsEngine } from "../utils/piperTts";
import type { SttEngine } from "../utils/tinyAsr";

export type VoicePhase = "idle" | "listening" | "thinking" | "speaking";

interface VoiceModeOverlayProps {
  open: boolean;
  phase: VoicePhase;
  muted: boolean;
  language: ChatLanguage;
  sttEngine: SttEngine;
  tinyAsrReady: boolean;
  models: EdgeModelSpec[];
  selectedModelId: string;
  liveTranscript: string;
  latestReply: string;
  statusHint?: string | null;
  errorMessage?: string | null;
  thinkingSeconds?: number;
  ttsVoiceAvailable?: boolean;
  ttsEngine?: TtsEngine;
  piperReady?: boolean;
  piperDownloading?: boolean;
  piperDownloadProgress?: number;
  piperVoiceLabel?: string;
  onToggleMute: () => void;
  onClose: () => void;
  onOpenHistory: () => void;
  onSelectLanguage: (lang: ChatLanguage) => void;
  onSelectSttEngine: (engine: SttEngine) => void;
  onSelectTtsEngine?: (engine: TtsEngine) => void;
  onDownloadPiper?: () => void;
  onSelectModel: (modelId: string) => void;
  onSendText: (text: string) => void;
  onStopSpeaking: () => void;
  onTestVoice?: () => void;
}

export function VoiceModeOverlay({
  open,
  phase,
  muted,
  language,
  sttEngine,
  tinyAsrReady,
  models,
  selectedModelId,
  liveTranscript,
  latestReply,
  statusHint,
  errorMessage,
  thinkingSeconds = 0,
  ttsVoiceAvailable = true,
  ttsEngine = "device",
  piperReady = false,
  piperDownloading = false,
  piperDownloadProgress = 0,
  piperVoiceLabel = "Valluvar",
  onToggleMute,
  onClose,
  onOpenHistory,
  onSelectLanguage,
  onSelectSttEngine,
  onSelectTtsEngine,
  onDownloadPiper,
  onSelectModel,
  onSendText,
  onStopSpeaking,
  onTestVoice,
}: VoiceModeOverlayProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draft, setDraft] = useState("");

  if (!open) return null;

  const effectivePhase = muted && phase === "listening" ? "muted" : phase;

  const phaseLabel = (() => {
    if (errorMessage) return errorMessage;
    switch (effectivePhase) {
      case "muted":
        return language === "ta" ? "மைக் அமைதியாக உள்ளது" : "Mic muted · tap mic to resume";
      case "listening":
        return language === "ta" ? "கேட்கிறது (தமிழ்)…" : "Listening…";
      case "thinking": {
        const suffix = thinkingSeconds > 0 ? ` ${thinkingSeconds}s` : "";
        return language === "ta" ? `சிந்திக்கிறது…${suffix}` : `Thinking…${suffix}`;
      }
      case "speaking":
        return language === "ta" ? "பேசுகிறது…" : "Speaking…";
      default:
        return statusHint || (language === "ta" ? "பேசத் தயார்" : "Ready to talk");
    }
  })();

  const captionText =
    effectivePhase === "thinking"
      ? liveTranscript
      : effectivePhase === "speaking"
        ? latestReply
        : liveTranscript || latestReply;

  const orbScaleClass =
    effectivePhase === "speaking"
      ? "scale-[1.06]"
      : effectivePhase === "listening"
        ? "scale-[1.02]"
        : effectivePhase === "muted"
          ? "scale-[0.94] opacity-75"
          : "scale-100";

  const orbGlowClass =
    effectivePhase === "speaking"
      ? "shadow-[0_0_110px_rgba(96,165,250,0.62)]"
      : effectivePhase === "listening"
        ? "shadow-[0_0_90px_rgba(59,130,246,0.48)]"
        : effectivePhase === "thinking"
          ? "shadow-[0_0_95px_rgba(147,197,253,0.52)]"
          : effectivePhase === "muted"
            ? "shadow-[0_0_40px_rgba(148,163,184,0.2)]"
            : "shadow-[0_0_70px_rgba(59,130,246,0.34)]";

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    onSendText(text);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice chat mode"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#020408] text-white"
    >
      {/* Subtle ambient glow matching reference dark screen */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-700 ${
          effectivePhase === "muted" ? "bg-slate-600/15 opacity-60" : "bg-blue-500/20 opacity-100"
        }`}
      />

      {/* Top controls: Menu (left) and Settings (right) */}
      <header className="safe-pt relative z-20 flex items-center justify-between px-5">
        <div className="flex h-16 w-full items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setSettingsOpen(false);
            onOpenHistory();
          }}
          aria-label="View conversation history"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/90 backdrop-blur-md transition-colors hover:bg-white/15"
        >
          <AlignLeft className="h-5 w-5" />
        </button>

        <div className="rounded-full border border-white/10 bg-white/6 px-3.5 py-1 text-xs font-medium tracking-wide text-white/80 backdrop-blur-md">
          {language === "ta" ? "தமிழ் · Voice Mode" : "English · Voice Mode"}
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          aria-label="Voice mode settings"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/90 backdrop-blur-md transition-colors hover:bg-white/15"
        >
          <SlidersHorizontal className="h-5 w-5" />
        </button>

        {settingsOpen && (
          <div className="absolute top-18 right-5 z-30 w-72 space-y-3 rounded-2xl border border-white/15 bg-[#0F141D]/95 p-4 text-left shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/90">Voice Settings</span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close voice settings"
                className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-white/60">Language</div>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/8 p-1">
                {(["en", "ta"] as ChatLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onSelectLanguage(lang)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      language === lang
                        ? "bg-[#2563EB] text-white"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {lang === "ta" ? "தமிழ்" : "English"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-white/60">Speech Engine</div>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/8 p-1">
                {(["browser", "tinyasr"] as SttEngine[]).map((eng) => (
                  <button
                    key={eng}
                    type="button"
                    disabled={eng === "tinyasr" && !tinyAsrReady}
                    onClick={() => onSelectSttEngine(eng)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                      sttEngine === eng
                        ? "bg-[#2563EB] text-white"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {eng === "tinyasr" ? "TinyASR" : "Browser"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="voice-model-select" className="block text-[11px] font-medium text-white/60">
                Offline Model
              </label>
              <select
                id="voice-model-select"
                value={selectedModelId}
                onChange={(e) => onSelectModel(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#161D29] px-3 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#0F141D] text-white">
                    {m.displayName} ({m.sizeLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-2.5">
              {language === "ta" && onSelectTtsEngine && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-white/60">Tamil Voice Engine (TTS)</div>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/8 p-1">
                    {(["device", "piper"] as TtsEngine[]).map((eng) => (
                      <button
                        key={eng}
                        type="button"
                        onClick={() => onSelectTtsEngine(eng)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          ttsEngine === eng
                            ? "bg-[#2563EB] text-white"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        {eng === "piper" ? "Piper Offline" : "Device"}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-white/65">
                  {language === "ta" && ttsEngine === "piper"
                    ? `Piper (${piperVoiceLabel}): `
                    : language === "ta"
                      ? "Tamil TTS voice: "
                      : "Device TTS voice: "}
                  <span
                    className={
                      (language === "ta" && ttsEngine === "piper" ? piperReady : ttsVoiceAvailable)
                        ? "font-medium text-emerald-400"
                        : "font-medium text-amber-300"
                    }
                  >
                    {language === "ta" && ttsEngine === "piper"
                      ? piperReady
                        ? "Ready offline"
                        : piperDownloading
                          ? `${Math.round(piperDownloadProgress * 100)}%`
                          : "Not downloaded"
                      : ttsVoiceAvailable
                        ? "Ready"
                        : "Missing"}
                  </span>
                </span>
                {language === "ta" && ttsEngine === "piper" && !piperReady && onDownloadPiper ? (
                  <button
                    type="button"
                    disabled={piperDownloading}
                    onClick={onDownloadPiper}
                    className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
                  >
                    {piperDownloading
                      ? `${Math.round(piperDownloadProgress * 100)}%`
                      : "Download"}
                  </button>
                ) : (
                  onTestVoice && (
                    <button
                      type="button"
                      onClick={onTestVoice}
                      className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20"
                    >
                      Test voice
                    </button>
                  )
                )}
              </div>

              {language === "ta" && ttsEngine === "piper" && !piperReady && !piperDownloading && (
                <p className="text-[10.5px] leading-snug text-white/60">
                  Downloads the 61 MB offline Tamil neural voice once — works even in Airplane Mode.
                </p>
              )}
              {language === "ta" && ttsEngine === "device" && !ttsVoiceAvailable && (
                <p className="text-[10.5px] leading-snug text-amber-200/80">
                  Switch to Piper Offline above, or install Tamil voice data in Android Text-to-speech settings.
                </p>
              )}
              {language !== "ta" && !ttsVoiceAvailable && (
                <p className="text-[10.5px] leading-snug text-amber-200/80">
                  Install offline voice data in Android Settings → Text-to-speech.
                </p>
              )}
            </div>
          </div>
        )}
        </div>
      </header>

      {/* Center glowing orb with multilingual welcome logo */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="relative flex items-center justify-center">
          {/* Outer subtle animated ring during thinking / speaking */}
          {effectivePhase === "thinking" && (
            <div
              aria-hidden="true"
              className="absolute h-[268px] w-[268px] animate-spin rounded-full border-2 border-transparent border-t-sky-300/80 border-r-blue-400/50 sm:h-[296px] sm:w-[296px]"
            />
          )}
          {(effectivePhase === "listening" || effectivePhase === "speaking") && (
            <div
              aria-hidden="true"
              className={`absolute h-[264px] w-[264px] rounded-full border border-sky-300/35 sm:h-[292px] sm:w-[292px] ${
                effectivePhase === "speaking" ? "animate-ping opacity-30" : "animate-pulse opacity-60"
              }`}
            />
          )}

          <button
            type="button"
            onClick={() => {
              if (effectivePhase === "speaking") {
                onStopSpeaking();
              } else {
                onToggleMute();
              }
            }}
            aria-label={effectivePhase === "speaking" ? "Stop speaking" : muted ? "Unmute microphone" : "Mute microphone"}
            className={`relative flex h-60 w-60 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#3B82F6] via-[#8EC5FF] to-[#F4F8FF] transition-all duration-500 ease-out sm:h-68 sm:w-68 ${orbScaleClass} ${orbGlowClass}`}
          >
            {/* Luminous inner cloud highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_60%_62%,rgba(255,255,255,0.96)_0%,rgba(255,255,255,0.72)_42%,rgba(59,130,246,0.22)_78%,rgba(29,78,216,0.45)_100%)]"
            />
            <img
              src="/assets/aistudio/image_7c3fb81e.png"
              alt="Multilingual welcome emblem"
              className={`relative z-10 h-[70%] w-[70%] object-contain mix-blend-multiply transition-transform duration-500 ${
                effectivePhase === "speaking" ? "scale-[1.04]" : effectivePhase === "thinking" ? "scale-[0.97] opacity-90" : "scale-100"
              }`}
            />
          </button>
        </div>

        {/* Phase status + compact live transcript / caption */}
        <div className="mt-8 max-w-sm space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-white/75">
            <span
              className={`h-2 w-2 rounded-full ${
                errorMessage
                  ? "bg-red-400"
                  : effectivePhase === "listening"
                    ? "animate-pulse bg-sky-400"
                    : effectivePhase === "thinking"
                      ? "animate-pulse bg-indigo-300"
                      : effectivePhase === "speaking"
                        ? "animate-pulse bg-emerald-400"
                        : "bg-slate-500"
              }`}
            />
            <span className={errorMessage ? "text-red-300" : ""}>{phaseLabel}</span>
          </div>

          {captionText && (
            <div className="space-y-2">
              <p className="line-clamp-3 text-[13.5px] leading-relaxed text-white/85">
                {captionText}
              </p>
              {effectivePhase === "listening" && liveTranscript.trim() && (
                <button
                  type="button"
                  onClick={() => onSendText(liveTranscript)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-1 text-xs font-medium text-white hover:bg-blue-500"
                >
                  <Send className="h-3 w-3" />
                  <span>{language === "ta" ? "Send now" : "Send now"}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom pill bar + mute button + close button */}
      <footer className="safe-pb relative z-20 px-4 pt-2 pb-5">
        <div className="mx-auto flex max-w-md items-center gap-2.5">
          <form
            onSubmit={handleSubmit}
            className="flex h-12 flex-1 items-center gap-2 rounded-full border border-white/12 bg-[#161920]/95 px-3.5 backdrop-blur-md"
          >
            {draft.trim() ? (
              <Send className="h-4.5 w-4.5 shrink-0 text-sky-400" />
            ) : (
              <Plus className="h-4.5 w-4.5 shrink-0 text-white/70" />
            )}
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={language === "ta" ? "தமிழில் கேளுங்கள்…" : "Ask anything…"}
              aria-label="Type a message in voice mode"
              className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
            />
            {draft.trim() && (
              <button
                type="submit"
                className="rounded-full bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-500"
              >
                Send
              </button>
            )}
          </form>

          {effectivePhase === "speaking" ? (
            <button
              type="button"
              onClick={onStopSpeaking}
              aria-label="Stop speaking"
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40 transition-colors hover:bg-amber-500/30"
            >
              <Square className="h-4.5 w-4.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors ${
                muted
                  ? "bg-white/12 text-white/90 ring-1 ring-white/20 hover:bg-white/20"
                  : "bg-[#1D4ED8] text-white ring-1 ring-sky-300/40 hover:bg-[#1E40AF]"
              }`}
            >
              {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit voice mode"
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0B0F17] shadow-lg transition-transform hover:scale-[1.03] hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
