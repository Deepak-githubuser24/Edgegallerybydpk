import type { ChatLanguage } from "../types/gallery";

export interface OfflineOcrResult {
  text: string;
  rawText: string;
  confidence: number;
  durationMs: number;
  langUsed: string;
  isReadable: boolean;
  meaningfulWords: number;
  alphaRatio: number;
}

export interface OcrQualityCheck {
  cleanedText: string;
  isReadable: boolean;
  meaningfulWords: number;
  alphaRatio: number;
}

/**
 * Strips stray ASCII/punctuation noise lines commonly produced by Tesseract when
 * scanning stylized graphics, dark UI screenshots, curved logos, or photos.
 */
export function cleanOcrText(raw: string): string {
  if (!raw) return "";
  const lines = raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[^\p{L}\p{N}\s.,!?'"():;/%+\-=₹$€]/gu, " ").replace(/\s+/g, " ").trim())
    .filter((line) => {
      if (line.length < 2) return false;
      const lettersAndDigits = (line.match(/[\p{L}\p{N}]/gu) ?? []).length;
      const nonSpace = line.replace(/\s+/g, "").length;
      if (nonSpace === 0) return false;
      return lettersAndDigits / nonSpace >= 0.55;
    });
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Guards text-only local models (like Gemma-3-1B-IT) from hallucinating answers
 * out of garbled low-confidence OCR noise on photos, icons, or multi-script graphics.
 */
export function evaluateOcrQuality(rawText: string, confidence: number): OcrQualityCheck {
  const cleanedText = cleanOcrText(rawText);
  if (!cleanedText || cleanedText.length < 8) {
    return { cleanedText, isReadable: false, meaningfulWords: 0, alphaRatio: 0 };
  }
  const nonSpace = cleanedText.replace(/\s+/g, "");
  const alphaChars = (nonSpace.match(/[\p{L}\p{N}]/gu) ?? []).length;
  const alphaRatio = nonSpace.length > 0 ? alphaChars / nonSpace.length : 0;
  const words = cleanedText.match(/[\p{L}]{2,}/gu) ?? [];
  const meaningfulWords = words.length;

  // Reject low-confidence garbled output unless there is substantial clean text
  const passesConfidence = confidence >= 45 || (confidence >= 30 && meaningfulWords >= 12);
  const isReadable =
    passesConfidence &&
    meaningfulWords >= 2 &&
    alphaRatio >= 0.6 &&
    cleanedText.length >= 8;

  return {
    cleanedText,
    isReadable,
    meaningfulWords,
    alphaRatio: Number(alphaRatio.toFixed(2)),
  };
}

/**
 * Builds a clean, grounded prompt combining verified on-device OCR text with the
 * user's question so text-only offline models (like Gemma-3-1B-IT) stick strictly
 * to the extracted text instead of inventing unrelated details.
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
      `மேலுள்ள உரையில் உள்ள தகவலை மட்டுமே கொண்டு எளிய தமிழில் தெளிவாகப் பதிலளிக்கவும். இல்லாத தகவலை ஊகிக்க வேண்டாம்.`
    );
  }
  return (
    `The user attached an image. On-device OCR extracted this text from the image:\n"""\n${clipped}\n"""\n\n` +
    `User question: ${question}\n` +
    `Answer clearly using ONLY the text shown above. Do not invent visual details that are not in the extracted text.`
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
      try {
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(dataUrl);
      }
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
    const rawText = (data.text ?? "").trim();
    const confidence = typeof data.confidence === "number" ? Math.round(data.confidence) : 0;
    const quality = evaluateOcrQuality(rawText, confidence);
    return {
      text: quality.cleanedText,
      rawText,
      confidence,
      durationMs: Math.round(performance.now() - started),
      langUsed: ocrLang,
      isReadable: quality.isReadable,
      meaningfulWords: quality.meaningfulWords,
      alphaRatio: quality.alphaRatio,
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
