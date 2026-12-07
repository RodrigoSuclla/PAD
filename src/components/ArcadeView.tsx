import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronRight,
  Compass,
  Edit3,
  Flame,
  Layers,
  ListOrdered,
  Puzzle,
  RotateCcw,
  Shuffle,
  Skull,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import type {
  Ex2Exam,
  Ex2Problem,
  ExamId,
  Question,
  TopicId,
  UserState,
} from '../types/curriculum';
import { TOPICS } from '../data/curriculum';
import type { LessonSessionConfig } from './LessonPlayer';
import { playTapSound } from '../utils/sound';

interface ArcadeViewProps {
  exams: Ex2Exam[];
  allProblems: Ex2Problem[];
  allQuestions: Question[];
  userState: UserState;
  onStartSession: (cfg: LessonSessionConfig) => void;
  onStartBlitz: (questions: Question[], durationSeconds: number) => void;
  onStartFlashcards: (problems: Ex2Problem[]) => void;
  onStartRadar: (problems: Ex2Problem[]) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ArcadeView: React.FC<ArcadeViewProps> = ({
  exams,
  allProblems,
  allQuestions,
  userState,
  onStartSession,
  onStartBlitz,
  onStartFlashcards,
  onStartRadar,
}) => {
  const [scope, setScope] = useState<'all' | ExamId>('all');

  const scopedProblems = useMemo(() => {
    if (scope === 'all') return allProblems;
    return allProblems.filter((p) => p.examId === scope);
  }, [allProblems, scope]);

  const scopedQuestions = useMemo(() => {
    if (scope === 'all') return allQuestions;
    return allQuestions.filter((q) => q.examId === scope);
  }, [allQuestions, scope]);

  const mistakeQuestions = useMemo(() => {
    const set = new Set(userState.mistakeQuestionIds);
    return scopedQuestions.filter((q) => set.has(q.id));
  }, [scopedQuestions, userState.mistakeQuestionIds]);

  const masteredCardsCount = useMemo(
    () =>
      scopedProblems.filter((p) => userState.flashcardRatings[p.id] === 'mastered').length,
    [scopedProblems, userState.flashcardRatings]
  );

  const poolsByType = useMemo(
    () => ({
      marcar: scopedQuestions.filter((q) => q.type === 'multiple_choice' || q.type === 'true_false'),
      completar: scopedQuestions.filter((q) => q.type === 'fill_blank'),
      escribir: scopedQuestions.filter((q) => q.type === 'input'),
      emparejarOrdenar: scopedQuestions.filter((q) => q.type === 'matching' || q.type === 'order_steps'),
      trampas: scopedQuestions.filter((q) => q.category === 'trampa'),
    }),
    [scopedQuestions]
  );

  const launchDrill = (
    id: string,
    title: string,
    pool: Question[],
    accentColor: string,
    accentDark: string,
    mode: LessonSessionConfig['mode'],
    maxCount = 10,
    extra?: Partial<LessonSessionConfig>
  ) => {
    if (pool.length === 0) return;
    playTapSound(userState.soundEnabled);
    const chosen =
      mode === 'mistakes'
        ? pool.slice(0, 14)
        : mode === 'survival'
        ? shuffle(pool)
        : shuffle(pool).slice(0, Math.min(maxCount, pool.length));
    onStartSession({
      id: `${id}-${Date.now()}`,
      title,
      examId: scope === 'all' ? undefined : scope,
      accentColor,
      accentDark,
      questions: chosen,
      xpBase: chosen.length * 5,
      mode,
      ...extra,
    });
  };

  const launchTopicDrill = (topicId: TopicId, label: string, color: string, dark: string) => {
    const pool = scopedQuestions.filter((q) => q.topicId === topicId);
    launchDrill(`topic-${topicId}`, `Tema · ${label}`, pool, color, dark, 'topic_drill', 12);
  };

  return (
    <div className="pb-28">
      {/* STICKY HEADER */}
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-black leading-tight">Modos de Juego EX2</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                8 modos interactivos creados 100% con los 5 EX2 reales
              </p>
            </div>
            <Sparkles className="w-6 h-6 text-[#FF9600]" />
          </div>

          {/* Scope filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => {
                playTapSound(userState.soundEnabled);
                setScope('all');
              }}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border-2 ${
                scope === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Todos ({allProblems.length} preg.)
            </button>
            {exams.map((ex) => {
              const active = scope === ex.id;
              return (
                <button
                  key={ex.id}
                  onClick={() => {
                    playTapSound(userState.soundEnabled);
                    setScope(ex.id);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border-2 tabular-nums ${
                    active
                      ? 'text-white'
                      : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                  style={
                    active
                      ? { backgroundColor: ex.theme.primary, borderColor: ex.theme.primaryDark }
                      : undefined
                  }
                >
                  EX2 {ex.code}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* === ARCADE HERO CARDS: BLITZ + SUPERVIVENCIA === */}
        <section className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
            Modos Arcade de Alta Intensidad
          </h2>

          {/* 1. BLITZ CONTRARRELOJ */}
          <div className="rounded-3xl bg-gradient-to-br from-[#FF9600] to-[#EA580C] border-b-[5px] border-[#B45309] p-4 text-white shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <Timer className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-black leading-tight">⚡ Blitz Contrarreloj EX2</h3>
                  <p className="text-[13px] text-white/90 mt-1 leading-snug">
                    Acierta rápido para sumar +5s y multiplicar tu combo (×2, ×3, ×4). Cada fallo resta 4s.
                  </p>
                </div>
              </div>
              {userState.arcade.bestBlitzScore > 0 && (
                <div className="shrink-0 rounded-xl bg-black/20 px-2.5 py-1 text-center tabular-nums">
                  <div className="text-[10px] font-bold uppercase text-amber-100">Récord</div>
                  <div className="text-sm font-black">{userState.arcade.bestBlitzScore}</div>
                </div>
              )}
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  playTapSound(userState.soundEnabled);
                  onStartBlitz(scopedQuestions, 90);
                }}
                className="duo-btn py-3 rounded-2xl bg-white text-[#B45309] border-b-4 border-amber-200 font-black text-xs flex items-center justify-center gap-1.5"
              >
                <Zap className="w-4 h-4 fill-current" />
                BLITZ 90 SEG
              </button>
              <button
                onClick={() => {
                  playTapSound(userState.soundEnabled);
                  onStartBlitz(scopedQuestions, 180);
                }}
                className="duo-btn py-3 rounded-2xl bg-black/20 border-2 border-white/40 text-white font-black text-xs flex items-center justify-center gap-1.5"
              >
                <Flame className="w-4 h-4" />
                MARATÓN 3 MIN
              </button>
            </div>
          </div>

          {/* 2. SUPERVIVENCIA / MUERTE SÚBITA */}
          <div className="rounded-3xl bg-gradient-to-br from-rose-500 to-rose-700 border-b-[5px] border-rose-900 p-4 text-white shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <Skull className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-black leading-tight">💀 Supervivencia EX2</h3>
                  <p className="text-[13px] text-white/90 mt-1 leading-snug">
                    Sin pistas y sin recargas. ¿Cuántas preguntas reales de EX2 encadenas sin caer?
                  </p>
                </div>
              </div>
              {userState.arcade.bestSurvivalStreak > 0 && (
                <div className="shrink-0 rounded-xl bg-black/20 px-2.5 py-1 text-center tabular-nums">
                  <div className="text-[10px] font-bold uppercase text-rose-100">Mejor</div>
                  <div className="text-sm font-black">{userState.arcade.bestSurvivalStreak} 🔥</div>
                </div>
              )}
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                onClick={() =>
                  launchDrill(
                    'survival-1',
                    'Muerte Súbita (1 Vida)',
                    scopedQuestions,
                    '#F43F5E',
                    '#BE123C',
                    'survival',
                    scopedQuestions.length,
                    { survivalLives: 1 }
                  )
                }
                className="duo-btn py-3 rounded-2xl bg-white text-rose-700 border-b-4 border-rose-200 font-black text-xs"
              >
                MUERTE SÚBITA (1 ♥)
              </button>
              <button
                onClick={() =>
                  launchDrill(
                    'survival-3',
                    'Supervivencia Clásica (3 Vidas)',
                    scopedQuestions,
                    '#E11D48',
                    '#9F1239',
                    'survival',
                    scopedQuestions.length,
                    { survivalLives: 3 }
                  )
                }
                className="duo-btn py-3 rounded-2xl bg-black/20 border-2 border-white/40 text-white font-black text-xs"
              >
                RESISTENCIA (3 ♥)
              </button>
            </div>
          </div>
        </section>

        {/* === SMART STUDY GAMES: FLASHCARDS + MODEL RADAR === */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 3. FLASHCARDS 3D */}
          <div className="rounded-3xl border-2 border-purple-200 dark:border-purple-900/60 bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/35 dark:to-[#1B2B33] p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center">
                  <Layers className="w-6 h-6" />
                </div>
                <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 tabular-nums">
                  {masteredCardsCount}/{scopedProblems.length} dom.
                </span>
              </div>
              <h3 className="font-black text-base leading-tight">🃏 Flashcards EX2</h3>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                Voltea los {scopedProblems.length} problemas oficiales con repetición espaciada y desarrollo completo.
              </p>
            </div>
            <button
              onClick={() => {
                playTapSound(userState.soundEnabled);
                onStartFlashcards(scopedProblems);
              }}
              className="duo-btn mt-4 w-full py-3 rounded-2xl bg-purple-600 border-b-4 border-purple-800 text-white font-black text-xs"
            >
              ESTUDIAR FLASHCARDS
            </button>
          </div>

          {/* 4. RADAR DE MODELOS */}
          <div className="rounded-3xl border-2 border-teal-200 dark:border-teal-900/60 bg-gradient-to-br from-teal-50 to-white dark:from-teal-950/35 dark:to-[#1B2B33] p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
                  <Compass className="w-6 h-6" />
                </div>
                {userState.arcade.bestRadarAccuracy > 0 && (
                  <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 tabular-nums">
                    Mejor {userState.arcade.bestRadarAccuracy}%
                  </span>
                )}
              </div>
              <h3 className="font-black text-base leading-tight">🎯 Radar de Modelos</h3>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                Lee un enunciado EX2 real e identifica en segundos qué teorema o proceso usar al instante.
              </p>
            </div>
            <button
              onClick={() => {
                playTapSound(userState.soundEnabled);
                onStartRadar(scopedProblems);
              }}
              className="duo-btn mt-4 w-full py-3 rounded-2xl bg-teal-600 border-b-4 border-teal-800 text-white font-black text-xs"
            >
              ACTIVAR RADAR
            </button>
          </div>
        </section>

        {/* === MISTAKES + QUICK MIX === */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 5. REPASAR FALLOS */}
          <div className="rounded-3xl border-2 border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/25 p-4 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-black text-base flex items-center gap-1.5">
                  <RotateCcw className="w-5 h-5 text-rose-500" />
                  Repasar Fallos
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-1">
                  {mistakeQuestions.length > 0
                    ? `${mistakeQuestions.length} ejercicio(s) fallado(s) listos para corregir.`
                    : '¡Cero fallos pendientes en este filtro!'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-rose-500 text-white text-xs font-black tabular-nums">
                {mistakeQuestions.length}
              </span>
            </div>
            <button
              disabled={mistakeQuestions.length === 0}
              onClick={() =>
                launchDrill(
                  'mistakes',
                  'Repaso de Fallos EX2',
                  mistakeQuestions,
                  '#FF4B4B',
                  '#CC2929',
                  'mistakes'
                )
              }
              className={`duo-btn mt-3.5 w-full py-3 rounded-2xl font-black text-xs ${
                mistakeQuestions.length > 0
                  ? 'bg-rose-500 border-b-4 border-rose-700 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 border-b-4 border-slate-300 dark:border-slate-900 cursor-not-allowed'
              }`}
            >
              {mistakeQuestions.length > 0 ? 'CORREGIR FALLOS' : 'SIN FALLOS'}
            </button>
          </div>

          {/* 6. RELÁMPAGO MIXTO */}
          <div className="rounded-3xl border-2 border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/25 p-4 flex flex-col justify-between">
            <div>
              <h3 className="font-black text-base flex items-center gap-1.5">
                <Shuffle className="w-5 h-5 text-[#1CB0F6]" />
                Relámpago Mixto (10)
              </h3>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-1">
                10 preguntas al azar con todas las mecánicas (cálculo, fórmulas, trampas y pasos).
              </p>
            </div>
            <button
              onClick={() =>
                launchDrill(
                  'quick-mix',
                  'Relámpago Mixto EX2',
                  scopedQuestions,
                  '#1CB0F6',
                  '#1282B8',
                  'quick',
                  10
                )
              }
              className="duo-btn mt-3.5 w-full py-3 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1282B8] text-white font-black text-xs"
            >
              EMPEZAR RELÁMPAGO (+50 XP)
            </button>
          </div>
        </section>

        {/* === 7. TRAIN BY EX2 TOPIC === */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
            Entrenar por Tema de EX2
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TOPICS.map((t) => {
              const count = scopedQuestions.filter((q) => q.topicId === t.id).length;
              return (
                <button
                  key={t.id}
                  disabled={count === 0}
                  onClick={() => launchTopicDrill(t.id, t.shortLabel, t.color, t.dark)}
                  className="duo-btn text-left rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1B2B33] p-4 flex items-center gap-3 disabled:opacity-45"
                >
                  <span
                    className="w-3.5 self-stretch rounded-full shrink-0"
                    style={{ backgroundColor: t.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-black text-[15px] leading-snug">{t.label}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {t.description}
                    </div>
                    <div className="text-xs font-black mt-1.5 tabular-nums" style={{ color: t.dark }}>
                      {count} ejercicios EX2
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* === 8. DRILL BY MECHANIC & TRAPS === */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
            Laboratorio por Mecánica y Trampas EX2
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              {
                id: 'drill-trampas',
                title: 'Cazador de Trampas EX2',
                desc: 'Errores típicos de EX2 2024-1 a 2026-1',
                pool: poolsByType.trampas,
                icon: AlertTriangle,
                color: '#FF4B4B',
                dark: '#C92B2B',
              },
              {
                id: 'drill-escribir',
                title: 'Solo Cálculo Numérico',
                desc: 'Teclado matemático y Tabla Φ(z)',
                pool: poolsByType.escribir,
                icon: Edit3,
                color: '#FF9600',
                dark: '#CC7700',
              },
              {
                id: 'drill-completar',
                title: 'Solo Completar Fórmulas',
                desc: 'Fichas matemáticas en pasos clave',
                pool: poolsByType.completar,
                icon: Puzzle,
                color: '#1CB0F6',
                dark: '#1282B8',
              },
              {
                id: 'drill-marcar',
                title: 'Solo Marcar y V/F',
                desc: 'Repaso rápido de conceptos y resultados',
                pool: poolsByType.marcar,
                icon: CheckSquare,
                color: '#58CC02',
                dark: '#46A302',
              },
              {
                id: 'drill-ordenar',
                title: 'Emparejar y Demostrar',
                desc: 'Pares exactos y orden de demostraciones',
                pool: poolsByType.emparejarOrdenar,
                icon: ListOrdered,
                color: '#A855F7',
                dark: '#7E22CE',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  disabled={item.pool.length === 0}
                  onClick={() =>
                    launchDrill(item.id, item.title, item.pool, item.color, item.dark, 'type_drill', 12)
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
                    <div className="font-black text-sm leading-tight">{item.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</div>
                    <div className="text-xs font-black mt-1 tabular-nums" style={{ color: item.dark }}>
                      {item.pool.length} disponibles
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
