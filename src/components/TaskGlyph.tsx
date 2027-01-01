import {
  Blocks,
  FlaskConical,
  GraduationCap,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Search,
  Smartphone,
} from "lucide-react";
import type { TaskId } from "../types/gallery";

interface TaskGlyphProps {
  taskId: Exclude<TaskId, "home" | "models">;
  size?: "sm" | "md" | "lg";
}

const ACCENT_STYLES: Record<
  Exclude<TaskId, "home" | "models">,
  { bg: string; text: string; icon: typeof MessageSquare }
> = {
  "study-tutor": {
    bg: "bg-[#E6F4EA] dark:bg-[#0F9D58]/20",
    text: "text-[#137333] dark:text-[#6DD58C]",
    icon: GraduationCap,
  },
  "ai-chat": {
    bg: "bg-[#E8F0FE] dark:bg-[#1A73E8]/20",
    text: "text-[#1A73E8] dark:text-[#7BB4FF]",
    icon: MessageSquare,
  },
  "ask-image": {
    bg: "bg-[#E6F4EA] dark:bg-[#0F9D58]/20",
    text: "text-[#137333] dark:text-[#6DD58C]",
    icon: ImageIcon,
  },
  "audio-scribe": {
    bg: "bg-[#F3E8FD] dark:bg-[#9334E6]/20",
    text: "text-[#7627BB] dark:text-[#C58AF9]",
    icon: Mic,
  },
  "prompt-lab": {
    bg: "bg-[#FEF7E0] dark:bg-[#E37400]/20",
    text: "text-[#B06000] dark:text-[#FDD663]",
    icon: FlaskConical,
  },
  "agent-skills": {
    bg: "bg-[#E4F7FB] dark:bg-[#00897B]/20",
    text: "text-[#00695C] dark:text-[#4DB6AC]",
    icon: Blocks,
  },
  "mobile-actions": {
    bg: "bg-[#FCE8E6] dark:bg-[#D93025]/20",
    text: "text-[#C5221F] dark:text-[#F28B82]",
    icon: Smartphone,
  },
  "media-search": {
    bg: "bg-[#E8EAF6] dark:bg-[#3949AB]/20",
    text: "text-[#283593] dark:text-[#9FA8DA]",
    icon: Search,
  },
};

export function TaskGlyph({ taskId, size = "md" }: TaskGlyphProps) {
  const entry = ACCENT_STYLES[taskId];
  const Icon = entry.icon;
  const dims =
    size === "sm"
      ? "h-7 w-7 rounded-lg"
      : size === "lg"
        ? "h-12 w-12 rounded-xl"
        : "h-10 w-10 rounded-xl";
  const iconDims = size === "sm" ? "h-3.5 w-3.5" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${dims} ${entry.bg} ${entry.text}`}
      aria-hidden="true"
    >
      <Icon className={iconDims} strokeWidth={1.85} />
    </span>
  );
}
