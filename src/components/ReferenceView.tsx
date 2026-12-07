import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  FileCheck2,
  Play,
  Search,
  Table2,
} from 'lucide-react';
import type { Ex2Exam, Ex2Problem, ExamId } from '../types/curriculum';
import { OFFICIAL_EX2_FORMULARIO } from '../data/formulario';
import { TOPIC_MAP } from '../data/curriculum';
import { MathText } from './MathText';
import { NormalTablePanel } from './FormulaDrawer';
import { playTapSound } from '../utils/sound';

interface ReferenceViewProps {
  exams: Ex2Exam[];
  initialTab?: 'formulario' | 'tabla' | 'solucionario';
  initialExamId?: ExamId;
  initialProblemId?: string | null;
  soundEnabled: boolean;
  onStartProblem: (exam: Ex2Exam, problem: Ex2Problem) => void;
}

type RefTab = 'formulario' | 'tabla' | 'solucionario';

export const ReferenceView: React.FC<ReferenceViewProps> = ({
  exams,
  initialTab = 'formulario',
  initialExamId,
  initialProblemId,
  soundEnabled,
  onStartProblem,
}) => {
  const [tab, setTab] = useState<RefTab>(initialTab);
  const [search, setSearch] = useState('');
  const [solExamFilter, setSolExamFilter] = useState<'all' | ExamId>(initialExamId ?? 'all');
  const [expandedProblemId, setExpandedProblemId] = useState<string | null>(initialProblemId ?? null);

  useEffect(() => {
    if (initialProblemId) {
      setTab('solucionario');
      if (initialExamId) setSolExamFilter(initialExamId);
      setExpandedProblemId(initialProblemId);
    } else if (initialTab) {
      setTab(initialTab);
      if (initialExamId) setSolExamFilter(initialExamId);
    }
  }, [initialTab, initialExamId, initialProblemId]);

  const q = search.trim().toLowerCase();

  const filteredFormulario = useMemo(() => {
    if (!q) return OFFICIAL_EX2_FORMULARIO;
    return OFFICIAL_EX2_FORMULARIO.map((sec) => ({
      ...sec,
      items: sec.items.filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.formula.toLowerCase().includes(q) ||
          (it.extra?.toLowerCase().includes(q) ?? false) ||
          sec.title.toLowerCase().includes(q)
      ),
    })).filter((sec) => sec.items.length > 0);
  }, [q]);

  const filteredProblems = useMemo(() => {
    return exams
      .filter((ex) => solExamFilter === 'all' || ex.id === solExamFilter)
      .flatMap((ex) =>
        ex.problems
          .filter((p) => {
            if (!q) return true;
            return (
              p.title.toLowerCase().includes(q) ||
              p.officialStatement.toLowerCase().includes(q) ||
              p.strategySummary.toLowerCase().includes(q) ||
              p.finalAnswers.toLowerCase().includes(q) ||
              ex.code.includes(q)
            );
          })
          .map((p) => ({ exam: ex, problem: p }))
      );
  }, [exams, solExamFilter, q]);

  return (
    <div className="pb-28">
      {/* STICKY HEADER */}
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-black leading-tight">Formulario & Solucionario EX2</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hoja oficial (págs. 3–5), Tabla Φ(z) interactiva y 31 soluciones
              </p>
            </div>
            <BookOpen className="w-6 h-6 text-[#1CB0F6]" />
          </div>

          {/* 3 Main Sub-tabs */}
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'formulario' as RefTab, label: 'Formulario', icon: BookOpen },
              { id: 'tabla' as RefTab, label: 'Tabla Φ(z)', icon: Table2 },
              { id: 'solucionario' as RefTab, label: 'Solucionario', icon: FileCheck2 },
            ].map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setTab(id);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-black transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </div>

          {tab !== 'tabla' && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  tab === 'formulario'
                    ? 'Buscar distribución, Normal Bivariada, Wiener...'
                    : 'Buscar MOSFET, Refinería, Cauchy, 2025-2...'
                }
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B2B33] border border-slate-200 dark:border-slate-700 text-sm font-semibold outline-none focus:border-[#1CB0F6]"
              />
            </div>
          )}

          {tab === 'solucionario' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                onClick={() => {
                  playTapSound(soundEnabled);
                  setSolExamFilter('all');
                }}
                className={`shrink-0 px-3 py-1 rounded-xl text-xs font-black border-2 ${
                  solExamFilter === 'all'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-slate-50 dark:bg-[#1B2B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Todos (31)
              </button>
              {exams.map((ex) => {
                const active = solExamFilter === ex.id;
                return (
                  <button
                    key={ex.id}
                    onClick={() => {
                      playTapSound(soundEnabled);
                      setSolExamFilter(ex.id);
                    }}
                    className={`shrink-0 px-3 py-1 rounded-xl text-xs font-black border-2 tabular-nums ${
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
                    {ex.code}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-2xl mx-auto px-4 pt-4">
        {tab === 'formulario' && (
          <div className="space-y-4">
            {filteredFormulario.map((sec) => (
              <section
                key={sec.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden shadow-xs"
              >
                <div className="px-4 py-3 bg-slate-900 dark:bg-slate-800 text-white">
                  <h2 className="font-black text-sm">{sec.title}</h2>
                  {sec.subtitle && <p className="text-xs text-slate-300 mt-0.5">{sec.subtitle}</p>}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sec.items.map((item) => (
                    <div key={item.label} className="p-4 space-y-2">
                      <div className="font-extrabold text-[15px] text-slate-900 dark:text-white">
                        <MathText text={item.label} />
                      </div>
                      <MathText text={item.formula} boxedDisplay />
                      {item.extra && (
                        <div className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          <MathText text={item.extra} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {tab === 'tabla' && <NormalTablePanel />}

        {tab === 'solucionario' && (
          <div className="space-y-3">
            {filteredProblems.map(({ exam, problem }) => {
              const isOpen = expandedProblemId === problem.id;
              const topic = TOPIC_MAP[problem.topicId];
              return (
                <div
                  key={problem.id}
                  className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden shadow-xs"
                >
                  <button
                    onClick={() => {
                      playTapSound(soundEnabled);
                      setExpandedProblemId(isOpen ? null : problem.id);
                    }}
                    className="w-full text-left p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className="text-xs font-black px-2 py-0.5 rounded-md text-white tabular-nums"
                          style={{ backgroundColor: exam.theme.primary }}
                        >
                          EX2 {exam.code} · P{problem.number} ({problem.points.toFixed(1)} pts)
                        </span>
                        <span
                          className="text-[11px] font-black px-2 py-0.5 rounded-md"
                          style={{ backgroundColor: `${topic.color}22`, color: topic.dark }}
                        >
                          {topic.shortLabel}
                        </span>
                      </div>
                      <h3 className="font-black text-[15.5px] leading-snug text-slate-900 dark:text-white">
                        <MathText text={problem.title} />
                      </h3>
                      <div className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1">
                        <MathText text={problem.finalAnswers} />
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 mt-1 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
                      <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3.5 text-[14.5px]">
                        <div className="text-xs font-black uppercase text-slate-400 mb-1.5">
                          Enunciado Oficial
                        </div>
                        <MathText text={problem.officialStatement} boxedDisplay />
                      </div>

                      <div className="text-[14.5px] text-slate-800 dark:text-slate-100 space-y-1">
                        <div className="text-xs font-black uppercase text-[#1CB0F6] mb-1.5">
                          Solución Paso a Paso
                        </div>
                        <MathText text={problem.fullSolution} boxedDisplay />
                      </div>

                      <div className="rounded-2xl bg-lime-50 dark:bg-lime-950/35 border border-lime-200 dark:border-lime-900/60 p-3.5 text-[14.5px]">
                        <div className="text-xs font-black uppercase text-[#3E9000] dark:text-[#A5F36B] mb-1">
                          Respuestas Finales
                        </div>
                        <MathText text={problem.finalAnswers} />
                      </div>

                      <button
                        onClick={() => onStartProblem(exam, problem)}
                        className="duo-btn w-full py-3.5 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2"
                        style={{
                          backgroundColor: exam.theme.primary,
                          borderBottom: `4px solid ${exam.theme.primaryDark}`,
                        }}
                      >
                        <Play className="w-4 h-4 fill-white" />
                        PRACTICAR ESTA PREGUNTA ({problem.questions.length} EJERCICIOS)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
