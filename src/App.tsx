import React, { useEffect, useMemo, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { BookOpen, Compass, Dumbbell, Trophy, User } from 'lucide-react';
import type { Guide, GuideId, Lesson, UserState } from './types/curriculum';
import { ALL_GUIDES, ALL_QUESTIONS } from './data/curriculum';
import { PathView } from './components/PathView';
import { GuidebookView } from './components/GuidebookView';
import { PracticeView } from './components/PracticeView';
import { ExamSimView } from './components/ExamSimView';
import { ProfileView } from './components/ProfileView';
import {
  LessonPlayer,
  type LessonSessionConfig,
  type LessonSessionResult,
} from './components/LessonPlayer';
import {
  DEFAULT_USER_STATE,
  getTodayKey,
  getYesterdayKey,
  loadUserState,
  saveUserState,
} from './utils/storage';
import { playTapSound } from './utils/sound';

type NavTab = 'learn' | 'practice' | 'guidebook' | 'exam' | 'profile';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const [activeTab, setActiveTab] = useState<NavTab>('learn');
  const [selectedGuideId, setSelectedGuideId] = useState<GuideId>('g1');
  const [activeSession, setActiveSession] = useState<LessonSessionConfig | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (userState.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [userState.darkMode]);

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
      if (activeSession) {
        setActiveSession(null);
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
      .catch(() => {
        // Running in web browser / PWA
      });
    return () => {
      removeListener?.();
    };
  }, [activeSession, activeTab]);

  const updateUserState = (patch: Partial<UserState>) => {
    setUserState((prev) => ({ ...prev, ...patch }));
  };

  const handleStartLesson = (guide: Guide, lesson: Lesson) => {
    setActiveSession({
      id: lesson.id,
      title: `${lesson.levelLabel} · ${lesson.title}`,
      subtitle: guide.shortTitle,
      guideId: guide.id,
      accentColor: lesson.kind === 'boss' ? '#FFC800' : guide.theme.primary,
      accentDark: lesson.kind === 'boss' ? '#CC9C00' : guide.theme.primaryDark,
      questions: lesson.questions,
      xpBase: lesson.xpReward,
      mode: 'lesson',
    });
  };

  const handleFinishSession = (result: LessonSessionResult) => {
    setUserState((prev) => {
      const today = getTodayKey();
      const yesterday = getYesterdayKey();

      // Update streak
      let nextStreak = prev.streak;
      let nextTodayXp = prev.todayXp;
      if (prev.lastStudyDate === today) {
        nextTodayXp = prev.todayXp + result.xpEarned;
      } else {
        nextTodayXp = result.xpEarned;
        if (prev.lastStudyDate === yesterday) {
          nextStreak = prev.streak + 1;
        } else {
          nextStreak = 1;
        }
      }

      // Update mastered & mistake queues
      const masteredSet = new Set(prev.masteredQuestionIds);
      const mistakeSet = new Set(prev.mistakeQuestionIds);

      for (const cid of result.correctQuestionIds) {
        masteredSet.add(cid);
        mistakeSet.delete(cid);
      }
      for (const wid of result.wrongQuestionIds) {
        mistakeSet.add(wid);
      }

      // Update lesson progress if this was a standard path lesson
      const nextLessonProgress = { ...prev.lessonProgress };
      if (result.mode === 'lesson') {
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

      const newRecord = {
        id: `${result.sessionId}-${Date.now()}`,
        date: new Date().toISOString(),
        title: result.title,
        guideId: result.guideId,
        xpEarned: result.xpEarned,
        accuracy: result.accuracy,
        totalQuestions: result.totalUnique,
        correctCount: result.correctCount,
        mode: result.mode,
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
      };
    });

    setActiveSession(null);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const mistakeCount = userState.mistakeQuestionIds.length;

  const navItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = useMemo(
    () => [
      { id: 'learn', label: 'Camino', icon: Compass },
      { id: 'practice', label: 'Repasar', icon: Dumbbell, badge: mistakeCount > 0 ? mistakeCount : undefined },
      { id: 'guidebook', label: 'Guías', icon: BookOpen },
      { id: 'exam', label: 'EX2', icon: Trophy },
      { id: 'profile', label: 'Perfil', icon: User },
    ],
    [mistakeCount]
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#131F24] text-[#3C3C3C] dark:text-[#F1F7FB]">
      {/* ACTIVE LESSON OVERLAY */}
      {activeSession && (
        <LessonPlayer
          session={activeSession}
          heartsMode={userState.heartsMode}
          soundEnabled={userState.soundEnabled}
          hapticsEnabled={userState.hapticsEnabled}
          onExit={() => setActiveSession(null)}
          onFinish={handleFinishSession}
        />
      )}

      {/* MAIN TABS */}
      {!activeSession && (
        <>
          {activeTab === 'learn' && (
            <PathView
              guides={ALL_GUIDES}
              selectedGuideId={selectedGuideId}
              onSelectGuide={setSelectedGuideId}
              userState={userState}
              onStartLesson={handleStartLesson}
              onOpenGuidebook={(gid) => {
                setSelectedGuideId(gid);
                setActiveTab('guidebook');
              }}
            />
          )}

          {activeTab === 'practice' && (
            <PracticeView
              guides={ALL_GUIDES}
              allQuestions={ALL_QUESTIONS}
              userState={userState}
              onStartCustomSession={(opts) => setActiveSession(opts)}
              onStartLesson={handleStartLesson}
            />
          )}

          {activeTab === 'guidebook' && (
            <GuidebookView
              guides={ALL_GUIDES}
              selectedGuideId={selectedGuideId}
              onSelectGuide={setSelectedGuideId}
              soundEnabled={userState.soundEnabled}
            />
          )}

          {activeTab === 'exam' && (
            <ExamSimView
              guides={ALL_GUIDES}
              userState={userState}
              onStartExam={(opts) => setActiveSession(opts)}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              guides={ALL_GUIDES}
              totalQuestions={ALL_QUESTIONS.length}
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
                        <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-black mt-0.5">{label}</span>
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
