import test from "node:test";
import assert from "node:assert/strict";
import { STARTER_MATHS_PACK } from "../data/mathsPack";
import { STARTER_SCIENCE_PACK } from "../data/sciencePack";
import {
  analyzeQuizPerformance,
  buildAdaptiveQuiz,
  buildDailyReviewQueue,
  buildPlacementDiagnosticQuiz,
  buildShareableProgressReport,
  computeOverallQuizAccuracy,
  computeStreakDays,
  countTodayReviews,
  createInitialProgressStore,
  createProgressBackupJson,
  exportFlashcardsToAnkiCsv,
  getLocalizedText,
  getMasteryTier,
  getMissingPrerequisiteConcepts,
  matchFlashcardCommand,
  matchLessonCommand,
  matchQuizOptionCommand,
  mergeAllCurriculumPacks,
  parseProgressBackupJson,
  previewFsrsIntervals,
  scheduleFsrsCard,
  updateConceptMastery,
  validateCurriculumPack,
} from "./tutorEngine";

const NOW = 1_750_000_000_000;

test("STARTER_SCIENCE_PACK passes validation and has rich bilingual concepts, cards, and misconception hints", () => {
  const res = validateCurriculumPack(STARTER_SCIENCE_PACK);
  assert.equal(res.ok, true);
  assert.equal(STARTER_SCIENCE_PACK.chapters.length, 4);
  const conceptIds = new Set(STARTER_SCIENCE_PACK.chapters.flatMap((c) => c.concepts.map((x) => x.id)));
  assert.ok(conceptIds.size >= 12);
  assert.ok(STARTER_SCIENCE_PACK.flashcards.length >= 28);
  assert.ok(STARTER_SCIENCE_PACK.questions.length >= 24);

  // Every quiz wrong option should carry a helpful misconception hint in both languages
  for (const q of STARTER_SCIENCE_PACK.questions) {
    assert.ok(q.question.en && q.question.ta);
    q.options.forEach((opt, idx) => {
      if (idx !== q.correctIndex) {
        assert.ok(opt.misconceptionHint?.en, `Missing EN hint on ${q.id} opt ${idx}`);
        assert.ok(opt.misconceptionHint?.ta, `Missing TA hint on ${q.id} opt ${idx}`);
      }
    });
  }
});

test("FSRS scheduling produces monotonic intervals and resets cleanly on lapse (Again)", () => {
  const d1 = scheduleFsrsCard(undefined, 1, NOW, "card-1").due;
  const d2 = scheduleFsrsCard(undefined, 2, NOW, "card-1").due;
  const d3 = scheduleFsrsCard(undefined, 3, NOW, "card-1").due;
  const d4 = scheduleFsrsCard(undefined, 4, NOW, "card-1").due;
  assert.ok(d1 < d2);
  assert.ok(d2 <= d3);
  assert.ok(d3 < d4);

  const labels = previewFsrsIntervals(undefined, "card-1", NOW);
  assert.ok(labels[1].includes("min"));
  assert.ok(labels[4].includes("d"));

  const good1 = scheduleFsrsCard(undefined, 3, NOW, "card-1");
  assert.equal(good1.reps, 1);
  assert.equal(good1.lapses, 0);
  const good2 = scheduleFsrsCard(good1, 3, NOW + good1.scheduledDays * 86_400_000, "card-1");
  assert.ok(good2.scheduledDays >= good1.scheduledDays);

  const lapsed = scheduleFsrsCard(good2, 1, NOW + 5 * 86_400_000, "card-1");
  assert.equal(lapsed.lapses, 1);
  assert.equal(lapsed.state, "relearning");
  assert.ok(lapsed.due - (NOW + 5 * 86_400_000) < 3_600_000);
});

test("BKT mastery rises on correct answers, drops on wrong answers, and flags weak vs mastered", () => {
  let state = updateConceptMastery(undefined, "c1", true, NOW);
  assert.ok(state.pKnown > 0.22);
  const afterWrong = updateConceptMastery(state, "c1", false, NOW + 1000);
  assert.ok(afterWrong.pKnown < state.pKnown);
  assert.equal(getMasteryTier(afterWrong), "weak");

  for (let i = 0; i < 6; i += 1) {
    state = updateConceptMastery(state, "c1", true, NOW + (i + 2) * 1000);
  }
  assert.equal(getMasteryTier(state), "mastered");
});

test("missing prerequisites and adaptive planners prioritize weakest concepts first", () => {
  const concepts = STARTER_SCIENCE_PACK.chapters.flatMap((c) => c.concepts);
  const plantsChapter = STARTER_SCIENCE_PACK.chapters[1];
  const missing = getMissingPrerequisiteConcepts(plantsChapter, concepts, {});
  assert.ok(Array.isArray(missing));

  const mastery: Record<string, ReturnType<typeof updateConceptMastery>> = {};
  const q0 = STARTER_SCIENCE_PACK.questions[0];
  const q1 = STARTER_SCIENCE_PACK.questions[STARTER_SCIENCE_PACK.questions.length - 1];
  // Force q0 weak and q1 mastered
  mastery[q0.conceptId] = {
    conceptId: q0.conceptId,
    pKnown: 0.15,
    attempts: 3,
    correctCount: 0,
  };
  mastery[q1.conceptId] = {
    conceptId: q1.conceptId,
    pKnown: 0.96,
    attempts: 5,
    correctCount: 5,
  };

  const quiz = buildAdaptiveQuiz(STARTER_SCIENCE_PACK.questions, concepts, mastery, {
    maxQuestions: 5,
  });
  assert.equal(quiz.length, 5);
  assert.equal(quiz[0].conceptId, q0.conceptId);
  assert.ok(!quiz.some((q) => q.conceptId === q1.conceptId));

  const card0 = STARTER_SCIENCE_PACK.flashcards.find((c) => c.conceptId === q0.conceptId)!;
  const dueCard = scheduleFsrsCard(undefined, 1, NOW - 600_000);
  const queue = buildDailyReviewQueue(
    STARTER_SCIENCE_PACK.flashcards,
    { [card0.id]: dueCard },
    mastery,
    NOW,
    4,
    8,
  );
  assert.equal(queue[0].id, card0.id);
});

test("voice command matchers understand Tamil, Tanglish, and English naturally", () => {
  // Lesson commands
  assert.equal(matchLessonCommand("adutha topic sollu"), "next");
  assert.equal(matchLessonCommand("அடுத்தது"), "next");
  assert.equal(matchLessonCommand("innoru thadava repeat pannu"), "repeat");
  assert.equal(matchLessonCommand("oru example kudu"), "example");
  assert.equal(matchLessonCommand("enaku sandegam iruku"), "ask_tutor");
  assert.equal(matchLessonCommand("quiz podalam"), "quiz");
  assert.equal(matchLessonCommand("stop pannu"), "stop");

  // Flashcard commands
  assert.deepEqual(matchFlashcardCommand("pathil enna", false), { kind: "reveal" });
  assert.deepEqual(matchFlashcardCommand("பதில்", false), { kind: "reveal" });
  assert.deepEqual(matchFlashcardCommand("marupadiyum again", true), { kind: "rating", rating: 1 });
  assert.deepEqual(matchFlashcardCommand("konjam kashtam", true), { kind: "rating", rating: 2 });
  assert.deepEqual(matchFlashcardCommand("nalla theriyum", true), { kind: "rating", rating: 3 });
  assert.deepEqual(matchFlashcardCommand("romba easy", true), { kind: "rating", rating: 4 });

  // Quiz option commands including letters, Tamil vowels, Tanglish numbers & science aliases
  const opts = [
    "Solid திடம்",
    "Liquid திரவம்",
    "Gas வாயு",
    "Friction உராய்வு",
  ];
  assert.deepEqual(matchQuizOptionCommand("option B", opts), { kind: "option", index: 1 });
  assert.deepEqual(matchQuizOptionCommand("இ", opts), { kind: "option", index: 2 });
  assert.deepEqual(matchQuizOptionCommand("naalu", opts), { kind: "option", index: 3 });
  assert.deepEqual(matchQuizOptionCommand("onnu", opts), { kind: "option", index: 0 });
  assert.deepEqual(matchQuizOptionCommand("thidam", opts), { kind: "option", index: 0 });
  assert.deepEqual(matchQuizOptionCommand("uraivu", opts), { kind: "option", index: 3 });
});

test("Tanglish display helper, quiz analytics, streak, Anki CSV, and backup round-trip work cleanly", () => {
  assert.equal(
    getLocalizedText({ en: "Sun", ta: "சூரியன்", tanglish: "Sooriyan (Sun)" }, "tanglish"),
    "Sooriyan (Sun)",
  );
  assert.equal(getLocalizedText({ en: "Sun", ta: "சூரியன்" }, "tanglish"), "சூரியன்");

  const concepts = STARTER_SCIENCE_PACK.chapters.flatMap((c) => c.concepts);
  const analysis = analyzeQuizPerformance(
    [
      {
        questionId: "q1",
        conceptId: concepts[0].id,
        chapterId: concepts[0].chapterId,
        selectedIndex: 0,
        correct: false,
        prevPKnown: 0.22,
        nextPKnown: 0.1,
        timestamp: NOW,
      },
    ],
    concepts,
    { [concepts[0].id]: { conceptId: concepts[0].id, pKnown: 0.1, attempts: 1, correctCount: 0 } },
  );
  assert.equal(analysis.length, 1);
  assert.equal(analysis[0].tier, "weak");

  const log = [
    { id: "1", kind: "quiz" as const, itemId: "q1", conceptId: "c1", chapterId: "ch1", correct: true, timestamp: NOW },
    { id: "2", kind: "quiz" as const, itemId: "q2", conceptId: "c1", chapterId: "ch1", correct: false, timestamp: NOW - 86_400_000 },
  ];
  assert.equal(computeStreakDays(log, NOW), 2);
  assert.equal(computeOverallQuizAccuracy(log), 50);

  const csv = exportFlashcardsToAnkiCsv(STARTER_SCIENCE_PACK.flashcards.slice(0, 2), "tanglish");
  assert.equal(csv.split("\n").length, 2);
  assert.ok(csv.startsWith('"'));

  const store = createInitialProgressStore("tanglish");
  store.reviewLog = log;
  store.dailyGoal = 20;
  store.speechRate = 0.75;
  const parsed = parseProgressBackupJson(createProgressBackupJson(store));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.store.language, "tanglish");
    assert.equal(parsed.store.reviewLog.length, 2);
    assert.equal(parsed.store.dailyGoal, 20);
    assert.equal(parsed.store.speechRate, 0.75);
  }
  assert.equal(parseProgressBackupJson("{bad json").ok, false);
});

test("STARTER_MATHS_PACK passes validation with bilingual misconception hints on every wrong option", () => {
  const res = validateCurriculumPack(STARTER_MATHS_PACK);
  assert.equal(res.ok, true);
  assert.equal(STARTER_MATHS_PACK.subject, "Maths");
  assert.equal(STARTER_MATHS_PACK.chapters.length, 3);
  const conceptIds = new Set(STARTER_MATHS_PACK.chapters.flatMap((c) => c.concepts.map((x) => x.id)));
  assert.equal(conceptIds.size, 9);
  assert.equal(STARTER_MATHS_PACK.flashcards.length, 18);
  assert.equal(STARTER_MATHS_PACK.questions.length, 18);

  for (const q of STARTER_MATHS_PACK.questions) {
    assert.ok(q.question.en && q.question.ta);
    q.options.forEach((opt, idx) => {
      if (idx !== q.correctIndex) {
        assert.ok(opt.misconceptionHint?.en, `Missing EN hint on ${q.id} opt ${idx}`);
        assert.ok(opt.misconceptionHint?.ta, `Missing TA hint on ${q.id} opt ${idx}`);
      }
    });
  }
});

test("Phase 2 Maths Tanglish aliases, multi-pack merge, daily goal count, diagnostic quiz, and shareable report work cleanly", () => {
  // Maths Tanglish spoken synonyms
  const mathOpts = [
    "Perimeter சுற்றளவு",
    "Area பரப்பளவு",
    "Profit லாபம்",
    "Fraction பின்னம்",
  ];
  assert.deepEqual(matchQuizOptionCommand("sutralavu", mathOpts), { kind: "option", index: 0 });
  assert.deepEqual(matchQuizOptionCommand("parappalavu", mathOpts), { kind: "option", index: 1 });
  assert.deepEqual(matchQuizOptionCommand("laabam", mathOpts), { kind: "option", index: 2 });
  assert.deepEqual(matchQuizOptionCommand("pinam", mathOpts), { kind: "option", index: 3 });

  // Multi-pack merge preserves both subjects and chapter mapping
  const merged = mergeAllCurriculumPacks([STARTER_SCIENCE_PACK, STARTER_MATHS_PACK], []);
  assert.deepEqual(merged.subjects, ["Science", "Maths"]);
  assert.equal(merged.chapters.length, 7);
  assert.equal(merged.chapterSubjects["maths-perimeter-area"], "Maths");
  assert.equal(merged.chapterSubjects[STARTER_SCIENCE_PACK.chapters[0].id], "Science");

  // Placement diagnostic spreads 1 question per chapter (capped at 4)
  const diag = buildPlacementDiagnosticQuiz(merged.chapters, merged.questions, 4);
  assert.equal(diag.length, 4);
  assert.equal(new Set(diag.map((q) => q.chapterId)).size, 4);
  assert.ok(diag.every((q) => q.difficulty <= 2));

  // countTodayReviews ignores yesterday's entries
  const log = [
    { id: "t1", kind: "quiz" as const, itemId: "q1", conceptId: "c1", chapterId: "ch1", correct: true, timestamp: NOW },
    { id: "t2", kind: "flashcard" as const, itemId: "f1", conceptId: "c1", chapterId: "ch1", correct: true, timestamp: NOW - 1000 },
    { id: "y1", kind: "quiz" as const, itemId: "q2", conceptId: "c1", chapterId: "ch1", correct: false, timestamp: NOW - 86_400_000 },
  ];
  assert.equal(countTodayReviews(log, NOW), 2);

  // Shareable report formats cleanly in Tanglish/EN and Tamil
  const weakId = merged.concepts[0].id;
  const enReport = buildShareableProgressReport({
    language: "tanglish",
    concepts: merged.concepts,
    mastery: {
      [weakId]: { conceptId: weakId, pKnown: 0.2, attempts: 2, correctCount: 0 },
    },
    reviewLog: log,
    dailyGoal: 10,
    now: NOW,
  });
  assert.ok(enReport.includes("2/10 reviews"));
  assert.ok(enReport.includes(merged.concepts[0].title.en));

  const taReport = buildShareableProgressReport({
    language: "ta",
    concepts: merged.concepts,
    mastery: {
      [weakId]: { conceptId: weakId, pKnown: 0.2, attempts: 2, correctCount: 0 },
    },
    reviewLog: log,
    dailyGoal: 10,
    now: NOW,
  });
  assert.ok(taReport.includes("படிப்பு அறிக்கை"));
  assert.ok(taReport.includes(merged.concepts[0].title.ta));
});
