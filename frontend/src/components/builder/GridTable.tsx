import React from 'react';
import { Plus, Trash2, X } from 'lucide-react';

interface Props {
  instanceId: string;
  config: {
    title?: string;
    note?: string;
    headers: string[];
    rows: string[][];
  };
  onUpdate: (config: any) => void;
}

export const GridTable: React.FC<Props> = ({ config, onUpdate }) => {
  const headers = config.headers || ['Column 1', 'Column 2'];
  const rows = config.rows || [Array(headers.length).fill('')];
  const set = (patch: any) => onUpdate({ ...config, ...patch });
  const stopBubble = (e: React.SyntheticEvent) => e.stopPropagation();

  const addRow = () =>
    set({ rows: [...rows, Array(headers.length).fill('')] });

  const removeRow = (ri: number) =>
    set({ rows: rows.filter((_, i) => i !== ri) });

  const addColumn = () => {
    set({
      headers: [...headers, `Col ${headers.length + 1}`],
      rows: rows.map(r => [...r, '']),
    });
  };

  const removeColumn = (ci: number) => {
    if (headers.length <= 1) return;
    set({
      headers: headers.filter((_, i) => i !== ci),
      rows: rows.map(r => r.filter((_, i) => i !== ci)),
    });
  };

  const updateHeader = (ci: number, val: string) => {
    const h = [...headers];
    h[ci] = val;
    set({ headers: h });
  };

  const updateCell = (ri: number, ci: number, val: string) => {
    const updated = rows.map(r => [...r]);
    if (!updated[ri]) updated[ri] = Array(headers.length).fill('');
    updated[ri][ci] = val;
    set({ rows: updated });
  };

  return (
    <div className="p-4 space-y-3" onPointerDown={stopBubble} onMouseDown={stopBubble} onClick={stopBubble}>
      {/* Title + note */}
      <div className="space-y-1">
        <input
          type="text"
          className="w-full text-sm font-bold text-slate-800 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple transition-colors placeholder:text-slate-300"
          value={config.title || ''}
          onChange={e => set({ title: e.target.value })}
          placeholder="Table title…"
        />
        <input
          type="text"
          className="w-full text-xs text-slate-400 bg-transparent outline-none placeholder:text-slate-300"
          value={config.note || ''}
          onChange={e => set({ note: e.target.value })}
          placeholder="Sub-heading / note (e.g. product list)…"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="text-sm border-collapse" style={{ minWidth: '100%' }}>
          <thead>
            <tr className="bg-slate-50">
              {headers.map((h, ci) => (
                <th
                  key={ci}
                  className="group/hcell relative border border-slate-200 p-0 min-w-[72px]"
                >
                  <input
                    type="text"
                    value={h}
                    onChange={e => updateHeader(ci, e.target.value)}
                    className="w-full px-2 py-2 text-[11px] font-bold text-slate-700 bg-transparent outline-none text-center block"
                  />
                  {headers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeColumn(ci)}
                      title="Remove column"
                      className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-red-400 text-white rounded-full hidden group-hover/hcell:flex items-center justify-center z-10"
                    >
                      <X size={7} />
                    </button>
                  )}
                </th>
              ))}
              {/* + column */}
              <th className="border border-slate-100 w-8 p-0">
                <button
                  type="button"
                  onClick={addColumn}
                  title="Add column"
                  className="w-full h-full p-2 text-slate-300 hover:text-brand-purple hover:bg-brand-purple/5 transition-colors flex items-center justify-center"
                >
                  <Plus size={11} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} className="group/row hover:bg-brand-purple/5 transition-colors">
                {headers.map((_, ci) => (
                  <td key={ci} className="border border-slate-100 p-0 min-w-[72px]">
                    <input
                      type="text"
                      value={row[ci] ?? ''}
                      onChange={e => updateCell(ri, ci, e.target.value)}
                      className={`w-full px-2 py-2 text-xs bg-transparent outline-none text-center ${
                        ci === 0 ? 'font-semibold text-slate-700' : 'text-slate-600'
                      }`}
                    />
                  </td>
                ))}
                {/* row delete */}
                <td className="border border-slate-100 w-8 p-0">
                  <button
                    type="button"
                    onClick={() => removeRow(ri)}
                    title="Remove row"
                    className="w-full p-2 text-slate-200 hover:text-red-400 transition-colors opacity-0 group-hover/row:opacity-100 flex items-center justify-center"
                  >
                    <Trash2 size={10} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* + row */}
        <button
          type="button"
          onClick={addRow}
          className="w-full py-2 text-[10px] font-black text-slate-300 hover:text-brand-purple hover:bg-brand-purple/5 uppercase tracking-widest transition-all flex items-center justify-center gap-1 border-t border-slate-100"
        >
          <Plus size={10} /> Add Row
        </button>
      </div>
    </div>
  );
};
