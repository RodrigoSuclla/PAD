import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronRight,
  Edit3,
  Layers,
  ListOrdered,
  Puzzle,
  RotateCcw,
  Shuffle,
  Zap,
} from 'lucide-react';
import type { Guide, GuideId, Lesson, Question, UserState } from '../types/curriculum';
import { playTapSound } from '../utils/sound';

interface PracticeViewProps {
  guides: Guide[];
  allQuestions: Question[];
  userState: UserState;
  onStartCustomSession: (opts: {
    id: string;
    title: string;
    subtitle?: string;
    guideId?: GuideId;
    accentColor: string;
    accentDark: string;
    questions: Question[];
    xpBase: number;
    mode: 'mistakes' | 'quick' | 'type_drill' | 'lesson';
  }) => void;
  onStartLesson: (guide: Guide, lesson: Lesson) => void;
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  guides,
  allQuestions,
  userState,
  onStartCustomSession,
  onStartLesson,
}) => {
  const [filterGuide, setFilterGuide] = useState<'all' | GuideId>('all');

  const scopedQuestions = useMemo(() => {
    if (filterGuide === 'all') return allQuestions;
    return allQuestions.filter((q) => q.guideId === filterGuide);
  }, [allQuestions, filterGuide]);

  const mistakeQuestions = useMemo(() => {
    const set = new Set(userState.mistakeQuestionIds);
    return scopedQuestions.filter((q) => set.has(q.id));
  }, [scopedQuestions, userState.mistakeQuestionIds]);

  const countByType = useMemo(() => {
    return {
      marcar: scopedQuestions.filter((q) => q.type === 'multiple_choice' || q.type === 'true_false'),
      completar: scopedQuestions.filter((q) => q.type === 'fill_blank'),
      escribir: scopedQuestions.filter((q) => q.type === 'input'),
      emparejarOrdenar: scopedQuestions.filter((q) => q.type === 'matching' || q.type === 'order_steps'),
      trampas: scopedQuestions.filter((q) => q.category === 'trampa'),
    };
  }, [scopedQuestions]);

  const filteredGuides = useMemo(() => {
    if (filterGuide === 'all') return guides;
    return guides.filter((g) => g.id === filterGuide);
  }, [guides, filterGuide]);

  const launchDrill = (
    id: string,
    title: string,
    pool: Question[],
    accentColor: string,
    accentDark: string,
    mode: 'mistakes' | 'quick' | 'type_drill',
    maxCount = 10
  ) => {
    if (pool.length === 0) return;
    playTapSound(userState.soundEnabled);
    const chosen = mode === 'mistakes' ? pool.slice(0, 12) : pickRandom(pool, Math.min(maxCount, pool.length));
    onStartCustomSession({
      id: `${id}-${Date.now()}`,
      title,
      guideId: filterGuide === 'all' ? undefined : filterGuide,
      accentColor,
      accentDark,
      questions: chosen,
      xpBase: chosen.length * 4,
      mode,
    });
  };

  return (
    <div className="pb-28">
      {/* HEADER */}
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3 space-y-2.5">
          <div>
            <h1 className="text-lg font-black leading-tight">Centro de Repaso</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Practica tus fallos, entrena por mecánica o elige ejercicios específicos
            </p>
          </div>

          {/* Guide scope filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              onClick={() => {
                playTapSound(userState.soundEnabled);
                setFilterGuide('all');
              }}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border-2 ${
                filterGuide === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Las 4 Guías ({allQuestions.length})
            </button>
            {guides.map((g) => {
              const active = filterGuide === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => {
                    playTapSound(userState.soundEnabled);
                    setFilterGuide(g.id);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border-2 ${
                    active
                      ? 'text-white'
                      : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                  style={
                    active
                      ? { backgroundColor: g.theme.primary, borderColor: g.theme.primaryDark }
                      : undefined
                  }
                >
                  {g.shortTitle}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* 1. MISTAKES REVIEW CARD */}
        <section className="rounded-3xl border-2 border-rose-200 dark:border-rose-900/60 bg-gradient-to-br from-rose-50 to-white dark:from-rose-950/30 dark:to-[#1B2B33] p-4 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-black text-base leading-tight">Repasar Fallos</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {mistakeQuestions.length > 0
                    ? `Tienes ${mistakeQuestions.length} pregunta(s) fallada(s) listas para dominar.`
                    : '¡Cero errores pendientes! Cada fallo se guarda aquí automáticamente.'}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-rose-500 text-white text-xs font-black">
              {mistakeQuestions.length}
            </span>
          </div>

          <button
            disabled={mistakeQuestions.length === 0}
            onClick={() =>
              launchDrill(
                'mistakes',
                'Repaso de Fallos Pendientes',
                mistakeQuestions,
                '#FF4B4B',
                '#CC2929',
                'mistakes'
              )
            }
            className={`duo-btn mt-3.5 w-full py-3 rounded-2xl font-black text-sm tracking-wide ${
              mistakeQuestions.length > 0
                ? 'bg-[#FF4B4B] border-b-4 border-[#CC2929] text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 border-b-4 border-slate-300 dark:border-slate-900 cursor-not-allowed'
            }`}
          >
            {mistakeQuestions.length > 0 ? 'CORREGIR MIS FALLOS AHORA' : 'SIN FALLOS PENDIENTES'}
          </button>
        </section>

        {/* 2. QUICK MIXED SESSION */}
        <section className="rounded-3xl border-2 border-sky-200 dark:border-sky-900/60 bg-gradient-to-br from-sky-50 to-white dark:from-sky-950/30 dark:to-[#1B2B33] p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#1CB0F6] text-white flex items-center justify-center shrink-0">
              <Shuffle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h2 className="font-black text-base leading-tight">Entrenamiento Relámpago (10 preguntas)</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Mezcla aleatoria de teoría, fórmulas, trampas y ejercicios EX2 con todas las mecánicas.
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              launchDrill(
                'quick-mix',
                filterGuide === 'all' ? 'Relámpago Mixto · Las 4 Guías' : `Relámpago · ${filteredGuides[0]?.shortTitle}`,
                scopedQuestions,
                '#1CB0F6',
                '#1282B8',
                'quick',
                10
              )
            }
            className="duo-btn mt-3.5 w-full py-3 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1282B8] text-white font-black text-sm tracking-wide flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4 fill-white" />
            EMPEZAR RELÁMPAGO (+40 XP)
          </button>
        </section>

        {/* 3. DRILL BY MECHANIC (MARCAR, COMPLETAR, ESCRIBIR, EMPAREJAR, TRAMPAS) */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
            Practicar por tipo de ejercicio
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                id: 'drill-marcar',
                title: 'Solo Marcar',
                desc: 'Opción múltiple y Verdadero/Falso',
                pool: countByType.marcar,
                icon: CheckSquare,
                color: '#58CC02',
                dark: '#46A302',
              },
              {
                id: 'drill-completar',
                title: 'Solo Completar',
                desc: 'Banco de fichas en fórmulas y pasos',
                pool: countByType.completar,
                icon: Puzzle,
                color: '#1CB0F6',
                dark: '#1282B8',
              },
              {
                id: 'drill-escribir',
                title: 'Solo Escribir',
                desc: 'Cálculo numérico y expresiones',
                pool: countByType.escribir,
                icon: Edit3,
                color: '#FF9600',
                dark: '#CC7700',
              },
              {
                id: 'drill-emparejar',
                title: 'Emparejar y Ordenar',
                desc: 'Conectar modelos y ordenar pasos',
                pool: countByType.emparejarOrdenar,
                icon: ListOrdered,
                color: '#CE82FF',
                dark: '#A252D6',
              },
              {
                id: 'drill-trampas',
                title: 'Cazador de Trampas EX2',
                desc: 'Las 24 trampas clásicas de las 4 guías',
                pool: countByType.trampas,
                icon: AlertTriangle,
                color: '#FF4B4B',
                dark: '#C92B2B',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  disabled={item.pool.length === 0}
                  onClick={() =>
                    launchDrill(item.id, item.title, item.pool, item.color, item.dark, 'type_drill', 10)
                  }
                  className="duo-btn text-left rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] p-3.5 flex items-center gap-3 disabled:opacity-45"
                >
                  <div
                    className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: item.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-sm leading-tight">{item.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</div>
                    <div className="text-[11px] font-black mt-1" style={{ color: item.dark }}>
                      {item.pool.length} disponibles
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. DIRECT PROBLEM BANK BROWSER */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Layers className="w-4 h-4 text-slate-400" />
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Acceso directo por bloque y problemas de cada guía
            </h2>
          </div>

          {filteredGuides.map((guide) => (
            <div
              key={guide.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden"
            >
              <div
                className="px-4 py-2.5 text-white font-black text-sm flex items-center justify-between"
                style={{ backgroundColor: guide.theme.primary }}
              >
                <span>
                  Guía {guide.number} · {guide.shortTitle}
                </span>
                <span className="text-xs opacity-90">{guide.lessons.length} bloques</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {guide.lessons.map((lesson) => {
                  const prog = userState.lessonProgress[lesson.id];
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => {
                        playTapSound(userState.soundEnabled);
                        onStartLesson(guide, lesson);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-black uppercase text-slate-400">
                          {lesson.levelLabel} · {lesson.questions.length} preg.
                        </div>
                        <div className="font-extrabold text-sm leading-snug">{lesson.title}</div>
                        {lesson.problemsCovered.length > 0 && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {lesson.problemsCovered.join(' · ')}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {prog && prog.completedCount > 0 && (
                          <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-lime-100 dark:bg-lime-950/60 text-[#3E9000] dark:text-[#98EB52]">
                            {prog.bestAccuracy}%
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};
