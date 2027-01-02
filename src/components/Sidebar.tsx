import {
  Cpu,
  Home,
  Settings,
  X,
} from "lucide-react";
import { GALLERY_TASKS } from "../data/catalog";
import type { TaskId } from "../types/gallery";
import { TaskGlyph } from "./TaskGlyph";

interface SidebarProps {
  activeTask: TaskId;
  onSelectTask: (task: TaskId) => void;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeModelName: string;
}

export function Sidebar({
  activeTask,
  onSelectTask,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
  activeModelName,
}: SidebarProps) {
  const handleSelect = (task: TaskId) => {
    onSelectTask(task);
    onCloseMobile();
  };

  const navContent = (
    <div className="safe-pt safe-pb flex h-full flex-col bg-white dark:bg-[#141922]">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E4E7EC] px-5 dark:border-[#242B37]">
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
        >
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1A73E8] text-white"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-current" strokeWidth="2.1">
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" strokeLinejoin="round" />
              <circle cx="12" cy="12" r="2.6" />
            </svg>
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight text-[#111827] whitespace-nowrap dark:text-[#F8FAFC]">
            AI Edge Gallery
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5F6368] hover:bg-[#F2F4F7] lg:hidden dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        aria-label="Gallery navigation"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTask === "home"
              ? "bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]"
              : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1C222D]"
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />
          <span className="truncate whitespace-nowrap">Gallery Home</span>
        </button>

        <div className="mt-5 mb-2 px-3 text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
          Capabilities
        </div>

        <div className="space-y-0.5">
          {GALLERY_TASKS.map((task) => {
            const isActive = activeTask === task.id;
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => handleSelect(task.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]"
                    : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1C222D]"
                }`}
              >
                <TaskGlyph taskId={task.id} size="sm" />
                <span className="truncate whitespace-nowrap">{task.title}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 mb-2 px-3 text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
          Configuration
        </div>

        <button
          type="button"
          onClick={() => handleSelect("models")}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTask === "models"
              ? "bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#1A73E8]/20 dark:text-[#7BB4FF]"
              : "text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1C222D]"
          }`}
        >
          <Cpu className="h-4 w-4 shrink-0" />
          <span className="truncate whitespace-nowrap">Model Manager</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSettings();
          }}
          className="mt-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1C222D]"
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span className="truncate whitespace-nowrap">Preferences</span>
        </button>
      </nav>

      <div className="shrink-0 border-t border-[#E4E7EC] px-4 py-3.5 dark:border-[#242B37]">
        <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Active model</div>
        <button
          type="button"
          onClick={() => handleSelect("models")}
          className="mt-0.5 block w-full truncate text-left text-xs font-semibold text-[#111827] hover:text-[#1A73E8] dark:text-[#E6EDF3] dark:hover:text-[#7BB4FF]"
        >
          {activeModelName}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[252px] shrink-0 border-r border-[#E4E7EC] lg:block dark:border-[#242B37]">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-[272px] max-w-[82vw] border-r border-[#E4E7EC] shadow-xl dark:border-[#242B37]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
