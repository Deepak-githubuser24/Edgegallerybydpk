import { Check, Copy, Loader2, Play, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PROMPT_LAB_PRESETS } from "../data/catalog";
import type { InferenceMetrics, PromptLabRun, ThinkingLevel } from "../types/gallery";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";
import {
  formatDurationMs,
  formatJsonPretty,
  loadStoredJson,
  saveStoredJson,
} from "../utils/galleryLogic";
import { FormattedText } from "./FormattedText";

const RUNS_KEY = "edge-gallery-prompt-lab-runs-v1";

interface PromptLabViewProps {
  defaultModel: "gemini-helium" | "gemini-3.5-flash-lite";
  defaultThinkingLevel: ThinkingLevel;
  showMetrics: boolean;
  resetToken: number;
}

export function PromptLabView({
  defaultModel,
  defaultThinkingLevel,
  showMetrics,
  resetToken,
}: PromptLabViewProps) {
  const initialPreset = PROMPT_LAB_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState(initialPreset.id);
  const [model, setModel] = useState<"gemini-helium" | "gemini-3.5-flash-lite">(defaultModel);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>(defaultThinkingLevel);
  const [systemInstruction, setSystemInstruction] = useState(initialPreset.systemInstruction);
  const [prompt, setPrompt] = useState(initialPreset.prompt);
  const [jsonMode, setJsonMode] = useState(initialPreset.jsonMode);
  const [jsonSchema, setJsonSchema] = useState(initialPreset.jsonSchema ?? "");

  const [output, setOutput] = useState("");
  const [thought, setThought] = useState("");
  const [metrics, setMetrics] = useState<InferenceMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState<PromptLabRun[]>(() =>
    loadStoredJson<PromptLabRun[]>(RUNS_KEY, []),
  );

  useEffect(() => {
    if (resetToken > 0) setHistory([]);
  }, [resetToken]);

  useEffect(() => {
    saveStoredJson(RUNS_KEY, history);
  }, [history]);

  const applyPreset = (id: string) => {
    const preset = PROMPT_LAB_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setActivePresetId(id);
    setSystemInstruction(preset.systemInstruction);
    setPrompt(preset.prompt);
    setJsonMode(preset.jsonMode);
    setJsonSchema(preset.jsonSchema ?? "");
    setError(null);
  };

  const handleRun = async () => {
    if (!prompt.trim() || loading) return;
    if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setError(
        "Prompt Lab requires the online server and isn't available offline inside the APK. Use AI Chat with your downloaded offline model instead.",
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/prompt-lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          model,
          thinkingLevel,
          jsonMode,
          jsonSchema: jsonMode ? jsonSchema : undefined,
        }),
      });
      const data = await safeParseJsonResponse<{
        text?: string;
        thought?: string;
        metrics?: InferenceMetrics;
        error?: string;
      }>(res, "Online Prompt Lab server is unavailable right now.");
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      const finalOut = jsonMode ? formatJsonPretty(data.text ?? "") : data.text ?? "";
      setOutput(finalOut);
      setThought(data.thought ?? "");
      setMetrics(data.metrics ?? null);

      const label =
        PROMPT_LAB_PRESETS.find((p) => p.id === activePresetId)?.label ?? "Custom prompt";
      setHistory((prev) =>
        [
          {
            id: `run-${Date.now()}`,
            label,
            prompt,
            output: finalOut,
            thought: data.thought,
            jsonMode,
            metrics: data.metrics,
            createdAt: Date.now(),
          },
          ...prev,
        ].slice(0, 12),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prompt execution failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1260px] space-y-6 px-5 py-7 sm:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            Prompt Lab
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
            Iterate on single-turn instructions, test structured JSON schemas, and compare run latency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBEEF3] p-1 dark:bg-[#1B222E]">
          {PROMPT_LAB_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activePresetId === preset.id
                  ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Input Config */}
        <div className="space-y-4 rounded-xl border border-[#E4E7EC] bg-white p-5 lg:col-span-6 dark:border-[#242B37] dark:bg-[#141922]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
              <span>Model</span>
              <select
                value={model}
                onChange={(e) =>
                  setModel(e.target.value as "gemini-helium" | "gemini-3.5-flash-lite")
                }
                className="rounded-md border border-[#D0D5DD] bg-white px-2 py-1 font-mono text-xs text-[#111827] dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
              >
                <option value="gemini-helium">gemini-helium</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
              <span>Thinking</span>
              <select
                value={thinkingLevel}
                onChange={(e) => setThinkingLevel(e.target.value as ThinkingLevel)}
                className="rounded-md border border-[#D0D5DD] bg-white px-2 py-1 text-xs capitalize text-[#111827] dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
              >
                <option value="minimal">minimal</option>
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </label>
          </div>

          <div>
            <label
              htmlFor="pl-system"
              className="mb-1.5 block text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]"
            >
              System instruction
            </label>
            <textarea
              id="pl-system"
              rows={2}
              value={systemInstruction}
              onChange={(e) => setSystemInstruction(e.target.value)}
              className="w-full resize-none rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3 py-2 text-sm text-[#111827] focus:border-[#1A73E8] focus:bg-white focus:outline-none dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />
          </div>

          <div>
            <label
              htmlFor="pl-prompt"
              className="mb-1.5 block text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]"
            >
              User prompt
            </label>
            <textarea
              id="pl-prompt"
              rows={6}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full resize-y rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3 py-2.5 text-sm leading-relaxed text-[#111827] focus:border-[#1A73E8] focus:bg-white focus:outline-none dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />
          </div>

          <div className="space-y-2 border-t border-[#F0F2F5] pt-3 dark:border-[#222936]">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#374151] dark:text-[#C9D1D9]">
              <input
                type="checkbox"
                checked={jsonMode}
                onChange={(e) => setJsonMode(e.target.checked)}
                className="h-4 w-4 accent-[#1A73E8]"
              />
              <span>Enforce structured JSON output</span>
            </label>

            {jsonMode && (
              <textarea
                rows={5}
                value={jsonSchema}
                onChange={(e) => setJsonSchema(e.target.value)}
                aria-label="JSON output schema"
                placeholder='{"type": "object", "properties": { ... }}'
                className="w-full rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#1A73E8] focus:outline-none dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
              />
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1A73E8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1557B0] disabled:opacity-45"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              <span>{loading ? "Running…" : "Run prompt"}</span>
            </button>
          </div>
        </div>

        {/* Right: Output */}
        <div className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 lg:col-span-6 dark:border-[#242B37] dark:bg-[#141922]">
          <div className="flex items-center justify-between gap-2 border-b border-[#F0F2F5] pb-3 dark:border-[#222936]">
            <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Response
            </h2>
            {output && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(output);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#4B5563] hover:bg-[#F3F4F6] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            )}
          </div>

          <div className="mt-4 flex-1 overflow-auto">
            {error ? (
              <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-4 py-3 text-sm text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                {error}
              </div>
            ) : output ? (
              jsonMode ? (
                <pre className="overflow-x-auto rounded-lg bg-[#F8FAFC] p-4 font-mono text-[13px] leading-relaxed text-[#1E293B] dark:bg-[#0D1117] dark:text-[#E6EDF3]">
                  {output}
                </pre>
              ) : (
                <FormattedText content={output} />
              )
            ) : (
              <div className="flex h-48 items-center justify-center text-sm text-[#6B7280] dark:text-[#8B949E]">
                Choose a preset or edit the prompt, then click Run prompt.
              </div>
            )}

            {thought && (
              <details className="mt-4 rounded-lg border border-[#E4E7EC] bg-[#FAFBFC] p-3 text-xs dark:border-[#242B37] dark:bg-[#0D1117]">
                <summary className="cursor-pointer font-medium text-[#4B5563] dark:text-[#9AA5B4]">
                  Inspect thinking summary
                </summary>
                <p className="mt-2 font-mono whitespace-pre-wrap text-[#4B5563] dark:text-[#9AA5B4]">
                  {thought}
                </p>
              </details>
            )}
          </div>

          {showMetrics && metrics && (
            <div className="mt-4 border-t border-[#F0F2F5] pt-3 text-xs text-[#6B7280] tabular-nums dark:border-[#222936] dark:text-[#8B949E]">
              Latency {formatDurationMs(metrics.totalMs)} · ~{metrics.approxTokens} tokens ·{" "}
              {metrics.tokensPerSec} tok/s · {metrics.model}
            </div>
          )}
        </div>
      </div>

      {/* Saved Runs */}
      {history.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Recent runs
            </h2>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#C5221F] dark:text-[#8B949E] dark:hover:text-[#F28B82]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
          <div className="divide-y divide-[#E4E7EC] overflow-hidden rounded-xl border border-[#E4E7EC] bg-white dark:divide-[#242B37] dark:border-[#242B37] dark:bg-[#141922]">
            {history.map((run) => (
              <button
                key={run.id}
                type="button"
                onClick={() => {
                  setPrompt(run.prompt);
                  setOutput(run.output);
                  setThought(run.thought ?? "");
                  setMetrics(run.metrics ?? null);
                  setJsonMode(run.jsonMode);
                }}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#F9FAFB] dark:hover:bg-[#1A212D]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {run.label}
                  </div>
                  <div className="truncate text-xs text-[#6B7280] dark:text-[#8B949E]">
                    {run.prompt}
                  </div>
                </div>
                <div className="shrink-0 font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#8B949E]">
                  {formatDurationMs(run.metrics?.totalMs)}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
