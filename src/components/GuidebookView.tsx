import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Layers,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { Guide, GuideId } from '../types/curriculum';
import { MathText } from './MathText';
import { playTapSound } from '../utils/sound';

interface GuidebookViewProps {
  guides: Guide[];
  selectedGuideId: GuideId;
  onSelectGuide: (id: GuideId) => void;
  soundEnabled: boolean;
}

type SubTab = 'theory' | 'structures' | 'traps' | 'examples';

export const GuidebookView: React.FC<GuidebookViewProps> = ({
  guides,
  selectedGuideId,
  onSelectGuide,
  soundEnabled,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('theory');
  const [search, setSearch] = useState('');

  const guide = useMemo(
    () => guides.find((g) => g.id === selectedGuideId) ?? guides[0],
    [guides, selectedGuideId]
  );

  const q = search.trim().toLowerCase();

  const filteredTheory = useMemo(() => {
    if (!q) return guide.guidebook.theorySections;
    return guide.guidebook.theorySections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (it) =>
            it.label.toLowerCase().includes(q) ||
            it.detail.toLowerCase().includes(q) ||
            (it.formula?.toLowerCase().includes(q) ?? false) ||
            sec.title.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [guide, q]);

  const filteredStructures = useMemo(() => {
    if (!q) return guide.guidebook.structures;
    return guide.guidebook.structures.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.when.toLowerCase().includes(q) ||
        s.recipe.toLowerCase().includes(q)
    );
  }, [guide, q]);

  const filteredTraps = useMemo(() => {
    if (!q) return guide.guidebook.traps;
    return guide.guidebook.traps.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.wrong.toLowerCase().includes(q) ||
        t.right.toLowerCase().includes(q)
    );
  }, [guide, q]);

  const filteredExamples = useMemo(() => {
    if (!q) return guide.guidebook.examplesSummary;
    return guide.guidebook.examplesSummary.filter(
      (e) =>
        e.code.toLowerCase().includes(q) ||
        e.statement.toLowerCase().includes(q) ||
        e.answer.toLowerCase().includes(q)
    );
  }, [guide, q]);

  return (
    <div className="pb-28">
      {/* STICKY HEADER */}
      <div className="sticky top-0 z-20 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 pt-safe">
        <div className="max-w-2xl mx-auto px-4 pt-3 pb-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-black leading-tight">Formulario Maestro</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Teoría oficial, E1–E8, trampas y ejemplos de las 4 guías
              </p>
            </div>
            <BookOpen className="w-6 h-6" style={{ color: guide.theme.primary }} />
          </div>

          {/* Guide pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {guides.map((g) => {
              const active = g.id === guide.id;
              return (
                <button
                  key={g.id}
                  onClick={() => {
                    playTapSound(soundEnabled);
                    onSelectGuide(g.id);
                  }}
                  className={`duo-btn rounded-xl py-1.5 px-2 text-[11px] font-black border-2 truncate ${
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

          {/* Search input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar fórmula, trampa, E1–E8 o teorema..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-[#1B2B33] border border-slate-200 dark:border-slate-700 text-sm font-semibold outline-none focus:border-[#1CB0F6]"
            />
          </div>

          {/* Sub-tabs */}
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: 'theory' as SubTab, label: 'Teoría', icon: Layers },
              { id: 'structures' as SubTab, label: 'E1–E8', icon: ClipboardList },
              { id: 'traps' as SubTab, label: '6 Trampas', icon: AlertTriangle },
              { id: 'examples' as SubTab, label: 'Ejemplos', icon: Sparkles },
            ].map(({ id, label, icon: Icon }) => {
              const active = subTab === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    playTapSound(soundEnabled);
                    setSubTab(id);
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-extrabold transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Guide banner note */}
        <div
          className="rounded-2xl p-3.5 text-sm border"
          style={{
            borderColor: `${guide.theme.primary}55`,
            backgroundColor: `${guide.theme.primary}12`,
          }}
        >
          <div className="font-black text-xs uppercase tracking-wide mb-1" style={{ color: guide.theme.primaryDark }}>
            Guía {guide.number} · {guide.title}
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            <MathText text={guide.guidebook.overview} />
          </p>
        </div>

        {/* SUBTAB 1: THEORY & COMPARISON TABLE */}
        {subTab === 'theory' && (
          <div className="space-y-4">
            {filteredTheory.map((sec) => (
              <section
                key={sec.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden shadow-xs"
              >
                <div
                  className="px-4 py-2.5 text-white font-black text-sm"
                  style={{ backgroundColor: guide.theme.primary }}
                >
                  {sec.title}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sec.items.map((item) => (
                    <div key={item.label} className="p-3.5 space-y-1.5">
                      <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                        <MathText text={item.label} />
                      </div>
                      {item.formula && (
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 px-3 py-2 text-sm overflow-x-auto">
                          <MathText text={item.formula} />
                        </div>
                      )}
                      <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        <MathText text={item.detail} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {/* Cuadro Comparativo */}
            {!q && guide.guidebook.comparisonTable.rows.length > 0 && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden shadow-xs">
                <div className="px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white font-black text-sm">
                  Cuadro Comparativo Maestro (Sección 1.2)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-100 dark:bg-slate-900/70">
                      <tr>
                        {guide.guidebook.comparisonTable.headers.map((h) => (
                          <th key={h} className="px-3 py-2 font-black text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {guide.guidebook.comparisonTable.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="align-top">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3 py-2.5 ${cIdx === 0 ? 'font-extrabold whitespace-nowrap' : ''}`}
                            >
                              <MathText text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}

        {/* SUBTAB 2: PROTOCOL & E1-E8 */}
        {subTab === 'structures' && (
          <div className="space-y-4">
            {!q && (
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-2.5">
                <h2 className="font-black text-sm uppercase tracking-wide" style={{ color: guide.theme.primaryDark }}>
                  Protocolo Universal de 4 Pasos en Examen
                </h2>
                <ol className="space-y-2">
                  {guide.guidebook.protocolSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <span
                        className="w-6 h-6 shrink-0 rounded-full text-white font-black text-xs flex items-center justify-center mt-0.5"
                        style={{ backgroundColor: guide.theme.primary }}
                      >
                        {idx}
                      </span>
                      <span className="leading-relaxed">
                        <MathText text={step} />
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <div className="space-y-3">
              {filteredStructures.map((st) => (
                <div
                  key={st.code}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-lg text-xs font-black text-white"
                      style={{ backgroundColor: guide.theme.primary }}
                    >
                      {st.code}
                    </span>
                    <h3 className="font-extrabold text-sm"><MathText text={st.name} /></h3>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>Cuándo aplica:</strong> <MathText text={st.when} />
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-2.5 text-xs sm:text-sm leading-relaxed">
                    <MathText text={st.recipe} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBTAB 3: 6 TRAPS */}
        {subTab === 'traps' && (
          <div className="space-y-3">
            {filteredTraps.map((trap) => (
              <div
                key={trap.number}
                className="rounded-2xl border-2 border-amber-200 dark:border-amber-900/70 bg-white dark:bg-[#1B2B33] overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/50 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h3 className="font-black text-sm text-amber-900 dark:text-amber-100">
                    Trampa #{trap.number}: <MathText text={trap.title} />
                  </h3>
                </div>
                <div className="p-3.5 space-y-2.5 text-xs sm:text-sm">
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-2.5 flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-rose-700 dark:text-rose-300">Error típico: </span>
                      <MathText text={trap.wrong} />
                    </div>
                  </div>
                  <div className="rounded-xl bg-lime-50 dark:bg-lime-950/30 border border-lime-200 dark:border-lime-900/50 p-2.5 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#58CC02] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-[#3B8800] dark:text-[#A5F36B]">Corrección oficial: </span>
                      <MathText text={trap.right} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SUBTAB 4: OFFICIAL EXAMPLES */}
        {subTab === 'examples' && (
          <div className="space-y-3">
            {filteredExamples.map((ex) => (
              <div
                key={ex.code}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] p-4 space-y-2"
              >
                <div className="text-xs font-black uppercase tracking-wide" style={{ color: guide.theme.primaryDark }}>
                  <MathText text={ex.code} />
                </div>
                <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  <MathText text={ex.statement} />
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs sm:text-sm font-semibold">
                  <MathText text={ex.answer} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
