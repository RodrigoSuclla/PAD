import React, { useState } from 'react';
import {
  Download,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Moon,
  Skull,
  Smartphone,
  Sun,
  Trash2,
  Type,
  Vibrate,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Ex2Exam, FontScale, UserState } from '../types/curriculum';
import { getRankInfo } from '../utils/storage';
import { MathText } from './MathText';

interface ProfileViewProps {
  exams: Ex2Exam[];
  totalQuestions: number;
  totalProblems: number;
  userState: UserState;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onUpdateState: (patch: Partial<UserState>) => void;
  onResetProgress: () => void;
  onImportState: (state: UserState) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  exams,
  totalQuestions,
  totalProblems,
  userState,
  canInstallPwa,
  onInstallPwa,
  onUpdateState,
  onResetProgress,
  onImportState,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const rank = getRankInfo(userState.xp);
  const completedProblems = exams
    .flatMap((e) => e.problems)
    .filter((p) => (userState.lessonProgress[p.id]?.completedCount ?? 0) > 0).length;
  const masteredPct =
    totalQuestions > 0
      ? Math.round((userState.masteredQuestionIds.length / totalQuestions) * 100)
      : 0;
  const masteredFlashcards = Object.values(userState.flashcardRatings).filter(
    (r) => r === 'mastered'
  ).length;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(userState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pad-duo-ex2-progreso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Copia de seguridad descargada.');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as UserState;
        if (typeof parsed.xp === 'number' && parsed.lessonProgress) {
          onImportState(parsed);
          setBackupMessage('Progreso restaurado correctamente.');
        } else {
          setBackupMessage('Archivo inválido.');
        }
      } catch {
        setBackupMessage('No se pudo leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="pb-28">
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3">
          <h1 className="text-lg font-black leading-tight">Perfil y Ajustes</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            PAD·Duo EX2 · 1EST20 PUCP (2024-1 a 2026-1)
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* RANK CARD */}
        <section className="rounded-3xl bg-gradient-to-br from-[#58CC02] to-[#3EA600] border-b-[5px] border-[#318200] p-5 text-white shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl shrink-0">
              {rank.badge}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wider text-lime-100">Rango Actual</div>
              <h2 className="text-xl font-black leading-tight">{rank.title}</h2>
              <div className="text-xs text-white/95 mt-1 tabular-nums">
                {userState.masteredQuestionIds.length} / {totalQuestions} ejercicios dominados ({masteredPct}%)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-4 tabular-nums">
            <div className="rounded-2xl bg-black/15 p-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-amber-200 text-xs font-extrabold">
                <Flame className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> Racha
              </div>
              <div className="text-xl font-black mt-0.5">{userState.streak}d</div>
            </div>
            <div className="rounded-2xl bg-black/15 p-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-sky-200 text-xs font-extrabold">
                <Zap className="w-3.5 h-3.5 fill-sky-300 text-sky-300" /> Total XP
              </div>
              <div className="text-xl font-black mt-0.5">{userState.xp}</div>
            </div>
            <div className="rounded-2xl bg-black/15 p-2.5 text-center">
              <div className="text-lime-100 text-xs font-extrabold">Problemas</div>
              <div className="text-xl font-black mt-0.5">
                {completedProblems}/{totalProblems}
              </div>
            </div>
          </div>
        </section>

        {/* ARCADE RECORDS */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Récords en Modos de Juego
          </h3>
          <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3">
              <div className="text-[11px] font-black text-amber-700 dark:text-amber-300">⚡ Blitz</div>
              <div className="text-lg font-black text-[#FF9600] mt-0.5">
                {userState.arcade.bestBlitzScore}
              </div>
              <div className="text-[10px] font-bold text-slate-500">pts máx.</div>
            </div>
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-3">
              <div className="text-[11px] font-black text-rose-700 dark:text-rose-300 flex items-center justify-center gap-1">
                <Skull className="w-3.5 h-3.5" /> Superv.
              </div>
              <div className="text-lg font-black text-rose-500 mt-0.5">
                {userState.arcade.bestSurvivalStreak}
              </div>
              <div className="text-[10px] font-bold text-slate-500">racha máx.</div>
            </div>
            <div className="rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/60 p-3">
              <div className="text-[11px] font-black text-purple-700 dark:text-purple-300">🃏 Cards</div>
              <div className="text-lg font-black text-purple-600 dark:text-purple-300 mt-0.5">
                {masteredFlashcards}/{totalProblems}
              </div>
              <div className="text-[10px] font-bold text-slate-500">dominadas</div>
            </div>
          </div>
        </section>

        {/* PER-EXAM MASTERY */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Avance por cada Examen EX2
          </h3>
          {exams.map((ex) => {
            const exQuestions = ex.problems.flatMap((p) => p.questions);
            const mastered = exQuestions.filter((q) =>
              userState.masteredQuestionIds.includes(q.id)
            ).length;
            const pct = exQuestions.length > 0 ? Math.round((mastered / exQuestions.length) * 100) : 0;
            const doneP = ex.problems.filter(
              (p) => (userState.lessonProgress[p.id]?.completedCount ?? 0) > 0
            ).length;
            const grade = userState.arcade.bestExamGrades[ex.id];
            return (
              <div key={ex.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold tabular-nums">
                  <span>EX2 {ex.code}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {doneP}/{ex.problems.length} preg. · {pct}%
                    {grade !== undefined ? ` · Nota ${grade.toFixed(1)}/20` : ''}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(pct, 3)}%`, backgroundColor: ex.theme.primary }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* TEXT & FORMULA SIZE SETTING */}
        <section className="rounded-2xl border-2 border-sky-200 dark:border-sky-900/60 bg-white dark:bg-[#1B2B33] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Type className="w-5 h-5 text-[#1CB0F6]" />
            <div>
              <div className="font-black text-sm">Tamaño de Letras y Fórmulas</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Ajusta la legibilidad según tu pantalla Android
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'normal', label: 'Normal' },
                { id: 'large', label: 'Grande' },
                { id: 'xlarge', label: 'Extra Grande' },
              ] as { id: FontScale; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onUpdateState({ fontScale: opt.id })}
                className={`py-2.5 rounded-xl text-xs font-black border-2 transition-colors ${
                  userState.fontScale === opt.id
                    ? 'border-[#1CB0F6] bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-[15px]">
            <MathText text={'Vista previa: Si $R_X(\\tau)=\\frac{1}{1+\\tau^2}$, entonces $P(X(3)>0)=0.5$.'} />
          </div>
        </section>

        {/* SETTINGS */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] divide-y divide-slate-100 dark:divide-slate-800">
          {/* Dark Mode */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {userState.darkMode ? (
                <Moon className="w-5 h-5 text-indigo-400" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500" />
              )}
              <div>
                <div className="font-extrabold text-sm">Modo Oscuro</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Ideal para repasar de noche</div>
              </div>
            </div>
            <button
              onClick={() => onUpdateState({ darkMode: !userState.darkMode })}
              className={`w-13 h-7 rounded-full p-1 transition-colors ${
                userState.darkMode ? 'bg-[#58CC02]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  userState.darkMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Hearts Mode */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {userState.heartsMode === 'unlimited' ? (
                <InfinityIcon className="w-5 h-5 text-rose-500" />
              ) : (
                <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
              )}
              <div>
                <div className="font-extrabold text-sm">Sistema de Vidas (Camino)</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {userState.heartsMode === 'unlimited'
                    ? 'Infinito (∞ sin límite de errores)'
                    : 'Clásico (5 corazones por pregunta)'}
                </div>
              </div>
            </div>
            <button
              onClick={() =>
                onUpdateState({
                  heartsMode: userState.heartsMode === 'unlimited' ? 'classic' : 'unlimited',
                })
              }
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-black"
            >
              {userState.heartsMode === 'unlimited' ? '∞ Infinito' : '5 Vidas'}
            </button>
          </div>

          {/* Sound */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {userState.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-[#1CB0F6]" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <div className="font-extrabold text-sm">Sonidos</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Efectos al acertar o fallar</div>
              </div>
            </div>
            <button
              onClick={() => onUpdateState({ soundEnabled: !userState.soundEnabled })}
              className={`w-13 h-7 rounded-full p-1 transition-colors ${
                userState.soundEnabled ? 'bg-[#58CC02]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  userState.soundEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Haptics */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Vibrate className="w-5 h-5 text-purple-500" />
              <div>
                <div className="font-extrabold text-sm">Vibración háptica Android</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Respuesta táctil en botones</div>
              </div>
            </div>
            <button
              onClick={() => onUpdateState({ hapticsEnabled: !userState.hapticsEnabled })}
              className={`w-13 h-7 rounded-full p-1 transition-colors ${
                userState.hapticsEnabled ? 'bg-[#58CC02]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  userState.hapticsEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Daily Goal */}
          <div className="p-4 space-y-2">
            <div className="font-extrabold text-sm">Meta diaria de XP</div>
            <div className="grid grid-cols-4 gap-2">
              {[50, 100, 150, 200].map((goal) => (
                <button
                  key={goal}
                  onClick={() => onUpdateState({ dailyGoalXp: goal })}
                  className={`py-2 rounded-xl text-xs font-black border-2 tabular-nums ${
                    userState.dailyGoalXp === goal
                      ? 'border-[#58CC02] bg-lime-50 dark:bg-lime-950/40 text-[#3F9400] dark:text-[#A5F36B]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {goal} XP
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* PWA INSTALL BANNER */}
        {canInstallPwa && (
          <section className="rounded-2xl border-2 border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 space-y-2.5">
            <div className="flex items-center gap-2 font-black text-sm text-sky-900 dark:text-sky-100">
              <Smartphone className="w-5 h-5 text-[#1CB0F6]" />
              Instalar PWA Offline
            </div>
            <button
              onClick={onInstallPwa}
              className="duo-btn w-full py-3 rounded-xl bg-[#1CB0F6] border-b-4 border-[#1282B8] text-white font-black text-xs"
            >
              INSTALAR APP EN ESTE DISPOSITIVO
            </button>
          </section>
        )}

        {/* BACKUP & RESET */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-slate-400">Datos y Respaldo</div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleExport}
              className="duo-btn py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-700 font-extrabold text-xs flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Exportar JSON
            </button>
            <label className="duo-btn py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-700 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
              Importar JSON
              <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
            </label>
          </div>
          {backupMessage && <div className="text-xs font-bold text-[#58CC02]">{backupMessage}</div>}

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              Reiniciar todo el progreso
            </button>
          ) : (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 space-y-2">
              <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                ¿Seguro que deseas borrar XP, racha, récords y avance de los EX2?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="py-2 rounded-lg bg-white dark:bg-slate-800 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="py-2 rounded-lg bg-rose-500 text-white text-xs font-black"
                >
                  Sí, reiniciar
                </button>
              </div>
            </div>
          )}
        </section>

        {/* RECENT SESSIONS */}
        {userState.recentSessions.length > 0 && (
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Sesiones recientes</h3>
            <div className="space-y-2">
              {userState.recentSessions.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800 tabular-nums"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-extrabold truncate">{s.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {s.correctCount}/{s.totalQuestions} aciertos · {s.accuracy}%
                      {s.gradeOver20 !== undefined ? ` · Nota ${s.gradeOver20.toFixed(1)}/20` : ''}
                    </div>
                  </div>
                  <span className="shrink-0 font-black text-[#FF9600]">+{s.xpEarned} XP</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
