import React from 'react';
import { Plus, Trash2, GripVertical } from 'lucide-react';

interface Row { id: string; range: string; benefit: string; }
interface SlabTable { title: string; rows: Row[]; }

interface Props {
  instanceId: string;
  config: {
    title?: string;
    description?: string;
    tables: SlabTable[];
  };
  onUpdate: (config: any) => void;
}

// ── Immutable helpers ──────────────────────────────────────────────────────────
const updateTables = (tables: SlabTable[], idx: number, patch: Partial<SlabTable>): SlabTable[] =>
  tables.map((t, i) => (i === idx ? { ...t, ...patch } : t));

export const ValueSlabs: React.FC<Props> = ({ config, onUpdate }) => {
  const tables: SlabTable[] = config.tables || [];

  const set = (patch: any) => onUpdate({ ...config, ...patch });
  const stopBubble = (e: React.SyntheticEvent) => e.stopPropagation();

  // ── Table-level ops ──────────────────────────────────────────────────────────
  const addTable = () =>
    set({
      tables: [
        ...tables,
        { title: `Slab Table ${tables.length + 1}`, rows: [{ id: `r-${Date.now()}`, range: '', benefit: '' }] },
      ],
    });

  const removeTable = (idx: number) =>
    set({ tables: tables.filter((_, i) => i !== idx) });

  const renameTable = (idx: number, title: string) =>
    set({ tables: updateTables(tables, idx, { title }) });

  // ── Row-level ops ────────────────────────────────────────────────────────────
  const addRow = (tIdx: number) =>
    set({
      tables: updateTables(tables, tIdx, {
        rows: [...tables[tIdx].rows, { id: `r-${Date.now()}`, range: '', benefit: '' }],
      }),
    });

  const removeRow = (tIdx: number, rowId: string) =>
    set({
      tables: updateTables(tables, tIdx, {
        rows: tables[tIdx].rows.filter(r => r.id !== rowId),
      }),
    });

  const updateRow = (tIdx: number, rowId: string, field: keyof Row, val: string) =>
    set({
      tables: updateTables(tables, tIdx, {
        rows: tables[tIdx].rows.map(r => (r.id === rowId ? { ...r, [field]: val } : r)),
      }),
    });

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div
      className="p-5 space-y-4"
      onPointerDown={stopBubble}
      onMouseDown={stopBubble}
      onClick={stopBubble}
    >
      {/* Section meta */}
      <div className="space-y-1">
        <input
          type="text"
          className="w-full text-base font-bold text-slate-800 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple transition-colors placeholder:text-slate-300"
          value={config.title || ''}
          onChange={e => set({ title: e.target.value })}
          placeholder="Section title…"
        />
        <textarea
          rows={1}
          className="w-full text-xs text-slate-400 bg-transparent outline-none resize-none placeholder:text-slate-300"
          value={config.description || ''}
          onChange={e => set({ description: e.target.value })}
          placeholder="Optional description / sub-heading…"
        />
      </div>

      {/* Tables row */}
      <div className="flex flex-wrap gap-3 items-start">
        {tables.map((table, tIdx) => (
          <div
            key={tIdx}
            className="group/tbl flex-1 min-w-[200px] rounded-xl border border-slate-150 bg-white shadow-sm overflow-hidden"
          >
            {/* Table title bar */}
            <div className="flex items-center gap-1.5 bg-slate-50 border-b border-slate-100 px-3 py-2">
              <GripVertical size={12} className="text-slate-200 cursor-grab shrink-0" />
              <input
                type="text"
                className="flex-1 text-[11px] font-black text-slate-500 uppercase tracking-wider bg-transparent outline-none min-w-0"
                value={table.title}
                onChange={e => renameTable(tIdx, e.target.value)}
                placeholder="Table name…"
              />
              {tables.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTable(tIdx)}
                  className="shrink-0 text-slate-200 hover:text-red-400 transition-colors opacity-0 group-hover/tbl:opacity-100"
                  title="Remove this table"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>

            {/* Column headers */}
            <div className="grid grid-cols-[1fr_80px_24px] text-[9px] font-black text-slate-400 uppercase tracking-widest px-3 py-1.5 border-b border-slate-50">
              <span>GSR Range</span>
              <span className="text-right">Benefit</span>
              <span />
            </div>

            {/* Rows */}
            {table.rows.map(row => (
              <div
                key={row.id}
                className="group/row grid grid-cols-[1fr_80px_24px] items-center border-b border-slate-50 last:border-0 hover:bg-slate-50/60 transition-colors px-3"
              >
                <input
                  type="text"
                  className="py-2 text-sm bg-transparent outline-none text-slate-700 placeholder:text-slate-200 min-w-0"
                  value={row.range}
                  onChange={e => updateRow(tIdx, row.id, 'range', e.target.value)}
                  placeholder="50k – 1L"
                />
                <input
                  type="text"
                  className="py-2 text-sm bg-transparent outline-none font-bold text-brand-purple text-right placeholder:text-slate-200"
                  value={row.benefit}
                  onChange={e => updateRow(tIdx, row.id, 'benefit', e.target.value)}
                  placeholder="2%"
                />
                <button
                  type="button"
                  onClick={() => removeRow(tIdx, row.id)}
                  className="flex items-center justify-center text-slate-200 hover:text-red-400 opacity-0 group-hover/row:opacity-100 transition-all"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}

            {/* Add row */}
            <button
              type="button"
              onClick={() => addRow(tIdx)}
              className="w-full py-2 flex items-center justify-center gap-1 text-[10px] font-black text-slate-300 hover:text-brand-purple hover:bg-brand-purple/5 uppercase tracking-widest transition-all border-t border-slate-50"
            >
              <Plus size={10} /> Add Row
            </button>
          </div>
        ))}

        {/* Add-table card */}
        <button
          type="button"
          onClick={addTable}
          className="flex-none w-36 min-h-[120px] rounded-xl border-2 border-dashed border-slate-200 hover:border-brand-purple/40 hover:bg-brand-purple/5 transition-all flex flex-col items-center justify-center gap-2 text-slate-300 hover:text-brand-purple group"
        >
          <div className="w-8 h-8 rounded-full border-2 border-current flex items-center justify-center group-hover:scale-110 transition-transform">
            <Plus size={16} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest">Add Table</span>
        </button>
      </div>
    </div>
  );
};
