import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  ExternalLink,
  HardDrive,
  List,
  Loader2,
  MoreVertical,
  Plus,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { useState } from "react";
import { MODEL_ALLOWLIST } from "../data/catalog";
import { useOfflineModels } from "../hooks/useOfflineModels";
import { runOfflineModelBenchmark } from "../services/webllmRuntime";
import type { Accelerator, BenchmarkResult, EdgeModelSpec, TaskId } from "../types/gallery";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";
import { formatDurationMs } from "../utils/galleryLogic";
import { filterModelsByMode, type ModelFilterTab } from "../utils/offlineModels";

interface ModelManagerViewProps {
  activeModelId: string;
  accelerator: Accelerator;
  onSelectModel: (modelId: string) => void;
  onSelectAccelerator: (acc: Accelerator) => void;
  onTryModel?: (modelId: string, targetTask: Exclude<TaskId, "home" | "models">) => void;
  onClose?: () => void;
}

export function ModelManagerView({
  activeModelId,
  accelerator,
  onSelectModel,
  onSelectAccelerator,
  onTryModel,
  onClose,
}: ModelManagerViewProps) {
  const [models, setModels] = useState<EdgeModelSpec[]>(MODEL_ALLOWLIST);
  const [filterTab, setFilterTab] = useState<ModelFilterTab>("all");
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [licenseModel, setLicenseModel] = useState<EdgeModelSpec | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const {
    gpuInfo,
    cachedMap,
    cpuCachedMap,
    cachedCount,
    downloadingId,
    downloadPercent,
    downloadText,
    errorMap,
    downloadModel,
    downloadCpuModel,
    cancelDownload,
    removeModel,
    removeCpuModel,
  } = useOfflineModels();

  // Real benchmark state
  const [benchModel, setBenchModel] = useState<EdgeModelSpec | null>(null);
  const [benchLoading, setBenchLoading] = useState(false);
  const [benchResult, setBenchResult] = useState<BenchmarkResult | null>(null);
  const [benchError, setBenchError] = useState<string | null>(null);

  // Add custom model modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customSize, setCustomSize] = useState("1.8 GB");
  const [customDesc, setCustomDesc] = useState("");

  const offlineCount = filterModelsByMode(models, "offline").length;
  const cloudCount = filterModelsByMode(models, "cloud").length;
  const baseModels = filterModelsByMode(models, filterTab);
  const visibleModels =
    filterTab === "offline"
      ? [...baseModels].sort((a, b) => (a.offlineVramMb ?? 99999) - (b.offlineVramMb ?? 99999))
      : baseModels;

  const runBenchmark = async (model: EdgeModelSpec) => {
    setBenchModel(model);
    setBenchLoading(true);
    setBenchResult(null);
    setBenchError(null);
    try {
      if (model.offlineWebLlmId && cachedMap[model.offlineWebLlmId]) {
        const result = await runOfflineModelBenchmark(
          model.offlineWebLlmId,
          model.offlineFallbackF32Id,
        );
        setBenchResult(result);
        return;
      }
      if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
        throw new Error(
          "Cloud benchmarking requires the online server. Download this model first to benchmark it on-device.",
        );
      }
      const res = await fetch("/api/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runtimeModelId: model.runtimeModelId }),
      });
      const data = await safeParseJsonResponse<
        Omit<BenchmarkResult, "testedAt"> & { error?: string }
      >(res, "Online benchmark server is unavailable right now.");
      if (!res.ok) throw new Error(data.error || "Benchmark request failed.");
      setBenchResult({ ...data, testedAt: Date.now() });
    } catch (err) {
      setBenchError(err instanceof Error ? err.message : "Failed to run benchmark.");
    } finally {
      setBenchLoading(false);
    }
  };

  const handleAddModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const entry: EdgeModelSpec = {
      id: `custom-${Date.now()}`,
      displayName: customName.trim(),
      family: "Community",
      runtimeModelId: "gemini-helium",
      parameterLabel: "Custom Import",
      quantization: "Local Config",
      contextLength: "32K context",
      contextTokens: 32000,
      sizeLabel: customSize.trim() || "Custom",
      minMemoryGb: 4,
      modalities: ["text", "image"],
      accelerators: ["GPU", "CPU"],
      summary:
        customDesc.trim() ||
        "Custom model entry added locally. Prompts run against the configured server runtime.",
      runtimeHighlight: "LiteRT-LM",
      bestFor: "Custom testing",
      sourceLabel: "User Import",
      licenseName: "Custom",
      licenseNote: "User-defined profile running via the server-side Gemini Helium endpoint.",
      targetTask: "ai-chat",
    };
    setModels((prev) => [entry, ...prev]);
    setCustomName("");
    setCustomDesc("");
    setShowAddModal(false);
  };

  const renderDescriptionWithHighlight = (summary: string, highlight: string) => {
    const idx = summary.indexOf(highlight);
    if (idx === -1) return summary;
    return (
      <>
        {summary.slice(0, idx)}
        <span className="font-medium text-[#1A73E8] dark:text-[#7BB4FF]">{highlight}</span>
        {summary.slice(idx + highlight.length)}
      </>
    );
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#F6F8FB] pb-24 dark:bg-[#0D1117]">
      {/* Authentic Models Header matching Screenshot 3 */}
      <div className="sticky top-0 z-20 border-b border-[#E4E7EC] bg-white px-4 py-3.5 sm:px-6 dark:border-[#242B37] dark:bg-[#141922]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#111827] dark:text-[#F8FAFC]">
            <List className="h-4.5 w-4.5 text-[#374151] dark:text-[#C9D1D9]" />
            <h1 className="font-display text-base font-semibold tabular-nums">
              Models ({models.length})
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-0.5 rounded-lg bg-[#EBEEF3] p-0.5 sm:flex dark:bg-[#1B222E]">
              {(["GPU", "NPU", "CPU"] as Accelerator[]).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => onSelectAccelerator(acc)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    accelerator === acc
                      ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                      : "text-[#4B5563] dark:text-[#9AA5B4]"
                  }`}
                >
                  {acc}
                </button>
              ))}
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close model management"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#374151] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status Header + Device Capability Line */}
      <div className="mx-auto max-w-2xl px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {cloudCount > 0 ? (
            <div
              role="tablist"
              aria-label="Filter models by runtime mode"
              className="inline-flex items-center gap-0.5 rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1B222E]"
            >
              {(
                [
                  { id: "all", label: `All (${models.length})` },
                  { id: "offline", label: `Offline (${offlineCount})` },
                  { id: "cloud", label: `Cloud (${cloudCount})` },
                ] as Array<{ id: ModelFilterTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={filterTab === tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                    filterTab === tab.id
                      ? "bg-white text-[#1A73E8] shadow-sm dark:bg-[#0D1117] dark:text-[#7BB4FF]"
                      : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#E6EDF3]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs font-medium text-[#0F9D58] dark:text-[#6DD58C]">
              Offline CPU models · Safe Mode
            </span>
          )}

          <div className="flex items-center gap-1.5 text-xs tabular-nums text-[#4B5563] dark:text-[#9AA5B4]">
            <HardDrive className="h-3.5 w-3.5 shrink-0" />
            <span>
              {cachedCount} cached on device
              {gpuInfo?.supported
                ? gpuInfo.hasShaderF16
                  ? " · WebGPU ready (fp16)"
                  : " · WebGPU ready (fp32)"
                : gpuInfo === null
                  ? ""
                  : " · CPU WASM ready"}
            </span>
          </div>
        </div>

        {gpuInfo && !gpuInfo.supported && (
          <div className="mt-3 rounded-xl border border-[#CBEAD7] bg-[#F2FBF5] px-3.5 py-2.5 text-xs leading-relaxed text-[#137333] dark:border-[#1E462C] dark:bg-[#102418] dark:text-[#81C995]">
            WebGPU isn&apos;t active in this browser, so CPU Safe Mode (llama.cpp WebAssembly) runs
            Gemma-3-1B-IT and Tamil-LM-2B-Instruct offline without GPU errors.
          </div>
        )}
      </div>

      {/* Stacked Material-3 Model Cards matching Screenshot 3 */}
      <div className="mx-auto max-w-2xl space-y-3.5 px-4 pt-3.5 sm:px-6">
        {visibleModels.map((model) => {
          const isCollapsed = Boolean(collapsedIds[model.id]);
          const isSelected = model.id === activeModelId;
          const offlineId = model.offlineWebLlmId;
          const isMlcModel = Boolean(offlineId?.endsWith("-MLC"));
          const ggufUrl = model.offlineGgufUrl;
          const isOfflineCapable = Boolean(offlineId);
          const isCached = Boolean(isMlcModel && offlineId && cachedMap[offlineId]);
          const isCpuCached = Boolean(ggufUrl && cpuCachedMap[ggufUrl]);
          const isDownloading = Boolean(offlineId && downloadingId === offlineId);
          const isCpuDownloading = Boolean(ggufUrl && downloadingId === ggufUrl);
          const isAnyDownloadingHere = isDownloading || isCpuDownloading;
          const anotherDownloading = Boolean(
            downloadingId && downloadingId !== offlineId && downloadingId !== ggufUrl,
          );
          const cardError = offlineId ? errorMap[offlineId] : undefined;

          return (
            <article
              key={model.id}
              className="rounded-2xl border border-[#E4E7EC] bg-white p-5 transition-colors dark:border-[#242B37] dark:bg-[#141922]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-[17px] font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {model.displayName}
                    </h2>
                    {(isCached || isCpuCached) && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F9D58] dark:text-[#6DD58C]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {isCpuCached && isCached
                            ? "Ready (GPU + CPU)"
                            : isCpuCached
                              ? "Ready (CPU Safe)"
                              : "Ready offline"}
                        </span>
                      </span>
                    )}
                    {!isCached && !isCpuCached && isOfflineCapable && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                        <WifiOff className="h-3 w-3" />
                        <span>{isMlcModel ? (ggufUrl ? "Offline CPU / GPU" : "Offline WebGPU") : "Offline CPU (GGUF)"}</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
                    <span className="inline-flex items-center gap-1 font-medium tabular-nums text-[#374151] dark:text-[#C9D1D9]">
                      <span
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1A73E8] text-white"
                        aria-hidden="true"
                      >
                        <Download className="h-2.5 w-2.5" />
                      </span>
                      {model.offlineSizeLabel || model.sizeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLicenseModel(model)}
                      className="inline-flex items-center gap-1 text-[#4B5563] underline decoration-[#98A2B3] underline-offset-2 hover:text-[#1A73E8] dark:text-[#9AA5B4] dark:hover:text-[#7BB4FF]"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span>Learn more and see model license</span>
                    </button>
                  </div>
                </div>

                <div className="relative flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setMenuOpenId(menuOpenId === model.id ? null : model.id)}
                    aria-label={`More options for ${model.displayName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedIds((prev) => ({ ...prev, [model.id]: !prev[model.id] }))
                    }
                    aria-label={
                      isCollapsed ? `Expand ${model.displayName}` : `Collapse ${model.displayName}`
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
                  >
                    {isCollapsed ? (
                      <ChevronsUpDown className="h-4 w-4" />
                    ) : (
                      <ChevronsDownUp className="h-4 w-4" />
                    )}
                  </button>

                  {menuOpenId === model.id && (
                    <div className="absolute top-9 right-0 z-10 w-48 rounded-xl border border-[#E4E7EC] bg-white py-1 shadow-lg dark:border-[#2C3442] dark:bg-[#1A212D]">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectModel(model.id);
                          setMenuOpenId(null);
                        }}
                        className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs text-[#111827] hover:bg-[#F3F4F6] dark:text-[#E6EDF3] dark:hover:bg-[#242D3C]"
                      >
                        <span>Set as default</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-[#1A73E8]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLicenseModel(model);
                          setMenuOpenId(null);
                        }}
                        className="block w-full px-3.5 py-2 text-left text-xs text-[#111827] hover:bg-[#F3F4F6] dark:text-[#E6EDF3] dark:hover:bg-[#242D3C]"
                      >
                        View license & specs
                      </button>
                      {isCached && offlineId && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpenId(null);
                            void removeModel(offlineId);
                          }}
                          className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs text-[#C5221F] hover:bg-[#FEF2F2] dark:text-[#F28B82] dark:hover:bg-[#2B1416]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove WebGPU weights</span>
                        </button>
                      )}
                      {isCpuCached && ggufUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpenId(null);
                            void removeCpuModel(ggufUrl);
                          }}
                          className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs text-[#C5221F] hover:bg-[#FEF2F2] dark:text-[#F28B82] dark:hover:bg-[#2B1416]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove CPU GGUF</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!isCollapsed && (
                <>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-[#374151] dark:text-[#C9D1D9]">
                    {renderDescriptionWithHighlight(model.summary, model.runtimeHighlight)}
                  </p>

                  {isAnyDownloadingHere && (
                    <div className="mt-3.5 space-y-1.5 rounded-xl bg-[#F3F7FD] p-3 dark:bg-[#162235]">
                      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="truncate font-medium text-[#0B57D0] dark:text-[#86B7FE]">
                          {downloadText || "Downloading weights from Hugging Face…"}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono font-semibold text-[#0B57D0] dark:text-[#86B7FE]">
                            {downloadPercent}%
                          </span>
                          <button
                            type="button"
                            onClick={cancelDownload}
                            aria-label="Cancel download"
                            className="rounded px-1.5 py-0.5 text-[11px] font-medium text-[#C5221F] hover:bg-[#FEE2E2] dark:text-[#F28B82] dark:hover:bg-[#3A1B1E]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#D7E7FA] dark:bg-[#22344F]">
                        <div
                          className="h-full rounded-full bg-[#1A73E8] transition-all duration-200"
                          style={{ width: `${Math.max(2, downloadPercent)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {cardError && (
                    <div className="mt-3 rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                      {cardError}
                    </div>
                  )}

                  {ggufUrl && offlineId && !isCpuCached && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBEAD7] bg-[#F2FBF5] px-3 py-2 text-xs dark:border-[#1E462C] dark:bg-[#102418]">
                      <span className="text-[#137333] dark:text-[#81C995]">
                        Crash-proof CPU mode (no WebGPU) · {model.offlineGgufSizeLabel}
                      </span>
                      <button
                        type="button"
                        disabled={isAnyDownloadingHere || anotherDownloading}
                        onClick={() => void downloadCpuModel(offlineId, ggufUrl)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0F9D58] px-3 py-1 font-medium text-white hover:bg-[#0B8043] disabled:opacity-55"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download CPU GGUF</span>
                      </button>
                    </div>
                  )}

                  <div className={`mt-4 grid gap-3 ${isMlcModel || !ggufUrl ? "grid-cols-2" : "grid-cols-1"}`}>
                    {isMlcModel && isOfflineCapable && !isCached && offlineId ? (
                      <button
                        type="button"
                        disabled={isDownloading || anotherDownloading}
                        onClick={() => void downloadModel(offlineId)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#DCE9FA] px-4 text-sm font-medium text-[#0B57D0] transition-colors hover:bg-[#C7DFFB] disabled:opacity-55 dark:bg-[#1E334D] dark:text-[#86B7FE] dark:hover:bg-[#253F5E]"
                      >
                        {isDownloading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="tabular-nums">{downloadPercent}%</span>
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4" />
                            <span>Download</span>
                          </>
                        )}
                      </button>
                    ) : isMlcModel || !ggufUrl ? (
                      <button
                        type="button"
                        onClick={() => void runBenchmark(model)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#DCE9FA] px-4 text-sm font-medium text-[#0B57D0] transition-colors hover:bg-[#C7DFFB] dark:bg-[#1E334D] dark:text-[#86B7FE] dark:hover:bg-[#253F5E]"
                      >
                        <BarChart3 className="h-4 w-4" />
                        <span>Benchmark</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => {
                        onSelectModel(model.id);
                        onTryModel?.(model.id, model.targetTask);
                      }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#2459A9] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1B478C] dark:bg-[#2B6CB0] dark:hover:bg-[#225891]"
                    >
                      <ArrowRight className="h-4 w-4" />
                      <span>Try it</span>
                    </button>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      {/* Floating bottom-right Add Model button matching Screenshot 3 */}
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        aria-label="Import custom model"
        className="fixed right-6 bottom-6 z-20 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D7E7FA] text-[#0B57D0] shadow-lg transition-transform hover:scale-[1.03] hover:bg-[#C1D8F5] dark:bg-[#1E334D] dark:text-[#86B7FE]"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Model License Modal */}
      {licenseModel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${licenseModel.displayName} license details`}
        >
          <button
            type="button"
            onClick={() => setLicenseModel(null)}
            aria-label="Close dialog"
            className="fixed inset-0 bg-black/45"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E4E7EC] bg-white p-6 shadow-2xl dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {licenseModel.displayName}
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8B949E]">
                  {licenseModel.licenseName} · {licenseModel.quantization} ·{" "}
                  {licenseModel.contextLength}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLicenseModel(null)}
                aria-label="Close"
                className="rounded-full p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#374151] dark:text-[#C9D1D9]">
              {licenseModel.licenseNote}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFC] p-3 text-xs tabular-nums dark:bg-[#0D1117]">
              <div>
                <div className="text-[#6B7280]">Size</div>
                <div className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {licenseModel.offlineSizeLabel || licenseModel.sizeLabel}
                </div>
              </div>
              <div>
                <div className="text-[#6B7280]">Min RAM</div>
                <div className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {licenseModel.minMemoryGb} GB
                </div>
              </div>
              <div>
                <div className="text-[#6B7280]">Offline Engine</div>
                <div className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {licenseModel.offlineWebLlmId?.endsWith("-MLC")
                    ? licenseModel.offlineGgufUrl
                      ? "CPU (WASM) / WebGPU"
                      : "WebGPU (MLC)"
                    : licenseModel.offlineGgufUrl
                      ? "CPU Safe (WASM)"
                      : "Cloud only"}
                </div>
              </div>
              <div>
                <div className="text-[#6B7280]">Runtime ID</div>
                <div className="truncate font-mono font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {licenseModel.offlineWebLlmId || licenseModel.runtimeModelId}
                </div>
              </div>
            </div>
            {licenseModel.huggingFaceRepo && (
              <div className="mt-3 rounded-lg bg-[#F3F7FD] px-3 py-2 text-xs dark:bg-[#162235]">
                <div className="text-[#4B5563] dark:text-[#9AA5B4]">Hugging Face source</div>
                <div className="mt-0.5 truncate font-mono font-medium text-[#1A73E8] dark:text-[#86B7FE]">
                  {licenseModel.huggingFaceRepo.replace("https://", "")}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setLicenseModel(null)}
              className="mt-5 w-full rounded-full bg-[#1A73E8] py-2.5 text-sm font-medium text-white hover:bg-[#1557B0]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Benchmark Modal */}
      {benchModel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Benchmark ${benchModel.displayName}`}
        >
          <button
            type="button"
            onClick={() => setBenchModel(null)}
            aria-label="Close benchmark modal"
            className="fixed inset-0 bg-black/45"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E4E7EC] bg-white p-6 shadow-2xl dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Benchmark
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8B949E]">
                  {benchModel.displayName} ·{" "}
                  {benchModel.offlineWebLlmId && cachedMap[benchModel.offlineWebLlmId]
                    ? "On-device WebGPU"
                    : benchModel.runtimeModelId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBenchModel(null)}
                aria-label="Close"
                className="rounded-full p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="mt-5">
              {benchLoading ? (
                <div className="flex flex-col items-center gap-2 py-8 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#1A73E8]" />
                  <span>Measuring TTFT and decode speed…</span>
                </div>
              ) : benchError ? (
                <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-sm text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                  {benchError}
                </div>
              ) : benchResult ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 tabular-nums">
                    <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0D1117]">
                      <div className="text-xs text-[#6B7280]">TTFT</div>
                      <div className="mt-0.5 font-mono text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                        {formatDurationMs(benchResult.ttftMs)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0D1117]">
                      <div className="text-xs text-[#6B7280]">Total latency</div>
                      <div className="mt-0.5 font-mono text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                        {formatDurationMs(benchResult.totalMs)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0D1117]">
                      <div className="text-xs text-[#6B7280]">Prefill speed</div>
                      <div className="mt-0.5 font-mono text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                        {benchResult.prefillTokensPerSec} tok/s
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0D1117]">
                      <div className="text-xs text-[#6B7280]">Decode speed</div>
                      <div className="mt-0.5 font-mono text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                        {benchResult.decodeTokensPerSec} tok/s
                      </div>
                    </div>
                  </div>
                  {benchResult.note && (
                    <p className="text-xs text-[#4B5563] dark:text-[#9AA5B4]">{benchResult.note}</p>
                  )}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setBenchModel(null)}
              className="mt-5 w-full rounded-full bg-[#1A73E8] py-2.5 text-sm font-medium text-white hover:bg-[#1557B0]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Import Custom Model Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Import custom model"
        >
          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            aria-label="Close modal"
            className="fixed inset-0 bg-black/45"
          />
          <form
            onSubmit={handleAddModel}
            className="relative z-10 w-full max-w-md space-y-3 rounded-2xl border border-[#E4E7EC] bg-white p-6 shadow-2xl dark:border-[#242B37] dark:bg-[#141922]"
          >
            <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Add custom model profile
            </h3>
            <input
              type="text"
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Model name (e.g. Gemma-Custom-4B)"
              className="w-full rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3 py-2 text-sm text-[#111827] dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />
            <input
              type="text"
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              placeholder="Reported size (e.g. 2.4 GB)"
              className="w-full rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3 py-2 text-sm text-[#111827] dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />
            <textarea
              rows={2}
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3 py-2 text-sm text-[#111827] dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full px-4 py-2 text-sm font-medium text-[#4B5563] hover:bg-[#F3F4F6] dark:text-[#9AA5B4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1A73E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1557B0]"
              >
                Add model
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
