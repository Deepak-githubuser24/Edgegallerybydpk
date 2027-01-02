import { Check, Copy, Loader2, Mic, Square, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { InferenceMetrics } from "../types/gallery";
import { isCapacitorNativeApp, safeParseJsonResponse } from "../utils/apiClient";
import { formatDurationMs } from "../utils/galleryLogic";

interface AudioScribeViewProps {
  showMetrics: boolean;
}

const TARGET_LANGUAGES = ["English", "Spanish", "French", "German", "Japanese", "Hindi"];

export function AudioScribeView({ showMetrics }: AudioScribeViewProps) {
  const [task, setTask] = useState<"transcribe" | "translate">("transcribe");
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState("audio/webm");
  const [fileName, setFileName] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [metrics, setMetrics] = useState<InferenceMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  const replaceAudioUrl = (nextUrl: string | null) => {
    if (audioUrlRef.current && audioUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    audioUrlRef.current = nextUrl;
    setAudioUrl(nextUrl);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  const drawIdleWave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const barCount = 48;
    const gap = canvas.width / barCount;
    ctx.fillStyle = "rgba(100,116,139,0.28)";
    for (let i = 0; i < barCount; i++) {
      const h = 4 + Math.abs(Math.sin(i * 0.45)) * 10;
      ctx.fillRect(i * gap + gap * 0.25, (canvas.height - h) / 2, gap * 0.5, h);
    }
  };

  useEffect(() => {
    if (!recording) drawIdleWave();
  }, [recording]);

  const startRecording = async () => {
    setError(null);
    setTranscript("");
    setMetrics(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recordingStartedAtRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        if (audioCtxRef.current) {
          void audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }

        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordingStartedAtRef.current) / 1000),
        );
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        replaceAudioUrl(url);
        setAudioMime(blob.type || "audio/webm");
        setFileName(`Recording (${durationSec}s)`);

        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setAudioBase64(reader.result.split(",")[1] ?? null);
          }
        };
        reader.readAsDataURL(blob);
      };

      // Live waveform visualization via Web Audio API
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const renderWave = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        analyser.getByteFrequencyData(dataArray);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barCount = 48;
        const gap = canvas.width / barCount;
        ctx.fillStyle = "#1A73E8";
        for (let i = 0; i < barCount; i++) {
          const v = dataArray[i % dataArray.length] / 255;
          const h = Math.max(4, v * (canvas.height - 12));
          ctx.fillRect(i * gap + gap * 0.25, (canvas.height - h) / 2, gap * 0.5, h);
        }
        rafRef.current = requestAnimationFrame(renderWave);
      };
      renderWave();

      recorder.start();
      setRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    } catch {
      setError("Microphone access was denied or is unavailable. You can upload an audio file instead.");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setFileName(file.name);
    setAudioMime(file.type || "audio/mp3");
    replaceAudioUrl(URL.createObjectURL(file));

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAudioBase64(reader.result.split(",")[1] ?? null);
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleTranscribe = async () => {
    if (!audioBase64 || loading) return;
    if (isCapacitorNativeApp() || (typeof navigator !== "undefined" && !navigator.onLine)) {
      setError(
        "Audio Scribe transcription requires the online server and isn't available offline inside the APK. For offline voice-to-text, enable TinyASR inside AI Chat Settings.",
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/audio/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType: audioMime,
          task,
          targetLanguage,
        }),
      });
      const data = await safeParseJsonResponse<{
        text?: string;
        metrics?: InferenceMetrics;
        error?: string;
      }>(res, "Online transcription server is unavailable right now.");
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setTranscript(data.text ?? "");
      setMetrics(data.metrics ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audio transcription failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-6 px-5 py-7 sm:px-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          Audio Scribe
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA5B4]">
          Record speech or upload an audio clip to transcribe and translate using Gemini 3.5 Transcribe.
        </p>
      </div>

      <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242B37] dark:bg-[#141922]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF3] p-1 dark:bg-[#1B222E]">
            <button
              type="button"
              onClick={() => setTask("transcribe")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                task === "transcribe"
                  ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
              }`}
            >
              Transcribe
            </button>
            <button
              type="button"
              onClick={() => setTask("translate")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                task === "translate"
                  ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                  : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4]"
              }`}
            >
              Translate
            </button>
          </div>

          {task === "translate" && (
            <label className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#9AA5B4]">
              <span>Target language</span>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs text-[#111827] dark:border-[#2C3442] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="mt-5 rounded-xl border border-[#E4E7EC] bg-[#FAFBFC] p-5 dark:border-[#242B37] dark:bg-[#0D1117]">
          <canvas
            ref={canvasRef}
            width={640}
            height={72}
            data-testid="audio-waveform"
            className="h-[72px] w-full"
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {recording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D93025] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B3261E]"
              >
                <Square className="h-4 w-4 fill-current" />
                <span className="tabular-nums">Stop recording ({elapsedSec}s)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1A73E8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1557B0]"
              >
                <Mic className="h-4 w-4" />
                <span>Record audio</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-4 py-2.5 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:bg-[#222B3A]"
            >
              <Upload className="h-4 w-4" />
              <span>Upload clip</span>
            </button>
          </div>
        </div>

        {audioUrl && (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-[#E4E7EC] p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#242B37]">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="truncate text-xs font-medium text-[#374151] dark:text-[#C9D1D9]">
                {fileName || "Loaded audio"}
              </div>
              <audio controls src={audioUrl} className="h-9 w-full max-w-md" />
            </div>
            <button
              type="button"
              disabled={loading || !audioBase64}
              onClick={() => void handleTranscribe()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1557B0] disabled:opacity-45"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{task === "translate" ? "Translate audio" : "Transcribe audio"}</span>
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] px-4 py-3 text-sm text-[#C5221F] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]">
            {error}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242B37] dark:bg-[#141922]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Output Transcript
          </h2>
          {transcript && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(transcript);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D0D5DD] px-2.5 py-1 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] dark:border-[#2C3442] dark:text-[#C9D1D9] dark:hover:bg-[#1E2530]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          )}
        </div>

        <div className="mt-3 min-h-[120px] text-[14.5px] leading-relaxed whitespace-pre-wrap text-[#1F2937] dark:text-[#DDE4EE]">
          {transcript ? (
            transcript
          ) : (
            <span className="text-sm text-[#6B7280] dark:text-[#8B949E]">
              Record a voice clip or upload an MP3/WAV/WebM file, then run transcription.
            </span>
          )}
        </div>

        {showMetrics && metrics && (
          <div className="mt-4 border-t border-[#F0F2F5] pt-3 text-xs text-[#6B7280] tabular-nums dark:border-[#222936] dark:text-[#8B949E]">
            Latency {formatDurationMs(metrics.totalMs)} · {metrics.approxWords ?? 0} words ·{" "}
            {metrics.model}
          </div>
        )}
      </div>
    </div>
  );
}
