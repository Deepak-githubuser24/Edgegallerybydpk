import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import { GALLERY_TASKS, HERO_IMAGE_PATH, MODEL_ALLOWLIST } from "../data/catalog";
import type { TaskCategory, TaskId } from "../types/gallery";
import { filterTasks } from "../utils/galleryLogic";
import { TaskGlyph } from "./TaskGlyph";

interface HomeGalleryViewProps {
  onSelectTask: (task: TaskId) => void;
  activeModelId: string;
}

const CATEGORIES: Array<{ id: TaskCategory; label: string }> = [
  { id: "all", label: "All tasks" },
  { id: "llm", label: "Text & reasoning" },
  { id: "multimodal", label: "Vision, audio & search" },
  { id: "tools", label: "Agents & actions" },
];

export function HomeGalleryView({ onSelectTask, activeModelId }: HomeGalleryViewProps) {
  const [category, setCategory] = useState<TaskCategory>("all");
  const [query, setQuery] = useState("");
  const [heroBroken, setHeroBroken] = useState(false);

  const visibleTasks = filterTasks(GALLERY_TASKS, category, query);
  const activeModel =
    MODEL_ALLOWLIST.find((m) => m.id === activeModelId) ?? MODEL_ALLOWLIST[0];

  return (
    <div className="mx-auto max-w-[1180px] space-y-7 px-5 py-6 sm:px-8 sm:py-7">
      {/* Split Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white dark:border-[#242B37] dark:bg-[#141922]">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                Edge AI Showcase · Multimodal Playground
              </p>
              <h1 className="text-balance mt-2.5 font-display text-[clamp(1.85rem,3vw,2.65rem)] leading-[1.15] font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
                Explore practical AI capabilities in one workspace
              </h1>
              <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-[#4B5563] dark:text-[#A3B0C2]">
                Test multi-turn chat with inspectable Thinking Mode, visual question answering,
                speech transcription, structured Prompt Lab templates, agent skills, mobile
                function calling, and semantic media search.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onSelectTask("study-tutor")}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1557B0] whitespace-nowrap sm:px-5"
              >
                <span>Open Study Tutor</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onSelectTask("ai-chat")}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3.5 py-2.5 text-sm font-medium text-[#344054] transition-colors hover:bg-[#F9FAFB] whitespace-nowrap sm:px-4 dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:bg-[#222B3A]"
              >
                <span>AI Chat</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] border-t border-[#E4E7EC] bg-[#EEF1F5] lg:col-span-5 lg:min-h-full lg:border-t-0 lg:border-l dark:border-[#242B37] dark:bg-[#1B222E]">
            {heroBroken ? (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#E8F0FE] via-[#F4F6FA] to-[#DCE6F7] p-8 dark:from-[#162336] dark:to-[#0F141D]">
                <span className="font-display text-sm font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                  AI Edge Gallery
                </span>
              </div>
            ) : (
              <img
                src={HERO_IMAGE_PATH}
                alt="Matte white and brushed aluminum edge computing silicon wafer on a stone plinth"
                referrerPolicy="no-referrer"
                onError={() => setHeroBroken(true)}
                className="h-full w-full object-cover"
              />
            )}
          </div>
        </div>

        {/* Summary strip directly beneath the split */}
        <div className="grid grid-cols-2 border-t border-[#E4E7EC] bg-[#FAFBFC] sm:grid-cols-4 dark:border-[#242B37] dark:bg-[#11161E]">
          <div className="border-r border-b border-[#E4E7EC] px-5 py-3.5 sm:border-b-0 sm:px-6 dark:border-[#242B37]">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
              {GALLERY_TASKS.length}
            </div>
            <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Interactive tasks</div>
          </div>
          <div className="border-b border-[#E4E7EC] px-5 py-3.5 sm:border-r sm:border-b-0 sm:px-6 dark:border-[#242B37]">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
              {MODEL_ALLOWLIST.length}
            </div>
            <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Configured models</div>
          </div>
          <div className="border-r border-[#E4E7EC] px-5 py-3.5 sm:px-6 dark:border-[#242B37]">
            <div className="truncate font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              {activeModel.runtimeModelId}
            </div>
            <div className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8B949E]">Active runtime</div>
          </div>
          <div className="px-5 py-3.5 sm:px-6">
            <div className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Local history
            </div>
            <div className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8B949E]">Saved in browser</div>
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBEEF3] p-1 dark:bg-[#1B222E]"
            role="tablist"
            aria-label="Filter gallery tasks by category"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                      : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-[#8B949E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks or capabilities..."
              aria-label="Search tasks"
              className="w-full rounded-lg border border-[#D0D5DD] bg-white py-2 pr-3 pl-9 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#1A73E8] focus:outline-none dark:border-[#2C3442] dark:bg-[#141922] dark:text-[#E6EDF3] dark:placeholder-[#7D8590]"
            />
          </div>
        </div>

        {visibleTasks.length === 0 ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center dark:border-[#242B37] dark:bg-[#141922]">
            <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
              No tasks match "{query}"
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
              className="mt-3 text-sm font-medium text-[#1A73E8] hover:underline dark:text-[#7BB4FF]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTask(task.id)}
                className="group flex h-full flex-col justify-between rounded-xl border border-[#E4E7EC] bg-white p-5 text-left transition-colors hover:border-[#1A73E8]/55 hover:bg-[#FCFDFE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8] dark:border-[#242B37] dark:bg-[#141922] dark:hover:border-[#5EA2FF]/50 dark:hover:bg-[#181F2B]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <TaskGlyph taskId={task.id} size="md" />
                    <ArrowRight
                      className="h-4 w-4 text-[#98A2B3] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#1A73E8] dark:text-[#6E7681] dark:group-hover:text-[#7BB4FF]"
                      aria-hidden="true"
                    />
                  </div>
                  <h2 className="mt-4 font-display text-[17px] font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {task.title}
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4B5563] dark:text-[#9AA5B4]">
                    {task.shortDesc}
                  </p>
                </div>

                <div className="mt-5 border-t border-[#F0F2F5] pt-3 text-xs text-[#6B7280] dark:border-[#222936] dark:text-[#8B949E]">
                  <div className="truncate font-medium text-[#374151] dark:text-[#C9D1D9]">
                    {task.modelLabel}
                  </div>
                  <div className="mt-0.5 truncate">{task.capabilities.join(" · ")}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
