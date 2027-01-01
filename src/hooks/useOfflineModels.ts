import { useEffect, useState } from "react";
import { MODEL_ALLOWLIST } from "../data/catalog";
import {
  checkWebGpuSupport,
  deleteOfflineModel,
  getLoadedOfflineModelId,
  inspectCachedModels,
  loadOfflineModel,
  type WebGpuSupportInfo,
} from "../services/webllmRuntime";
import {
  deleteGgufModel,
  downloadGgufModel,
  inspectCachedGgufModels,
} from "../services/wllamaRuntime";
import { clampProgressPercent, getOfflineModelIds } from "../utils/offlineModels";

interface OfflineStoreState {
  gpuInfo: WebGpuSupportInfo | null;
  cachedMap: Record<string, boolean>;
  cpuCachedMap: Record<string, boolean>;
  downloadingId: string | null;
  downloadingEngine: "webgpu" | "cpu" | null;
  downloadPercent: number;
  downloadText: string;
  loadedId: string | null;
  errorMap: Record<string, string>;
}

let state: OfflineStoreState = {
  gpuInfo: null,
  cachedMap: {},
  cpuCachedMap: {},
  downloadingId: null,
  downloadingEngine: null,
  downloadPercent: 0,
  downloadText: "",
  loadedId: null,
  errorMap: {},
};

const listeners = new Set<() => void>();
let initialized = false;
let activeDownloadEpoch = 0;

function emit() {
  for (const fn of listeners) fn();
}

function setState(patch: Partial<OfflineStoreState>) {
  state = { ...state, ...patch };
  emit();
}

function getAllCandidateIds(): string[] {
  const primaries = getOfflineModelIds(MODEL_ALLOWLIST);
  const fallbacks = MODEL_ALLOWLIST.map((m) => m.offlineFallbackF32Id).filter(
    (id): id is string => typeof id === "string" && id.length > 0,
  );
  return [...primaries, ...fallbacks];
}

function getAllGgufUrls(): string[] {
  return MODEL_ALLOWLIST.map((m) => m.offlineGgufUrl).filter(
    (u): u is string => typeof u === "string" && u.length > 0,
  );
}

async function initStore() {
  if (initialized) return;
  initialized = true;
  const ids = getAllCandidateIds();
  const ggufUrls = getAllGgufUrls();
  const [gpuInfo, rawCached, cpuCachedMap] = await Promise.all([
    checkWebGpuSupport(),
    inspectCachedModels(ids),
    inspectCachedGgufModels(ggufUrls),
  ]);

  // Reflect fallback f32 cached status under primary model key as well
  const cachedMap: Record<string, boolean> = { ...rawCached };
  for (const m of MODEL_ALLOWLIST) {
    if (m.offlineWebLlmId && m.offlineFallbackF32Id && rawCached[m.offlineFallbackF32Id]) {
      cachedMap[m.offlineWebLlmId] = true;
    }
  }

  setState({
    gpuInfo,
    cachedMap,
    cpuCachedMap,
    loadedId: getLoadedOfflineModelId(),
  });
}

export async function downloadOfflineModelAction(offlineModelId: string): Promise<boolean> {
  if (state.downloadingId) return false;
  const epoch = ++activeDownloadEpoch;
  const spec = MODEL_ALLOWLIST.find((m) => m.offlineWebLlmId === offlineModelId);
  const nextErrors = { ...state.errorMap };
  delete nextErrors[offlineModelId];
  setState({
    downloadingId: offlineModelId,
    downloadingEngine: "webgpu",
    downloadPercent: 2,
    downloadText: "Preparing download from Hugging Face…",
    errorMap: nextErrors,
  });

  try {
    await loadOfflineModel(
      offlineModelId,
      (report) => {
        if (epoch !== activeDownloadEpoch) return;
        const pct = clampProgressPercent(report.progress);
        setState({
          downloadPercent: pct > 0 ? pct : Math.max(state.downloadPercent, 4),
          downloadText: report.text || "Downloading shards from Hugging Face…",
        });
      },
      { fallbackF32Id: spec?.offlineFallbackF32Id },
    );

    if (epoch !== activeDownloadEpoch) return false;

    try {
      await navigator.storage?.persist?.();
    } catch {
      // ignore if browser denies persistent storage
    }

    setState({
      cachedMap: { ...state.cachedMap, [offlineModelId]: true },
      loadedId: offlineModelId,
      downloadingId: null,
      downloadingEngine: null,
      downloadPercent: 100,
      downloadText: "",
    });
    return true;
  } catch (err) {
    if (epoch !== activeDownloadEpoch) return false;
    const message = err instanceof Error ? err.message : "Failed to download offline model.";
    setState({
      downloadingId: null,
      downloadingEngine: null,
      downloadPercent: 0,
      downloadText: "",
      errorMap: { ...state.errorMap, [offlineModelId]: message },
    });
    return false;
  }
}

export async function downloadCpuOfflineModelAction(
  offlineModelId: string,
  ggufUrl: string,
): Promise<boolean> {
  if (state.downloadingId) return false;
  const epoch = ++activeDownloadEpoch;
  const nextErrors = { ...state.errorMap };
  delete nextErrors[offlineModelId];
  setState({
    downloadingId: ggufUrl,
    downloadingEngine: "cpu",
    downloadPercent: 2,
    downloadText: "Preparing CPU Safe Mode download (GGUF)…",
    errorMap: nextErrors,
  });

  try {
    await downloadGgufModel(ggufUrl, (report) => {
      if (epoch !== activeDownloadEpoch) return;
      const pct = clampProgressPercent(report.progress);
      setState({
        downloadPercent: pct > 0 ? pct : Math.max(state.downloadPercent, 4),
        downloadText: report.text || "Downloading GGUF for CPU mode…",
      });
    });

    if (epoch !== activeDownloadEpoch) return false;

    try {
      await navigator.storage?.persist?.();
    } catch {
      // ignore if browser denies persistent storage
    }

    setState({
      cpuCachedMap: { ...state.cpuCachedMap, [ggufUrl]: true },
      downloadingId: null,
      downloadingEngine: null,
      downloadPercent: 100,
      downloadText: "",
    });
    return true;
  } catch (err) {
    if (epoch !== activeDownloadEpoch) return false;
    const message = err instanceof Error ? err.message : "Failed to download CPU GGUF model.";
    setState({
      downloadingId: null,
      downloadingEngine: null,
      downloadPercent: 0,
      downloadText: "",
      errorMap: { ...state.errorMap, [offlineModelId]: message },
    });
    return false;
  }
}

export function cancelOfflineDownloadAction() {
  activeDownloadEpoch++;
  setState({
    downloadingId: null,
    downloadingEngine: null,
    downloadPercent: 0,
    downloadText: "",
  });
}

export async function removeOfflineModelAction(offlineModelId: string): Promise<void> {
  const spec = MODEL_ALLOWLIST.find((m) => m.offlineWebLlmId === offlineModelId);
  try {
    await deleteOfflineModel(offlineModelId, spec?.offlineFallbackF32Id);
    setState({
      cachedMap: { ...state.cachedMap, [offlineModelId]: false },
      loadedId: state.loadedId === offlineModelId ? null : state.loadedId,
      errorMap: { ...state.errorMap, [offlineModelId]: "" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not remove cached model.";
    setState({
      errorMap: { ...state.errorMap, [offlineModelId]: message },
    });
  }
}

export async function removeCpuOfflineModelAction(ggufUrl: string): Promise<void> {
  try {
    await deleteGgufModel(ggufUrl);
    setState({
      cpuCachedMap: { ...state.cpuCachedMap, [ggufUrl]: false },
    });
  } catch {
    // ignore cleanup error
  }
}

export function useOfflineModels() {
  const [snap, setSnap] = useState<OfflineStoreState>(state);

  useEffect(() => {
    const listener = () => setSnap(state);
    listeners.add(listener);
    void initStore();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const cachedCount = MODEL_ALLOWLIST.filter(
    (m) =>
      (m.offlineWebLlmId && Boolean(snap.cachedMap[m.offlineWebLlmId])) ||
      (m.offlineGgufUrl && Boolean(snap.cpuCachedMap[m.offlineGgufUrl])),
  ).length;

  return {
    ...snap,
    cachedCount,
    downloadModel: downloadOfflineModelAction,
    downloadCpuModel: downloadCpuOfflineModelAction,
    cancelDownload: cancelOfflineDownloadAction,
    removeModel: removeOfflineModelAction,
    removeCpuModel: removeCpuOfflineModelAction,
  };
}
