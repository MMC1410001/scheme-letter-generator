import React, { useState, useEffect, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  useDraggable,
  DragOverlay,
  defaultDropAnimationSideEffects,
  DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus, Trash2, GripVertical, Settings2, Layout, Table, Calendar,
  Image as ImageIcon, MessageSquare, AlignLeft,
  Search, ChevronDown, ChevronRight, BookOpen, Layers, Hash, FileText, BarChart2,
  Star, Sparkles, MousePointer, X, AlignJustify, Grid3X3
} from 'lucide-react';
import { ComponentInstance } from '../../types';
import { useApp } from '../../context/AppContext';
import { RichText } from './RichText';
import { Note } from './Note';
import { InBillTable } from './InBillTable';
import { ValueSlabs } from './ValueSlabs';
import { EarlyBird } from './EarlyBird';
import { Bonanza } from './Bonanza';
import { ImageComponent } from './Image';
import { Footer } from './Footer';
import { MultiColumnLayout } from './MultiColumnLayout';
import { CompositePresetRenderer } from './CompositePresetRenderer';
import { GridTable } from './GridTable';
import { clsx } from 'clsx';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SortableItemProps {
  id: string;
  item: ComponentInstance;
  onUpdate: (updates: any) => void;
  onRemove: () => void;
  onSelect: () => void;
  isSelected: boolean;
  geography: any;
  categories: any;
  products: any;
}

interface BuilderProps {
  initialData: any;
  onChange?: (sections: ComponentInstance[]) => void;
  onSave?: (data: any) => Promise<void>;
  type: 'template' | 'scheme';
  hideSidebars?: boolean;
}

// ─── Component config helpers ─────────────────────────────────────────────────

const BLOCK_DEFAULTS: Record<string, any> = {
  'section-title': { title: 'New Section', alignment: 'left' },
  'rich-text':     { alignment: 'left', isItalic: false, isSmall: false },
  'note':          { prefix: 'Note:', bulletMode: false, isSmall: true, isItalic: true },
  'date-range':    { label: 'Valid From - To' },
  'table':         { columns: [{ id: 'col-1', label: 'New Column', dataType: 'text', required: false }] },
  'image':         { url: '', width: '200px', align: 'center' },
  'footer':        { closingText: 'Thanks & Regards,', signOff: '' },
  'horizontal-row':{ columns: 2, children: [] },
  'header': {
    blocks: [
      { id: 'block-0', type: 'rich-text', config: { alignment: 'right', content: '<p style="font-size:11px;font-weight:bold;">[Letter No]</p>' } },
      { id: 'block-1', type: 'image',     config: { url: '', align: 'center', width: '200px' } },
      { id: 'block-2', type: 'rich-text', config: { alignment: 'right', content: '<p style="font-size:11px;font-weight:bold;font-style:italic;">For [Region] region.</p>' } }
    ]
  },
  // ── Scheme incentive blocks ───────────────────────────────────────────────
  'value-slabs': {
    title: 'Value Slabs',
    tables: [{ title: 'Slab Table 1', rows: [{ id: 'r-1', range: '', benefit: '' }] }],
  },
  'early-bird': {
    title: 'Early Bird Scheme',
    tables: [{ label: 'Window 1', rows: [{ id: 'eb-1', range: '', benefit: '' }] }],
  },
  'bonanza': {
    title: 'Bonanza Offer',
    rows: [{ id: 'bz-1', gsrValue: '', benefit: '' }],
  },
  'in-bill-table': { title: '', rows: [] },
  'grid-table': { title: '', note: '', headers: ['Column 1', 'Column 2'], rows: [['', ''], ['', '']] },
};

const typeIcon = (type: string) => {
  switch (type) {
    case 'rich-text':       return AlignLeft;
    case 'in-bill-table':  return Table;
    case 'note':            return MessageSquare;
    case 'value-slabs':    return BarChart2;
    case 'early-bird':     return Calendar;
    case 'bonanza':        return Star;
    case 'image':           return ImageIcon;
    case 'footer':          return AlignJustify;
    case 'section-title':  return Hash;
    case 'table':           return Table;
    case 'date-range':     return Calendar;
    case 'horizontal-row': return Layout;
    case 'grid-table':     return Grid3X3;
    case 'header':          return Layout;
    default:                return Layers;
  }
};

// ─── Sidebar component definitions ───────────────────────────────────────────

const BASIC_BLOCKS = [
  { type: 'header',          name: 'Letter Header',    desc: 'Logo, letter number & date',         icon: Layout,        group: 'structure' },
  { type: 'section-title',   name: 'Section Title',    desc: 'Bold heading to open a section',     icon: Hash,          group: 'structure' },
  { type: 'rich-text',       name: 'Rich Text',        desc: 'Formatted paragraph, HTML editor',   icon: AlignLeft,     group: 'content' },
  { type: 'note',            name: 'Note / Bullets',   desc: 'Footnotes, conditions, bullets',     icon: MessageSquare, group: 'content' },
  { type: 'image',           name: 'Image',            desc: 'Logo, banner or campaign poster',    icon: ImageIcon,     group: 'content' },
  { type: 'date-range',      name: 'Date Range',       desc: 'Validity period block',              icon: Calendar,      group: 'content' },
  { type: 'in-bill-table',   name: 'In-Bill Table',    desc: 'Product/category incentive table',   icon: Table,         group: 'scheme' },
  { type: 'value-slabs',     name: 'Value Slabs',      desc: 'GSR range → benefit slab table',     icon: BarChart2,     group: 'scheme' },
  { type: 'early-bird',      name: 'Early Bird',       desc: 'Time-window GSR incentive tables',   icon: Calendar,      group: 'scheme' },
  { type: 'bonanza',         name: 'Bonanza',          desc: 'Billing threshold gift/reward table', icon: Star,         group: 'scheme' },
  { type: 'grid-table',      name: 'Grid Table',       desc: 'Freeform rows × columns table',      icon: Grid3X3,       group: 'layout' },
  { type: 'table',           name: 'Custom Table',     desc: 'Flexible data table, any columns',   icon: Table,         group: 'layout' },
  { type: 'horizontal-row',  name: 'Side-by-Side',     desc: 'Multi-column layout container',      icon: Layout,        group: 'layout' },
  { type: 'footer',          name: 'Footer / Sign-off',desc: 'Closing text & signature',           icon: AlignJustify,  group: 'layout' },
];

const BLOCK_GROUPS = [
  { key: 'structure', label: 'Structure',         color: 'text-slate-500' },
  { key: 'content',   label: 'Content',           color: 'text-blue-500' },
  { key: 'scheme',    label: 'Scheme Sections',   color: 'text-brand-purple' },
  { key: 'layout',    label: 'Layout & Tables',   color: 'text-orange-500' },
];

// ─── Inline Add Button (appears between sections) ─────────────────────────────

const InlineAddButton: React.FC<{ onAdd: (insertAt: number) => void; insertAt: number }> = ({ onAdd, insertAt }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className="relative flex items-center justify-center py-1 group/add"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={clsx(
        "h-px flex-1 transition-all",
        hovered ? "bg-brand-purple/30" : "bg-transparent"
      )} />
      <button
        onClick={() => onAdd(insertAt)}
        className={clsx(
          "mx-3 flex items-center justify-center w-7 h-7 rounded-full border-2 transition-all duration-150",
          hovered
            ? "bg-brand-purple border-brand-purple text-white scale-110 shadow-lg shadow-brand-purple/30"
            : "bg-white border-slate-200 text-slate-300 hover:border-brand-purple hover:text-brand-purple"
        )}
        title="Add block here"
      >
        <Plus size={14} />
      </button>
      <div className={clsx(
        "h-px flex-1 transition-all",
        hovered ? "bg-brand-purple/30" : "bg-transparent"
      )} />
    </div>
  );
};

// ─── Quick-add popover (shows when inline + is clicked) ──────────────────────

const QuickAddPopover: React.FC<{
  insertAt: number;
  componentDefs: any[];
  onAdd: (def: any, insertAt: number) => void;
  onClose: () => void;
}> = ({ insertAt, componentDefs, onAdd, onClose }) => {
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filteredBasic = BASIC_BLOCKS.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.desc.toLowerCase().includes(search.toLowerCase())
  );
  const filteredPresets = componentDefs.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    (d.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-[480px] max-h-[70vh] flex flex-col overflow-hidden animate-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-100">
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search blocks and presets…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 text-sm font-medium text-slate-700 outline-none placeholder:text-slate-300"
          />
          <button onClick={onClose} className="text-slate-300 hover:text-slate-500 transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-4 space-y-5 custom-scrollbar">
          {filteredBasic.length > 0 && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Basic Blocks</p>
              <div className="grid grid-cols-2 gap-2">
                {filteredBasic.map(block => {
                  const Icon = block.icon;
                  return (
                    <button
                      key={block.type}
                      onClick={() => {
                        const cfg = JSON.parse(JSON.stringify(BLOCK_DEFAULTS[block.type] || {}));
                        onAdd({ type: block.type, name: block.name, defaultConfig: cfg }, insertAt);
                        onClose();
                      }}
                      className="flex items-start gap-3 p-3 text-left rounded-xl border border-slate-100 hover:border-brand-purple/30 hover:bg-brand-purple/5 transition-all group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 group-hover:bg-brand-purple/10 group-hover:border-brand-purple/20 transition-all">
                        <Icon size={15} className="text-slate-500 group-hover:text-brand-purple" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 leading-tight">{block.name}</p>
                        <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">{block.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredPresets.length > 0 && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Saved Presets</p>
              <div className="grid grid-cols-2 gap-2">
                {filteredPresets.map((def: any) => {
                  const Icon = typeIcon(def.type);
                  return (
                    <button
                      key={def.id}
                      onClick={() => {
                        onAdd(def, insertAt);
                        onClose();
                      }}
                      className="flex items-start gap-3 p-3 text-left rounded-xl border border-slate-100 hover:border-brand-purple/30 hover:bg-brand-purple/5 transition-all group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-brand-purple/5 border border-brand-purple/20 flex items-center justify-center shrink-0 group-hover:bg-brand-purple/10 transition-all">
                        <Icon size={15} className="text-brand-purple/60 group-hover:text-brand-purple" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 leading-tight">{def.name}</p>
                        <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">{def.description || def.type}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredBasic.length === 0 && filteredPresets.length === 0 && (
            <div className="py-12 text-center text-slate-300">
              <Search size={28} strokeWidth={1} className="mx-auto mb-3 opacity-40" />
              <p className="text-xs font-bold">No blocks match "{search}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Draggable sidebar item ───────────────────────────────────────────────────

const DraggableSidebarItem = ({ type, name, desc, icon: Icon, onClick, isPreset, def }: any) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `sidebar-${isPreset ? 'preset-' + def.id : type}`,
    data: { type: 'sidebar-item', componentType: type, name, isPreset, def }
  });

  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={clsx(
        "flex items-center gap-3 w-full p-3 text-left rounded-xl border border-slate-100 hover:border-brand-purple/30 hover:bg-brand-purple/5 transition-all group touch-none",
        isDragging && "opacity-20"
      )}
    >
      {isPreset && !def?.isBase && (
        <div className="w-8 h-8 rounded-lg bg-brand-purple/5 border border-brand-purple/20 flex items-center justify-center shrink-0 group-hover:bg-brand-purple/10 transition-all">
          <Icon size={14} className="text-brand-purple/60 group-hover:text-brand-purple" />
        </div>
      )}
      {(!isPreset || def?.isBase) && (
        <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 group-hover:bg-brand-purple/10 group-hover:border-brand-purple/20 transition-all">
          <Icon size={14} className="text-slate-400 group-hover:text-brand-purple" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-slate-700 group-hover:text-slate-900 leading-tight">{name}</p>
        {desc && <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">{desc}</p>}
      </div>
      <GripVertical size={12} className="text-slate-200 group-hover:text-slate-300 shrink-0" />
    </button>
  );
};

// ─── Section outline item ────────────────────────────────────────────────────

const OutlineItem: React.FC<{
  section: ComponentInstance;
  isSelected: boolean;
  onClick: () => void;
  onRemove: () => void;
  index: number;
}> = ({ section, isSelected, onClick, onRemove, index }) => {
  const Icon = typeIcon(section.type);
  return (
    <div
      onClick={onClick}
      className={clsx(
        "flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer group transition-all",
        isSelected
          ? "bg-brand-purple/10 text-brand-purple"
          : "hover:bg-slate-50 text-slate-600"
      )}
    >
      <span className="text-[10px] font-black text-slate-300 w-4 shrink-0">{index + 1}</span>
      <Icon size={13} className={clsx("shrink-0", isSelected ? "text-brand-purple" : "text-slate-400")} />
      <span className="text-xs font-semibold flex-1 truncate">
        {section.title || section.type.replace(/-/g, ' ')}
      </span>
      <button
        onClick={e => { e.stopPropagation(); onRemove(); }}
        className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all"
      >
        <Trash2 size={12} />
      </button>
    </div>
  );
};

const isInteractiveElement = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, button, [contenteditable="true"], a, label'
    )
  );
};

// ─── Sortable canvas item ─────────────────────────────────────────────────────

const SortableItem: React.FC<SortableItemProps> = (props) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.id,
    data: { type: 'canvas-item', item: props.item }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
    position: 'relative' as const,
  };

  const renderComponent = () => {
    switch (props.item.type as string) {
      case 'rich-text':
        return <RichText instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'note':
        return <Note instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'in-bill-table':
        return (
          <InBillTable
            instanceId={props.id}
            rows={props.item.config.rows}
            title={props.item.config.title}
            categories={props.categories}
            allProducts={props.products}
            geographyData={props.geography}
            onUpdate={(rows) => props.onUpdate({ ...props.item.config, rows })}
          />
        );
      case 'value-slabs':
        return <ValueSlabs instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'early-bird':
        return <EarlyBird instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'bonanza':
        return <Bonanza instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'grid-table':
        return <GridTable instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'image':
        return <ImageComponent instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'footer':
        return <Footer instanceId={props.id} config={props.item.config} onUpdate={props.onUpdate} />;
      case 'multi-table-layout':
        return (
          <MultiColumnLayout
            instanceId={props.id}
            config={props.item.config}
            onUpdate={props.onUpdate}
            geographyData={props.geography}
            categories={props.categories}
            allProducts={props.products}
          />
        );
      case 'composite-preset':
      case 'header':
        return (
          <CompositePresetRenderer
            instanceId={props.id}
            blocks={props.item.config.blocks || []}
            categories={props.categories}
            products={props.products}
            geography={props.geography}
            onUpdate={(blocks) => props.onUpdate({ ...props.item.config, blocks })}
          />
        );
      case 'section-title':
      case 'table':
      case 'horizontal-row':
      case 'date-range':
        return (
          <CompositePresetRenderer
            instanceId={props.id}
            blocks={[{ id: props.id, type: props.item.type as any, config: props.item.config }]}
            categories={props.categories}
            products={props.products}
            geography={props.geography}
            onUpdate={(blocks) => props.onUpdate(blocks[0].config)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div ref={setNodeRef} style={style} className={clsx("group relative transition-all", isDragging && "opacity-50 grayscale")}>
      {/* Left gutter controls */}
      <div className={clsx(
        "absolute -left-10 top-0 bottom-0 flex flex-col items-center gap-1 pt-3 opacity-0 group-hover:opacity-100 transition-opacity",
        isDragging && "opacity-0"
      )}>
        <div
          {...attributes}
          {...listeners}
          className="p-1.5 cursor-grab active:cursor-grabbing text-slate-300 hover:text-brand-purple transition-colors rounded-lg hover:bg-brand-purple/5"
          title="Drag to reorder"
        >
          <GripVertical size={16} />
        </div>
        <button
          onClick={props.onRemove}
          className="p-1.5 text-slate-300 hover:text-red-400 transition-colors rounded-lg hover:bg-red-50"
          title="Remove section"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Card */}
      <div
        onClick={(e) => {
          if (isInteractiveElement(e.target)) return;
          props.onSelect();
        }}
        className={clsx(
          "bg-white rounded-2xl border transition-all cursor-pointer",
          props.isSelected
            ? "border-brand-purple/40 shadow-lg shadow-brand-purple/10 ring-1 ring-brand-purple/20"
            : "border-slate-100 shadow-sm hover:border-slate-200 hover:shadow-md"
        )}
      >
        {/* Section label chip */}
        {props.item.title && (
          <div className={clsx(
            "px-4 py-2 border-b flex items-center gap-2",
            props.isSelected ? "border-brand-purple/10 bg-brand-purple/5" : "border-slate-50 bg-slate-50/50"
          )}>
            {React.createElement(typeIcon(props.item.type), {
              size: 11,
              className: props.isSelected ? "text-brand-purple" : "text-slate-400"
            })}
            <span className={clsx(
              "text-[10px] font-black uppercase tracking-widest",
              props.isSelected ? "text-brand-purple" : "text-slate-400"
            )}>
              {props.item.title}
            </span>
          </div>
        )}
        <div className="text-fade">
          {renderComponent()}
        </div>
      </div>

      {/* Selected indicator */}
      {props.isSelected && (
        <div className="absolute -right-3 top-4 w-6 h-6 bg-brand-purple text-white rounded-full flex items-center justify-center shadow-lg ring-2 ring-white">
          <Settings2 size={11} />
        </div>
      )}
    </div>
  );
};

// ─── Properties panel helpers ─────────────────────────────────────────────────

const renderBlockFields = (type: string, config: any, onUpdate: (updates: any) => void) => {
  switch (type) {
    case 'section-title':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Title</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.title || ''} onChange={e => onUpdate({ ...config, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Alignment</label>
            <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700" value={config.alignment || 'left'} onChange={e => onUpdate({ ...config, alignment: e.target.value })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      );
    case 'note':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Prefix text</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.prefix || ''} onChange={e => onUpdate({ ...config, prefix: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'bulletMode', label: 'Bullets' },
              { key: 'isSmall',    label: 'Small text' },
              { key: 'isItalic',   label: 'Italic' },
            ].map(opt => (
              <label key={opt.key} className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-50 transition-colors">
                <input type="checkbox" className="rounded text-brand-purple border-slate-300 focus:ring-brand-purple" checked={config[opt.key] ?? false} onChange={e => onUpdate({ ...config, [opt.key]: e.target.checked })} />
                <span className="text-xs font-bold text-slate-700">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      );
    case 'date-range':
      return (
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Date Label</label>
          <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.label || ''} onChange={e => onUpdate({ ...config, label: e.target.value })} placeholder="e.g. Validity" />
        </div>
      );
    case 'rich-text':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Text Color</label>
            <input type="color" className="w-full h-10 rounded-lg cursor-pointer border border-slate-200 p-1 bg-white" value={config.color || '#1e293b'} onChange={e => onUpdate({ ...config, color: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Alignment</label>
            <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700" value={config.alignment || 'left'} onChange={e => onUpdate({ ...config, alignment: e.target.value })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-50 transition-colors">
              <input type="checkbox" className="rounded text-brand-purple border-slate-300" checked={config.isSmall || false} onChange={e => onUpdate({ ...config, isSmall: e.target.checked })} />
              <span className="text-xs font-bold text-slate-700">Small Text</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-slate-50 transition-colors">
              <input type="checkbox" className="rounded text-brand-purple border-slate-300" checked={config.isItalic || false} onChange={e => onUpdate({ ...config, isItalic: e.target.checked })} />
              <span className="text-xs font-bold text-slate-700">Italic</span>
            </label>
          </div>
        </div>
      );
    case 'footer':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Closing Text</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.closingText || ''} onChange={e => onUpdate({ ...config, closingText: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Sign-Off Name / Designation</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.signOff || ''} onChange={e => onUpdate({ ...config, signOff: e.target.value })} />
          </div>
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 p-3 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => onUpdate({ ...config, showDivider: !config.showDivider })}>
            <input type="checkbox" className="w-4 h-4 text-brand-purple rounded border-slate-300" checked={config.showDivider || false} readOnly />
            <label className="text-xs font-bold text-slate-700 cursor-pointer">Show line divider above footer</label>
          </div>
        </div>
      );
    case 'horizontal-row':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Columns</label>
            <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700" value={config.columns || 2} onChange={e => onUpdate({ ...config, columns: Number(e.target.value) })}>
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </div>
          <div className="pt-2">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Child Tables</label>
              <button
                onClick={() => {
                  const children = config.children || [];
                  onUpdate({ ...config, children: [...children, { id: `child-${Date.now()}`, type: 'table', config: { columns: [{ id: `col-${Date.now()}`, label: 'Column 1', dataType: 'text' }] } }] });
                }}
                className="text-[10px] font-black text-brand-purple uppercase tracking-widest flex items-center gap-1 hover:underline"
              >
                <Plus size={12} /> Add Table
              </button>
            </div>
            <div className="space-y-4">
              {(config.children || []).map((child: any, childIdx: number) => (
                <div key={child.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Table {childIdx + 1}</span>
                    <button onClick={() => {
                      const children = [...config.children];
                      children.splice(childIdx, 1);
                      onUpdate({ ...config, children });
                    }} className="text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                  </div>
                  {child.type === 'table' && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="text-[10px] font-bold text-slate-400">Columns</p>
                        <button onClick={() => {
                          const children = [...config.children];
                          children[childIdx].config.columns = [...(children[childIdx].config.columns || []), { id: `col-${Date.now()}`, label: 'New Col', dataType: 'text' }];
                          onUpdate({ ...config, children });
                        }} className="text-[9px] font-black text-brand-purple uppercase hover:underline">+ Add</button>
                      </div>
                      <div className="space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                        {(child.config.columns || []).map((col: any, colIdx: number) => (
                          <div key={col.id} className="flex gap-2 items-center bg-white p-2 rounded-lg border border-slate-100">
                            <input type="text" className="flex-1 text-[10px] font-bold bg-transparent outline-none" value={col.label}
                              onChange={e => {
                                const children = [...config.children];
                                children[childIdx].config.columns[colIdx].label = e.target.value;
                                onUpdate({ ...config, children });
                              }} />
                            <select className="text-[9px] font-bold text-slate-500 bg-slate-50 border-none outline-none rounded p-1" value={col.dataType}
                              onChange={e => {
                                const children = [...config.children];
                                children[childIdx].config.columns[colIdx].dataType = e.target.value;
                                onUpdate({ ...config, children });
                              }}>
                              <option value="text">Text</option>
                              <option value="number">Num</option>
                              <option value="product-multi-select">Products</option>
                              <option value="currency">₹</option>
                            </select>
                            <button onClick={() => {
                              const children = [...config.children];
                              children[childIdx].config.columns.splice(colIdx, 1);
                              onUpdate({ ...config, children });
                            }} className="text-slate-300 hover:text-red-400"><Trash2 size={10} /></button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    case 'value-slabs':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Section Title</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.title || ''} onChange={e => onUpdate({ ...config, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Description</label>
            <textarea className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 h-20 outline-none focus:border-brand-purple transition-all" value={config.description || ''} onChange={e => onUpdate({ ...config, description: e.target.value })} />
          </div>
        </div>
      );
    case 'early-bird':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Section Title</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.title || ''} onChange={e => onUpdate({ ...config, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Start Date</label>
              <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700" value={config.startDate || ''} onChange={e => onUpdate({ ...config, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">End Date</label>
              <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700" value={config.endDate || ''} onChange={e => onUpdate({ ...config, endDate: e.target.value })} />
            </div>
          </div>
        </div>
      );
    case 'bonanza':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Section Title</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.title || ''} onChange={e => onUpdate({ ...config, title: e.target.value })} />
          </div>
        </div>
      );
    case 'in-bill-table':
      return (
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Table Title</label>
          <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.title || ''} onChange={e => onUpdate({ ...config, title: e.target.value })} />
        </div>
      );
    case 'image':
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Image URL</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.url || ''} onChange={e => onUpdate({ ...config, url: e.target.value })} placeholder="https://…" />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Caption</label>
            <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.caption || ''} onChange={e => onUpdate({ ...config, caption: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Width</label>
              <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all" value={config.width || '100%'} onChange={e => onUpdate({ ...config, width: e.target.value })} placeholder="100% or 400px" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Alignment</label>
              <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700" value={config.align || 'center'} onChange={e => onUpdate({ ...config, align: e.target.value })}>
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>
        </div>
      );
    case 'table':
      return (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Table Columns</label>
            <button
              onClick={() => {
                const cols = config.columns || [];
                onUpdate({ ...config, columns: [...cols, { id: `col-${Date.now()}`, label: 'New Column', dataType: 'text' }] });
              }}
              className="text-[10px] font-black text-brand-purple uppercase tracking-widest flex items-center gap-1 hover:underline"
            >
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="space-y-2">
            {(config.columns || []).map((col: any, idx: number) => (
              <div key={col.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl relative group">
                <button
                  onClick={() => { const cols = [...config.columns]; cols.splice(idx, 1); onUpdate({ ...config, columns: cols }); }}
                  className="absolute top-2 right-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                ><Trash2 size={14} /></button>
                <div className="space-y-2 pr-6">
                  <input type="text" className="w-full text-xs font-bold bg-white border border-slate-200 rounded px-2 py-1 outline-none" value={col.label} onChange={e => {
                    const cols = [...config.columns]; cols[idx].label = e.target.value; onUpdate({ ...config, columns: cols });
                  }} placeholder="Column Label" />
                  <select className="w-full text-[10px] font-bold text-slate-600 bg-white border border-slate-200 rounded px-2 py-1 outline-none" value={col.dataType} onChange={e => {
                    const cols = [...config.columns]; cols[idx].dataType = e.target.value; onUpdate({ ...config, columns: cols });
                  }}>
                    <option value="text">Plain Text</option>
                    <option value="number">Number</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="currency">Currency (₹)</option>
                    <option value="range">Range (min-max)</option>
                    <option value="category-selector">Category Selector</option>
                    <option value="subtype-selector">Subtype Selector</option>
                    <option value="product-multi-select">Product Multi-Select</option>
                    <option value="applicability-selector">Applicability Zone</option>
                    <option value="gift-text">Gift/Reward Text</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    default:
      return null;
  }
};

// ─── Main Builder Component ───────────────────────────────────────────────────

export const Builder: React.FC<BuilderProps> = ({ initialData, onChange, onSave, type, hideSidebars }) => {
  const { geography, categories, products, componentDefinitions } = useApp();
  const [sections, setSections] = useState<ComponentInstance[]>(initialData?.sections || []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<'outline' | 'components'>('components');
  const [search, setSearch] = useState('');
  const [quickAddAt, setQuickAddAt] = useState<number | null>(null); // index to insert at
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    structure: true, content: true, scheme: true, layout: true, presets: true
  });

  const activeSection = sections.find(s => s.id === selectedId);

  const changeRef = useRef(onChange);
  useEffect(() => { changeRef.current = onChange; }, [onChange]);
  useEffect(() => { changeRef.current?.(sections); }, [sections]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const buildInstance = (def: any): ComponentInstance => {
    const id = `ci-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const config = JSON.parse(JSON.stringify(def.defaultConfig || {}));
    if (def.type === 'composite-preset' && def.blocks) {
      config.blocks = JSON.parse(JSON.stringify(def.blocks));
    }
    return { id, type: def.type, title: def.name, order: 0, config };
  };

  const addSection = (def: any, insertAt?: number) => {
    const instance = buildInstance(def);
    setSections(prev => {
      const next = [...prev];
      if (insertAt !== undefined && insertAt >= 0 && insertAt <= next.length) {
        next.splice(insertAt, 0, instance);
      } else {
        next.push(instance);
      }
      return next;
    });
    setSelectedId(instance.id);
  };

  const updateSection = (id: string, config: any) => {
    setSections(prev => prev.map(s => s.id === id ? { ...s, config } : s));
  };

  const removeSection = (id: string) => {
    setSections(prev => prev.filter(s => s.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setSelectedId(id);
  };

  // ── Drag handlers ────────────────────────────────────────────────────────────

  const handleDragStart = (event: DragStartEvent) => setActiveId(event.active.id as string);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    if (active.data.current?.type === 'canvas-item' && active.id !== over.id) {
      setSections(items => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
      return;
    }

    if (active.data.current?.type === 'sidebar-item') {
      const data = active.data.current;
      let def: any;
      if (data.isPreset) {
        def = data.def;
      } else {
        const cfg = JSON.parse(JSON.stringify(BLOCK_DEFAULTS[data.componentType] || {}));
        def = { type: data.componentType, name: data.name, defaultConfig: cfg };
      }
      const instance = buildInstance(def);
      setSections(items => {
        const overIndex = items.findIndex(i => i.id === over.id);
        const next = [...items];
        if (overIndex === -1) next.push(instance);
        else next.splice(overIndex, 0, instance);
        return next;
      });
      setSelectedId(instance.id);
    }
  };

  // ── Sidebar content ──────────────────────────────────────────────────────────

  const filteredBasic = BASIC_BLOCKS.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.desc.toLowerCase().includes(search.toLowerCase())
  );
  const filteredPresets = componentDefinitions.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    (d.description || '').toLowerCase().includes(search.toLowerCase())
  );

  const toggleGroup = (key: string) =>
    setExpandedGroups(prev => ({ ...prev, [key]: !prev[key] }));

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>

      {/* Quick-add popover */}
      {quickAddAt !== null && (
        <QuickAddPopover
          insertAt={quickAddAt}
          componentDefs={componentDefinitions}
          onAdd={(def, at) => addSection(def, at)}
          onClose={() => setQuickAddAt(null)}
        />
      )}

      <div className="flex h-full bg-[#f8fafc] overflow-hidden">

        {/* ── Left Sidebar ── */}
        {!hideSidebars && (
          <div className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0">

            {/* Tabs */}
            <div className="flex border-b border-slate-100 shrink-0">
              <button
                onClick={() => setSidebarTab('outline')}
                className={clsx(
                  "flex-1 flex items-center justify-center gap-1.5 py-3.5 text-[10px] font-black uppercase tracking-widest transition-all border-b-2",
                  sidebarTab === 'outline'
                    ? "border-brand-purple text-brand-purple"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                )}
              >
                <BookOpen size={12} /> Outline
              </button>
              <button
                onClick={() => setSidebarTab('components')}
                className={clsx(
                  "flex-1 flex items-center justify-center gap-1.5 py-3.5 text-[10px] font-black uppercase tracking-widest transition-all border-b-2",
                  sidebarTab === 'components'
                    ? "border-brand-purple text-brand-purple"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                )}
              >
                <Layers size={12} /> Blocks
              </button>
            </div>

            {/* Outline tab */}
            {sidebarTab === 'outline' && (
              <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                {sections.length === 0 ? (
                  <div className="py-16 text-center text-slate-300">
                    <BookOpen size={28} strokeWidth={1} className="mx-auto mb-3 opacity-40" />
                    <p className="text-xs font-bold">No sections yet</p>
                    <p className="text-[10px] mt-1 text-slate-300">Switch to Blocks to add your first section</p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {sections.map((s, i) => (
                      <OutlineItem
                        key={s.id}
                        section={s}
                        index={i}
                        isSelected={selectedId === s.id}
                        onClick={() => scrollToSection(s.id)}
                        onRemove={() => removeSection(s.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Components/Blocks tab */}
            {sidebarTab === 'components' && (
              <div className="flex flex-col flex-1 overflow-hidden">
                {/* Search */}
                <div className="p-3 border-b border-slate-100 shrink-0">
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:border-brand-purple/50 transition-all">
                    <Search size={13} className="text-slate-400 shrink-0" />
                    <input
                      type="text"
                      placeholder="Search blocks…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="flex-1 text-xs font-medium text-slate-700 bg-transparent outline-none placeholder:text-slate-300"
                    />
                    {search && (
                      <button onClick={() => setSearch('')} className="text-slate-300 hover:text-slate-500"><X size={12} /></button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-4">
                  {/* Basic blocks grouped */}
                  {BLOCK_GROUPS.map(group => {
                    const items = filteredBasic.filter(b => b.group === group.key);
                    if (items.length === 0) return null;
                    return (
                      <div key={group.key}>
                        <button
                          onClick={() => toggleGroup(group.key)}
                          className="flex items-center justify-between w-full mb-2 group"
                        >
                          <span className={clsx("text-[10px] font-black uppercase tracking-widest", group.color)}>{group.label}</span>
                          {expandedGroups[group.key]
                            ? <ChevronDown size={11} className="text-slate-300 group-hover:text-slate-500" />
                            : <ChevronRight size={11} className="text-slate-300 group-hover:text-slate-500" />
                          }
                        </button>
                        {expandedGroups[group.key] && (
                          <div className="space-y-1">
                            {items.map(block => (
                              <DraggableSidebarItem
                                key={block.type}
                                type={block.type}
                                name={block.name}
                                desc={block.desc}
                                icon={block.icon}
                                onClick={() => {
                                  const cfg = JSON.parse(JSON.stringify(BLOCK_DEFAULTS[block.type] || {}));
                                  addSection({ type: block.type, name: block.name, defaultConfig: cfg });
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Saved Presets */}
                  {filteredPresets.length > 0 && (
                    <div>
                      <button
                        onClick={() => toggleGroup('presets')}
                        className="flex items-center justify-between w-full mb-2 group"
                      >
                        <span className="text-[10px] font-black uppercase tracking-widest text-brand-purple flex items-center gap-1.5">
                          <Sparkles size={10} /> Saved Presets
                        </span>
                        {expandedGroups['presets']
                          ? <ChevronDown size={11} className="text-slate-300 group-hover:text-slate-500" />
                          : <ChevronRight size={11} className="text-slate-300 group-hover:text-slate-500" />
                        }
                      </button>
                      {expandedGroups['presets'] && (
                        <div className="space-y-1">
                          {filteredPresets.map((def: any) => {
                            const Icon = typeIcon(def.type);
                            return (
                              <DraggableSidebarItem
                                key={def.id}
                                type={def.type}
                                name={def.name}
                                desc={def.description || def.type.replace(/-/g, ' ')}
                                icon={Icon}
                                isPreset
                                def={def}
                                onClick={() => addSection(def)}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {filteredBasic.length === 0 && filteredPresets.length === 0 && (
                    <div className="py-12 text-center text-slate-300">
                      <Search size={24} strokeWidth={1} className="mx-auto mb-3 opacity-40" />
                      <p className="text-xs font-bold">No results for "{search}"</p>
                    </div>
                  )}

                  {/* Drag hint */}
                  {!search && (
                    <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                        <MousePointer size={10} className="inline mr-1" />
                        Click to append · Drag to position · Use <strong>+</strong> between sections to insert
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Canvas ── */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-10 bg-white">
          <div className="max-w-[750px] mx-auto min-h-full pl-12 pb-20">
            <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
              {sections.length === 0 ? (
                /* Empty state */
                <div className="h-[70vh] flex flex-col items-center justify-center">
                  <div className="w-20 h-20 rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center mb-6">
                    <FileText size={32} strokeWidth={1} className="text-slate-300" />
                  </div>
                  <h3 className="text-base font-black text-slate-700 mb-2">Start building your letter</h3>
                  <p className="text-sm text-slate-400 mb-8 text-center max-w-xs leading-relaxed">
                    Add blocks from the sidebar on the left, or click the <strong>+</strong> button below to insert your first section.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => { setSidebarTab('components'); }}
                      className="flex items-center gap-2 px-5 py-3 bg-brand-purple text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-purple/90 transition-all shadow-lg shadow-brand-purple/20"
                    >
                      <Layers size={14} /> Browse Blocks
                    </button>
                    <button
                      onClick={() => setQuickAddAt(0)}
                      className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all"
                    >
                      <Plus size={14} /> Quick Add
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Top insert button */}
                  <InlineAddButton onAdd={(at) => setQuickAddAt(at)} insertAt={0} />

                  {sections.map((section, idx) => (
                    <React.Fragment key={section.id}>
                      <div id={`section-${section.id}`}>
                        <SortableItem
                          id={section.id}
                          item={section}
                          isSelected={selectedId === section.id}
                          onSelect={() => setSelectedId(section.id)}
                          onRemove={() => removeSection(section.id)}
                          onUpdate={(cfg) => updateSection(section.id, cfg)}
                          geography={geography}
                          categories={categories}
                          products={products}
                        />
                      </div>
                      {/* Insert button after each section */}
                      <InlineAddButton onAdd={(at) => setQuickAddAt(at)} insertAt={idx + 1} />
                    </React.Fragment>
                  ))}
                </>
              )}
            </SortableContext>
          </div>

          <DragOverlay dropAnimation={activeId?.startsWith('sidebar-') ? null : {
            sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.5' } } })
          }}>
            {activeId ? (
              <div className="bg-white border-2 border-brand-purple shadow-2xl rounded-2xl p-4 w-[260px] opacity-90">
                <p className="text-[10px] font-black text-brand-purple uppercase tracking-widest mb-1">Inserting Block</p>
                <div className="flex items-center gap-2">
                  <Layers className="text-brand-purple" size={16} />
                  <span className="font-bold text-slate-700 text-sm capitalize">
                    {activeId.replace('sidebar-', '').replace('preset-', '').replace(/-/g, ' ')}
                  </span>
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </div>

        {/* ── Right Properties Panel ── */}
        {!hideSidebars && (
          <div className="w-80 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <Settings2 size={13} className="text-slate-400" />
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Properties</h2>
              </div>
              {selectedId && (
                <button
                  onClick={() => setSelectedId(null)}
                  className="text-slate-300 hover:text-slate-500 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {selectedId && activeSection ? (
                <div className="p-5 space-y-6 animate-in">
                  {/* Component badge */}
                  <div className="flex items-center gap-3 p-3 bg-brand-purple/8 rounded-xl border border-brand-purple/15">
                    {React.createElement(typeIcon(activeSection.type), { size: 16, className: "text-brand-purple shrink-0" })}
                    <div>
                      <p className="text-[10px] font-black text-brand-purple/60 uppercase tracking-widest">Editing</p>
                      <p className="text-sm font-black text-brand-purple leading-tight">
                        {activeSection.title || activeSection.type.replace(/-/g, ' ')}
                      </p>
                    </div>
                  </div>

                  {/* Section display title (for complex types) */}
                  {(['bonanza', 'value-slabs', 'early-bird', 'composite-preset', 'in-bill-table'].includes(activeSection.type)) && (
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Section Display Title</label>
                      <input
                        type="text"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-brand-purple transition-all"
                        value={activeSection.config.title || ''}
                        onChange={e => updateSection(activeSection.id, { ...activeSection.config, title: e.target.value })}
                        placeholder="Enter section title…"
                      />
                    </div>
                  )}

                  {/* Composite preset — show each sub-block */}
                  {activeSection.type === 'composite-preset' && activeSection.config.blocks?.length > 0 && (
                    <div className="space-y-4">
                      <div className="h-px bg-slate-100" />
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Block Settings</h3>
                      {activeSection.config.blocks.map((block: any, blockIdx: number) => (
                        <div key={block.id} className="p-4 border border-slate-100 rounded-2xl bg-slate-50/30 space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                              {React.createElement(typeIcon(block.type), { size: 11, className: "text-slate-400" })}
                            </div>
                            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{block.type.replace(/-/g, ' ')}</span>
                          </div>
                          {renderBlockFields(block.type, block.config, (newCfg) => {
                            const newBlocks = [...activeSection.config.blocks];
                            newBlocks[blockIdx] = { ...block, config: newCfg };
                            updateSection(activeSection.id, { ...activeSection.config, blocks: newBlocks });
                          })}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Direct block fields (non-composite) */}
                  {activeSection.type !== 'composite-preset' && renderBlockFields(
                    activeSection.type,
                    activeSection.config,
                    (newCfg) => updateSection(activeSection.id, newCfg)
                  )}

                  {/* Danger zone */}
                  <div className="pt-4 border-t border-slate-100">
                    <button
                      onClick={() => removeSection(activeSection.id)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-red-400 border border-red-100 rounded-xl hover:bg-red-50 hover:border-red-200 transition-all"
                    >
                      <Trash2 size={13} /> Remove Section
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-200 p-8">
                  <MousePointer size={40} strokeWidth={1} className="mb-4 opacity-30" />
                  <p className="text-[10px] text-center font-black uppercase tracking-widest leading-loose text-slate-300">
                    Click any section<br />to edit its properties
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DndContext>
  );
};
