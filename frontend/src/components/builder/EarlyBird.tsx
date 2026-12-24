import React from 'react';
import { Plus, Trash2, Calendar, GripVertical } from 'lucide-react';

interface Row { id: string; range: string; benefit: string; }
interface Window { label: string; rows: Row[]; }

interface Props {
  instanceId: string;
  config: {
    title?: string;
    startDate?: string;
    endDate?: string;
    tables: Window[];
  };
  onUpdate: (config: any) => void;
}

// ── Immutable helpers ──────────────────────────────────────────────────────────
const patchWindow = (tables: Window[], idx: number, patch: Partial<Window>): Window[] =>
  tables.map((t, i) => (i === idx ? { ...t, ...patch } : t));

export const EarlyBird: React.FC<Props> = ({ config, onUpdate }) => {
  const tables: Window[] = config.tables || [];
  const set = (patch: any) => onUpdate({ ...config, ...patch });
  const stopBubble = (e: React.SyntheticEvent) => e.stopPropagation();

  // ── Window ops ───────────────────────────────────────────────────────────────
  const addWindow = () =>
    set({
      tables: [
        ...tables,
        {
          label: `Window ${tables.length + 1} (edit me)`,
          rows: [{ id: `eb-${Date.now()}`, range: '', benefit: '' }],
        },
      ],
    });

  const removeWindow = (idx: number) =>
    set({ tables: tables.filter((_, i) => i !== idx) });

  const updateLabel = (idx: number, label: string) =>
    set({ tables: patchWindow(tables, idx, { label }) });

  // ── Row ops ──────────────────────────────────────────────────────────────────
  const addRow = (wIdx: number) =>
    set({
      tables: patchWindow(tables, wIdx, {
        rows: [...tables[wIdx].rows, { id: `eb-r-${Date.now()}`, range: '', benefit: '' }],
      }),
    });

  const removeRow = (wIdx: number, rowId: string) =>
    set({
      tables: patchWindow(tables, wIdx, {
        rows: tables[wIdx].rows.filter(r => r.id !== rowId),
      }),
    });

  const updateRow = (wIdx: number, rowId: string, field: keyof Row, val: string) =>
    set({
      tables: patchWindow(tables, wIdx, {
        rows: tables[wIdx].rows.map(r => (r.id === rowId ? { ...r, [field]: val } : r)),
      }),
    });

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="p-5 space-y-4" onPointerDown={stopBubble} onMouseDown={stopBubble} onClick={stopBubble}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <input
          type="text"
          className="flex-1 min-w-0 text-base font-bold text-slate-800 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple transition-colors placeholder:text-slate-300"
          value={config.title || ''}
          onChange={e => set({ title: e.target.value })}
          placeholder="Section title…"
        />

        {/* Overall date range */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5 shrink-0">
          <Calendar size={13} className="text-slate-400" />
          <input
            type="date"
            className="text-xs text-slate-500 bg-transparent outline-none"
            value={config.startDate || ''}
            onChange={e => set({ startDate: e.target.value })}
            title="Offer start date"
          />
          <span className="text-slate-300 text-xs">–</span>
          <input
            type="date"
            className="text-xs text-slate-500 bg-transparent outline-none"
            value={config.endDate || ''}
            onChange={e => set({ endDate: e.target.value })}
            title="Offer end date"
          />
        </div>
      </div>

      {/* Windows grid */}
      <div className="flex flex-wrap gap-3 items-start">
        {tables.map((win, wIdx) => (
          <div
            key={wIdx}
            className="group/win flex-1 min-w-[200px] rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden"
          >
            {/* Window label */}
            <div className="flex items-center gap-1.5 bg-slate-50 border-b border-slate-100 px-3 py-2">
              <GripVertical size={12} className="text-slate-200 cursor-grab shrink-0" />
              <Calendar size={12} className="text-brand-purple/50 shrink-0" />
              <input
                type="text"
                className="flex-1 text-[11px] font-bold text-slate-600 bg-transparent outline-none min-w-0"
                value={win.label}
                onChange={e => updateLabel(wIdx, e.target.value)}
                placeholder="Window label (e.g. 1–10 Mar)…"
              />
              {tables.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWindow(wIdx)}
                  className="shrink-0 text-slate-200 hover:text-red-400 opacity-0 group-hover/win:opacity-100 transition-all"
                  title="Remove this window"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>

            {/* Column headers */}
            <div className="grid grid-cols-[1fr_80px_24px] text-[9px] font-black text-slate-400 uppercase tracking-widest px-3 py-1.5 border-b border-slate-50">
              <span>GSR Slab</span>
              <span className="text-right">Extra CN %</span>
              <span />
            </div>

            {/* Rows */}
            {win.rows.map(row => (
              <div
                key={row.id}
                className="group/row grid grid-cols-[1fr_80px_24px] items-center border-b border-slate-50 last:border-0 hover:bg-slate-50/60 transition-colors px-3"
              >
                <input
                  type="text"
                  className="py-2 text-sm bg-transparent outline-none text-slate-700 placeholder:text-slate-200 min-w-0"
                  value={row.range}
                  onChange={e => updateRow(wIdx, row.id, 'range', e.target.value)}
                  placeholder="e.g. 3L+"
                />
                <input
                  type="text"
                  className="py-2 text-sm bg-transparent outline-none font-bold text-brand-purple text-right placeholder:text-slate-200"
                  value={row.benefit}
                  onChange={e => updateRow(wIdx, row.id, 'benefit', e.target.value)}
                  placeholder="0.5%"
                />
                <button
                  type="button"
                  onClick={() => removeRow(wIdx, row.id)}
                  className="flex items-center justify-center text-slate-200 hover:text-red-400 opacity-0 group-hover/row:opacity-100 transition-all"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}

            {/* Add row */}
            <button
              type="button"
              onClick={() => addRow(wIdx)}
              className="w-full py-2 flex items-center justify-center gap-1 text-[10px] font-black text-slate-300 hover:text-brand-purple hover:bg-brand-purple/5 uppercase tracking-widest transition-all border-t border-slate-50"
            >
              <Plus size={10} /> Add Row
            </button>
          </div>
        ))}

        {/* Add-window card */}
        <button
          type="button"
          onClick={addWindow}
          className="flex-none w-36 min-h-[120px] rounded-xl border-2 border-dashed border-slate-200 hover:border-brand-purple/40 hover:bg-brand-purple/5 transition-all flex flex-col items-center justify-center gap-2 text-slate-300 hover:text-brand-purple group"
        >
          <div className="w-8 h-8 rounded-full border-2 border-current flex items-center justify-center group-hover:scale-110 transition-transform">
            <Plus size={16} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest">Add Window</span>
        </button>
      </div>
    </div>
  );
};
