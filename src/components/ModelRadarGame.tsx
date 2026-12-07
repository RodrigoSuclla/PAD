import React, { useMemo, useState } from 'react';
import { Check, Compass, Sparkles, Target, X } from 'lucide-react';
import type { Ex2Problem } from '../types/curriculum';
import { getExamById } from '../data/curriculum';
import { MathText } from './MathText';
import {
  playCorrectSound,
  playLessonCompleteSound,
  playTapSound,
  playWrongSound,
  triggerHaptic,
} from '../utils/sound';

export interface RadarResult {
  correctCount: number;
  total: number;
  accuracy: number;
  xpEarned: number;
}

interface ModelRadarGameProps {
  problems: Ex2Problem[];
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onExit: () => void;
  onFinish: (result: RadarResult) => void;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ModelRadarGame: React.FC<ModelRadarGameProps> = ({
  problems,
  soundEnabled,
  hapticsEnabled,
  onExit,
  onFinish,
}) => {
  const deck = useMemo(() => shuffle(problems).slice(0, Math.min(12, problems.length)), [problems]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const current = deck[idx];

  const options = useMemo(() => {
    if (!current) return [];
    return shuffle([current.radar.correctModel, ...current.radar.distractorModels]);
  }, [current]);

  const handlePick = (opt: string) => {
    if (!current || picked !== null) return;
    setPicked(opt);
    const ok = opt === current.radar.correctModel;
    if (ok) {
      setCorrectCount((c) => c + 1);
      playCorrectSound(soundEnabled, 2);
      triggerHaptic('success', hapticsEnabled);
    } else {
      playWrongSound(soundEnabled);
      triggerHaptic('error', hapticsEnabled);
    }
  };

  const handleNext = () => {
    playTapSound(soundEnabled);
    if (idx + 1 >= deck.length) {
      playLessonCompleteSound(soundEnabled);
      setDone(true);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  if (done || !current) {
    const total = deck.length;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const xpEarned = Math.max(15, correctCount * 6 + (accuracy === 100 ? 15 : 0));

    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col items-center justify-center px-5 py-8 text-center pt-safe pb-safe">
        <div className="w-full max-w-md space-y-5">
          <div className="w-24 h-24 mx-auto rounded-full bg-teal-100 dark:bg-teal-950/60 border-4 border-teal-500 flex items-center justify-center animate-duo-pop">
            <Sparkles className="w-12 h-12 text-teal-600 dark:text-teal-300" />
          </div>
          <div>
            <h1 className="text-2xl font-black">¡Radar Calibrado!</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Identificaste el modelo exacto en {correctCount} de {total} enunciados reales EX2
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="rounded-2xl border-2 border-teal-500 bg-teal-50 dark:bg-teal-950/30 p-4">
              <div className="text-xs font-black uppercase text-teal-700 dark:text-teal-300">Precisión</div>
              <div className="text-3xl font-black text-teal-600 dark:text-teal-300 mt-1">{accuracy}%</div>
            </div>
            <div className="rounded-2xl border-2 border-[#FFC800] bg-amber-50 dark:bg-amber-950/30 p-4">
              <div className="text-xs font-black uppercase text-amber-700 dark:text-amber-400">XP</div>
              <div className="text-3xl font-black text-[#FF9600] mt-1">+{xpEarned}</div>
            </div>
          </div>
          <button
            onClick={() => onFinish({ correctCount, total, accuracy, xpEarned })}
            className="duo-btn w-full py-4 rounded-2xl bg-teal-600 border-b-4 border-teal-800 text-white font-black text-base"
          >
            CONTINUAR
          </button>
        </div>
      </div>
    );
  }

  const exam = getExamById(current.examId);
  const progressPct = Math.round(((idx + (picked ? 1 : 0)) / deck.length) * 100);
  const isCorrect = picked === current.radar.correctModel;

  return (
    <div className="fixed inset-0 z-50 bg-white dark:bg-[#131F24] flex flex-col pt-safe">
      {/* HEADER */}
      <header className="px-4 pt-2 pb-3 flex items-center gap-3 max-w-2xl mx-auto w-full">
        <button
          onClick={onExit}
          aria-label="Salir de Radar"
          className="p-2 -ml-2 rounded-xl text-slate-400 hover:text-slate-600"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex-1 h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-teal-500 transition-all duration-300"
            style={{ width: `${Math.max(progressPct, 6)}%` }}
          />
        </div>

        <span className="text-xs font-black text-slate-500 dark:text-slate-300 tabular-nums shrink-0">
          {idx + 1}/{deck.length}
        </span>
      </header>

      {/* BODY */}
      <main className="flex-1 overflow-y-auto px-4 pb-56 max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1 text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-teal-600 text-white">
            <Compass className="w-3.5 h-3.5" />
            Radar de Modelos
          </span>
          <span
            className="text-xs font-black px-2.5 py-1 rounded-lg text-white"
            style={{ backgroundColor: exam.theme.primary }}
          >
            EX2 {exam.code} · P{current.number}
          </span>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#1B2B33] border-2 border-slate-200 dark:border-slate-700 p-4 mb-5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
          <div className="text-[11px] font-black uppercase tracking-wider text-teal-600 dark:text-teal-400 mb-1.5 flex items-center gap-1">
            <Target className="w-3.5 h-3.5" /> Enunciado Oficial EX2
          </div>
          <MathText text={current.officialStatement} boxedDisplay />
        </div>

        <h2 className="text-[17px] font-black mb-3.5 text-slate-900 dark:text-white">
          ¿Qué herramienta / modelo debes activar al instante?
        </h2>

        <div className="space-y-3">
          {options.map((opt, oIdx) => {
            const isSel = picked === opt;
            const isRight = opt === current.radar.correctModel;
            let cls =
              'border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] hover:border-teal-500';
            if (picked !== null) {
              if (isRight) {
                cls =
                  'border-2 border-b-4 border-[#58CC02] bg-[#D7FFB8]/70 dark:bg-[#193A1E] text-[#285E00] dark:text-[#B4F87D]';
              } else if (isSel) {
                cls =
                  'border-2 border-b-4 border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 animate-duo-shake';
              } else {
                cls = 'border-2 border-slate-200 dark:border-slate-800 opacity-50';
              }
            }

            return (
              <button
                key={oIdx}
                disabled={picked !== null}
                onClick={() => handlePick(opt)}
                className={`duo-btn w-full text-left rounded-2xl p-4 font-extrabold text-[15.5px] leading-snug transition-colors ${cls}`}
              >
                <MathText text={opt} />
              </button>
            );
          })}
        </div>
      </main>

      {/* FEEDBACK FOOTER */}
      {picked !== null && (
        <footer className="fixed bottom-0 left-0 right-0 z-20">
          <div
            className={`animate-duo-slide-up border-t-2 px-4 pt-4 pb-safe shadow-2xl ${
              isCorrect
                ? 'bg-[#D7FFB8] dark:bg-[#17351B] border-[#58CC02] text-[#285E00] dark:text-[#C4FA96]'
                : 'bg-[#FFDFE0] dark:bg-[#3A161A] border-rose-500 text-rose-950 dark:text-rose-100'
            }`}
          >
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isCorrect ? 'bg-[#58CC02] text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  {isCorrect ? <Check className="w-5 h-5 stroke-[3]" /> : <X className="w-5 h-5 stroke-[3]" />}
                </div>
                <div className="font-black text-base">
                  {isCorrect ? '¡Modelo identificado al instante!' : <MathText text={current.radar.correctModel} />}
                </div>
              </div>

              <div className="rounded-xl bg-white/80 dark:bg-black/25 px-3.5 py-2.5 text-[14px] text-slate-800 dark:text-slate-100 max-h-44 overflow-y-auto">
                <MathText text={current.radar.keyFormula} />
                <div className="mt-1">
                  <MathText text={current.radar.why} />
                </div>
              </div>

              <button
                onClick={handleNext}
                className={`duo-btn w-full py-3.5 rounded-2xl font-black text-white text-base ${
                  isCorrect
                    ? 'bg-[#58CC02] border-b-4 border-[#46A302]'
                    : 'bg-rose-500 border-b-4 border-rose-700'
                }`}
              >
                {idx + 1 >= deck.length ? 'VER RESULTADO' : 'SIGUIENTE ENUNCIADO'}
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
