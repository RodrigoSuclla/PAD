export type GuideId = 'g1' | 'g2' | 'g3' | 'g4';

export type QuestionCategory = 'teoria' | 'formula' | 'ejemplo' | 'trampa' | 'ejercicio';

export type LessonKind = 'theory' | 'formulas' | 'warmup' | 'traps' | 'level' | 'boss';

export interface BaseQuestion {
  id: string;
  guideId: GuideId;
  lessonId: string;
  sourceTag: string;
  category: QuestionCategory;
  prompt: string;
  contextBox?: string;
  hint?: string;
  explanation: string;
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
  /** Use ___0___, ___1___, ___2___ as blank placeholders. Surrounding segments support $...$ LaTeX. */
  template: string;
  /** Correct tile values matching indices 0, 1, 2... */
  blanks: string[];
  /** Distractor tiles added to the word/formula bank (blanks are auto-merged + shuffled). */
  distractors: string[];
}

export interface InputQuestion extends BaseQuestion {
  type: 'input';
  /** Accepted text/symbolic equivalents (normalized during grading). */
  acceptedAnswers: string[];
  /** Optional numeric target (supports fractions like 1/5 and Spanish decimals like 0,25). */
  numericAnswer?: number;
  /** Allowed absolute tolerance for numericAnswer (defaults to 0.005). */
  tolerance?: number;
  /** Pretty LaTeX string displayed when showing the official answer. */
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
  /** Steps in the CORRECT order (the UI shuffles them for the user). */
  steps: string[];
}

export type Question =
  | MultipleChoiceQuestion
  | TrueFalseQuestion
  | FillBlankQuestion
  | InputQuestion
  | MatchingQuestion
  | OrderStepsQuestion;

export interface Lesson {
  id: string;
  guideId: GuideId;
  order: number;
  title: string;
  subtitle: string;
  levelLabel: string;
  kind: LessonKind;
  xpReward: number;
  problemsCovered: string[];
  questions: Question[];
}

export interface GuidebookTheoryItem {
  label: string;
  formula?: string;
  detail: string;
}

export interface GuidebookTheorySection {
  title: string;
  items: GuidebookTheoryItem[];
}

export interface GuidebookStructure {
  code: string;
  name: string;
  when: string;
  recipe: string;
}

export interface GuidebookTrap {
  number: number;
  title: string;
  wrong: string;
  right: string;
}

export interface GuidebookExample {
  code: string;
  statement: string;
  answer: string;
}

export interface Guidebook {
  overview: string;
  theorySections: GuidebookTheorySection[];
  comparisonTable: {
    headers: string[];
    rows: string[][];
  };
  protocolSteps: string[];
  structures: GuidebookStructure[];
  traps: GuidebookTrap[];
  examplesSummary: GuidebookExample[];
}

export interface GuideTheme {
  primary: string;
  primaryDark: string;
  softBg: string;
  softBgDark: string;
  text: string;
  badgeBg: string;
}

export interface Guide {
  id: GuideId;
  number: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  pdfName: string;
  theme: GuideTheme;
  guidebook: Guidebook;
  lessons: Lesson[];
}

export interface LessonProgress {
  completedCount: number;
  bestAccuracy: number; // 0..100
  stars: 0 | 1 | 2 | 3; // 3 stars at >= 95%
  legendary: boolean; // 100% accuracy achieved
  lastCompletedAt?: string;
}

export interface SessionRecord {
  id: string;
  date: string;
  title: string;
  guideId?: GuideId;
  xpEarned: number;
  accuracy: number;
  totalQuestions: number;
  correctCount: number;
  mode: 'lesson' | 'mistakes' | 'quick' | 'type_drill' | 'exam';
}

export interface UserState {
  xp: number;
  streak: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  todayXp: number;
  dailyGoalXp: number;
  heartsMode: 'unlimited' | 'classic';
  darkMode: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  lessonProgress: Record<string, LessonProgress>;
  masteredQuestionIds: string[];
  mistakeQuestionIds: string[];
  recentSessions: SessionRecord[];
}
