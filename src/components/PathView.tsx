import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Crown,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import type { Guide, GuideId, Lesson, UserState } from '../types/curriculum';
import { playTapSound, triggerHaptic } from '../utils/sound';

interface PathViewProps {
  guides: Guide[];
  selectedGuideId: GuideId;
  onSelectGuide: (id: GuideId) => void;
  userState: UserState;
  onStartLesson: (guide: Guide, lesson: Lesson) => void;
  onOpenGuidebook: (guideId: GuideId) => void;
}

const NODE_OFFSETS = [0, -52, -74, -40, 14, 64, 52, -8, -56, 0];

function getLessonIcon(kind: Lesson['kind'], completed: boolean) {
  if (kind === 'boss') return Crown;
  if (kind === 'theory') return BookOpen;
  if (kind === 'formulas') return Layers;
  if (kind === 'warmup') return Sparkles;
  if (kind === 'traps') return ShieldAlert;
  return completed ? Check : Target;
}

export const PathView: React.FC<PathViewProps> = ({
  guides,
  selectedGuideId,
  onSelectGuide,
  userState,
  onStartLesson,
  onOpenGuidebook,
}) => {
  const activeGuide = useMemo(
    () => guides.find((g) => g.id === selectedGuideId) ?? guides[0],
    [guides, selectedGuideId]
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const selectedLesson = useMemo(
    () => activeGuide.lessons.find((l) => l.id === selectedLessonId) ?? null,
    [activeGuide, selectedLessonId]
  );

  // Determine the next recommended uncompleted lesson
  const nextRecommendedId = useMemo(() => {
    const firstUnfinished = activeGuide.lessons.find(
      (l) => !(userState.lessonProgress[l.id]?.completedCount > 0)
    );
    return firstUnfinished?.id ?? activeGuide.lessons[0]?.id;
  }, [activeGuide, userState.lessonProgress]);

  const completedInGuide = activeGuide.lessons.filter(
    (l) => (userState.lessonProgress[l.id]?.completedCount ?? 0) > 0
  ).length;

  const dailyPct = Math.min(100, Math.round((userState.todayXp / Math.max(userState.dailyGoalXp, 1)) * 100));

  return (
    <div className="pb-28">
      {/* STICKY TOP STATS & GUIDE TABS */}
      <div className="sticky top-0 z-30 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-xl mx-auto px-4 pt-2 pb-2.5 space-y-2.5">
          {/* Status row: App mark + Streak + XP + Hearts */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#58CC02] border-b-2 border-[#46A302] flex items-center justify-center text-white font-black text-xs shadow-xs">
                PAD
              </div>
              <div>
                <div className="text-sm font-black leading-none tracking-tight">PAD·Duo</div>
                <div className="text-[10px] font-bold text-slate-400">1EST20 · Las 4 Guías</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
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
                title={userState.heartsMode === 'unlimited' ? 'Modo Estudio Infinito' : 'Modo Clásico 5 Corazones'}
                className="flex items-center gap-0.5 px-2 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 text-xs font-black"
              >
                <Heart className="w-4 h-4 fill-rose-500" />
                {userState.heartsMode === 'unlimited' ? <InfinityIcon className="w-3.5 h-3.5" /> : '5'}
              </div>
            </div>
          </div>

          {/* 4 Guide Switcher Pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {guides.map((g) => {
              const isActive = g.id === activeGuide.id;
              const doneCount = g.lessons.filter(
                (l) => (userState.lessonProgress[l.id]?.completedCount ?? 0) > 0
              ).length;
              return (
                <button
                  key={g.id}
                  onClick={() => {
                    playTapSound(userState.soundEnabled);
                    triggerHaptic('tap', userState.hapticsEnabled);
                    onSelectGuide(g.id);
                    setSelectedLessonId(null);
                  }}
                  className={`duo-btn rounded-xl px-2 py-1.5 text-center border-2 transition-all ${
                    isActive
                      ? 'text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: g.theme.primary,
                          borderColor: g.theme.primaryDark,
                        }
                      : undefined
                  }
                >
                  <div className="text-[11px] font-black leading-tight truncate">{g.shortTitle}</div>
                  <div
                    className={`text-[10px] font-bold mt-0.5 ${
                      isActive ? 'text-white/85' : 'text-slate-400'
                    }`}
                  >
                    {doneCount}/{g.lessons.length}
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
        <div className="mb-3 rounded-2xl bg-slate-50 dark:bg-[#1B2B33] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-3">
          <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300 shrink-0">
            Meta hoy: <span className="text-[#58CC02]">{userState.todayXp}</span>/{userState.dailyGoalXp} XP
          </div>
          <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#58CC02] transition-all duration-300"
              style={{ width: `${Math.max(dailyPct, 4)}%` }}
            />
          </div>
        </div>

        {/* UNIT BANNER (Duolingo Style) */}
        <div
          className="rounded-3xl p-4 text-white shadow-md mb-6 relative overflow-hidden"
          style={{
            backgroundColor: activeGuide.theme.primary,
            borderBottom: `5px solid ${activeGuide.theme.primaryDark}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-white/80">
                Guía {activeGuide.number} de 4 · Todas desbloqueadas
              </div>
              <h1 className="text-lg sm:text-xl font-black leading-snug mt-0.5">{activeGuide.title}</h1>
              <p className="text-xs text-white/90 mt-1 line-clamp-2">{activeGuide.subtitle}</p>
            </div>
            <button
              onClick={() => {
                playTapSound(userState.soundEnabled);
                onOpenGuidebook(activeGuide.id);
              }}
              className="duo-btn shrink-0 rounded-2xl bg-black/15 hover:bg-black/20 border-2 border-white/30 px-3 py-2 flex flex-col items-center justify-center gap-0.5"
            >
              <BookOpen className="w-5 h-5" />
              <span className="text-[10px] font-black uppercase">Guía</span>
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <div className="flex-1 h-2.5 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${Math.round((completedInGuide / activeGuide.lessons.length) * 100)}%` }}
              />
            </div>
            <span className="text-xs font-black">
              {completedInGuide}/{activeGuide.lessons.length}
            </span>
          </div>
        </div>

        {/* WINDING DUOLINGO PATH */}
        <div className="relative py-2 flex flex-col items-center">
          {activeGuide.lessons.map((lesson, idx) => {
            const offset = NODE_OFFSETS[idx % NODE_OFFSETS.length];
            const nextOffset =
              idx < activeGuide.lessons.length - 1
                ? NODE_OFFSETS[(idx + 1) % NODE_OFFSETS.length]
                : offset;
            const prog = userState.lessonProgress[lesson.id];
            const isCompleted = (prog?.completedCount ?? 0) > 0;
            const isLegendary = prog?.legendary === true;
            const isBoss = lesson.kind === 'boss';
            const isRecommended = lesson.id === nextRecommendedId;
            const isSelected = selectedLessonId === lesson.id;
            const stars = prog?.stars ?? 0;

            const Icon = getLessonIcon(lesson.kind, isCompleted);

            // Node colors: Boss & Legendary get radiant gold; completed gets unit hue with ring; unlocked gets vibrant unit hue
            const nodeBg =
              isLegendary || isBoss
                ? '#FFC800'
                : activeGuide.theme.primary;
            const nodeShadow =
              isLegendary || isBoss
                ? '#D69E00'
                : activeGuide.theme.primaryDark;

            return (
              <div key={lesson.id} className="w-full flex flex-col items-center relative">
                {/* Connector SVG to next node */}
                {idx < activeGuide.lessons.length - 1 && (
                  <svg
                    className="pointer-events-none absolute top-[44px] left-1/2 -translate-x-1/2 w-[260px] h-[116px] overflow-visible"
                    viewBox="-130 0 260 116"
                    fill="none"
                  >
                    <path
                      d={`M ${offset} 12 C ${offset} 64, ${nextOffset} 52, ${nextOffset} 106`}
                      stroke={isCompleted ? activeGuide.theme.primary : 'currentColor'}
                      className={isCompleted ? 'opacity-60' : 'text-slate-200 dark:text-slate-800'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={isCompleted ? undefined : '8 10'}
                    />
                  </svg>
                )}

                {/* Node container */}
                <div
                  className="relative z-10 flex flex-col items-center mb-8"
                  style={{ transform: `translateX(${offset}px)` }}
                >
                  {/* Floating "EMPEZAR" bubble on next recommended lesson */}
                  {isRecommended && !isSelected && (
                    <div
                      className="animate-duo-float mb-2 px-3 py-1 rounded-xl bg-white dark:bg-[#1B2B33] border-2 shadow-md text-[11px] font-black uppercase tracking-wider"
                      style={{
                        borderColor: activeGuide.theme.primary,
                        color: activeGuide.theme.primary,
                      }}
                    >
                      ¡EMPEZAR AQUÍ!
                    </div>
                  )}

                  {/* Circular 3D Duolingo Node */}
                  <button
                    onClick={() => {
                      playTapSound(userState.soundEnabled);
                      triggerHaptic('tap', userState.hapticsEnabled);
                      setSelectedLessonId(isSelected ? null : lesson.id);
                    }}
                    aria-label={lesson.title}
                    className={`duo-btn relative w-[76px] h-[72px] rounded-full flex items-center justify-center text-white shadow-lg transition-transform ${
                      isSelected ? 'scale-105 ring-4 ring-offset-2 ring-sky-400 dark:ring-offset-[#131F24]' : ''
                    }`}
                    style={{
                      backgroundColor: nodeBg,
                      boxShadow: `0 7px 0 ${nodeShadow}`,
                    }}
                  >
                    {/* Specular top arc */}
                    <span className="pointer-events-none absolute top-2 left-3 right-3 h-3 rounded-full bg-white/25" />
                    <Icon className="w-8 h-8 relative z-10 drop-shadow-xs" />

                    {/* Legendary / completed mini badge */}
                    {isLegendary ? (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FF9600] border-2 border-white dark:border-[#131F24] flex items-center justify-center">
                        <Award className="w-3.5 h-3.5 text-white" />
                      </span>
                    ) : isCompleted ? (
                      <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#58CC02] border-2 border-white dark:border-[#131F24] flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                      </span>
                    ) : null}
                  </button>

                  {/* Stars + Label under node */}
                  <div className="mt-2.5 flex flex-col items-center text-center max-w-[168px]">
                    <div className="flex items-center gap-0.5 mb-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= stars
                              ? 'text-[#FFC800] fill-[#FFC800]'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                      {lesson.levelLabel}
                    </span>
                    <span className="text-xs font-extrabold leading-tight mt-0.5">{lesson.title}</span>
                  </div>
                </div>

                {/* EXPANDED DUOLINGO LESSON CARD POPOVER */}
                {isSelected && selectedLesson && (
                  <div
                    className="w-full mb-7 rounded-3xl p-4 text-white shadow-xl animate-duo-pop relative z-20"
                    style={{
                      backgroundColor: isBoss ? '#E5A100' : activeGuide.theme.primary,
                      borderBottom: `5px solid ${isBoss ? '#B37B00' : activeGuide.theme.primaryDark}`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-black uppercase tracking-wider text-white/85">
                          {selectedLesson.levelLabel} · {selectedLesson.questions.length} ejercicios
                        </div>
                        <h3 className="text-lg font-black leading-tight mt-0.5">{selectedLesson.title}</h3>
                        <p className="text-xs text-white/90 mt-1">{selectedLesson.subtitle}</p>
                      </div>
                      {prog && prog.completedCount > 0 && (
                        <div className="shrink-0 rounded-xl bg-black/20 px-2.5 py-1 text-center">
                          <div className="text-[10px] font-bold uppercase text-white/80">Mejor</div>
                          <div className="text-sm font-black">{prog.bestAccuracy}%</div>
                        </div>
                      )}
                    </div>

                    {selectedLesson.problemsCovered.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {selectedLesson.problemsCovered.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-black/15 text-white"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => onStartLesson(activeGuide, selectedLesson)}
                      className="duo-btn mt-4 w-full py-3 rounded-2xl bg-white font-black tracking-wide text-sm flex items-center justify-center gap-2 shadow-sm"
                      style={{
                        color: isBoss ? '#B37B00' : activeGuide.theme.primaryDark,
                        borderBottom: '4px solid rgba(0,0,0,0.14)',
                      }}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {isCompleted ? `REPASAR LECCIÓN (+${selectedLesson.xpReward} XP)` : `EMPEZAR (+${selectedLesson.xpReward} XP)`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
