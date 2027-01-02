import type { EdgeModelSpec } from "../types/gallery";

export type ModelFilterTab = "all" | "offline" | "cloud";

export function filterModelsByMode(
  models: EdgeModelSpec[],
  mode: ModelFilterTab,
): EdgeModelSpec[] {
  if (mode === "offline") return models.filter((m) => Boolean(m.offlineWebLlmId));
  if (mode === "cloud") return models.filter((m) => !m.offlineWebLlmId);
  return models;
}

export function clampProgressPercent(progress: number | undefined): number {
  if (typeof progress !== "number" || !Number.isFinite(progress)) return 0;
  return Math.max(0, Math.min(100, Math.round(progress * 100)));
}

export function approxTokenCount(text: string): number {
  if (!text) return 0;
  // Indic scripts (Tamil, Telugu, Devanagari, etc.) tokenize ~2.5x denser per char than English in Gemma-3 SentencePiece.
  const indicChars = (text.match(/[\u0900-\u0DFF]/g) ?? []).length;
  const otherChars = text.length - indicChars;
  return Math.max(1, Math.round(indicChars / 1.6 + otherChars / 4));
}

export function computeLocalInferenceStats(
  startMs: number,
  firstTokenMs: number | undefined,
  endMs: number,
  promptText: string,
  outputText: string,
): {
  ttftMs: number;
  totalMs: number;
  inputTokens: number;
  approxTokens: number;
  tokensPerSec: number;
  prefillTokensPerSec: number;
} {
  const totalMs = Math.max(1, Math.round(endMs - startMs));
  const ttftMs =
    firstTokenMs !== undefined ? Math.max(1, Math.round(firstTokenMs - startMs)) : totalMs;
  const inputTokens = approxTokenCount(promptText);
  const approxTokens = approxTokenCount(outputText);
  const decodeSec = Math.max(0.05, (totalMs - ttftMs) / 1000);
  const prefillSec = Math.max(0.02, ttftMs / 1000);
  return {
    ttftMs,
    totalMs,
    inputTokens,
    approxTokens,
    tokensPerSec: Number((approxTokens / decodeSec).toFixed(1)),
    prefillTokensPerSec: Number((inputTokens / prefillSec).toFixed(1)),
  };
}

export function getOfflineModelIds(models: EdgeModelSpec[]): string[] {
  return models
    .map((m) => m.offlineWebLlmId)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
}

export function isGpuDeviceLostError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /mapAsync|GPUBuffer|external Instance reference|device(?:\s+is)?\s+lost|destroyed|command buffer|allocation failed|out of memory|OOM|WebGPU.*error|Cannot read properties of null.*dispose/i.test(
    msg,
  );
}

export function getRecommendedChatOptions(isMobile: boolean): {
  context_window_size: number;
  sliding_window_size: number;
} {
  return {
    context_window_size: isMobile ? 1024 : 2048,
    sliding_window_size: -1,
  };
}

export function shouldOfferCpuFallback(err: unknown, hasGguf: boolean): boolean {
  return hasGguf && isGpuDeviceLostError(err);
}

export function formatOfflineErrorMessage(
  err: unknown,
  modelId: string,
  hasCpuFallback = false,
): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  if (isGpuDeviceLostError(err)) {
    return hasCpuFallback
      ? `Chrome's WebGPU driver reset while running ${modelId}. Tap "Switch to CPU Safe Mode" below to run this model via WebAssembly (llama.cpp) with zero GPU crashes.`
      : `Your phone's GPU reset while running ${modelId} (common when Chrome drops WebGPU memory or background tabs). Close other heavy apps/tabs and tap Send again — the model stays cached offline. Raw detail: ${raw}`;
  }
  return raw;
}

export function getSpeechLangCode(language: "en" | "ta"): "en-IN" | "ta-IN" {
  return language === "ta" ? "ta-IN" : "en-IN";
}

export function pickSpeechVoice<T extends { lang: string; localService?: boolean }>(
  voices: T[],
  language: "en" | "ta",
  opts?: { requireLocal?: boolean },
): T | undefined {
  if (voices.length === 0) return undefined;
  const targetPrefix = language === "ta" ? "ta" : "en";
  const exactLocale = language === "ta" ? "ta-in" : "en-in";
  const matches = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith(targetPrefix) &&
      (!opts?.requireLocal || v.localService === true),
  );
  if (matches.length === 0) return undefined;
  return (
    matches.find((v) => v.lang.toLowerCase() === exactLocale && v.localService) ??
    matches.find((v) => v.lang.toLowerCase() === exactLocale) ??
    matches.find((v) => v.localService) ??
    matches[0]
  );
}

export function stripThinkBlocks(text: string): string {
  if (!text) return "";
  // Remove complete <think>...</think> blocks and hide any unclosed trailing <think>... during streaming.
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trimStart();
}

export function trimRecentHistory<T>(messages: T[], maxMessages = 6): T[] {
  if (maxMessages <= 0 || messages.length <= maxMessages) return messages;
  return messages.slice(messages.length - maxMessages);
}

export function getOfflineMaxTokensForDepth(
  level: "minimal" | "low" | "medium" | "high" = "medium",
  voiceMode = false,
): number {
  if (voiceMode) return 200;
  switch (level) {
    case "minimal":
      return 180;
    case "low":
      return 360;
    case "medium":
      return 520;
    case "high":
      return 700;
  }
}

/**
 * Keeps the latest message and walks backward adding prior turns only while
 * staying inside maxHistoryTokens — preventing a single long story from adding
 * 30+ seconds of prefill wait on the next turn.
 */
export function trimHistoryByTokenBudget<T extends { role: "user" | "assistant"; text: string }>(
  messages: T[],
  maxHistoryTokens = 480,
): T[] {
  if (messages.length <= 1) return messages;
  const result: T[] = [];
  let used = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    const est = approxTokenCount(msg.text) + 6;
    if (result.length === 0) {
      result.push(msg);
      used += est;
      continue;
    }
    if (used + est > maxHistoryTokens || result.length >= 6) break;
    result.push(msg);
    used += est;
  }
  return result.reverse();
}

/**
 * Guarantees strict alternating user/assistant turns starting with `user` and
 * containing no empty/whitespace messages — preventing Gemma-3 Jinja crashes
 * after aborted/errored turns or history slicing.
 */
export function sanitizeChatTurns(
  messages: Array<{ role: "user" | "assistant"; text: string }>,
): Array<{ role: "user" | "assistant"; text: string }> {
  const cleaned: Array<{ role: "user" | "assistant"; text: string }> = [];
  for (const msg of messages) {
    const text = msg.text.trim();
    if (!text) continue;
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === msg.role) {
      prev.text = `${prev.text}\n${text}`;
    } else {
      cleaned.push({ role: msg.role, text });
    }
  }
  while (cleaned.length > 0 && cleaned[0].role !== "user") {
    cleaned.shift();
  }
  return cleaned;
}

export function prepareTextForSpeech(text: string): string {
  if (!text) return "";
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_#`~>]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits long replies into sentence-aligned chunks (~170 chars max) because
 * Android Chrome's SpeechSynthesis silently stalls on very long utterances.
 */
export function splitTextIntoSpeechChunks(text: string, maxChunkLen = 170): string[] {
  const clean = prepareTextForSpeech(text);
  if (!clean) return [];
  if (clean.length <= maxChunkLen) return [clean];

  const sentences = clean.match(/[^.!?।]+[.!?।]?/g) ?? [clean];
  const chunks: string[] = [];
  let current = "";

  for (const raw of sentences) {
    const part = raw.trim();
    if (!part) continue;
    if (!current) {
      if (part.length <= maxChunkLen) {
        current = part;
      } else {
        // Hard-split oversized sentence on whitespace
        const words = part.split(" ");
        for (const w of words) {
          if (!current) {
            current = w;
          } else if (current.length + 1 + w.length <= maxChunkLen) {
            current += ` ${w}`;
          } else {
            chunks.push(current);
            current = w;
          }
        }
      }
    } else if (current.length + 1 + part.length <= maxChunkLen) {
      current += ` ${part}`;
    } else {
      chunks.push(current);
      current = part;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Removes a broken trailing foreign-script word fragment (e.g. Cyrillic `кван`
 * leaking at the cutoff of a Tamil story) before continuing generation.
 */
export function cleanTrailingIncompleteFragment(text: string): string {
  const trimmed = text.trimEnd();
  if (!trimmed) return "";
  if (/[\u0B80-\u0BFF]/.test(trimmed)) {
    return trimmed.replace(/[\s,]+[\u0400-\u04FF]+$/u, "").trimEnd();
  }
  return trimmed;
}

/**
 * Strips repeated sentence/phrase echoes from the start of a continuation reply.
 */
export function stripContinuationOverlap(existingText: string, continuationText: string): string {
  const prev = existingText.trimEnd();
  let next = continuationText.trimStart();
  if (!prev || !next) return next;

  // 1. Strip exact suffix/prefix overlap (checking longest first, min 8 chars)
  const maxCheck = Math.min(prev.length, next.length, 240);
  for (let len = maxCheck; len >= 8; len--) {
    if (prev.slice(prev.length - len) === next.slice(0, len)) {
      next = next.slice(len).trimStart();
      break;
    }
  }

  // 2. Drop leading continuation sentences that already appear near the end of existingText
  const tailWindow = prev.slice(-400);
  const sentences = next.match(/[^.!?।]+[.!?।]?\s*/g);
  if (sentences && sentences.length > 0) {
    let dropCount = 0;
    for (const s of sentences) {
      const normalized = s.trim();
      if (normalized.length >= 16 && tailWindow.includes(normalized)) {
        dropCount++;
      } else {
        break;
      }
    }
    if (dropCount > 0) {
      next = sentences.slice(dropCount).join("").trimStart();
    }
  }
  return next;
}

/**
 * Detects degenerate repetition loops (the same 24+ char phrase occurring 3+ times)
 * so offline CPU decoding can stop cleanly instead of wasting 20+ seconds repeating.
 */
export function hasRepetitionLoop(text: string): boolean {
  if (text.length < 90) return false;
  const normalized = text.replace(/\s+/g, " ");
  const sentences = normalized
    .split(/[.!?।]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 22);

  if (sentences.length >= 3) {
    const counts = new Map<string, number>();
    for (const s of sentences) {
      const c = (counts.get(s) ?? 0) + 1;
      if (c >= 3) return true;
      counts.set(s, c);
    }
  }

  // Check exact sliding suffix repeat (catches loops without periods)
  const tailLen = 32;
  if (normalized.length >= tailLen * 3) {
    const tail = normalized.slice(-tailLen);
    let hits = 0;
    let idx = 0;
    while ((idx = normalized.indexOf(tail, idx)) !== -1) {
      hits++;
      if (hits >= 3) return true;
      idx += tailLen;
    }
  }
  return false;
}

export function buildContinuationPrompt(existingText: string, language: "en" | "ta"): string {
  const cleaned = cleanTrailingIncompleteFragment(existingText);
  const tail = cleaned.slice(-180).trim();
  if (language === "ta") {
    return `கீழே உள்ள பகுதியின் தொடர்ச்சியாக, அடுத்த வாக்கியத்திலிருந்து மட்டும் எழுதி முழுமையாக முடிக்கவும். ஏற்கனவே எழுதிய எந்த வாக்கியத்தையும் மீண்டும் எழுத வேண்டாம். முன்னுரை வேண்டாம்.\n\n"...${tail}"`;
  }
  return `Continue directly from the exact ending below and finish cleanly. Do NOT repeat any sentence already written and do NOT add any intro phrase.\n\n"...${tail}"`;
}

export interface CpuChatConfig {
  family: "gemma3" | "qwen35";
  systemPrompt: string;
  temperature: number;
  topP: number;
  topK: number;
  penaltyRepeat: number;
  maxTokens: number;
  historyTokenBudget: number;
  nCtx: number;
  nBatch: number;
  cachePrompt: boolean;
  chatTemplateKwargs?: Record<string, boolean>;
}

export function shouldDisablePromptCache(
  originalMessageCount: number,
  trimmedMessageCount: number,
  baseCachePrompt: boolean,
): boolean {
  if (!baseCachePrompt) return true;
  return trimmedMessageCount < originalMessageCount;
}

export function getCpuChatConfig(
  ggufUrl: string,
  language: "en" | "ta",
  opts?: {
    thinkingLevel?: "minimal" | "low" | "medium" | "high";
    voiceMode?: boolean;
    isContinuation?: boolean;
  },
): CpuChatConfig {
  const isTamilLm = /tamil-lm|qwen3/i.test(ggufUrl);
  const voiceMode = Boolean(opts?.voiceMode);
  const isContinuation = Boolean(opts?.isContinuation);
  const baseMaxTokens = getOfflineMaxTokensForDepth(opts?.thinkingLevel ?? "medium", voiceMode);
  const maxTokens = isContinuation
    ? Math.min(360, Math.max(220, Math.round(baseMaxTokens * 0.7)))
    : baseMaxTokens;
  // Tamil characters consume ~2.5-3x more tokens than English; give Gemma-3 enough room
  // so voice chats do not hit auto-trim after a single turn and echo the same answer.
  const historyTokenBudget = isTamilLm
    ? isContinuation
      ? 240
      : voiceMode
        ? 320
        : 440
    : isContinuation
      ? 320
      : voiceMode
        ? 460
        : 640;

  if (isTamilLm) {
    const basePrompt =
      language === "ta"
        ? "நீங்கள் தெளிவாகப் பதிலளிக்கும் தமிழ் உதவியாளர். ஆங்கில அறிவியல் சொற்கள் வந்தாலும் எளிய தமிழில் விளக்குங்கள்."
        : "You are a helpful, accurate, and polite assistant.";
    const voiceHint = voiceMode
      ? language === "ta"
        ? " 2-3 சிறிய வாக்கியங்களில் பதில் சொல்லுங்கள்."
        : " Reply in 2 to 3 short spoken sentences."
      : "";
    return {
      family: "qwen35",
      systemPrompt: basePrompt + voiceHint,
      temperature: isContinuation ? 0.65 : voiceMode ? 0.62 : 0.55,
      topP: 0.9,
      topK: 40,
      penaltyRepeat: isContinuation ? 1.14 : voiceMode ? 1.1 : 1.05,
      maxTokens,
      historyTokenBudget,
      nCtx: 1024,
      nBatch: 128,
      // Qwen3.5 uses hybrid Gated DeltaNet SSM layers; disabling prefix cache avoids multi-turn WASM stalls.
      cachePrompt: false,
      chatTemplateKwargs: { enable_thinking: false },
    };
  }

  // Minimal natural system prompt = faster TTFT and zero instruction-echoing on Gemma-3-1B
  const basePrompt =
    language === "ta"
      ? "நீங்கள் உதவிகரமான, இயல்பான தமிழ் உதவியாளர். எப்போதும் தெளிவான தமிழ் எழுத்துக்களில் பதிலளியுங்கள்."
      : "You are a clear, helpful assistant. Answer naturally in plain language.";
  const voiceHint = voiceMode
    ? language === "ta"
      ? " 2-3 சிறிய வாக்கியங்களில் புதிய தகவலுடன் பதில் சொல்லுங்கள்; முந்தைய பதிலை மீண்டும் சொல்ல வேண்டாம்."
      : " Reply in 2 to 3 short sentences suited for speech."
    : "";

  return {
    family: "gemma3",
    systemPrompt: basePrompt + voiceHint,
    temperature: isContinuation ? 0.68 : voiceMode ? 0.65 : 0.6,
    topP: 0.95,
    topK: 64,
    // Stronger repeat penalty in voice/continuation prevents Gemma-3-1B from echoing its last Tamil turn
    penaltyRepeat: isContinuation ? 1.16 : voiceMode ? 1.14 : 1.08,
    maxTokens,
    historyTokenBudget,
    nCtx: 2048,
    nBatch: 256,
    cachePrompt: true,
    chatTemplateKwargs: undefined,
  };
}
