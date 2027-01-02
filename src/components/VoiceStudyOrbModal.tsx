import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  FsrsRating,
  QuizAttemptResult,
  ScienceConcept,
  TutorChapter,
  TutorDisplayLanguage,
  TutorFlashcard,
  TutorQuizQuestion,
  VoiceStudyMode,
} from "../types/tutor";
import { registerBackHandler } from "../utils/backNavigation";
import {
  getLocalizedText,
  getSecondaryExamText,
  getSpeechLanguageForTutor,
  matchFlashcardCommand,
  matchLessonCommand,
  matchQuizOptionCommand,
} from "../utils/tutorEngine";
import { transliterateTanglishToTamil } from "../utils/tanglishTranslit";

interface VoiceSpeechAdapter {
  isSpeaking: boolean;
  isListening: boolean;
  voiceError: string | null;
  liveTranscript: string;
  speechRate?: 0.75 | 1.0 | 1.25;
  setSpeechRate?: (rate: 0.75 | 1.0 | 1.25) => void;
  piperReady: boolean;
  piperDownloading: boolean;
  piperDownloadProgress: number;
  downloadPiperVoice: () => Promise<boolean>;
  speak: (text: string, lang: "en" | "ta", rateOverride?: 0.75 | 1.0 | 1.25) => Promise<boolean>;
  stopSpeaking: () => void;
  listenOnce: (
    lang: "en" | "ta",
    onFinalTranscript: (transcript: string) => void,
    onNoMatchOrError?: (reason: string) => void,
  ) => Promise<void>;
  stopListening: () => void;
  stopAll: () => void;
}

interface VoiceStudyOrbModalProps {
  open: boolean;
  mode: VoiceStudyMode;
  language: TutorDisplayLanguage;
  chapter: TutorChapter;
  concepts: ScienceConcept[];
  flashcards: TutorFlashcard[];
  questions: TutorQuizQuestion[];
  speech: VoiceSpeechAdapter;
  speechRate?: 0.75 | 1.0 | 1.25;
  onChangeSpeechRate?: (rate: 0.75 | 1.0 | 1.25) => void;
  onChangeLanguage: (lang: TutorDisplayLanguage) => void;
  onChangeMode: (mode: VoiceStudyMode) => void;
  onRateFlashcard: (card: TutorFlashcard, rating: FsrsRating) => void;
  onSubmitQuizAnswer: (
    question: TutorQuizQuestion,
    selectedIndex: number,
  ) => QuizAttemptResult;
  onAskTutor: (concept: ScienceConcept, questionText: string) => void;
  onClose: () => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
const TAMIL_OPTION_LETTERS = ["அ", "ஆ", "இ", "ஈ"] as const;

export function VoiceStudyOrbModal({
  open,
  mode,
  language,
  chapter,
  concepts,
  flashcards,
  questions,
  speech,
  speechRate,
  onChangeSpeechRate,
  onChangeLanguage,
  onChangeMode,
  onRateFlashcard,
  onSubmitQuizAnswer,
  onAskTutor,
  onClose,
}: VoiceStudyOrbModalProps) {
  const activeSpeed: 0.75 | 1.0 | 1.25 = speechRate ?? speech.speechRate ?? 1.0;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    return registerBackHandler(() => {
      onCloseRef.current();
      return true;
    });
  }, [open]);
  const cycleSpeed = () => {
    const next: 0.75 | 1.0 | 1.25 =
      activeSpeed === 0.75 ? 1.0 : activeSpeed === 1.0 ? 1.25 : 0.75;
    speech.setSpeechRate?.(next);
    onChangeSpeechRate?.(next);
  };
  const [lessonIndex, setLessonIndex] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [lastQuizFeedback, setLastQuizFeedback] = useState<{
    correct: boolean;
    selectedIndex: number;
    message: string;
  } | null>(null);
  const [handsFree, setHandsFree] = useState(true);
  const [missCount, setMissCount] = useState(0);
  const [statusNote, setStatusNote] = useState("");
  const [sessionDone, setSessionDone] = useState(false);
  const [manualDraft, setManualDraft] = useState("");

  const mountedRef = useRef(true);
  const listenDelayTimerRef = useRef<number | null>(null);
  const speechLang = getSpeechLanguageForTutor(language);

  const clearListenDelayTimer = useCallback(() => {
    if (listenDelayTimerRef.current !== null) {
      window.clearTimeout(listenDelayTimerRef.current);
      listenDelayTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearListenDelayTimer();
    };
  }, [clearListenDelayTimer]);

  // Reset indices whenever modal opens or mode/chapter switches
  useEffect(() => {
    clearListenDelayTimer();
    if (!open) {
      speech.stopAll();
      return;
    }
    setLessonIndex(0);
    setCardIndex(0);
    setCardRevealed(false);
    setQuizIndex(0);
    setLastQuizFeedback(null);
    setMissCount(0);
    setSessionDone(false);
    setStatusNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, chapter.id, clearListenDelayTimer]);

  const currentConcept = concepts[lessonIndex] ?? concepts[0];
  const currentCard = flashcards[cardIndex] ?? flashcards[0];
  const currentQuestion = questions[quizIndex] ?? questions[0];

  const speakAndThenListen = useCallback(
    async (text: string, shouldListen: boolean) => {
      clearListenDelayTimer();
      if (!mountedRef.current || !open) return;
      await speech.speak(text, speechLang);
      if (!mountedRef.current || !open || !shouldListen || !handsFree) return;
      listenDelayTimerRef.current = window.setTimeout(() => {
        listenDelayTimerRef.current = null;
        if (!mountedRef.current || !open) return;
        startListeningRef.current();
      }, 250);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clearListenDelayTimer, handsFree, open, speechLang],
  );

  const handleLessonTranscript = useCallback(
    (raw: string) => {
      const cmd = matchLessonCommand(raw);
      if (!cmd) {
        setMissCount((c) => c + 1);
        setStatusNote(
          language === "en"
            ? `Heard "${raw}" — say next, repeat, example, quiz, or ask tutor.`
            : `"${raw}" என்று கேட்டது — அடுத்தது (next), மீண்டும் (repeat), எடுத்துக்காட்டு (example), அல்லது சந்தேகம் (doubt) என்று சொல்லுங்கள்.`,
        );
        return;
      }
      setMissCount(0);
      if (cmd === "stop") {
        speech.stopAll();
        onClose();
        return;
      }
      if (cmd === "ask_tutor" && currentConcept) {
        speech.stopAll();
        onAskTutor(
          currentConcept,
          language === "en"
            ? `Please explain "${currentConcept.title.en}" simply with an everyday example.`
            : `"${currentConcept.title.ta}" (${currentConcept.title.en}) என்பதை எளிய Tanglish மற்றும் அன்றாட எடுத்துக்காட்டுடன் விளக்கு.`,
        );
        return;
      }
      if (cmd === "quiz") {
        onChangeMode("quiz");
        return;
      }
      if (cmd === "example" && currentConcept) {
        const txt = getLocalizedText(currentConcept.analogy, language);
        setStatusNote(txt);
        void speakAndThenListen(txt, true);
        return;
      }
      if (cmd === "repeat" && currentConcept) {
        const txt = `${getLocalizedText(currentConcept.title, language)}. ${getLocalizedText(currentConcept.summary, language)}`;
        void speakAndThenListen(txt, true);
        return;
      }
      if (cmd === "previous") {
        setLessonIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (cmd === "next") {
        if (lessonIndex + 1 < concepts.length) {
          setLessonIndex((i) => i + 1);
        } else {
          setSessionDone(true);
          void speakAndThenListen(
            language === "en"
              ? "Great job! You finished all concepts in this chapter. Ready for a quick quiz?"
              : "சபாஷ்! இந்தப் பாடத்தின் எல்லாக் கருத்துகளையும் முடித்துவிட்டீர்கள். வினாடி வினா தொடங்கலாமா?",
            false,
          );
        }
      }
    },
    [
      concepts.length,
      currentConcept,
      language,
      lessonIndex,
      onAskTutor,
      onChangeMode,
      onClose,
      speakAndThenListen,
      speech,
    ],
  );

  const handleFlashcardTranscript = useCallback(
    (raw: string) => {
      const cmd = matchFlashcardCommand(raw, cardRevealed);
      if (!cmd) {
        setMissCount((c) => c + 1);
        setStatusNote(
          cardRevealed
            ? language === "en"
              ? 'Say "again", "hard", "good", or "easy" — or tap a rating below.'
              : '"திரும்ப (again)", "கடினம் (hard)", "நல்லது (good)", அல்லது "எளிது (easy)" என்று சொல்லுங்கள்.'
            : language === "en"
              ? 'Say "show answer" (or "pathil") when ready.'
              : '"பதில்" அல்லது "pathil / show answer" என்று சொல்லுங்கள்.',
        );
        return;
      }
      setMissCount(0);
      if (cmd.kind === "stop") {
        speech.stopAll();
        onClose();
        return;
      }
      if (cmd.kind === "repeat" && currentCard) {
        const text = cardRevealed
          ? getLocalizedText(currentCard.back, language)
          : getLocalizedText(currentCard.front, language);
        void speakAndThenListen(text, true);
        return;
      }
      if (cmd.kind === "reveal" && currentCard) {
        setCardRevealed(true);
        const ans = `${getLocalizedText(currentCard.back, language)}. ${getLocalizedText(currentCard.example, language)}`;
        void speakAndThenListen(ans, true);
        return;
      }
      if (cmd.kind === "rating" && cmd.rating && currentCard) {
        onRateFlashcard(currentCard, cmd.rating);
        setCardRevealed(false);
        if (cardIndex + 1 < flashcards.length) {
          setCardIndex((i) => i + 1);
        } else {
          setSessionDone(true);
          void speakAndThenListen(
            language === "en"
              ? "Awesome! You reviewed all flashcards in this deck."
              : "அருமை! இந்தத் தொகுப்பின் எல்லா ஃப்ளாஷ்கார்டுகளையும் படித்துவிட்டீர்கள்.",
            false,
          );
        }
      }
    },
    [
      cardIndex,
      cardRevealed,
      currentCard,
      flashcards.length,
      language,
      onClose,
      onRateFlashcard,
      speakAndThenListen,
      speech,
    ],
  );

  const handleSelectQuizOption = useCallback(
    (idx: 0 | 1 | 2 | 3) => {
      if (!currentQuestion || lastQuizFeedback) return;
      const result = onSubmitQuizAnswer(currentQuestion, idx);
      const picked = currentQuestion.options[idx];
      const msg = result.correct
        ? language === "en"
          ? `Correct! ${currentQuestion.explanation.en}`
          : `சரியான பதில்! ${currentQuestion.explanation.ta}`
        : language === "en"
          ? `Not quite. ${picked.misconceptionHint?.en ?? currentQuestion.explanation.en} Correct answer: ${currentQuestion.options[currentQuestion.correctIndex].label.en}.`
          : `கொஞ்சம் கவனிங்க. ${picked.misconceptionHint?.ta ?? currentQuestion.explanation.ta} சரியான பதில்: ${currentQuestion.options[currentQuestion.correctIndex].label.ta}.`;
      setLastQuizFeedback({
        correct: result.correct,
        selectedIndex: idx,
        message: msg,
      });
      void speakAndThenListen(msg, true);
    },
    [currentQuestion, language, lastQuizFeedback, onSubmitQuizAnswer, speakAndThenListen],
  );

  const handleQuizTranscript = useCallback(
    (raw: string) => {
      if (!currentQuestion) return;
      // Combine English and Tamil labels so Tanglish / mixed speech scripts always match
      const combinedOptions = currentQuestion.options.map(
        (opt) => `${opt.label.en} ${opt.label.ta}`,
      );
      const cmd = matchQuizOptionCommand(raw, combinedOptions);
      if (!cmd) {
        setMissCount((c) => c + 1);
        setStatusNote(
          language === "en"
            ? 'Say "A", "B", "C", "D" (or "1–4" / the answer words), or tap an option below.'
            : '"A / B / C / D" அல்லது "ஒன்று / இரண்டு / மூன்று / நான்கு" அல்லது பதிலின் பெயரைச் சொல்லுங்கள்.',
        );
        return;
      }
      setMissCount(0);
      if (cmd.kind === "stop") {
        speech.stopAll();
        onClose();
        return;
      }
      if (cmd.kind === "repeat") {
        const opts = currentQuestion.options
          .map((o, i) => `${language === "en" ? OPTION_LETTERS[i] : TAMIL_OPTION_LETTERS[i]}: ${getLocalizedText(o.label, language)}`)
          .join(". ");
        void speakAndThenListen(`${getLocalizedText(currentQuestion.question, language)}. ${opts}`, true);
        return;
      }
      if (cmd.kind === "next") {
        setLastQuizFeedback(null);
        if (quizIndex + 1 < questions.length) {
          setQuizIndex((i) => i + 1);
        } else {
          setSessionDone(true);
        }
        return;
      }
      if (cmd.kind === "option") {
        if (lastQuizFeedback) {
          setLastQuizFeedback(null);
          if (quizIndex + 1 < questions.length) {
            setQuizIndex((i) => i + 1);
          } else {
            setSessionDone(true);
          }
          return;
        }
        handleSelectQuizOption(cmd.index);
      }
    },
    [
      currentQuestion,
      handleSelectQuizOption,
      language,
      lastQuizFeedback,
      onClose,
      questions.length,
      quizIndex,
      speakAndThenListen,
      speech,
    ],
  );

  const startListening = useCallback(() => {
    void speech.listenOnce(
      speechLang,
      (transcript) => {
        if (mode === "lesson") handleLessonTranscript(transcript);
        else if (mode === "flashcards") handleFlashcardTranscript(transcript);
        else handleQuizTranscript(transcript);
      },
      () => {
        setMissCount((c) => c + 1);
      },
    );
  }, [
    handleFlashcardTranscript,
    handleLessonTranscript,
    handleQuizTranscript,
    mode,
    speech,
    speechLang,
  ]);

  const startListeningRef = useRef(startListening);
  startListeningRef.current = startListening;

  // Auto-speak each new lesson concept / flashcard front / quiz question
  useEffect(() => {
    if (!open || sessionDone) return;
    if (mode === "lesson" && currentConcept) {
      const prompt =
        language === "en"
          ? `${currentConcept.title.en}. ${currentConcept.summary.en} Say next, example, or ask tutor.`
          : `${currentConcept.title.ta}. ${currentConcept.summary.ta} அடுத்து, எடுத்துக்காட்டு, அல்லது சந்தேகம் என்று சொல்லுங்கள்.`;
      void speakAndThenListen(prompt, true);
    } else if (mode === "flashcards" && currentCard && !cardRevealed) {
      const prompt =
        language === "en"
          ? `${currentCard.front.en}. Think, then say show answer.`
          : `${currentCard.front.ta}. யோசித்து விட்டு, பதில் என்று சொல்லுங்கள்.`;
      void speakAndThenListen(prompt, true);
    } else if (mode === "quiz" && currentQuestion && !lastQuizFeedback) {
      const optSpeech = currentQuestion.options
        .map(
          (o, i) =>
            `${OPTION_LETTERS[i]}: ${getLocalizedText(o.label, language)}`,
        )
        .join(". ");
      const prompt = `${getLocalizedText(currentQuestion.question, language)}. ${optSpeech}`;
      void speakAndThenListen(prompt, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, lessonIndex, cardIndex, quizIndex, sessionDone, language]);

  if (!open) return null;

  const phaseLabel = speech.isSpeaking
    ? language === "en"
      ? "Speaking…"
      : "பேசுகிறது…"
    : speech.isListening
      ? language === "en"
        ? "Listening… speak naturally (Tanglish / EN / தமிழ்)"
        : "கேட்கிறது… Tanglish, தமிழ் அல்லது English-ல் பேசுங்கள்"
      : language === "en"
        ? "Tap mic to speak or use the buttons below"
        : "பேச மைக் தட்டுங்கள் அல்லது கீழுள்ள பட்டன்களைத் தட்டுங்கள்";

  const orbScale = speech.isSpeaking
    ? "scale-[1.06] shadow-[0_0_95px_rgba(96,165,250,0.58)]"
    : speech.isListening
      ? "scale-[1.02] shadow-[0_0_80px_rgba(59,130,246,0.45)]"
      : "scale-100 shadow-[0_0_55px_rgba(59,130,246,0.28)]";

  const activeCaptionPrimary = (() => {
    if (sessionDone) {
      return language === "en"
        ? "Session complete — great learning today!"
        : "அருமையான பயிற்சி! இன்று முடித்துவிட்டீர்கள்.";
    }
    if (mode === "lesson" && currentConcept) {
      return getLocalizedText(currentConcept.summary, language);
    }
    if (mode === "flashcards" && currentCard) {
      return cardRevealed
        ? getLocalizedText(currentCard.back, language)
        : getLocalizedText(currentCard.front, language);
    }
    if (mode === "quiz" && currentQuestion) {
      return lastQuizFeedback
        ? lastQuizFeedback.message
        : getLocalizedText(currentQuestion.question, language);
    }
    return "";
  })();

  const activeCaptionSecondary = (() => {
    if (sessionDone || language !== "tanglish") return null;
    if (mode === "lesson" && currentConcept) {
      return getSecondaryExamText(currentConcept.summary, language);
    }
    if (mode === "flashcards" && currentCard) {
      return cardRevealed
        ? getSecondaryExamText(currentCard.back, language)
        : getSecondaryExamText(currentCard.front, language);
    }
    if (mode === "quiz" && currentQuestion && !lastQuizFeedback) {
      return getSecondaryExamText(currentQuestion.question, language);
    }
    return null;
  })();

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualDraft.trim();
    if (!text) return;
    setManualDraft("");
    if (mode === "lesson") handleLessonTranscript(text);
    else if (mode === "flashcards") handleFlashcardTranscript(text);
    else handleQuizTranscript(text);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice Study Mode"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#050911] text-white"
    >
      {/* Top Bar */}
      <header className="safe-pt flex shrink-0 items-center justify-between gap-2 px-4 pb-2 sm:px-6">
        <div className="flex h-15 w-full items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            speech.stopAll();
            onClose();
          }}
          aria-label="Exit voice study"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white hover:bg-white/15"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1 rounded-full bg-white/10 p-1">
          {(
            [
              { id: "lesson", label: language === "en" ? "Lesson" : "பாடம்" },
              { id: "flashcards", label: language === "en" ? "Cards" : "Cards" },
              { id: "quiz", label: language === "en" ? "Quiz" : "Quiz" },
            ] as Array<{ id: VoiceStudyMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeMode(tab.id)}
              className={`min-h-[34px] rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                mode === tab.id
                  ? "bg-[#1A73E8] text-white"
                  : "text-white/75 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChangeLanguage(
              language === "tanglish" ? "ta" : language === "ta" ? "en" : "tanglish",
            )
          }
          aria-label="Switch study language"
          className="min-h-[40px] shrink-0 rounded-full border border-white/15 bg-white/8 px-3 text-xs font-medium whitespace-nowrap text-white hover:bg-white/15"
        >
          {language === "tanglish" ? "Tanglish" : language === "ta" ? "தமிழ்" : "EN"}
        </button>
        </div>
      </header>

      {/* Main Scrollable Center Stage */}
      <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-3 text-center">
        {/* Voice companion orb */}
        <div className="relative flex shrink-0 items-center justify-center">
          <button
            type="button"
            onClick={() => {
              if (speech.isSpeaking) speech.stopSpeaking();
              else if (speech.isListening) speech.stopListening();
              else startListening();
            }}
            aria-label={
              speech.isSpeaking
                ? "Stop speaking"
                : speech.isListening
                  ? "Stop listening"
                  : "Speak now"
            }
            className={`relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#3B82F6] via-[#8EC5FF] to-[#F4F8FF] transition-all duration-300 sm:h-44 sm:w-44 ${orbScale}`}
          >
            <img
              src="/assets/aistudio/image_7c3fb81e.png"
              alt="Multilingual voice tutor emblem"
              className="relative z-10 h-[72%] w-[72%] object-contain mix-blend-multiply"
            />
          </button>
        </div>

        {/* Phase status */}
        <div className="mt-4 text-xs font-medium text-sky-300">{phaseLabel}</div>
        {speech.liveTranscript && (
          <p className="mt-1.5 max-w-md text-xs text-white/75">“{speech.liveTranscript}”</p>
        )}

        {/* Active card / lesson / quiz text */}
        <div className="mt-4 w-full max-w-lg space-y-2 rounded-2xl border border-white/12 bg-white/[0.05] p-5 text-left">
          <div className="flex items-center justify-between gap-2 text-xs text-white/60">
            <span className="truncate">{getLocalizedText(chapter.title, language)}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {mode === "lesson"
                ? `${lessonIndex + 1}/${concepts.length}`
                : mode === "flashcards"
                  ? `${cardIndex + 1}/${flashcards.length}`
                  : `${quizIndex + 1}/${questions.length}`}
            </span>
          </div>

          <p className="text-[15.5px] leading-relaxed font-medium text-white">
            {activeCaptionPrimary}
          </p>
          {activeCaptionSecondary && (
            <p className="text-xs leading-relaxed text-sky-200/85">
              {activeCaptionSecondary}
            </p>
          )}

          {mode === "lesson" && currentConcept && !sessionDone && (
            <div className="mt-2 border-t border-white/10 pt-2.5 text-xs leading-relaxed text-white/80">
              <span className="font-semibold text-amber-300">Example · </span>
              {getLocalizedText(currentConcept.analogy, language)}
            </div>
          )}

          {mode === "flashcards" && currentCard && cardRevealed && !sessionDone && (
            <div className="mt-2 border-t border-white/10 pt-2.5 text-xs leading-relaxed text-white/80">
              <span className="font-semibold text-amber-300">Example · </span>
              {getLocalizedText(currentCard.example, language)}
            </div>
          )}

          {/* Voice Quiz quick tap options */}
          {mode === "quiz" && currentQuestion && !sessionDone && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = lastQuizFeedback?.selectedIndex === idx;
                const isCorrect = currentQuestion.correctIndex === idx;
                let style = "border-white/15 bg-white/6 text-white hover:bg-white/12";
                if (lastQuizFeedback) {
                  if (isCorrect) style = "border-emerald-400/70 bg-emerald-500/20 text-emerald-100";
                  else if (isSelected) style = "border-rose-400/70 bg-rose-500/20 text-rose-100";
                  else style = "border-white/10 bg-white/4 text-white/50";
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(lastQuizFeedback)}
                    onClick={() => handleSelectQuizOption(idx as 0 | 1 | 2 | 3)}
                    className={`flex min-h-[46px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${style}`}
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/10 font-mono text-[11px]">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="flex-1 leading-snug">
                      {getLocalizedText(opt.label, language)}
                      {language === "tanglish" && (
                        <span className="block text-[10.5px] font-normal text-white/65">
                          {opt.label.en}
                        </span>
                      )}
                    </span>
                    {lastQuizFeedback && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                    )}
                    {lastQuizFeedback && isSelected && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-300" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Contextual feedback / noisy-room fallback note */}
          {(statusNote || speech.voiceError) && (
            <p className="mt-2 rounded-lg bg-white/8 px-3 py-2 text-xs text-amber-200">
              {statusNote || speech.voiceError}
            </p>
          )}
          {missCount >= 2 && (
            <p className="text-[11px] text-sky-200/80">
              Noisy room? You can tap any button below or type short Tanglish words like
              <span className="font-mono"> next</span>, <span className="font-mono">pathil</span>, or{" "}
              <span className="font-mono">B</span>.
            </p>
          )}
          {language !== "en" && !speech.piperReady && (
            <button
              type="button"
              disabled={speech.piperDownloading}
              onClick={() => void speech.downloadPiperVoice()}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/90 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>
                {speech.piperDownloading
                  ? `Downloading Tamil voice… ${Math.round(speech.piperDownloadProgress * 100)}%`
                  : "Download offline Tamil voice (61 MB) for clearest audio"}
              </span>
            </button>
          )}
        </div>

        {/* Mode-specific thumb action buttons */}
        {!sessionDone && mode === "lesson" && currentConcept && (
          <div className="mt-4 grid w-full max-w-md grid-cols-2 gap-2 sm:flex sm:w-auto sm:max-w-none sm:items-center sm:justify-center">
            <button
              type="button"
              onClick={() => setLessonIndex((i) => Math.max(0, i - 1))}
              disabled={lessonIndex === 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 text-xs font-medium text-white disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() =>
                void speakAndThenListen(getLocalizedText(currentConcept.analogy, language), true)
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 text-xs font-medium text-white"
            >
              <Lightbulb className="h-4 w-4 text-amber-300" />
              <span>Example</span>
            </button>
            <button
              type="button"
              onClick={() => {
                speech.stopAll();
                onAskTutor(
                  currentConcept,
                  language === "en"
                    ? `Explain "${currentConcept.title.en}" with a simple village/home example.`
                    : `"${currentConcept.title.ta}" (${currentConcept.title.en}) என்பதை எளிய Tanglish-ல் வீட்டு எடுத்துக்காட்டுடன் விளக்கு.`,
                );
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 text-xs font-medium text-white"
            >
              <MessageSquare className="h-4 w-4 text-sky-300" />
              <span>Ask Tutor</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (lessonIndex + 1 < concepts.length) setLessonIndex((i) => i + 1);
                else setSessionDone(true);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1A73E8] px-4 text-xs font-medium text-white hover:bg-[#1557B0]"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {!sessionDone && mode === "flashcards" && currentCard && (
          <div className="mt-4 w-full max-w-md">
            {!cardRevealed ? (
              <button
                type="button"
                onClick={() => {
                  setCardRevealed(true);
                  void speakAndThenListen(
                    `${getLocalizedText(currentCard.back, language)}. ${getLocalizedText(currentCard.example, language)}`,
                    true,
                  );
                }}
                className="min-h-[48px] w-full rounded-xl bg-[#1A73E8] px-5 text-sm font-semibold text-white hover:bg-[#1557B0]"
              >
                Show & Speak Answer
              </button>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { rating: 1, label: "Again", sub: "திரும்ப", cls: "bg-rose-600/85 hover:bg-rose-500" },
                    { rating: 2, label: "Hard", sub: "கடினம்", cls: "bg-amber-600/85 hover:bg-amber-500" },
                    { rating: 3, label: "Good", sub: "நல்லது", cls: "bg-[#1A73E8] hover:bg-[#2563EB]" },
                    { rating: 4, label: "Easy", sub: "எளிது", cls: "bg-emerald-600/85 hover:bg-emerald-500" },
                  ] as Array<{ rating: FsrsRating; label: string; sub: string; cls: string }>
                ).map((item) => (
                  <button
                    key={item.rating}
                    type="button"
                    onClick={() => {
                      onRateFlashcard(currentCard, item.rating);
                      setCardRevealed(false);
                      if (cardIndex + 1 < flashcards.length) setCardIndex((i) => i + 1);
                      else setSessionDone(true);
                    }}
                    className={`min-h-[48px] rounded-xl px-1.5 py-2 text-xs font-semibold text-white ${item.cls}`}
                  >
                    <span className="block">{item.label}</span>
                    {language !== "en" && (
                      <span className="block text-[10px] font-normal opacity-90">{item.sub}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {!sessionDone && mode === "quiz" && lastQuizFeedback && (
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLastQuizFeedback(null);
                if (quizIndex + 1 < questions.length) setQuizIndex((i) => i + 1);
                else setSessionDone(true);
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#1A73E8] px-5 text-sm font-medium text-white hover:bg-[#1557B0]"
            >
              <span>{quizIndex + 1 < questions.length ? "Next Question" : "Finish Quiz"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {sessionDone && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSessionDone(false);
                if (mode === "lesson") onChangeMode("quiz");
                else onClose();
              }}
              className="min-h-[46px] rounded-xl bg-[#1A73E8] px-5 text-sm font-medium text-white hover:bg-[#1557B0]"
            >
              {mode === "lesson" ? "Start Voice Quiz" : "View Mastery Summary"}
            </button>
            <button
              type="button"
              onClick={() => {
                setSessionDone(false);
                setLessonIndex(0);
                setCardIndex(0);
                setQuizIndex(0);
                setLastQuizFeedback(null);
              }}
              className="min-h-[46px] rounded-xl border border-white/20 bg-white/8 px-4 text-sm font-medium text-white"
            >
              <RotateCcw className="mr-1.5 inline h-4 w-4" />
              Repeat
            </button>
          </div>
        )}
      </main>

      {/* Bottom voice control & Tanglish typed command bar */}
      <footer className="safe-pb shrink-0 border-t border-white/10 bg-[#070C16] px-4 py-3.5 sm:px-6">
        {manualDraft.trim().length >= 2 && transliterateTanglishToTamil(manualDraft) && (
          <div className="mx-auto mb-2 flex max-w-lg items-center justify-between gap-2 rounded-lg bg-white/8 px-3 py-1.5 text-xs text-sky-200">
            <span className="truncate">
              தமிழ்: <strong className="font-medium text-white">{transliterateTanglishToTamil(manualDraft)}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                const ta = transliterateTanglishToTamil(manualDraft);
                if (ta) setManualDraft(ta);
              }}
              className="shrink-0 font-medium text-sky-300 hover:text-white"
            >
              Use
            </button>
          </div>
        )}
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <form onSubmit={handleManualSubmit} className="flex min-w-0 flex-1 items-center rounded-xl border border-white/15 bg-white/6 px-3">
            <input
              type="text"
              value={manualDraft}
              onChange={(e) => setManualDraft(e.target.value)}
              placeholder={
                mode === "quiz"
                  ? "Type A/B/C/D or Tanglish…"
                  : "Type next, pathil, sandegam…"
              }
              aria-label="Type a voice command"
              className="h-11 w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label={`Change voice speed (currently ${activeSpeed}x)`}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 px-2.5 font-mono text-xs font-medium tabular-nums text-white hover:bg-white/15"
          >
            {activeSpeed}×
          </button>

          <button
            type="button"
            onClick={() => setHandsFree((h) => !h)}
            aria-label={handsFree ? "Disable hands-free auto listen" : "Enable hands-free auto listen"}
            className={`inline-flex h-12 shrink-0 items-center justify-center rounded-xl px-2.5 text-xs font-medium ${
              handsFree
                ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                : "border border-white/15 bg-white/8 text-white/70"
            }`}
          >
            {handsFree ? "Auto" : "Manual"}
          </button>

          {speech.isSpeaking ? (
            <button
              type="button"
              onClick={speech.stopSpeaking}
              aria-label="Stop speaking"
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40"
            >
              <Square className="h-4.5 w-4.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (speech.isListening) speech.stopListening();
                else startListening();
              }}
              aria-label={speech.isListening ? "Stop microphone" : "Tap to speak"}
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white ${
                speech.isListening
                  ? "bg-sky-500 ring-2 ring-sky-200"
                  : "bg-[#1A73E8] hover:bg-[#1557B0]"
              }`}
            >
              {speech.isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
