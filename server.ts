import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { safeEvaluateArithmetic } from "./src/utils/apiClient.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

const VALID_MODELS = new Set(["gemini-helium", "gemini-3.5-flash-lite"]);
const VALID_THINKING_LEVELS = new Set(["minimal", "low", "medium", "high"]);

// Explicit allowlist of sample gallery assets (prevents path traversal)
const SAMPLE_IMAGE_FILES: Record<string, string> = {
  "sample-botany": "sample_botany_leaf_1798601724982.jpg",
  "sample-circuit": "sample_circuit_board_1798601724283.jpg",
  "sample-architecture": "sample_city_architecture_1798601723933.jpg",
  "sample-espresso": "sample_artisan_espresso_1798601724159.jpg",
  "sample-observatory": "sample_mountain_observatory_1798601724772.jpg",
};

const MEDIA_CORPUS = [
  {
    id: "sample-botany",
    title: "Monstera Deliciosa Leaf",
    description:
      "Close-up botanical macro photograph of an emerald green monstera leaf covered in morning water droplets against a pale neutral plaster wall.",
  },
  {
    id: "sample-circuit",
    title: "Compact Microcontroller PCB",
    description:
      "Overhead macro photograph of an embedded microcontroller development board with a USB-C port, copper toroidal inductor coil, black IC chip, solder traces, and blue LED on matte slate.",
  },
  {
    id: "sample-architecture",
    title: "Curved Museum Glass Bridge",
    description:
      "Modern white curved concrete museum courtyard with an elevated geometric glass skybridge casting sharp sunlit lattice shadows beneath a pale blue sky.",
  },
  {
    id: "sample-espresso",
    title: "Espresso & Extraction Schematic",
    description:
      "Overhead oak desk flat-lay with a ceramic espresso cup, matte black fountain pen, tortoiseshell eyeglasses, and an open dotted notebook containing a handwritten coffee extraction schematic.",
  },
  {
    id: "sample-observatory",
    title: "Alpine Ridge Observatory",
    description:
      "White domed astronomical observatory sitting atop a rocky alpine mountain ridge during clear blue hour twilight with warm glowing windows and a crescent moon.",
  },
];

// In-memory embedding cache for instant semantic search
const mediaEmbeddingCache = new Map<string, number[]>();

function resolveModel(input: unknown): string {
  return typeof input === "string" && VALID_MODELS.has(input)
    ? input
    : "gemini-helium";
}

function resolveThinkingLevel(
  input: unknown,
  model: string,
): "minimal" | "low" | "medium" | "high" | undefined {
  if (typeof input !== "string" || !VALID_THINKING_LEVELS.has(input)) {
    return undefined;
  }
  if (model === "gemini-3.5-flash-lite" && input === "high") {
    return "medium";
  }
  return input as "minimal" | "low" | "medium" | "high";
}

function extractThoughtText(steps: unknown): string {
  if (!Array.isArray(steps)) return "";
  const chunks: string[] = [];
  for (const step of steps) {
    if (
      step &&
      typeof step === "object" &&
      (step as { type?: string }).type === "thought"
    ) {
      const summary = (step as { summary?: unknown }).summary;
      if (Array.isArray(summary)) {
        const text = summary
          .filter(
            (c): c is { type: string; text: string } =>
              Boolean(c) &&
              typeof c === "object" &&
              (c as { type?: string }).type === "text" &&
              typeof (c as { text?: unknown }).text === "string",
          )
          .map((c) => c.text)
          .join("");
        if (text) chunks.push(text);
      }
    }
  }
  return chunks.join("\n").trim();
}

function extractCitations(steps: unknown): Array<{ url: string; title?: string }> {
  if (!Array.isArray(steps)) return [];
  const seen = new Set<string>();
  const citations: Array<{ url: string; title?: string }> = [];
  for (const step of steps) {
    if (
      step &&
      typeof step === "object" &&
      (step as { type?: string }).type === "model_output"
    ) {
      const content = (step as { content?: unknown }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (
          block &&
          typeof block === "object" &&
          (block as { type?: string }).type === "text"
        ) {
          const anns = (block as { annotations?: unknown }).annotations;
          if (!Array.isArray(anns)) continue;
          for (const ann of anns) {
            if (
              ann &&
              typeof ann === "object" &&
              (ann as { type?: string }).type === "url_citation" &&
              typeof (ann as { url?: unknown }).url === "string"
            ) {
              const url = (ann as { url: string }).url;
              if (!seen.has(url)) {
                seen.add(url);
                citations.push({
                  url,
                  title:
                    typeof (ann as { title?: unknown }).title === "string"
                      ? (ann as { title: string }).title
                      : undefined,
                });
              }
            }
          }
        }
      }
    }
  }
  return citations;
}

function loadSampleImageBase64(sampleId: string): {
  data: string;
  mimeType: string;
} | null {
  const filename = SAMPLE_IMAGE_FILES[sampleId];
  if (!filename) return null;
  const candidate = path.resolve(__dirname, "src", "assets", "images", filename);
  if (!fs.existsSync(candidate)) {
    const distCandidate = path.resolve(
      __dirname,
      "dist",
      "src",
      "assets",
      "images",
      filename,
    );
    if (!fs.existsSync(distCandidate)) return null;
    return {
      data: fs.readFileSync(distCandidate).toString("base64"),
      mimeType: "image/jpeg",
    };
  }
  return {
    data: fs.readFileSync(candidate).toString("base64"),
    mimeType: "image/jpeg",
  };
}

function formatApiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error) {
    const msg = err.message || "Unexpected API error";
    if (/API_KEY_INVALID|PERMISSION_DENIED|403/i.test(msg)) {
      return {
        status: 403,
        message:
          "API key permission denied or invalid. Please check GEMINI_API_KEY in Settings > Secrets.",
      };
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
      return {
        status: 429,
        message:
          "Rate limit or quota reached for this model. Try switching models or check your plan in Settings > Secrets.",
      };
    }
    return { status: 500, message: msg };
  }
  return { status: 500, message: "Unexpected server error while calling Gemini API." };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function safeEvaluateMath(expression: string): number {
  return safeEvaluateArithmetic(expression);
}

const BUILTIN_WEATHER: Record<string, { tempC: number; condition: string; humidity: number; windKph: number }> = {
  "san francisco": { tempC: 16, condition: "Coastal fog clearing to sun", humidity: 68, windKph: 19 },
  "mountain view": { tempC: 21, condition: "Clear and sunny", humidity: 44, windKph: 11 },
  "tokyo": { tempC: 14, condition: "Partly cloudy", humidity: 58, windKph: 14 },
  "london": { tempC: 11, condition: "Light overcast drizzle", humidity: 79, windKph: 22 },
  "new york": { tempC: 12, condition: "Crisp breeze", humidity: 52, windKph: 17 },
  "zurich": { tempC: 8, condition: "Cool alpine sky", humidity: 65, windKph: 9 },
  "bengaluru": { tempC: 26, condition: "Warm and partly sunny", humidity: 54, windKph: 12 },
  "singapore": { tempC: 30, condition: "Tropical warm showers", humidity: 82, windKph: 13 },
};

const UNIT_CONVERSIONS: Record<string, number> = {
  "km:mi": 0.621371,
  "mi:km": 1.60934,
  "m:ft": 3.28084,
  "ft:m": 0.3048,
  "kg:lb": 2.20462,
  "lb:kg": 0.453592,
  "l:gal": 0.264172,
  "gal:l": 3.78541,
};

function convertUnits(value: number, from: string, to: string): { result: number; unit: string } {
  const f = from.toLowerCase().trim();
  const t = to.toLowerCase().trim();
  if (f === t) return { result: value, unit: t };
  if (f === "c" && t === "f") return { result: Math.round(((value * 9) / 5 + 32) * 100) / 100, unit: "°F" };
  if (f === "f" && t === "c") return { result: Math.round((((value - 32) * 5) / 9) * 100) / 100, unit: "°C" };
  const factor = UNIT_CONVERSIONS[`${f}:${t}`];
  if (!factor) {
    throw new Error(`Unsupported unit conversion: ${from} to ${to}`);
  }
  return { result: Math.round(value * factor * 1000) / 1000, unit: t };
}

async function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  customSkills: Array<{ id: string; name: string; description: string; responseTemplate: string }>,
): Promise<Record<string, unknown>> {
  if (name === "evaluate_expression") {
    const expr = String(args.expression ?? "");
    try {
      const value = safeEvaluateMath(expr);
      return { expression: expr, value };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Invalid math expression" };
    }
  }
  if (name === "get_city_weather") {
    const city = String(args.city ?? "").trim();
    const key = city.toLowerCase();
    const entry = BUILTIN_WEATHER[key];
    if (entry) {
      return { city, ...entry, tempF: Math.round((entry.tempC * 9) / 5 + 32), source: "local_edge_cache" };
    }
    return {
      city,
      tempC: 19,
      tempF: 66,
      condition: "Mostly clear",
      humidity: 52,
      windKph: 14,
      source: "simulated_demo_cache",
      note: "Cached preview weather reading; enable Web Search skill for live forecasts.",
    };
  }
  if (name === "convert_units") {
    const value = Number(args.value);
    const fromUnit = String(args.from_unit ?? "");
    const toUnit = String(args.to_unit ?? "");
    if (!Number.isFinite(value)) return { error: "value must be a finite number" };
    try {
      const converted = convertUnits(value, fromUnit, toUnit);
      return { input: value, from: fromUnit, ...converted };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Conversion failed" };
    }
  }
  if (name === "lookup_wikipedia") {
    const topic = String(args.topic ?? "").trim();
    if (!topic) return { error: "topic is required" };
    try {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic.replace(/\s+/g, "_"))}`;
      const res = await fetch(url, {
        headers: { "User-Agent": "GoogleAIEdgeGalleryClone/1.0" },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) {
        return { error: `Wikipedia summary not found for "${topic}" (${res.status})` };
      }
      const data = (await res.json()) as {
        title?: string;
        description?: string;
        extract?: string;
        content_urls?: { desktop?: { page?: string } };
      };
      return {
        title: data.title ?? topic,
        description: data.description ?? "",
        summary: data.extract ?? "",
        url: data.content_urls?.desktop?.page ?? "",
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Wikipedia fetch failed" };
    }
  }
  const custom = customSkills.find((s) => s.name === name);
  if (custom) {
    return {
      skill: custom.name,
      executed: true,
      arguments: args,
      output: custom.responseTemplate || `Custom skill "${custom.name}" executed successfully.`,
    };
  }
  return { error: `Unhandled skill function: ${name}` };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Opt-in cross-origin isolation for standalone deployments to unlock multi-threaded WASM
  // (up to 4 CPU threads in wllama & ONNX Runtime). Keep disabled inside cross-origin iframes.
  if (process.env.ENABLE_COOP_COEP === "true") {
    app.use((_req, res, next) => {
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
      next();
    });
  }

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      service: "edge-gallery-api",
    });
  });

  // Streaming multi-turn AI Chat with Thinking Mode
  app.post("/api/chat", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const model = resolveModel(body.model);
    const thinkingLevel = resolveThinkingLevel(body.thinkingLevel, model);
    const systemInstruction =
      typeof body.systemInstruction === "string" && body.systemInstruction.trim()
        ? body.systemInstruction.trim()
        : "You are an edge AI assistant running inside Google AI Edge Gallery. Provide clear, concise, well-structured responses.";

    if (messages.length === 0) {
      res.status(400).json({ error: "At least one message is required." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const writeEvent = (event: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    const startedAt = Date.now();
    let firstTokenMs: number | null = null;
    let totalOutputChars = 0;

    try {
      const formattedInput = messages
        .filter(
          (m: unknown): m is { role: string; text: string } =>
            Boolean(m) &&
            typeof m === "object" &&
            typeof (m as { text?: unknown }).text === "string" &&
            (m as { text: string }).text.trim().length > 0,
        )
        .map((m: { role: string; text: string }) =>
          m.role === "assistant"
            ? {
                type: "model_output" as const,
                content: [{ type: "text" as const, text: m.text }],
              }
            : {
                type: "user_input" as const,
                content: [{ type: "text" as const, text: m.text }],
              },
        );

      const interactionInput =
        formattedInput.length === 1 && formattedInput[0].type === "user_input"
          ? formattedInput[0].content[0].text
          : formattedInput;

      const stream = await ai.interactions.create({
        model,
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: thinkingLevel ? { thinking_level: thinkingLevel } : undefined,
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (event.event_type === "step.delta") {
          const delta = event.delta as {
            type?: string;
            text?: string;
            summary?: Array<{ type?: string; text?: string }>;
          };
          if (delta.type === "text" && delta.text) {
            if (firstTokenMs === null) firstTokenMs = Date.now() - startedAt;
            totalOutputChars += delta.text.length;
            writeEvent({ type: "text", delta: delta.text });
          } else if (delta.type === "thought_summary") {
            const thoughtText = Array.isArray(delta.summary)
              ? delta.summary
                  .filter((c) => c?.type === "text" && typeof c.text === "string")
                  .map((c) => c.text)
                  .join("")
              : typeof delta.text === "string"
                ? delta.text
                : "";
            if (thoughtText) {
              writeEvent({ type: "thought", delta: thoughtText });
            }
          }
        }
      }

      const elapsedMs = Math.max(Date.now() - startedAt, 1);
      const approxTokens = Math.max(1, Math.round(totalOutputChars / 4));
      const decodeMs = Math.max(elapsedMs - (firstTokenMs ?? 0), 1);
      writeEvent({
        type: "done",
        metrics: {
          ttftMs: firstTokenMs ?? elapsedMs,
          totalMs: elapsedMs,
          approxTokens,
          tokensPerSec: Math.round((approxTokens / (decodeMs / 1000)) * 10) / 10,
          model,
          thinkingLevel: thinkingLevel ?? "default",
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      writeEvent({ type: "error", message: apiErr.message });
    } finally {
      res.end();
    }
  });

  // Ask Image (multimodal vision Q&A)
  app.post("/api/vision", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const model = resolveModel(body.model);
    const thinkingLevel = resolveThinkingLevel(body.thinkingLevel, model);
    const sampleId = typeof body.sampleId === "string" ? body.sampleId : "";
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
    const mimeType =
      typeof body.mimeType === "string" && /^image\/(png|jpeg|webp|gif)$/.test(body.mimeType)
        ? body.mimeType
        : "image/jpeg";

    if (!prompt) {
      res.status(400).json({ error: "Please enter a question about the image." });
      return;
    }

    let finalData = imageBase64;
    let finalMime = mimeType;

    if (!finalData && sampleId) {
      const sample = loadSampleImageBase64(sampleId);
      if (!sample) {
        res.status(404).json({ error: "Sample image not found." });
        return;
      }
      finalData = sample.data;
      finalMime = sample.mimeType;
    }

    if (!finalData) {
      res.status(400).json({ error: "Please select a sample image or upload one." });
      return;
    }

    const startedAt = Date.now();
    try {
      const interaction = await ai.interactions.create({
        model,
        input: [
          {
            type: "image",
            mime_type: finalMime,
            data: finalData,
          },
          {
            type: "text",
            text: prompt,
          },
        ],
        system_instruction:
          "You are a precise multimodal vision assistant in Google AI Edge Gallery. Inspect the image closely and answer directly, calling out visible text, objects, geometry, or diagrams when relevant.",
        generation_config: thinkingLevel ? { thinking_level: thinkingLevel } : undefined,
        store: false,
      });

      const elapsedMs = Date.now() - startedAt;
      const text = interaction.output_text ?? "";
      const thought = extractThoughtText(interaction.steps);
      const approxTokens = Math.max(1, Math.round(text.length / 4));

      res.json({
        text,
        thought,
        metrics: {
          totalMs: elapsedMs,
          approxTokens,
          tokensPerSec: Math.round((approxTokens / Math.max(elapsedMs / 1000, 0.05)) * 10) / 10,
          model,
          thinkingLevel: thinkingLevel ?? "default",
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Prompt Lab (single-turn playground + optional structured JSON)
  app.post("/api/prompt-lab", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const systemInstruction =
      typeof body.systemInstruction === "string" && body.systemInstruction.trim()
        ? body.systemInstruction.trim()
        : undefined;
    const model = resolveModel(body.model);
    const thinkingLevel = resolveThinkingLevel(body.thinkingLevel, model);
    const jsonMode = Boolean(body.jsonMode);
    const jsonSchemaRaw = typeof body.jsonSchema === "string" ? body.jsonSchema.trim() : "";

    if (!prompt) {
      res.status(400).json({ error: "Prompt text cannot be empty." });
      return;
    }

    let responseFormat:
      | { type: "text"; mime_type: "application/json"; schema?: Record<string, unknown> }
      | undefined;
    if (jsonMode) {
      if (jsonSchemaRaw) {
        try {
          const parsed = JSON.parse(jsonSchemaRaw) as Record<string, unknown>;
          responseFormat = {
            type: "text",
            mime_type: "application/json",
            schema: parsed,
          };
        } catch {
          res.status(400).json({ error: "Invalid JSON schema syntax. Please check your schema." });
          return;
        }
      } else {
        responseFormat = {
          type: "text",
          mime_type: "application/json",
        };
      }
    }

    const startedAt = Date.now();
    try {
      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: thinkingLevel ? { thinking_level: thinkingLevel } : undefined,
        response_format: responseFormat,
        store: false,
      });

      const elapsedMs = Date.now() - startedAt;
      const text = interaction.output_text ?? "";
      const thought = extractThoughtText(interaction.steps);
      const approxTokens = Math.max(1, Math.round(text.length / 4));

      res.json({
        text,
        thought,
        jsonMode,
        metrics: {
          totalMs: elapsedMs,
          approxTokens,
          tokensPerSec: Math.round((approxTokens / Math.max(elapsedMs / 1000, 0.05)) * 10) / 10,
          model,
          thinkingLevel: thinkingLevel ?? "default",
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Audio Scribe (transcription & translation via gemini-3.5-transcribe on v1beta)
  app.post("/api/audio/transcribe", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64 : "";
    const mimeType =
      typeof body.mimeType === "string" && body.mimeType.startsWith("audio/")
        ? body.mimeType.split(";")[0]
        : "audio/webm";
    const task = body.task === "translate" ? "translate" : "transcribe";
    const targetLanguage =
      typeof body.targetLanguage === "string" && body.targetLanguage.trim()
        ? body.targetLanguage.trim()
        : "English";

    if (!audioBase64) {
      res.status(400).json({ error: "Please record or upload an audio clip first." });
      return;
    }

    const instruction =
      task === "translate"
        ? `Transcribe the speech in this audio and translate it clearly into ${targetLanguage}. Include punctuation and paragraph breaks where natural.`
        : "Transcribe this audio accurately with proper punctuation and capitalization. If there are multiple speakers, label turns clearly.";

    const startedAt = Date.now();
    try {
      const interaction = await audioAi.interactions.create({
        model: "gemini-3.5-transcribe",
        input: [
          {
            type: "audio",
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: "text",
            text: instruction,
          },
        ],
        store: false,
      });

      const elapsedMs = Date.now() - startedAt;
      const text = interaction.output_text ?? "";

      res.json({
        text,
        task,
        metrics: {
          totalMs: elapsedMs,
          approxWords: text.trim() ? text.trim().split(/\s+/).length : 0,
          model: "gemini-3.5-transcribe",
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Agent Skills (modular tools + Google Search grounding)
  app.post("/api/agent", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const enabledSkills = Array.isArray(body.enabledSkills)
      ? body.enabledSkills.filter((s: unknown): s is string => typeof s === "string")
      : [];
    const customSkills = Array.isArray(body.customSkills)
      ? body.customSkills.filter(
          (
            s: unknown,
          ): s is { id: string; name: string; description: string; responseTemplate: string } =>
            Boolean(s) &&
            typeof s === "object" &&
            typeof (s as { name?: unknown }).name === "string" &&
            /^[a-zA-Z_][a-zA-Z0-9_]{0,40}$/.test((s as { name: string }).name),
        )
      : [];
    const model = resolveModel(body.model);

    if (!prompt) {
      res.status(400).json({ error: "Please enter a prompt for the agent." });
      return;
    }

    const tools: Array<Record<string, unknown>> = [];
    if (enabledSkills.includes("web_search")) {
      tools.push({ type: "google_search" });
    }
    if (enabledSkills.includes("calculator")) {
      tools.push({
        type: "function",
        name: "evaluate_expression",
        description: "Evaluate a safe arithmetic expression and return the exact numeric value.",
        parameters: {
          type: "object",
          properties: {
            expression: { type: "string", description: "Arithmetic expression such as (245 * 18) / 3" },
          },
          required: ["expression"],
        },
      });
    }
    if (enabledSkills.includes("weather")) {
      tools.push({
        type: "function",
        name: "get_city_weather",
        description: "Get weather conditions for a city from the edge cache.",
        parameters: {
          type: "object",
          properties: {
            city: { type: "string", description: "City name, e.g. San Francisco or Tokyo" },
          },
          required: ["city"],
        },
      });
    }
    if (enabledSkills.includes("unit_converter")) {
      tools.push({
        type: "function",
        name: "convert_units",
        description: "Convert a numeric measurement between common metric and imperial units (km, mi, m, ft, kg, lb, l, gal, c, f).",
        parameters: {
          type: "object",
          properties: {
            value: { type: "number", description: "Numeric value to convert" },
            from_unit: { type: "string", description: "Source unit code (e.g. km, mi, c, f, kg, lb)" },
            to_unit: { type: "string", description: "Target unit code (e.g. km, mi, c, f, kg, lb)" },
          },
          required: ["value", "from_unit", "to_unit"],
        },
      });
    }
    if (enabledSkills.includes("wikipedia")) {
      tools.push({
        type: "function",
        name: "lookup_wikipedia",
        description: "Fetch a concise factual summary from Wikipedia for a named person, place, concept, or technology.",
        parameters: {
          type: "object",
          properties: {
            topic: { type: "string", description: "Article title or subject name" },
          },
          required: ["topic"],
        },
      });
    }
    for (const cs of customSkills) {
      if (enabledSkills.includes(cs.id)) {
        tools.push({
          type: "function",
          name: cs.name,
          description: cs.description || `Custom user skill ${cs.name}`,
          parameters: {
            type: "object",
            properties: {
              query: { type: "string", description: "Input parameter or request for this skill" },
            },
            required: ["query"],
          },
        });
      }
    }

    const startedAt = Date.now();
    const toolTrace: Array<{ name: string; arguments: Record<string, unknown>; result: Record<string, unknown> }> = [];

    try {
      const turn1 = await ai.interactions.create({
        model,
        input: prompt,
        system_instruction:
          "You are an AI Edge Agent with modular skills enabled. Use the provided tools whenever they improve factual accuracy or compute exact values, then summarize your answer cleanly.",
        tools: tools.length > 0 ? (tools as never) : undefined,
        store: false,
      });

      const functionCalls = (turn1.steps ?? []).filter(
        (step): step is { type: "function_call"; id: string; name: string; arguments: Record<string, unknown> } =>
          step.type === "function_call",
      );

      let finalInteraction = turn1;

      if (functionCalls.length > 0) {
        const resultSteps = await Promise.all(
          functionCalls.map(async (call) => {
            const safeArgs =
              call.arguments && typeof call.arguments === "object" ? call.arguments : {};
            const output = await executeAgentTool(call.name, safeArgs, customSkills);
            toolTrace.push({ name: call.name, arguments: safeArgs, result: output });
            return {
              type: "function_result" as const,
              call_id: call.id,
              name: call.name,
              result: JSON.stringify(output),
            };
          }),
        );

        finalInteraction = await ai.interactions.create({
          model,
          input: [
            { type: "user_input", content: [{ type: "text", text: prompt }] },
            ...(turn1.steps ?? []),
            ...resultSteps,
          ] as never,
          system_instruction:
            "You are an AI Edge Agent with modular skills enabled. Synthesize the tool outputs clearly and cite any relevant source URLs.",
          tools: tools.length > 0 ? (tools as never) : undefined,
          store: false,
        });
      }

      const elapsedMs = Date.now() - startedAt;
      const citations = [
        ...extractCitations(turn1.steps),
        ...extractCitations(finalInteraction.steps),
      ].filter((item, idx, arr) => arr.findIndex((x) => x.url === item.url) === idx);

      res.json({
        text: finalInteraction.output_text ?? "",
        thought: extractThoughtText(finalInteraction.steps) || extractThoughtText(turn1.steps),
        toolCalls: toolTrace,
        citations,
        metrics: {
          totalMs: elapsedMs,
          toolCount: toolTrace.length,
          citationCount: citations.length,
          model,
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Mobile Actions (FunctionGemma-style device tool dispatch)
  app.post("/api/mobile-actions", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const command = typeof body.command === "string" ? body.command.trim() : "";
    const currentState = body.currentState ?? {};

    if (!command) {
      res.status(400).json({ error: "Please enter a device command." });
      return;
    }

    const deviceTools = [
      {
        type: "function" as const,
        name: "toggle_setting",
        description: "Turn a device system setting on or off (wifi, bluetooth, airplaneMode, flashlight, darkTheme, doNotDisturb).",
        parameters: {
          type: "object",
          properties: {
            setting: {
              type: "string",
              enum: ["wifi", "bluetooth", "airplaneMode", "flashlight", "darkTheme", "doNotDisturb"],
            },
            enabled: { type: "boolean" },
          },
          required: ["setting", "enabled"],
        },
      },
      {
        type: "function" as const,
        name: "set_brightness",
        description: "Set screen brightness percentage from 10 to 100.",
        parameters: {
          type: "object",
          properties: {
            level: { type: "number", description: "Brightness level 10-100" },
          },
          required: ["level"],
        },
      },
      {
        type: "function" as const,
        name: "set_alarm",
        description: "Create a new alarm clock entry.",
        parameters: {
          type: "object",
          properties: {
            time: { type: "string", description: "Time formatted like 07:30 or 18:45" },
            label: { type: "string", description: "Short alarm label" },
          },
          required: ["time", "label"],
        },
      },
      {
        type: "function" as const,
        name: "add_note",
        description: "Save a quick note to the device notes app.",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" },
            body: { type: "string" },
          },
          required: ["title", "body"],
        },
      },
      {
        type: "function" as const,
        name: "create_calendar_event",
        description: "Add an event to the device calendar.",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" },
            date: { type: "string", description: "Short date like Tomorrow or Fri Jan 3" },
            time: { type: "string", description: "Time like 14:00" },
          },
          required: ["title", "date", "time"],
        },
      },
      {
        type: "function" as const,
        name: "send_message",
        description: "Draft and send a short SMS/chat message to a contact.",
        parameters: {
          type: "object",
          properties: {
            recipient: { type: "string" },
            message: { type: "string" },
          },
          required: ["recipient", "message"],
        },
      },
    ];

    const startedAt = Date.now();
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Current device state: ${JSON.stringify(currentState)}\n\nUser command: ${command}`,
        system_instruction:
          "You are a fast on-device function-calling assistant inspired by FunctionGemma Mobile Actions. Invoke all matching device tool functions required to fulfill the user command, then provide a brief confirmation sentence.",
        tools: deviceTools,
        generation_config: { thinking_level: "minimal" },
        store: false,
      });

      const actions = (interaction.steps ?? [])
        .filter(
          (step): step is { type: "function_call"; id: string; name: string; arguments: Record<string, unknown> } =>
            step.type === "function_call",
        )
        .map((step) => ({
          id: step.id,
          name: step.name,
          arguments: step.arguments ?? {},
        }));

      res.json({
        actions,
        message:
          interaction.output_text ||
          (actions.length > 0
            ? `Executed ${actions.length} device action${actions.length === 1 ? "" : "s"}.`
            : "No matching device action found for that command."),
        metrics: {
          totalMs: Date.now() - startedAt,
          actionCount: actions.length,
          model: "gemini-helium",
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Instant Media Search via multimodal/text embeddings (gemini-embedding-2)
  app.post("/api/media-search", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const query = typeof body.query === "string" ? body.query.trim() : "";

    if (!query) {
      res.status(400).json({ error: "Enter a search query to rank media." });
      return;
    }

    const startedAt = Date.now();
    try {
      // Populate missing corpus embeddings once
      const missing = MEDIA_CORPUS.filter((item) => !mediaEmbeddingCache.has(item.id));
      if (missing.length > 0) {
        const corpusContents = missing.map((item) => `${item.title}. ${item.description}`);
        const corpusRes = await ai.models.embedContent({
          model: "gemini-embedding-2",
          contents: corpusContents,
        });
        missing.forEach((item, idx) => {
          const vals = corpusRes.embeddings?.[idx]?.values;
          if (Array.isArray(vals)) {
            mediaEmbeddingCache.set(item.id, vals);
          }
        });
      }

      const queryRes = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: [query],
      });
      const queryVec = queryRes.embeddings?.[0]?.values ?? [];

      const ranked = MEDIA_CORPUS.map((item) => {
        const vec = mediaEmbeddingCache.get(item.id) ?? [];
        const score = queryVec.length > 0 && vec.length > 0 ? cosineSimilarity(queryVec, vec) : 0;
        return {
          id: item.id,
          score: Math.round(score * 1000) / 1000,
        };
      }).sort((a, b) => b.score - a.score);

      res.json({
        results: ranked,
        metrics: {
          totalMs: Date.now() - startedAt,
          indexedCount: mediaEmbeddingCache.size,
          model: "gemini-embedding-2",
        },
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Text-to-Speech synthesis for AI Chat TTS player (gemini-3.8-flash-lite-tts on v1beta)
  app.post("/api/tts", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    const voice =
      typeof body.voice === "string" &&
      ["Kore", "Puck", "Charon", "Fenrir", "Zephyr"].includes(body.voice)
        ? body.voice
        : "Kore";

    const language =
      typeof body.language === "string" && ["ta-IN", "en-US", "en-IN"].includes(body.language)
        ? body.language
        : "en-US";

    if (!rawText) {
      res.status(400).json({ error: "Text is required for speech synthesis." });
      return;
    }

    // Keep speech synthesis brisk by stripping markdown formatting symbols
    const cleanText = rawText
      .replace(/```[\s\S]*?```/g, " Code block omitted. ")
      .replace(/[*_`#>~]+/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .slice(0, 1200)
      .trim();

    if (!cleanText) {
      res.status(400).json({ error: "No speakable text found in message." });
      return;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style:
                  language === "ta-IN"
                    ? "Clear, calm, natural Tamil assistant voice"
                    : "Clear, calm, natural assistant voice",
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [{ language, voice }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Speech model returned no audio data." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        voice,
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // Real model latency benchmark for Model Management cards
  app.post("/api/benchmark", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const runtimeModelId =
      typeof body.runtimeModelId === "string" ? body.runtimeModelId : "gemini-helium";
    const startedAt = Date.now();

    try {
      if (runtimeModelId === "gemini-embedding-2") {
        await ai.models.embedContent({
          model: "gemini-embedding-2",
          contents: ["On-device multimodal edge inference latency benchmark probe."],
        });
        const totalMs = Math.max(Date.now() - startedAt, 1);
        res.json({
          runtimeModelId,
          ttftMs: totalMs,
          totalMs,
          prefillTokensPerSec: Math.round((12 / (totalMs / 1000)) * 10) / 10,
          decodeTokensPerSec: 0,
          inputTokens: 12,
          outputTokens: 0,
        });
        return;
      }

      if (runtimeModelId === "gemini-3.5-transcribe") {
        res.json({
          runtimeModelId,
          ttftMs: 0,
          totalMs: Date.now() - startedAt,
          prefillTokensPerSec: 0,
          decodeTokensPerSec: 0,
          inputTokens: 0,
          outputTokens: 0,
          note: "Audio transcription benchmark requires uploading a sample audio clip in Audio Scribe.",
        });
        return;
      }

      const model = resolveModel(runtimeModelId);
      const probePrompt =
        "Write exactly two concise sentences explaining what LiteRT-LM does for on-device AI.";
      const stream = await ai.interactions.create({
        model,
        input: probePrompt,
        generation_config: { thinking_level: "minimal" },
        stream: true,
        store: false,
      });

      let firstTokenMs: number | null = null;
      let outputChars = 0;
      for await (const event of stream) {
        if (event.event_type === "step.delta") {
          const delta = event.delta as { type?: string; text?: string };
          if (delta.type === "text" && delta.text) {
            if (firstTokenMs === null) firstTokenMs = Date.now() - startedAt;
            outputChars += delta.text.length;
          }
        }
      }

      const totalMs = Math.max(Date.now() - startedAt, 1);
      const ttftMs = firstTokenMs ?? totalMs;
      const inputTokens = Math.max(1, Math.round(probePrompt.length / 4));
      const outputTokens = Math.max(1, Math.round(outputChars / 4));
      const decodeMs = Math.max(totalMs - ttftMs, 1);

      res.json({
        runtimeModelId: model,
        ttftMs,
        totalMs,
        prefillTokensPerSec: Math.round((inputTokens / (ttftMs / 1000)) * 10) / 10,
        decodeTokensPerSec: Math.round((outputTokens / (decodeMs / 1000)) * 10) / 10,
        inputTokens,
        outputTokens,
      });
    } catch (err) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (
      err instanceof SyntaxError &&
      typeof err === "object" &&
      err !== null &&
      "status" in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
    if (req.path.startsWith("/api/")) {
      const apiErr = formatApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
      return;
    }
    next(err);
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    // HMR is disabled behind the dev proxy; keep style injection exports from /@vite/client
    // while preventing the orphaned WebSocket client from attempting a doomed connection.
    app.get("/@vite/client", async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result) return next();
        const patched = result.code.replace(
          /transport\.connect\(createHMRHandler\(handleMessage\)\);/,
          "transport.send = async () => {}; /* HMR WebSocket disabled */",
        );
        res.type("application/javascript").send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Google AI Edge Gallery server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
