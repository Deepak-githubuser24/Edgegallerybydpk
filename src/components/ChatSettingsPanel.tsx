import { Download, Trash2 } from "lucide-react";
import { memo } from "react";
import type { ChatLanguage, ThinkingLevel } from "../types/gallery";
import { getOfflineMaxTokensForDepth } from "../utils/offlineModels";
import {
  PIPER_TAMIL_VOICE_LIST,
  type PiperTamilVoiceId,
  type TtsEngine,
} from "../utils/piperTts";
import { getTinyAsrPackForLanguage, type SttEngine } from "../utils/tinyAsr";

interface ChatSettingsPanelProps {
  thinkingLevel: ThinkingLevel;
  isCpuOfflineMode: boolean;
  isOfflineMode: boolean;
  hasGgufSupport: boolean;
  hasWebGpuSupport: boolean;
  activeLanguage: ChatLanguage;
  sttEngine: SttEngine;
  tinyAsrCached: boolean;
  tinyAsrDownloading: boolean;
  tinyAsrProgress: number;
  ttsEngine: TtsEngine;
  piperVoiceId: PiperTamilVoiceId;
  piperCached: boolean;
  piperDownloading: boolean;
  piperProgress: number;
  onSelectThinkingLevel: (lvl: ThinkingLevel) => void;
  onSelectLanguage: (lang: ChatLanguage) => void;
  onSelectSttEngine: (engine: SttEngine) => void;
  onDownloadTinyAsr: () => void;
  onRemoveTinyAsr: () => void;
  onSelectTtsEngine: (engine: TtsEngine) => void;
  onSelectPiperVoice: (voiceId: PiperTamilVoiceId) => void;
  onDownloadPiper: () => void;
  onRemovePiper: () => void;
  onSelectOfflineEngine: (engine: "webgpu" | "cpu") => void;
}

export const ChatSettingsPanel = memo(function ChatSettingsPanel({
  thinkingLevel,
  isCpuOfflineMode,
  isOfflineMode,
  hasGgufSupport,
  hasWebGpuSupport,
  activeLanguage,
  sttEngine,
  tinyAsrCached,
  tinyAsrDownloading,
  tinyAsrProgress,
  ttsEngine,
  piperVoiceId,
  piperCached,
  piperDownloading,
  piperProgress,
  onSelectThinkingLevel,
  onSelectLanguage,
  onSelectSttEngine,
  onDownloadTinyAsr,
  onRemoveTinyAsr,
  onSelectTtsEngine,
  onSelectPiperVoice,
  onDownloadPiper,
  onRemovePiper,
  onSelectOfflineEngine,
}: ChatSettingsPanelProps) {
  const isTamil = activeLanguage === "ta";
  const tinyPack = getTinyAsrPackForLanguage(activeLanguage);

  return (
    <div className="mx-auto mt-2.5 flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E7EC] bg-[#FAFBFC] px-3.5 py-2 dark:border-[#242B37] dark:bg-[#0D1117]">
      <span className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
        Thinking depth · Reply limit
      </span>
      <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1A212D]">
        {(["minimal", "low", "medium", "high"] as ThinkingLevel[]).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => onSelectThinkingLevel(lvl)}
            className={`rounded-md px-2 py-1 text-center text-[11px] font-medium capitalize transition-colors ${
              thinkingLevel === lvl
                ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
            }`}
          >
            <div>{lvl}</div>
            {isCpuOfflineMode && (
              <div className="text-[9.5px] font-normal lowercase opacity-75">
                {getOfflineMaxTokensForDepth(lvl)} tok
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="flex w-full items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2 dark:border-[#242B37]">
        <span className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
          Language · STT / TTS
        </span>
        <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1A212D]">
          <button
            type="button"
            onClick={() => onSelectLanguage("en")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              !isTamil
                ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onSelectLanguage("ta")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              isTamil
                ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
            }`}
          >
            தமிழ்
          </button>
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2 dark:border-[#242B37]">
        <span className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
          Offline STT engine
        </span>
        <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1A212D]">
          <button
            type="button"
            onClick={() => onSelectSttEngine("browser")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              sttEngine === "browser"
                ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
            }`}
          >
            Browser
          </button>
          <button
            type="button"
            onClick={() => onSelectSttEngine("tinyasr")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              sttEngine === "tinyasr"
                ? "bg-white text-[#0F9D58] shadow-sm dark:bg-[#0D1117] dark:text-[#6DD58C]"
                : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
            }`}
          >
            TinyASR
          </button>
        </div>
      </div>

      {sttEngine === "tinyasr" && (
        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2 text-[11.5px] dark:border-[#242B37]">
          <span className="text-[#4B5563] dark:text-[#9AA5B4]">
            {tinyPack.label} ({tinyPack.sizeLabel}) ·{" "}
            {tinyAsrCached ? (
              <span className="font-medium text-[#0F9D58] dark:text-[#6DD58C]">Ready offline</span>
            ) : (
              <span>Not downloaded</span>
            )}
          </span>
          {tinyAsrCached ? (
            <button
              type="button"
              onClick={onRemoveTinyAsr}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[#C5221F] hover:bg-[#FCE8E6] dark:text-[#F28B82] dark:hover:bg-[#3A2020]"
            >
              <Trash2 className="h-3 w-3" />
              Remove
            </button>
          ) : (
            <button
              type="button"
              disabled={tinyAsrDownloading}
              onClick={onDownloadTinyAsr}
              className="inline-flex items-center gap-1 rounded-full bg-[#0F9D58] px-2.5 py-1 font-medium text-white hover:bg-[#0B8043] disabled:opacity-60"
            >
              <Download className="h-3 w-3" />
              {tinyAsrDownloading ? `${Math.round(tinyAsrProgress * 100)}%` : "Download"}
            </button>
          )}
        </div>
      )}

      {isTamil && (
        <>
          <div className="flex w-full items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2 dark:border-[#242B37]">
            <span className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
              Offline Tamil TTS
            </span>
            <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1A212D]">
              <button
                type="button"
                onClick={() => onSelectTtsEngine("device")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  ttsEngine === "device"
                    ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                    : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
                }`}
              >
                Device
              </button>
              <button
                type="button"
                onClick={() => onSelectTtsEngine("piper")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  ttsEngine === "piper"
                    ? "bg-white text-[#0F9D58] shadow-sm dark:bg-[#0D1117] dark:text-[#6DD58C]"
                    : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
                }`}
              >
                Piper
              </button>
            </div>
          </div>

          {ttsEngine === "piper" && (
            <div className="flex w-full items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2 text-[11.5px] dark:border-[#242B37]">
              <div className="flex min-w-0 items-center gap-2">
                <select
                  aria-label="Tamil Piper voice"
                  value={piperVoiceId}
                  onChange={(e) => onSelectPiperVoice(e.target.value as PiperTamilVoiceId)}
                  className="min-w-0 truncate rounded-md border border-[#D0D7DE] bg-white px-2 py-0.5 text-[11.5px] text-[#111827] dark:border-[#2F3744] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
                >
                  {PIPER_TAMIL_VOICE_LIST.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} · {v.sizeLabel}
                    </option>
                  ))}
                </select>
                {piperCached && (
                  <span className="shrink-0 font-medium text-[#0F9D58] dark:text-[#6DD58C]">
                    Ready offline
                  </span>
                )}
              </div>
              {piperCached ? (
                <button
                  type="button"
                  onClick={onRemovePiper}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[#C5221F] hover:bg-[#FCE8E6] dark:text-[#F28B82] dark:hover:bg-[#3A2020]"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  disabled={piperDownloading}
                  onClick={onDownloadPiper}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0F9D58] px-2.5 py-1 font-medium text-white hover:bg-[#0B8043] disabled:opacity-60"
                >
                  <Download className="h-3 w-3" />
                  {piperDownloading ? `${Math.round(piperProgress * 100)}%` : "Download"}
                </button>
              )}
            </div>
          )}
        </>
      )}

      {isOfflineMode && hasGgufSupport && hasWebGpuSupport && (
        <div className="flex w-full items-center justify-between gap-2 border-t border-[#E4E7EC] pt-2 dark:border-[#242B37]">
          <span className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
            Offline engine
          </span>
          <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1A212D]">
            <button
              type="button"
              onClick={() => onSelectOfflineEngine("webgpu")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                !isCpuOfflineMode
                  ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
              }`}
            >
              WebGPU
            </button>
            <button
              type="button"
              onClick={() => onSelectOfflineEngine("cpu")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                isCpuOfflineMode
                  ? "bg-white text-[#0F9D58] shadow-sm dark:bg-[#0D1117] dark:text-[#6DD58C]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
              }`}
            >
              CPU (Safe)
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
