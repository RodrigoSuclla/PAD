import React, { useState } from 'react';
import {
  Download,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Vibrate,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Guide, UserState } from '../types/curriculum';
import { getRankInfo } from '../utils/storage';

interface ProfileViewProps {
  guides: Guide[];
  totalQuestions: number;
  userState: UserState;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onUpdateState: (patch: Partial<UserState>) => void;
  onResetProgress: () => void;
  onImportState: (state: UserState) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  guides,
  totalQuestions,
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
  const totalLessons = guides.reduce((acc, g) => acc + g.lessons.length, 0);
  const completedLessons = Object.values(userState.lessonProgress).filter((p) => p.completedCount > 0).length;
  const masteredPct = totalQuestions > 0 ? Math.round((userState.masteredQuestionIds.length / totalQuestions) * 100) : 0;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(userState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pad-duo-progreso-${new Date().toISOString().slice(0, 10)}.json`;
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
            Tu avance en Procesamiento Aleatorio Discreto (1EST20 PUCP)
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
              <div className="text-[11px] font-black uppercase tracking-wider text-lime-100">Rango Actual</div>
              <h2 className="text-xl font-black leading-tight">{rank.title}</h2>
              <div className="text-xs text-white/90 mt-1">
                {userState.masteredQuestionIds.length} / {totalQuestions} preguntas dominadas ({masteredPct}%)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-4">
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
              <div className="text-lime-100 text-xs font-extrabold">Lecciones</div>
              <div className="text-xl font-black mt-0.5">
                {completedLessons}/{totalLessons}
              </div>
            </div>
          </div>
        </section>

        {/* INSTALL ANDROID PWA BANNER */}
        <section className="rounded-2xl border-2 border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 space-y-2">
          <div className="flex items-center gap-2 font-black text-sm text-sky-900 dark:text-sky-100">
            <Smartphone className="w-5 h-5 text-[#1CB0F6]" />
            Instalar en tu celular Android (100% Offline)
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Si abres esta app en <strong>Google Chrome en Android</strong>, toca el menú <strong>⋮ → «Instalar aplicación»</strong>{' '}
            (o «Agregar a la pantalla de inicio») para tener el ícono nativo en tu celular y repasar sin internet.
          </p>
          {canInstallPwa && (
            <button
              onClick={onInstallPwa}
              className="duo-btn mt-1 w-full py-2.5 rounded-xl bg-[#1CB0F6] border-b-4 border-[#1282B8] text-white font-black text-xs"
            >
              INSTALAR APP EN ESTE DISPOSITIVO
            </button>
          )}
        </section>

        {/* PER-GUIDE MASTERY */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Dominio por cada una de las 4 Guías
          </h3>
          {guides.map((g) => {
            const gQuestions = g.lessons.flatMap((l) => l.questions);
            const masteredCount = gQuestions.filter((q) => userState.masteredQuestionIds.includes(q.id)).length;
            const pct = gQuestions.length > 0 ? Math.round((masteredCount / gQuestions.length) * 100) : 0;
            const doneLessons = g.lessons.filter(
              (l) => (userState.lessonProgress[l.id]?.completedCount ?? 0) > 0
            ).length;
            return (
              <div key={g.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>
                    Guía {g.number} · {g.shortTitle}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {doneLessons}/{g.lessons.length} lecc. · {pct}%
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(pct, 3)}%`, backgroundColor: g.theme.primary }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* SETTINGS */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] divide-y divide-slate-100 dark:divide-slate-800">
          {/* Dark Mode */}
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {userState.darkMode ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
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
                <div className="font-extrabold text-sm">Sistema de Vidas</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {userState.heartsMode === 'unlimited'
                    ? 'Estudio Infinito (∞ sin límite de errores)'
                    : 'Clásico Duolingo (5 corazones por lección)'}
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
                <div className="font-extrabold text-sm">Sonidos de feedback</div>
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
                  className={`py-2 rounded-xl text-xs font-black border-2 ${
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
                ¿Seguro que deseas borrar XP, racha y avance de todas las lecciones?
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
                  className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-extrabold truncate">{s.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {s.correctCount}/{s.totalQuestions} aciertos · {s.accuracy}%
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
