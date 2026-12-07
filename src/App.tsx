import React, { useEffect, useMemo, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { BookOpen, Compass, Gamepad2, Trophy, User } from 'lucide-react';
import type {
  Ex2Exam,
  Ex2Problem,
  ExamId,
  FlashcardRating,
  Question,
  UserState,
} from './types/curriculum';
import { ALL_EXAMS, ALL_PROBLEMS, ALL_QUESTIONS } from './data/curriculum';
import { PathView } from './components/PathView';
import { ArcadeView } from './components/ArcadeView';
import { ReferenceView } from './components/ReferenceView';
import { ExamSimView } from './components/ExamSimView';
import { ProfileView } from './components/ProfileView';
import {
  LessonPlayer,
  type LessonSessionConfig,
  type LessonSessionResult,
} from './components/LessonPlayer';
import { BlitzGame, type BlitzResult } from './components/BlitzGame';
import { FlashcardsGame } from './components/FlashcardsGame';
import { ModelRadarGame, type RadarResult } from './components/ModelRadarGame';
import {
  DEFAULT_USER_STATE,
  getTodayKey,
  getYesterdayKey,
  loadUserState,
  saveUserState,
} from './utils/storage';
import { playTapSound } from './utils/sound';

type NavTab = 'learn' | 'play' | 'exam' | 'reference' | 'profile';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type ActiveOverlay =
  | { kind: 'lesson'; config: LessonSessionConfig }
  | { kind: 'blitz'; questions: Question[]; durationSeconds: number }
  | { kind: 'flashcards'; problems: Ex2Problem[] }
  | { kind: 'radar'; problems: Ex2Problem[] }
  | null;

function applyDailyXpAndStreak(prev: UserState, xpEarned: number) {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  let nextStreak = prev.streak;
  let nextTodayXp = prev.todayXp;
  if (prev.lastStudyDate === today) {
    nextTodayXp = prev.todayXp + xpEarned;
  } else {
    nextTodayXp = xpEarned;
    nextStreak = prev.lastStudyDate === yesterday ? prev.streak + 1 : 1;
  }
  return { nextStreak, nextTodayXp, today };
}

export default function App() {
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const [activeTab, setActiveTab] = useState<NavTab>('learn');
  const [selectedExamId, setSelectedExamId] = useState<ExamId>('ex24_1');
  const [refTarget, setRefTarget] = useState<{
    tab: 'formulario' | 'tabla' | 'solucionario';
    examId?: ExamId;
    problemId?: string | null;
  }>({ tab: 'formulario' });
  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Sync dark mode & font scale on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (userState.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    root.setAttribute('data-font-scale', userState.fontScale ?? 'normal');
  }, [userState.darkMode, userState.fontScale]);

  // Persist user state
  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  // Capture Android Chrome PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Native Android hardware back button handling (Capacitor)
  useEffect(() => {
    let removeListener: (() => void) | undefined;
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (overlay) {
        setOverlay(null);
      } else if (activeTab !== 'learn') {
        setActiveTab('learn');
      } else if (!canGoBack) {
        CapacitorApp.exitApp();
      }
    })
      .then((handle) => {
        removeListener = () => {
          handle.remove();
        };
      })
      .catch(() => {});
    return () => {
      removeListener?.();
    };
  }, [overlay, activeTab]);

  const updateUserState = (patch: Partial<UserState>) => {
    setUserState((prev) => ({ ...prev, ...patch }));
  };

  const handleStartProblem = (exam: Ex2Exam, problem: Ex2Problem) => {
    setOverlay({
      kind: 'lesson',
      config: {
        id: problem.id,
        title: `EX2 ${exam.code} · P${problem.number} (${problem.points.toFixed(1)} pts)`,
        subtitle: problem.title,
        examId: exam.id,
        accentColor: exam.theme.primary,
        accentDark: exam.theme.primaryDark,
        questions: problem.questions,
        xpBase: problem.xpReward,
        mode: 'lesson',
      },
    });
  };

  const handleStartExamBoss = (exam: Ex2Exam) => {
    setOverlay({
      kind: 'lesson',
      config: {
        id: `${exam.id}_boss`,
        title: `Simulacro Completo · EX2 ${exam.code}`,
        examId: exam.id,
        accentColor: '#FF9600',
        accentDark: '#CC7700',
        questions: exam.problems.flatMap((p) => p.questions),
        xpBase: 100,
        mode: 'exam',
        scoreOver20: true,
      },
    });
  };

  const handleFinishLesson = (result: LessonSessionResult) => {
    setUserState((prev) => {
      const { nextStreak, nextTodayXp, today } = applyDailyXpAndStreak(prev, result.xpEarned);

      const masteredSet = new Set(prev.masteredQuestionIds);
      const mistakeSet = new Set(prev.mistakeQuestionIds);
      for (const cid of result.correctQuestionIds) {
        masteredSet.add(cid);
        mistakeSet.delete(cid);
      }
      for (const wid of result.wrongQuestionIds) {
        mistakeSet.add(wid);
      }

      const nextLessonProgress = { ...prev.lessonProgress };
      if (result.mode === 'lesson' || result.sessionId.endsWith('_boss')) {
        const existing = nextLessonProgress[result.sessionId];
        const stars: 0 | 1 | 2 | 3 =
          result.accuracy >= 95 ? 3 : result.accuracy >= 75 ? 2 : result.accuracy >= 50 ? 1 : 0;
        nextLessonProgress[result.sessionId] = {
          completedCount: (existing?.completedCount ?? 0) + 1,
          bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, result.accuracy),
          stars: Math.max(existing?.stars ?? 0, stars) as 0 | 1 | 2 | 3,
          legendary: (existing?.legendary ?? false) || result.accuracy === 100,
          lastCompletedAt: new Date().toISOString(),
        };
      }

      const nextArcade = {
        ...prev.arcade,
        bestExamGrades: { ...prev.arcade.bestExamGrades },
      };
      if (result.mode === 'survival') {
        nextArcade.bestSurvivalStreak = Math.max(
          prev.arcade.bestSurvivalStreak,
          result.correctCount
        );
      }
      if (result.gradeOver20 !== undefined && result.examId) {
        const prevBest = nextArcade.bestExamGrades[result.examId] ?? 0;
        nextArcade.bestExamGrades[result.examId] = Math.max(prevBest, result.gradeOver20);
      }

      const newRecord = {
        id: `${result.sessionId}-${Date.now()}`,
        date: new Date().toISOString(),
        title: result.title,
        examId: result.examId,
        xpEarned: result.xpEarned,
        accuracy: result.accuracy,
        totalQuestions: result.totalUnique,
        correctCount: result.correctCount,
        mode: result.mode,
        gradeOver20: result.gradeOver20,
      };

      return {
        ...prev,
        xp: prev.xp + result.xpEarned,
        streak: nextStreak,
        lastStudyDate: today,
        todayXp: nextTodayXp,
        lessonProgress: nextLessonProgress,
        masteredQuestionIds: Array.from(masteredSet),
        mistakeQuestionIds: Array.from(mistakeSet),
        recentSessions: [newRecord, ...prev.recentSessions].slice(0, 20),
        arcade: nextArcade,
      };
    });
    setOverlay(null);
  };

  const handleFinishBlitz = (res: BlitzResult) => {
    setUserState((prev) => {
      const { nextStreak, nextTodayXp, today } = applyDailyXpAndStreak(prev, res.xpEarned);
      const masteredSet = new Set(prev.masteredQuestionIds);
      const mistakeSet = new Set(prev.mistakeQuestionIds);
      for (const cid of res.correctIds) {
        masteredSet.add(cid);
        mistakeSet.delete(cid);
      }
      for (const wid of res.wrongIds) {
        mistakeSet.add(wid);
      }
      const accuracy =
        res.totalAnswered > 0 ? Math.round((res.correctCount / res.totalAnswered) * 100) : 0;

      return {
        ...prev,
        xp: prev.xp + res.xpEarned,
        streak: nextStreak,
        lastStudyDate: today,
        todayXp: nextTodayXp,
        masteredQuestionIds: Array.from(masteredSet),
        mistakeQuestionIds: Array.from(mistakeSet),
        arcade: {
          ...prev.arcade,
          bestBlitzScore: Math.max(prev.arcade.bestBlitzScore, res.score),
          bestBlitzCorrect: Math.max(prev.arcade.bestBlitzCorrect, res.correctCount),
        },
        recentSessions: [
          {
            id: `blitz-${Date.now()}`,
            date: new Date().toISOString(),
            title: `⚡ Blitz EX2 (${res.score} pts)`,
            xpEarned: res.xpEarned,
            accuracy,
            totalQuestions: res.totalAnswered,
            correctCount: res.correctCount,
            mode: 'blitz' as const,
          },
          ...prev.recentSessions,
        ].slice(0, 20),
      };
    });
    setOverlay(null);
  };

  const handleRateFlashcard = (problemId: string, rating: FlashcardRating) => {
    setUserState((prev) => ({
      ...prev,
      flashcardRatings: { ...prev.flashcardRatings, [problemId]: rating },
    }));
  };

  const handleFinishFlashcards = (xpEarned: number, reviewedCount: number) => {
    setUserState((prev) => {
      const { nextStreak, nextTodayXp, today } = applyDailyXpAndStreak(prev, xpEarned);
      return {
        ...prev,
        xp: prev.xp + xpEarned,
        streak: nextStreak,
        lastStudyDate: today,
        todayXp: nextTodayXp,
        recentSessions: [
          {
            id: `flash-${Date.now()}`,
            date: new Date().toISOString(),
            title: `🃏 Flashcards EX2 (${reviewedCount} tarjetas)`,
            xpEarned,
            accuracy: 100,
            totalQuestions: reviewedCount,
            correctCount: reviewedCount,
            mode: 'flashcards' as const,
          },
          ...prev.recentSessions,
        ].slice(0, 20),
      };
    });
    setOverlay(null);
  };

  const handleFinishRadar = (res: RadarResult) => {
    setUserState((prev) => {
      const { nextStreak, nextTodayXp, today } = applyDailyXpAndStreak(prev, res.xpEarned);
      return {
        ...prev,
        xp: prev.xp + res.xpEarned,
        streak: nextStreak,
        lastStudyDate: today,
        todayXp: nextTodayXp,
        arcade: {
          ...prev.arcade,
          bestRadarAccuracy: Math.max(prev.arcade.bestRadarAccuracy, res.accuracy),
          radarPlayed: prev.arcade.radarPlayed + 1,
        },
        recentSessions: [
          {
            id: `radar-${Date.now()}`,
            date: new Date().toISOString(),
            title: '🎯 Radar de Modelos EX2',
            xpEarned: res.xpEarned,
            accuracy: res.accuracy,
            totalQuestions: res.total,
            correctCount: res.correctCount,
            mode: 'radar' as const,
          },
          ...prev.recentSessions,
        ].slice(0, 20),
      };
    });
    setOverlay(null);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const mistakeCount = userState.mistakeQuestionIds.length;

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = useMemo(
    () => [
      { id: 'learn', label: 'Camino', icon: Compass },
      { id: 'play', label: 'Jugar', icon: Gamepad2, badge: mistakeCount > 0 ? mistakeCount : undefined },
      { id: 'exam', label: 'Simulacro', icon: Trophy },
      { id: 'reference', label: 'Fórmulas', icon: BookOpen },
      { id: 'profile', label: 'Perfil', icon: User },
    ],
    [mistakeCount]
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#131F24] text-[#2B2B2B] dark:text-[#F1F7FB]">
      {/* ACTIVE FULLSCREEN GAME OVERLAYS */}
      {overlay?.kind === 'lesson' && (
        <LessonPlayer
          session={overlay.config}
          heartsMode={userState.heartsMode}
          soundEnabled={userState.soundEnabled}
          hapticsEnabled={userState.hapticsEnabled}
          onExit={() => setOverlay(null)}
          onFinish={handleFinishLesson}
        />
      )}

      {overlay?.kind === 'blitz' && (
        <BlitzGame
          questions={overlay.questions}
          durationSeconds={overlay.durationSeconds}
          bestScore={userState.arcade.bestBlitzScore}
          soundEnabled={userState.soundEnabled}
          hapticsEnabled={userState.hapticsEnabled}
          onExit={() => setOverlay(null)}
          onFinish={handleFinishBlitz}
        />
      )}

      {overlay?.kind === 'flashcards' && (
        <FlashcardsGame
          problems={overlay.problems}
          existingRatings={userState.flashcardRatings}
          soundEnabled={userState.soundEnabled}
          hapticsEnabled={userState.hapticsEnabled}
          onRateCard={handleRateFlashcard}
          onFinishSession={handleFinishFlashcards}
          onExit={() => setOverlay(null)}
        />
      )}

      {overlay?.kind === 'radar' && (
        <ModelRadarGame
          problems={overlay.problems}
          soundEnabled={userState.soundEnabled}
          hapticsEnabled={userState.hapticsEnabled}
          onExit={() => setOverlay(null)}
          onFinish={handleFinishRadar}
        />
      )}

      {/* MAIN TABS */}
      {!overlay && (
        <>
          {activeTab === 'learn' && (
            <PathView
              exams={ALL_EXAMS}
              selectedExamId={selectedExamId}
              onSelectExam={setSelectedExamId}
              userState={userState}
              onStartProblem={handleStartProblem}
              onStartExamBoss={handleStartExamBoss}
              onOpenSolution={(examId, problemId) => {
                setRefTarget({
                  tab: 'solucionario',
                  examId,
                  problemId: problemId ?? null,
                });
                setActiveTab('reference');
              }}
            />
          )}

          {activeTab === 'play' && (
            <ArcadeView
              exams={ALL_EXAMS}
              allProblems={ALL_PROBLEMS}
              allQuestions={ALL_QUESTIONS}
              userState={userState}
              onStartSession={(config) => setOverlay({ kind: 'lesson', config })}
              onStartBlitz={(questions, durationSeconds) =>
                setOverlay({ kind: 'blitz', questions, durationSeconds })
              }
              onStartFlashcards={(problems) => setOverlay({ kind: 'flashcards', problems })}
              onStartRadar={(problems) => setOverlay({ kind: 'radar', problems })}
            />
          )}

          {activeTab === 'exam' && (
            <ExamSimView
              exams={ALL_EXAMS}
              allProblems={ALL_PROBLEMS}
              userState={userState}
              onStartExam={(config) => setOverlay({ kind: 'lesson', config })}
            />
          )}

          {activeTab === 'reference' && (
            <ReferenceView
              exams={ALL_EXAMS}
              initialTab={refTarget.tab}
              initialExamId={refTarget.examId}
              initialProblemId={refTarget.problemId}
              soundEnabled={userState.soundEnabled}
              onStartProblem={handleStartProblem}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              exams={ALL_EXAMS}
              totalQuestions={ALL_QUESTIONS.length}
              totalProblems={ALL_PROBLEMS.length}
              userState={userState}
              canInstallPwa={installPrompt !== null}
              onInstallPwa={handleInstallPwa}
              onUpdateState={updateUserState}
              onResetProgress={() => setUserState(DEFAULT_USER_STATE)}
              onImportState={(imported) => setUserState(imported)}
            />
          )}

          {/* BOTTOM ANDROID NAVIGATION BAR */}
          <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-t-2 border-slate-200 dark:border-slate-800 pb-safe">
            <div className="max-w-xl mx-auto grid grid-cols-5 px-2 pt-1.5 pb-1">
              {navItems.map(({ id, label, icon: Icon, badge }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      playTapSound(userState.soundEnabled);
                      setActiveTab(id);
                    }}
                    className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-colors ${
                      active
                        ? 'text-[#1CB0F6] bg-sky-50/90 dark:bg-sky-950/40'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                  >
                    <div className="relative">
                      <Icon className={`w-6 h-6 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
                      {badge !== undefined && (
                        <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-black mt-0.5">{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
