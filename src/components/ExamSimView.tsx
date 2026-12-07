import React from 'react';
import { Award, Crown, ShieldCheck, Shuffle, Timer, Trophy } from 'lucide-react';
import type { Ex2Exam, Ex2Problem, UserState } from '../types/curriculum';
import type { LessonSessionConfig } from './LessonPlayer';
import { playTapSound } from '../utils/sound';

interface ExamSimViewProps {
  exams: Ex2Exam[];
  allProblems: Ex2Problem[];
  userState: UserState;
  onStartExam: (cfg: LessonSessionConfig) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ExamSimView: React.FC<ExamSimViewProps> = ({
  exams,
  allProblems,
  userState,
  onStartExam,
}) => {
  const startRealCycleExam = (exam: Ex2Exam, timedMinutes?: number) => {
    playTapSound(userState.soundEnabled);
    // All questions of this EX2 in exact order P1 -> P6/P7
    const questions = exam.problems.flatMap((p) => p.questions);
    onStartExam({
      id: `${exam.id}_boss`,
      title: timedMinutes
        ? `Simulacro EX2 ${exam.code} (${timedMinutes} min)`
        : `Simulacro EX2 ${exam.code} (Sin reloj)`,
      examId: exam.id,
      accentColor: exam.theme.primary,
      accentDark: exam.theme.primaryDark,
      questions,
      xpBase: 100,
      mode: 'exam',
      timedSeconds: timedMinutes ? timedMinutes * 60 : undefined,
      scoreOver20: true,
    });
  };

  const startRandomMixedEX2 = (timed: boolean) => {
    playTapSound(userState.soundEnabled);
    // Pick 6 real EX2 problems covering all 4 topics cleanly
    const byTopic = {
      estacionariedad: shuffle(allProblems.filter((p) => p.topicId === 'estacionariedad')),
      bernoulli_tlc: shuffle(allProblems.filter((p) => p.topicId === 'bernoulli_tlc')),
      poisson: shuffle(allProblems.filter((p) => p.topicId === 'poisson')),
      gaussiano_wiener: shuffle(allProblems.filter((p) => p.topicId === 'gaussiano_wiener')),
    };
    const pickedProblems: Ex2Problem[] = [
      byTopic.estacionariedad[0],
      byTopic.bernoulli_tlc[0],
      byTopic.poisson[0],
      byTopic.gaussiano_wiener[0],
      byTopic.estacionariedad[1] ?? byTopic.bernoulli_tlc[1],
      byTopic.gaussiano_wiener[1] ?? byTopic.poisson[1],
    ].filter(Boolean);

    const questions = pickedProblems.flatMap((p) => p.questions);
    onStartExam({
      id: `sim-ex2-mix-${Date.now()}`,
      title: timed ? 'Simulacro Mixto EX2 (40 min)' : 'Simulacro Mixto EX2 (Sin reloj)',
      accentColor: '#FF9600',
      accentDark: '#CC7700',
      questions,
      xpBase: 110,
      mode: 'exam',
      timedSeconds: timed ? 40 * 60 : undefined,
      scoreOver20: true,
    });
  };

  return (
    <div className="pb-28">
      {/* HEADER */}
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black leading-tight">Simulacros EX2 · Nota / 20</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rinde cualquier EX2 real con Tabla Φ(z) y Formulario incluidos
            </p>
          </div>
          <Trophy className="w-6 h-6 text-[#FF9600]" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* MIXED RANDOM EX2 GENERATOR */}
        <section className="rounded-3xl bg-gradient-to-br from-[#FF9600] to-[#E67700] border-b-[5px] border-[#B85E00] p-5 text-white shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-100 mb-1">
            <Crown className="w-4 h-4" />
            Generador Inteligente · 20 Puntos
          </div>
          <h2 className="text-xl font-black leading-snug">
            Simulacro Mixto EX2 (6 Problemas Reales)
          </h2>
          <p className="text-[13.5px] text-white/95 mt-1.5 leading-relaxed">
            Combina 6 preguntas reales extraídas de los EX2 2024-1 a 2026-1 cubriendo los 4 temas (Estacionariedad, Bernoulli/TLC, Poisson y Gaussiano/Wiener). Sin pistas, con botón de Tabla Φ(z) y nota final sobre 20.
          </p>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => startRandomMixedEX2(true)}
              className="duo-btn py-3.5 px-4 rounded-2xl bg-white text-[#B85E00] border-b-4 border-amber-200 font-black text-sm flex items-center justify-center gap-2"
            >
              <Timer className="w-4 h-4" />
              CON RELOJ (40 MIN)
            </button>
            <button
              onClick={() => startRandomMixedEX2(false)}
              className="duo-btn py-3.5 px-4 rounded-2xl bg-black/20 hover:bg-black/25 border-2 border-white/40 text-white font-black text-sm flex items-center justify-center gap-2"
            >
              <Shuffle className="w-4 h-4" />
              SIN TIEMPO LÍMITE
            </button>
          </div>
        </section>

        {/* INDIVIDUAL OFFICIAL EX2 EXAMS */}
        <section className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
            Exámenes Reales Completos (EX2's_enunciados.pdf)
          </h3>

          {exams.map((exam) => {
            const totalQ = exam.problems.reduce((s, p) => s + p.questions.length, 0);
            const bestGrade = userState.arcade.bestExamGrades[exam.id];
            return (
              <div
                key={exam.id}
                className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="inline-block text-xs font-black uppercase px-2.5 py-0.5 rounded-lg text-white tabular-nums"
                        style={{ backgroundColor: exam.theme.primary }}
                      >
                        EX2 {exam.code}
                      </span>
                      <span className="text-xs font-bold text-slate-400">{exam.dateLabel}</span>
                    </div>
                    <h4 className="font-black text-base leading-snug">{exam.fullName}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {exam.problems.length} problemas oficiales ({totalQ} pasos/incisos) · Puntaje: 20 pts
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    {bestGrade !== undefined ? (
                      <div className="rounded-xl bg-lime-100 dark:bg-lime-950/60 px-2.5 py-1 text-center">
                        <div className="text-[10px] font-extrabold text-[#3E9000] dark:text-[#A5F36B]">
                          MEJOR
                        </div>
                        <div className="text-sm font-black text-[#2F6E00] dark:text-[#B4F87D]">
                          {bestGrade.toFixed(1)}/20
                        </div>
                      </div>
                    ) : (
                      <Award className="w-6 h-6" style={{ color: exam.theme.primary }} />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => startRealCycleExam(exam, 45)}
                    className="duo-btn py-3 rounded-xl text-white font-black text-xs flex items-center justify-center gap-1.5"
                    style={{
                      backgroundColor: exam.theme.primary,
                      borderBottom: `4px solid ${exam.theme.primaryDark}`,
                    }}
                  >
                    <Timer className="w-4 h-4" />
                    RENDIR (45 MIN)
                  </button>
                  <button
                    onClick={() => startRealCycleExam(exam)}
                    className="duo-btn py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border-b-4 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    SIN RELOJ
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};
