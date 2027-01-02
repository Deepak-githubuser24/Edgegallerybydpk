import type { Wllama } from "@wllama/wllama";
import {
  computeLocalInferenceStats,
  getCpuChatConfig,
  hasRepetitionLoop,
  sanitizeChatTurns,
  stripThinkBlocks,
  trimHistoryByTokenBudget,
  shouldDisablePromptCache,
} from "../utils/offlineModels";
import type { InferenceMetrics, ThinkingLevel } from "../types/gallery";

type WllamaModule = typeof import("@wllama/wllama");

const WLLAMA_ASSETS = {
  default: "/wllama/wllama.wasm",
  "single-thread/wllama.wasm": "/wllama/wllama.wasm",
};

let wllamaModulePromise: Promise<WllamaModule> | null = null;
let instance: Wllama | null = null;
let loadedUrl: string | null = null;
let opChain: Promise<void> = Promise.resolve();

function runExclusive<T>(fn: () => Promise<T>): Promise<T> {
  const next = opChain.then(fn, fn);
  opChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function getWllamaModule(): Promise<WllamaModule> {
  if (!wllamaModulePromise) {
    wllamaModulePromise = import("@wllama/wllama");
  }
  return wllamaModulePromise;
}

function getCpuThreadCount(): number {
  if (typeof globalThis !== "undefined" && globalThis.crossOriginIsolated) {
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2;
    return Math.max(1, Math.min(4, cores));
  }
  // Single-thread WASM works cleanly inside any iframe/PWA without COOP/COEP headers
  return 1;
}

async function createInstance(): Promise<Wllama> {
  const mod = await getWllamaModule();
  const wllama = new mod.Wllama(WLLAMA_ASSETS, {
    allowOffline: true,
    suppressNativeLog: true,
    parallelDownloads: 2,
  });
  return wllama;
}

async function ensureInstance(): Promise<Wllama> {
  if (!instance) {
    instance = await createInstance();
  }
  return instance;
}

async function disposeInstance(): Promise<void> {
  const old = instance;
  instance = null;
  loadedUrl = null;
  if (old) {
    try {
      await old.exit();
    } catch {
      // ignore teardown errors
    }
  }
}

export async function inspectCachedGgufModels(urls: string[]): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  for (const u of urls) result[u] = false;
  if (typeof window === "undefined" || urls.length === 0) return result;
  try {
    const wllama = await ensureInstance();
    const models = await wllama.modelManager.getModels();
    const cachedSet = new Set(models.map((m) => m.url));
    for (const u of urls) {
      result[u] = cachedSet.has(u);
    }
  } catch {
    // leave defaults as false if storage is unavailable
  }
  return result;
}

export async function isGgufModelCached(url: string): Promise<boolean> {
  const map = await inspectCachedGgufModels([url]);
  return Boolean(map[url]);
}

async function loadGgufInternal(
  ggufUrl: string,
  onProgress?: (progress: { progress: number; text: string }) => void,
): Promise<Wllama> {
  if (instance && loadedUrl === ggufUrl && instance.isModelLoaded()) {
    return instance;
  }

  // Tear down any previously loaded model cleanly before loading a new GGUF
  if (instance && loadedUrl !== ggufUrl && instance.isModelLoaded()) {
    await disposeInstance();
  }

  const wllama = await ensureInstance();

  const cachedModels = await wllama.modelManager.getModels();
  const isCached = cachedModels.some((m) => m.url === ggufUrl);

  if (!isCached && typeof navigator !== "undefined" && !navigator.onLine) {
    throw new Error(
      "This CPU offline model has not been downloaded yet. Connect to the internet once to save it locally.",
    );
  }

  onProgress?.({
    progress: isCached ? 0.25 : 0.05,
    text: isCached
      ? "Loading cached GGUF model into CPU memory…"
      : "Downloading GGUF model for crash-proof CPU mode…",
  });

  const loadConfig = getCpuChatConfig(ggufUrl, "ta");
  await wllama.loadModelFromUrl(ggufUrl, {
    useCache: true,
    n_gpu_layers: 0, // Pure CPU/WASM — bypasses broken Android Chrome WebGPU/Vulkan drivers
    n_ctx: loadConfig.nCtx,
    n_batch: loadConfig.nBatch,
    n_threads: getCpuThreadCount(),
    progressCallback: ({ loaded, total }) => {
      const ratio = total > 0 ? loaded / total : 0;
      const pct = Math.round(ratio * 100);
      const mbLoaded = (loaded / (1024 * 1024)).toFixed(0);
      const mbTotal = total > 0 ? (total / (1024 * 1024)).toFixed(0) : "?";
      onProgress?.({
        progress: Math.max(0.05, Math.min(0.95, ratio)),
        text: isCached
          ? `Loading cached GGUF model (${pct}%)…`
          : `Downloading GGUF (${mbLoaded} / ${mbTotal} MB · ${pct}%)`,
      });
    },
  });

  loadedUrl = ggufUrl;
  onProgress?.({ progress: 1, text: "CPU offline model ready" });
  return wllama;
}

export async function downloadGgufModel(
  ggufUrl: string,
  onProgress?: (progress: { progress: number; text: string }) => void,
): Promise<void> {
  return runExclusive(async () => {
    try {
      await loadGgufInternal(ggufUrl, onProgress);
    } catch (err) {
      await disposeInstance();
      const raw = err instanceof Error ? err.message : String(err ?? "CPU model download failed.");
      if (/failed to fetch|networkerror|load failed/i.test(raw)) {
        throw new Error(
          "Could not download the GGUF model from Hugging Face. Check your internet connection and try again.",
        );
      }
      throw new Error(raw);
    }
  });
}

export async function deleteGgufModel(ggufUrl: string): Promise<void> {
  return runExclusive(async () => {
    if (instance && loadedUrl === ggufUrl) {
      await disposeInstance();
    }
    try {
      const wllama = await ensureInstance();
      const models = await wllama.modelManager.getModels({ includeInvalid: true });
      for (const m of models) {
        if (m.url === ggufUrl) {
          await m.remove();
        }
      }
    } catch {
      // ignore if already absent
    }
  });
}

export async function streamCpuOfflineChat(
  ggufUrl: string,
  messages: Array<{ role: "user" | "assistant"; text: string }>,
  opts: {
    modelLabel: string;
    language?: "en" | "ta";
    thinkingLevel?: ThinkingLevel;
    voiceMode?: boolean;
    isContinuation?: boolean;
    onDelta: (delta: string) => void;
    onStatus?: (status: string) => void;
    signal?: AbortSignal;
  },
): Promise<{ text: string; truncated: boolean; metrics: InferenceMetrics }> {
  return runExclusive(async () => {
    const wllama = await loadGgufInternal(ggufUrl, (p) => {
      if (p.text) opts.onStatus?.(p.text);
    });

    const chatConfig = getCpuChatConfig(ggufUrl, opts.language ?? "en", {
      thinkingLevel: opts.thinkingLevel,
      voiceMode: opts.voiceMode,
      isContinuation: opts.isContinuation,
    });

    const baseTurns = opts.isContinuation
      ? messages.slice(-1)
      : trimHistoryByTokenBudget(messages, chatConfig.historyTokenBudget);
    const wasHistoryTrimmed = baseTurns.length < messages.length;
    const disableCache = shouldDisablePromptCache(
      messages.length,
      baseTurns.length,
      chatConfig.cachePrompt,
    );
    const effectiveRepeatPenalty = wasHistoryTrimmed
      ? Math.max(chatConfig.penaltyRepeat, 1.16)
      : chatConfig.penaltyRepeat;

    let recentMessages = sanitizeChatTurns(baseTurns);
    if (recentMessages.length === 0) {
      const lastNonEmpty = [...messages].reverse().find((m) => m.text.trim().length > 0);
      if (lastNonEmpty) {
        recentMessages = [{ role: "user", text: lastNonEmpty.text.trim() }];
      }
    }
    const formattedMessages = [
      {
        role: "system" as const,
        content: chatConfig.systemPrompt,
      },
      ...recentMessages.map((m) => ({
        role: m.role,
        content: m.text,
      })),
    ];

    opts.onStatus?.("Thinking on CPU (no GPU)…");
    const startMs = performance.now();
    let firstTokenMs: number | undefined;
    let rawText = "";
    let visibleText = "";
    let finishReason: string | null | undefined = null;

    const stream = await wllama.createChatCompletion({
      messages: formattedMessages,
      stream: true,
      max_tokens: chatConfig.maxTokens,
      temperature: chatConfig.temperature,
      top_p: chatConfig.topP,
      top_k: chatConfig.topK,
      penalty_repeat: effectiveRepeatPenalty,
      cache_prompt: !disableCache,
      ...(chatConfig.chatTemplateKwargs
        ? { chat_template_kwargs: chatConfig.chatTemplateKwargs }
        : {}),
      abortSignal: opts.signal,
    });

    let loopStopped = false;
    for await (const chunk of stream) {
      if (opts.signal?.aborted) break;
      const choice = chunk.choices[0];
      if (choice?.finish_reason) {
        finishReason = choice.finish_reason;
      }
      const delta = choice?.delta?.content ?? "";
      if (delta) {
        if (firstTokenMs === undefined) firstTokenMs = performance.now();
        rawText += delta;
        const cleaned = stripThinkBlocks(rawText);
        if (cleaned.length >= 100 && hasRepetitionLoop(cleaned)) {
          loopStopped = true;
          break;
        }
        if (cleaned.length > visibleText.length && cleaned.startsWith(visibleText)) {
          const added = cleaned.slice(visibleText.length);
          visibleText = cleaned;
          opts.onDelta(added);
        } else if (cleaned !== visibleText && cleaned.length > 0) {
          visibleText = cleaned;
        }
      }
    }

    const finalText = stripThinkBlocks(rawText).trim();
    const promptConcat = recentMessages.map((m) => m.text).join("\n");
    const stats = computeLocalInferenceStats(
      startMs,
      firstTokenMs,
      performance.now(),
      promptConcat,
      finalText,
    );
    const truncated = !opts.signal?.aborted && !loopStopped && finishReason === "length";

    return {
      text: finalText,
      truncated,
      metrics: {
        ttftMs: stats.ttftMs,
        totalMs: stats.totalMs,
        inputTokens: stats.inputTokens,
        approxTokens: stats.approxTokens,
        tokensPerSec: stats.tokensPerSec,
        prefillTokensPerSec: stats.prefillTokensPerSec,
        model: `${opts.modelLabel} (CPU WASM)`,
        thinkingLevel: opts.voiceMode ? "voice" : opts.thinkingLevel,
        executionMode: "offline-cpu",
      },
    };
  });
}
