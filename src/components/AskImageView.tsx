import { Camera, Loader2, Send, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SAMPLE_MEDIA_ITEMS } from "../data/catalog";
import type { InferenceMetrics, ThinkingLevel } from "../types/gallery";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";
import { extractTextFromImage } from "../services/offlineOcr";
import { formatDurationMs } from "../utils/galleryLogic";
import { FormattedText } from "./FormattedText";

interface AskImageViewProps {
  defaultModel: "gemini-helium" | "gemini-3.5-flash-lite";
  defaultThinkingLevel: ThinkingLevel;
  showMetrics: boolean;
}

interface VisionAnswer {
  id: string;
  prompt: string;
  text: string;
  thought?: string;
  metrics?: InferenceMetrics;
  error?: string;
}

export function AskImageView({
  defaultModel,
  defaultThinkingLevel,
  showMetrics,
}: AskImageViewProps) {
  const [selectedSampleId, setSelectedSampleId] = useState<string>(SAMPLE_MEDIA_ITEMS[0].id);
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>("image/jpeg");
  const [prompt, setPrompt] = useState(SAMPLE_MEDIA_ITEMS[0].suggestedPrompts[0]);
  const [answers, setAnswers] = useState<VisionAnswer[]>([]);
  const [loading, setLoading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const selectedSample = SAMPLE_MEDIA_ITEMS.find((s) => s.id === selectedSampleId);
  const previewSrc = uploadedDataUrl || selectedSample?.src || "";

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const openCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError("Camera access is unavailable. Upload an image or pick a sample below.");
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setUploadedDataUrl(canvas.toDataURL("image/jpeg", 0.9));
    setUploadedMime("image/jpeg");
    stopCamera();
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadedDataUrl(reader.result);
        setUploadedMime(file.type || "image/jpeg");
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAsk = async (promptOverride?: string) => {
    const q = (promptOverride ?? prompt).trim();
    if (!q || loading) return;
    setLoading(true);
    const entryId = `vis-${Date.now()}`;

    try {
      if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
        const targetSrc = uploadedDataUrl || selectedSample?.src || "";
        if (!targetSrc) {
          throw new Error("Select or upload an image first.");
        }
        const ocr = await extractTextFromImage(targetSrc, "en");
        if (!ocr.isReadable) {
          throw new Error(
            "I couldn't read clear text from this image in offline mode. Offline OCR works best on clear documents, notes, and screenshots — not stylized graphics or photos. For full visual image understanding, please use the online web app.",
          );
        }
        setAnswers((prev) => [
          {
            id: entryId,
            prompt: q,
            text: `**Text extracted on-device (OCR, ${ocr.confidence}% confidence):**\n\n${ocr.text}`,
          },
          ...prev,
        ]);
        return;
      }
      const base64 = uploadedDataUrl ? uploadedDataUrl.split(",")[1] : undefined;
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q,
          sampleId: uploadedDataUrl ? undefined : selectedSampleId,
          imageBase64: base64,
          mimeType: uploadedMime,
          model: defaultModel,
          thinkingLevel: defaultThinkingLevel,
        }),
      });
      const data = await safeParseJsonResponse<{
        text?: string;
        thought?: string;
        metrics?: InferenceMetrics;
        error?: string;
      }>(res, "Image analysis requires an active internet connection and vision server.");
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setAnswers((prev) => [
        {
          id: entryId,
          prompt: q,
          text: data.text ?? "",
          thought: data.thought,
          metrics: data.metrics,
        },
        ...prev,
      ]);
    } catch (err) {
      setAnswers((prev) => [
        {
          id: entryId,
          prompt: q,
          text: "",
          error: err instanceof Error ? err.message : "Vision analysis failed.",
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1220px] space-y-6 px-5 py-7 sm:px-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          Ask Image
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
          Inspect diagrams, hardware boards, documents, or photos with multimodal visual reasoning.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Image Stage */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white dark:border-[#242B37] dark:bg-[#141922]">
            {cameraOpen ? (
              <div className="relative aspect-[4/3] bg-black">
                <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
                <div className="absolute right-4 bottom-4 left-4 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-medium text-white shadow hover:bg-[#1557B0]"
                  >
                    Capture frame
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="rounded-lg bg-white/90 px-4 py-2 text-xs font-medium text-[#111827] shadow hover:bg-white"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative aspect-[4/3] bg-[#F1F3F6] dark:bg-[#0D1117]">
                {previewSrc && (
                  <img
                    src={previewSrc}
                    alt={uploadedDataUrl ? "Uploaded preview" : selectedSample?.title ?? "Selected image"}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
                {uploadedDataUrl && (
                  <button
                    type="button"
                    onClick={() => setUploadedDataUrl(null)}
                    aria-label="Remove uploaded image"
                    className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E7EC] px-4 py-3 dark:border-[#242B37]">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                  {uploadedDataUrl ? "Custom image" : selectedSample?.title}
                </div>
                <div className="truncate text-xs text-[#6B7280] dark:text-[#8B949E]">
                  {uploadedDataUrl ? uploadedMime : selectedSample?.category}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:text-[#E6EDF3] dark:hover:bg-[#1E2530]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openCamera()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] px-3 py-1.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:text-[#E6EDF3] dark:hover:bg-[#1E2530]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Camera</span>
                </button>
              </div>
            </div>
          </div>

          {cameraError && (
            <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
              {cameraError}
            </div>
          )}

          <div>
            <div className="mb-2 text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
              Sample images
            </div>
            <div className="grid grid-cols-5 gap-2">
              {SAMPLE_MEDIA_ITEMS.map((item) => {
                const active = !uploadedDataUrl && selectedSampleId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setUploadedDataUrl(null);
                      setSelectedSampleId(item.id);
                      setPrompt(item.suggestedPrompts[0]);
                    }}
                    aria-label={`Select sample image: ${item.title}`}
                    className={`overflow-hidden rounded-lg border-2 transition-colors ${
                      active
                        ? "border-[#1A73E8]"
                        : "border-transparent hover:border-[#98A2B3]"
                    }`}
                  >
                    <img
                      src={item.src}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Question & Analysis Panel */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk();
            }}
            className="space-y-3 rounded-xl border border-[#E4E7EC] bg-white p-4 dark:border-[#242B37] dark:bg-[#141922]"
          >
            <label
              htmlFor="ask-image-prompt"
              className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]"
            >
              Ask a question about this image
            </label>
            <textarea
              id="ask-image-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="What would you like to inspect or extract?"
              className="w-full resize-none rounded-lg border border-[#D0D5DD] bg-[#FAFBFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#1A73E8] focus:bg-white focus:outline-none dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            />

            {!uploadedDataUrl && selectedSample && (
              <div className="divide-y divide-[#EEF1F5] overflow-hidden rounded-lg border border-[#E4E7EC] dark:divide-[#222936] dark:border-[#242B37]">
                {selectedSample.suggestedPrompts.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setPrompt(sp)}
                    className="block w-full px-3 py-2 text-left text-xs text-[#344054] transition-colors hover:bg-[#F5F8FC] hover:text-[#1A73E8] dark:text-[#C9D1D9] dark:hover:bg-[#192231] dark:hover:text-[#7BB4FF]"
                  >
                    {sp}
                  </button>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1557B0] disabled:opacity-45"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{loading ? "Analyzing…" : "Analyze image"}</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {answers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D0D5DD] px-5 py-10 text-center text-sm text-[#6B7280] dark:border-[#2C3442] dark:text-[#8B949E]">
                Visual answers will appear here once you ask a question.
              </div>
            ) : (
              answers.map((ans) => (
                <div
                  key={ans.id}
                  className="space-y-2.5 rounded-xl border border-[#E4E7EC] bg-white p-5 dark:border-[#242B37] dark:bg-[#141922]"
                >
                  <div className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
                    {ans.prompt}
                  </div>
                  {ans.error ? (
                    <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-sm text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
                      {ans.error}
                    </div>
                  ) : (
                    <FormattedText content={ans.text} />
                  )}
                  {showMetrics && ans.metrics && (
                    <div className="border-t border-[#F0F2F5] pt-2 text-xs text-[#6B7280] tabular-nums dark:border-[#222936] dark:text-[#8B949E]">
                      Latency {formatDurationMs(ans.metrics.totalMs)} · {ans.metrics.model} · ~
                      {ans.metrics.approxTokens} tokens
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
