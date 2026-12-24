import React, { useState, useRef } from 'react';
import { Plus, Trash2, X, Type, AlignLeft, MessageSquare, Table, Calendar, BarChart2, Star, Image as ImageIcon, ArrowUp, ArrowDown, Grid3X3, ChevronLeft } from 'lucide-react';
import { ComponentBlock } from '../../types';
import { InBillTable } from './InBillTable';
import { ValueSlabs } from './ValueSlabs';
import { EarlyBird } from './EarlyBird';
import { Bonanza } from './Bonanza';
import { ImageComponent } from './Image';
import { RichText } from './RichText';
import { GridTable } from './GridTable';
import { SearchableSelect, SelectOption } from '../common/SearchableSelect';
import { MultiSelect } from '../common/MultiSelect';

interface Props {
  instanceId: string;
  blocks: ComponentBlock[];
  onUpdate: (blocks: ComponentBlock[]) => void;
  categories?: any[];
  products?: any[];
  geography?: any[];
}

// ── Block type catalogue (for the "+ Add Block" menu) ─────────────────────────
const ADDABLE_BLOCKS = [
  { type: 'section-title',  label: 'Section Title',  icon: Type,        defaultConfig: { title: '', alignment: 'left' } },
  { type: 'rich-text',      label: 'Rich Text',       icon: AlignLeft,   defaultConfig: { content: '', alignment: 'left' } },
  { type: 'note',           label: 'Note',            icon: MessageSquare, defaultConfig: { prefix: 'Note:', content: '', isItalic: true, isSmall: true } },
  { type: 'date-range',     label: 'Date Range',      icon: Calendar,    defaultConfig: { label: 'Valid', startDate: '', endDate: '' } },
  { type: 'value-slabs',    label: 'Value Slabs',     icon: BarChart2,   defaultConfig: { title: '', tables: [{ title: 'Slab Table 1', rows: [{ id: `r-${Date.now()}`, range: '', benefit: '' }] }] } },
  { type: 'early-bird',     label: 'Early Bird',      icon: Calendar,    defaultConfig: { title: '', tables: [{ label: 'Window 1', rows: [{ id: `eb-${Date.now()}`, range: '', benefit: '' }] }] } },
  { type: 'bonanza',        label: 'Bonanza',         icon: Star,        defaultConfig: { title: '', rows: [{ id: `bz-${Date.now()}`, gsrValue: '', benefit: '' }] } },
  { type: 'in-bill-table',  label: 'In-Bill Table',   icon: Table,       defaultConfig: { title: '', rows: [] } },
  { type: 'image',          label: 'Image',           icon: ImageIcon,   defaultConfig: { url: '', align: 'center', width: '200px' } },
  // grid-table has special handling in the dropdown (grid picker) — no defaultConfig needed here
];

const GRID_MAX_R = 8;
const GRID_MAX_C = 10;

type TableRow = {
  id: string;
  values: Record<string, any>;
};

const getZoneOptions = (geography: any[]): SelectOption[] => {
  const root = geography.find((g: any) => g.id === 'all-zone');
  const zones = root?.children || geography.filter((g: any) => g.type === 'zone' && g.id !== 'all-zone');
  return [
    { value: 'all-zone', label: 'All' },
    ...zones.map((zone: any) => ({ value: zone.id, label: zone.name })),
  ];
};

export const CompositePresetRenderer: React.FC<Props> = ({
  blocks, onUpdate, categories = [], products = [], geography = []
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [menuView, setMenuView] = useState<'list' | 'grid'>('list');
  const [gridHover, setGridHover] = useState({ r: 0, c: 0 });
  const bottomRef = useRef<HTMLDivElement>(null);
  const stopBubble = (e: React.SyntheticEvent) => e.stopPropagation();

  // ── Mutations ───────────────────────────────────────────────────────────────
  const updateBlock = (blockId: string, newConfig: any) => {
    onUpdate(blocks.map(b => b.id === blockId ? { ...b, config: { ...b.config, ...newConfig } } : b));
  };

  const updateFullBlock = (blockId: string, patch: Partial<ComponentBlock>) => {
    onUpdate(blocks.map(b => b.id === blockId ? { ...b, ...patch } : b));
  };

  const removeBlock = (blockId: string) => {
    onUpdate(blocks.filter(b => b.id !== blockId));
  };

  const moveBlock = (blockId: string, direction: 'up' | 'down') => {
    const idx = blocks.findIndex(b => b.id === blockId);
    if (idx === -1) return;
    const next = [...blocks];
    if (direction === 'up' && idx > 0) {
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    } else if (direction === 'down' && idx < next.length - 1) {
      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
    }
    onUpdate(next);
  };

  const addBlock = (type: string, defaultConfig: any) => {
    const newBlock: ComponentBlock = {
      id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      type: type as any,
      config: JSON.parse(JSON.stringify(defaultConfig)),
    };
    onUpdate([...blocks, newBlock]);
    setShowAddMenu(false);
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const getSelectOptions = (dataType: string, row: TableRow, columns: any[] = []): SelectOption[] => {
    switch (dataType) {
      case 'category-selector':
        return categories.map((c: any) => ({ value: c.id, label: c.name }));
      case 'subtype-selector':
        return [
          { value: 'Interior', label: 'Interior' },
          { value: 'Exterior', label: 'Exterior' },
          { value: 'Stainers', label: 'Stainers' },
          { value: 'Enamels', label: 'Enamels' },
          { value: 'Wood Finish', label: 'Wood Finish' },
          { value: 'Waterproofing', label: 'Waterproofing' },
        ];
      case 'applicability-selector':
        return getZoneOptions(geography);
      case 'product-multi-select': {
        const categoryColId = columns.find((col: any) => col.dataType === 'category-selector')?.id;
        const categoryId = categoryColId ? row.values?.[categoryColId] : (row.values?.category || row.values?.categoryId || '');
        const productsForRow = categoryId
          ? products.filter((p: any) => p.categoryId === categoryId)
          : products;
        return productsForRow.map((p: any) => ({
          value: p.id,
          label: `${p.description} (${p.productCode})`,
        }));
      }
      default:
        return [];
    }
  };

  const ensureTableRows = (block: ComponentBlock): TableRow[] => {
    const rows = Array.isArray((block.config as any).rows) ? (block.config as any).rows : [];
    return rows;
  };

  const updateTableBlock = (blockId: string, rows: TableRow[]) => {
    updateBlock(blockId, { rows });
  };

  const updateHorizontalRowChild = (blockId: string, childId: string, patch: any) => {
    const block = blocks.find(b => b.id === blockId);
    const children = ((block?.config as any)?.children || []).map((child: any) =>
      child.id === childId
        ? { ...child, config: { ...(child.config || {}), ...patch } }
        : child
    );
    updateBlock(blockId, { children });
  };

  const getHorizontalRowChildRows = (child: any) => {
    const rows = Array.isArray(child.config?.rows) && child.config.rows.length > 0
      ? child.config.rows
      : [{ id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, values: {} }];
    return rows;
  };

  const addHorizontalRowChildRow = (blockId: string, childId: string) => {
    const block = blocks.find(b => b.id === blockId);
    const child = (block?.config as any)?.children?.find((c: any) => c.id === childId);
    const rows = getHorizontalRowChildRows(child || {});
    updateHorizontalRowChild(blockId, childId, {
      rows: [...rows, { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, values: {} }],
    });
  };

  const updateHorizontalRowChildCell = (
    blockId: string,
    childId: string,
    rowId: string,
    columnId: string,
    value: string
  ) => {
    const block = blocks.find(b => b.id === blockId);
    const child = (block?.config as any)?.children?.find((c: any) => c.id === childId);
    const rows = getHorizontalRowChildRows(child || {});
    updateHorizontalRowChild(blockId, childId, {
      rows: rows.map((row: any) =>
        row.id === rowId
          ? { ...row, values: { ...(row.values || {}), [columnId]: value } }
          : row
      ),
    });
  };

  const removeHorizontalRowChildRow = (blockId: string, childId: string, rowId: string) => {
    const block = blocks.find(b => b.id === blockId);
    const child = (block?.config as any)?.children?.find((c: any) => c.id === childId);
    const rows = getHorizontalRowChildRows(child || {});
    updateHorizontalRowChild(blockId, childId, {
      rows: rows.filter((row: any) => row.id !== rowId),
    });
  };

  const addTableRow = (blockId: string) => {
    const block = blocks.find(b => b.id === blockId);
    const rows = ensureTableRows(block || { id: blockId, type: 'table', config: {} });
    updateTableBlock(blockId, [...rows, { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, values: {} }]);
  };

  const removeTableRow = (blockId: string, rowId: string) => {
    const block = blocks.find(b => b.id === blockId);
    const rows = ensureTableRows(block || { id: blockId, type: 'table', config: {} });
    updateTableBlock(blockId, rows.filter(r => r.id !== rowId));
  };

  const updateTableCell = (blockId: string, rowId: string, columnId: string, value: any) => {
    const block = blocks.find(b => b.id === blockId);
    const rows = ensureTableRows(block || { id: blockId, type: 'table', config: {} });
    const tableColumns = (block?.config as any)?.columns || [];
    const targetColumn = tableColumns.find((col: any) => col.id === columnId);
    const nextRows = rows.map(r => {
      if (r.id !== rowId) return r;
      const nextValues = { ...r.values, [columnId]: value };
      if (targetColumn?.dataType === 'category-selector') {
        tableColumns
          .filter((col: any) => col.dataType === 'product-multi-select')
          .forEach((col: any) => {
            nextValues[col.id] = [];
          });
      }
      return { ...r, values: nextValues };
    });
    updateTableBlock(blockId, nextRows);
  };

  const getSelectedSummary = (col: any, row: TableRow, columns: any[]) => {
    const value = row.values?.[col.id];
    if (!value || (Array.isArray(value) && value.length === 0)) return '';

    if (col.dataType === 'category-selector') {
      return categories.find((c: any) => c.id === value)?.name || String(value);
    }

    if (col.dataType === 'subtype-selector') {
      return String(value);
    }

    if (col.dataType === 'applicability-selector') {
      const ids = Array.isArray(value) ? value : [value];
      return ids
        .map((id: string) => id === 'all-zone'
          ? 'All'
          : (getZoneOptions(geography).find(opt => opt.value === id)?.label || id))
        .join(', ');
    }

    if (col.dataType === 'product-multi-select') {
      const ids = Array.isArray(value) ? value : [value];
      return ids
        .map((id: string) => products.find((p: any) => p.id === id)?.description || id)
        .join(', ');
    }

    return '';
  };

  // ── Render individual block ─────────────────────────────────────────────────
  const renderBlockContent = (block: ComponentBlock) => {
    switch (block.type as string) {

      case 'section-title':
        return (
          <div className="flex flex-col gap-1 py-1">
            <input
              type="text"
              value={block.config.title || ''}
              onChange={e => updateBlock(block.id, { title: e.target.value })}
              placeholder="Section Title…"
              className="w-full text-base font-black text-slate-800 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple pb-0.5 transition-colors"
              style={{ textAlign: block.config.alignment || 'left' }}
            />
            <div className="flex gap-2">
              {['left', 'center', 'right'].map(a => (
                <button
                  key={a}
                  onClick={() => updateBlock(block.id, { alignment: a })}
                  className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded transition-colors ${
                    (block.config.alignment || 'left') === a
                      ? 'bg-brand-purple text-white'
                      : 'text-slate-300 hover:text-slate-500'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        );

      case 'rich-text':
        return (
          <RichText
            instanceId={block.id}
            config={block.config}
            onUpdate={cfg => updateFullBlock(block.id, { config: cfg })}
            isEditing={true}
          />
        );

      case 'note':
        return (
          <div className="flex gap-2 bg-amber-50 border border-amber-200/50 rounded-lg p-3">
            <input
              type="text"
              value={block.config.prefix || 'Note:'}
              onChange={e => updateBlock(block.id, { prefix: e.target.value })}
              className="text-xs font-bold text-amber-700 bg-transparent outline-none w-16 shrink-0"
              placeholder="Note:"
            />
            <textarea
              value={block.config.content || ''}
              onChange={e => updateBlock(block.id, { content: e.target.value })}
              placeholder="Note content…"
              rows={2}
              className="flex-1 text-xs text-amber-900 bg-transparent outline-none resize-none italic leading-relaxed"
            />
          </div>
        );

      case 'date-range':
        return (
          <div className="flex items-center gap-3 bg-slate-50 rounded-xl border border-slate-100 px-4 py-2.5">
            <input
              type="text"
              value={block.config.label || 'Valid'}
              onChange={e => updateBlock(block.id, { label: e.target.value })}
              className="text-xs font-bold text-slate-500 uppercase tracking-widest bg-transparent outline-none w-24"
              placeholder="Label"
            />
            <span className="text-slate-300 text-xs">:</span>
            <input
              type="date"
              value={block.config.startDate || ''}
              onChange={e => updateBlock(block.id, { startDate: e.target.value })}
              className="text-sm border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-brand-purple transition-colors"
            />
            <span className="text-slate-400 text-xs">to</span>
            <input
              type="date"
              value={block.config.endDate || ''}
              onChange={e => updateBlock(block.id, { endDate: e.target.value })}
              className="text-sm border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-brand-purple transition-colors"
            />
          </div>
        );

      case 'in-bill-table':
        return (
          <InBillTable
            instanceId={block.id}
            rows={block.config.rows || []}
            title={block.config.title}
            categories={categories}
            allProducts={products}
            geographyData={geography}
            onUpdate={rows => updateBlock(block.id, { rows })}
          />
        );

      case 'value-slabs':
        return (
          <ValueSlabs
            instanceId={block.id}
            config={block.config}
            onUpdate={cfg => updateFullBlock(block.id, { config: cfg })}
          />
        );

      case 'early-bird':
        return (
          <EarlyBird
            instanceId={block.id}
            config={block.config}
            onUpdate={cfg => updateFullBlock(block.id, { config: cfg })}
          />
        );

      case 'bonanza':
        return (
          <Bonanza
            instanceId={block.id}
            config={block.config}
            onUpdate={cfg => updateFullBlock(block.id, { config: cfg })}
          />
        );

      case 'image':
        return (
          <ImageComponent
            instanceId={block.id}
            config={block.config}
            onUpdate={cfg => updateFullBlock(block.id, { config: cfg })}
          />
        );

      case 'footer':
        return (
          <div className="pt-6 border-t border-slate-200 mt-2 space-y-2">
            <input
              type="text"
              value={block.config.closingText || ''}
              onChange={e => updateBlock(block.id, { closingText: e.target.value })}
              placeholder="Closing text (e.g. Thanks & Regards,)"
              className="w-full text-sm text-slate-500 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple transition-colors"
            />
            <input
              type="text"
              value={block.config.signOff || ''}
              onChange={e => updateBlock(block.id, { signOff: e.target.value })}
              placeholder="Name / Designation"
              className="w-full text-sm font-bold text-slate-800 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-brand-purple transition-colors"
            />
          </div>
        );

      case 'table': {
        const columns = block.config.columns || [];
        const tableRows = ensureTableRows(block);

        return (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="pr-10">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Table — {columns.length} columns
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Add one row at a time. Each row becomes a PDF row when you save.
              </p>
            </div>

            {tableRows.length > 0 ? tableRows.map((row: TableRow, rowIdx: number) => (
              <div key={row.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-purple/10 text-[10px] font-black text-brand-purple">
                      {rowIdx + 1}
                    </span>
                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                      Row {rowIdx + 1}
                    </span>
                  </div>
                  <button
                    onClick={() => removeTableRow(block.id, row.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                  {columns.map((col: any) => {
                    const value = row.values?.[col.id] ?? (col.dataType === 'product-multi-select' || col.dataType === 'applicability-selector' ? [] : '');
                    const summary = getSelectedSummary(col, row, columns);
                    return (
                      <div key={col.id} className="block min-w-0">
                        <span className="mb-2 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                          {col.label}
                          {col.required && <span className="text-brand-purple"> *</span>}
                        </span>
                        {col.dataType === 'category-selector' || col.dataType === 'subtype-selector' ? (
                          <SearchableSelect
                            options={getSelectOptions(col.dataType, row, columns)}
                            value={Array.isArray(value) ? value[0] || '' : value}
                            onChange={(val) => updateTableCell(block.id, row.id, col.id, val)}
                            placeholder={`Select ${col.label.toLowerCase()}...`}
                          />
                        ) : col.dataType === 'applicability-selector' ? (
                          <MultiSelect
                            options={getSelectOptions(col.dataType, row, columns)}
                            values={Array.isArray(value) ? value : (value ? [value] : [])}
                            onChange={(vals) => updateTableCell(block.id, row.id, col.id, vals)}
                            placeholder="Select zones..."
                          />
                        ) : col.dataType === 'product-multi-select' ? (
                          <MultiSelect
                            options={getSelectOptions(col.dataType, row, columns)}
                            values={Array.isArray(value) ? value : []}
                            onChange={(vals) => updateTableCell(block.id, row.id, col.id, vals)}
                            placeholder="Select products..."
                            disabled={!columns.some((c: any) => c.dataType === 'category-selector' && row.values?.[c.id])}
                          />
                        ) : (
                          <input
                            type="text"
                            value={value}
                            onChange={e => updateTableCell(block.id, row.id, col.id, e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-brand-purple"
                            placeholder={col.label}
                          />
                        )}
                        {summary && (
                          <div className="mt-2 text-[10px] font-semibold text-slate-500 leading-relaxed">
                            Selected: {summary}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 p-8 text-center">
                <p className="text-sm font-semibold text-slate-500">No rows yet.</p>
                <p className="mt-1 text-xs text-slate-400">Add a row to start entering data for this section.</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => addTableRow(block.id)}
              className="w-full flex items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 py-2 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:border-brand-purple/30 hover:text-brand-purple hover:bg-brand-purple/5 transition-colors"
            >
              <Plus size={12} /> Add Row
            </button>
          </div>
        );
      }

      case 'grid-table':
        return (
          <GridTable
            instanceId={block.id}
            config={block.config}
            onUpdate={cfg => updateFullBlock(block.id, { config: cfg })}
          />
        );

      case 'horizontal-row':
        return (
          <div
            className="grid gap-3"
            style={{ gridTemplateColumns: `repeat(${block.config.columns || 2}, minmax(0, 1fr))` }}
          >
            {block.config.children?.map((child: any, idx: number) => (
              <div key={child.id || idx} className="border border-slate-100 rounded-xl bg-white overflow-hidden shadow-sm">
                {child.type === 'table' ? (
                  <div className="p-3 pt-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 pr-10">
                      <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                        Table {idx + 1}
                      </div>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-slate-100">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50">
                            {child.config.columns?.map((col: any) => (
                              <th key={col.id} className="px-3 py-2 border-b border-slate-100 font-bold text-slate-600 text-center">
                                {col.label}
                              </th>
                            ))}
                            <th className="w-10 border-b border-slate-100" />
                          </tr>
                        </thead>
                        <tbody>
                          {getHorizontalRowChildRows(child).map((row: any, rowIdx: number) => (
                            <tr key={row.id} className="group/row border-b border-slate-50 last:border-0">
                              {child.config.columns?.map((col: any) => (
                                <td key={col.id} className="px-1.5 py-1.5 border-r border-slate-50 last:border-r-0">
                                  <input
                                    type="text"
                                    value={row.values?.[col.id] ?? ''}
                                    onChange={e => updateHorizontalRowChildCell(block.id, child.id, row.id, col.id, e.target.value)}
                                    className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-700 outline-none focus:border-brand-purple"
                                    placeholder={col.dataType || col.label}
                                  />
                                </td>
                              ))}
                              <td className="w-10 px-1.5 py-1.5">
                                <button
                                  type="button"
                                  onClick={() => removeHorizontalRowChildRow(block.id, child.id, row.id)}
                                  className="w-full flex items-center justify-center text-slate-200 hover:text-red-400 opacity-0 group-hover/row:opacity-100 transition-all"
                                  title="Remove row"
                                >
                                  <Trash2 size={10} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button
                      type="button"
                      onClick={() => addHorizontalRowChildRow(block.id, child.id)}
                      className="w-full flex items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 py-2 text-[9px] font-black uppercase tracking-widest text-slate-300 hover:border-brand-purple/30 hover:text-brand-purple hover:bg-brand-purple/5 transition-colors"
                    >
                      <Plus size={10} /> Add Row
                    </button>
                  </div>
                ) : (
                  <div className="p-4 flex items-center justify-center min-h-[80px] text-[10px] font-black text-slate-300 uppercase tracking-widest text-center">
                    [{child.type}]
                  </div>
                )}
              </div>
            ))}
            {(!block.config.children || block.config.children.length === 0) && (
              <div className="col-span-full p-6 border-2 border-dashed border-slate-100 text-center text-xs text-slate-300 rounded-xl">
                No children — configure via Properties panel
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className="py-3 text-[10px] font-black text-slate-300 uppercase tracking-widest text-center">
            [{block.type}]
          </div>
        );
    }
  };

  // ─── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-1 py-2 px-5" onPointerDown={stopBubble} onMouseDown={stopBubble} onClick={stopBubble}>
      {blocks?.map((block, idx) => (
        <div key={block.id} className="relative group/block">
          {/* Per-block controls — appear on hover at top-right */}
          <div className="absolute right-0 top-1 flex items-center gap-0.5 opacity-0 group-hover/block:opacity-100 transition-opacity z-10">
          <button
            type="button"
            onClick={() => moveBlock(block.id, 'up')}
              disabled={idx === 0}
              className="p-1 text-slate-200 hover:text-brand-purple transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
              title="Move up"
            >
              <ArrowUp size={12} />
            </button>
          <button
            type="button"
            onClick={() => moveBlock(block.id, 'down')}
              disabled={idx === blocks.length - 1}
              className="p-1 text-slate-200 hover:text-brand-purple transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
              title="Move down"
            >
              <ArrowDown size={12} />
            </button>
          <button
            type="button"
            onClick={() => removeBlock(block.id)}
              className="p-1 text-slate-200 hover:text-red-400 transition-colors"
              title="Remove block"
            >
              <Trash2 size={12} />
            </button>
          </div>

          {/* Block content */}
          <div className="min-h-[20px]">
            {renderBlockContent(block)}
          </div>
        </div>
      ))}

      {/* Sentinel — scrolled into view after a block is added */}
      <div ref={bottomRef} />

      {/* ── Add Block button ── */}
      <div className="relative pt-2 pb-1">
        <button
          type="button"
          onClick={() => { setShowAddMenu(v => !v); setMenuView('list'); }}
          className="flex items-center gap-2 text-[10px] font-black text-slate-300 hover:text-brand-purple uppercase tracking-widest transition-colors group/add"
        >
          <div className="w-5 h-5 rounded-full border-2 border-current flex items-center justify-center group-hover/add:scale-110 transition-transform">
            <Plus size={10} />
          </div>
          Add Block
        </button>

        {/* Dropdown — opens upward so it's never hidden below the card */}
        {showAddMenu && (
          <div className="absolute left-0 bottom-full mb-2 z-50 bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/60 p-2 w-64">

            {menuView === 'list' ? (
              <>
                <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100 mb-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Insert Block</span>
                    <button type="button" onClick={() => setShowAddMenu(false)} className="text-slate-300 hover:text-slate-500">
                    <X size={13} />
                  </button>
                </div>
                <div className="space-y-0.5 max-h-60 overflow-y-auto">
                  {ADDABLE_BLOCKS.map(b => {
                    const Icon = b.icon;
                    return (
                      <button
                        type="button"
                        key={b.type}
                        onClick={() => addBlock(b.type, b.defaultConfig)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-purple/5 hover:text-brand-purple text-left transition-all group/item"
                      >
                        <Icon size={14} className="text-slate-400 group-hover/item:text-brand-purple shrink-0" />
                        <span className="text-xs font-bold text-slate-700 group-hover/item:text-brand-purple">{b.label}</span>
                      </button>
                    );
                  })}
                  {/* Grid Table — special entry that opens picker */}
                  <button
                    onClick={() => setMenuView('grid')}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-brand-purple/5 hover:text-brand-purple text-left transition-all group/item"
                  >
                    <Grid3X3 size={14} className="text-slate-400 group-hover/item:text-brand-purple shrink-0" />
                    <span className="text-xs font-bold text-slate-700 group-hover/item:text-brand-purple flex-1">Grid Table</span>
                    <span className="text-[9px] text-slate-300 group-hover/item:text-brand-purple/50">pick size →</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Grid picker view */}
                <div className="flex items-center gap-2 px-2 pb-2 border-b border-slate-100 mb-3">
                  <button type="button" onClick={() => setMenuView('list')} className="text-slate-300 hover:text-slate-600 transition-colors">
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex-1">
                    {gridHover.r > 0 && gridHover.c > 0
                      ? `${gridHover.r} × ${gridHover.c} table`
                      : 'Hover to select size'}
                  </span>
                  <button type="button" onClick={() => setShowAddMenu(false)} className="text-slate-300 hover:text-slate-500">
                    <X size={13} />
                  </button>
                </div>
                <div
                  className="p-1"
                  onMouseLeave={() => setGridHover({ r: 0, c: 0 })}
                >
                  {Array.from({ length: GRID_MAX_R }).map((_, ri) => (
                    <div key={ri} className="flex gap-0.5 mb-0.5">
                      {Array.from({ length: GRID_MAX_C }).map((_, ci) => (
                        <div
                          key={ci}
                          onMouseEnter={() => setGridHover({ r: ri + 1, c: ci + 1 })}
                          onClick={() => {
                            addBlock('grid-table', {
                              title: '',
                              note: '',
                              headers: Array.from({ length: gridHover.c }, (_, i) =>
                                i === 0 ? 'Category' : `Col ${i + 1}`
                              ),
                              rows: Array.from({ length: gridHover.r }, () =>
                                Array(gridHover.c).fill('')
                              ),
                            });
                            setMenuView('list');
                          }}
                          className={`w-5 h-5 rounded-sm border cursor-pointer transition-colors ${
                            ri < gridHover.r && ci < gridHover.c
                              ? 'bg-brand-purple/25 border-brand-purple/50'
                              : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
