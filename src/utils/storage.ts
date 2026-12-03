import type { UserState } from '../types/curriculum';

const STORAGE_KEY = 'pad_duo_1est20_state_v1';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_USER_STATE: UserState = {
  xp: 0,
  streak: 0,
  lastStudyDate: null,
  todayXp: 0,
  dailyGoalXp: 100,
  heartsMode: 'unlimited',
  darkMode: false,
  soundEnabled: true,
  hapticsEnabled: true,
  lessonProgress: {},
  masteredQuestionIds: [],
  mistakeQuestionIds: [],
  recentSessions: [],
};

export function loadUserState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const merged: UserState = {
      ...DEFAULT_USER_STATE,
      ...parsed,
      lessonProgress: parsed.lessonProgress ?? {},
      masteredQuestionIds: Array.isArray(parsed.masteredQuestionIds) ? parsed.masteredQuestionIds : [],
      mistakeQuestionIds: Array.isArray(parsed.mistakeQuestionIds) ? parsed.mistakeQuestionIds : [],
      recentSessions: Array.isArray(parsed.recentSessions) ? parsed.recentSessions : [],
    };
    // Reset todayXp if day changed; reset streak if missed > 1 day
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    if (merged.lastStudyDate && merged.lastStudyDate !== today) {
      merged.todayXp = 0;
      if (merged.lastStudyDate !== yesterday) {
        merged.streak = 0;
      }
    }
    return merged;
  } catch {
    return DEFAULT_USER_STATE;
  }
}

export function saveUserState(state: UserState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getRankInfo(xp: number): { title: string; nextXp: number; badge: string } {
  if (xp < 150) return { title: 'Explorador Estocástico', nextXp: 150, badge: '🌱' };
  if (xp < 400) return { title: 'Analista WSS', nextXp: 400, badge: '📈' };
  if (xp < 800) return { title: 'Especialista Bernoulli', nextXp: 800, badge: '🎯' };
  if (xp < 1400) return { title: 'Maestro de Poisson', nextXp: 1400, badge: '⚡' };
  if (xp < 2200) return { title: 'Arquitecto Gaussiano', nextXp: 2200, badge: '🧠' };
  return { title: 'Leyenda 1EST20 · Last Dance', nextXp: 3500, badge: '👑' };
}
