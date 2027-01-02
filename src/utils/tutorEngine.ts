import type {
  BilingualText,
  ConceptMasteryState,
  ConceptPerformanceSummary,
  CurriculumPack,
  FsrsCardProgress,
  FsrsRating,
  MasteryTier,
  QuizAttemptResult,
  ReviewLogEntry,
  ScienceConcept,
  TutorChapter,
  TutorDisplayLanguage,
  TutorFlashcard,
  TutorProgressStore,
  TutorQuizQuestion,
  VoiceLessonCommand,
} from "../types/tutor";

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;

/** Mastery threshold above which a concept is considered reliably learned. */
export const MASTERY_THRESHOLD = 0.85;
export const WEAK_THRESHOLD = 0.45;

/** Default Bayesian Knowledge Tracing parameters tuned for 4-option MCQs. */
const BKT_DEFAULT = {
  pInit: 0.22,
  pTransit: 0.14,
  pSlip: 0.1,
  pGuess: 0.25,
};

/** Returns localized text for en, ta, or tanglish (code-mixed Tamil + English). */
export function getLocalizedText(text: BilingualText, language: TutorDisplayLanguage): string {
  if (language === "en") return text.en;
  if (language === "ta") return text.ta;
  if (text.tanglish) return text.tanglish;
  return text.ta;
}

/** Returns the secondary helper line shown in Tanglish mode so students connect regional ideas with English exam terms. */
export function getSecondaryExamText(
  text: BilingualText,
  language: TutorDisplayLanguage,
): string | null {
  if (language !== "tanglish") return null;
  if (text.en.trim().toLowerCase() === text.ta.trim().toLowerCase()) return null;
  return text.en;
}

export function getSpeechLanguageForTutor(language: TutorDisplayLanguage): "en" | "ta" {
  return language === "en" ? "en" : "ta";
}

export function createInitialProgressStore(
  language: TutorDisplayLanguage = "tanglish",
): TutorProgressStore {
  return {
    version: 1,
    language,
    cards: {},
    mastery: {},
    reviewLog: [],
    customPacks: [],
  };
}

export function createInitialFsrsCard(cardId: string, now = Date.now()): FsrsCardProgress {
  return {
    cardId,
    due: now,
    stability: 0,
    difficulty: 5.0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    state: "new",
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function initialStabilityForRating(rating: FsrsRating): number {
  switch (rating) {
    case 1:
      return 0.4; // ~10 hours in stability scale, due in 10 min for relearning
    case 2:
      return 1.2;
    case 3:
      return 3.0;
    case 4:
      return 6.5;
  }
}

function initialDifficultyForRating(rating: FsrsRating): number {
  // Rating 1 (Again) starts harder (~7.2); Rating 4 (Easy) starts lighter (~3.2)
  return clamp(7.2 - (rating - 1) * 1.33, 1.0, 10.0);
}

/**
 * Deterministic, pure TypeScript FSRS-inspired scheduler.
 * Models difficulty (1..10), stability (days until 90% retrievability), and lapses
 * with zero runtime dependencies and instant execution on budget phones.
 */
export function scheduleFsrsCard(
  existing: FsrsCardProgress | undefined,
  rating: FsrsRating,
  now = Date.now(),
  cardId = existing?.cardId ?? "",
): FsrsCardProgress {
  const prev = existing ?? createInitialFsrsCard(cardId, now);
  const elapsedDays =
    prev.lastReview && now > prev.lastReview ? (now - prev.lastReview) / MS_PER_DAY : 0;

  if (prev.state === "new" || prev.reps === 0) {
    const stability = initialStabilityForRating(rating);
    const difficulty = initialDifficultyForRating(rating);

    if (rating === 1) {
      return {
        ...prev,
        cardId: prev.cardId || cardId,
        due: now + 10 * MS_PER_MINUTE,
        stability,
        difficulty,
        elapsedDays: 0,
        scheduledDays: 0,
        reps: 1,
        lapses: prev.lapses,
        state: "learning",
        lastReview: now,
      };
    }

    const scheduledDays = Math.max(1, Math.round(rating === 2 ? 1 : rating === 3 ? 3 : 6));
    return {
      ...prev,
      cardId: prev.cardId || cardId,
      due: now + scheduledDays * MS_PER_DAY,
      stability,
      difficulty,
      elapsedDays: 0,
      scheduledDays,
      reps: 1,
      lapses: prev.lapses,
      state: rating === 2 ? "learning" : "review",
      lastReview: now,
    };
  }

  // Subsequent reviews
  const retrievability =
    prev.stability > 0 ? Math.pow(1 + elapsedDays / (9 * prev.stability), -1) : 0.9;
  const difficultyDelta = (3 - rating) * 0.65;
  const nextDifficulty = clamp(prev.difficulty + difficultyDelta, 1.0, 10.0);

  if (rating === 1) {
    const nextStability = clamp(prev.stability * 0.35, 0.3, 365);
    return {
      ...prev,
      due: now + 10 * MS_PER_MINUTE,
      stability: Math.round(nextStability * 100) / 100,
      difficulty: Math.round(nextDifficulty * 100) / 100,
      elapsedDays: Math.round(elapsedDays * 100) / 100,
      scheduledDays: 0,
      reps: prev.reps + 1,
      lapses: prev.lapses + 1,
      state: "relearning",
      lastReview: now,
    };
  }

  const baseGrowth = rating === 2 ? 1.2 : rating === 3 ? 2.15 : 3.05;
  const difficultyFactor = 1 + (10 - nextDifficulty) * 0.08;
  const lapseBoost = 1 + (1 - retrievability) * 0.6;
  const rawStability = Math.max(1, prev.stability) * baseGrowth * difficultyFactor * 0.72 * lapseBoost;
  const nextStability = clamp(rawStability, 0.8, 365);

  let scheduledDays = Math.max(1, Math.round(nextStability));
  if (rating === 2 && scheduledDays <= prev.scheduledDays && prev.scheduledDays >= 1) {
    scheduledDays = Math.max(1, Math.round(prev.scheduledDays * 1.2));
  } else if (rating === 3 && prev.scheduledDays >= 1) {
    scheduledDays = Math.max(prev.scheduledDays + 1, scheduledDays);
  } else if (rating === 4 && prev.scheduledDays >= 1) {
    scheduledDays = Math.max(Math.round(prev.scheduledDays * 1.5) + 1, scheduledDays);
  }

  // Enforce strict monotonicity across Hard < Good < Easy visually when previewed
  scheduledDays = Math.min(365, scheduledDays);

  return {
    ...prev,
    due: now + scheduledDays * MS_PER_DAY,
    stability: Math.round(nextStability * 100) / 100,
    difficulty: Math.round(nextDifficulty * 100) / 100,
    elapsedDays: Math.round(elapsedDays * 100) / 100,
    scheduledDays,
    reps: prev.reps + 1,
    lapses: prev.lapses,
    state: "review",
    lastReview: now,
  };
}

export function previewFsrsIntervals(
  existing: FsrsCardProgress | undefined,
  cardId: string,
  now = Date.now(),
): Record<FsrsRating, string> {
  const again = scheduleFsrsCard(existing, 1, now, cardId);
  const hard = scheduleFsrsCard(existing, 2, now, cardId);
  const good = scheduleFsrsCard(existing, 3, now, cardId);
  const easy = scheduleFsrsCard(existing, 4, now, cardId);

  return {
    1: formatIntervalMs(again.due - now),
    2: formatIntervalMs(hard.due - now),
    3: formatIntervalMs(good.due - now),
    4: formatIntervalMs(easy.due - now),
  };
}

export function formatIntervalMs(ms: number): string {
  if (ms < MS_PER_MINUTE * 60) {
    return `${Math.max(1, Math.round(ms / MS_PER_MINUTE))} min`;
  }
  const days = Math.max(1, Math.round(ms / MS_PER_DAY));
  if (days < 30) return `${days} d`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months} mo`;
}

export function isCardDue(progress: FsrsCardProgress | undefined, now = Date.now()): boolean {
  if (!progress || progress.state === "new") return true;
  return progress.due <= now;
}

export function createInitialConceptMastery(conceptId: string): ConceptMasteryState {
  return {
    conceptId,
    pKnown: BKT_DEFAULT.pInit,
    attempts: 0,
    correctCount: 0,
  };
}

/**
 * Updates concept mastery probability P(L) using Bayesian Knowledge Tracing.
 * Accounts for lucky guesses (pGuess) and careless slips (pSlip).
 */
export function updateConceptMastery(
  existing: ConceptMasteryState | undefined,
  conceptId: string,
  correct: boolean,
  now = Date.now(),
): ConceptMasteryState {
  const prev = existing ?? createInitialConceptMastery(conceptId);
  const pL = clamp(prev.pKnown, 0.01, 0.99);
  const { pTransit, pSlip, pGuess } = BKT_DEFAULT;

  const pLGivenObs = correct
    ? (pL * (1 - pSlip)) / (pL * (1 - pSlip) + (1 - pL) * pGuess)
    : (pL * pSlip) / (pL * pSlip + (1 - pL) * (1 - pGuess));

  const nextPKnown = clamp(pLGivenObs + (1 - pLGivenObs) * pTransit, 0.05, 0.99);

  return {
    conceptId,
    pKnown: Math.round(nextPKnown * 1000) / 1000,
    attempts: prev.attempts + 1,
    correctCount: prev.correctCount + (correct ? 1 : 0),
    lastPracticedAt: now,
  };
}

/** Gentle mastery adjustment from self-rated flashcard active recall. */
export function nudgeMasteryFromFlashcard(
  existing: ConceptMasteryState | undefined,
  conceptId: string,
  rating: FsrsRating,
  now = Date.now(),
): ConceptMasteryState {
  const prev = existing ?? createInitialConceptMastery(conceptId);
  const delta = rating === 1 ? -0.1 : rating === 2 ? 0.02 : rating === 3 ? 0.07 : 0.11;
  return {
    conceptId,
    pKnown: Math.round(clamp(prev.pKnown + delta, 0.05, 0.98) * 1000) / 1000,
    attempts: prev.attempts,
    correctCount: prev.correctCount,
    lastPracticedAt: now,
  };
}

export function getMasteryTier(state: ConceptMasteryState | undefined): MasteryTier {
  if (!state || (state.attempts === 0 && state.pKnown <= BKT_DEFAULT.pInit + 0.01)) {
    return "new";
  }
  if (state.pKnown >= MASTERY_THRESHOLD) return "mastered";
  if (state.pKnown < WEAK_THRESHOLD) return "weak";
  return "practicing";
}

export function getMasteryLabel(tier: MasteryTier, language: TutorDisplayLanguage): string {
  if (language === "ta") {
    switch (tier) {
      case "mastered":
        return "நன்கு கற்றது";
      case "practicing":
        return "பயிற்சியில்";
      case "weak":
        return "மறுபயிற்சி தேவை";
      default:
        return "புதியது";
    }
  }
  if (language === "tanglish") {
    switch (tier) {
      case "mastered":
        return "Mastered · நன்று";
      case "practicing":
        return "Practicing · பயிற்சி";
      case "weak":
        return "Review · திரும்பப் படி";
      default:
        return "New · புதியது";
    }
  }
  switch (tier) {
    case "mastered":
      return "Mastered";
    case "practicing":
      return "Practicing";
    case "weak":
      return "Needs review";
    default:
      return "New";
  }
}

export function getChapterMasteryPercent(
  chapter: TutorChapter,
  masteryMap: Record<string, ConceptMasteryState>,
): number {
  if (chapter.concepts.length === 0) return 0;
  const total = chapter.concepts.reduce(
    (sum, c) => sum + (masteryMap[c.id]?.pKnown ?? BKT_DEFAULT.pInit),
    0,
  );
  return Math.round((total / chapter.concepts.length) * 100);
}

export function getMissingPrerequisiteConcepts(
  chapter: TutorChapter,
  allConcepts: ScienceConcept[],
  masteryMap: Record<string, ConceptMasteryState>,
): ScienceConcept[] {
  const prereqIds = new Set<string>();
  const localIds = new Set(chapter.concepts.map((c) => c.id));
  for (const concept of chapter.concepts) {
    for (const pid of concept.prerequisiteIds) {
      if (!localIds.has(pid)) prereqIds.add(pid);
    }
  }
  return Array.from(prereqIds)
    .map((id) => allConcepts.find((c) => c.id === id))
    .filter((c): c is ScienceConcept => {
      if (!c) return false;
      const m = masteryMap[c.id];
      return !m || m.pKnown < 0.6;
    });
}

/**
 * Prioritizes daily flashcard queue:
 * 1) Overdue learning/relearning/review cards (weakest concepts first)
 * 2) Unseen new cards (capped so rural learners aren't overwhelmed)
 */
export function buildDailyReviewQueue(
  cards: TutorFlashcard[],
  cardProgress: Record<string, FsrsCardProgress>,
  masteryMap: Record<string, ConceptMasteryState>,
  now = Date.now(),
  maxNew = 8,
  maxTotal = 16,
): TutorFlashcard[] {
  const overdue: TutorFlashcard[] = [];
  const unseen: TutorFlashcard[] = [];

  for (const card of cards) {
    const prog = cardProgress[card.id];
    if (!prog || prog.state === "new") {
      unseen.push(card);
    } else if (prog.due <= now) {
      overdue.push(card);
    }
  }

  overdue.sort((a, b) => {
    const pa = masteryMap[a.conceptId]?.pKnown ?? BKT_DEFAULT.pInit;
    const pb = masteryMap[b.conceptId]?.pKnown ?? BKT_DEFAULT.pInit;
    if (Math.abs(pa - pb) > 0.05) return pa - pb;
    return (cardProgress[a.id]?.due ?? 0) - (cardProgress[b.id]?.due ?? 0);
  });

  const pickedOverdue = overdue.slice(0, maxTotal);
  const remainingSlots = Math.max(0, Math.min(maxNew, maxTotal - pickedOverdue.length));
  return [...pickedOverdue, ...unseen.slice(0, remainingSlots)];
}

/**
 * Builds an adaptive quiz focused on unmastered / weak concepts and their prerequisites.
 */
export function buildAdaptiveQuiz(
  questions: TutorQuizQuestion[],
  concepts: ScienceConcept[],
  masteryMap: Record<string, ConceptMasteryState>,
  options?: { chapterId?: string; focusConceptIds?: string[]; maxQuestions?: number },
): TutorQuizQuestion[] {
  const maxQuestions = options?.maxQuestions ?? 6;
  let pool = options?.chapterId
    ? questions.filter((q) => q.chapterId === options.chapterId)
    : questions;

  if (options?.focusConceptIds && options.focusConceptIds.length > 0) {
    const focusSet = new Set(options.focusConceptIds);
    const focused = pool.filter((q) => focusSet.has(q.conceptId));
    if (focused.length > 0) pool = focused;
  }

  const conceptLookup = new Map(concepts.map((c) => [c.id, c]));

  const scored = pool.map((q) => {
    const m = masteryMap[q.conceptId];
    const pKnown = m?.pKnown ?? BKT_DEFAULT.pInit;
    const isAttempted = (m?.attempts ?? 0) > 0;
    // Lower mastery gets higher priority
    let priority = (1 - pKnown) * 100;
    if (isAttempted && pKnown < WEAK_THRESHOLD) priority += 25;
    if (isAttempted && pKnown >= MASTERY_THRESHOLD) priority -= 30;

    // Slight boost for prerequisites of weak concepts
    const concept = conceptLookup.get(q.conceptId);
    if (concept && concept.prerequisiteIds.length > 0 && pKnown < 0.6) {
      priority += 5;
    }

    // Match difficulty to student's current mastery level
    const desiredDiff = pKnown < 0.4 ? 1 : pKnown < 0.72 ? 2 : 3;
    priority -= Math.abs(q.difficulty - desiredDiff) * 8;

    return { q, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);

  // Spread across concepts when possible so a quiz diagnoses multiple ideas
  const selected: TutorQuizQuestion[] = [];
  const usedConcepts = new Set<string>();
  const deferred: TutorQuizQuestion[] = [];

  for (const item of scored) {
    if (selected.length >= maxQuestions) break;
    if (!usedConcepts.has(item.q.conceptId)) {
      selected.push(item.q);
      usedConcepts.add(item.q.conceptId);
    } else {
      deferred.push(item.q);
    }
  }
  for (const item of deferred) {
    if (selected.length >= maxQuestions) break;
    selected.push(item);
  }
  return selected;
}

export function analyzeQuizPerformance(
  results: QuizAttemptResult[],
  concepts: ScienceConcept[],
  masteryMap: Record<string, ConceptMasteryState>,
): ConceptPerformanceSummary[] {
  const map = new Map<string, { attempts: number; correct: number }>();
  for (const r of results) {
    const entry = map.get(r.conceptId) ?? { attempts: 0, correct: 0 };
    entry.attempts += 1;
    if (r.correct) entry.correct += 1;
    map.set(r.conceptId, entry);
  }

  return Array.from(map.entries())
    .map(([conceptId, stats]) => {
      const concept = concepts.find((c) => c.id === conceptId);
      const m = masteryMap[conceptId];
      const pKnown = m?.pKnown ?? BKT_DEFAULT.pInit;
      return {
        conceptId,
        conceptTitle: concept?.title ?? { en: conceptId, ta: conceptId },
        chapterId: concept?.chapterId ?? "",
        attemptsInQuiz: stats.attempts,
        correctInQuiz: stats.correct,
        pKnown,
        tier: getMasteryTier(m),
      };
    })
    .sort((a, b) => a.pKnown - b.pKnown);
}

export function computeStreakDays(reviewLog: ReviewLogEntry[], now = Date.now()): number {
  if (reviewLog.length === 0) return 0;
  const dayKey = (ts: number) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  };
  const activeDays = new Set(reviewLog.map((e) => dayKey(e.timestamp)));
  let streak = 0;
  let cursor = now;

  // Allow today or yesterday as streak start so morning learners keep their streak
  if (!activeDays.has(dayKey(cursor))) {
    cursor -= MS_PER_DAY;
    if (!activeDays.has(dayKey(cursor))) return 0;
  }

  while (activeDays.has(dayKey(cursor))) {
    streak += 1;
    cursor -= MS_PER_DAY;
  }
  return streak;
}

export function computeOverallQuizAccuracy(reviewLog: ReviewLogEntry[]): number | null {
  const quizzes = reviewLog.filter((r) => r.kind === "quiz");
  if (quizzes.length === 0) return null;
  const correct = quizzes.filter((q) => q.correct).length;
  return Math.round((correct / quizzes.length) * 100);
}

/** Normalizes English/Tamil voice transcript text for reliable zero-LLM matching. */
export function normalizeVoiceText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,!?;:"'’“”`()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Common Romanized Tamil (Tanglish) ↔ English/Tamil science synonyms.
 * Lets voice recognition match spoken code-mixed answers reliably without an LLM.
 */
const TANGLISH_SCIENCE_ALIASES: Array<string[]> = [
  ["solid", "thidam", "திடம்", "thidapporul"],
  ["liquid", "thiravam", "திரவம்", "thanni", "water", "neer", "நீர்"],
  ["gas", "vaayu", "vayu", "வாயு", "steam", "neeravi", "நீராவி"],
  ["sun", "sooriyan", "suriyan", "சூரியன்", "sunlight", "veyil"],
  ["evaporation", "aaviyathal", "aaviyadhal", "ஆவியாதல்"],
  ["condensation", "kulirnthu", "குளிர்ந்து"],
  ["precipitation", "mazhai", "மழை", "மழைப்பொழிவு"],
  ["chlorophyll", "pachaiyam", "pachayam", "பச்சையம்"],
  ["stomata", "ilaithulai", "இலைத்துளை", "இலைத்துளைகள்"],
  ["xylem", "சைலம்", "zylem"],
  ["phloem", "புளோயம்", "flom", "floem"],
  ["friction", "uraivu", "உராய்வு"],
  ["lever", "nembukol", "நெம்புகோல்", "scissors", "kathirikoal"],
  ["pulley", "kappi", "கப்பி"],
  ["newton", "நியூட்டன்"],
  ["closed", "moodiya", "மூடிய"],
  ["open", "thirantha", "திறந்த"],
  ["conductor", "kadathi", "மின்கடத்தி"],
  ["insulator", "kadathaa", "கடத்தாப்பொருள்"],
  ["rubber", "ரப்பர்"],
  ["plastic", "பிளாஸ்டிக்"],
  ["iron", "irumbu", "இரும்பு"],
  ["copper", "sembu", "செம்பு"],
  ["fuse", "ஃபியூஸ்", "mcb"],
  // Maths Tanglish aliases
  ["fraction", "pinam", "bhinnam", "பின்னம்"],
  ["decimal", "thasam", "dasamam", "தசமம்"],
  ["perimeter", "sutralavu", "சுற்றளவு", "fence", "veli"],
  ["area", "parappalavu", "பரப்பளவு", "tiles"],
  ["ratio", "vigitham", "விகிதம்"],
  ["percentage", "percent", "sathaveetham", "சதவீதம்"],
  ["profit", "laabam", "labam", "லாபம்"],
  ["loss", "nashtam", "நஷ்டம்"],
  ["square", "sathuram", "சதுரம்"],
  ["rectangle", "sevvagam", "செவ்வகம்"],
];

function expandTanglishSynonyms(tokens: Set<string>): Set<string> {
  const expanded = new Set(tokens);
  for (const group of TANGLISH_SCIENCE_ALIASES) {
    if (group.some((term) => tokens.has(term))) {
      for (const term of group) expanded.add(term);
    }
  }
  return expanded;
}

export function matchLessonCommand(transcript: string): VoiceLessonCommand | null {
  const text = normalizeVoiceText(transcript);
  if (!text) return null;

  if (
    /\b(stop|pause|exit|quit|close|end|podhum|pothum|nirthu|niruthu|mudichidalam|mudichu)\b/.test(text) ||
    /நிறுத்து|வெளியே|போதும்|முடி/.test(text)
  ) {
    return "stop";
  }
  if (
    /\b(ask tutor|tutor|doubt|question|why|help|sandegam|sandhegam|puriyala|puriyale|yen|enna|solli kudu)\b/.test(text) ||
    /சந்தேகம்|கேள்வி|உதவி|ஏன்|புரியல/.test(text)
  ) {
    return "ask_tutor";
  }
  if (/\b(quiz|test|vinaadi|vinadi)\b/.test(text) || /வினாடி|தேர்வு|டெஸ்ட்/.test(text)) {
    return "quiz";
  }
  if (
    /\b(example|analogy|story|eduthukaatu|eduthukattu|udharanam|udhaaranam|kadhai)\b/.test(text) ||
    /எடுத்துக்காட்டு|உதாரணம்|கதை/.test(text)
  ) {
    return "example";
  }
  if (
    /\b(repeat|again|say again|replay|thirumba|marubadiyum|marupadiyum|meendum|innoru murai)\b/.test(text) ||
    /மீண்டும்|மறுபடியும்|திரும்ப/.test(text)
  ) {
    return "repeat";
  }
  if (/\b(back|previous|prev|munnadi|munnadhi|pinnaadi)\b/.test(text) || /முந்தைய|பின்னே|முன்னாடி/.test(text)) {
    return "previous";
  }
  if (
    /\b(next|continue|go ahead|okay|ok|yes|ready|adutha|aduthu|aduthathu|seri|sari|aama|poga|thodar)\b/.test(text) ||
    /அடுத்தது|அடுத்து|சரி|தொடர்|முன்னே/.test(text)
  ) {
    return "next";
  }
  return null;
}

export function matchFlashcardCommand(
  transcript: string,
  answerRevealed: boolean,
): { kind: "reveal" | "repeat" | "stop" | "rating"; rating?: FsrsRating } | null {
  const text = normalizeVoiceText(transcript);
  if (!text) return null;

  if (/\b(stop|exit|quit|close|podhum|pothum|nirthu)\b/.test(text) || /நிறுத்து|வெளியே|போதும்/.test(text)) {
    return { kind: "stop" };
  }
  if (/\b(repeat|again say|replay|marubadiyum|meendum|innoru murai)\b/.test(text) || /மீண்டும்|மறுபடியும்/.test(text)) {
    return { kind: "repeat" };
  }

  if (answerRevealed) {
    if (
      /\b(again|forgot|miss|missed|wrong|one|1|onnu|ondru|marandhuten|marandhitten|thirumba|thappu)\b/.test(text) ||
      /திரும்ப|மறந்த|தவறு|ஒன்று|ஒண்ணு/.test(text)
    ) {
      return { kind: "rating", rating: 1 };
    }
    if (
      /\b(hard|difficult|tough|two|2|rendu|irandu|kashtam|kadinam|konjam)\b/.test(text) ||
      /கடினம்|கஷ்டம்|இரண்டு|ரெண்டு/.test(text)
    ) {
      return { kind: "rating", rating: 2 };
    }
    if (
      /\b(good|ok|okay|got it|correct|right|three|3|moonu|moondru|nalladhu|nalla|purinjidhu|purinjuchu|seri|sari)\b/.test(text) ||
      /நல்லது|நன்றாக|சரி|மூன்று|மூணு|புரிஞ்சு/.test(text)
    ) {
      return { kind: "rating", rating: 3 };
    }
    if (
      /\b(easy|simple|very easy|four|4|naalu|naangu|sulabam|elidhu|romba easy)\b/.test(text) ||
      /எளிது|சுலபம்|நான்கு|நாலு/.test(text)
    ) {
      return { kind: "rating", rating: 4 };
    }
    return null;
  }

  if (
    /\b(show|answer|reveal|flip|check|ready|pathil|badhil|kaatu|kaattu|sollu|paarkalam)\b/.test(text) ||
    /பதில்|காட்டு|திற/.test(text)
  ) {
    return { kind: "reveal" };
  }
  return null;
}

export function matchQuizOptionCommand(
  transcript: string,
  optionLabels: string[],
): { kind: "option"; index: 0 | 1 | 2 | 3 } | { kind: "repeat" | "stop" | "next" } | null {
  const text = normalizeVoiceText(transcript);
  if (!text) return null;

  if (/\b(stop|exit|quit|close|podhum|pothum|nirthu)\b/.test(text) || /நிறுத்து|வெளியே|போதும்/.test(text)) {
    return { kind: "stop" };
  }
  if (/\b(repeat|say again|replay|marubadiyum|meendum|thirumba)\b/.test(text) || /மீண்டும்|மறுபடியும்/.test(text)) {
    return { kind: "repeat" };
  }
  if (/\b(next|continue|skip|adutha|aduthu|aduthathu)\b/.test(text) || /அடுத்தது|அடுத்து/.test(text)) {
    return { kind: "next" };
  }

  // Exact letter / number / Tamil vowel / Tanglish spoken number checks
  if (
    /^(option\s+)?(a|1|one|first|eh|onnu|ondru|mudhal)$/.test(text) ||
    /^(விருப்பம்\s+)?(அ|ஒன்று|ஒண்ணு|முதல்|1)$/.test(text)
  ) {
    return { kind: "option", index: 0 };
  }
  if (
    /^(option\s+)?(b|2|two|second|bee|rendu|irandu|irandavadhu)$/.test(text) ||
    /^(விருப்பம்\s+)?(ஆ|இரண்டு|ரெண்டு|இரண்டாவது|2)$/.test(text)
  ) {
    return { kind: "option", index: 1 };
  }
  if (
    /^(option\s+)?(c|3|three|third|see|moonu|moondru|moondravadhu)$/.test(text) ||
    /^(விருப்பம்\s+)?(இ|மூன்று|மூணு|மூன்றாவது|3)$/.test(text)
  ) {
    return { kind: "option", index: 2 };
  }
  if (
    /^(option\s+)?(d|4|four|fourth|dee|naalu|naangu|naangavadhu)$/.test(text) ||
    /^(விருப்பம்\s+)?(ஈ|நான்கு|நாலு|நான்காவது|4)$/.test(text)
  ) {
    return { kind: "option", index: 3 };
  }

  // Also allow phrases like "answer is A" or "option B solren"
  const embedded = text.match(/(?:option|answer|choice|viruppam)\s+(a|b|c|d|1|2|3|4|onnu|rendu|moonu|naalu)\b/);
  if (embedded) {
    const key = embedded[1];
    if (key === "a" || key === "1" || key === "onnu") return { kind: "option", index: 0 };
    if (key === "b" || key === "2" || key === "rendu") return { kind: "option", index: 1 };
    if (key === "c" || key === "3" || key === "moonu") return { kind: "option", index: 2 };
    if (key === "d" || key === "4" || key === "naalu") return { kind: "option", index: 3 };
  }

  // Cross-script + Tanglish synonym overlap against bilingual option labels
  const rawTokens = new Set(text.split(" ").filter((t) => t.length >= 2));
  const spokenTokens = expandTanglishSynonyms(rawTokens);
  if (spokenTokens.size > 0) {
    let bestIdx: number = -1;
    let bestScore = 0;
    let runnerUp = 0;

    optionLabels.slice(0, 4).forEach((rawLabel, idx) => {
      const normalized = normalizeVoiceText(rawLabel);
      if (!normalized) return;
      if (normalized === text || text.includes(normalized) || (text.length >= 3 && normalized.includes(text))) {
        const score = 10;
        if (score > bestScore) {
          runnerUp = bestScore;
          bestScore = score;
          bestIdx = idx;
        } else if (score > runnerUp) {
          runnerUp = score;
        }
        return;
      }
      const tokens = normalized.split(" ").filter((t) => t.length >= 2);
      const hits = tokens.filter((t) => spokenTokens.has(t)).length;
      if (hits > bestScore) {
        runnerUp = bestScore;
        bestScore = hits;
        bestIdx = idx;
      } else if (hits > runnerUp) {
        runnerUp = hits;
      }
    });

    if (bestIdx >= 0 && bestScore > 0 && bestScore > runnerUp) {
      return { kind: "option", index: bestIdx as 0 | 1 | 2 | 3 };
    }
  }

  return null;
}

export function validateCurriculumPack(raw: unknown):
  | { ok: true; pack: CurriculumPack }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Pack file must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== "string" || !obj.id.trim()) {
    return { ok: false, error: "Missing pack id." };
  }
  if (!Array.isArray(obj.chapters) || obj.chapters.length === 0) {
    return { ok: false, error: "Pack must include at least one chapter." };
  }
  if (!Array.isArray(obj.flashcards)) {
    return { ok: false, error: "Pack must include a flashcards array." };
  }
  if (!Array.isArray(obj.questions)) {
    return { ok: false, error: "Pack must include a questions array." };
  }

  for (const ch of obj.chapters) {
    if (!ch || typeof ch !== "object") {
      return { ok: false, error: "Each chapter must be an object." };
    }
    const c = ch as Record<string, unknown>;
    if (typeof c.id !== "string" || !Array.isArray(c.concepts) || c.concepts.length === 0) {
      return { ok: false, error: "Every chapter needs an id and at least one concept." };
    }
  }

  for (const q of obj.questions) {
    if (!q || typeof q !== "object") {
      return { ok: false, error: "Each question must be an object." };
    }
    const qq = q as Record<string, unknown>;
    if (
      typeof qq.id !== "string" ||
      !Array.isArray(qq.options) ||
      qq.options.length !== 4 ||
      typeof qq.correctIndex !== "number" ||
      qq.correctIndex < 0 ||
      qq.correctIndex > 3
    ) {
      return { ok: false, error: "Every question needs an id, 4 options, and correctIndex (0–3)." };
    }
  }

  return { ok: true, pack: raw as CurriculumPack };
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, " ").replace(/"/g, '""');
  return `"${safe}"`;
}

/** Exports flashcards as RFC 4180 CSV ready to import directly into AnkiDroid. */
export function exportFlashcardsToAnkiCsv(
  cards: TutorFlashcard[],
  language: TutorDisplayLanguage,
): string {
  const lines = cards.map((card) => {
    const front =
      language === "tanglish"
        ? `${getLocalizedText(card.front, "tanglish")} (${card.front.en})`
        : getLocalizedText(card.front, language);
    const back =
      language === "tanglish"
        ? `${getLocalizedText(card.back, "tanglish")} / ${card.back.en} — ${card.example.ta}`
        : `${getLocalizedText(card.back, language)} — ${getLocalizedText(card.example, language)}`;
    const tags = `${card.chapterId} ${card.conceptId}`;
    return [escapeCsvCell(front), escapeCsvCell(back), escapeCsvCell(tags)].join(",");
  });
  return lines.join("\n");
}

export function createProgressBackupJson(store: TutorProgressStore): string {
  return JSON.stringify(store, null, 2);
}

export function parseProgressBackupJson(raw: string):
  | { ok: true; store: TutorProgressStore }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "Backup must be a JSON object." };
    }
    const p = parsed as Record<string, unknown>;
    if (p.version !== 1 || typeof p.cards !== "object" || typeof p.mastery !== "object") {
      return { ok: false, error: "Unrecognized backup format (expected version 1 tutor backup)." };
    }
    const lang: TutorDisplayLanguage =
      p.language === "en" ? "en" : p.language === "ta" ? "ta" : "tanglish";
    return {
      ok: true,
      store: {
        version: 1,
        language: lang,
        cards: (p.cards ?? {}) as Record<string, FsrsCardProgress>,
        mastery: (p.mastery ?? {}) as Record<string, ConceptMasteryState>,
        reviewLog: Array.isArray(p.reviewLog) ? (p.reviewLog as ReviewLogEntry[]) : [],
        customPacks: Array.isArray(p.customPacks) ? (p.customPacks as CurriculumPack[]) : [],
        lastChapterId: typeof p.lastChapterId === "string" ? p.lastChapterId : undefined,
        dailyGoal:
          typeof p.dailyGoal === "number" && p.dailyGoal >= 1 && p.dailyGoal <= 100
            ? p.dailyGoal
            : undefined,
        speechRate:
          p.speechRate === 0.75 || p.speechRate === 1.0 || p.speechRate === 1.25
            ? p.speechRate
            : undefined,
      },
    };
  } catch {
    return { ok: false, error: "Invalid JSON syntax in backup file." };
  }
}

export function mergeCurriculumPacks(
  basePack: CurriculumPack,
  customPacks: CurriculumPack[],
): {
  chapters: TutorChapter[];
  concepts: ScienceConcept[];
  flashcards: TutorFlashcard[];
  questions: TutorQuizQuestion[];
} {
  const chapters = [...basePack.chapters];
  const flashcards = [...basePack.flashcards];
  const questions = [...basePack.questions];
  const seenChapters = new Set(chapters.map((c) => c.id));
  const seenCards = new Set(flashcards.map((c) => c.id));
  const seenQuestions = new Set(questions.map((q) => q.id));

  for (const pack of customPacks) {
    for (const ch of pack.chapters) {
      if (!seenChapters.has(ch.id)) {
        chapters.push(ch);
        seenChapters.add(ch.id);
      }
    }
    for (const card of pack.flashcards) {
      if (!seenCards.has(card.id)) {
        flashcards.push(card);
        seenCards.add(card.id);
      }
    }
    for (const q of pack.questions) {
      if (!seenQuestions.has(q.id)) {
        questions.push(q);
        seenQuestions.add(q.id);
      }
    }
  }

  const concepts = chapters.flatMap((c) => c.concepts);
  return { chapters, concepts, flashcards, questions };
}

/** Counts total flashcards and quiz questions completed today (local calendar day). */
export function countTodayReviews(reviewLog: ReviewLogEntry[], now = Date.now()): number {
  const today = new Date(now);
  const y = today.getFullYear();
  const m = today.getMonth();
  const d = today.getDate();
  return reviewLog.filter((entry) => {
    const dt = new Date(entry.timestamp);
    return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
  }).length;
}

/**
 * Picks 1 diagnostic question per chapter (preferring difficulty 1–2)
 * so new students can quickly seed mastery across Science & Maths.
 */
export function buildPlacementDiagnosticQuiz(
  chapters: TutorChapter[],
  questions: TutorQuizQuestion[],
  maxQuestions = 4,
): TutorQuizQuestion[] {
  const picked: TutorQuizQuestion[] = [];
  for (const ch of chapters) {
    if (picked.length >= maxQuestions) break;
    const chQs = questions.filter((q) => q.chapterId === ch.id);
    if (chQs.length === 0) continue;
    const sorted = [...chQs].sort((a, b) => a.difficulty - b.difficulty);
    picked.push(sorted[0]);
  }
  return picked;
}

/**
 * Creates a clean plain-text progress report ready to share with parents or teachers
 * offline (via WhatsApp / SMS / clipboard) with zero servers or accounts.
 */
export function buildShareableProgressReport(params: {
  language: TutorDisplayLanguage;
  concepts: ScienceConcept[];
  mastery: Record<string, ConceptMasteryState>;
  reviewLog: ReviewLogEntry[];
  dailyGoal: number;
  now?: number;
}): string {
  const { language, concepts, mastery, reviewLog, dailyGoal, now = Date.now() } = params;
  const mastered = concepts.filter((c) => (mastery[c.id]?.pKnown ?? 0) >= MASTERY_THRESHOLD);
  const weak = concepts.filter((c) => {
    const m = mastery[c.id];
    return m && m.attempts > 0 && getMasteryTier(m) === "weak";
  });
  const acc = computeOverallQuizAccuracy(reviewLog);
  const streak = computeStreakDays(reviewLog, now);
  const todayCount = countTodayReviews(reviewLog, now);
  const dateLabel = new Date(now).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (language === "ta") {
    const weakText =
      weak.length > 0
        ? weak.slice(0, 4).map((c) => `• ${c.title.ta}`).join("\n")
        : "• இப்போது பலவீனமான பகுதிகள் இல்லை!";
    return [
      `Indic Voice Tutor — படிப்பு அறிக்கை (${dateLabel})`,
      `தேர்ச்சி பெற்ற கருத்துகள்: ${mastered.length}/${concepts.length}`,
      `இன்றைய பயிற்சி: ${todayCount}/${dailyGoal} · தொடர் நாட்கள்: ${streak}`,
      `வினாடி வினா துல்லியம்: ${acc === null ? "இன்னும் தொடங்கவில்லை" : `${acc}%`}`,
      ``,
      `மீண்டும் பயிற்சி செய்ய வேண்டியவை:`,
      weakText,
    ].join("\n");
  }

  const weakText =
    weak.length > 0
      ? weak
          .slice(0, 4)
          .map((c) => `• ${language === "tanglish" ? `${c.title.en} (${c.title.ta})` : c.title.en}`)
          .join("\n")
      : "• No weak spots flagged yet!";

  return [
    `Indic Voice Tutor — Study Progress (${dateLabel})`,
    `Mastered concepts: ${mastered.length}/${concepts.length}`,
    `Today's goal: ${todayCount}/${dailyGoal} reviews · Streak: ${streak} day(s)`,
    `Quiz accuracy: ${acc === null ? "Not started" : `${acc}%`}`,
    ``,
    `Focus next on:`,
    weakText,
  ].join("\n");
}

/** Merges multiple built-in packs + user-imported packs and tracks each chapter's subject. */
export function mergeAllCurriculumPacks(
  basePacks: CurriculumPack[],
  customPacks: CurriculumPack[],
): {
  chapters: TutorChapter[];
  concepts: ScienceConcept[];
  flashcards: TutorFlashcard[];
  questions: TutorQuizQuestion[];
  chapterSubjects: Record<string, string>;
  subjects: string[];
} {
  const allPacks = [...basePacks, ...customPacks];
  const chapters: TutorChapter[] = [];
  const flashcards: TutorFlashcard[] = [];
  const questions: TutorQuizQuestion[] = [];
  const chapterSubjects: Record<string, string> = {};
  const subjectSet = new Set<string>();
  const seenChapters = new Set<string>();
  const seenCards = new Set<string>();
  const seenQuestions = new Set<string>();

  for (const pack of allPacks) {
    const subj = pack.subject || "General";
    subjectSet.add(subj);
    for (const ch of pack.chapters) {
      if (!seenChapters.has(ch.id)) {
        chapters.push(ch);
        chapterSubjects[ch.id] = subj;
        seenChapters.add(ch.id);
      }
    }
    for (const card of pack.flashcards) {
      if (!seenCards.has(card.id)) {
        flashcards.push(card);
        seenCards.add(card.id);
      }
    }
    for (const q of pack.questions) {
      if (!seenQuestions.has(q.id)) {
        questions.push(q);
        seenQuestions.add(q.id);
      }
    }
  }

  const concepts = chapters.flatMap((c) => c.concepts);
  return {
    chapters,
    concepts,
    flashcards,
    questions,
    chapterSubjects,
    subjects: Array.from(subjectSet),
  };
}
