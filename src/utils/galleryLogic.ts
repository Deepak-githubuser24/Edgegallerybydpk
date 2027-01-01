import type {
  AgentSkill,
  EdgeModelSpec,
  GalleryTask,
  MobileActionDispatch,
  MobileDeviceState,
  TaskCategory,
} from "../types/gallery";

export function filterTasks(
  tasks: GalleryTask[],
  category: TaskCategory,
  searchQuery: string,
): GalleryTask[] {
  const q = searchQuery.trim().toLowerCase();
  return tasks.filter((task) => {
    const matchesCategory = category === "all" || task.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    const haystack = `${task.title} ${task.shortDesc} ${task.modelLabel} ${task.capabilities.join(" ")}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function filterModels(
  models: EdgeModelSpec[],
  family: string,
  searchQuery: string,
): EdgeModelSpec[] {
  const q = searchQuery.trim().toLowerCase();
  return models.filter((model) => {
    const matchesFamily = family === "all" || model.family === family;
    if (!matchesFamily) return false;
    if (!q) return true;
    const haystack = `${model.displayName} ${model.family} ${model.summary} ${model.modalities.join(" ")}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function applyMobileActions(
  current: MobileDeviceState,
  actions: MobileActionDispatch[],
  now = Date.now(),
): MobileDeviceState {
  let next: MobileDeviceState = {
    ...current,
    alarms: [...current.alarms],
    notes: [...current.notes],
    events: [...current.events],
    messages: [...current.messages],
  };

  for (let i = 0; i < actions.length; i++) {
    const action = actions[i];
    const args = action.arguments ?? {};

    if (action.name === "toggle_setting") {
      const setting = String(args.setting ?? "");
      const enabled = Boolean(args.enabled);
      if (
        setting === "wifi" ||
        setting === "bluetooth" ||
        setting === "airplaneMode" ||
        setting === "flashlight" ||
        setting === "darkTheme" ||
        setting === "doNotDisturb"
      ) {
        next = { ...next, [setting]: enabled };
        if (setting === "airplaneMode" && enabled) {
          next.wifi = false;
          next.bluetooth = false;
        }
      }
    } else if (action.name === "set_brightness") {
      const raw = Number(args.level);
      if (Number.isFinite(raw)) {
        next = { ...next, brightness: Math.max(10, Math.min(100, Math.round(raw))) };
      }
    } else if (action.name === "set_alarm") {
      const time = String(args.time ?? "07:00").trim() || "07:00";
      const label = String(args.label ?? "Alarm").trim() || "Alarm";
      next.alarms = [
        { id: `al-${now}-${i}`, time, label, enabled: true },
        ...next.alarms,
      ];
    } else if (action.name === "add_note") {
      const title = String(args.title ?? "Quick note").trim() || "Quick note";
      const body = String(args.body ?? "").trim();
      next.notes = [
        { id: `nt-${now}-${i}`, title, body, createdAt: now },
        ...next.notes,
      ];
    } else if (action.name === "create_calendar_event") {
      const title = String(args.title ?? "New event").trim() || "New event";
      const date = String(args.date ?? "Today").trim() || "Today";
      const time = String(args.time ?? "12:00").trim() || "12:00";
      next.events = [
        { id: `ev-${now}-${i}`, title, date, time },
        ...next.events,
      ];
    } else if (action.name === "send_message") {
      const recipient = String(args.recipient ?? "Contact").trim() || "Contact";
      const message = String(args.message ?? "").trim();
      if (message) {
        next.messages = [
          { id: `ms-${now}-${i}`, recipient, message, sentAt: now },
          ...next.messages,
        ];
      }
    }
  }

  return next;
}

export function validateCustomSkillInput(
  name: string,
  description: string,
  existingSkills: AgentSkill[],
): { ok: true; sanitizedName: string } | { ok: false; error: string } {
  const sanitizedName = name.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
  if (!sanitizedName || sanitizedName.length < 2) {
    return { ok: false, error: "Function name must be at least 2 alphanumeric characters." };
  }
  if (/^\d/.test(sanitizedName)) {
    return { ok: false, error: "Function name cannot start with a digit." };
  }
  if (!description.trim() || description.trim().length < 6) {
    return { ok: false, error: "Add a short description so the model knows when to call this skill." };
  }
  if (existingSkills.some((s) => s.name === sanitizedName)) {
    return { ok: false, error: `A skill named "${sanitizedName}" already exists.` };
  }
  return { ok: true, sanitizedName };
}

export function formatDurationMs(ms: number | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatJsonPretty(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function deriveThreadTitle(firstPrompt: string): string {
  const clean = firstPrompt.replace(/\s+/g, " ").trim();
  if (!clean) return "New conversation";
  return clean.length > 42 ? `${clean.slice(0, 42).trimEnd()}…` : clean;
}

export function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStoredJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in restricted browsing contexts
  }
}
