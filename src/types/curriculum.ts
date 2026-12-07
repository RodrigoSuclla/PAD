export type ExamId = 'ex24_1' | 'ex24_2' | 'ex25_1' | 'ex25_2' | 'ex26_1';

export type TopicId =
  | 'estacionariedad'
  | 'bernoulli_tlc'
  | 'poisson'
  | 'gaussiano_wiener';

export type QuestionCategory =
  | 'modelo'
  | 'formula'
  | 'calculo'
  | 'trampa'
  | 'demostracion';

export type GameMode =
  | 'lesson'
  | 'mistakes'
  | 'quick'
  | 'type_drill'
  | 'topic_drill'
  | 'exam'
  | 'blitz'
  | 'survival'
  | 'flashcards'
  | 'radar';

export type FontScale = 'normal' | 'large' | 'xlarge';

export type FlashcardRating = 'again' | 'hard' | 'mastered';

export interface BaseQuestion {
  id: string;
  examId: ExamId;
  problemId: string;
  topicId: TopicId;
  /** e.g. "EX2 2024-1 · P3 (b)" */
  sourceTag: string;
  category: QuestionCategory;
  prompt: string;
  contextBox?: string;
  hint?: string;
  explanation: string;
  /** Point weight for realistic 20-point PUCP exam scoring */
  examPoints?: number;
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: 'multiple_choice';
  options: string[];
  correctIndex: number;
}

export interface TrueFalseQuestion extends BaseQuestion {
  type: 'true_false';
  correct: boolean;
  trapLabel?: string;
}

export interface FillBlankQuestion extends BaseQuestion {
  type: 'fill_blank';
  /** Use ___0___, ___1___, ___2___ as blank placeholders. */
  template: string;
  /** Correct tile values matching indices 0, 1, 2... */
  blanks: string[];
  /** Distractor tiles merged and shuffled into the bank. */
  distractors: string[];
}

export interface InputQuestion extends BaseQuestion {
  type: 'input';
  acceptedAnswers: string[];
  numericAnswer?: number;
  tolerance?: number;
  displayAnswer: string;
  placeholder?: string;
  unitHint?: string;
  keypadMode?: 'numeric' | 'math' | 'text';
}

export interface MatchingQuestion extends BaseQuestion {
  type: 'matching';
  pairs: { left: string; right: string }[];
}

export interface OrderStepsQuestion extends BaseQuestion {
  type: 'order_steps';
  /** Steps in CORRECT order (UI shuffles them). */
  steps: string[];
}

export type Question =
  | MultipleChoiceQuestion
  | TrueFalseQuestion
  | FillBlankQuestion
  | InputQuestion
  | MatchingQuestion
  | OrderStepsQuestion;

export interface RadarClassification {
  /** Primary attack model / theorem for Radar de Modelos game */
  correctModel: string;
  /** Plausible exam distractors */
  distractorModels: string[];
  /** Key starting formula shown as instant feedback */
  keyFormula: string;
  /** Concise reason why this model applies */
  why: string;
}

export interface Ex2Problem {
  id: string;
  examId: ExamId;
  number: number; // 1..7
  points: number; // e.g. 3.0, 4.0, 2.5, 3.5, 5.0
  topicId: TopicId;
  secondaryTopicId?: TopicId;
  title: string;
  shortTag: string;
  /** Exact official exam statement from EX2's_enunciados.pdf */
  officialStatement: string;
  /** Summary of strategy + key formulas */
  strategySummary: string;
  /** Complete step-by-step official solution for Reference & Flashcards */
  fullSolution: string;
  /** Concise final answers (for Flashcard quick check) */
  finalAnswers: string;
  /** Radar de Modelos quick-identification game metadata */
  radar: RadarClassification;
  /** Interactive exercises (4–6 per problem covering every inciso + trap) */
  questions: Question[];
  xpReward: number;
}

export interface ExamTheme {
  primary: string;
  primaryDark: string;
  softBg: string;
  softBgDark: string;
  badgeText: string;
}

export interface Ex2Exam {
  id: ExamId;
  code: string; // e.g. "2024-1"
  fullName: string; // e.g. "EX2 · Primer Semestre 2024"
  dateLabel: string; // e.g. "10 de Julio de 2024"
  totalPoints: number; // 20
  theme: ExamTheme;
  problems: Ex2Problem[];
}

export interface FormulaItem {
  label: string;
  formula: string;
  extra?: string;
}

export interface FormulaSection {
  id: string;
  title: string;
  subtitle?: string;
  items: FormulaItem[];
}

export interface LessonProgress {
  completedCount: number;
  bestAccuracy: number; // 0..100
  stars: 0 | 1 | 2 | 3;
  legendary: boolean;
  lastCompletedAt?: string;
}

export interface SessionRecord {
  id: string;
  date: string;
  title: string;
  examId?: ExamId;
  xpEarned: number;
  accuracy: number;
  totalQuestions: number;
  correctCount: number;
  mode: GameMode;
  gradeOver20?: number;
}

export interface ArcadeStats {
  bestBlitzScore: number;
  bestBlitzCorrect: number;
  bestSurvivalStreak: number;
  bestRadarAccuracy: number;
  radarPlayed: number;
  bestExamGrades: Partial<Record<ExamId, number>>;
}

export interface UserState {
  xp: number;
  streak: number;
  lastStudyDate: string | null;
  todayXp: number;
  dailyGoalXp: number;
  heartsMode: 'unlimited' | 'classic';
  darkMode: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  fontScale: FontScale;
  lessonProgress: Record<string, LessonProgress>;
  flashcardRatings: Record<string, FlashcardRating>;
  masteredQuestionIds: string[];
  mistakeQuestionIds: string[];
  recentSessions: SessionRecord[];
  arcade: ArcadeStats;
}
