import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Timer,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { MultipleChoiceQuestion, Question, TrueFalseQuestion } from '../types/curriculum';
import { MathText } from './MathText';
import {
  playCorrectSound,
  playLessonCompleteSound,
  playTapSound,
  playWrongSound,
  triggerHaptic,
} from '../utils/sound';

export interface BlitzResult {
  score: number;
  correctCount: number;
  totalAnswered: number;
  maxCombo: number;
  xpEarned: number;
  correctIds: string[];
  wrongIds: string[];
}

interface BlitzGameProps {
  questions: Question[];
  durationSeconds: number;
  bestScore: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onExit: () => void;
  onFinish: (result: BlitzResult) => void;
}

type FastQuestion = MultipleChoiceQuestion | TrueFalseQuestion;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const BlitzGame: React.FC<BlitzGameProps> = ({
  questions,
  durationSeconds,
  bestScore,
  soundEnabled,
  hapticsEnabled,
  onExit,
  onFinish,
}) => {
  const fastPool = useMemo<FastQuestion[]>(() => {
    const eligible = questions.filter(
      (q): q is FastQuestion => q.type === 'multiple_choice' || q.type === 'true_false'
    );
    return shuffle(eligible);
  }, [questions]);

  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctIds, setCorrectIds] = useState<string[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [flash, setFlash] = useState<{
    correct: boolean;
    deltaText: string;
    note: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);

  const current = fastPool[idx % Math.max(fastPool.length, 1)];

  const mcOptions = useMemo(() => {
    if (!current || current.type !== 'multiple_choice') return [];
    return shuffle(current.options.map((text, origIdx) => ({ text, origIdx })));
  }, [current, idx]);

  useEffect(() => {
    if (finished) return;
    if (timeLeft <= 0) {
      playLessonCompleteSound(soundEnabled);
      triggerHaptic('success', hapticsEnabled);
      setFinished(true);
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timeLeft, finished, soundEnabled, hapticsEnabled]);

  const multiplier = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;

  const handleAnswer = (isCorrect: boolean) => {
    if (!current || flash || finished) return;

    if (isCorrect) {
      const nextCombo = combo + 1;
      const pts = 100 * multiplier;
      setScore((s) => s + pts);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setTimeLeft((t) => Math.min(durationSeconds + 30, t + 5));
      setCorrectIds((prev) => [...prev, current.id]);
      playCorrectSound(soundEnabled, nextCombo);
      triggerHaptic('success', hapticsEnabled);
      setFlash({
        correct: true,
        deltaText: `+${pts} pts · +5s`,
        note: '¡Rápido y preciso!',
      });
    } else {
      setCombo(0);
      setTimeLeft((t) => Math.max(0, t - 4));
      setWrongIds((prev) => [...prev, current.id]);
      playWrongSound(soundEnabled);
      triggerHaptic('error', hapticsEnabled);
      const ans =
        current.type === 'true_false'
          ? current.correct
            ? 'Verdadero'
            : 'Falso'
          : current.options[current.correctIndex];
      setFlash({
        correct: false,
        deltaText: '-4s',
        note: `Correcta: ${ans}`,
      });
    }

    window.setTimeout(() => {
      setFlash(null);
      setIdx((i) => i + 1);
    }, isCorrect ? 650 : 1450);
  };

  if (finished) {
    const totalAnswered = correctIds.length + wrongIds.length;
    const accuracy = totalAnswered > 0 ? Math.round((correctIds.length / totalAnswered) * 100) : 0;
    const xpEarned = Math.max(10, Math.round(score / 35) + correctIds.length * 2);
    const isNewRecord = score > bestScore;

    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col items-center justify-center px-5 py-8 text-center pt-safe pb-safe overflow-y-auto">
        <div className="w-full max-w-md space-y-5">
          <div className="w-24 h-24 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/50 border-4 border-[#FFC800] flex items-center justify-center animate-duo-pop">
            {isNewRecord ? (
              <Award className="w-12 h-12 text-[#FF9600]" />
            ) : (
              <Zap className="w-12 h-12 text-[#FF9600] fill-[#FF9600]" />
            )}
          </div>

          <div>
            {isNewRecord && (
              <span className="inline-block px-3 py-1 rounded-full bg-[#FFC800] text-amber-950 text-xs font-black uppercase mb-2">
                ¡NUEVO RÉCORD PERSONAL!
              </span>
            )}
            <h1 className="text-2xl font-black">¡Tiempo terminado!</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Modo Blitz Contrarreloj EX2 ({durationSeconds}s)
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#FF9600] to-[#E67700] p-5 text-white shadow-lg tabular-nums">
            <div className="text-xs font-black uppercase text-amber-100">Puntaje Final</div>
            <div className="text-5xl font-black mt-1">{score}</div>
            <div className="text-xs font-bold text-amber-100 mt-1">
              Récord anterior: {bestScore} pts
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 tabular-nums">
            <div className="rounded-2xl border-2 border-[#58CC02] bg-lime-50 dark:bg-lime-950/30 p-3">
              <div className="text-xs font-extrabold text-[#46A302] dark:text-[#98EB52]">Aciertos</div>
              <div className="text-xl font-black text-[#58CC02] mt-0.5">
                {correctIds.length}/{totalAnswered}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#1CB0F6] bg-sky-50 dark:bg-sky-950/30 p-3">
              <div className="text-xs font-extrabold text-sky-600 dark:text-sky-400">Precisión</div>
              <div className="text-xl font-black text-[#1CB0F6] mt-0.5">{accuracy}%</div>
            </div>
            <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/30 p-3">
              <div className="text-xs font-extrabold text-amber-700 dark:text-amber-400">XP</div>
              <div className="text-xl font-black text-[#FF9600] mt-0.5">+{xpEarned}</div>
            </div>
          </div>

          <button
            onClick={() => {
              playTapSound(soundEnabled);
              onFinish({
                score,
                correctCount: correctIds.length,
                totalAnswered,
                maxCombo,
                xpEarned,
                correctIds,
                wrongIds,
              });
            }}
            className="duo-btn w-full py-4 rounded-2xl bg-[#FF9600] border-b-4 border-[#CC7700] text-white font-black text-base"
          >
            GUARDAR Y CONTINUAR
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const timePct = Math.min(100, Math.round((timeLeft / durationSeconds) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col pt-safe pb-safe">
      {/* TOP BAR */}
      <header className="px-4 pt-2 pb-3 max-w-2xl mx-auto w-full space-y-2.5">
        <div className="flex items-center justify-between gap-2 tabular-nums">
          <button
            onClick={onExit}
            aria-label="Salir de Blitz"
            className="p-2 -ml-2 rounded-xl text-slate-400 hover:text-slate-600"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl font-black text-base ${
              timeLeft <= 15
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
            }`}
          >
            <Timer className="w-4 h-4" />
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
          </div>

          <div className="flex items-center gap-2">
            {multiplier > 1 && (
              <span className="px-2.5 py-1 rounded-xl bg-purple-600 text-white text-xs font-black animate-duo-pop">
                ×{multiplier}
              </span>
            )}
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-[#FF9600] text-sm font-black">
              <Flame className="w-4 h-4 fill-[#FF9600]" />
              {score}
            </div>
          </div>
        </div>

        <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              timeLeft <= 15 ? 'bg-rose-500' : 'bg-[#FF9600]'
            }`}
            style={{ width: `${Math.max(timePct, 3)}%` }}
          />
        </div>
      </header>

      {/* BODY */}
      <main className="flex-1 overflow-y-auto px-4 pb-8 max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-[#FF9600] text-white">
            ⚡ Blitz EX2
          </span>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            {current.sourceTag}
          </span>
          {combo >= 2 && (
            <span className="ml-auto text-xs font-black text-[#FF9600]">Racha {combo} 🔥</span>
          )}
        </div>

        {/* Instant Flash Banner */}
        {flash && (
          <div
            className={`mb-4 rounded-2xl px-4 py-3 font-extrabold text-[14.5px] animate-duo-pop ${
              flash.correct
                ? 'bg-[#D7FFB8] dark:bg-[#193A1E] text-[#285E00] dark:text-[#B4F87D]'
                : 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="font-black text-base">{flash.deltaText}</div>
            <div className="mt-0.5">
              <MathText text={flash.note} />
            </div>
          </div>
        )}

        {current.contextBox && (
          <div className="mb-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 p-3.5 text-[14.5px]">
            <MathText text={current.contextBox} />
          </div>
        )}

        <h2 className="text-[18px] font-extrabold leading-relaxed mb-5 text-slate-900 dark:text-white">
          <MathText text={current.prompt} />
        </h2>

        {current.type === 'multiple_choice' ? (
          <div className="space-y-3">
            {mcOptions.map(({ text, origIdx }, dispIdx) => (
              <button
                key={`${idx}-${origIdx}`}
                disabled={Boolean(flash)}
                onClick={() => handleAnswer(origIdx === current.correctIndex)}
                className="duo-btn w-full text-left rounded-2xl p-4 border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] hover:border-[#FF9600] flex items-start gap-3 disabled:opacity-60"
              >
                <span className="w-8 h-8 shrink-0 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-black flex items-center justify-center mt-0.5">
                  {String.fromCharCode(65 + dispIdx)}
                </span>
                <span className="flex-1 min-w-0 text-[15.5px] font-semibold">
                  <MathText text={text} />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5">
            <button
              disabled={Boolean(flash)}
              onClick={() => handleAnswer(current.correct === true)}
              className="duo-btn rounded-2xl p-6 border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] hover:border-[#58CC02] flex flex-col items-center gap-2 disabled:opacity-60"
            >
              <CheckCircle2 className="w-10 h-10 text-[#58CC02]" />
              <span className="text-base font-black">Verdadero</span>
            </button>
            <button
              disabled={Boolean(flash)}
              onClick={() => handleAnswer(current.correct === false)}
              className="duo-btn rounded-2xl p-6 border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] hover:border-rose-500 flex flex-col items-center gap-2 disabled:opacity-60"
            >
              <XCircle className="w-10 h-10 text-rose-500" />
              <span className="text-base font-black">Falso</span>
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
