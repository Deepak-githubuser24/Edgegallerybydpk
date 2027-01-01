export type TaskId =
  | "home"
  | "study-tutor"
  | "ai-chat"
  | "ask-image"
  | "audio-scribe"
  | "prompt-lab"
  | "agent-skills"
  | "mobile-actions"
  | "media-search"
  | "models";

export type TaskCategory = "all" | "llm" | "multimodal" | "tools";

export type ThinkingLevel = "minimal" | "low" | "medium" | "high";

export type Accelerator = "GPU" | "CPU" | "NPU";

export interface GalleryTask {
  id: Exclude<TaskId, "home" | "models">;
  title: string;
  shortDesc: string;
  category: Exclude<TaskCategory, "all">;
  modelLabel: string;
  runtimeLabel: string;
  capabilities: string[];
  accentHex: string;
  featured?: boolean;
}

export interface EdgeModelSpec {
  id: string;
  displayName: string;
  family: "Gemma" | "EmbeddingGemma" | "FunctionGemma" | "Gemini Edge" | "Community";
  runtimeModelId:
    | "gemini-helium"
    | "gemini-3.5-flash-lite"
    | "gemini-3.5-transcribe"
    | "gemini-embedding-2";
  parameterLabel: string;
  quantization: string;
  contextLength: string;
  contextTokens: number;
  sizeLabel: string;
  minMemoryGb: number;
  modalities: Array<"text" | "image" | "audio" | "embedding" | "tools">;
  accelerators: Accelerator[];
  summary: string;
  runtimeHighlight: string;
  bestFor: string;
  sourceLabel: string;
  licenseName: string;
  licenseNote: string;
  targetTask: Exclude<TaskId, "home" | "models">;
  defaultSelected?: boolean;
  offlineWebLlmId?: string;
  offlineFallbackF32Id?: string;
  offlineGgufUrl?: string;
  offlineGgufSizeLabel?: string;
  huggingFaceRepo?: string;
  offlineSizeLabel?: string;
  offlineVramMb?: number;
  offlineLowResource?: boolean;
}

export interface InferenceMetrics {
  ttftMs?: number;
  totalMs: number;
  approxTokens?: number;
  inputTokens?: number;
  approxWords?: number;
  tokensPerSec?: number;
  prefillTokensPerSec?: number;
  model: string;
  thinkingLevel?: string;
  toolCount?: number;
  citationCount?: number;
  indexedCount?: number;
  actionCount?: number;
  executionMode?: "cloud" | "offline-webgpu" | "offline-cpu";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  thought?: string;
  metrics?: InferenceMetrics;
  createdAt: number;
  error?: string;
  imagePreviewUrl?: string;
  truncated?: boolean;
}

export type ChatLanguage = "en" | "ta";

export interface ChatThread {
  id: string;
  title: string;
  model: "gemini-helium" | "gemini-3.5-flash-lite";
  modelDisplayName?: string;
  offlineModelId?: string;
  offlineEngine?: "webgpu" | "cpu";
  language?: ChatLanguage;
  thinkingLevel: ThinkingLevel;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface SampleMediaItem {
  id: string;
  title: string;
  caption: string;
  src: string;
  category: string;
  suggestedPrompts: string[];
}

export interface PromptLabPreset {
  id: string;
  label: string;
  systemInstruction: string;
  prompt: string;
  jsonMode: boolean;
  jsonSchema?: string;
}

export interface PromptLabRun {
  id: string;
  label: string;
  prompt: string;
  output: string;
  thought?: string;
  jsonMode: boolean;
  metrics?: InferenceMetrics;
  createdAt: number;
}

export interface AgentSkill {
  id: string;
  name: string;
  title: string;
  description: string;
  kind: "builtin" | "custom";
  enabled: boolean;
  examplePrompt: string;
  responseTemplate?: string;
}

export interface AgentToolCall {
  name: string;
  arguments: Record<string, unknown>;
  result: Record<string, unknown>;
}

export interface AgentTurn {
  id: string;
  prompt: string;
  text: string;
  thought?: string;
  toolCalls: AgentToolCall[];
  citations: Array<{ url: string; title?: string }>;
  metrics?: InferenceMetrics;
  error?: string;
  createdAt: number;
}

export interface MobileAlarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

export interface MobileNote {
  id: string;
  title: string;
  body: string;
  createdAt: number;
}

export interface MobileEvent {
  id: string;
  title: string;
  date: string;
  time: string;
}

export interface MobileMessage {
  id: string;
  recipient: string;
  message: string;
  sentAt: number;
}

export interface MobileDeviceState {
  wifi: boolean;
  bluetooth: boolean;
  airplaneMode: boolean;
  flashlight: boolean;
  darkTheme: boolean;
  doNotDisturb: boolean;
  brightness: number;
  alarms: MobileAlarm[];
  notes: MobileNote[];
  events: MobileEvent[];
  messages: MobileMessage[];
}

export interface MobileActionDispatch {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface BenchmarkResult {
  runtimeModelId: string;
  ttftMs: number;
  totalMs: number;
  prefillTokensPerSec: number;
  decodeTokensPerSec: number;
  inputTokens: number;
  outputTokens: number;
  note?: string;
  testedAt: number;
}

export interface AppSettings {
  theme: "light" | "dark";
  activeModelId: string;
  accelerator: Accelerator;
  defaultThinkingLevel: ThinkingLevel;
  showMetrics: boolean;
}
