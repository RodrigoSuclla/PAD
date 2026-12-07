import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Crown,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Play,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import type { Ex2Exam, Ex2Problem, ExamId, UserState } from '../types/curriculum';
import { TOPIC_MAP } from '../data/curriculum';
import { MathText } from './MathText';
import { playTapSound, triggerHaptic } from '../utils/sound';

interface PathViewProps {
  exams: Ex2Exam[];
  selectedExamId: ExamId;
  onSelectExam: (id: ExamId) => void;
  userState: UserState;
  onStartProblem: (exam: Ex2Exam, problem: Ex2Problem) => void;
  onStartExamBoss: (exam: Ex2Exam) => void;
  onOpenSolution: (examId: ExamId, problemId?: string) => void;
}

const NODE_OFFSETS = [0, -48, -68, -28, 32, 62, 24, 0];

export const PathView: React.FC<PathViewProps> = ({
  exams,
  selectedExamId,
  onSelectExam,
  userState,
  onStartProblem,
  onStartExamBoss,
  onOpenSolution,
}) => {
  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) ?? exams[0],
    [exams, selectedExamId]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const bossLessonId = `${activeExam.id}_boss`;

  const nextRecommendedId = useMemo(() => {
    const firstUnfinished = activeExam.problems.find(
      (p) => (userState.lessonProgress[p.id]?.completedCount ?? 0) === 0
    );
    return firstUnfinished?.id ?? bossLessonId;
  }, [activeExam, userState.lessonProgress, bossLessonId]);

  const completedInExam = activeExam.problems.filter(
    (p) => (userState.lessonProgress[p.id]?.completedCount ?? 0) > 0
  ).length;

  const dailyPct = Math.min(
    100,
    Math.round((userState.todayXp / Math.max(userState.dailyGoalXp, 1)) * 100)
  );

  const totalNodes = activeExam.problems.length + 1;

  return (
    <div className="pb-28">
      {/* STICKY HEADER */}
      <div className="sticky top-0 z-30 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-xl mx-auto px-4 pt-2.5 pb-3 space-y-2.5">
          {/* App Brand & Top Stats */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#58CC02] border-b-[3px] border-[#46A302] flex items-center justify-center text-white font-black text-xs shadow-xs">
                EX2
              </div>
              <div>
                <div className="text-[15px] font-black leading-none tracking-tight">PAD·Duo EX2</div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                  1EST20 PUCP · 5 Exámenes
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 tabular-nums">
              <div
                title="Racha diaria"
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-[#FF9600] text-xs font-black"
              >
                <Flame className="w-4 h-4 fill-[#FF9600]" />
                {userState.streak}
              </div>
              <div
                title="Experiencia total"
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-[#1CB0F6] text-xs font-black"
              >
                <Zap className="w-4 h-4 fill-[#1CB0F6]" />
                {userState.xp}
              </div>
              <div
                title={userState.heartsMode === 'unlimited' ? 'Vidas Infinitas' : '5 Corazones'}
                className="flex items-center gap-0.5 px-2 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 text-xs font-black"
              >
                <Heart className="w-4 h-4 fill-rose-500" />
                {userState.heartsMode === 'unlimited' ? <InfinityIcon className="w-3.5 h-3.5" /> : '5'}
              </div>
            </div>
          </div>

          {/* 5 EX2 Exam Switcher */}
          <div className="grid grid-cols-5 gap-1.5">
            {exams.map((ex) => {
              const isActive = ex.id === activeExam.id;
              const doneCount = ex.problems.filter(
                (p) => (userState.lessonProgress[p.id]?.completedCount ?? 0) > 0
              ).length;
              return (
                <button
                  key={ex.id}
                  onClick={() => {
                    playTapSound(userState.soundEnabled);
                    triggerHaptic('tap', userState.hapticsEnabled);
                    onSelectExam(ex.id);
                    setSelectedNodeId(null);
                  }}
                  className={`duo-btn rounded-xl px-1.5 py-2 text-center border-2 transition-all ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                  style={
                    isActive
                      ? { backgroundColor: ex.theme.primary, borderColor: ex.theme.primaryDark }
                      : undefined
                  }
                >
                  <div className="text-xs font-black leading-tight tabular-nums">{ex.code}</div>
                  <div
                    className={`text-[11px] font-bold mt-0.5 tabular-nums ${
                      isActive ? 'text-white/90' : 'text-slate-400'
                    }`}
                  >
                    {doneCount}/{ex.problems.length}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-xl mx-auto px-4 pt-4">
        {/* Daily XP Mini Bar */}
        <div className="mb-3.5 rounded-2xl bg-slate-50 dark:bg-[#1B2B33] border border-slate-200 dark:border-slate-800 px-4 py-2.5 flex items-center gap-3">
          <div className="text-[13px] font-extrabold text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
            Meta hoy: <span className="text-[#58CC02]">{userState.todayXp}</span>/{userState.dailyGoalXp} XP
          </div>
          <div className="flex-1 h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#58CC02] transition-all duration-300"
              style={{ width: `${Math.max(dailyPct, 4)}%` }}
            />
          </div>
        </div>

        {/* EXAM UNIT BANNER */}
        <div
          className="rounded-3xl p-4 text-white shadow-md mb-6 relative overflow-hidden"
          style={{
            backgroundColor: activeExam.theme.primary,
            borderBottom: `5px solid ${activeExam.theme.primaryDark}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wider text-white/85">
                {activeExam.dateLabel} · {activeExam.totalPoints} pts
              </div>
              <h1 className="text-xl font-black leading-snug mt-0.5">{activeExam.fullName}</h1>
              <p className="text-[13px] text-white/90 mt-1">
                {activeExam.problems.length} preguntas oficiales del PDF + Reto Completo
              </p>
            </div>
            <button
              onClick={() => {
                playTapSound(userState.soundEnabled);
                onOpenSolution(activeExam.id);
              }}
              className="duo-btn shrink-0 rounded-2xl bg-black/15 hover:bg-black/25 border-2 border-white/35 px-3 py-2 flex flex-col items-center justify-center gap-0.5"
            >
              <BookOpen className="w-5 h-5" />
              <span className="text-[11px] font-black uppercase">Soluc.</span>
            </button>
          </div>

          <div className="mt-3.5 flex items-center gap-2.5">
            <div className="flex-1 h-2.5 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{
                  width: `${Math.round((completedInExam / activeExam.problems.length) * 100)}%`,
                }}
              />
            </div>
            <span className="text-xs font-black tabular-nums">
              {completedInExam}/{activeExam.problems.length}
            </span>
          </div>
        </div>

        {/* WINDING DUOLINGO PATH FOR THIS EX2 */}
        <div className="relative py-2 flex flex-col items-center">
          {activeExam.problems.map((problem, idx) => {
            const offset = NODE_OFFSETS[idx % NODE_OFFSETS.length];
            const nextOffset = NODE_OFFSETS[(idx + 1) % NODE_OFFSETS.length];
            const prog = userState.lessonProgress[problem.id];
            const isCompleted = (prog?.completedCount ?? 0) > 0;
            const isLegendary = prog?.legendary === true;
            const isRecommended = problem.id === nextRecommendedId;
            const isSelected = selectedNodeId === problem.id;
            const stars = prog?.stars ?? 0;
            const topic = TOPIC_MAP[problem.topicId];

            const nodeBg = isLegendary ? '#FFC800' : activeExam.theme.primary;
            const nodeShadow = isLegendary ? '#D69E00' : activeExam.theme.primaryDark;

            return (
              <div key={problem.id} className="w-full flex flex-col items-center relative">
                {/* Path Connector */}
                {idx < totalNodes - 1 && (
                  <svg
                    className="pointer-events-none absolute top-[46px] left-1/2 -translate-x-1/2 w-[260px] h-[126px] overflow-visible"
                    viewBox="-130 0 260 126"
                    fill="none"
                  >
                    <path
                      d={`M ${offset} 12 C ${offset} 68, ${nextOffset} 56, ${nextOffset} 116`}
                      stroke={isCompleted ? activeExam.theme.primary : 'currentColor'}
                      className={isCompleted ? 'opacity-65' : 'text-slate-200 dark:text-slate-800'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={isCompleted ? undefined : '8 10'}
                    />
                  </svg>
                )}

                {/* Node Button & Label */}
                <div
                  className="relative z-10 flex flex-col items-center mb-9"
                  style={{ transform: `translateX(${offset}px)` }}
                >
                  {isRecommended && !isSelected && (
                    <div
                      className="animate-duo-float mb-2 px-3.5 py-1 rounded-xl bg-white dark:bg-[#1B2B33] border-2 shadow-md text-xs font-black uppercase tracking-wide"
                      style={{
                        borderColor: activeExam.theme.primary,
                        color: activeExam.theme.primary,
                      }}
                    >
                      ¡SIGUIENTE!
                    </div>
                  )}

                  <button
                    onClick={() => {
                      playTapSound(userState.soundEnabled);
                      triggerHaptic('tap', userState.hapticsEnabled);
                      setSelectedNodeId(isSelected ? null : problem.id);
                    }}
                    aria-label={`Pregunta ${problem.number}: ${problem.title}`}
                    className={`duo-btn relative w-[78px] h-[74px] rounded-full flex flex-col items-center justify-center text-white shadow-lg transition-transform ${
                      isSelected
                        ? 'scale-105 ring-4 ring-offset-2 ring-sky-400 dark:ring-offset-[#131F24]'
                        : ''
                    }`}
                    style={{
                      backgroundColor: nodeBg,
                      boxShadow: `0 7px 0 ${nodeShadow}`,
                    }}
                  >
                    <span className="pointer-events-none absolute top-2 left-3 right-3 h-3 rounded-full bg-white/25" />
                    <span className="relative z-10 text-xl font-black leading-none">
                      P{problem.number}
                    </span>
                    <span className="relative z-10 text-[11px] font-extrabold text-white/90 mt-0.5 tabular-nums">
                      {problem.points.toFixed(1)} pts
                    </span>

                    {isLegendary ? (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FF9600] border-2 border-white dark:border-[#131F24] flex items-center justify-center">
                        <Award className="w-3.5 h-3.5 text-white" />
                      </span>
                    ) : isCompleted ? (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#58CC02] border-2 border-white dark:border-[#131F24] flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                      </span>
                    ) : null}
                  </button>

                  {/* Stars + Clear Label */}
                  <div className="mt-2.5 flex flex-col items-center text-center max-w-[205px]">
                    <div className="flex items-center gap-0.5 mb-1">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= stars
                              ? 'text-[#FFC800] fill-[#FFC800]'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span
                      className="text-[11px] font-black uppercase px-2 py-0.5 rounded-md mb-1"
                      style={{ backgroundColor: `${topic.color}22`, color: topic.dark }}
                    >
                      {topic.shortLabel}
                    </span>
                    <span className="text-[13px] font-extrabold leading-snug text-slate-800 dark:text-slate-100">
                      <MathText text={problem.title} />
                    </span>
                  </div>
                </div>

                {/* EXPANDED PROBLEM CARD */}
                {isSelected && (
                  <div
                    className="w-full mb-8 rounded-3xl p-4 text-white shadow-xl animate-duo-pop relative z-20"
                    style={{
                      backgroundColor: activeExam.theme.primary,
                      borderBottom: `5px solid ${activeExam.theme.primaryDark}`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-black uppercase tracking-wide text-white/90">
                          EX2 {activeExam.code} · Pregunta {problem.number} ({problem.points.toFixed(1)} pts) · {problem.questions.length} ejercicios
                        </div>
                        <h3 className="text-lg font-black leading-snug mt-0.5">
                          <MathText text={problem.title} />
                        </h3>
                      </div>
                      {prog && prog.completedCount > 0 && (
                        <div className="shrink-0 rounded-xl bg-black/20 px-2.5 py-1 text-center tabular-nums">
                          <div className="text-[11px] font-bold text-white/85">Mejor</div>
                          <div className="text-sm font-black">{prog.bestAccuracy}%</div>
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5 rounded-2xl bg-black/15 p-3 text-[13.5px] leading-relaxed text-white/95">
                      <MathText text={problem.strategySummary} />
                    </div>

                    <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => onStartProblem(activeExam, problem)}
                        className="duo-btn sm:col-span-2 py-3.5 rounded-2xl bg-white font-black tracking-wide text-sm flex items-center justify-center gap-2 shadow-sm"
                        style={{
                          color: activeExam.theme.primaryDark,
                          borderBottom: '4px solid rgba(0,0,0,0.14)',
                        }}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {isCompleted
                          ? `REPASAR (+${problem.xpReward} XP)`
                          : `PRACTICAR (+${problem.xpReward} XP)`}
                      </button>
                      <button
                        onClick={() => {
                          playTapSound(userState.soundEnabled);
                          onOpenSolution(activeExam.id, problem.id);
                        }}
                        className="duo-btn py-3 rounded-2xl bg-black/20 border-2 border-white/35 text-white font-black text-xs flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="w-4 h-4" />
                        SOLUCIÓN
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* BOSS NODE: FULL EX2 EXAM REVIEW */}
          {(() => {
            const idx = activeExam.problems.length;
            const offset = NODE_OFFSETS[idx % NODE_OFFSETS.length];
            const bossProg = userState.lessonProgress[bossLessonId];
            const bestGrade = userState.arcade.bestExamGrades[activeExam.id];
            const isSelected = selectedNodeId === bossLessonId;

            return (
              <div className="w-full flex flex-col items-center relative">
                <div
                  className="relative z-10 flex flex-col items-center mb-6"
                  style={{ transform: `translateX(${offset}px)` }}
                >
                  <button
                    onClick={() => {
                      playTapSound(userState.soundEnabled);
                      triggerHaptic('tap', userState.hapticsEnabled);
                      setSelectedNodeId(isSelected ? null : bossLessonId);
                    }}
                    className={`duo-btn relative w-[84px] h-[80px] rounded-full flex flex-col items-center justify-center text-white shadow-lg transition-transform ${
                      isSelected ? 'scale-105 ring-4 ring-offset-2 ring-amber-400' : ''
                    }`}
                    style={{
                      backgroundColor: '#FFC800',
                      boxShadow: '0 7px 0 #CC9C00',
                    }}
                  >
                    <span className="pointer-events-none absolute top-2 left-3 right-3 h-3 rounded-full bg-white/30" />
                    <Crown className="w-8 h-8 relative z-10 drop-shadow-xs" />
                    <span className="relative z-10 text-[11px] font-black mt-0.5">20 PTS</span>
                  </button>

                  <div className="mt-2.5 text-center max-w-[210px]">
                    <span className="text-xs font-black uppercase text-amber-600 dark:text-amber-400">
                      Jefe Final del Ciclo
                    </span>
                    <div className="text-sm font-black leading-snug">
                      Simulacro EX2 {activeExam.code}
                    </div>
                    {bestGrade !== undefined && (
                      <div className="text-xs font-extrabold text-[#58CC02] mt-0.5 tabular-nums">
                        Mejor nota: {bestGrade.toFixed(1)} / 20
                      </div>
                    )}
                  </div>
                </div>

                {isSelected && (
                  <div className="w-full mb-6 rounded-3xl p-4 bg-gradient-to-br from-[#FF9600] to-[#E67700] border-b-[5px] border-[#B85E00] text-white shadow-xl animate-duo-pop">
                    <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-100">
                      <Target className="w-4 h-4" />
                      Examen Completo · {activeExam.problems.length} Preguntas · Nota sobre 20
                    </div>
                    <h3 className="text-lg font-black mt-0.5">
                      Rendir EX2 {activeExam.code} Completo
                    </h3>
                    <p className="text-[13.5px] text-white/95 mt-1 leading-relaxed">
                      Resuelve todas las preguntas del EX2 {activeExam.code} en orden real (P1 a P{activeExam.problems.length}) y obtén tu calificación PUCP sobre 20.0 puntos.
                    </p>
                    {bossProg && bossProg.completedCount > 0 && (
                      <p className="text-xs font-bold text-amber-100 mt-1">
                        Completado {bossProg.completedCount} vez(ces) · Mejor precisión: {bossProg.bestAccuracy}%
                      </p>
                    )}
                    <button
                      onClick={() => onStartExamBoss(activeExam)}
                      className="duo-btn mt-4 w-full py-3.5 rounded-2xl bg-white text-[#B85E00] border-b-4 border-amber-200 font-black text-sm flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      INICIAR EXAMEN COMPLETO (+100 XP)
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
