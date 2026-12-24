import React from 'react';
import { Plus, Trash2, Calendar, Gift } from 'lucide-react';

interface Row { id: string; gsrValue: string; benefit: string; }

interface Props {
  instanceId: string;
  config: {
    title?: string;
    startDate?: string;
    endDate?: string;
    introText?: string;
    rows: Row[];
  };
  onUpdate: (config: any) => void;
}

export const Bonanza: React.FC<Props> = ({ config, onUpdate }) => {
  const rows: Row[] = config.rows || [];
  const set = (patch: any) => onUpdate({ ...config, ...patch });
  const stopBubble = (e: React.SyntheticEvent) => e.stopPropagation();

  const addRow = () =>
    set({ rows: [...rows, { id: `bz-${Date.now()}`, gsrValue: '', benefit: '' }] });

  const removeRow = (id: string) =>
    set({ rows: rows.filter(r => r.id !== id) });

  const updateRow = (id: string, field: keyof Row, val: string) =>
    set({ rows: rows.map(r => (r.id === id ? { ...r, [field]: val } : r)) });

  return (
    <div className="p-5 space-y-4" onPointerDown={stopBubble} onMouseDown={stopBubble} onClick={stopBubble}>
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0 space-y-1">
          <input
            type="text"
            className="w-full text-base font-bold text-slate-800 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple transition-colors placeholder:text-slate-300"
            value={config.title || ''}
            onChange={e => set({ title: e.target.value })}
            placeholder="Bonanza title…"
          />
          <textarea
            rows={1}
            className="w-full text-xs text-slate-400 bg-transparent outline-none resize-none placeholder:text-slate-300 leading-relaxed"
            value={config.introText || ''}
            onChange={e => set({ introText: e.target.value })}
            placeholder="Intro / conditions (optional)…"
          />
        </div>

        {/* Date range */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5 shrink-0">
          <Calendar size={13} className="text-slate-400" />
          <input
            type="date"
            className="text-xs text-slate-500 bg-transparent outline-none"
            value={config.startDate || ''}
            onChange={e => set({ startDate: e.target.value })}
            title="Start date"
          />
          <span className="text-slate-300 text-xs">–</span>
          <input
            type="date"
            className="text-xs text-slate-500 bg-transparent outline-none"
            value={config.endDate || ''}
            onChange={e => set({ endDate: e.target.value })}
            title="End date"
          />
        </div>
      </div>

      {/* Slabs table */}
      <div className="rounded-xl border border-slate-100 overflow-hidden bg-white shadow-sm">
        {/* Column headers */}
        <div className="grid grid-cols-[1fr_1fr_28px] text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b border-slate-100 px-4 py-2">
          <span>Billing Threshold (GSR)</span>
          <span>Gift / Reward</span>
          <span />
        </div>

        {/* Rows */}
        {rows.length === 0 && (
          <div className="py-6 text-center text-slate-300 text-xs">
            No slabs yet — click "Add Slab" below
          </div>
        )}

        {rows.map(row => (
          <div
            key={row.id}
            className="group/row grid grid-cols-[1fr_1fr_28px] items-center border-b border-slate-50 last:border-0 hover:bg-slate-50/60 transition-colors px-4"
          >
            <div className="flex items-center gap-2 py-3">
              <Gift size={12} className="text-slate-300 shrink-0" />
              <input
                type="text"
                className="flex-1 text-sm font-bold text-slate-700 bg-transparent outline-none placeholder:text-slate-200 min-w-0"
                value={row.gsrValue}
                onChange={e => updateRow(row.id, 'gsrValue', e.target.value)}
                placeholder="e.g. ₹5,00,000"
              />
            </div>
            <input
              type="text"
              className="py-3 text-sm text-brand-purple font-semibold bg-transparent outline-none placeholder:text-slate-200 min-w-0"
              value={row.benefit}
              onChange={e => updateRow(row.id, 'benefit', e.target.value)}
              placeholder="e.g. Holi Gift Pack"
            />
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              className="flex items-center justify-center text-slate-200 hover:text-red-400 opacity-0 group-hover/row:opacity-100 transition-all"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}

        {/* Add slab */}
        <button
          type="button"
          onClick={addRow}
          className="w-full py-3 flex items-center justify-center gap-2 text-[10px] font-black text-slate-300 hover:text-brand-purple hover:bg-brand-purple/5 uppercase tracking-widest transition-all border-t border-slate-50"
        >
          <Plus size={11} /> Add Slab
        </button>
      </div>
    </div>
  );
};
