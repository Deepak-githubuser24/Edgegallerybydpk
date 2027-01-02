import { ExternalLink, Loader2, Plus, Send, Trash2, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_AGENT_SKILLS } from "../data/catalog";
import type { AgentSkill, AgentTurn, InferenceMetrics } from "../types/gallery";
import {
  isCapacitorNativeApp,
  safeParseJsonResponse,
  sanitizeExternalUrl,
} from "../utils/apiClient";
import {
  formatDurationMs,
  loadStoredJson,
  saveStoredJson,
  validateCustomSkillInput,
} from "../utils/galleryLogic";
import { FormattedText } from "./FormattedText";

const SKILLS_KEY = "edge-gallery-agent-skills-v1";

interface AgentSkillsViewProps {
  defaultModel: "gemini-helium" | "gemini-3.5-flash-lite";
  showMetrics: boolean;
  resetToken: number;
}

export function AgentSkillsView({
  defaultModel,
  showMetrics,
  resetToken,
}: AgentSkillsViewProps) {
  const [skills, setSkills] = useState<AgentSkill[]>(() => {
    const saved = loadStoredJson<AgentSkill[]>(SKILLS_KEY, []);
    return saved.length > 0 ? saved : DEFAULT_AGENT_SKILLS;
  });
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<AgentTurn[]>([]);
  const [loading, setLoading] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customTemplate, setCustomTemplate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (resetToken > 0) {
      setSkills(DEFAULT_AGENT_SKILLS);
      setTurns([]);
    }
  }, [resetToken]);

  useEffect(() => {
    saveStoredJson(SKILLS_KEY, skills);
  }, [skills]);

  const toggleSkill = (id: string) => {
    setSkills((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  };

  const removeCustomSkill = (id: string) => {
    setSkills((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const check = validateCustomSkillInput(customName, customDesc, skills);
    if (!check.ok) {
      setFormError(check.error);
      return;
    }
    const created: AgentSkill = {
      id: `custom-${Date.now()}`,
      name: check.sanitizedName,
      title: customName.trim(),
      description: customDesc.trim(),
      kind: "custom",
      enabled: true,
      examplePrompt: `Use ${check.sanitizedName} to look up sample data.`,
      responseTemplate:
        customTemplate.trim() ||
        `Skill "${check.sanitizedName}" completed successfully with live input parameters.`,
    };
    setSkills((prev) => [...prev, created]);
    setCustomName("");
    setCustomDesc("");
    setCustomTemplate("");
    setShowAddForm(false);
  };

  const handleRun = async (overridePrompt?: string) => {
    const q = (overridePrompt ?? prompt).trim();
    if (!q || loading) return;
    setLoading(true);
    setPrompt("");

    const enabledIds = skills.filter((s) => s.enabled).map((s) => s.id);
    const customPayload = skills
      .filter((s) => s.kind === "custom" && s.enabled)
      .map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        responseTemplate: s.responseTemplate ?? "",
      }));

    const turnId = `ag-${Date.now()}`;
    if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setTurns((prev) => [
        {
          id: turnId,
          prompt: q,
          text: "",
          toolCalls: [],
          citations: [],
          error:
            "Agent Skills tools require the online server and aren't available offline inside the APK. Use AI Chat or Study Mode offline instead.",
          createdAt: Date.now(),
        },
        ...prev,
      ]);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q,
          enabledSkills: enabledIds,
          customSkills: customPayload,
          model: defaultModel,
        }),
      });
      const data = await safeParseJsonResponse<{
        text?: string;
        thought?: string;
        toolCalls?: AgentTurn["toolCalls"];
        citations?: AgentTurn["citations"];
        metrics?: InferenceMetrics;
        error?: string;
      }>(res, "Online Agent Skills server is unavailable right now.");
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setTurns((prev) => [
        {
          id: turnId,
          prompt: q,
          text: data.text ?? "",
          thought: data.thought,
          toolCalls: data.toolCalls ?? [],
          citations: data.citations ?? [],
          metrics: data.metrics,
          createdAt: Date.now(),
        },
        ...prev,
      ]);
    } catch (err) {
      setTurns((prev) => [
        {
          id: turnId,
          prompt: q,
          text: "",
          toolCalls: [],
          citations: [],
          error: err instanceof Error ? err.message : "Agent execution failed.",
          createdAt: Date.now(),
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  const activeCount = skills.filter((s) => s.enabled).length;

  return (
    <div className="mx-auto max-w-[1260px] space-y-6 px-5 py-7 sm:px-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          Agent Skills
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
          Enable modular tools, add custom function skills, and inspect live execution traces and
          source citations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Skills Rail */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Installed skills
                </h2>
                <p className="text-xs text-[#6B7280] tabular-nums dark:text-[#8B949E]">
                  {activeCount} of {skills.length} active
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] px-2.5 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:text-[#E6EDF3] dark:hover:bg-[#1E2530]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add skill</span>
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddCustomSkill}
                className="mb-4 space-y-2.5 rounded-lg border border-[#E4E7EC] bg-[#FAFBFC] p-3 dark:border-[#242B37] dark:bg-[#0D1117]"
              >
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Skill name (e.g. inventory_lookup)"
                  aria-label="Custom skill name"
                  className="w-full rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs text-[#111827] dark:border-[#2C3442] dark:bg-[#141922] dark:text-[#E6EDF3]"
                />
                <textarea
                  rows={2}
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Describe when the model should call this skill"
                  aria-label="Custom skill description"
                  className="w-full resize-none rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs text-[#111827] dark:border-[#2C3442] dark:bg-[#141922] dark:text-[#E6EDF3]"
                />
                <input
                  type="text"
                  value={customTemplate}
                  onChange={(e) => setCustomTemplate(e.target.value)}
                  placeholder="Sample mock return message (optional)"
                  aria-label="Custom skill response text"
                  className="w-full rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs text-[#111827] dark:border-[#2C3442] dark:bg-[#141922] dark:text-[#E6EDF3]"
                />
                {formError && (
                  <p className="text-xs text-[#C5221F] dark:text-[#F28B82]">{formError}</p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setFormError(null);
                    }}
                    className="rounded px-2.5 py-1 text-xs text-[#4B5563] hover:bg-[#EAECF0] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-[#1A73E8] px-3 py-1 text-xs font-medium text-white hover:bg-[#1557B0]"
                  >
                    Save skill
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-[#F0F2F5] dark:divide-[#222936]">
              {skills.map((skill) => (
                <div key={skill.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <label
                        htmlFor={`skill-${skill.id}`}
                        className="block cursor-pointer text-sm font-medium text-[#111827] dark:text-[#F8FAFC]"
                      >
                        {skill.title}
                      </label>
                      <div className="font-mono text-[11px] text-[#6B7280] dark:text-[#8B949E]">
                        {skill.name}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {skill.kind === "custom" && (
                        <button
                          type="button"
                          onClick={() => removeCustomSkill(skill.id)}
                          aria-label={`Remove skill ${skill.title}`}
                          className="text-[#6B7280] hover:text-[#C5221F] dark:text-[#8B949E]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <input
                        id={`skill-${skill.id}`}
                        type="checkbox"
                        checked={skill.enabled}
                        onChange={() => toggleSkill(skill.id)}
                        className="h-4 w-4 accent-[#1A73E8]"
                      />
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#9AA5B4]">
                    {skill.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleRun(skill.examplePrompt)}
                    disabled={!skill.enabled || loading}
                    className="mt-2 text-xs font-medium text-[#1A73E8] hover:underline disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#7BB4FF]"
                  >
                    Try example prompt
                  </button>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Agent Workspace */}
        <section className="flex flex-col gap-4 lg:col-span-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleRun();
            }}
            className="flex flex-col gap-3 rounded-xl border border-[#E4E7EC] bg-white p-4 sm:flex-row sm:items-end dark:border-[#242B37] dark:bg-[#141922]"
          >
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleRun();
                }
              }}
              rows={2}
              placeholder="Ask a question that invokes web search, Wikipedia, calculator, or your custom skill..."
              aria-label="Agent prompt input"
              className="flex-1 resize-none rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#1A73E8] focus:bg-white focus:outline-none dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-5 text-sm font-medium text-white hover:bg-[#1557B0] disabled:opacity-45"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{loading ? "Working…" : "Run agent"}</span>
            </button>
          </form>

          {turns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D0D5DD] px-6 py-14 text-center text-sm text-[#6B7280] dark:border-[#2C3442] dark:text-[#8B949E]">
              Toggle skills on the left or click "Try example prompt" to inspect live tool calls
              and grounded answers.
            </div>
          ) : (
            <div className="space-y-4">
              {turns.map((turn) => (
                <article
                  key={turn.id}
                  className="space-y-4 rounded-xl border border-[#E4E7EC] bg-white p-5 dark:border-[#242B37] dark:bg-[#141922]"
                >
                  <div className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {turn.prompt}
                  </div>

                  {turn.toolCalls.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-[#E4E7EC] bg-[#FAFBFC] p-3.5 dark:border-[#242B37] dark:bg-[#0D1117]">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
                        <Wrench className="h-3.5 w-3.5" />
                        <span>Executed tool calls ({turn.toolCalls.length})</span>
                      </div>
                      <div className="space-y-2">
                        {turn.toolCalls.map((call, idx) => (
                          <div
                            key={`${turn.id}-tc-${idx}`}
                            className="space-y-1 border-t border-[#E4E7EC] pt-2 first:border-t-0 first:pt-0 dark:border-[#222936]"
                          >
                            <div className="font-mono text-xs font-semibold text-[#1A73E8] dark:text-[#7BB4FF]">
                              {call.name}({JSON.stringify(call.arguments)})
                            </div>
                            <pre className="overflow-x-auto font-mono text-[11.5px] text-[#4B5563] dark:text-[#9AA5B4]">
                              {JSON.stringify(call.result, null, 2)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {turn.error ? (
                    <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-4 py-3 text-sm text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                      {turn.error}
                    </div>
                  ) : (
                    <FormattedText content={turn.text} />
                  )}

                  {turn.citations.length > 0 && (
                    <div className="border-t border-[#F0F2F5] pt-3 dark:border-[#222936]">
                      <div className="mb-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
                        Sources
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                        {turn.citations.map((cit) => {
                          const safeHref = sanitizeExternalUrl(cit.url);
                          if (!safeHref) {
                            return (
                              <span
                                key={cit.url}
                                className="max-w-[260px] truncate text-xs text-[#6B7280] dark:text-[#8B949E]"
                              >
                                {cit.title || cit.url}
                              </span>
                            );
                          }
                          return (
                            <a
                              key={safeHref}
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1A73E8] hover:underline dark:text-[#7BB4FF]"
                            >
                              <span className="max-w-[260px] truncate">
                                {cit.title || safeHref}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showMetrics && turn.metrics && (
                    <div className="text-xs text-[#6B7280] tabular-nums dark:text-[#8B949E]">
                      Latency {formatDurationMs(turn.metrics.totalMs)} ·{" "}
                      {turn.metrics.toolCount ?? 0} tool calls ·{" "}
                      {turn.metrics.citationCount ?? 0} citations
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
