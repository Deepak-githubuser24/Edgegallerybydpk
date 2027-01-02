import type { ChatLanguage } from "../types/gallery";

export interface OfflineOcrResult {
  text: string;
  confidence: number;
  durationMs: number;
  langUsed: string;
}

/**
 * Builds a clean, grounded prompt combining on-device OCR text with the user's
 * question so text-only offline models (like Gemma-3-1B-IT) can read and answer
 * screenshots, textbook pages, notes, and documents without a cloud vision API.
 */
export function buildOcrAugmentedPrompt(
  ocrText: string,
  userQuestion: string,
  language: ChatLanguage,
): string {
  const clipped = ocrText.trim().slice(0, 1400);
  const question = userQuestion.trim() || "What is this image about?";
  if (language === "ta") {
    return (
      `பயனர் ஒரு படத்தை இணைத்துள்ளார். சாதனத்திலேயே OCR மூலம் அந்தப் படத்திலிருந்து படிக்கப்பட்ட உரை:\n"""\n${clipped}\n"""\n\n` +
      `கேள்வி: ${question}\n` +
      `மேலுள்ள உரையின் அடிப்படையில் எளிய தமிழில் தெளிவாகப் பதிலளிக்கவும்.`
    );
  }
  return (
    `The user attached an image. On-device OCR extracted this text from the image:\n"""\n${clipped}\n"""\n\n` +
    `User question: ${question}\n` +
    `Answer clearly and concisely based on the text extracted from the image.`
  );
}

/**
 * Scales down oversized phone camera photos before running OCR to keep WebView
 * memory usage low and speed up recognition 3–4×.
 */
async function preprocessImageForOcr(dataUrl: string, maxDim = 1600): Promise<string> {
  if (typeof document === "undefined" || typeof Image === "undefined") return dataUrl;
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h || (w <= maxDim && h <= maxDim)) {
        resolve(dataUrl);
        return;
      }
      const scale = maxDim / Math.max(w, h);
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

let cachedWorker: {
  lang: string;
  worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;
} | null = null;

/**
 * Extracts readable text from an image directly on the device using lazily loaded
 * Tesseract.js WebAssembly OCR (caches language traineddata locally after first load).
 */
export async function extractTextFromImage(
  dataUrl: string,
  language: ChatLanguage,
  onStatus?: (status: string) => void,
): Promise<OfflineOcrResult> {
  const started = performance.now();
  const ocrLang = language === "ta" ? "tam+eng" : "eng";
  onStatus?.(
    language === "ta"
      ? "படத்தில் உள்ள எழுத்துகளைப் படிக்கிறது (OCR)…"
      : "Reading text from image (on-device OCR)…",
  );

  const preparedUrl = await preprocessImageForOcr(dataUrl, 1600);
  const { createWorker } = await import("tesseract.js");

  if (cachedWorker && cachedWorker.lang !== ocrLang) {
    try {
      await cachedWorker.worker.terminate();
    } catch {
      // ignore termination failure
    }
    cachedWorker = null;
  }

  let worker = cachedWorker?.worker;
  if (!worker) {
    worker = await createWorker(ocrLang, 1, {
      logger: (msg: { status?: string; progress?: number }) => {
        if (!onStatus || !msg.status) return;
        const pct =
          typeof msg.progress === "number" ? ` ${Math.round(msg.progress * 100)}%` : "";
        if (msg.status.includes("loading tesseract")) {
          onStatus(`Loading OCR engine${pct}…`);
        } else if (msg.status.includes("loading language")) {
          onStatus(
            language === "ta"
              ? `Downloading Tamil+English OCR pack${pct}…`
              : `Loading English OCR pack${pct}…`,
          );
        } else if (msg.status.includes("recognizing")) {
          onStatus(
            language === "ta"
              ? `எழுத்துகளைப் படிக்கிறது${pct}…`
              : `Reading image text${pct}…`,
          );
        }
      },
    });
    cachedWorker = { lang: ocrLang, worker };
  }

  try {
    const { data } = await worker.recognize(preparedUrl);
    const cleaned = (data.text ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    return {
      text: cleaned,
      confidence: typeof data.confidence === "number" ? Math.round(data.confidence) : 0,
      durationMs: Math.round(performance.now() - started),
      langUsed: ocrLang,
    };
  } catch (err) {
    try {
      await worker.terminate();
    } catch {
      // ignore
    }
    cachedWorker = null;
    throw err;
  }
}
