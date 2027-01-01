import type { ChatLanguage } from "../types/gallery";

export type SttEngine = "browser" | "tinyasr";

export interface TinyAsrWord {
  text: string;
  start?: number;
  end?: number;
  join?: boolean;
}

export interface TinyAsrEvent {
  type: "commit" | "replace" | "partial";
  words?: TinyAsrWord[];
  open?: TinyAsrWord[];
  tail?: TinyAsrWord[];
}

export interface TinyAsrPackSpec {
  id: ChatLanguage;
  file: string;
  langCode: "en" | "ta";
  label: string;
  languagesLabel: string;
  sizeBytes: number;
  sizeLabel: string;
  url: string;
}

export const TINYASR_CACHE_NAME = "tinyasr-models-v1";

export const TINYASR_PACKS: Record<ChatLanguage, TinyAsrPackSpec> = {
  en: {
    id: "en",
    file: "en-ru-uk.tzf",
    langCode: "en",
    label: "English pack",
    languagesLabel: "English, Russian, Ukrainian",
    sizeBytes: 33400935,
    sizeLabel: "33 MB",
    url: "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/en-ru-uk.tzf.gz",
  },
  ta: {
    id: "ta",
    file: "ta-te-kn-ml.tzf",
    langCode: "ta",
    label: "Tamil pack",
    languagesLabel: "Tamil, Telugu, Kannada, Malayalam",
    sizeBytes: 38749394,
    sizeLabel: "39 MB",
    url: "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/ta-te-kn-ml.tzf.gz",
  },
};

export function getTinyAsrPackForLanguage(language: ChatLanguage): TinyAsrPackSpec {
  return TINYASR_PACKS[language] ?? TINYASR_PACKS.en;
}

export function formatTinyAsrWords(words: TinyAsrWord[] | undefined): string {
  if (!words || words.length === 0) return "";
  let out = "";
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!w || typeof w.text !== "string") continue;
    if (w.text === "\n" || w.text === "\n\n") {
      out += w.text;
      continue;
    }
    const needsSpace =
      out.length > 0 && !out.endsWith("\n") && !out.endsWith(" ") && !w.join;
    out += (needsSpace ? " " : "") + w.text;
  }
  return out.trim();
}

export function buildTinyAsrTranscript(
  committed: TinyAsrWord[],
  openWords: TinyAsrWord[],
  tailWords: TinyAsrWord[],
): string {
  const parts: string[] = [];
  const committedText = formatTinyAsrWords(committed);
  if (committedText) parts.push(committedText);

  const openText = formatTinyAsrWords(openWords);
  if (openText) {
    if (parts.length > 0 && openWords[0]?.join) {
      parts[parts.length - 1] += openText;
    } else {
      parts.push(openText);
    }
  }

  const tailText = formatTinyAsrWords(tailWords);
  if (tailText) {
    if (parts.length > 0 && tailWords[0]?.join) {
      parts[parts.length - 1] += tailText;
    } else {
      parts.push(tailText);
    }
  }

  return sanitizeVoiceTranscript(parts.join(" "));
}

/**
 * Removes stray trailing punctuation artifacts emitted by TinyASR on Tamil
 * utterances (e.g. `.'`, `'.`, `."`) while keeping normal `.`, `?`, `!`.
 */
export function sanitizeVoiceTranscript(text: string): string {
  if (!text) return "";
  return text
    .replace(/[\u2018\u2019'`"\u201C\u201D]+/g, (match, offset, str) => {
      // Keep apostrophe inside English contractions like don't / it's
      const prev = offset > 0 ? str[offset - 1] : "";
      const next = offset + match.length < str.length ? str[offset + match.length] : "";
      if (match === "'" && /[A-Za-z]/.test(prev) && /[A-Za-z]/.test(next)) {
        return "'";
      }
      return "";
    })
    .replace(/\s+([.,?!])/g, "$1")
    .replace(/([.?!])\s*\.(?=\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function isGzipBuffer(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 2) return false;
  const view = new Uint8Array(buf, 0, 2);
  return view[0] === 0x1f && view[1] === 0x8b;
}
