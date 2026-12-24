import React, { useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { InBillRow, Category, Product, GeographyNode } from '../../types';
import { InBillService } from '../../services/InBillService';
import { SearchableSelect, SelectOption } from '../common/SearchableSelect';
import { MultiSelect } from '../common/MultiSelect';

interface Props {
  instanceId: string;
  rows: InBillRow[];
  title?: string;
  categories: Category[];
  allProducts: Product[];
  geographyData: GeographyNode[];
  onUpdate: (rows: InBillRow[]) => void;
  isEditing?: boolean;
}

const EMPTY_ROW: Partial<InBillRow> = {
  categoryId: '',
  subtype: '',
  productIds: [],
  benefits: { percentage: '' },
  applicability: ['all-zone'],
};

const getZoneOptions = (geographyData: GeographyNode[]): SelectOption[] => {
  const root = geographyData.find(g => g.id === 'all-zone');
  const zones = root?.children || geographyData.filter(g => g.type === 'zone' && g.id !== 'all-zone');
  return [
    { value: 'all-zone', label: 'All' },
    ...zones.map(zone => ({ value: zone.id, label: zone.name })),
  ];
};

export const InBillTable: React.FC<Props> = ({
  instanceId, rows, title, categories, allProducts, geographyData, onUpdate, isEditing = true
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [newRow, setNewRow] = useState<Partial<InBillRow>>(EMPTY_ROW);
  const stopBubble = (e: React.SyntheticEvent) => e.stopPropagation();

  const groupedRows = categories.map(cat => ({
    category: cat,
    rows: rows.filter(r => r.categoryId === cat.id)
  })).filter(g => g.rows.length > 0);

  const categoryOptions: SelectOption[] = categories.map(c => ({ value: c.id, label: c.name }));
  const productOptions: SelectOption[] = allProducts
    .filter(p => p.categoryId === newRow.categoryId)
    .map(p => ({ value: p.id, label: `${p.description} (${p.productCode})` }));

  const geoOptions: SelectOption[] = getZoneOptions(geographyData);

  const subtypeOptions: SelectOption[] = [
    { value: 'Interior',      label: 'Interior' },
    { value: 'Exterior',      label: 'Exterior' },
    { value: 'Stainers',      label: 'Stainers' },
    { value: 'Enamels',       label: 'Enamels' },
    { value: 'Wood Finish',   label: 'Wood Finish' },
    { value: 'Waterproofing', label: 'Waterproofing' },
  ];

  const resetForm = () => {
    setShowAddForm(false);
    setEditingRowId(null);
    setNewRow(EMPTY_ROW);
  };

  const openAddForm = () => {
    setEditingRowId(null);
    setNewRow(EMPTY_ROW);
    setShowAddForm(true);
  };

  const openEditForm = (row: InBillRow) => {
    setEditingRowId(row.id);
    setNewRow({
      categoryId:   row.categoryId,
      subtype:      row.subtype || '',
      productIds:   [...row.productIds],
      benefits:     { ...row.benefits },
      applicability: [...(row.applicability || ['all-zone'])],
    });
    setShowAddForm(true);
  };

  const handleSubmit = () => {
    if (!newRow.categoryId || (newRow.productIds?.length ?? 0) === 0) return;

    if (editingRowId) {
      // Replace the edited row in place (preserve id and position)
      const updated = rows.map(r =>
        r.id === editingRowId
          ? {
              ...r,
              categoryId:    newRow.categoryId!,
              subtype:       newRow.subtype || '',
              productIds:    newRow.productIds!,
              benefits:      newRow.benefits ?? {},
              applicability: newRow.applicability || ['all-zone'],
            }
          : r
      );
      onUpdate(updated);
    } else {
      const updated = InBillService.addProductToRow(
        rows,
        newRow.categoryId!,
        newRow.productIds!,
        newRow.subtype || '',
        newRow.benefits,
        newRow.applicability || ['all-zone']
      );
      onUpdate(updated);
    }

    resetForm();
  };

  const removeRow = (rowId: string) => {
    onUpdate(rows.filter(r => r.id !== rowId));
  };

  const getProductName = (id: string) => allProducts.find(p => p.id === id)?.description || id;

  const isFormValid = !!newRow.categoryId && (newRow.productIds?.length ?? 0) > 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in" onPointerDown={stopBubble} onMouseDown={stopBubble} onClick={stopBubble}>
      <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-200 flex justify-between items-center text-fade">
        <div>
          <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest text-[14px]">{title || 'In-Bill Offers'}</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 italic">Applicable on select products</p>
        </div>
        {isEditing && (
          <button
            type="button"
            onClick={openAddForm}
            className="btn-primary flex items-center gap-2 py-2"
          >
            <Plus size={16} /> Add Product
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
              <th className="px-6 py-4 border-b border-slate-200 w-[15%]">Subtype</th>
              <th className="px-6 py-4 border-b border-slate-200 w-[43%]">Products / Brands</th>
              <th className="px-6 py-4 border-b border-slate-200 w-[15%] text-center">In-Bill %</th>
              <th className="px-6 py-4 border-b border-slate-200 w-[17%]">Scope</th>
              {isEditing && <th className="px-6 py-4 border-b border-slate-200 w-[10%]"></th>}
            </tr>
          </thead>
          <tbody>
            {groupedRows.map(({ category, rows: catRows }) => (
              <React.Fragment key={category.id}>
                <tr className="bg-brand-purple/5">
                  <td
                    colSpan={isEditing ? 5 : 4}
                    className="px-6 py-3 text-[10px] font-black text-brand-purple uppercase tracking-widest border-b border-brand-purple/10"
                  >
                    {category.name}
                  </td>
                </tr>
                {catRows.map(row => (
                  <tr key={row.id} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-100 last:border-0">
                    <td className="px-6 py-5 text-sm font-bold text-slate-400 italic">
                      {row.subtype || '—'}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {row.productIds.map((pid, i) => (
                          <span key={pid} className="text-sm font-bold text-slate-600">
                            {getProductName(pid)}{i < row.productIds.length - 1 && <span className="text-slate-300">,</span>}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className="text-sm font-black text-slate-900">
                        {row.benefits.percentage}%
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1 bg-brand-purple/10 text-brand-purple text-[10px] font-black rounded-full uppercase tracking-widest">
                        {row.applicability?.[0] === 'all-zone' ? 'All' : `${row.applicability?.length ?? 0} zone(s)`}
                      </span>
                    </td>
                    {isEditing && (
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => openEditForm(row)}
                            className="p-1.5 text-slate-300 hover:text-brand-purple transition-colors rounded-lg hover:bg-brand-purple/5"
                            title="Edit row"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            className="p-1.5 text-slate-300 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50"
                            title="Delete row"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </React.Fragment>
            ))}

            {groupedRows.length === 0 && (
              <tr>
                <td colSpan={isEditing ? 5 : 4} className="px-6 py-10 text-center text-sm text-slate-300 font-bold">
                  No products added yet. Click "Add Product" to begin.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showAddForm && (
        <div className="p-8 bg-slate-50 border-t border-slate-200 space-y-6 animate-in">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-widest">
              {editingRowId ? 'Edit Row' : 'Add New Row'}
            </h4>
            {editingRowId && (
              <span className="text-[10px] px-2 py-0.5 bg-brand-purple/10 text-brand-purple font-black rounded-full uppercase tracking-widest">
                Editing
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Category</label>
              <SearchableSelect
                options={categoryOptions}
                value={newRow.categoryId || ''}
                onChange={(val) => setNewRow({ ...newRow, categoryId: val, productIds: [] })}
                placeholder="Search category..."
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Subtype / Prefix</label>
              <SearchableSelect
                options={subtypeOptions}
                value={newRow.subtype || ''}
                onChange={(val) => setNewRow({ ...newRow, subtype: val })}
                placeholder="Select Subtype..."
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">
              Products (merged into 1 row)
            </label>
            <MultiSelect
              options={productOptions}
              values={newRow.productIds || []}
              onChange={(vals) => setNewRow({ ...newRow, productIds: vals })}
              placeholder={newRow.categoryId ? 'Search and add products...' : 'Select a category first'}
              disabled={!newRow.categoryId}
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Applicability</label>
              <MultiSelect
                options={geoOptions}
                values={newRow.applicability || []}
                onChange={(vals) => setNewRow({ ...newRow, applicability: vals })}
                placeholder="Select geography..."
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Benefit (In-Bill %)</label>
              <div className="relative">
                <input
                  type="number"
                  className="input-field pr-8"
                  placeholder="e.g. 15"
                  value={newRow.benefits?.percentage || ''}
                  onChange={(e) => setNewRow({ ...newRow, benefits: { percentage: Number(e.target.value) } })}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">%</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSubmit}
              disabled={!isFormValid}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {editingRowId ? 'Update Row' : 'Add Merged Row'}
            </button>
            <button onClick={resetForm} className="btn-secondary bg-white border border-slate-200">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
