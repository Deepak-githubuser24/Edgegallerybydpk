import type {
  AgentSkill,
  AppSettings,
  EdgeModelSpec,
  GalleryTask,
  MobileDeviceState,
  PromptLabPreset,
  SampleMediaItem,
} from "../types/gallery";

export const HERO_IMAGE_PATH = "/src/assets/images/edge_gallery_hero_1798601722835.jpg";

export const GALLERY_TASKS: GalleryTask[] = [
  {
    id: "study-tutor",
    title: "Study Tutor",
    shortDesc:
      "Offline voice-first Science & Maths tutor in Tanglish, Tamil & English with FSRS flashcards, daily goals, diagnostic checks, and misconception hints.",
    category: "llm",
    modelLabel: "Class 6–8 Science & Maths · Offline",
    runtimeLabel: "FSRS + BKT · Voice Study Mode",
    capabilities: ["Voice Study", "Tanglish / தமிழ்", "FSRS & Quizzes"],
    accentHex: "#1A73E8",
    featured: true,
  },
  {
    id: "ai-chat",
    title: "AI Chat",
    shortDesc:
      "Engage in multi-turn conversations with Thinking Mode, ASR microphone dictation, TTS playback controls, and live context stats.",
    category: "llm",
    modelLabel: "Gemma-3-1B-IT (Offline CPU)",
    runtimeLabel: "Q5_K_M 812 MB · Tamil / EN + TinyASR",
    capabilities: ["Gemma-3-1B", "TinyASR STT", "Voice Chat"],
    accentHex: "#C74E31",
    featured: true,
  },
  {
    id: "ask-image",
    title: "Ask Image",
    shortDesc:
      "Upload a photo, snap from your camera, or inspect local reference images to solve visual questions and read handwritten diagrams.",
    category: "multimodal",
    modelLabel: "Gemma-4-E4B-it Vision",
    runtimeLabel: "Image + Text Input",
    capabilities: ["Camera", "OCR", "Visual Q&A"],
    accentHex: "#0F9D58",
    featured: true,
  },
  {
    id: "audio-scribe",
    title: "Audio Scribe",
    shortDesc:
      "Record directly from your microphone or upload audio clips for accurate transcription and multilingual translation.",
    category: "multimodal",
    modelLabel: "Gemini 3.5 Transcribe",
    runtimeLabel: "Speech Recognition",
    capabilities: ["Microphone", "Transcribe", "Translate"],
    accentHex: "#9334E6",
    featured: true,
  },
  {
    id: "prompt-lab",
    title: "Prompt Lab",
    shortDesc:
      "Single-turn prompt engineering sandbox with system instruction templates, reasoning depth controls, and strict JSON Schema output.",
    category: "llm",
    modelLabel: "Gemma-4-E2B-it / Flash Lite",
    runtimeLabel: "Structured Output",
    capabilities: ["Presets", "JSON Schema", "History"],
    accentHex: "#E37400",
  },
  {
    id: "agent-skills",
    title: "Agent Skills",
    shortDesc:
      "Equip the assistant with modular skills including live web search grounding, Wikipedia lookup, unit conversion, and custom functions.",
    category: "tools",
    modelLabel: "Tool-Augmented LLM",
    runtimeLabel: "Function Calling + Search",
    capabilities: ["Web Search", "Tool Trace", "Custom Skills"],
    accentHex: "#00897B",
  },
  {
    id: "mobile-actions",
    title: "Mobile Actions",
    shortDesc:
      "Inspired by FunctionGemma: translate natural language commands into real device actions that update alarms, toggles, notes, and events.",
    category: "tools",
    modelLabel: "FunctionGemma-270M",
    runtimeLabel: "Device Action Dispatch",
    capabilities: ["Settings", "Alarms", "Notes & SMS"],
    accentHex: "#D93025",
  },
  {
    id: "media-search",
    title: "Instant Media Search",
    shortDesc:
      "Search your photos with natural language using vector embeddings and instant similarity score ranking.",
    category: "multimodal",
    modelLabel: "EmbeddingGemma-2",
    runtimeLabel: "Semantic Vector Search",
    capabilities: ["Embeddings", "0.00–1.00 Score", "Photo Grid"],
    accentHex: "#C74E31",
  },
];

export const MODEL_ALLOWLIST: EdgeModelSpec[] = [
  {
    id: "gemma-3-1b-it",
    displayName: "Gemma-3-1B-IT",
    family: "Gemma",
    runtimeModelId: "gemini-3.5-flash-lite",
    parameterLabel: "1B Multilingual",
    quantization: "Q5_K_M GGUF (CPU)",
    contextLength: "4K context",
    contextTokens: 4096,
    sizeLabel: "812 MB",
    minMemoryGb: 3,
    modalities: ["text"],
    accelerators: ["CPU"],
    summary:
      "Recommended offline model for Tamil stories, poems & Q&A. Near-lossless 5-bit Google Gemma 3 (2.46 tok/Tamil word) with 8× stronger reasoning (GSM8K 56.2% vs 6.9%), higher IndicQA & MILU Tamil accuracy, and smooth RAM usage on 6 GB phones.",
    runtimeHighlight: "Recommended · 5-bit",
    bestFor: "Best balance for Tamil stories, poems, Q&A & English (~812 MB GGUF)",
    sourceLabel: "Hugging Face / unsloth",
    licenseName: "Gemma Terms",
    licenseNote:
      "Google Gemma 3 1B Instruction-Tuned quantized to Q5_K_M (near-BF16 fidelity). Runs 100% locally via CPU WebAssembly (llama.cpp) with zero GPU crashes.",
    targetTask: "ai-chat",
    defaultSelected: true,
    offlineWebLlmId: "gemma-3-1b-it-q5km-cpu",
    offlineGgufUrl:
      "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q5_K_M.gguf",
    offlineGgufSizeLabel: "812 MB GGUF",
    huggingFaceRepo: "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF",
    offlineSizeLabel: "812 MB GGUF",
    offlineVramMb: 1020,
    offlineLowResource: true,
  },
  {
    id: "gemma-3-1b-it-q4",
    displayName: "Gemma-3-1B-IT (Q4)",
    family: "Gemma",
    runtimeModelId: "gemini-3.5-flash-lite",
    parameterLabel: "1B Fast & Lean",
    quantization: "Q4_0 GGUF (CPU)",
    contextLength: "4K context",
    contextTokens: 4096,
    sizeLabel: "688 MB",
    minMemoryGb: 3,
    modalities: ["text"],
    accelerators: ["CPU"],
    summary:
      "Fastest, leanest Gemma-3-1B build (124 MB smaller than Q5_K_M) with simple Q4_0 dequantization designed for quick CPU WebAssembly speed and low RAM usage on 3–4 GB Android phones.",
    runtimeHighlight: "Leanest · Fast CPU",
    bestFor: "Fastest responses & lowest RAM on 3–4 GB phones (~688 MB GGUF)",
    sourceLabel: "Hugging Face / unsloth",
    licenseName: "Gemma Terms",
    licenseNote:
      "Google Gemma 3 1B Instruction-Tuned quantized to Q4_0. Runs 100% locally via CPU WebAssembly (llama.cpp) with zero GPU crashes.",
    targetTask: "ai-chat",
    defaultSelected: false,
    offlineWebLlmId: "gemma-3-1b-it-q40-cpu",
    offlineGgufUrl:
      "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_0.gguf",
    offlineGgufSizeLabel: "688 MB GGUF",
    huggingFaceRepo: "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF",
    offlineSizeLabel: "688 MB GGUF",
    offlineVramMb: 880,
    offlineLowResource: true,
  },
  {
    id: "gemma-3-1b-it-q8",
    displayName: "Gemma-3-1B-IT (Q8)",
    family: "Gemma",
    runtimeModelId: "gemini-3.5-flash-lite",
    parameterLabel: "1B Peak Fidelity",
    quantization: "Q8_0 GGUF (CPU)",
    contextLength: "4K context",
    contextTokens: 4096,
    sizeLabel: "1.02 GB",
    minMemoryGb: 4,
    modalities: ["text"],
    accelerators: ["CPU"],
    summary:
      "Highest-precision 8-bit build of Gemma-3-1B-IT (virtually zero quantization loss vs Google's original weights). Slightly larger than Q5_K_M for maximum Tamil phrasing accuracy.",
    runtimeHighlight: "Peak 8-bit · Zero Loss",
    bestFor: "Highest Tamil & English fidelity in 1B size (~1.02 GB GGUF)",
    sourceLabel: "Hugging Face / unsloth",
    licenseName: "Gemma Terms",
    licenseNote:
      "Google Gemma 3 1B Instruction-Tuned in 8-bit Q8_0 format. Runs 100% locally via CPU WebAssembly (llama.cpp) after one-time download.",
    targetTask: "ai-chat",
    defaultSelected: false,
    offlineWebLlmId: "gemma-3-1b-it-q8-cpu",
    offlineGgufUrl:
      "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q8_0.gguf",
    offlineGgufSizeLabel: "1.02 GB GGUF",
    huggingFaceRepo: "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF",
    offlineSizeLabel: "1.02 GB GGUF",
    offlineVramMb: 1280,
    offlineLowResource: false,
  },
  {
    id: "tamil-lm-2b-it",
    displayName: "Tamil-LM-2B-Instruct",
    family: "Community",
    runtimeModelId: "gemini-3.5-flash-lite",
    parameterLabel: "2B Translation Spec",
    quantization: "Q4_K_M GGUF (CPU)",
    contextLength: "4K context",
    contextTokens: 4096,
    sizeLabel: "1.26 GB",
    minMemoryGb: 4,
    modalities: ["text"],
    accelerators: ["CPU"],
    summary:
      "Upgraded to recommended Q4_K_M quant. Excels at Tamil↔English translation and Tanglish (1.81 tok/Tamil word), but weaker at stories & reasoning (GSM8K 6.9%–16.3%). Prefer Gemma-3-1B-IT for everyday chat & stories.",
    runtimeHighlight: "Translation · Tanglish",
    bestFor: "Tamil↔English translation & Tanglish (use Gemma-3 for stories/reasoning)",
    sourceLabel: "Hugging Face / Timegravity",
    licenseName: "Apache 2.0",
    licenseNote:
      "Adapted for Tamil & Tanglish by Timegravity Labs (Coimbatore, India) using Qwen3.5-2B-Base. Recommended Q4_K_M quantization replaces the older lossy Q3_K_M build.",
    targetTask: "ai-chat",
    defaultSelected: false,
    offlineWebLlmId: "tamil-lm-2b-q4km-cpu",
    offlineGgufUrl:
      "https://huggingface.co/mradermacher/tamil-lm-2b-instruct-GGUF/resolve/main/tamil-lm-2b-instruct.Q4_K_M.gguf",
    offlineGgufSizeLabel: "1.26 GB GGUF",
    huggingFaceRepo: "https://huggingface.co/Timegravity/tamil-lm-2b-instruct",
    offlineSizeLabel: "1.26 GB GGUF",
    offlineVramMb: 1580,
    offlineLowResource: false,
  },
];

export const SAMPLE_MEDIA_ITEMS: SampleMediaItem[] = [
  {
    id: "sample-espresso",
    title: "Espresso & Extraction Schematic",
    caption: "Handwritten coffee extraction diagram beside ceramic espresso cup and fountain pen",
    src: "/src/assets/images/sample_artisan_espresso_1798601724159.jpg",
    category: "Documents & Notes",
    suggestedPrompts: [
      "Transcribe the handwritten schematic notes and list the key parameters.",
      "What brewing steps are shown in this notebook?",
      "Describe the lighting and objects on the oak desk.",
    ],
  },
  {
    id: "sample-circuit",
    title: "Compact Microcontroller PCB",
    caption: "Overhead macro of an embedded dev board with copper inductor coil and USB-C connector",
    src: "/src/assets/images/sample_circuit_board_1798601724283.jpg",
    category: "Hardware",
    suggestedPrompts: [
      "Identify the main hardware components visible on this PCB.",
      "What chip marking is printed on the central processor?",
      "How is power routed from the USB-C port?",
    ],
  },
  {
    id: "sample-architecture",
    title: "Curved Museum Glass Bridge",
    caption: "Sunlit concrete courtyard with an elevated steel-and-glass pedestrian skybridge",
    src: "/src/assets/images/sample_city_architecture_1798601723933.jpg",
    category: "Architecture",
    suggestedPrompts: [
      "Analyze the structural design and geometry of the glass bridge.",
      "Estimate roughly how many people are walking across the courtyard and bridge.",
      "Suggest a concise architectural caption for this photograph.",
    ],
  },
  {
    id: "sample-botany",
    title: "Monstera Deliciosa Leaf",
    caption: "Emerald tropical leaf macro with fresh morning condensation droplets",
    src: "/src/assets/images/sample_botany_leaf_1798601724982.jpg",
    category: "Nature",
    suggestedPrompts: [
      "Identify this plant species and explain what causes fenestration.",
      "Note any visible signs of leaf damage or hydration stress.",
      "Describe the venation pattern in botanical terms.",
    ],
  },
  {
    id: "sample-observatory",
    title: "Alpine Ridge Observatory",
    caption: "Twin-domed white astronomical observatory perched above snowy peaks at twilight",
    src: "/src/assets/images/sample_mountain_observatory_1798601724772.jpg",
    category: "Landscapes",
    suggestedPrompts: [
      "Why are observatories built at high alpine ridges like this?",
      "Describe the color contrast between the sky and the observatory windows.",
      "Write a short travel journal entry inspired by this twilight scene.",
    ],
  },
];

export const PROMPT_LAB_PRESETS: PromptLabPreset[] = [
  {
    id: "summarize",
    label: "Summarize",
    systemInstruction:
      "Summarize the input text into exactly 3 concise bullet points followed by a single-sentence takeaway.",
    prompt:
      "Running generative AI models directly on mobile devices unlocks offline availability, stronger privacy guarantees, and predictable latency without per-token cloud bills. Developers balance quantization level, context window size, and hardware delegate choice (CPU, GPU, or NPU) to keep memory footprint within smartphone RAM limits.",
    jsonMode: false,
  },
  {
    id: "json-extract",
    label: "Extract JSON",
    systemInstruction:
      "Extract structured device hardware specifications and runtime flags from the text. Return strict JSON matching the provided schema.",
    prompt:
      "Field test log: Gemma edge runtime initialized on Pixel 9 Pro with 16 GB RAM. Selected backend: NPU delegate. Quantization: INT4 weight-only. Measured TTFT 420 ms, sustained decode speed 28.4 tokens/s across a 4096-token context window.",
    jsonMode: true,
    jsonSchema: JSON.stringify(
      {
        type: "object",
        properties: {
          device: { type: "string" },
          ramGb: { type: "number" },
          backend: { type: "string" },
          quantization: { type: "string" },
          ttftMs: { type: "number" },
          decodeTokensPerSec: { type: "number" },
        },
        required: ["device", "backend", "quantization", "ttftMs", "decodeTokensPerSec"],
      },
      null,
      2,
    ),
  },
  {
    id: "rewrite-tone",
    label: "Rewrite Tone",
    systemInstruction:
      "Rewrite the message so it sounds warm, concise, and clear for a product release announcement.",
    prompt:
      "we pushed a new build of the app today. basically it fixes some crashes when loading large weights on older phones and now thinking mode actually shows the reasoning accordion collapsed by default so chat stays readable.",
    jsonMode: false,
  },
  {
    id: "code-gen",
    label: "Code Helper",
    systemInstruction:
      "Write clean, well-typed TypeScript code with minimal comments and a concise usage example.",
    prompt:
      "Write a pure TypeScript function called computeCosineSimilarity(a: number[], b: number[]): number that safely handles empty or mismatched-length arrays.",
    jsonMode: false,
  },
];

export const DEFAULT_AGENT_SKILLS: AgentSkill[] = [
  {
    id: "web_search",
    name: "google_search",
    title: "Web Search Grounding",
    description: "Ground answers in live web search results with clickable source citations.",
    kind: "builtin",
    enabled: true,
    examplePrompt: "What are the latest advances in on-device quantized language models?",
  },
  {
    id: "wikipedia",
    name: "lookup_wikipedia",
    title: "Wikipedia Fact Check",
    description: "Fetch concise encyclopedic summaries directly from Wikipedia REST API.",
    kind: "builtin",
    enabled: true,
    examplePrompt: "Look up LiteRT on Wikipedia or summarize quantization in neural networks.",
  },
  {
    id: "calculator",
    name: "evaluate_expression",
    title: "Exact Calculator",
    description: "Evaluate arithmetic expressions accurately without mental math drift.",
    kind: "builtin",
    enabled: true,
    examplePrompt:
      "If a 4B model uses 0.52 bytes per param in INT4 plus 380 MB KV cache, how many MB total is (4000 * 0.52) + 380?",
  },
  {
    id: "unit_converter",
    name: "convert_units",
    title: "Unit Converter",
    description: "Convert between km/mi, m/ft, kg/lb, l/gal, and Celsius/Fahrenheit.",
    kind: "builtin",
    enabled: false,
    examplePrompt: "Convert 21.5 kilometers to miles and 22 degrees Celsius to Fahrenheit.",
  },
  {
    id: "weather",
    name: "get_city_weather",
    title: "Edge Weather Cache",
    description: "Query sample city forecasts stored in the local server cache.",
    kind: "builtin",
    enabled: false,
    examplePrompt: "Check the weather in San Francisco and Tokyo.",
  },
];

export const INITIAL_MOBILE_STATE: MobileDeviceState = {
  wifi: true,
  bluetooth: true,
  airplaneMode: false,
  flashlight: false,
  darkTheme: false,
  doNotDisturb: false,
  brightness: 72,
  alarms: [{ id: "al-1", time: "07:00", label: "Morning run", enabled: true }],
  notes: [
    {
      id: "nt-1",
      title: "Edge benchmark checklist",
      body: "Compare TTFT across GPU and CPU delegates on a 512-token prompt.",
      createdAt: 1798580000000,
    },
  ],
  events: [{ id: "ev-1", title: "Design sync", date: "Tomorrow", time: "10:30" }],
  messages: [],
};

export const MOBILE_QUICK_COMMANDS = [
  "Turn on do not disturb and dim brightness to 30%",
  "Set an alarm for 06:45 labeled Flight check-in",
  "Save a note titled Packing list with passport, charger, and notebook",
  "Schedule a calendar event called Demo review tomorrow at 14:00",
  "Send a message to Maya saying Running 5 minutes late",
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  activeModelId: "gemma-3-1b-it",
  accelerator: "CPU",
  defaultThinkingLevel: "low",
  showMetrics: true,
};
