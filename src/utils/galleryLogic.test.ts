import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOcrAugmentedPrompt,
  cleanOcrText,
  evaluateOcrQuality,
} from "../services/offlineOcr";
import {
  __testDispatchAndroidTtsDone,
  hasAndroidNativeTts,
  stopAndroidNativeTts,
} from "./androidTts";
import {
  applyMobileActions,
  deriveThreadTitle,
  filterModels,
  filterTasks,
  formatDurationMs,
  formatJsonPretty,
  validateCustomSkillInput,
} from "./galleryLogic";
import { DEFAULT_AGENT_SKILLS, GALLERY_TASKS, INITIAL_MOBILE_STATE, MODEL_ALLOWLIST } from "../data/catalog";
import {
  approxTokenCount,
  buildContinuationPrompt,
  clampProgressPercent,
  cleanTrailingIncompleteFragment,
  computeLocalInferenceStats,
  filterModelsByMode,
  formatOfflineErrorMessage,
  getCpuChatConfig,
  getOfflineMaxTokensForDepth,
  getOfflineModelIds,
  getRecommendedChatOptions,
  getSpeechLangCode,
  hasRepetitionLoop,
  isGpuDeviceLostError,
  pickSpeechVoice,
  prepareTextForSpeech,
  sanitizeChatTurns,
  shouldDisablePromptCache,
  shouldOfferCpuFallback,
  splitTextIntoSpeechChunks,
  stripContinuationOverlap,
  stripThinkBlocks,
  trimHistoryByTokenBudget,
  trimRecentHistory,
} from "./offlineModels";
import { safeEvaluateArithmetic, safeParseJsonResponse, sanitizeExternalUrl } from "./apiClient";
import { dispatchBackNavigation, getBackHandlerCount, registerBackHandler } from "./backNavigation";
import {
  buildPiperInferenceParams,
  createBoundedAudioCache,
  encodePcmFloat32ToWav,
  getPiperCacheUrl,
  getPiperVoiceSpec,
  PIPER_TAMIL_VOICES,
  preparePiperTextChunks,
  SentenceStreamBuffer,
} from "./piperTts";
import {
  buildTinyAsrTranscript,
  formatTinyAsrWords,
  getTinyAsrPackForLanguage,
  isGzipBuffer,
  sanitizeVoiceTranscript,
} from "./tinyAsr";

test("filterTasks filters by category and search query", () => {
  const llm = filterTasks(GALLERY_TASKS, "llm", "");
  assert.ok(llm.length >= 2);
  assert.ok(llm.every((t) => t.category === "llm"));

  const mic = filterTasks(GALLERY_TASKS, "all", "microphone");
  assert.equal(mic.length, 2);
  assert.ok(mic.some((t) => t.id === "audio-scribe"));
  assert.ok(mic.some((t) => t.id === "ai-chat"));

  const scribe = filterTasks(GALLERY_TASKS, "all", "translation");
  assert.equal(scribe.length, 1);
  assert.equal(scribe[0].id, "audio-scribe");
});

test("filterModels filters by family and text query", () => {
  const tamil = filterModels(MODEL_ALLOWLIST, "Community", "Tamil-LM");
  assert.equal(tamil.length, 1);
  assert.equal(tamil[0].id, "tamil-lm-2b-it");

  const gemma = filterModels(MODEL_ALLOWLIST, "Gemma", "Gemma-3");
  assert.equal(gemma.length, 3);
  assert.equal(gemma[0].id, "gemma-3-1b-it");
  assert.equal(gemma[1].id, "gemma-3-1b-it-q4");
  assert.equal(gemma[2].id, "gemma-3-1b-it-q8");

  const none = filterModels(MODEL_ALLOWLIST, "all", "nonexistent-xyz");
  assert.equal(none.length, 0);
});

test("applyMobileActions toggles settings, clamps brightness, and adds alarm/note/event/message", () => {
  const updated = applyMobileActions(
    INITIAL_MOBILE_STATE,
    [
      { id: "1", name: "toggle_setting", arguments: { setting: "airplaneMode", enabled: true } },
      { id: "2", name: "set_brightness", arguments: { level: 5 } },
      { id: "3", name: "set_alarm", arguments: { time: "06:30", label: "Gym" } },
      { id: "4", name: "add_note", arguments: { title: "Groceries", body: "Coffee beans" } },
      { id: "5", name: "create_calendar_event", arguments: { title: "Standup", date: "Mon", time: "09:15" } },
      { id: "6", name: "send_message", arguments: { recipient: "Alex", message: "On my way" } },
    ],
    1700000000000,
  );

  assert.equal(updated.airplaneMode, true);
  assert.equal(updated.wifi, false);
  assert.equal(updated.bluetooth, false);
  assert.equal(updated.brightness, 10);
  assert.equal(updated.alarms[0].label, "Gym");
  assert.equal(updated.notes[0].title, "Groceries");
  assert.equal(updated.events[0].title, "Standup");
  assert.equal(updated.messages[0].recipient, "Alex");
  // Original state stays immutable
  assert.equal(INITIAL_MOBILE_STATE.airplaneMode, false);
  assert.equal(INITIAL_MOBILE_STATE.messages.length, 0);
});

test("validateCustomSkillInput rejects invalid and duplicate skill names", () => {
  assert.equal(validateCustomSkillInput("1bad", "Valid description", DEFAULT_AGENT_SKILLS).ok, false);
  assert.equal(validateCustomSkillInput("ok_skill", "short", DEFAULT_AGENT_SKILLS).ok, false);
  assert.equal(
    validateCustomSkillInput("lookup_wikipedia", "Duplicate skill check", DEFAULT_AGENT_SKILLS).ok,
    false,
  );
  const valid = validateCustomSkillInput("Stock Price!", "Fetch live stock quote summary", DEFAULT_AGENT_SKILLS);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.sanitizedName, "stock_price");
  }
});

test("formatDurationMs, formatJsonPretty, and deriveThreadTitle behave cleanly", () => {
  assert.equal(formatDurationMs(420), "420 ms");
  assert.equal(formatDurationMs(1450), "1.45 s");
  assert.equal(formatDurationMs(undefined), "—");
  assert.equal(formatJsonPretty('{"a":1}'), '{\n  "a": 1\n}');
  assert.equal(formatJsonPretty("not json"), "not json");
  assert.equal(deriveThreadTitle("  Hello   world  "), "Hello world");
  assert.ok(deriveThreadTitle("A".repeat(60)).endsWith("…"));
});

test("filterModelsByMode splits offline and cloud models cleanly", () => {
  const offline = filterModelsByMode(MODEL_ALLOWLIST, "offline");
  const cloud = filterModelsByMode(MODEL_ALLOWLIST, "cloud");
  assert.equal(MODEL_ALLOWLIST.length, 4);
  assert.equal(offline.length, 4);
  assert.equal(cloud.length, 0);
  assert.equal(offline[0].id, "gemma-3-1b-it");
  assert.equal(offline[1].id, "gemma-3-1b-it-q4");
  assert.equal(offline[2].id, "gemma-3-1b-it-q8");
  assert.equal(offline[3].id, "tamil-lm-2b-it");
  assert.equal(getOfflineModelIds(MODEL_ALLOWLIST).length, 4);
});

test("clampProgressPercent and computeLocalInferenceStats handle edge cases", () => {
  assert.equal(clampProgressPercent(undefined), 0);
  assert.equal(clampProgressPercent(-0.2), 0);
  assert.equal(clampProgressPercent(0.456), 46);
  assert.equal(clampProgressPercent(1.5), 100);
  assert.equal(approxTokenCount(""), 0);

  const stats = computeLocalInferenceStats(1000, 1250, 2250, "Hello world test", "A".repeat(80));
  assert.equal(stats.ttftMs, 250);
  assert.equal(stats.totalMs, 1250);
  assert.equal(stats.approxTokens, 20);
  assert.equal(stats.tokensPerSec, 20);
  assert.ok(stats.prefillTokensPerSec > 0);
});

test("isGpuDeviceLostError matches Android Chrome mapAsync crash and formats recovery advice", () => {
  const androidCrash = new Error(
    "Failed to execute 'mapAsync' on 'GPUBuffer': A valid external Instance reference no longer exists.",
  );
  assert.equal(isGpuDeviceLostError(androidCrash), true);
  assert.equal(isGpuDeviceLostError(new Error("Device is lost")), true);
  assert.equal(isGpuDeviceLostError(new Error("Network timeout")), false);

  const msg = formatOfflineErrorMessage(androidCrash, "Qwen3-0.6B-q4f16_1-MLC");
  assert.ok(msg.includes("cached offline"));
  assert.ok(msg.includes("mapAsync"));

  const cpuMsg = formatOfflineErrorMessage(androidCrash, "Qwen3-0.6B-q4f16_1-MLC", true);
  assert.ok(cpuMsg.includes("CPU Safe Mode"));
  assert.equal(shouldOfferCpuFallback(androidCrash, true), true);
  assert.equal(shouldOfferCpuFallback(androidCrash, false), false);
  assert.equal(shouldOfferCpuFallback(new Error("Network timeout"), true), false);

  assert.deepEqual(getRecommendedChatOptions(true), {
    context_window_size: 1024,
    sliding_window_size: -1,
  });
  assert.deepEqual(getRecommendedChatOptions(false), {
    context_window_size: 2048,
    sliding_window_size: -1,
  });
});

test("speech language code and voice picker prefer local Tamil and English voices", () => {
  assert.equal(getSpeechLangCode("ta"), "ta-IN");
  assert.equal(getSpeechLangCode("en"), "en-IN");

  const voices = [
    { name: "US English", lang: "en-US", localService: true },
    { name: "India English", lang: "en-IN", localService: true },
    { name: "Tamil Network", lang: "ta-IN", localService: false },
    { name: "Tamil Local", lang: "ta-IN", localService: true },
  ];

  assert.equal(pickSpeechVoice(voices, "ta")?.name, "Tamil Local");
  assert.equal(pickSpeechVoice(voices, "en")?.name, "India English");
  assert.equal(
    pickSpeechVoice([{ name: "Tamil Network", lang: "ta-IN", localService: false }], "ta", {
      requireLocal: true,
    }),
    undefined,
  );
  assert.equal(pickSpeechVoice([{ name: "French", lang: "fr-FR", localService: true }], "ta"), undefined);
});

test("TinyASR pack metadata, transcript assembly, and gzip check work cleanly", () => {
  const enPack = getTinyAsrPackForLanguage("en");
  const taPack = getTinyAsrPackForLanguage("ta");
  assert.equal(enPack.file, "en-ru-uk.tzf");
  assert.equal(enPack.langCode, "en");
  assert.equal(taPack.file, "ta-te-kn-ml.tzf");
  assert.equal(taPack.langCode, "ta");
  assert.ok(taPack.url.includes("ta-te-kn-ml.tzf.gz"));

  assert.equal(
    formatTinyAsrWords([
      { text: "Hello" },
      { text: "," , join: true },
      { text: "world" },
      { text: "!", join: true },
    ]),
    "Hello, world!",
  );

  assert.equal(
    buildTinyAsrTranscript(
      [{ text: "காலை" }, { text: "வணக்கம்" }],
      [{ text: "!", join: true }],
      [{ text: "நண்பரே" }],
    ),
    "காலை வணக்கம்! நண்பரே",
  );

  const gz = new Uint8Array([0x1f, 0x8b, 0x08, 0x00]).buffer;
  const plain = new Uint8Array([0x54, 0x5a, 0x46, 0x37]).buffer;
  assert.equal(isGzipBuffer(gz), true);
  assert.equal(isGzipBuffer(plain), false);
});

test("stripThinkBlocks and trimRecentHistory clean Qwen3 output and keep context tight", () => {
  assert.equal(stripThinkBlocks("<think>reasoning here</think>\nவணக்கம் தீபக்!"), "வணக்கம் தீபக்!");
  assert.equal(stripThinkBlocks("<think>still thinking..."), "");
  assert.equal(stripThinkBlocks("Hello!"), "Hello!");

  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(trimRecentHistory(items, 6), [3, 4, 5, 6, 7, 8]);
  assert.deepEqual(trimRecentHistory([1, 2], 6), [1, 2]);
});

test("getCpuChatConfig uses tighter sampling, real nCtx, repeat penalty, and continuation mode", () => {
  const gemmaTa = getCpuChatConfig(
    "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q5_K_M.gguf",
    "ta",
  );
  assert.equal(gemmaTa.family, "gemma3");
  assert.equal(gemmaTa.temperature, 0.6);
  assert.equal(gemmaTa.penaltyRepeat, 1.08);
  assert.equal(gemmaTa.topK, 64);
  assert.equal(gemmaTa.topP, 0.95);
  assert.equal(gemmaTa.maxTokens, 520);
  assert.equal(gemmaTa.historyTokenBudget, 640);
  assert.equal(gemmaTa.nCtx, 2048);
  assert.equal(gemmaTa.cachePrompt, true);
  assert.equal(gemmaTa.chatTemplateKwargs, undefined);
  assert.ok(gemmaTa.systemPrompt.includes("தமிழ்"));
  assert.ok(!gemmaTa.systemPrompt.includes("தெரியாது"));
  assert.ok(!gemmaTa.systemPrompt.includes("கதைகள் அல்லது கவிதைகள்"));

  const gemmaCont = getCpuChatConfig(
    "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q5_K_M.gguf",
    "ta",
    { thinkingLevel: "medium", isContinuation: true },
  );
  assert.equal(gemmaCont.penaltyRepeat, 1.16);
  assert.equal(gemmaCont.historyTokenBudget, 320);

  const gemmaVoice = getCpuChatConfig(
    "https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q5_K_M.gguf",
    "en",
    { thinkingLevel: "high", voiceMode: true },
  );
  assert.equal(gemmaVoice.maxTokens, 200);
  assert.equal(gemmaVoice.historyTokenBudget, 460);
  assert.equal(gemmaVoice.penaltyRepeat, 1.14);
  assert.ok(gemmaVoice.systemPrompt.includes("2 to 3 short sentences"));

  assert.equal(getOfflineMaxTokensForDepth("minimal"), 180);
  assert.equal(getOfflineMaxTokensForDepth("low"), 360);
  assert.equal(getOfflineMaxTokensForDepth("medium"), 520);
  assert.equal(getOfflineMaxTokensForDepth("high"), 700);
  assert.equal(getOfflineMaxTokensForDepth("high", true), 200);

  const tamilLmTa = getCpuChatConfig(
    "https://huggingface.co/mradermacher/tamil-lm-2b-instruct-GGUF/resolve/main/tamil-lm-2b-instruct.Q4_K_M.gguf",
    "ta",
  );
  assert.equal(tamilLmTa.family, "qwen35");
  assert.equal(tamilLmTa.temperature, 0.55);
  assert.equal(tamilLmTa.penaltyRepeat, 1.05);
  assert.equal(tamilLmTa.cachePrompt, false);
  assert.deepEqual(tamilLmTa.chatTemplateKwargs, { enable_thinking: false });
  assert.ok(tamilLmTa.systemPrompt.includes("தமிழ்"));
});

test("trimHistoryByTokenBudget drops oversized old stories and weights Tamil accurately", () => {
  const longStory = "A".repeat(1600); // ~400 tokens
  const msgs: Array<{ role: "user" | "assistant"; text: string }> = [
    { role: "user", text: "Tell a story" },
    { role: "assistant", text: longStory },
    { role: "user", text: "Explain quantum physics" },
  ];
  const trimmed = trimHistoryByTokenBudget(msgs, 300);
  assert.equal(trimmed.length, 1);
  assert.equal(trimmed[0].text, "Explain quantum physics");

  const withBudget = trimHistoryByTokenBudget(msgs, 425);
  assert.equal(withBudget.length, 2);
  assert.equal(withBudget[0].role, "assistant");
  assert.equal(withBudget[1].text, "Explain quantum physics");

  const allFit = trimHistoryByTokenBudget(msgs, 480);
  assert.equal(allFit.length, 3);

  // Tamil script should count significantly more tokens than same-length English
  const tamilSample = "தமிழில் ஒரு சிறிய நீதிக் கதை சொல்லு.";
  const englishSample = "A".repeat(tamilSample.length);
  assert.ok(approxTokenCount(tamilSample) > approxTokenCount(englishSample));

  // Always keeps the latest message even if it exceeds maxHistoryTokens
  const hugeLatest = [{ role: "user" as const, text: "B".repeat(2800) }];
  assert.equal(trimHistoryByTokenBudget(hugeLatest, 200).length, 1);
});

test("sanitizeVoiceTranscript cleans stray TinyASR quote artifacts", () => {
  assert.equal(
    sanitizeVoiceTranscript("எனக்கு Quantum Physics என்றால் என்ன என்ற சொல்.'."),
    "எனக்கு Quantum Physics என்றால் என்ன என்ற சொல்.",
  );
  assert.equal(sanitizeVoiceTranscript("வேற என்ன என்ன.'."), "வேற என்ன என்ன.");
  assert.equal(sanitizeVoiceTranscript("எனக்கு ஏதாவது கதை சொல்லு.'"), "எனக்கு ஏதாவது கதை சொல்லு.");
  assert.equal(sanitizeVoiceTranscript("What's quantum physics?"), "What's quantum physics?");
});

test("speech chunking and continuation anti-loop helpers prevent silent TTS and repeated stories", () => {
  assert.equal(prepareTextForSpeech("**வணக்கம்!** `test` #heading"), "வணக்கம்! test heading");

  const longText = `${"இது ஒரு சிறிய தமிழ் வாக்கியம். ".repeat(12)}`;
  const chunks = splitTextIntoSpeechChunks(longText, 120);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => c.length <= 120));

  assert.equal(
    cleanTrailingIncompleteFragment("அந்த மாற்றம், கிராமத்தை வெளிச்சத்தில் வைத்தது. அனிருத், кван"),
    "அந்த மாற்றம், கிராமத்தை வெளிச்சத்தில் வைத்தது. அனிருத்",
  );

  const existing =
    "அனிருத் அந்த மாற்றத்தை உணர்ந்தான். அது ஒரு சிறிய, ஆனால் முக்கியமான மாற்றம்.";
  const echoed =
    "அது ஒரு சிறிய, ஆனால் முக்கியமான மாற்றம். அவன் தனது கிராம மக்களுக்கு அதை விளக்கினான்.";
  assert.equal(
    stripContinuationOverlap(existing, echoed),
    "அவன் தனது கிராம மக்களுக்கு அதை விளக்கினான்.",
  );

  const loopText =
    "அனிருத் அந்த மாற்றத்தை உணர்ந்தான். அது ஒரு முக்கியமான மாற்றம். ".repeat(4);
  assert.equal(hasRepetitionLoop(loopText), true);
  assert.equal(hasRepetitionLoop("One fresh sentence. Another unique thought. A clear ending."), false);

  const prompt = buildContinuationPrompt(existing + " кван", "ta");
  assert.ok(!prompt.includes("кван"));
  assert.ok(prompt.includes("மீண்டும் எழுத வேண்டாம்"));
});

test("sanitizeChatTurns guarantees alternating user/assistant roles after aborted or sliced turns", () => {
  const broken: Array<{ role: "user" | "assistant"; text: string }> = [
    { role: "assistant", text: "Leading stale reply" },
    { role: "user", text: "விஷ்ணு." },
    { role: "assistant", text: "   " }, // Aborted empty turn
    { role: "user", text: "என் பெயர்" },
    { role: "assistant", text: "உங்கள் பெயர் விஷ்ணு." },
    { role: "assistant", text: "நான் உதவுகிறேன்." },
    { role: "user", text: "நன்றி" },
  ];
  const fixed = sanitizeChatTurns(broken);
  assert.equal(fixed.length, 3);
  assert.deepEqual(
    fixed.map((m) => m.role),
    ["user", "assistant", "user"],
  );
  assert.equal(fixed[0].text, "விஷ்ணு.\nஎன் பெயர்");
  assert.equal(fixed[1].text, "உங்கள் பெயர் விஷ்ணு.\nநான் உதவுகிறேன்.");
  assert.equal(fixed[2].text, "நன்றி");
});

test("Piper Tamil TTS voice metadata, inference params, chunking, and WAV encoding work cleanly", () => {
  const valluvar = getPiperVoiceSpec("valluvar");
  assert.equal(valluvar.modelKey, "ta_IN-ValluvarNeural-medium");
  assert.ok(valluvar.onnxUrl.includes("Jeyaram-K/piper-tamil-voices"));
  assert.equal(getPiperCacheUrl("test.onnx"), "/__piper_cache__/test.onnx");
  assert.ok(PIPER_TAMIL_VOICES.hemalatha.sizeBytes > 60 * 1024 * 1024);

  const chunks = preparePiperTextChunks("**வணக்கம்!** `ok` இது ஒரு தமிழ் வாக்கியம்.", 40);
  assert.ok(chunks.length >= 1);
  assert.ok(!chunks.join(" ").includes("**"));

  const params = buildPiperInferenceParams(
    [1, 0, 34, 0, 2],
    {
      audio: { sample_rate: 22050 },
      espeak: { voice: "ta" },
      inference: { noise_scale: 0.667, length_scale: 1.0, noise_w: 0.8 },
      num_speakers: 1,
    },
    1.25,
  );
  assert.equal(params.inputData.length, 5);
  assert.equal(params.inputLengths[0], 5n);
  assert.equal(params.sampleRate, 22050);
  assert.equal(params.hasSpeakers, false);
  // Faster playback speed (1.25x) must shorten length_scale (< 1.0)
  assert.ok(params.scales[1] < 0.85 && params.scales[1] > 0.75);
  assert.throws(() =>
    buildPiperInferenceParams([], {
      audio: { sample_rate: 22050 },
      espeak: { voice: "ta" },
      inference: { noise_scale: 0.667, length_scale: 1.0, noise_w: 0.8 },
    }),
  );

  // Validate 16-bit mono RIFF/WAVE encoding and sample clamping
  const wav = encodePcmFloat32ToWav(new Float32Array([-2.0, 0.0, 2.0]), 22050);
  assert.equal(wav.byteLength, 44 + 6);
  const view = new DataView(wav);
  const ascii = (start: number, len: number) =>
    String.fromCharCode(...new Uint8Array(wav, start, len));
  assert.equal(ascii(0, 4), "RIFF");
  assert.equal(ascii(8, 4), "WAVE");
  assert.equal(ascii(36, 4), "data");
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // mono
  assert.equal(view.getUint32(24, true), 22050);
  assert.equal(view.getInt16(44, true), -32768);
  assert.equal(view.getInt16(46, true), 0);
  assert.equal(view.getInt16(48, true), 32767);
});

test("SentenceStreamBuffer emits completed Tamil/English sentences during streaming and avoids decimal splits", () => {
  const buf = new SentenceStreamBuffer({ minChars: 12, maxChars: 120 });
  assert.deepEqual(buf.push("வணக்கம் நண்பர்களே! "), ["வணக்கம் நண்பர்களே!"]);
  // Decimals must not split mid-number
  assert.deepEqual(buf.push("π மதிப்பு 3."), []);
  assert.deepEqual(buf.push("14 ஆகும். "), ["π மதிப்பு 3.14 ஆகும்."]);
  // Trailing fragment waits for flush
  assert.deepEqual(buf.push("மீதி பகுதி"), []);
  assert.deepEqual(buf.flush(), ["மீதி பகுதி"]);
  assert.deepEqual(buf.flush(), []);
});

test("createBoundedAudioCache enforces max size with LRU promotion and eviction callback", () => {
  const evicted: string[] = [];
  const cache = createBoundedAudioCache<string>(2, (k) => evicted.push(k));
  cache.set("a", "wav-a");
  cache.set("b", "wav-b");
  // Access "a" so "b" becomes least-recently-used
  assert.equal(cache.get("a"), "wav-a");
  cache.set("c", "wav-c");
  assert.equal(cache.size(), 2);
  assert.deepEqual(evicted, ["b"]);
  assert.equal(cache.get("b"), undefined);
  assert.equal(cache.get("a"), "wav-a");
  assert.equal(cache.get("c"), "wav-c");
  cache.clear();
  assert.equal(cache.size(), 0);
});

test("shouldDisablePromptCache, backNavigation LIFO stack, and safeParseJsonResponse handle offline APK edge cases", async () => {
  assert.equal(shouldDisablePromptCache(6, 4, true), true);
  assert.equal(shouldDisablePromptCache(4, 4, true), false);
  assert.equal(shouldDisablePromptCache(2, 2, false), true);

  const order: string[] = [];
  const offRoot = registerBackHandler(() => {
    order.push("root");
    return true;
  });
  const offModal = registerBackHandler(() => {
    order.push("modal");
    return true;
  });
  assert.equal(getBackHandlerCount(), 2);
  assert.equal(dispatchBackNavigation(), true);
  assert.deepEqual(order, ["modal"]);
  offModal();
  assert.equal(dispatchBackNavigation(), true);
  assert.deepEqual(order, ["modal", "root"]);
  offRoot();
  assert.equal(dispatchBackNavigation(), false);

  const htmlRes = new Response("<!doctype html><html></html>", {
    status: 200,
    headers: { "content-type": "text/html" },
  });
  await assert.rejects(
    () => safeParseJsonResponse(htmlRes, "Offline server unavailable."),
    /Offline server unavailable\./,
  );

  const jsonRes = new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
  assert.deepEqual(await safeParseJsonResponse<{ ok: boolean }>(jsonRes, "err"), { ok: true });
});

test("buildOcrAugmentedPrompt formats English/Tamil image prompts and Android TTS guard is safe without bridge", () => {
  const enPrompt = buildOcrAugmentedPrompt(
    "Started by you. Accelerated with Google.",
    "What is the image about?",
    "en",
  );
  assert.match(enPrompt, /Accelerated with Google/);
  assert.match(enPrompt, /What is the image about\?/);

  const taPrompt = buildOcrAugmentedPrompt(
    "ஒளிச்சேர்க்கை",
    "இதை விளக்கவும்",
    "ta",
  );
  assert.match(taPrompt, /ஒளிச்சேர்க்கை/);
  assert.match(taPrompt, /தமிழில்/);

  // Long OCR text is bounded so Gemma-3-1B context never overflows
  const longText = "A".repeat(2500);
  const clipped = buildOcrAugmentedPrompt(longText, "Summarize", "en");
  assert.ok(clipped.length < 1650);

  // Without a native Android bridge attached, helpers safely return false/no-op
  assert.equal(hasAndroidNativeTts(), false);
  assert.doesNotThrow(() => stopAndroidNativeTts());
  assert.equal(__testDispatchAndroidTtsDone("nonexistent", true), false);

  // OCR quality gate rejects garbled low-confidence noise from stylized graphics/photos
  const garbled = evaluateOcrQuality("e ~ = | _ [ ] oe \n --- ~~ *", 22);
  assert.equal(garbled.isReadable, false);

  const shortNoise = evaluateOcrQuality("ab | ~ c", 70);
  assert.equal(shortNoise.isReadable, false);

  // OCR quality gate accepts clean English screenshot text and Tamil textbook text
  const cleanEn = evaluateOcrQuality(
    "Started by you.\nAccelerated with Google.\n~~~ ===",
    84,
  );
  assert.equal(cleanEn.isReadable, true);
  assert.equal(cleanOcrText("Started by you.\n--- ===\nAccelerated"), "Started by you.\nAccelerated");

  const cleanTa = evaluateOcrQuality("பொருளின் நிலைகள்\nதிடம் திரவம் வாயு", 72);
  assert.equal(cleanTa.isReadable, true);
});

test("sanitizeExternalUrl allows only http/https URLs and safeEvaluateArithmetic evaluates safely", () => {
  assert.equal(sanitizeExternalUrl("https://example.com/path?a=1"), "https://example.com/path?a=1");
  assert.equal(sanitizeExternalUrl("http://example.org"), "http://example.org/");
  assert.equal(sanitizeExternalUrl("  https://en.wikipedia.org/wiki/Tamil  "), "https://en.wikipedia.org/wiki/Tamil");
  assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeExternalUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(sanitizeExternalUrl("ftp://example.com/file"), null);
  assert.equal(sanitizeExternalUrl("not a url"), null);
  assert.equal(sanitizeExternalUrl(""), null);

  assert.equal(safeEvaluateArithmetic("2 + 3 * 4"), 14);
  assert.equal(safeEvaluateArithmetic("(2 + 3) * 4"), 20);
  assert.equal(safeEvaluateArithmetic("-5 + +2"), -3);
  assert.equal(safeEvaluateArithmetic("10 / 4"), 2.5);
  assert.equal(safeEvaluateArithmetic("10 % 3"), 1);
  assert.equal(safeEvaluateArithmetic("2 ^ 3 ^ 2"), 512);
  assert.equal(safeEvaluateArithmetic("1.5 * (4 - 2.5)"), 2.25);

  assert.throws(() => safeEvaluateArithmetic("10 / 0"));
  assert.throws(() => safeEvaluateArithmetic("10 % 0"));
  assert.throws(() => safeEvaluateArithmetic("9 ^ 9 ^ 9"));
  assert.throws(() => safeEvaluateArithmetic("2 + process.exit(1)"));
  assert.throws(() => safeEvaluateArithmetic("(2 + 3"));
  assert.throws(() => safeEvaluateArithmetic("2 + 3 trailing"));
  assert.throws(() => safeEvaluateArithmetic(""));
});
