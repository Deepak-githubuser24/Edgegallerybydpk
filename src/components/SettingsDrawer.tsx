import { Moon, Sun, Trash2, X } from "lucide-react";
import type { Accelerator, AppSettings, ThinkingLevel } from "../types/gallery";
import { PWAInstallButton } from "./PWAInstallButton";

interface SettingsDrawerProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClearLocalHistory: () => void;
}

export function SettingsDrawer({
  open,
  settings,
  onClose,
  onUpdate,
  onClearLocalHistory,
}: SettingsDrawerProps) {
  if (!open) return null;

  const accelerators: Accelerator[] = ["GPU", "NPU", "CPU"];
  const thinkingLevels: ThinkingLevel[] = ["minimal", "low", "medium", "high"];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Gallery preferences"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close preferences overlay"
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
      />
      <div className="safe-pt safe-pb relative z-10 flex h-full w-full max-w-sm flex-col border-l border-[#E4E7EC] bg-white shadow-xl dark:border-[#242B37] dark:bg-[#141922]">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E4E7EC] px-6 dark:border-[#242B37]">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Preferences
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5F6368] hover:bg-[#F2F4F7] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
          <div>
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Appearance
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-[#F1F3F6] p-1 dark:bg-[#1C222D]">
              <button
                type="button"
                onClick={() => onUpdate({ theme: "light" })}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                  settings.theme === "light"
                    ? "bg-white text-[#111827] shadow-sm"
                    : "text-[#5F6368] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ theme: "dark" })}
                className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
                  settings.theme === "dark"
                    ? "bg-[#0D1117] text-[#F8FAFC] shadow-sm"
                    : "text-[#5F6368] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Preferred Hardware Delegate
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280] dark:text-[#8B949E]">
              Mirrors LiteRT backend selection in Model Manager profiles.
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-[#F1F3F6] p-1 dark:bg-[#1C222D]">
              {accelerators.map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => onUpdate({ accelerator: acc })}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    settings.accelerator === acc
                      ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                      : "text-[#5F6368] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                  }`}
                >
                  {acc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Default Thinking Depth
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280] dark:text-[#8B949E]">
              Controls step-by-step reasoning depth for AI Chat and Prompt Lab.
            </p>
            <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-lg bg-[#F1F3F6] p-1 dark:bg-[#1C222D]">
              {thinkingLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onUpdate({ defaultThinkingLevel: lvl })}
                  className={`rounded-md py-2 text-xs font-medium capitalize transition-colors ${
                    settings.defaultThinkingLevel === lvl
                      ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                      : "text-[#5F6368] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 border-t border-[#E4E7EC] pt-6 dark:border-[#242B37]">
            <div>
              <label
                htmlFor="toggle-metrics"
                className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]"
              >
                Show run timing metrics
              </label>
              <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8B949E]">
                Display measured TTFT, latency, and tokens/sec below outputs.
              </p>
            </div>
            <input
              id="toggle-metrics"
              type="checkbox"
              checked={settings.showMetrics}
              onChange={(e) => onUpdate({ showMetrics: e.target.checked })}
              className="mt-1 h-4.5 w-4.5 accent-[#1A73E8]"
            />
          </div>

          <div className="border-t border-[#E4E7EC] pt-6 dark:border-[#242B37]">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Install on Device
            </div>
            <p className="mt-1 mb-3 text-xs leading-relaxed text-[#6B7280] dark:text-[#8B949E]">
              Add AI Edge Gallery to your Android or iOS home screen as a full-screen standalone app.
            </p>
            <PWAInstallButton />
          </div>

          <div className="border-t border-[#E4E7EC] pt-6 dark:border-[#242B37]">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Build Android APK (No Laptop Needed)
            </div>
            <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#4B5563] dark:text-[#A3B0C2]">
              <li>1. Export/push this project to your GitHub repo.</li>
              <li>2. On your phone browser, open GitHub → <span className="font-medium text-[#111827] dark:text-[#E6EDF3]">Actions</span>.</li>
              <li>3. Tap <span className="font-medium text-[#111827] dark:text-[#E6EDF3]">Build Android APK</span> → <span className="font-medium text-[#111827] dark:text-[#E6EDF3]">Run workflow</span>.</li>
              <li>4. Download the <span className="font-mono text-[11px]">app-debug.apk</span> artifact and install it.</li>
            </ol>
          </div>

          <div className="border-t border-[#E4E7EC] pt-6 dark:border-[#242B37]">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Local Data
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6B7280] dark:text-[#8B949E]">
              Conversations, Prompt Lab runs, and custom skills are stored in your browser.
            </p>
            <button
              type="button"
              onClick={onClearLocalHistory}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#C5221F] transition-colors hover:bg-[#FEE2E2] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82] dark:hover:bg-[#3A1A1D]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear saved history</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
