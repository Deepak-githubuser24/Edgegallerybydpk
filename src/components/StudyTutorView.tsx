import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FileSpreadsheet,
  Headphones,
  Layers,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Share2,
  Sparkles,
  Upload,
  Volume2,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { STARTER_MATHS_PACK } from "../data/mathsPack";
import { STARTER_SCIENCE_PACK } from "../data/sciencePack";
import { useTutorSpeech } from "../hooks/useTutorSpeech";
import type {
  ConceptMasteryState,
  FsrsRating,
  QuizAttemptResult,
  ScienceConcept,
  TutorChapter,
  TutorDisplayLanguage,
  TutorFlashcard,
  TutorHandoffPayload,
  TutorProgressStore,
  TutorQuizQuestion,
  VoiceStudyMode,
} from "../types/tutor";
import { registerBackHandler } from "../utils/backNavigation";
import { loadStoredJson, saveStoredJson } from "../utils/galleryLogic";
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
  getChapterMasteryPercent,
  getLocalizedText,
  getMasteryLabel,
  getMasteryTier,
  getMissingPrerequisiteConcepts,
  getSecondaryExamText,
  getSpeechLanguageForTutor,
  isCardDue,
  MASTERY_THRESHOLD,
  mergeAllCurriculumPacks,
  nudgeMasteryFromFlashcard,
  parseProgressBackupJson,
  previewFsrsIntervals,
  scheduleFsrsCard,
  updateConceptMastery,
  validateCurriculumPack,
} from "../utils/tutorEngine";
import { InteractiveConceptLab } from "./InteractiveConceptLab";
import { VoiceStudyOrbModal } from "./VoiceStudyOrbModal";

const TUTOR_STORAGE_KEY = "edge-gallery-tutor-progress-v1";

type SubView = "home" | "lesson" | "flashcards" | "quiz" | "quiz-summary";

interface StudyTutorViewProps {
  onAskAiTutor: (payload: TutorHandoffPayload) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function getMasteryTone(tier: ReturnType<typeof getMasteryTier>) {
  if (tier === "mastered") {
    return {
      text: "text-[#137333] dark:text-[#6DD58C]",
      bar: "bg-[#0F9D58] dark:bg-[#34A853]",
      icon: CheckCircle2,
    };
  }
  if (tier === "weak") {
    return {
      text: "text-[#C5221F] dark:text-[#F28B82]",
      bar: "bg-[#D93025] dark:bg-[#F28B82]",
      icon: AlertTriangle,
    };
  }
  if (tier === "practicing") {
    return {
      text: "text-[#B06000] dark:text-[#FDD663]",
      bar: "bg-[#E37400] dark:bg-[#FDD663]",
      icon: Sparkles,
    };
  }
  return {
    text: "text-[#6B7280] dark:text-[#8B949E]",
    bar: "bg-[#CBD5E1] dark:bg-[#334155]",
    icon: BookOpen,
  };
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function StudyTutorView({ onAskAiTutor }: StudyTutorViewProps) {
  const [store, setStore] = useState<TutorProgressStore>(() => {
    const saved = loadStoredJson<TutorProgressStore | null>(TUTOR_STORAGE_KEY, null);
    if (saved && saved.version === 1 && saved.cards && saved.mastery) {
      const lang: TutorDisplayLanguage =
        saved.language === "en" || saved.language === "ta" || saved.language === "tanglish"
          ? saved.language
          : "tanglish";
      return {
        ...saved,
        language: lang,
        reviewLog: Array.isArray(saved.reviewLog) ? saved.reviewLog : [],
        customPacks: Array.isArray(saved.customPacks) ? saved.customPacks : [],
      };
    }
    return createInitialProgressStore("tanglish");
  });

  const speech = useTutorSpeech();
  const [subView, setSubView] = useState<SubView>("home");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [activeChapterId, setActiveChapterId] = useState<string>(
    () => store.lastChapterId || STARTER_SCIENCE_PACK.chapters[0].id,
  );
  const [flashcardQueue, setFlashcardQueue] = useState<TutorFlashcard[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [cardRevealed, setCardRevealed] = useState(false);

  const [quizQuestions, setQuizQuestions] = useState<TutorQuizQuestion[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [lastAttempt, setLastAttempt] = useState<QuizAttemptResult | null>(null);
  const [quizResults, setQuizResults] = useState<QuizAttemptResult[]>([]);

  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceModalMode, setVoiceModalMode] = useState<VoiceStudyMode>("lesson");
  const [dataNotice, setDataNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const dailyGoal = store.dailyGoal ?? 10;
  const speechRate: 0.75 | 1.0 | 1.25 = store.speechRate ?? 1.0;

  useEffect(() => {
    saveStoredJson(TUTOR_STORAGE_KEY, store);
  }, [store]);

  const setSpeechRateFn = speech.setSpeechRate;
  useEffect(() => {
    setSpeechRateFn(speechRate);
  }, [setSpeechRateFn, speechRate]);

  const topRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const scroller = topRef.current?.closest("main");
    if (scroller) scroller.scrollTop = 0;
  }, [subView, activeChapterId]);

  const subViewRef = useRef<SubView>(subView);
  subViewRef.current = subView;
  const stopAllRef = useRef(speech.stopAll);
  stopAllRef.current = speech.stopAll;
  useEffect(() => {
    return registerBackHandler(() => {
      if (subViewRef.current !== "home") {
        stopAllRef.current();
        setSubView("home");
        return true;
      }
      return false;
    });
  }, []);

  const merged = useMemo(
    () => mergeAllCurriculumPacks([STARTER_SCIENCE_PACK, STARTER_MATHS_PACK], store.customPacks),
    [store.customPacks],
  );

  const visibleChapters = useMemo(() => {
    if (subjectFilter === "all") return merged.chapters;
    return merged.chapters.filter((c) => merged.chapterSubjects[c.id] === subjectFilter);
  }, [merged.chapterSubjects, merged.chapters, subjectFilter]);

  const activeChapter: TutorChapter =
    merged.chapters.find((c) => c.id === activeChapterId) ?? merged.chapters[0];
  const chapterFlashcards = useMemo(
    () => merged.flashcards.filter((f) => f.chapterId === activeChapter.id),
    [merged.flashcards, activeChapter.id],
  );
  const chapterQuestions = useMemo(
    () => merged.questions.filter((q) => q.chapterId === activeChapter.id),
    [merged.questions, activeChapter.id],
  );

  const language = store.language;
  const speechLang = getSpeechLanguageForTutor(language);

  const stats = useMemo(() => {
    const now = Date.now();
    const dueCount = merged.flashcards.filter((f) => isCardDue(store.cards[f.id], now)).length;
    const masteredCount = merged.concepts.filter(
      (c) => (store.mastery[c.id]?.pKnown ?? 0) >= MASTERY_THRESHOLD,
    ).length;
    const accuracy = computeOverallQuizAccuracy(store.reviewLog);
    const streak = computeStreakDays(store.reviewLog, now);
    const todayReviews = countTodayReviews(store.reviewLog, now);
    return {
      dueCount,
      masteredCount,
      totalConcepts: merged.concepts.length,
      accuracy,
      streak,
      todayReviews,
    };
  }, [merged.concepts, merged.flashcards, store.cards, store.mastery, store.reviewLog]);

  const weakConcepts = useMemo(
    () =>
      merged.concepts.filter((c) => {
        const m = store.mastery[c.id];
        return m && m.attempts > 0 && getMasteryTier(m) === "weak";
      }),
    [merged.concepts, store.mastery],
  );

  const setLanguage = (next: TutorDisplayLanguage) => {
    setStore((prev) => ({ ...prev, language: next }));
  };

  const setDailyGoal = (goal: number) => {
    setStore((prev) => ({ ...prev, dailyGoal: goal }));
  };

  const setVoiceSpeed = (rate: 0.75 | 1.0 | 1.25) => {
    speech.setSpeechRate(rate);
    setStore((prev) => ({ ...prev, speechRate: rate }));
  };

  const handleOpenChapter = (chapterId: string) => {
    speech.stopAll();
    setActiveChapterId(chapterId);
    setStore((prev) => ({ ...prev, lastChapterId: chapterId }));
    setSubView("lesson");
  };

  const handleRateFlashcard = (card: TutorFlashcard, rating: FsrsRating) => {
    const now = Date.now();
    setStore((prev) => {
      const nextCard = scheduleFsrsCard(prev.cards[card.id], rating, now, card.id);
      const nextMastery = nudgeMasteryFromFlashcard(
        prev.mastery[card.conceptId],
        card.conceptId,
        rating,
        now,
      );
      return {
        ...prev,
        cards: { ...prev.cards, [card.id]: nextCard },
        mastery: { ...prev.mastery, [card.conceptId]: nextMastery },
        reviewLog: [
          ...prev.reviewLog.slice(-499),
          {
            id: `fc-${now}-${Math.random().toString(36).slice(2, 6)}`,
            kind: "flashcard",
            itemId: card.id,
            conceptId: card.conceptId,
            chapterId: card.chapterId,
            correct: rating >= 3,
            rating,
            timestamp: now,
          },
        ],
      };
    });
  };

  const handleSubmitQuizAnswer = (
    question: TutorQuizQuestion,
    optionIndex: number,
  ): QuizAttemptResult => {
    const now = Date.now();
    const correct = optionIndex === question.correctIndex;
    const prevState: ConceptMasteryState | undefined = store.mastery[question.conceptId];
    const nextState = updateConceptMastery(prevState, question.conceptId, correct, now);
    const result: QuizAttemptResult = {
      questionId: question.id,
      conceptId: question.conceptId,
      chapterId: question.chapterId,
      selectedIndex: optionIndex,
      correct,
      prevPKnown: prevState?.pKnown ?? 0.22,
      nextPKnown: nextState.pKnown,
      timestamp: now,
    };

    setStore((prev) => ({
      ...prev,
      mastery: {
        ...prev.mastery,
        [question.conceptId]: updateConceptMastery(
          prev.mastery[question.conceptId],
          question.conceptId,
          correct,
          now,
        ),
      },
      reviewLog: [
        ...prev.reviewLog.slice(-499),
        {
          id: `qz-${now}-${Math.random().toString(36).slice(2, 6)}`,
          kind: "quiz",
          itemId: question.id,
          conceptId: question.conceptId,
          chapterId: question.chapterId,
          correct,
          timestamp: now,
        },
      ],
    }));

    return result;
  };

  const startFlashcardSession = (chapterId?: string) => {
    speech.stopAll();
    const pool = chapterId
      ? merged.flashcards.filter((f) => f.chapterId === chapterId)
      : merged.flashcards;
    const queue = buildDailyReviewQueue(pool, store.cards, store.mastery, Date.now(), 10, 16);
    setFlashcardQueue(queue);
    setCardIdx(0);
    setCardRevealed(false);
    if (chapterId) setActiveChapterId(chapterId);
    setSubView("flashcards");
  };

  const startQuizSession = (opts?: { chapterId?: string; focusConceptIds?: string[] }) => {
    speech.stopAll();
    const built = buildAdaptiveQuiz(merged.questions, merged.concepts, store.mastery, {
      chapterId: opts?.chapterId,
      focusConceptIds: opts?.focusConceptIds,
      maxQuestions: opts?.chapterId ? 6 : 6,
    });
    setQuizQuestions(built);
    setQuizIdx(0);
    setSelectedOption(null);
    setLastAttempt(null);
    setQuizResults([]);
    if (opts?.chapterId) setActiveChapterId(opts.chapterId);
    setSubView("quiz");
  };

  const startDiagnosticSession = () => {
    speech.stopAll();
    const built = buildPlacementDiagnosticQuiz(merged.chapters, merged.questions, 4);
    if (built.length === 0) return;
    setQuizQuestions(built);
    setQuizIdx(0);
    setSelectedOption(null);
    setLastAttempt(null);
    setQuizResults([]);
    setSubView("quiz");
  };

  const openVoiceStudy = (mode: VoiceStudyMode, chapterId?: string) => {
    if (chapterId) setActiveChapterId(chapterId);
    setVoiceModalMode(mode);
    setVoiceModalOpen(true);
  };

  const handleAskTutorForConcept = (concept: ScienceConcept, customQuestion?: string) => {
    const ch = merged.chapters.find((c) => c.id === concept.chapterId) ?? activeChapter;
    onAskAiTutor({
      id: Date.now(),
      language: speechLang,
      preferTanglish: language === "tanglish",
      chapterTitle: ch.title.en,
      conceptTitle: language === "en" ? concept.title.en : `${concept.title.ta} (${concept.title.en})`,
      snippet: `${concept.summary.en} | ${concept.summary.ta} | Example: ${concept.analogy.en}`,
      question:
        customQuestion ??
        (language === "en"
          ? `Explain "${concept.title.en}" with one simple everyday example and ask me one follow-up check question.`
          : `"${concept.title.en}" (${concept.title.ta}) concept-ai romba simple-a oru veetu example oda solli, enaku oru short check question kelu.`),
    });
  };

  const handleExportBackup = () => {
    downloadTextFile(
      "indic-tutor-progress-backup.json",
      createProgressBackupJson(store),
      "application/json",
    );
    setDataNotice({ kind: "ok", text: "Progress backup exported locally." });
  };

  const handleExportAnki = () => {
    const csv = exportFlashcardsToAnkiCsv(merged.flashcards, language);
    downloadTextFile("indic-tutor-flashcards-anki.csv", csv, "text/csv;charset=utf-8");
    setDataNotice({
      kind: "ok",
      text: `Exported ${merged.flashcards.length} flashcards for AnkiDroid import.`,
    });
  };

  const handleShareProgressReport = async () => {
    const report = buildShareableProgressReport({
      language,
      concepts: merged.concepts,
      mastery: store.mastery,
      reviewLog: store.reviewLog,
      dailyGoal,
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        setDataNotice({
          kind: "ok",
          text: "Progress report copied — paste directly into WhatsApp or SMS for parents/teachers.",
        });
        return;
      }
    } catch {
      // Fallback to text download if clipboard permission is unavailable
    }
    downloadTextFile("indic-tutor-progress-report.txt", report, "text/plain;charset=utf-8");
    setDataNotice({
      kind: "ok",
      text: "Progress report saved as a text file ready to share.",
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const backupCheck = parseProgressBackupJson(text);
      if (backupCheck.ok) {
        setStore(backupCheck.store);
        setDataNotice({ kind: "ok", text: "Study progress backup restored." });
        return;
      }
      const parsed = JSON.parse(text) as unknown;
      const packCheck = validateCurriculumPack(parsed);
      if (packCheck.ok) {
        setStore((prev) => {
          const rest = prev.customPacks.filter((p) => p.id !== packCheck.pack.id);
          return { ...prev, customPacks: [...rest, packCheck.pack] };
        });
        setDataNotice({
          kind: "ok",
          text: `Added pack "${packCheck.pack.title?.en || packCheck.pack.id}" (${packCheck.pack.chapters.length} chapters).`,
        });
        return;
      }
      setDataNotice({ kind: "err", text: packCheck.error });
    } catch {
      setDataNotice({ kind: "err", text: "Could not read file — please select a valid JSON backup or curriculum pack." });
    }
  };

  const handleResetTutorData = () => {
    speech.stopAll();
    const fresh = createInitialProgressStore(language);
    fresh.dailyGoal = dailyGoal;
    fresh.speechRate = speechRate;
    setStore(fresh);
    setSubView("home");
    setConfirmReset(false);
    setDataNotice({ kind: "ok", text: "Study progress cleared." });
  };

  // Language switcher used across subviews
  const languageToggle = (
    <div
      className="inline-flex shrink-0 items-center rounded-lg bg-[#EBEEF3] p-1 dark:bg-[#1B222E]"
      role="tablist"
      aria-label="Study language"
    >
      {(
        [
          { id: "tanglish", label: "Tanglish" },
          { id: "ta", label: "தமிழ்" },
          { id: "en", label: "English" },
        ] as Array<{ id: TutorDisplayLanguage; label: string }>
      ).map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="tab"
          aria-selected={language === opt.id}
          onClick={() => setLanguage(opt.id)}
          className={`min-h-[34px] rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
            language === opt.id
              ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
              : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  // Quiz summary breakdown memo
  const quizSummary = useMemo(
    () => analyzeQuizPerformance(quizResults, merged.concepts, store.mastery),
    [merged.concepts, quizResults, store.mastery],
  );

  const currentCard = flashcardQueue[cardIdx];
  const currentCardIntervals = useMemo(
    () => (currentCard ? previewFsrsIntervals(store.cards[currentCard.id], currentCard.id) : null),
    [currentCard, store.cards],
  );

  const currentQuestion = quizQuestions[quizIdx];

  return (
    <div ref={topRef} className="mx-auto max-w-[1180px] space-y-6 px-4 py-5 sm:px-8 sm:py-7">
      {/* Top Contextual Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {subView !== "home" && (
            <button
              type="button"
              onClick={() => {
                speech.stopAll();
                setSubView("home");
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#141922] dark:text-[#E6EDF3] dark:hover:bg-[#1B222E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Chapters</span>
            </button>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-semibold text-[#111827] sm:text-xl dark:text-[#F8FAFC]">
              {subView === "home"
                ? language === "en"
                  ? "Voice-First Study Tutor"
                  : language === "ta"
                    ? "குரல்வழிப் படிப்பு ஆசிரியர்"
                    : "Voice-First Study Tutor · Tanglish"
                : subView === "lesson"
                  ? getLocalizedText(activeChapter.title, language)
                  : subView === "flashcards"
                    ? language === "en"
                      ? "Smart Flashcards (FSRS)"
                      : "Smart Flashcards · FSRS"
                    : subView === "quiz"
                      ? language === "en"
                        ? "Adaptive Quiz"
                        : "Adaptive Quiz · BKT"
                      : language === "en"
                        ? "Performance Analysis"
                        : "Understanding Summary"}
            </h1>
            <p className="text-xs text-[#6B7280] dark:text-[#8B949E]">
              Class 6–8 · {merged.subjects.join(" & ")} · Offline-first
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {languageToggle}
          {subView !== "home" && (
            <button
              type="button"
              onClick={() =>
                openVoiceStudy(
                  subView === "flashcards" ? "flashcards" : subView === "quiz" ? "quiz" : "lesson",
                  activeChapter.id,
                )
              }
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1A73E8] px-3.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#1557B0]"
            >
              <Headphones className="h-4 w-4" />
              <span>Voice Study</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline speech status alert */}
      {speech.voiceError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F3D19C] bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E] dark:border-[#5C4419] dark:bg-[#231B0E] dark:text-[#FCD34D]">
          <span>{speech.voiceError}</span>
          {language !== "en" && !speech.piperReady && (
            <button
              type="button"
              disabled={speech.piperDownloading}
              onClick={() => void speech.downloadPiperVoice()}
              className="rounded-md bg-[#1A73E8] px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-60"
            >
              {speech.piperDownloading
                ? `Downloading… ${Math.round(speech.piperDownloadProgress * 100)}%`
                : "Get Tamil Voice (61 MB)"}
            </button>
          )}
        </div>
      )}

      {/* ==================== HOME & MASTERY MAP ==================== */}
      {subView === "home" && (
        <div className="space-y-6">
          {/* Primary Action & Metrics Panel */}
          <section className="overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white dark:border-[#242B37] dark:bg-[#141922]">
            <div className="grid items-center gap-5 p-5 sm:p-7 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-8">
                <p className="text-xs font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                  {language === "tanglish"
                    ? "Tamil explanation + English exam terms · Speak or tap"
                    : language === "ta"
                      ? "எளிய தமிழ் விளக்கம் · குரல் மற்றும் பயிற்சி"
                      : "Speak in Tamil, Tanglish, or English · Class 6–8 Science & Maths"}
                </p>
                <h2 className="font-display text-[clamp(1.45rem,2.4vw,2rem)] leading-tight font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {language === "en"
                    ? "Learn by speaking, recall with flashcards, close your gaps"
                    : language === "ta"
                      ? "பேசிப் பழகுங்கள், நினைவு அட்டைகளுடன் திருப்பிப் பாருங்கள்"
                      : "Pesi padikalam — speak naturally in Tanglish, master Science & Maths"}
                </h2>
                <p className="max-w-2xl text-[14px] leading-relaxed text-[#4B5563] dark:text-[#A3B0C2]">
                  {language === "tanglish"
                    ? "No internet needed after voice pack setup. Every flashcard schedules with FSRS and every quiz pinpoints the exact mistake in Tamil & English."
                    : language === "ta"
                      ? "ஒவ்வொரு ஃப்ளாஷ்கார்டும் FSRS முறையில் மீண்டும் நினைவூட்டும்; ஒவ்வொரு வினாடி வினாவும் புரியாத கருத்துகளைக் கண்டுபிடித்து விளக்கும்."
                      : "Smart FSRS flashcards bring back ideas right before you forget. Adaptive quizzes diagnose misconceptions and update your concept mastery live."}
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => openVoiceStudy("lesson", activeChapter.id)}
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-4 text-[13.5px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#1557B0] sm:col-span-1"
                  >
                    <Headphones className="h-4 w-4 shrink-0" />
                    <span>Start Voice Study</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startFlashcardSession()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] whitespace-nowrap transition-colors hover:bg-[#F9FAFB] sm:px-3.5 sm:text-[13.5px] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:bg-[#222B3A]"
                  >
                    <Layers className="h-4 w-4 shrink-0" />
                    <span>Review ({stats.dueCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startQuizSession()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] whitespace-nowrap transition-colors hover:bg-[#F9FAFB] sm:px-3.5 sm:text-[13.5px] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:bg-[#222B3A]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>Adaptive Quiz</span>
                  </button>
                  <button
                    type="button"
                    onClick={startDiagnosticSession}
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] whitespace-nowrap transition-colors hover:bg-[#F9FAFB] sm:col-span-1 sm:px-3.5 sm:text-[13.5px] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:bg-[#222B3A]"
                  >
                    <Compass className="h-4 w-4 shrink-0 text-[#1A73E8] dark:text-[#7BB4FF]" />
                    <span>Quick Check</span>
                  </button>
                </div>
              </div>

              {/* Offline Voice readiness compact card */}
              <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-4 lg:col-span-4 dark:border-[#242B37] dark:bg-[#0F141D]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      Offline Tamil Voice (Piper)
                    </p>
                    <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8B949E]">
                      {speech.piperReady
                        ? "Downloaded and ready — works with zero internet."
                        : "Optional 61 MB download for clear Tamil voice on any phone."}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${
                      speech.piperReady
                        ? "text-[#137333] dark:text-[#6DD58C]"
                        : "text-[#6B7280] dark:text-[#8B949E]"
                    }`}
                  >
                    {speech.piperReady ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ready
                      </>
                    ) : (
                      "Device TTS"
                    )}
                  </span>
                </div>
                {!speech.piperReady && (
                  <button
                    type="button"
                    disabled={speech.piperDownloading}
                    onClick={() => void speech.downloadPiperVoice()}
                    className="mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#1A73E8] hover:bg-[#F1F5FF] disabled:opacity-60 dark:border-[#303948] dark:bg-[#141922] dark:text-[#7BB4FF] dark:hover:bg-[#1B222E]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>
                      {speech.piperDownloading
                        ? `Downloading Tamil voice… ${Math.round(speech.piperDownloadProgress * 100)}%`
                        : "Download Tamil Voice (61 MB)"}
                    </span>
                  </button>
                )}

                {/* Adjustable Voice Speed */}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E4E7EC] pt-3 dark:border-[#242B37]">
                  <span className="text-xs font-medium text-[#4B5563] dark:text-[#9AA5B4]">
                    Voice speed
                  </span>
                  <div
                    className="inline-flex items-center rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1B222E]"
                    role="group"
                    aria-label="Voice speed"
                  >
                    {(
                      [
                        { value: 0.75, label: "0.75×" },
                        { value: 1.0, label: "1×" },
                        { value: 1.25, label: "1.25×" },
                      ] as Array<{ value: 0.75 | 1.0 | 1.25; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={speechRate === opt.value}
                        onClick={() => setVoiceSpeed(opt.value)}
                        className={`min-h-[30px] rounded-md px-2.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                          speechRate === opt.value
                            ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                            : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 KPI Strip */}
            <div className="grid grid-cols-2 border-t border-[#E4E7EC] bg-[#FAFBFC] sm:grid-cols-4 dark:border-[#242B37] dark:bg-[#11161E]">
              <div className="border-r border-b border-[#E4E7EC] px-5 py-3.5 sm:border-b-0 sm:px-6 dark:border-[#242B37]">
                <div className="font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                  {stats.dueCount}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Due cards</div>
              </div>
              <div className="border-b border-[#E4E7EC] px-5 py-3.5 sm:border-r sm:border-b-0 sm:px-6 dark:border-[#242B37]">
                <div className="font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                  {stats.masteredCount}/{stats.totalConcepts}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Mastered concepts</div>
              </div>
              <div className="border-r border-[#E4E7EC] px-5 py-3.5 sm:px-6 dark:border-[#242B37]">
                <div className="font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                  {stats.accuracy === null ? "—" : `${stats.accuracy}%`}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Quiz accuracy</div>
              </div>
              <div className="px-5 py-3.5 sm:px-6">
                <div className="font-mono text-lg font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                  {stats.streak} {stats.streak === 1 ? "day" : "days"}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#8B949E]">Study streak</div>
              </div>
            </div>

            {/* Daily Study Goal Row */}
            <div className="flex flex-col gap-2.5 border-t border-[#E4E7EC] bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-[#242B37] dark:bg-[#141922]">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                    Today&apos;s goal
                    {stats.todayReviews >= dailyGoal && (
                      <span className="ml-2 inline-flex items-center gap-1 font-medium text-[#137333] dark:text-[#6DD58C]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </span>
                    )}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                    {stats.todayReviews}/{dailyGoal} reviews
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#1E2633]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      stats.todayReviews >= dailyGoal
                        ? "bg-[#0F9D58] dark:bg-[#34A853]"
                        : "bg-[#1A73E8] dark:bg-[#5EA2FF]"
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((stats.todayReviews / dailyGoal) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div
                className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-[#EBEEF3] p-0.5 sm:self-center dark:bg-[#1B222E]"
                role="group"
                aria-label="Daily review goal"
              >
                {[5, 10, 20].map((target) => (
                  <button
                    key={target}
                    type="button"
                    aria-pressed={dailyGoal === target}
                    onClick={() => setDailyGoal(target)}
                    className={`min-h-[30px] rounded-md px-2.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                      dailyGoal === target
                        ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                        : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                    }`}
                  >
                    {target}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Weak spot focus callout (only when BKT detects real weak concepts) */}
          {weakConcepts.length > 0 && (
            <section className="flex flex-col justify-between gap-3 rounded-xl border border-[#F3D19C] bg-[#FFFBEB] p-4 sm:flex-row sm:items-center dark:border-[#5C4419] dark:bg-[#231B0E]">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-[#FCD34D]" />
                <div>
                  <p className="text-sm font-semibold text-[#78350F] dark:text-[#FDE68A]">
                    {weakConcepts.length}{" "}
                    {weakConcepts.length === 1 ? "concept needs" : "concepts need"} practice
                  </p>
                  <p className="text-xs text-[#92400E] dark:text-[#FCD34D]/90">
                    {weakConcepts
                      .slice(0, 3)
                      .map((c) => getLocalizedText(c.title, language))
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startQuizSession({ focusConceptIds: weakConcepts.map((c) => c.id) })}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-[#B45309] px-3.5 text-xs font-semibold text-white hover:bg-[#92400E] dark:bg-[#D97706]"
              >
                <span>Practice Weak Spots</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </section>
          )}

          {/* Chapters Grid */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Chapters ({visibleChapters.length})
                </h2>
                <div
                  className="inline-flex items-center rounded-lg bg-[#EBEEF3] p-0.5 dark:bg-[#1B222E]"
                  role="tablist"
                  aria-label="Filter chapters by subject"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={subjectFilter === "all"}
                    onClick={() => setSubjectFilter("all")}
                    className={`min-h-[30px] rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      subjectFilter === "all"
                        ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                        : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                    }`}
                  >
                    All ({merged.chapters.length})
                  </button>
                  {merged.subjects.map((subj) => {
                    const count = merged.chapters.filter((c) => merged.chapterSubjects[c.id] === subj).length;
                    return (
                      <button
                        key={subj}
                        type="button"
                        role="tab"
                        aria-selected={subjectFilter === subj}
                        onClick={() => setSubjectFilter(subj)}
                        className={`min-h-[30px] rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          subjectFilter === subj
                            ? "bg-white text-[#111827] shadow-sm dark:bg-[#0D1117] dark:text-[#F8FAFC]"
                            : "text-[#4B5563] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:text-[#F8FAFC]"
                        }`}
                      >
                        {subj} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
              <span className="text-xs text-[#6B7280] dark:text-[#8B949E]">
                Tap any chapter to listen & learn
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {visibleChapters.map((chapter) => {
                const pct = getChapterMasteryPercent(chapter, store.mastery);
                const subjectName = merged.chapterSubjects[chapter.id] || "Science";
                const missingPrereqs = getMissingPrerequisiteConcepts(
                  chapter,
                  merged.concepts,
                  store.mastery,
                );
                const cardsCount = merged.flashcards.filter((f) => f.chapterId === chapter.id).length;
                const qCount = merged.questions.filter((q) => q.chapterId === chapter.id).length;

                return (
                  <article
                    key={chapter.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E4E7EC] bg-white p-5 transition-colors hover:border-[#1A73E8]/50 dark:border-[#242B37] dark:bg-[#141922] dark:hover:border-[#5EA2FF]/45"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#8B949E]">
                        <span>
                          {subjectName} · Ch {chapter.order} · {chapter.gradeLabel} · {chapter.estimatedMinutes} min
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#111827] dark:text-[#F8FAFC]">
                          {pct}%
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-[17px] font-semibold text-[#111827] dark:text-[#F8FAFC]">
                        {getLocalizedText(chapter.title, language)}
                      </h3>
                      {language === "tanglish" && (
                        <p className="mt-0.5 text-xs font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                          {chapter.title.en}
                        </p>
                      )}
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4B5563] dark:text-[#9AA5B4]">
                        {getLocalizedText(chapter.shortDesc, language)}
                      </p>

                      {/* Hairline mastery progress bar */}
                      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#1E2633]">
                        <div
                          className="h-full rounded-full bg-[#1A73E8] transition-all duration-300 dark:bg-[#5EA2FF]"
                          style={{ width: `${Math.max(pct, 2)}%` }}
                        />
                      </div>

                      {missingPrereqs.length > 0 && (
                        <p className="mt-2 text-xs text-[#B06000] dark:text-[#FDD663]">
                          Suggested review first:{" "}
                          {missingPrereqs
                            .slice(0, 2)
                            .map((p) => getLocalizedText(p.title, language))
                            .join(", ")}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F2F5] pt-3.5 dark:border-[#222936]">
                      <span className="text-xs text-[#6B7280] dark:text-[#8B949E]">
                        {chapter.concepts.length} concepts · {cardsCount} cards · {qCount} quiz Qs
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openVoiceStudy("lesson", chapter.id)}
                          aria-label={`Start voice lesson for ${chapter.title.en}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                        >
                          <Headphones className="h-3.5 w-3.5 text-[#1A73E8] dark:text-[#7BB4FF]" />
                          <span>Voice</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenChapter(chapter.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#1A73E8] px-3 text-xs font-medium text-white hover:bg-[#1557B0]"
                        >
                          <span>Study</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Local Backup, Pack Import & Anki Export */}
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-4 sm:p-5 dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Local Backup, Curriculum Packs & Anki Export
                </h3>
                <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8B949E]">
                  All progress stays privately on this device. Export CSV to AnkiDroid or load new subject packs offline.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <button
                  type="button"
                  onClick={() => void handleShareProgressReport()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium whitespace-nowrap text-[#1A73E8] hover:bg-[#F1F5FF] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#7BB4FF]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share Report</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportAnki}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium whitespace-nowrap text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Anki CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium whitespace-nowrap text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Backup</span>
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium whitespace-nowrap text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleImportFile(e)}
                  className="hidden"
                />
                {confirmReset ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleResetTutorData}
                      className="min-h-[38px] rounded-lg bg-[#D93025] px-3 text-xs font-medium text-white whitespace-nowrap"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[38px] rounded-lg border border-[#D0D5DD] px-2.5 text-xs text-[#4B5563] whitespace-nowrap dark:border-[#303948] dark:text-[#9AA5B4]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap text-[#C5221F] hover:bg-[#FEF2F2] dark:text-[#F28B82] dark:hover:bg-[#2B1416]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
            {dataNotice && (
              <p
                className={`mt-2.5 text-xs font-medium ${
                  dataNotice.kind === "ok"
                    ? "text-[#137333] dark:text-[#6DD58C]"
                    : "text-[#C5221F] dark:text-[#F28B82]"
                }`}
              >
                {dataNotice.text}
              </p>
            )}
          </section>
        </div>
      )}

      {/* ==================== LESSON SNAPSHOT ==================== */}
      {subView === "lesson" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E7EC] bg-white p-4 sm:p-5 dark:border-[#242B37] dark:bg-[#141922]">
            <div className="min-w-0">
              <p className="text-xs text-[#6B7280] dark:text-[#8B949E]">
                Ch {activeChapter.order} · {activeChapter.gradeLabel} ·{" "}
                {getChapterMasteryPercent(activeChapter, store.mastery)}% mastered
              </p>
              <p className="mt-1 text-sm text-[#374151] dark:text-[#C9D1D9]">
                {getLocalizedText(activeChapter.shortDesc, language)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openVoiceStudy("lesson", activeChapter.id)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 text-xs font-semibold text-white hover:bg-[#1557B0]"
              >
                <Headphones className="h-4 w-4" />
                <span>Start Voice Lesson</span>
              </button>
              <button
                type="button"
                onClick={() => startFlashcardSession(activeChapter.id)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3.5 text-xs font-medium text-[#344054] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
              >
                <Layers className="h-4 w-4" />
                <span>Flashcards ({chapterFlashcards.length})</span>
              </button>
              <button
                type="button"
                onClick={() => startQuizSession({ chapterId: activeChapter.id })}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3.5 text-xs font-medium text-[#344054] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Chapter Quiz ({chapterQuestions.length})</span>
              </button>
            </div>
          </div>

          <InteractiveConceptLab chapterId={activeChapter.id} language={language} />

          <div className="grid gap-4 lg:grid-cols-2">
            {activeChapter.concepts.map((concept, idx) => {
              const mState = store.mastery[concept.id];
              const tier = getMasteryTier(mState);
              const tone = getMasteryTone(tier);
              const Icon = tone.icon;
              const pct = Math.round((mState?.pKnown ?? 0.22) * 100);
              const secondarySummary = getSecondaryExamText(concept.summary, language);

              return (
                <article
                  key={concept.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E4E7EC] bg-white p-5 dark:border-[#242B37] dark:bg-[#141922]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#8B949E]">
                        Concept {idx + 1} · {pct}%
                      </span>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${tone.text}`}>
                        <Icon className="h-3.5 w-3.5" />
                        <span>{getMasteryLabel(tier, language)}</span>
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {getLocalizedText(concept.title, language)}
                    </h3>
                    {language === "tanglish" && (
                      <p className="mt-0.5 text-xs font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                        {concept.title.en} · {concept.title.ta}
                      </p>
                    )}

                    <p className="mt-2.5 text-[14px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                      {getLocalizedText(concept.summary, language)}
                    </p>
                    {secondarySummary && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280] dark:text-[#9AA5B4]">
                        Exam term note: {secondarySummary}
                      </p>
                    )}

                    <div className="mt-3 rounded-lg bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#374151] dark:bg-[#0F141D] dark:text-[#CBD5E1]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#B06000] dark:text-[#FDD663]">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Everyday analogy:
                      </span>{" "}
                      {getLocalizedText(concept.analogy, language)}
                    </div>

                    <p className="mt-2.5 text-xs text-[#6B7280] dark:text-[#8B949E]">
                      Key term:{" "}
                      <span className="font-medium text-[#111827] dark:text-[#E6EDF3]">
                        {getLocalizedText(concept.keyTerm, language)}
                      </span>
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F0F2F5] pt-3 dark:border-[#222936]">
                    <button
                      type="button"
                      onClick={() =>
                        void speech.speak(
                          `${getLocalizedText(concept.title, language)}. ${getLocalizedText(concept.summary, language)}. ${getLocalizedText(concept.analogy, language)}`,
                          speechLang,
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#1A73E8] dark:text-[#7BB4FF]" />
                      <span>Listen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAskTutorForConcept(concept)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Ask Voice Tutor</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== FSRS FLASHCARD SESSION ==================== */}
      {subView === "flashcards" && (
        <div className="mx-auto max-w-2xl space-y-5">
          {flashcardQueue.length === 0 || cardIdx >= flashcardQueue.length ? (
            <div className="rounded-2xl border border-[#E4E7EC] bg-white p-8 text-center dark:border-[#242B37] dark:bg-[#141922]">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F9D58] dark:text-[#6DD58C]" />
              <h2 className="mt-3 font-display text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
                {flashcardQueue.length === 0 ? "All caught up for now!" : "Review session complete!"}
              </h2>
              <p className="mt-1.5 text-sm text-[#6B7280] dark:text-[#8B949E]">
                Powered by official FSRS-6 (ts-fsrs) so you review each concept right before you forget it.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startQuizSession({ chapterId: activeChapter.id })}
                  className="min-h-[44px] rounded-lg bg-[#1A73E8] px-5 text-sm font-medium text-white hover:bg-[#1557B0]"
                >
                  Take Adaptive Quiz
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardQueue(chapterFlashcards);
                    setCardIdx(0);
                    setCardRevealed(false);
                  }}
                  className="min-h-[44px] rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
                >
                  Practice All Cards Again
                </button>
              </div>
            </div>
          ) : (
            currentCard && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#8B949E]">
                  <span className="font-mono tabular-nums">
                    Card {cardIdx + 1} of {flashcardQueue.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => openVoiceStudy("flashcards", currentCard.chapterId)}
                    className="inline-flex items-center gap-1.5 font-medium text-[#1A73E8] hover:underline dark:text-[#7BB4FF]"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    <span>Hands-free Voice Cards</span>
                  </button>
                </div>

                {/* Progress hairline */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#1E2633]">
                  <div
                    className="h-full bg-[#1A73E8] transition-all"
                    style={{ width: `${((cardIdx + (cardRevealed ? 0.5 : 0)) / flashcardQueue.length) * 100}%` }}
                  />
                </div>

                <div className="min-h-[260px] rounded-2xl border border-[#E4E7EC] bg-white p-6 sm:p-8 dark:border-[#242B37] dark:bg-[#141922]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#6B7280] dark:text-[#8B949E]">
                      {cardRevealed ? "Answer" : "Recall Prompt"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void speech.speak(
                          cardRevealed
                            ? `${getLocalizedText(currentCard.back, language)}. ${getLocalizedText(currentCard.example, language)}`
                            : getLocalizedText(currentCard.front, language),
                          speechLang,
                        )
                      }
                      aria-label="Read flashcard aloud"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] px-2.5 text-xs font-medium text-[#344054] dark:border-[#303948] dark:text-[#E6EDF3]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#1A73E8] dark:text-[#7BB4FF]" />
                      <span>Listen</span>
                    </button>
                  </div>

                  <p className="mt-5 font-display text-xl leading-snug font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {getLocalizedText(currentCard.front, language)}
                  </p>
                  {language === "tanglish" && (
                    <p className="mt-1.5 text-xs font-medium text-[#1A73E8] dark:text-[#7BB4FF]">
                      {currentCard.front.en}
                    </p>
                  )}

                  {cardRevealed && (
                    <div className="mt-6 space-y-3 border-t border-[#E4E7EC] pt-5 dark:border-[#242B37]">
                      <p className="text-[15px] leading-relaxed text-[#111827] dark:text-[#E6EDF3]">
                        {getLocalizedText(currentCard.back, language)}
                      </p>
                      {language === "tanglish" && (
                        <p className="text-xs text-[#6B7280] dark:text-[#9AA5B4]">
                          Exam term: {currentCard.back.en}
                        </p>
                      )}
                      <div className="rounded-lg bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#374151] dark:bg-[#0F141D] dark:text-[#CBD5E1]">
                        <span className="font-semibold text-[#B06000] dark:text-[#FDD663]">
                          Example ·{" "}
                        </span>
                        {getLocalizedText(currentCard.example, language)}
                      </div>
                    </div>
                  )}
                </div>

                {!cardRevealed ? (
                  <button
                    type="button"
                    onClick={() => setCardRevealed(true)}
                    className="min-h-[48px] w-full rounded-xl bg-[#1A73E8] text-sm font-semibold text-white transition-colors hover:bg-[#1557B0]"
                  >
                    Show Answer
                  </button>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        { rating: 1 as FsrsRating, label: "Again", sub: "திரும்ப", cls: "border-[#F5C2C0] bg-[#FEF2F2] text-[#C5221F] hover:bg-[#FEE2E2] dark:border-[#5C2424] dark:bg-[#2B1416] dark:text-[#F28B82]" },
                        { rating: 2 as FsrsRating, label: "Hard", sub: "கடினம்", cls: "border-[#F3D19C] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] dark:border-[#5C4419] dark:bg-[#231B0E] dark:text-[#FCD34D]" },
                        { rating: 3 as FsrsRating, label: "Good", sub: "நல்லது", cls: "border-[#C2DAFF] bg-[#E8F0FE] text-[#1A73E8] hover:bg-[#DCE8FD] dark:border-[#24437A] dark:bg-[#16233B] dark:text-[#7BB4FF]" },
                        { rating: 4 as FsrsRating, label: "Easy", sub: "எளிது", cls: "border-[#B7DFC2] bg-[#E6F4EA] text-[#137333] hover:bg-[#D5ECDC] dark:border-[#1E462C] dark:bg-[#12261A] dark:text-[#6DD58C]" },
                      ]
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => {
                          handleRateFlashcard(currentCard, btn.rating);
                          setCardRevealed(false);
                          setCardIdx((i) => i + 1);
                        }}
                        className={`min-h-[54px] rounded-xl border px-2 py-2 text-center transition-colors ${btn.cls}`}
                      >
                        <span className="block text-xs font-semibold">{btn.label}</span>
                        <span className="block font-mono text-[11px] tabular-nums opacity-85">
                          {currentCardIntervals ? currentCardIntervals[btn.rating] : "—"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* ==================== ADAPTIVE QUIZ ==================== */}
      {subView === "quiz" && currentQuestion && (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#8B949E]">
            <span className="font-mono tabular-nums">
              Question {quizIdx + 1} of {quizQuestions.length} · Difficulty {currentQuestion.difficulty}/3
            </span>
            <button
              type="button"
              onClick={() => openVoiceStudy("quiz", currentQuestion.chapterId)}
              className="inline-flex items-center gap-1.5 font-medium text-[#1A73E8] hover:underline dark:text-[#7BB4FF]"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Voice Quiz Mode</span>
            </button>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#1E2633]">
            <div
              className="h-full bg-[#1A73E8] transition-all"
              style={{ width: `${((quizIdx + (lastAttempt ? 1 : 0)) / quizQuestions.length) * 100}%` }}
            />
          </div>

          <section className="rounded-2xl border border-[#E4E7EC] bg-white p-5 sm:p-7 dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-lg leading-snug font-semibold text-[#111827] dark:text-[#F8FAFC]">
                {getLocalizedText(currentQuestion.question, language)}
              </h2>
              <button
                type="button"
                aria-label="Read question aloud"
                onClick={() => {
                  const opts = currentQuestion.options
                    .map((o, i) => `${OPTION_LETTERS[i]}: ${getLocalizedText(o.label, language)}`)
                    .join(". ");
                  void speech.speak(
                    `${getLocalizedText(currentQuestion.question, language)}. ${opts}`,
                    speechLang,
                  );
                }}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D0D5DD] text-[#1A73E8] dark:border-[#303948] dark:text-[#7BB4FF]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            {language === "tanglish" && (
              <p className="mt-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9AA5B4]">
                {currentQuestion.question.en}
              </p>
            )}

            <div className="mt-5 grid gap-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                let cls =
                  "border-[#D0D5DD] bg-white text-[#111827] hover:border-[#1A73E8]/60 hover:bg-[#F8FAFC] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3] dark:hover:border-[#5EA2FF]/50";
                if (lastAttempt) {
                  if (isCorrect) {
                    cls =
                      "border-[#0F9D58] bg-[#E6F4EA] text-[#137333] dark:border-[#34A853] dark:bg-[#12261A] dark:text-[#6DD58C]";
                  } else if (isSelected) {
                    cls =
                      "border-[#D93025] bg-[#FEF2F2] text-[#C5221F] dark:border-[#F28B82] dark:bg-[#2B1416] dark:text-[#F28B82]";
                  } else {
                    cls =
                      "border-[#E4E7EC] bg-[#F8FAFC] text-[#6B7280] dark:border-[#242B37] dark:bg-[#11161E] dark:text-[#7D8590]";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(lastAttempt)}
                    onClick={() => {
                      const res = handleSubmitQuizAnswer(currentQuestion, idx);
                      setSelectedOption(idx);
                      setLastAttempt(res);
                      setQuizResults((prev) => [...prev, res]);
                    }}
                    className={`flex min-h-[52px] items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${cls}`}
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-black/5 font-mono text-xs font-semibold dark:bg-white/10">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="flex-1 text-sm font-medium leading-snug">
                      {getLocalizedText(opt.label, language)}
                      {language === "tanglish" && (
                        <span className="block text-xs font-normal opacity-80">{opt.label.en}</span>
                      )}
                    </span>
                    {lastAttempt && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                    {lastAttempt && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {lastAttempt && (
              <div className="mt-5 space-y-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-4 dark:border-[#242B37] dark:bg-[#0F141D]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span
                    className={
                      lastAttempt.correct
                        ? "text-[#137333] dark:text-[#6DD58C]"
                        : "text-[#C5221F] dark:text-[#F28B82]"
                    }
                  >
                    {lastAttempt.correct ? "Correct — mastery increased" : "Not quite — review misconception"}
                  </span>
                  <span className="font-mono tabular-nums text-[#374151] dark:text-[#CBD5E1]">
                    {Math.round(lastAttempt.prevPKnown * 100)}% → {Math.round(lastAttempt.nextPKnown * 100)}%
                  </span>
                </div>

                {!lastAttempt.correct &&
                  selectedOption !== null &&
                  currentQuestion.options[selectedOption]?.misconceptionHint && (
                    <p className="text-xs leading-relaxed text-[#92400E] dark:text-[#FCD34D]">
                      <span className="font-semibold">Common mix-up: </span>
                      {getLocalizedText(
                        currentQuestion.options[selectedOption].misconceptionHint!,
                        language,
                      )}
                    </p>
                  )}

                <p className="text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                  {getLocalizedText(currentQuestion.explanation, language)}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const concept = merged.concepts.find((c) => c.id === currentQuestion.conceptId);
                      if (concept) {
                        handleAskTutorForConcept(
                          concept,
                          language === "en"
                            ? `I answered this question in ${merged.chapterSubjects[currentQuestion.chapterId] || "class"}: "${currentQuestion.question.en}". Can you explain clearly why "${currentQuestion.options[currentQuestion.correctIndex].label.en}" is right?`
                            : `"${currentQuestion.question.en}" question-la why "${currentQuestion.options[currentQuestion.correctIndex].label.en}" correct? Enaku simple Tanglish example oda explain pannu.`,
                        );
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] dark:border-[#303948] dark:bg-[#141922] dark:text-[#E6EDF3]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Ask Voice Tutor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (quizIdx + 1 < quizQuestions.length) {
                        setQuizIdx((i) => i + 1);
                        setSelectedOption(null);
                        setLastAttempt(null);
                      } else {
                        setSubView("quiz-summary");
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 text-xs font-semibold text-white hover:bg-[#1557B0]"
                  >
                    <span>
                      {quizIdx + 1 < quizQuestions.length ? "Next Question" : "See Performance"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== QUIZ SUMMARY & UNDERSTANDING ANALYSIS ==================== */}
      {subView === "quiz-summary" && (
        <div className="mx-auto max-w-2xl space-y-5">
          <section className="rounded-2xl border border-[#E4E7EC] bg-white p-6 dark:border-[#242B37] dark:bg-[#141922]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Score: {quizResults.filter((r) => r.correct).length}/{quizResults.length}
                </h2>
                <p className="mt-1 text-sm text-[#6B7280] dark:text-[#8B949E]">
                  Your concept mastery map updated live using Bayesian Knowledge Tracing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const correctN = quizResults.filter((r) => r.correct).length;
                  const weak = quizSummary.filter((s) => s.tier === "weak");
                  const txt =
                    language === "en"
                      ? `You scored ${correctN} out of ${quizResults.length}. ${
                          weak.length > 0
                            ? `Focus next on ${weak.map((w) => w.conceptTitle.en).join(", ")}.`
                            : "All tested concepts are progressing well!"
                        }`
                      : `${quizResults.length} கேள்விகளில் ${correctN} சரி. ${
                          weak.length > 0
                            ? `அடுத்து ${weak.map((w) => w.conceptTitle.ta).join(", ")} பகுதிகளைப் பயிற்சி செய்யலாம்.`
                            : "அருமையான முன்னேற்றம்!"
                        }`;
                  void speech.speak(txt, speechLang);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D0D5DD] px-3 text-xs font-medium text-[#344054] dark:border-[#303948] dark:text-[#E6EDF3]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#1A73E8] dark:text-[#7BB4FF]" />
                <span>Read Summary Aloud</span>
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#F0F2F5] dark:divide-[#222936]">
              {quizSummary.map((row) => {
                const tone = getMasteryTone(row.tier);
                const Icon = tone.icon;
                const pct = Math.round(row.pKnown * 100);
                return (
                  <div key={row.conceptId} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                        {getLocalizedText(row.conceptTitle, language)}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#EBEEF3] dark:bg-[#1E2633]">
                        <div className={`h-full ${tone.bar}`} style={{ width: `${Math.max(pct, 3)}%` }} />
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${tone.text}`}>
                        <Icon className="h-3.5 w-3.5" />
                        <span>{getMasteryLabel(row.tier, language)}</span>
                      </span>
                      <p className="font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#8B949E]">
                        {row.correctInQuiz}/{row.attemptsInQuiz} quiz · {pct}%
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {quizSummary.some((s) => s.tier === "weak" || s.correctInQuiz < s.attemptsInQuiz) && (
                <button
                  type="button"
                  onClick={() =>
                    startQuizSession({
                      focusConceptIds: quizSummary
                        .filter((s) => s.tier === "weak" || s.correctInQuiz < s.attemptsInQuiz)
                        .map((s) => s.conceptId),
                    })
                  }
                  className="min-h-[44px] rounded-lg bg-[#1A73E8] px-4 text-sm font-medium text-white hover:bg-[#1557B0]"
                >
                  Retry Weak Spots
                </button>
              )}
              <button
                type="button"
                onClick={() => startFlashcardSession()}
                className="min-h-[44px] rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
              >
                Review Flashcards
              </button>
              <button
                type="button"
                onClick={() => setSubView("home")}
                className="min-h-[44px] rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] dark:border-[#303948] dark:bg-[#1A212D] dark:text-[#E6EDF3]"
              >
                Back to Chapters
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Full-Screen Hands-Free Voice Study Companion */}
      <VoiceStudyOrbModal
        open={voiceModalOpen}
        mode={voiceModalMode}
        language={language}
        chapter={activeChapter}
        concepts={activeChapter.concepts}
        flashcards={chapterFlashcards}
        questions={chapterQuestions}
        speech={speech}
        speechRate={speechRate}
        onChangeSpeechRate={setVoiceSpeed}
        onChangeLanguage={setLanguage}
        onChangeMode={setVoiceModalMode}
        onRateFlashcard={handleRateFlashcard}
        onSubmitQuizAnswer={handleSubmitQuizAnswer}
        onAskTutor={(concept, questionText) => {
          setVoiceModalOpen(false);
          handleAskTutorForConcept(concept, questionText);
        }}
        onClose={() => setVoiceModalOpen(false)}
      />
    </div>
  );
}
