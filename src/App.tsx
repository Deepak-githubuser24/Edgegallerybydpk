/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Menu, Moon, Settings, Sun } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, GALLERY_TASKS, MODEL_ALLOWLIST } from "./data/catalog";
import type { AppSettings, TaskId } from "./types/gallery";
import type { TutorHandoffPayload } from "./types/tutor";
import { isCapacitorNativeApp } from "./utils/apiClient";
import { dispatchBackNavigation, registerBackHandler } from "./utils/backNavigation";
import { loadStoredJson, saveStoredJson } from "./utils/galleryLogic";
import { AgentSkillsView } from "./components/AgentSkillsView";
import { AiChatView } from "./components/AiChatView";
import { AskImageView } from "./components/AskImageView";
import { AudioScribeView } from "./components/AudioScribeView";
import { HomeGalleryView } from "./components/HomeGalleryView";
import { MediaSearchView } from "./components/MediaSearchView";
import { MobileActionsView } from "./components/MobileActionsView";
import { ModelManagerView } from "./components/ModelManagerView";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { PromptLabView } from "./components/PromptLabView";
import { SettingsDrawer } from "./components/SettingsDrawer";
import { Sidebar } from "./components/Sidebar";
import { StudyTutorView } from "./components/StudyTutorView";

const SETTINGS_KEY = "edge-gallery-settings-v1";

function getActiveModelRuntime(activeModelId: string): "gemini-helium" | "gemini-3.5-flash-lite" {
  const match = MODEL_ALLOWLIST.find((m) => m.id === activeModelId);
  if (match && match.runtimeModelId === "gemini-3.5-flash-lite") {
    return "gemini-3.5-flash-lite";
  }
  return "gemini-helium";
}

function getHeaderTitle(task: TaskId): string {
  if (task === "home") return "Gallery Home";
  if (task === "models") return "Model Manager";
  return GALLERY_TASKS.find((t) => t.id === task)?.title ?? "Gallery Home";
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadStoredJson<AppSettings>(SETTINGS_KEY, DEFAULT_SETTINGS),
  );
  const [activeTask, setActiveTaskState] = useState<TaskId>("home");
  const [taskHistory, setTaskHistory] = useState<TaskId[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [modelSelectToken, setModelSelectToken] = useState(0);
  const [tutorHandoff, setTutorHandoff] = useState<TutorHandoffPayload | null>(null);

  const activeTaskRef = useRef<TaskId>(activeTask);
  activeTaskRef.current = activeTask;
  const taskHistoryRef = useRef<TaskId[]>(taskHistory);
  taskHistoryRef.current = taskHistory;
  const mobileMenuOpenRef = useRef(mobileMenuOpen);
  mobileMenuOpenRef.current = mobileMenuOpen;
  const settingsOpenRef = useRef(settingsOpen);
  settingsOpenRef.current = settingsOpen;

  const setActiveTask = useCallback((next: TaskId) => {
    setActiveTaskState((prev) => {
      if (prev === next) return prev;
      if (next === "home") {
        setTaskHistory([]);
      } else {
        setTaskHistory((hist) => [...hist.slice(-8), prev]);
      }
      return next;
    });
  }, []);

  const navigateBack = useCallback(() => {
    const hist = taskHistoryRef.current;
    if (hist.length > 0) {
      const target = hist[hist.length - 1];
      setTaskHistory((prev) => prev.slice(0, -1));
      setActiveTaskState(target);
      return;
    }
    setActiveTaskState("home");
  }, []);

  useEffect(() => {
    const win = window as Window & { __appHandleBack?: () => boolean };
    win.__appHandleBack = dispatchBackNavigation;
    const unregister = registerBackHandler(() => {
      if (settingsOpenRef.current) {
        setSettingsOpen(false);
        return true;
      }
      if (mobileMenuOpenRef.current) {
        setMobileMenuOpen(false);
        return true;
      }
      if (activeTaskRef.current !== "home") {
        navigateBack();
        return true;
      }
      return false;
    });
    return () => {
      unregister();
      if (win.__appHandleBack === dispatchBackNavigation) {
        delete win.__appHandleBack;
      }
    };
  }, [navigateBack]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveStoredJson(SETTINGS_KEY, settings);
  }, [settings]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleClearLocalHistory = () => {
    try {
      window.localStorage.removeItem("edge-gallery-chat-threads-v1");
      window.localStorage.removeItem("edge-gallery-prompt-lab-runs-v1");
      window.localStorage.removeItem("edge-gallery-agent-skills-v1");
    } catch {
      // ignore storage errors
    }
    setResetToken((n) => n + 1);
    setSettingsOpen(false);
  };

  const activeModelObj =
    MODEL_ALLOWLIST.find((m) => m.id === settings.activeModelId) ?? MODEL_ALLOWLIST[0];
  const defaultChatModel = getActiveModelRuntime(settings.activeModelId);
  const headerTitle = getHeaderTitle(activeTask);
  const isCapacitorNative = isCapacitorNativeApp();

  return (
    <div className="flex h-dvh overflow-hidden bg-[#F6F8FB] text-[#111827] dark:bg-[#0D1117] dark:text-[#E6EDF3]">
      <Sidebar
        activeTask={activeTask}
        onSelectTask={setActiveTask}
        onOpenSettings={() => setSettingsOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeModelName={activeModelObj.displayName}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean single-line Top Bar with safe-area padding */}
        <header className="safe-pt flex shrink-0 items-center justify-between gap-3 border-b border-[#E4E7EC] bg-white px-4 dark:border-[#242B37] dark:bg-[#141922] sm:px-6">
          <div className="flex h-15 min-w-0 flex-1 items-center justify-between gap-3 sm:h-16">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] lg:hidden dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              {activeTask !== "home" && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTask("home")}
                    className="hidden text-[#6B7280] hover:text-[#111827] sm:inline whitespace-nowrap dark:text-[#8B949E] dark:hover:text-[#F8FAFC]"
                  >
                    Gallery
                  </button>
                  <span className="hidden text-[#98A2B3] sm:inline" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <span className="truncate font-display font-semibold text-[#111827] whitespace-nowrap dark:text-[#F8FAFC]">
                {headerTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!isCapacitorNative && <PWAInstallButton compact />}

            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === "dark" ? "light" : "dark" })
              }
              aria-label={settings.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4B5563] transition-colors hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
            >
              {settings.theme === "dark" ? (
                <Sun className="h-4.5 w-4.5" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open preferences"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] whitespace-nowrap transition-colors hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:bg-[#222B3A]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preferences</span>
            </button>
          </div>
          </div>
        </header>

        <OfflineIndicator />

        <main
          className={`safe-pb min-h-0 flex-1 ${
            activeTask === "ai-chat" || activeTask === "media-search"
              ? "overflow-hidden"
              : "overflow-y-auto"
          }`}
        >
          {activeTask === "home" && (
            <HomeGalleryView
              onSelectTask={setActiveTask}
              activeModelId={settings.activeModelId}
            />
          )}
          {activeTask === "study-tutor" && (
            <StudyTutorView
              onAskAiTutor={(payload) => {
                setTutorHandoff(payload);
                setActiveTask("ai-chat");
              }}
            />
          )}
          {activeTask === "ai-chat" && (
            <AiChatView
              defaultModel={defaultChatModel}
              defaultThinkingLevel={settings.defaultThinkingLevel}
              accelerator={settings.accelerator}
              showMetrics={settings.showMetrics}
              resetToken={resetToken}
              activeModelId={settings.activeModelId}
              modelSelectToken={modelSelectToken}
              tutorHandoff={tutorHandoff}
              onConsumeTutorHandoff={() => setTutorHandoff(null)}
              onBack={navigateBack}
            />
          )}
          {activeTask === "ask-image" && (
            <AskImageView
              defaultModel={defaultChatModel}
              defaultThinkingLevel={settings.defaultThinkingLevel}
              showMetrics={settings.showMetrics}
            />
          )}
          {activeTask === "audio-scribe" && (
            <AudioScribeView showMetrics={settings.showMetrics} />
          )}
          {activeTask === "prompt-lab" && (
            <PromptLabView
              defaultModel={defaultChatModel}
              defaultThinkingLevel={settings.defaultThinkingLevel}
              showMetrics={settings.showMetrics}
              resetToken={resetToken}
            />
          )}
          {activeTask === "agent-skills" && (
            <AgentSkillsView
              defaultModel={defaultChatModel}
              showMetrics={settings.showMetrics}
              resetToken={resetToken}
            />
          )}
          {activeTask === "mobile-actions" && (
            <MobileActionsView showMetrics={settings.showMetrics} />
          )}
          {activeTask === "media-search" && (
            <MediaSearchView
              showMetrics={settings.showMetrics}
              onBack={() => setActiveTask("home")}
            />
          )}
          {activeTask === "models" && (
            <ModelManagerView
              activeModelId={settings.activeModelId}
              accelerator={settings.accelerator}
              onSelectModel={(modelId) => updateSettings({ activeModelId: modelId })}
              onSelectAccelerator={(acc) => updateSettings({ accelerator: acc })}
              onTryModel={(modelId, targetTask) => {
                updateSettings({ activeModelId: modelId });
                setModelSelectToken((n) => n + 1);
                setActiveTask(targetTask);
              }}
              onClose={() => setActiveTask("home")}
            />
          )}
        </main>
      </div>

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdate={updateSettings}
        onClearLocalHistory={handleClearLocalHistory}
      />
    </div>
  );
}
