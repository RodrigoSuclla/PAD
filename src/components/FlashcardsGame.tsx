import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { Ex2Problem, FlashcardRating } from '../types/curriculum';
import { getExamById, TOPIC_MAP } from '../data/curriculum';
import { MathText } from './MathText';
import {
  playCorrectSound,
  playLessonCompleteSound,
  playTapSound,
  playWrongSound,
  triggerHaptic,
} from '../utils/sound';

interface FlashcardsGameProps {
  problems: Ex2Problem[];
  existingRatings: Record<string, FlashcardRating>;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onRateCard: (problemId: string, rating: FlashcardRating) => void;
  onFinishSession: (xpEarned: number, reviewedCount: number) => void;
  onExit: () => void;
}

export const FlashcardsGame: React.FC<FlashcardsGameProps> = ({
  problems,
  existingRatings,
  soundEnabled,
  hapticsEnabled,
  onRateCard,
  onFinishSession,
  onExit,
}) => {
  // Prioritize unrated & weak cards first (spaced repetition order)
  const orderedDeck = useMemo(() => {
    const priority = (p: Ex2Problem) => {
      const r = existingRatings[p.id];
      if (r === 'again') return 0;
      if (r === 'hard') return 1;
      if (!r) return 2;
      return 3;
    };
    return [...problems].sort((a, b) => priority(a) - priority(b));
  }, [problems, existingRatings]);

  const [deck, setDeck] = useState<Ex2Problem[]>(() => orderedDeck);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showStrategy, setShowStrategy] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [masteredInRun, setMasteredInRun] = useState(0);
  const [done, setDone] = useState(false);

  const current = deck[index];

  const handleRate = (rating: FlashcardRating) => {
    if (!current) return;
    onRateCard(current.id, rating);
    setReviewedCount((c) => c + 1);

    if (rating === 'mastered') {
      setMasteredInRun((m) => m + 1);
      playCorrectSound(soundEnabled, 2);
      triggerHaptic('success', hapticsEnabled);
    } else if (rating === 'hard') {
      playTapSound(soundEnabled);
      triggerHaptic('tap', hapticsEnabled);
    } else {
      playWrongSound(soundEnabled);
      triggerHaptic('error', hapticsEnabled);
      // Re-insert weak card a few slots later so the student masters it!
      setDeck((prev) => {
        const next = [...prev];
        const insertAt = Math.min(next.length, index + 4);
        next.splice(insertAt, 0, current);
        return next;
      });
    }

    const nextIdx = index + 1;
    if (nextIdx >= deck.length && rating !== 'again') {
      playLessonCompleteSound(soundEnabled);
      setDone(true);
    } else {
      setIndex(nextIdx);
      setFlipped(false);
      setShowStrategy(false);
    }
  };

  if (done || !current) {
    const xpEarned = Math.max(15, reviewedCount * 4 + masteredInRun * 3);
    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col items-center justify-center px-5 py-8 text-center pt-safe pb-safe">
        <div className="w-full max-w-md space-y-5">
          <div className="w-24 h-24 mx-auto rounded-full bg-purple-100 dark:bg-purple-950/60 border-4 border-purple-500 flex items-center justify-center animate-duo-pop">
            <Sparkles className="w-12 h-12 text-purple-600 dark:text-purple-300" />
          </div>
          <div>
            <h1 className="text-2xl font-black">¡Mazo EX2 Completado!</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Repasaste {reviewedCount} tarjetas · {masteredInRun} dominadas al instante
            </p>
          </div>
          <div className="rounded-2xl border-2 border-[#FFC800] bg-amber-50 dark:bg-amber-950/30 p-4">
            <div className="text-xs font-black uppercase text-amber-700 dark:text-amber-400">
              Recompensa de Estudio
            </div>
            <div className="text-3xl font-black text-[#FF9600] mt-1">+{xpEarned} XP</div>
          </div>
          <button
            onClick={() => onFinishSession(xpEarned, reviewedCount)}
            className="duo-btn w-full py-4 rounded-2xl bg-purple-600 border-b-4 border-purple-800 text-white font-black text-base"
          >
            VOLVER A MODOS DE JUEGO
          </button>
        </div>
      </div>
    );
  }

  const exam = getExamById(current.examId);
  const topic = TOPIC_MAP[current.topicId];
  const progressPct = Math.round(((index + 1) / deck.length) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 dark:bg-[#131F24] flex flex-col pt-safe pb-safe">
      {/* HEADER */}
      <header className="px-4 pt-2 pb-3 flex items-center gap-3 max-w-2xl mx-auto w-full">
        <button
          onClick={onExit}
          aria-label="Salir de Flashcards"
          className="p-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex-1 h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-purple-500 transition-all duration-300"
            style={{ width: `${Math.max(progressPct, 5)}%` }}
          />
        </div>

        <span className="text-xs font-black text-slate-500 dark:text-slate-300 tabular-nums shrink-0">
          {index + 1} / {deck.length}
        </span>
      </header>

      {/* CARD AREA */}
      <main className="flex-1 overflow-y-auto px-4 pb-6 max-w-2xl mx-auto w-full flex flex-col">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span
            className="text-xs font-black px-2.5 py-1 rounded-lg text-white"
            style={{ backgroundColor: exam.theme.primary }}
          >
            EX2 {exam.code} · P{current.number} ({current.points.toFixed(1)} pts)
          </span>
          <span
            className="text-xs font-black px-2.5 py-1 rounded-lg"
            style={{ backgroundColor: `${topic.color}22`, color: topic.dark }}
          >
            {topic.shortLabel}
          </span>
          <span className="ml-auto text-xs font-black uppercase text-purple-600 dark:text-purple-300">
            {flipped ? 'Solución' : 'Enunciado'}
          </span>
        </div>

        {!flipped ? (
          /* FRONT OF FLASHCARD */
          <div className="flex-1 rounded-3xl border-2 border-b-[5px] border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] p-5 flex flex-col shadow-sm animate-duo-pop">
            <h2 className="text-lg font-black leading-snug mb-3 text-slate-900 dark:text-white">
              <MathText text={current.title} />
            </h2>

            <div className="text-[15.5px] leading-relaxed text-slate-800 dark:text-slate-100 flex-1">
              <MathText text={current.officialStatement} boxedDisplay />
            </div>

            {showStrategy && (
              <div className="mt-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3.5 text-[14.5px] text-amber-950 dark:text-amber-100 animate-duo-pop">
                <div className="text-xs font-black uppercase text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1">
                  <Lightbulb className="w-4 h-4" /> Estrategia de ataque
                </div>
                <MathText text={current.strategySummary} />
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
              {!showStrategy && (
                <button
                  type="button"
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setShowStrategy(true);
                  }}
                  className="duo-btn px-4 py-3.5 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-b-4 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-black text-xs flex items-center gap-1.5"
                >
                  <Lightbulb className="w-4 h-4" />
                  PISTA
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playTapSound(soundEnabled);
                  triggerHaptic('tap', hapticsEnabled);
                  setFlipped(true);
                }}
                className="duo-btn flex-1 py-3.5 rounded-2xl bg-purple-600 border-b-4 border-purple-800 text-white font-black text-sm flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" />
                VOLTEAR Y VER SOLUCIÓN
              </button>
            </div>
          </div>
        ) : (
          /* BACK OF FLASHCARD */
          <div className="flex-1 rounded-3xl border-2 border-b-[5px] border-purple-300 dark:border-purple-800 bg-white dark:bg-[#1B2B33] p-5 flex flex-col shadow-sm animate-duo-pop">
            <div className="rounded-2xl bg-lime-50 dark:bg-lime-950/40 border border-lime-200 dark:border-lime-900/60 p-3.5 mb-4">
              <div className="text-xs font-black uppercase text-[#3E9000] dark:text-[#A5F36B] mb-1">
                Respuestas Finales
              </div>
              <div className="text-[15px] font-bold text-slate-900 dark:text-white">
                <MathText text={current.finalAnswers} />
              </div>
            </div>

            <div className="text-xs font-black uppercase text-slate-400 mb-2">
              Desarrollo Paso a Paso
            </div>
            <div className="text-[14.5px] leading-relaxed text-slate-800 dark:text-slate-100 flex-1 overflow-y-auto pr-1">
              <MathText text={current.fullSolution} boxedDisplay />
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-500">
                  ¿Qué tal la dominas?
                </span>
                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  className="text-xs font-extrabold text-purple-600 dark:text-purple-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ver enunciado
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRate('again')}
                  className="duo-btn py-3 px-2 rounded-2xl bg-rose-500 border-b-4 border-rose-700 text-white font-black text-xs"
                >
                  Otra vez
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('hard')}
                  className="duo-btn py-3 px-2 rounded-2xl bg-[#FF9600] border-b-4 border-[#CC7700] text-white font-black text-xs"
                >
                  Me costó
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('mastered')}
                  className="duo-btn py-3 px-2 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] text-white font-black text-xs flex items-center justify-center gap-1"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Dominada
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
