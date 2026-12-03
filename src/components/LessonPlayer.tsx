import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  Delete,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import type {
  FillBlankQuestion,
  GuideId,
  InputQuestion,
  MatchingQuestion,
  MultipleChoiceQuestion,
  OrderStepsQuestion,
  Question,
  TrueFalseQuestion,
} from '../types/curriculum';
import { MathText } from './MathText';
import { gradeInputQuestion } from '../utils/grader';
import {
  playCorrectSound,
  playLessonCompleteSound,
  playTapSound,
  playWrongSound,
  triggerHaptic,
} from '../utils/sound';

export interface LessonSessionConfig {
  id: string;
  title: string;
  subtitle?: string;
  guideId?: GuideId;
  accentColor: string;
  accentDark: string;
  questions: Question[];
  xpBase: number;
  mode: 'lesson' | 'mistakes' | 'quick' | 'type_drill' | 'exam';
  timedSeconds?: number;
}

export interface LessonSessionResult {
  sessionId: string;
  title: string;
  guideId?: GuideId;
  mode: LessonSessionConfig['mode'];
  xpEarned: number;
  accuracy: number;
  correctCount: number;
  totalUnique: number;
  correctQuestionIds: string[];
  wrongQuestionIds: string[];
  elapsedSeconds: number;
}

interface LessonPlayerProps {
  session: LessonSessionConfig;
  heartsMode: 'unlimited' | 'classic';
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onExit: () => void;
  onFinish: (result: LessonSessionResult) => void;
}

function shuffleWithSeed<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const QUESTION_TYPE_LABELS: Record<Question['type'], string> = {
  multiple_choice: 'Marcar opción',
  true_false: 'Verdadero o Falso',
  fill_blank: 'Completar fórmula / paso',
  input: 'Escribir respuesta',
  matching: 'Emparejar pares',
  order_steps: 'Ordenar pasos',
};

const CORRECT_PRAISES = [
  '¡Exacto!',
  '¡Muy bien!',
  '¡Excelente dominio!',
  '¡Así se responde en EX2!',
  '¡Perfecto!',
  '¡Nivel 1EST20 desbloqueado!',
];

const MATH_KEYS_NUMERIC = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '/', '-', 'e^', '(', ')'];
const MATH_KEYS_SYMBOLIC = [
  'λ',
  'μ',
  'σ',
  'τ',
  'ω',
  'π',
  'Φ',
  'ρ',
  '²',
  '√(',
  'e^',
  '∞',
  '/',
  '*',
  '+',
  '-',
  '(',
  ')',
];

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  session,
  heartsMode,
  soundEnabled,
  hapticsEnabled,
  onExit,
  onFinish,
}) => {
  const [queue, setQueue] = useState<Question[]>(() => [...session.questions]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRetryRound, setIsRetryRound] = useState(false);

  // Tracking first-attempt results per unique question ID
  const [firstAttemptMap, setFirstAttemptMap] = useState<Record<string, boolean>>({});
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Per-question interaction state
  const [selectedMc, setSelectedMc] = useState<number | null>(null);
  const [selectedTf, setSelectedTf] = useState<boolean | null>(null);
  const [filledBlanks, setFilledBlanks] = useState<(number | null)[]>([]);
  const [inputText, setInputText] = useState('');
  const [orderSelected, setOrderSelected] = useState<number[]>([]);

  // Matching interaction state
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<number | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<number, number>>({});
  const [matchWrongFlash, setMatchWrongFlash] = useState<{ left: number; right: number } | null>(null);
  const [matchMistakes, setMatchMistakes] = useState(0);

  // Checking / feedback state
  const [feedback, setFeedback] = useState<{
    checked: boolean;
    isCorrect: boolean;
    correctDisplay?: string;
    praise?: string;
  }>({ checked: false, isCorrect: false });

  // Timer & completion state
  const startTimeRef = useRef<number>(Date.now());
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(session.timedSeconds ?? null);
  const [finished, setFinished] = useState(false);
  const [finalResult, setFinalResult] = useState<LessonSessionResult | null>(null);
  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);

  const currentQuestion: Question | undefined = queue[currentIndex];
  const totalUnique = session.questions.length;
  const answeredUniqueCount = Object.keys(firstAttemptMap).length;
  const progressPct = Math.min(100, Math.round(((currentIndex + (feedback.checked ? 1 : 0)) / Math.max(queue.length, 1)) * 100));

  // Deterministic per-attempt shuffle seed so options don't jump on re-render
  const attemptSeed = `${session.id}-${currentIndex}-${currentQuestion?.id ?? ''}`;

  const mcShuffled = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'multiple_choice') return [];
    const indexed = currentQuestion.options.map((opt, origIdx) => ({ opt, origIdx }));
    return shuffleWithSeed(indexed, attemptSeed);
  }, [currentQuestion, attemptSeed]);

  const fillBank = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'fill_blank') return [];
    const combined = [...currentQuestion.blanks, ...currentQuestion.distractors].map((text, idx) => ({
      id: idx,
      text,
    }));
    return shuffleWithSeed(combined, attemptSeed);
  }, [currentQuestion, attemptSeed]);

  const matchingData = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'matching') return null;
    const leftItems = currentQuestion.pairs.map((p, idx) => ({ origIdx: idx, text: p.left }));
    const rightItems = shuffleWithSeed(
      currentQuestion.pairs.map((p, idx) => ({ origIdx: idx, text: p.right })),
      attemptSeed + '-r'
    );
    return { leftItems, rightItems };
  }, [currentQuestion, attemptSeed]);

  const orderPool = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'order_steps') return [];
    const items = currentQuestion.steps.map((text, origIdx) => ({ origIdx, text }));
    const shuffled = shuffleWithSeed(items, attemptSeed + '-ord');
    // Ensure not already in exact sorted order if >= 2 items
    if (shuffled.length >= 2 && shuffled.every((x, i) => x.origIdx === i)) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    return shuffled;
  }, [currentQuestion, attemptSeed]);

  // Reset per-question interaction state whenever currentIndex changes
  useEffect(() => {
    if (!currentQuestion) return;
    setSelectedMc(null);
    setSelectedTf(null);
    setFilledBlanks(currentQuestion.type === 'fill_blank' ? currentQuestion.blanks.map(() => null) : []);
    setInputText('');
    setOrderSelected([]);
    setMatchSelectedLeft(null);
    setMatchedPairs({});
    setMatchWrongFlash(null);
    setMatchMistakes(0);
    setShowHint(false);
    setFeedback({ checked: false, isCorrect: false });
  }, [currentIndex, currentQuestion]);

  // Optional countdown timer for Exam Mode
  useEffect(() => {
    if (remainingSeconds === null || finished) return;
    if (remainingSeconds <= 0) {
      completeSession(firstAttemptMap);
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, finished]);

  const completeSession = (attemptMap: Record<string, boolean>) => {
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const correctQuestionIds: string[] = [];
    const wrongQuestionIds: string[] = [];

    for (const q of session.questions) {
      if (attemptMap[q.id] === true) {
        correctQuestionIds.push(q.id);
      } else {
        wrongQuestionIds.push(q.id);
      }
    }

    const correctCount = correctQuestionIds.length;
    const accuracy = totalUnique > 0 ? Math.round((correctCount / totalUnique) * 100) : 0;
    const comboBonus = Math.min(maxCombo * 2, 15);
    const perfectBonus = accuracy === 100 ? 10 : 0;
    const xpEarned = Math.max(5, Math.round((session.xpBase * Math.max(accuracy, 30)) / 100) + comboBonus + perfectBonus);

    const res: LessonSessionResult = {
      sessionId: session.id,
      title: session.title,
      guideId: session.guideId,
      mode: session.mode,
      xpEarned,
      accuracy,
      correctCount,
      totalUnique,
      correctQuestionIds,
      wrongQuestionIds,
      elapsedSeconds,
    };

    playLessonCompleteSound(soundEnabled);
    triggerHaptic('success', hapticsEnabled);
    setFinalResult(res);
    setFinished(true);
  };

  const canCheck = useMemo(() => {
    if (!currentQuestion || feedback.checked) return false;
    switch (currentQuestion.type) {
      case 'multiple_choice':
        return selectedMc !== null;
      case 'true_false':
        return selectedTf !== null;
      case 'fill_blank':
        return filledBlanks.length === currentQuestion.blanks.length && filledBlanks.every((b) => b !== null);
      case 'input':
        return inputText.trim().length > 0;
      case 'matching':
        return Object.keys(matchedPairs).length === currentQuestion.pairs.length;
      case 'order_steps':
        return orderSelected.length === currentQuestion.steps.length;
    }
  }, [currentQuestion, feedback.checked, selectedMc, selectedTf, filledBlanks, inputText, matchedPairs, orderSelected]);

  const handleCheck = () => {
    if (!currentQuestion || !canCheck) return;

    let isCorrect = false;
    let correctDisplay: string | undefined;

    if (currentQuestion.type === 'multiple_choice') {
      const q = currentQuestion as MultipleChoiceQuestion;
      isCorrect = selectedMc === q.correctIndex;
      correctDisplay = q.options[q.correctIndex];
    } else if (currentQuestion.type === 'true_false') {
      const q = currentQuestion as TrueFalseQuestion;
      isCorrect = selectedTf === q.correct;
      correctDisplay = q.correct ? 'Verdadero' : 'Falso';
    } else if (currentQuestion.type === 'fill_blank') {
      const q = currentQuestion as FillBlankQuestion;
      isCorrect = q.blanks.every((expected, slotIdx) => {
        const bankId = filledBlanks[slotIdx];
        const chosen = fillBank.find((b) => b.id === bankId)?.text;
        return chosen === expected;
      });
      correctDisplay = q.blanks.join('  ·  ');
    } else if (currentQuestion.type === 'input') {
      const q = currentQuestion as InputQuestion;
      isCorrect = gradeInputQuestion(q, inputText);
      correctDisplay = q.displayAnswer;
    } else if (currentQuestion.type === 'matching') {
      const q = currentQuestion as MatchingQuestion;
      isCorrect = matchMistakes <= 1;
      correctDisplay = q.pairs.map((p) => `${p.left} $\\leftrightarrow$ ${p.right}`).join('\n');
    } else if (currentQuestion.type === 'order_steps') {
      const q = currentQuestion as OrderStepsQuestion;
      isCorrect = orderSelected.every((origIdx, pos) => origIdx === pos);
      correctDisplay = q.steps.map((s, i) => `**${i + 1}.** ${s}`).join('\n');
    }

    // Record first attempt result for accuracy & mistake tracking
    setFirstAttemptMap((prev) => {
      if (prev[currentQuestion.id] !== undefined) return prev;
      return { ...prev, [currentQuestion.id]: isCorrect };
    });

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      playCorrectSound(soundEnabled, nextCombo);
      triggerHaptic('success', hapticsEnabled);
    } else {
      setCombo(0);
      playWrongSound(soundEnabled);
      triggerHaptic('error', hapticsEnabled);

      if (heartsMode === 'classic' && session.mode !== 'exam') {
        setHearts((prev) => {
          const next = Math.max(0, prev - 1);
          if (next === 0) setOutOfHearts(true);
          return next;
        });
      }

      // Classic Duolingo mistake re-queue at end of lesson (except timed exam)
      if (session.mode !== 'exam') {
        setQueue((prev) => {
          // Avoid re-queuing the same question more than once
          const alreadyQueuedAhead = prev.slice(currentIndex + 1).some((item) => item.id === currentQuestion.id);
          if (alreadyQueuedAhead) return prev;
          return [...prev, currentQuestion];
        });
      }
    }

    setFeedback({
      checked: true,
      isCorrect,
      correctDisplay,
      praise: CORRECT_PRAISES[(currentIndex + combo) % CORRECT_PRAISES.length],
    });
  };

  const handleContinue = () => {
    playTapSound(soundEnabled);
    if (outOfHearts) return;

    const nextIdx = currentIndex + 1;
    if (nextIdx >= queue.length) {
      completeSession(firstAttemptMap);
      return;
    }

    if (nextIdx >= totalUnique && !isRetryRound) {
      setIsRetryRound(true);
    }
    setCurrentIndex(nextIdx);
  };

  // Fill-in-the-blank helpers
  const handleSelectTile = (bankId: number) => {
    if (feedback.checked) return;
    if (filledBlanks.includes(bankId)) return;
    const emptyIdx = filledBlanks.findIndex((x) => x === null);
    if (emptyIdx === -1) return;
    playTapSound(soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
    setFilledBlanks((prev) => {
      const next = [...prev];
      next[emptyIdx] = bankId;
      return next;
    });
  };

  const handleClearSlot = (slotIdx: number) => {
    if (feedback.checked) return;
    if (filledBlanks[slotIdx] === null) return;
    playTapSound(soundEnabled);
    setFilledBlanks((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
  };

  // Matching helpers
  const handleMatchRightClick = (rightOrigIdx: number) => {
    if (feedback.checked || matchSelectedLeft === null) return;
    if (Object.values(matchedPairs).includes(rightOrigIdx)) return;

    if (matchSelectedLeft === rightOrigIdx) {
      playCorrectSound(soundEnabled, 1);
      triggerHaptic('tap', hapticsEnabled);
      const nextPairs = { ...matchedPairs, [matchSelectedLeft]: rightOrigIdx };
      setMatchedPairs(nextPairs);
      setMatchSelectedLeft(null);
      setMatchWrongFlash(null);
    } else {
      playWrongSound(soundEnabled);
      triggerHaptic('error', hapticsEnabled);
      setMatchMistakes((m) => m + 1);
      setMatchWrongFlash({ left: matchSelectedLeft, right: rightOrigIdx });
      window.setTimeout(() => {
        setMatchWrongFlash(null);
        setMatchSelectedLeft(null);
      }, 480);
    }
  };

  // Order steps helpers
  const handlePickOrderStep = (origIdx: number) => {
    if (feedback.checked) return;
    playTapSound(soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
    if (orderSelected.includes(origIdx)) {
      setOrderSelected((prev) => prev.filter((x) => x !== origIdx));
    } else {
      setOrderSelected((prev) => [...prev, origIdx]);
    }
  };

  // Math keypad insert helper
  const insertMathKey = (token: string) => {
    if (feedback.checked) return;
    playTapSound(soundEnabled);
    triggerHaptic('tap', hapticsEnabled);
    setInputText((prev) => prev + token);
  };

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  // OUT OF HEARTS OVERLAY (Classic Mode only)
  if (outOfHearts) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white dark:bg-[#131F24] p-6 text-center">
        <div className="w-24 h-24 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center mb-5 animate-duo-pop">
          <Heart className="w-12 h-12 text-rose-500" />
        </div>
        <h2 className="text-2xl font-extrabold mb-2">¡Te quedaste sin corazones!</h2>
        <p className="text-slate-600 dark:text-slate-300 max-w-sm mb-6">
          Puedes recargar vidas al instante para seguir estudiando o cambiar a{' '}
          <strong>Modo Estudio Infinito (∞)</strong> en tu Perfil.
        </p>
        <div className="w-full max-w-sm space-y-3">
          <button
            onClick={() => {
              setHearts(5);
              setOutOfHearts(false);
            }}
            className="duo-btn w-full py-3.5 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] text-white font-extrabold tracking-wide"
          >
            RECARGAR 5 CORAZONES Y SEGUIR
          </button>
          <button
            onClick={onExit}
            className="duo-btn w-full py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border-b-4 border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200"
          >
            SALIR DE LA LECCIÓN
          </button>
        </div>
      </div>
    );
  }

  // COMPLETION / CELEBRATION SCREEN
  if (finished && finalResult) {
    const stars = finalResult.accuracy >= 95 ? 3 : finalResult.accuracy >= 75 ? 2 : finalResult.accuracy >= 50 ? 1 : 0;
    const missedQuestions = session.questions.filter((q) => finalResult.wrongQuestionIds.includes(q.id));

    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col overflow-y-auto pt-safe pb-safe">
        <div className="flex-1 flex flex-col items-center px-5 py-8 max-w-xl mx-auto w-full">
          <div className="relative mb-4 animate-duo-pop">
            <div className="w-28 h-28 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shadow-lg border-4 border-[#FFC800]">
              {finalResult.accuracy === 100 ? (
                <Award className="w-14 h-14 text-[#FF9600]" />
              ) : (
                <Sparkles className="w-14 h-14 text-[#FFC800]" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 mb-3">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-8 h-8 ${
                  n <= stars ? 'text-[#FFC800] fill-[#FFC800] animate-duo-pop' : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>

          <h1 className="text-2xl font-black text-center mb-1">
            {finalResult.accuracy === 100
              ? '¡Lección Legendaria!'
              : finalResult.accuracy >= 75
              ? '¡Lección Completada!'
              : '¡Buen repaso, sigue afinando!'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center mb-6">{session.title}</p>

          {/* Duolingo 3-stat cards */}
          <div className="grid grid-cols-3 gap-3 w-full mb-6">
            <div className="rounded-2xl border-2 border-[#FFC800] bg-amber-50/70 dark:bg-amber-950/30 p-3 text-center">
              <div className="text-[11px] font-extrabold uppercase text-amber-600 dark:text-amber-400">XP Ganados</div>
              <div className="text-2xl font-black text-[#FF9600] mt-1">+{finalResult.xpEarned}</div>
            </div>
            <div className="rounded-2xl border-2 border-[#58CC02] bg-lime-50/70 dark:bg-lime-950/30 p-3 text-center">
              <div className="text-[11px] font-extrabold uppercase text-[#46A302] dark:text-[#89E219]">Precisión</div>
              <div className="text-2xl font-black text-[#58CC02] mt-1">{finalResult.accuracy}%</div>
            </div>
            <div className="rounded-2xl border-2 border-[#1CB0F6] bg-sky-50/70 dark:bg-sky-950/30 p-3 text-center">
              <div className="text-[11px] font-extrabold uppercase text-sky-600 dark:text-sky-400">Tiempo</div>
              <div className="text-2xl font-black text-[#1CB0F6] mt-1">{formatClock(finalResult.elapsedSeconds)}</div>
            </div>
          </div>

          <div className="w-full rounded-2xl bg-slate-100 dark:bg-slate-800/70 px-4 py-3 mb-5 flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Aciertos al primer intento</span>
            <span className="font-black">
              {finalResult.correctCount} / {finalResult.totalUnique}
            </span>
          </div>

          {missedQuestions.length > 0 && (
            <div className="w-full mb-6">
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-rose-500 mb-2 flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" />
                Para reforzar ({missedQuestions.length} guardadas en Repasar Fallos)
              </h3>
              <div className="space-y-2">
                {missedQuestions.map((mq) => {
                  const isOpen = expandedReviewId === mq.id;
                  return (
                    <div
                      key={mq.id}
                      className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 overflow-hidden"
                    >
                      <button
                        onClick={() => setExpandedReviewId(isOpen ? null : mq.id)}
                        className="w-full text-left px-4 py-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400">{mq.sourceTag}</div>
                          <div className="text-sm font-semibold line-clamp-2">
                            <MathText text={mq.prompt} />
                          </div>
                        </div>
                        <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 pt-1 text-sm border-t border-rose-200/70 dark:border-rose-900/50 text-slate-700 dark:text-slate-200">
                          <MathText text={mq.explanation} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            onClick={() => onFinish(finalResult)}
            className="duo-btn w-full py-4 rounded-2xl text-white font-black tracking-wide text-base shadow-md mt-auto"
            style={{ backgroundColor: session.accentColor, borderBottom: `4px solid ${session.accentDark}` }}
          >
            CONTINUAR
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col pt-safe">
      {/* TOP BAR */}
      <header className="px-4 pt-2 pb-3 flex items-center gap-3 max-w-2xl mx-auto w-full">
        <button
          onClick={onExit}
          aria-label="Cerrar lección"
          className="p-2 -ml-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 active:scale-95"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Progress Bar */}
        <div className="flex-1 h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-300 ease-out relative"
            style={{
              width: `${Math.max(progressPct, 6)}%`,
              backgroundColor: session.accentColor,
            }}
          >
            <div className="absolute top-1 left-2 right-2 h-1 rounded-full bg-white/30" />
          </div>
        </div>

        {/* Right Status (Timer or Combo or Hearts) */}
        <div className="flex items-center gap-2 shrink-0">
          {remainingSeconds !== null && (
            <div
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold ${
                remainingSeconds < 120
                  ? 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300'
                  : 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {formatClock(remainingSeconds)}
            </div>
          )}

          {combo >= 2 && (
            <div className="flex items-center gap-0.5 px-2 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#FF9600] text-xs font-black animate-duo-pop">
              <Flame className="w-3.5 h-3.5 fill-[#FF9600]" />
              {combo}
            </div>
          )}

          {session.mode !== 'exam' && (
            <div className="flex items-center gap-1 text-rose-500 font-extrabold text-sm">
              {heartsMode === 'unlimited' ? (
                <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500">
                  <Heart className="w-4 h-4 fill-rose-500" />
                  <InfinityIcon className="w-4 h-4" />
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Heart className="w-5 h-5 fill-rose-500" />
                  {hearts}
                </span>
              )}
            </div>
          )}
        </div>
      </header>

      {/* RETRY BANNER */}
      {isRetryRound && (
        <div className="px-4 pb-2 max-w-2xl mx-auto w-full">
          <div className="rounded-xl bg-amber-100 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 px-3 py-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <RotateCcw className="w-3.5 h-3.5" />
            Repasemos los ejercicios que fallaste antes ({currentIndex - totalUnique + 1} de {queue.length - totalUnique})
          </div>
        </div>
      )}

      {/* MAIN EXERCISE BODY */}
      <main className="flex-1 overflow-y-auto px-4 pb-44 max-w-2xl mx-auto w-full">
        {/* Source & Type Badges */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span
            className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg text-white"
            style={{ backgroundColor: session.accentColor }}
          >
            {QUESTION_TYPE_LABELS[currentQuestion.type]}
          </span>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {currentQuestion.sourceTag}
          </span>
          <span className="ml-auto text-xs font-bold text-slate-400">
            {Math.min(answeredUniqueCount + (feedback.checked ? 0 : 1), totalUnique)}/{totalUnique}
          </span>
        </div>

        {/* Optional Problem Context Box */}
        {currentQuestion.contextBox && (
          <div
            className="mb-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-sm leading-relaxed"
            style={{ borderLeftWidth: '5px', borderLeftColor: session.accentColor }}
          >
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
              Datos del problema
            </div>
            <MathText text={currentQuestion.contextBox} />
          </div>
        )}

        {/* Question Prompt */}
        <h2 className="text-[17px] sm:text-lg font-extrabold leading-snug mb-4">
          <MathText text={currentQuestion.prompt} />
        </h2>

        {/* === MECHANIC 1: MULTIPLE CHOICE === */}
        {currentQuestion.type === 'multiple_choice' && (
          <div className="space-y-2.5">
            {mcShuffled.map(({ opt, origIdx }, dispIdx) => {
              const isSelected = selectedMc === origIdx;
              const isCorrectOption = origIdx === currentQuestion.correctIndex;
              let cardClass =
                'border-2 border-slate-200 dark:border-slate-700 border-b-4 bg-white dark:bg-[#1B2B33] hover:bg-slate-50 dark:hover:bg-[#223640]';

              if (feedback.checked) {
                if (isCorrectOption) {
                  cardClass =
                    'border-2 border-[#58CC02] border-b-4 bg-[#D7FFB8]/60 dark:bg-[#193A1E] text-[#2F6E00] dark:text-[#A5F36B]';
                } else if (isSelected && !isCorrectOption) {
                  cardClass =
                    'border-2 border-rose-500 border-b-4 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 animate-duo-shake';
                } else {
                  cardClass = 'border-2 border-slate-200/60 dark:border-slate-800 opacity-55';
                }
              } else if (isSelected) {
                cardClass =
                  'border-2 border-[#1CB0F6] border-b-4 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100';
              }

              return (
                <button
                  key={origIdx}
                  disabled={feedback.checked}
                  onClick={() => {
                    playTapSound(soundEnabled);
                    triggerHaptic('tap', hapticsEnabled);
                    setSelectedMc(origIdx);
                  }}
                  className={`duo-btn w-full text-left rounded-2xl p-3.5 flex items-start gap-3 transition-colors ${cardClass}`}
                >
                  <span
                    className={`w-7 h-7 shrink-0 rounded-lg border-2 flex items-center justify-center text-xs font-black mt-0.5 ${
                      isSelected && !feedback.checked
                        ? 'border-[#1CB0F6] bg-[#1CB0F6] text-white'
                        : feedback.checked && isCorrectOption
                        ? 'border-[#58CC02] bg-[#58CC02] text-white'
                        : feedback.checked && isSelected
                        ? 'border-rose-500 bg-rose-500 text-white'
                        : 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {String.fromCharCode(65 + dispIdx)}
                  </span>
                  <div className="flex-1 text-[15px] font-semibold leading-snug">
                    <MathText text={opt} />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* === MECHANIC 2: TRUE / FALSE (TRAMPAS) === */}
        {currentQuestion.type === 'true_false' && (
          <div className="space-y-3">
            {currentQuestion.trapLabel && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-xs font-extrabold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {currentQuestion.trapLabel}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 pt-1">
              {[
                { val: true, label: 'Verdadero', icon: CheckCircle2 },
                { val: false, label: 'Falso', icon: XCircle },
              ].map(({ val, label, icon: Icon }) => {
                const isSelected = selectedTf === val;
                const isRight = currentQuestion.correct === val;
                let cls =
                  'border-2 border-slate-200 dark:border-slate-700 border-b-4 bg-white dark:bg-[#1B2B33]';

                if (feedback.checked) {
                  if (isRight) cls = 'border-2 border-[#58CC02] border-b-4 bg-[#D7FFB8]/70 dark:bg-[#193A1E]';
                  else if (isSelected) cls = 'border-2 border-rose-500 border-b-4 bg-rose-50 dark:bg-rose-950/50 animate-duo-shake';
                  else cls = 'border-2 border-slate-200 dark:border-slate-800 opacity-50';
                } else if (isSelected) {
                  cls = 'border-2 border-[#1CB0F6] border-b-4 bg-sky-50 dark:bg-sky-950/40';
                }

                return (
                  <button
                    key={label}
                    disabled={feedback.checked}
                    onClick={() => {
                      playTapSound(soundEnabled);
                      triggerHaptic('tap', hapticsEnabled);
                      setSelectedTf(val);
                    }}
                    className={`duo-btn rounded-2xl p-5 flex flex-col items-center justify-center gap-2 ${cls}`}
                  >
                    <Icon
                      className={`w-8 h-8 ${
                        val ? 'text-[#58CC02]' : 'text-rose-500'
                      }`}
                    />
                    <span className="font-extrabold text-base">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* === MECHANIC 3: FILL IN THE BLANK (WORD/FORMULA BANK) === */}
        {currentQuestion.type === 'fill_blank' && (
          <div className="space-y-5">
            <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#1B2B33] p-4 leading-loose text-[15px] font-semibold">
              {currentQuestion.template.split(/(___\d+___)/g).map((part, idx) => {
                const match = part.match(/^___(\d+)___$/);
                if (!match) {
                  return <MathText key={idx} text={part} />;
                }
                const slotIdx = Number(match[1]);
                const bankId = filledBlanks[slotIdx];
                const tile = bankId !== null ? fillBank.find((b) => b.id === bankId) : null;
                const isSlotCorrect =
                  feedback.checked && tile?.text === currentQuestion.blanks[slotIdx];

                let slotClass =
                  'border-2 border-dashed border-slate-400 dark:border-slate-500 bg-white/80 dark:bg-slate-900/50 text-slate-400 min-w-[78px]';
                if (tile) {
                  slotClass =
                    'border-2 border-[#1CB0F6] border-b-4 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-100';
                }
                if (feedback.checked) {
                  slotClass = isSlotCorrect
                    ? 'border-2 border-[#58CC02] border-b-4 bg-[#D7FFB8] dark:bg-[#193A1E] text-[#2F6E00] dark:text-[#A5F36B]'
                    : 'border-2 border-rose-500 border-b-4 bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-200';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={feedback.checked || !tile}
                    onClick={() => handleClearSlot(slotIdx)}
                    className={`inline-flex items-center justify-center align-middle mx-1 my-1 px-3 py-1 rounded-xl text-sm font-extrabold transition-all ${slotClass}`}
                  >
                    {tile ? <MathText text={tile.text} /> : `#${slotIdx + 1}`}
                  </button>
                );
              })}
            </div>

            <div>
              <div className="text-xs font-extrabold uppercase tracking-wide text-slate-400 mb-2">
                Toca las fichas para completar los espacios
              </div>
              <div className="flex flex-wrap gap-2">
                {fillBank.map((tile) => {
                  const used = filledBlanks.includes(tile.id);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={feedback.checked || used}
                      onClick={() => handleSelectTile(tile.id)}
                      className={`duo-btn px-3.5 py-2.5 rounded-2xl text-sm font-bold border-2 border-b-4 transition-all ${
                        used
                          ? 'bg-slate-200/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-transparent select-none'
                          : 'bg-white dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 hover:border-[#1CB0F6]'
                      }`}
                    >
                      <span className={used ? 'opacity-0' : 'opacity-100'}>
                        <MathText text={tile.text} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === MECHANIC 4: WRITE / INPUT ANSWER + MATH KEYPAD === */}
        {currentQuestion.type === 'input' && (
          <div className="space-y-3">
            <div className="relative">
              <input
                type="text"
                inputMode={currentQuestion.keypadMode === 'numeric' ? 'decimal' : 'text'}
                disabled={feedback.checked}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canCheck) handleCheck();
                }}
                placeholder={currentQuestion.placeholder ?? 'Escribe tu respuesta (ej. 0.25, 1/4, lambda*t)...'}
                className={`w-full rounded-2xl border-2 px-4 py-4 text-lg font-bold outline-none transition-colors bg-slate-50 dark:bg-[#1B2B33] ${
                  feedback.checked
                    ? feedback.isCorrect
                      ? 'border-[#58CC02] bg-[#D7FFB8]/40 dark:bg-[#193A1E]'
                      : 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'
                    : 'border-slate-300 dark:border-slate-700 focus:border-[#1CB0F6]'
                }`}
              />
              {currentQuestion.unitHint && (
                <div className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Formato aceptado: <MathText text={currentQuestion.unitHint} />
                </div>
              )}
            </div>

            {/* Quick Math Keypad for Android */}
            {!feedback.checked && currentQuestion.keypadMode !== 'text' && (
              <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-2.5">
                <div className="flex items-center justify-between mb-1.5 px-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                    Teclado matemático rápido
                  </span>
                  <button
                    type="button"
                    onClick={() => setInputText((prev) => prev.slice(0, -1))}
                    className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-rose-500 px-2 py-0.5 rounded-lg"
                  >
                    <Delete className="w-3.5 h-3.5" />
                    Borrar
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {(currentQuestion.keypadMode === 'numeric' ? MATH_KEYS_NUMERIC : MATH_KEYS_SYMBOLIC).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => insertMathKey(key)}
                      className="duo-btn py-2 rounded-xl bg-white dark:bg-[#1B2B33] border border-slate-200 dark:border-slate-700 border-b-2 text-sm font-extrabold active:bg-sky-50"
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* === MECHANIC 5: MATCHING PAIRS === */}
        {currentQuestion.type === 'matching' && matchingData && (
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Toca un elemento de la izquierda y luego su pareja a la derecha ({Object.keys(matchedPairs).length}/
              {currentQuestion.pairs.length} emparejados)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Left Column */}
              <div className="space-y-2">
                {matchingData.leftItems.map((item) => {
                  const isMatched = matchedPairs[item.origIdx] !== undefined;
                  const isSelected = matchSelectedLeft === item.origIdx;
                  const isWrong = matchWrongFlash?.left === item.origIdx;

                  return (
                    <button
                      key={item.origIdx}
                      disabled={feedback.checked || isMatched}
                      onClick={() => {
                        playTapSound(soundEnabled);
                        triggerHaptic('tap', hapticsEnabled);
                        setMatchSelectedLeft(item.origIdx);
                      }}
                      className={`duo-btn w-full min-h-[60px] px-3 py-2.5 rounded-2xl border-2 border-b-4 text-left text-xs sm:text-sm font-bold transition-all ${
                        isMatched
                          ? 'border-[#58CC02]/40 bg-[#D7FFB8]/40 dark:bg-[#193A1E]/40 opacity-55'
                          : isWrong
                          ? 'border-rose-500 bg-rose-100 dark:bg-rose-950/60 animate-duo-shake'
                          : isSelected
                          ? 'border-[#1CB0F6] bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33]'
                      }`}
                    >
                      <MathText text={item.text} />
                    </button>
                  );
                })}
              </div>

              {/* Right Column */}
              <div className="space-y-2">
                {matchingData.rightItems.map((item) => {
                  const isMatched = Object.values(matchedPairs).includes(item.origIdx);
                  const isWrong = matchWrongFlash?.right === item.origIdx;

                  return (
                    <button
                      key={item.origIdx}
                      disabled={feedback.checked || isMatched || matchSelectedLeft === null}
                      onClick={() => handleMatchRightClick(item.origIdx)}
                      className={`duo-btn w-full min-h-[60px] px-3 py-2.5 rounded-2xl border-2 border-b-4 text-left text-xs sm:text-sm font-bold transition-all ${
                        isMatched
                          ? 'border-[#58CC02]/40 bg-[#D7FFB8]/40 dark:bg-[#193A1E]/40 opacity-55'
                          : isWrong
                          ? 'border-rose-500 bg-rose-100 dark:bg-rose-950/60 animate-duo-shake'
                          : matchSelectedLeft !== null
                          ? 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1B2B33] hover:border-[#1CB0F6]'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] opacity-90'
                      }`}
                    >
                      <MathText text={item.text} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === MECHANIC 6: ORDER STEPS === */}
        {currentQuestion.type === 'order_steps' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
                Tu secuencia ordenada ({orderSelected.length}/{currentQuestion.steps.length})
              </div>
              {orderSelected.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-sm text-slate-400 font-semibold">
                  Toca los pasos de abajo en el orden lógico correcto
                </div>
              ) : (
                <div className="space-y-2">
                  {orderSelected.map((origIdx, pos) => {
                    const text = currentQuestion.steps[origIdx];
                    const isRightPos = feedback.checked && origIdx === pos;
                    return (
                      <button
                        key={origIdx}
                        disabled={feedback.checked}
                        onClick={() => handlePickOrderStep(origIdx)}
                        className={`duo-btn w-full text-left rounded-2xl p-3 border-2 border-b-4 flex items-start gap-2.5 text-sm font-semibold ${
                          feedback.checked
                            ? isRightPos
                              ? 'border-[#58CC02] bg-[#D7FFB8]/60 dark:bg-[#193A1E]'
                              : 'border-rose-500 bg-rose-50 dark:bg-rose-950/50'
                            : 'border-[#1CB0F6] bg-sky-50 dark:bg-sky-950/40'
                        }`}
                      >
                        <span className="w-6 h-6 shrink-0 rounded-full bg-[#1CB0F6] text-white text-xs font-black flex items-center justify-center">
                          {pos + 1}
                        </span>
                        <span className="flex-1">
                          <MathText text={text} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wide text-slate-400">
                Pasos disponibles
              </div>
              {orderPool.map((item) => {
                const picked = orderSelected.includes(item.origIdx);
                if (picked) return null;
                return (
                  <button
                    key={item.origIdx}
                    disabled={feedback.checked}
                    onClick={() => handlePickOrderStep(item.origIdx)}
                    className="duo-btn w-full text-left rounded-2xl p-3 border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] text-sm font-semibold"
                  >
                    <MathText text={item.text} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* HINT BUTTON (hidden during Exam mode) */}
        {currentQuestion.hint && !feedback.checked && session.mode !== 'exam' && (
          <div className="mt-5">
            {!showHint ? (
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  setShowHint(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-600 dark:text-amber-400 hover:underline"
              >
                <Lightbulb className="w-4 h-4" />
                Ver pista de la guía
              </button>
            ) : (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-900 dark:text-amber-100 animate-duo-pop">
                <div className="text-[11px] font-extrabold uppercase text-amber-600 dark:text-amber-400 mb-0.5 flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5" /> Pista
                </div>
                <MathText text={currentQuestion.hint} />
              </div>
            )}
          </div>
        )}
      </main>

      {/* BOTTOM ACTION / FEEDBACK SHEET */}
      <footer className="fixed bottom-0 left-0 right-0 z-20">
        {!feedback.checked ? (
          <div className="bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-4 pt-3 pb-safe">
            <div className="max-w-2xl mx-auto">
              <button
                disabled={!canCheck}
                onClick={handleCheck}
                className={`duo-btn w-full py-3.5 rounded-2xl font-black tracking-wide text-base transition-all ${
                  canCheck
                    ? 'text-white shadow-sm'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 border-b-4 border-slate-300 dark:border-slate-900 cursor-not-allowed'
                }`}
                style={
                  canCheck
                    ? { backgroundColor: session.accentColor, borderBottom: `4px solid ${session.accentDark}` }
                    : undefined
                }
              >
                COMPROBAR
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`animate-duo-slide-up border-t-2 px-4 pt-4 pb-safe shadow-2xl ${
              feedback.isCorrect
                ? 'bg-[#D7FFB8] dark:bg-[#17351B] border-[#58CC02] text-[#2B6400] dark:text-[#BDF88E]'
                : 'bg-[#FFDFE0] dark:bg-[#3A161A] border-rose-500 text-rose-900 dark:text-rose-100'
            }`}
          >
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="flex items-start gap-2.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    feedback.isCorrect ? 'bg-[#58CC02] text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  {feedback.isCorrect ? <Check className="w-5 h-5 stroke-[3]" /> : <X className="w-5 h-5 stroke-[3]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-lg leading-tight">
                    {feedback.isCorrect ? feedback.praise : 'Solución oficial de la guía:'}
                  </div>
                  {!feedback.isCorrect && feedback.correctDisplay && (
                    <div className="mt-1 px-3 py-1.5 rounded-xl bg-white/70 dark:bg-black/25 text-sm font-extrabold">
                      <MathText text={feedback.correctDisplay} />
                    </div>
                  )}
                </div>
              </div>

              <div className="max-h-36 overflow-y-auto rounded-xl bg-white/65 dark:bg-black/20 px-3 py-2 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                <MathText text={currentQuestion.explanation} />
              </div>

              <button
                onClick={handleContinue}
                className={`duo-btn w-full py-3.5 rounded-2xl font-black tracking-wide text-white text-base ${
                  feedback.isCorrect
                    ? 'bg-[#58CC02] border-b-4 border-[#46A302]'
                    : 'bg-rose-500 border-b-4 border-rose-700'
                }`}
              >
                {currentIndex + 1 >= queue.length ? 'VER RESULTADOS' : 'CONTINUAR'}
              </button>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
};
