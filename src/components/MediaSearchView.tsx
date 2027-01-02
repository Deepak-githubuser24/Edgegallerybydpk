import { ArrowLeft, Image as ImageIcon, Loader2, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { SAMPLE_MEDIA_ITEMS } from "../data/catalog";
import type { SampleMediaItem } from "../types/gallery";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";

interface MediaSearchViewProps {
  showMetrics: boolean;
  onBack?: () => void;
}

export function MediaSearchView({ onBack }: MediaSearchViewProps) {
  const [sourceMode, setSourceMode] = useState<"sample" | "all">("sample");
  const [customPhotos, setCustomPhotos] = useState<SampleMediaItem[]>([]);
  const [query, setQuery] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [orderedIds, setOrderedIds] = useState<string[]>(
    SAMPLE_MEDIA_ITEMS.map((item) => item.id),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SampleMediaItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allPhotos = [...customPhotos, ...SAMPLE_MEDIA_ITEMS];
  const visiblePool = sourceMode === "sample" ? SAMPLE_MEDIA_ITEMS : allPhotos;

  const runSearch = async (override?: string) => {
    const q = (override ?? query).trim();
    if (!q || loading) return;
    if (override !== undefined) setQuery(override);
    if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setError(
        "Semantic Media Search requires the online embedding server and isn't available offline inside the APK.",
      );
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/media-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await safeParseJsonResponse<{
        results?: Array<{ id: string; score: number }>;
        error?: string;
      }>(res, "Online media search server is unavailable right now.");
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      const nextScores: Record<string, number> = {};
      const nextOrder: string[] = [];
      for (const r of data.results ?? []) {
        nextScores[r.id] = r.score;
        nextOrder.push(r.id);
      }
      setScores(nextScores);
      if (nextOrder.length > 0) setOrderedIds(nextOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Semantic search failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const added: SampleMediaItem = {
          id: `user-photo-${Date.now()}`,
          title: file.name.replace(/\.[^.]+$/, ""),
          caption: "Uploaded local photo",
          src: reader.result,
          category: "Uploaded",
          suggestedPrompts: [],
        };
        setCustomPhotos((prev) => [added, ...prev]);
        setSourceMode("all");
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const orderedItems = [
    ...customPhotos.filter(() => sourceMode === "all"),
    ...orderedIds
      .map((id) => visiblePool.find((m) => m.id === id))
      .filter((m): m is SampleMediaItem => Boolean(m)),
  ];

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white dark:bg-[#0D1117]">
      {/* Authentic coral header matching Screenshot 2 */}
      <div className="shrink-0 border-b border-[#ECEEF2] px-3 py-3 sm:px-6 dark:border-[#222834] dark:bg-[#141922]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Gallery"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1F2937] hover:bg-[#F3F4F6] dark:text-[#E6EDF3] dark:hover:bg-[#1E2530]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-1.5 text-[15.5px] font-semibold text-[#C74E31] dark:text-[#F29979]">
            <ImageIcon className="h-4.5 w-4.5" />
            <span className="font-display whitespace-nowrap">Instant Media Search</span>
          </div>

          <div className="w-9 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Results count & source dropdown */}
      <div className="mx-auto flex w-full max-w-4xl shrink-0 items-center justify-between px-4 py-3 sm:px-6">
        <span className="text-sm font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
          {orderedItems.length} results
        </span>

        <select
          value={sourceMode}
          onChange={(e) => setSourceMode(e.target.value as "sample" | "all")}
          aria-label="Photo source filter"
          className="rounded-lg border border-[#D0D5DD] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#374151] focus:outline-none dark:border-[#2C3442] dark:bg-[#141922] dark:text-[#E6EDF3]"
        >
          <option value="sample">Sample photos</option>
          <option value="all">All photos ({allPhotos.length})</option>
        </select>
      </div>

      {error && (
        <div className="mx-auto mb-2 w-full max-w-4xl px-4 sm:px-6">
          <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
            {error}
          </div>
        </div>
      )}

      {/* Tight 3-column square photo grid with bottom-right similarity score overlay */}
      <div className="flex-1 overflow-y-auto px-3 pb-28 sm:px-6">
        <div className="mx-auto mb-3 flex max-w-4xl flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">Try:</span>
          {[
            "coffee & handwritten diagram",
            "circuit board copper coil",
            "snowy mountain observatory",
            "green monstera leaf",
            "white glass bridge",
          ].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => void runSearch(ex)}
              className="rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-xs text-[#344054] transition-colors hover:bg-[#E4E7EC] dark:bg-[#1B222E] dark:text-[#C9D1D9] dark:hover:bg-[#252E3F]"
            >
              {ex}
            </button>
          ))}
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-3 gap-1.5 sm:gap-2">
          {orderedItems.map((item) => {
            const score = scores[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                aria-label={`${item.title}${score !== undefined ? `, score ${score.toFixed(2)}` : ""}`}
                className="group relative aspect-square overflow-hidden rounded-lg bg-[#F1F3F6] focus-visible:outline-2 focus-visible:outline-[#1A73E8] dark:bg-[#1B222E]"
              >
                <img
                  src={item.src}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
                {score !== undefined && (
                  <span className="absolute right-1.5 bottom-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white backdrop-blur-[2px]">
                    {score.toFixed(2)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating bottom pill search bar matching Screenshot 2 */}
      <div className="pointer-events-none absolute right-0 bottom-5 left-0 flex justify-center px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
          className="pointer-events-auto flex w-full max-w-lg items-center gap-2 rounded-full border border-[#DCE1E8] bg-white px-2.5 py-2 shadow-lg dark:border-[#2C3442] dark:bg-[#181F2A]"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleUploadPhoto(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Add photo to library"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6] dark:text-[#C9D1D9] dark:hover:bg-[#242D3C]"
          >
            <Plus className="h-4.5 w-4.5" />
          </button>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search photos with natural language..."
            aria-label="Semantic media search query"
            className="min-w-0 flex-1 bg-transparent text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none dark:text-[#E6EDF3]"
          />

          {loading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1A73E8] mr-1.5" />
          ) : query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setScores({});
                setOrderedIds(SAMPLE_MEDIA_ITEMS.map((m) => m.id));
              }}
              aria-label="Clear search"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6] dark:text-[#C9D1D9]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </form>
      </div>

      {/* Preview Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            aria-label="Close image preview"
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#141922]">
            <div className="relative aspect-[4/3] bg-black">
              <img
                src={selected.src}
                alt={selected.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {selected.title}
                </h3>
                {scores[selected.id] !== undefined && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1A73E8] dark:text-[#7BB4FF]">
                    {scores[selected.id].toFixed(2)} similarity
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
                {selected.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
