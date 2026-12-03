import React, { useMemo } from 'react';
import { Award, Crown, ShieldCheck, Timer, Trophy } from 'lucide-react';
import type { Guide, GuideId, Question, UserState } from '../types/curriculum';
import { playTapSound } from '../utils/sound';

interface ExamSimViewProps {
  guides: Guide[];
  userState: UserState;
  onStartExam: (opts: {
    id: string;
    title: string;
    guideId?: GuideId;
    accentColor: string;
    accentDark: string;
    questions: Question[];
    xpBase: number;
    mode: 'exam';
    timedSeconds?: number;
  }) => void;
}

function sampleBalanced(arr: Question[], count: number): Question[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const ExamSimView: React.FC<ExamSimViewProps> = ({ guides, userState, onStartExam }) => {
  const highLevelPerGuide = useMemo(() => {
    return guides.map((g) => {
      const bossAndHard = g.lessons
        .filter((l) => l.order >= 8 || l.kind === 'boss')
        .flatMap((l) => l.questions);
      const bossOnly = g.lessons.filter((l) => l.kind === 'boss').flatMap((l) => l.questions);
      return { guide: g, bossAndHard, bossOnly };
    });
  }, [guides]);

  const startFullEX2 = (timed: boolean) => {
    playTapSound(userState.soundEnabled);
    // Pick 4 high-difficulty / Jefe Final questions from each of the 4 guides (16 total)
    const chosen = highLevelPerGuide.flatMap(({ bossAndHard }) => sampleBalanced(bossAndHard, 4));
    onStartExam({
      id: `sim-ex2-full-${Date.now()}`,
      title: timed ? 'Simulacro Oficial EX2 (25 min)' : 'Simulacro Integrador EX2 (Sin reloj)',
      accentColor: '#FF9600',
      accentDark: '#CC7700',
      questions: chosen,
      xpBase: 90,
      mode: 'exam',
      timedSeconds: timed ? 25 * 60 : undefined,
    });
  };

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black leading-tight">Simulacro EX2 · Last Dance</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Niveles IV–VI y Jefes Finales de las 4 guías oficiales
            </p>
          </div>
          <Trophy className="w-6 h-6 text-[#FF9600]" />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* MAIN FULL EX2 HERO CARD */}
        <section className="rounded-3xl bg-gradient-to-br from-[#FF9600] to-[#E67700] border-b-[5px] border-[#B85E00] p-5 text-white shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-100 mb-1">
            <Crown className="w-4 h-4" />
            Examen Integrador · Las 4 Guías
          </div>
          <h2 className="text-xl font-black leading-snug">Simulacro Completo Tipo EX2 (16 preguntas)</h2>
          <p className="text-xs sm:text-sm text-white/90 mt-1.5 leading-relaxed">
            Selecciona 4 preguntas estrella (Niveles IV, V y Jefe Final Nivel VI) de cada una de las 4 guías:
            Estacionariedad/SLI/Ergodicidad, Bernoulli, Poisson y Gaussianos. Sin pistas durante la prueba y con
            solucionario completo al final.
          </p>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => startFullEX2(true)}
              className="duo-btn py-3.5 px-4 rounded-2xl bg-white text-[#B85E00] border-b-4 border-amber-200 font-black text-sm flex items-center justify-center gap-2"
            >
              <Timer className="w-4 h-4" />
              CON RELOJ (25 MIN)
            </button>
            <button
              onClick={() => startFullEX2(false)}
              className="duo-btn py-3.5 px-4 rounded-2xl bg-black/20 hover:bg-black/25 border-2 border-white/40 text-white font-black text-sm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              SIN TIEMPO LÍMITE
            </button>
          </div>
        </section>

        {/* PER-GUIDE BOSS CHALLENGES */}
        <section className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
            Desafío Jefe Final por Guía (Nivel VI + Estrella)
          </h3>

          {highLevelPerGuide.map(({ guide, bossOnly, bossAndHard }) => (
            <div
              key={guide.id}
              className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-md text-white mb-1"
                    style={{ backgroundColor: guide.theme.primary }}
                  >
                    Guía {guide.number} · Nivel VI
                  </span>
                  <h4 className="font-black text-sm sm:text-base leading-snug">{guide.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Jefe Final ({bossOnly.length} incisos) o Reto Difícil Niveles IV–VI ({bossAndHard.length} preg.)
                  </p>
                </div>
                <Award className="w-6 h-6 shrink-0" style={{ color: guide.theme.primary }} />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    playTapSound(userState.soundEnabled);
                    onStartExam({
                      id: `boss-${guide.id}-${Date.now()}`,
                      title: `Jefe Final · Guía ${guide.number} (${guide.shortTitle})`,
                      guideId: guide.id,
                      accentColor: '#FFC800',
                      accentDark: '#CC9C00',
                      questions: bossOnly,
                      xpBase: 55,
                      mode: 'exam',
                    });
                  }}
                  className="duo-btn py-2.5 rounded-xl bg-[#FFC800] border-b-4 border-[#CC9C00] text-amber-950 font-black text-xs"
                >
                  JEFE FINAL ({bossOnly.length})
                </button>
                <button
                  onClick={() => {
                    playTapSound(userState.soundEnabled);
                    const pool = sampleBalanced(bossAndHard, Math.min(10, bossAndHard.length));
                    onStartExam({
                      id: `hard-${guide.id}-${Date.now()}`,
                      title: `Reto EX2 · Guía ${guide.number} (${guide.shortTitle})`,
                      guideId: guide.id,
                      accentColor: guide.theme.primary,
                      accentDark: guide.theme.primaryDark,
                      questions: pool,
                      xpBase: 65,
                      mode: 'exam',
                      timedSeconds: 15 * 60,
                    });
                  }}
                  className="duo-btn py-2.5 rounded-xl text-white font-black text-xs"
                  style={{
                    backgroundColor: guide.theme.primary,
                    borderBottom: `4px solid ${guide.theme.primaryDark}`,
                  }}
                >
                  RETO 15 MIN (10)
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
