import type { MLCEngineInterface, InitProgressReport } from "@mlc-ai/web-llm";
import {
  approxTokenCount,
  computeLocalInferenceStats,
  formatOfflineErrorMessage,
  getRecommendedChatOptions,
  isGpuDeviceLostError,
  stripThinkBlocks,
  trimRecentHistory,
} from "../utils/offlineModels";
import type { BenchmarkResult, InferenceMetrics } from "../types/gallery";

export interface WebGpuSupportInfo {
  supported: boolean;
  hasShaderF16?: boolean;
  adapterName?: string;
  reason?: string;
}

type WebLlmModule = typeof import("@mlc-ai/web-llm");

let webllmPromise: Promise<WebLlmModule> | null = null;
let engineInstance: MLCEngineInterface | null = null;
let loadedModelId: string | null = null;
let opChain: Promise<void> = Promise.resolve();

function runExclusive<T>(fn: () => Promise<T>): Promise<T> {
  const next = opChain.then(fn, fn);
  opChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getWebLlm(): Promise<WebLlmModule> {
  if (!webllmPromise) {
    webllmPromise = import("@mlc-ai/web-llm");
  }
  return webllmPromise;
}

async function disposeEngineSafely(): Promise<void> {
  const old = engineInstance;
  engineInstance = null;
  loadedModelId = null;
  if (old) {
    try {
      await old.unload();
    } catch {
      // GPUDevice may already be destroyed by the browser driver; ignore cleanup error
    }
  }
}

export async function checkWebGpuSupport(): Promise<WebGpuSupportInfo> {
  if (typeof navigator === "undefined" || !("gpu" in navigator)) {
    return {
      supported: false,
      reason:
        "WebGPU is not available in this browser. Use Chrome or Edge on a WebGPU-capable device.",
    };
  }
  try {
    const navGpu = (
      navigator as Navigator & {
        gpu: {
          requestAdapter: () => Promise<{
            features?: { has: (name: string) => boolean };
            info?: { device?: string; description?: string; vendor?: string };
          } | null>;
        };
      }
    ).gpu;
    const adapter = await navGpu.requestAdapter();
    if (!adapter) {
      return {
        supported: false,
        reason: "No compatible WebGPU adapter was found on this device.",
      };
    }
    const hasShaderF16 = Boolean(adapter.features?.has("shader-f16"));
    const label =
      adapter.info?.device || adapter.info?.description || adapter.info?.vendor || "WebGPU Device";
    return { supported: true, hasShaderF16, adapterName: label };
  } catch {
    return {
      supported: false,
      reason: "Unable to initialize WebGPU on this device.",
    };
  }
}

export async function resolveEffectiveModelId(
  primaryId: string,
  fallbackF32Id?: string,
): Promise<{ modelId: string; usingF32Fallback: boolean }> {
  const gpu = await checkWebGpuSupport();
  if (!gpu.supported) {
    throw new Error(gpu.reason || "WebGPU is required to run offline models.");
  }
  if (!gpu.hasShaderF16) {
    if (fallbackF32Id) {
      return { modelId: fallbackF32Id, usingF32Fallback: true };
    }
    if (primaryId.includes("q4f16_1")) {
      throw new Error(
        "Your phone's GPU does not support WebGPU shader-f16 required for this model. Switch to CPU Safe Mode (Tamil-LM-2B-Instruct or Gemma-3-1B-IT).",
      );
    }
  }
  return { modelId: primaryId, usingF32Fallback: false };
}

export async function inspectCachedModels(modelIds: string[]): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  if (typeof window === "undefined" || !("caches" in window)) {
    for (const id of modelIds) result[id] = false;
    return result;
  }
  try {
    const webllm = await getWebLlm();
    await Promise.all(
      modelIds.map(async (id) => {
        try {
          result[id] = await webllm.hasModelInCache(id);
        } catch {
          result[id] = false;
        }
      }),
    );
  } catch {
    for (const id of modelIds) result[id] = false;
  }
  return result;
}

export function getLoadedOfflineModelId(): string | null {
  return loadedModelId;
}

async function createFreshEngine(
  targetId: string,
  onProgress?: (report: InitProgressReport) => void,
  skipProbe = false,
): Promise<MLCEngineInterface> {
  const webllm = await getWebLlm();

  // Always check if weights are already in Cache Storage before probing the network
  let alreadyCached = false;
  try {
    alreadyCached = await webllm.hasModelInCache(targetId);
  } catch {
    alreadyCached = false;
  }

  // Only probe Hugging Face when not already cached offline
  if (!skipProbe && !alreadyCached) {
    const configEntry = webllm.prebuiltAppConfig.model_list.find((m) => m.model_id === targetId);
    if (configEntry?.model) {
      const configUrl = `${configEntry.model.replace(/\/$/, "")}/resolve/main/mlc-chat-config.json`;
      onProgress?.({
        progress: 0.06,
        timeElapsed: 0,
        text: `Connecting to Hugging Face (${targetId})…`,
      });
      const probeController = new AbortController();
      const timeout = setTimeout(() => probeController.abort(), 15000);
      try {
        const res = await fetch(configUrl, { method: "GET", signal: probeController.signal });
        if (!res.ok) {
          throw new Error(
            `Hugging Face returned HTTP ${res.status} for ${targetId}. Please check your internet connection or try a smaller model.`,
          );
        }
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") {
          throw new Error(
            "Timed out connecting to Hugging Face (15s). Check your Wi-Fi or mobile network and try again.",
          );
        }
        throw err instanceof Error
          ? err
          : new Error("Could not reach Hugging Face to download model files.");
      } finally {
        clearTimeout(timeout);
      }
    }
  }

  // Tear down any previous engine completely rather than calling reload() on a potentially stale GPUDevice
  await disposeEngineSafely();

  const chatOpts = getRecommendedChatOptions(isMobileDevice());
  const engine = await webllm.CreateMLCEngine(
    targetId,
    {
      initProgressCallback: (report: InitProgressReport) => {
        onProgress?.(report);
      },
    },
    chatOpts,
  );

  engineInstance = engine;
  loadedModelId = targetId;
  return engine;
}

export async function loadOfflineModel(
  modelId: string,
  onProgress?: (report: InitProgressReport) => void,
  opts?: { fallbackF32Id?: string; skipProbe?: boolean; forceFresh?: boolean },
): Promise<MLCEngineInterface> {
  return runExclusive(async () => {
    onProgress?.({ progress: 0.02, timeElapsed: 0, text: "Checking WebGPU & shader-f16 support…" });
    const resolved = await resolveEffectiveModelId(modelId, opts?.fallbackF32Id);
    const targetId = resolved.modelId;

    if (!opts?.forceFresh && engineInstance && loadedModelId === targetId) {
      return engineInstance;
    }

    onProgress?.({
      progress: 0.04,
      timeElapsed: 0,
      text: resolved.usingF32Fallback
        ? `Loading WebLLM engine (float32 mode for ${targetId})…`
        : "Loading WebLLM engine module…",
    });

    try {
      return await createFreshEngine(targetId, onProgress, opts?.skipProbe);
    } catch (err) {
      if (isGpuDeviceLostError(err)) {
        await disposeEngineSafely();
      }
      throw new Error(formatOfflineErrorMessage(err, targetId));
    }
  });
}

export async function deleteOfflineModel(modelId: string, fallbackF32Id?: string): Promise<void> {
  return runExclusive(async () => {
    const webllm = await getWebLlm();
    const targets = [modelId, ...(fallbackF32Id ? [fallbackF32Id] : [])];
    for (const id of targets) {
      if (engineInstance && loadedModelId === id) {
        await disposeEngineSafely();
      }
      try {
        await webllm.deleteModelAllInfoInCache(id);
      } catch {
        // ignore missing variant cache
      }
    }
  });
}

async function runStreamWithEngine(
  engine: MLCEngineInterface,
  messages: Array<{ role: "user" | "assistant"; text: string }>,
  opts: { onDelta: (delta: string) => void; signal?: AbortSignal; language?: "en" | "ta" },
): Promise<{ text: string; startMs: number; firstTokenMs?: number; endMs: number }> {
  const systemPrompt =
    opts.language === "ta"
      ? "நீங்கள் தமிழ் மற்றும் ஆங்கிலத்தில் தெளிவாகவும் இயல்பாகவும் பதிலளிக்கும் ஒரு உதவியாளர். கதை அல்லது கவிதை கேட்டால் முழுமையாகவும் அர்த்தமுள்ளதாகவும் எழுதுங்கள்."
      : "You are a helpful, clear, and concise assistant. When asked for a story or poem, write a complete, meaningful response.";
  const recentMessages = trimRecentHistory(messages, 6);
  const formattedMessages = [
    {
      role: "system" as const,
      content: systemPrompt,
    },
    ...recentMessages.map((m) => ({
      role: m.role,
      content: m.text,
    })),
  ];

  // Clear previous conversation KV state so consecutive mobile turns never leak GPU memory
  try {
    await engine.resetChat();
  } catch {
    // ignore if fresh engine has no history
  }

  const startMs = performance.now();
  let firstTokenMs: number | undefined;
  let rawText = "";
  let visibleText = "";

  const handleAbort = () => {
    try {
      engine.interruptGenerate();
    } catch {
      // ignore interrupt errors
    }
  };
  opts.signal?.addEventListener("abort", handleAbort, { once: true });

  try {
    const completion = await engine.chat.completions.create({
      messages: formattedMessages,
      stream: true,
      temperature: 0.35,
      top_p: 0.85,
      max_tokens: isMobileDevice() ? 220 : 256,
    });

    for await (const chunk of completion) {
      if (opts.signal?.aborted) break;
      const delta = chunk.choices[0]?.delta?.content ?? "";
      if (delta) {
        if (firstTokenMs === undefined) firstTokenMs = performance.now();
        rawText += delta;
        const cleaned = stripThinkBlocks(rawText);
        if (cleaned.length > visibleText.length && cleaned.startsWith(visibleText)) {
          const added = cleaned.slice(visibleText.length);
          visibleText = cleaned;
          opts.onDelta(added);
        } else if (cleaned !== visibleText && cleaned.length > 0) {
          visibleText = cleaned;
        }
      }
    }
  } finally {
    opts.signal?.removeEventListener("abort", handleAbort);
  }

  return { text: stripThinkBlocks(rawText).trim(), startMs, firstTokenMs, endMs: performance.now() };
}

export async function streamOfflineChat(
  modelId: string,
  messages: Array<{ role: "user" | "assistant"; text: string }>,
  opts: {
    fallbackF32Id?: string;
    hasCpuFallback?: boolean;
    language?: "en" | "ta";
    onDelta: (delta: string) => void;
    onResetDelta?: () => void;
    onStatus?: (status: string) => void;
    onProgress?: (report: InitProgressReport) => void;
    signal?: AbortSignal;
  },
): Promise<{ text: string; metrics: InferenceMetrics }> {
  return runExclusive(async () => {
    const resolved = await resolveEffectiveModelId(modelId, opts.fallbackF32Id);
    const targetId = resolved.modelId;

    const getEngine = async (forceFresh: boolean) => {
      if (!forceFresh && engineInstance && loadedModelId === targetId) {
        return engineInstance;
      }
      opts.onStatus?.(
        forceFresh
          ? "GPU context reset — reloading local model from cache…"
          : "Loading cached model onto WebGPU…",
      );
      return createFreshEngine(targetId, (r) => {
        opts.onProgress?.(r);
        if (r.text) opts.onStatus?.(r.text);
      }, true);
    };

    let runResult: { text: string; startMs: number; firstTokenMs?: number; endMs: number };

    try {
      const engine = await getEngine(false);
      runResult = await runStreamWithEngine(engine, messages, {
        onDelta: opts.onDelta,
        signal: opts.signal,
        language: opts.language,
      });
    } catch (firstErr) {
      // Automatic one-shot GPUDevice recovery from local Cache Storage (100% offline!)
      if (!opts.signal?.aborted && isGpuDeviceLostError(firstErr)) {
        opts.onResetDelta?.();
        await disposeEngineSafely();
        await sleep(300);

        const webllm = await getWebLlm();
        let retryTargetId = targetId;
        const canTryF32 =
          Boolean(opts.fallbackF32Id) &&
          opts.fallbackF32Id !== targetId &&
          (await webllm.hasModelInCache(opts.fallbackF32Id!).catch(() => false));

        if (canTryF32 && opts.fallbackF32Id) {
          retryTargetId = opts.fallbackF32Id;
          opts.onStatus?.("Retrying with cached float32 WebGPU variant…");
        } else {
          opts.onStatus?.("GPU memory reset — recovering local model from cache…");
        }

        try {
          const freshEngine = await createFreshEngine(
            retryTargetId,
            (r) => {
              opts.onProgress?.(r);
              if (r.text) opts.onStatus?.(r.text);
            },
            true,
          );
          runResult = await runStreamWithEngine(freshEngine, messages, {
            onDelta: opts.onDelta,
            signal: opts.signal,
            language: opts.language,
          });
        } catch (retryErr) {
          await disposeEngineSafely();
          throw new Error(
            formatOfflineErrorMessage(retryErr, retryTargetId, Boolean(opts.hasCpuFallback)),
          );
        }
      } else {
        if (isGpuDeviceLostError(firstErr)) {
          await disposeEngineSafely();
        }
        throw new Error(
          formatOfflineErrorMessage(firstErr, targetId, Boolean(opts.hasCpuFallback)),
        );
      }
    }

    const promptConcat = messages.map((m) => m.text).join("\n");
    const stats = computeLocalInferenceStats(
      runResult.startMs,
      runResult.firstTokenMs,
      runResult.endMs,
      promptConcat,
      runResult.text,
    );

    return {
      text: runResult.text,
      metrics: {
        ttftMs: stats.ttftMs,
        totalMs: stats.totalMs,
        inputTokens: stats.inputTokens,
        approxTokens: stats.approxTokens,
        tokensPerSec: stats.tokensPerSec,
        prefillTokensPerSec: stats.prefillTokensPerSec,
        model: loadedModelId || targetId,
        executionMode: "offline-webgpu",
      },
    };
  });
}

export async function runOfflineModelBenchmark(
  modelId: string,
  fallbackF32Id?: string,
  onProgress?: (report: InitProgressReport) => void,
): Promise<BenchmarkResult> {
  const result = await streamOfflineChat(
    modelId,
    [
      {
        role: "user",
        text: "List 3 practical benefits of running quantized AI models offline on mobile devices.",
      },
    ],
    {
      fallbackF32Id,
      onDelta: () => {},
      onProgress,
    },
  );

  return {
    runtimeModelId: result.metrics.model,
    ttftMs: result.metrics.ttftMs ?? result.metrics.totalMs,
    totalMs: result.metrics.totalMs,
    prefillTokensPerSec: result.metrics.prefillTokensPerSec ?? 0,
    decodeTokensPerSec: result.metrics.tokensPerSec ?? 0,
    inputTokens: approxTokenCount(
      "List 3 practical benefits of running quantized AI models offline on mobile devices.",
    ),
    outputTokens: result.metrics.approxTokens ?? approxTokenCount(result.text),
    note: "Measured directly on this device via WebGPU (offline engine).",
    testedAt: Date.now(),
  };
}
