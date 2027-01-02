import type { ChatLanguage } from "./gallery";

export type TutorDisplayLanguage = "en" | "ta" | "tanglish";

export interface BilingualText {
  en: string;
  ta: string;
  tanglish?: string;
}

export interface ScienceConcept {
  id: string;
  chapterId: string;
  title: BilingualText;
  summary: BilingualText;
  analogy: BilingualText;
  keyTerm: BilingualText;
  prerequisiteIds: string[];
}

export interface TutorFlashcard {
  id: string;
  chapterId: string;
  conceptId: string;
  front: BilingualText;
  back: BilingualText;
  example: BilingualText;
}

export interface TutorQuizOption {
  label: BilingualText;
  misconceptionHint?: BilingualText;
}

export interface TutorQuizQuestion {
  id: string;
  chapterId: string;
  conceptId: string;
  difficulty: 1 | 2 | 3;
  question: BilingualText;
  options: [TutorQuizOption, TutorQuizOption, TutorQuizOption, TutorQuizOption];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: BilingualText;
}

export interface TutorChapter {
  id: string;
  order: number;
  gradeLabel: string;
  estimatedMinutes: number;
  title: BilingualText;
  shortDesc: BilingualText;
  concepts: ScienceConcept[];
}

export interface CurriculumPack {
  id: string;
  subject: string;
  gradeBand: string;
  version: string;
  languages: ChatLanguage[];
  title: BilingualText;
  chapters: TutorChapter[];
  flashcards: TutorFlashcard[];
  questions: TutorQuizQuestion[];
}

export type FsrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy
export type FsrsState = "new" | "learning" | "review" | "relearning";

export interface FsrsCardProgress {
  cardId: string;
  due: number; // epoch ms
  stability: number; // days
  difficulty: number; // 1..10
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  learningSteps?: number;
  state: FsrsState;
  lastReview?: number;
}

export type MasteryTier = "new" | "weak" | "practicing" | "mastered";

export interface ConceptMasteryState {
  conceptId: string;
  pKnown: number; // 0..1
  attempts: number;
  correctCount: number;
  lastPracticedAt?: number;
}

export interface ReviewLogEntry {
  id: string;
  kind: "flashcard" | "quiz";
  itemId: string;
  conceptId: string;
  chapterId: string;
  correct: boolean;
  rating?: FsrsRating;
  timestamp: number;
}

export interface TutorProgressStore {
  version: 1;
  language: TutorDisplayLanguage;
  dailyGoal?: number;
  speechRate?: 0.75 | 1.0 | 1.25;
  cards: Record<string, FsrsCardProgress>;
  mastery: Record<string, ConceptMasteryState>;
  reviewLog: ReviewLogEntry[];
  customPacks: CurriculumPack[];
  lastChapterId?: string;
}

export interface TutorHandoffPayload {
  id: number;
  language: ChatLanguage;
  preferTanglish?: boolean;
  chapterTitle: string;
  conceptTitle: string;
  snippet: string;
  question: string;
}

export type VoiceStudyMode = "lesson" | "flashcards" | "quiz";

export type VoiceLessonCommand =
  | "next"
  | "repeat"
  | "example"
  | "quiz"
  | "ask_tutor"
  | "previous"
  | "stop";

export interface QuizAttemptResult {
  questionId: string;
  conceptId: string;
  chapterId: string;
  selectedIndex: number;
  correct: boolean;
  prevPKnown: number;
  nextPKnown: number;
  timestamp: number;
}

export interface ConceptPerformanceSummary {
  conceptId: string;
  conceptTitle: BilingualText;
  chapterId: string;
  attemptsInQuiz: number;
  correctInQuiz: number;
  pKnown: number;
  tier: MasteryTier;
}
