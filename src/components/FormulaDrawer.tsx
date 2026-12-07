import React, { useMemo, useState } from 'react';
import { BookOpen, Calculator, Search, Table2, X } from 'lucide-react';
import { OFFICIAL_EX2_FORMULARIO } from '../data/formulario';
import {
  invNormalCdf,
  NORMAL_TABLE_COLS,
  NORMAL_TABLE_ROWS,
  normalCdf,
} from '../utils/normalTable';
import { MathText } from './MathText';

interface FormulaDrawerProps {
  open: boolean;
  initialTab?: 'tabla' | 'formulario';
  onClose: () => void;
}

export const NormalTablePanel: React.FC = () => {
  const [zInput, setZInput] = useState('1.645');
  const [pInput, setPInput] = useState('0.95');

  const parsedZ = useMemo(() => {
    const clean = zInput.replace(',', '.').trim();
    const num = Number(clean);
    return clean !== '' && Number.isFinite(num) ? num : null;
  }, [zInput]);

  const parsedP = useMemo(() => {
    const clean = pInput.replace(',', '.').trim();
    const num = Number(clean);
    return clean !== '' && Number.isFinite(num) && num > 0 && num < 1 ? num : null;
  }, [pInput]);

  const highlightCoords = useMemo(() => {
    if (parsedZ === null) return null;
    const absZ = Math.abs(parsedZ);
    if (absZ > 4.095) return null;
    const rounded = Math.round(absZ * 100);
    const rowIdx = Math.floor(rounded / 10);
    const colIdx = rounded % 10;
    return { rowIdx, colIdx, zRounded: (rounded / 100).toFixed(2) };
  }, [parsedZ]);

  return (
    <div className="space-y-4">
      {/* Interactive Z <-> Phi(z) Calculator */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-sky-700 dark:text-sky-300">
            <Calculator className="w-4 h-4" />
            <MathText text="Buscar $\Phi(z)$ dado $z$" />
          </div>
          <input
            type="text"
            inputMode="decimal"
            value={zInput}
            onChange={(e) => setZInput(e.target.value)}
            placeholder="Ej. 0.46, 1.645, -0.58"
            className="w-full rounded-xl border-2 border-sky-200 dark:border-sky-800 bg-white dark:bg-[#131F24] px-3 py-2 text-base font-extrabold tabular-nums outline-none focus:border-[#1CB0F6]"
          />
          {parsedZ !== null ? (
            <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
              <div className="rounded-xl bg-white dark:bg-[#1B2B33] p-2 border border-sky-100 dark:border-slate-700">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <MathText text="$\Phi(z)$" />
                </div>
                <div className="text-sm font-black text-[#1CB0F6] mt-0.5">
                  {normalCdf(parsedZ).toFixed(5)}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#1B2B33] p-2 border border-sky-100 dark:border-slate-700">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <MathText text="$1-\Phi(z)$" />
                </div>
                <div className="text-sm font-black text-amber-600 dark:text-amber-400 mt-0.5">
                  {(1 - normalCdf(parsedZ)).toFixed(5)}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-[#1B2B33] p-2 border border-sky-100 dark:border-slate-700">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <MathText text="$P(|Z|\le |z|)$" />
                </div>
                <div className="text-sm font-black text-[#58CC02] mt-0.5">
                  {(2 * normalCdf(Math.abs(parsedZ)) - 1).toFixed(5)}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              <MathText text="Ingresa un valor real de $z$." />
            </p>
          )}
        </div>

        <div className="rounded-2xl border-2 border-purple-200 dark:border-purple-900/60 bg-purple-50/70 dark:bg-purple-950/30 p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-purple-700 dark:text-purple-300">
            <Calculator className="w-4 h-4" />
            <MathText text="Inversa: hallar $z$ dado $p = \Phi(z)$" />
          </div>
          <input
            type="text"
            inputMode="decimal"
            value={pInput}
            onChange={(e) => setPInput(e.target.value)}
            placeholder="Ej. 0.95, 0.975, 0.90"
            className="w-full rounded-xl border-2 border-purple-200 dark:border-purple-800 bg-white dark:bg-[#131F24] px-3 py-2 text-base font-extrabold tabular-nums outline-none focus:border-purple-500"
          />
          {parsedP !== null ? (
            <div className="rounded-xl bg-white dark:bg-[#1B2B33] px-3 py-2.5 border border-purple-100 dark:border-slate-700 flex items-center justify-between tabular-nums">
              <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                <MathText text={`$z_{${parsedP}}$`} />
              </span>
              <span className="text-lg font-black text-purple-600 dark:text-purple-300">
                {invNormalCdf(parsedP).toFixed(4)}
              </span>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Ingresa una probabilidad entre 0 y 1.</p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {['0.90', '0.95', '0.975', '0.99'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setPInput(preset)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 text-xs font-extrabold text-purple-700 dark:text-purple-300"
              >
                p={preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Full Official EX2 Table (Page 5 of EX2's_enunciados.pdf) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-between gap-2">
          <span className="text-sm font-black">Tabla Normal Estándar · Φ(z) = P(Z ≤ z)</span>
          {highlightCoords && (
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-[#1CB0F6] text-white tabular-nums">
              z = {highlightCoords.zRounded}
            </span>
          )}
        </div>
        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full text-center text-xs sm:text-[13px] tabular-nums border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-900">
              <tr>
                <th className="sticky left-0 z-20 bg-slate-200 dark:bg-slate-800 px-2.5 py-2 font-black text-slate-700 dark:text-slate-200">
                  z
                </th>
                {NORMAL_TABLE_COLS.map((c) => (
                  <th key={c} className="px-2 py-2 font-black text-slate-600 dark:text-slate-300">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {NORMAL_TABLE_ROWS.map((row, rIdx) => (
                <tr key={row.zRow} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="sticky left-0 bg-slate-50 dark:bg-slate-900/95 px-2.5 py-1.5 font-black text-slate-700 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800">
                    {row.zRow}
                  </td>
                  {row.values.map((val, cIdx) => {
                    const active =
                      highlightCoords?.rowIdx === rIdx && highlightCoords?.colIdx === cIdx;
                    return (
                      <td
                        key={cIdx}
                        onClick={() => setZInput((rIdx / 10 + cIdx / 100).toFixed(2))}
                        className={`px-2 py-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1CB0F6] text-white font-black rounded'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const FormulaDrawer: React.FC<FormulaDrawerProps> = ({
  open,
  initialTab = 'tabla',
  onClose,
}) => {
  const [tab, setTab] = useState<'tabla' | 'formulario'>(initialTab);
  const [search, setSearch] = useState('');

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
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
  }, [search]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex flex-col justify-end sm:items-center sm:justify-center">
      <div className="bg-white dark:bg-[#131F24] w-full sm:max-w-2xl h-[88vh] sm:h-[84vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-duo-slide-up">
        {/* Drawer Header */}
        <div className="px-4 pt-3.5 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black leading-tight">Hoja Oficial EX2 · 1EST20</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tabla Normal Φ(z) y Formulario Oficial (págs. 3–5)
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar formulario"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setTab('tabla')}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'tabla'
                  ? 'bg-[#1CB0F6] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Table2 className="w-4 h-4" />
              Tabla Normal Φ(z)
            </button>
            <button
              onClick={() => setTab('formulario')}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'formulario'
                  ? 'bg-[#58CC02] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Formulario EX2
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 pb-safe">
          {tab === 'tabla' ? (
            <NormalTablePanel />
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar Poisson, Pascal, Bivariada, Wiener..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B2B33] border border-slate-200 dark:border-slate-700 text-sm font-semibold outline-none focus:border-[#58CC02]"
                />
              </div>

              {filteredSections.map((sec) => (
                <section
                  key={sec.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B2B33] overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white font-black text-sm">
                    {sec.title}
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sec.items.map((item) => (
                      <div key={item.label} className="p-3.5 space-y-1.5">
                        <div className="text-[15px] font-extrabold text-slate-900 dark:text-white">
                          <MathText text={item.label} />
                        </div>
                        <MathText text={item.formula} boxedDisplay />
                        {item.extra && (
                          <div className="text-[14px] text-slate-600 dark:text-slate-300">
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
        </div>
      </div>
    </div>
  );
};
