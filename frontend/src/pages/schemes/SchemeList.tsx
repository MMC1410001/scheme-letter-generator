import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FileText, Plus, Trash2, Edit3, ChevronRight, FilePlus, Layout, Calendar } from 'lucide-react';
import { clsx } from 'clsx';
import { useApp } from '../../context/AppContext';
import { Scheme } from '../../types';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export const SchemeList: React.FC = () => {
    const { schemes, templates, saveScheme, deleteScheme } = useApp();
    const navigate = useNavigate();
    const [showNewModal, setShowNewModal] = useState(false);
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; schemeId: string; schemeName: string }>({
        isOpen: false,
        schemeId: '',
        schemeName: ''
    });

    const handleCreateScheme = async (templateId: string) => {
        const template = templates.find(t => t.id === templateId);
        if (!template) return;

        const newScheme: Scheme = {
            id: `sch-${Date.now()}`,
            templateId,
            name: `${template.name} - ${new Date().toLocaleString('default', { month: 'long' })} 2026`,
            month: new Date().getMonth() + 1,
            year: 2026,
            sections: template.sections.map(s => JSON.parse(JSON.stringify(s))),
            status: 'draft',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        await saveScheme(newScheme);
        navigate(`/schemes/${newScheme.id}/edit`);
    };

    return (
        <div className="animate-in space-y-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-3">Monthly Schemes</h2>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">Build monthly incentive letters <FilePlus size={14} /></p>
                </div>
                <button 
                    onClick={() => setShowNewModal(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus size={18} /> New Monthly Scheme
                </button>
            </div>

            <div className="grid grid-cols-2 gap-8">
                {schemes.map(sch => (
                    <div key={sch.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-brand-purple/5 transition-all group">
                        <div className="flex justify-between items-start mb-6">
                            <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shadow-sm border border-green-100 group-hover:bg-green-600 group-hover:text-white transition-all transform group-hover:rotate-6">
                                <FileText size={28} />
                            </div>
                            <div className="flex gap-2">
                                <span className={clsx(
                                    "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest h-6 flex items-center shadow-sm",
                                    sch.status === 'draft' ? "bg-amber-50 text-amber-600 border border-amber-100" : "bg-green-50 text-green-600 border border-green-100"
                                )}>
                                    {sch.status}
                                </span>
                            </div>
                        </div>
                        <h3 className="text-xl font-black text-slate-900 mb-2">{sch.name}</h3>
                        <div className="flex items-center gap-3 mb-8">
                            <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 text-slate-400 font-bold text-[10px] uppercase tracking-widest rounded-lg border border-slate-100 italic">
                                <Calendar size={12} /> {new Date(sch.year ?? 2026, (sch.month ?? 1) - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
                            </div>
                        </div>
                        
                        <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                            <button 
                                onClick={() => setDeleteModal({ isOpen: true, schemeId: sch.id, schemeName: sch.name })}
                                className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                            >
                                <Trash2 size={18} />
                            </button>
                            <Link to={`/schemes/${sch.id}/edit`} className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-100">
                                Open Builder <Edit3 size={14} className="ml-1" />
                            </Link>
                        </div>
                    </div>
                ))}

                {schemes.length === 0 && (
                     <div className="col-span-2 h-64 flex flex-col items-center justify-center text-slate-300 border-4 border-dashed border-slate-100 rounded-[2.5rem]">
                        <FileText size={48} strokeWidth={1} className="mb-4" />
                        <p className="font-bold text-lg uppercase tracking-wider">No schemes created yet</p>
                    </div>
                )}
            </div>

            {/* New Scheme Modal */}
            {showNewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-6 animate-in">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-xl shadow-2xl overflow-hidden border border-slate-200">
                        <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 leading-none mb-2">Select Template</h3>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Base layout for your monthly scheme</p>
                            </div>
                            <button onClick={() => setShowNewModal(false)} className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-50">✕</button>
                        </div>
                        <div className="p-8 max-h-[500px] overflow-y-auto custom-scrollbar space-y-4">
                            {templates.map(tpl => (
                                <button 
                                    key={tpl.id}
                                    onClick={() => handleCreateScheme(tpl.id)}
                                    className="w-full text-left p-6 bg-slate-50 hover:bg-white border border-slate-100 hover:border-indigo-200 rounded-2xl transition-all group hover:shadow-xl hover:shadow-brand-purple/5"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white text-indigo-500 rounded-xl flex items-center justify-center shadow-sm border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                            <Layout size={24} />
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="font-black text-slate-900 uppercase tracking-widest text-xs mb-1">{tpl.name}</h4>
                                            <p className="text-xs text-slate-400 italic font-medium">{tpl.description}</p>
                                        </div>
                                        <ChevronRight size={18} className="text-slate-300 group-hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100" />
                                    </div>
                                </button>
                            ))}

                            {templates.length === 0 && (
                                <div className="text-center py-10">
                                    <p className="text-sm font-bold text-slate-400 italic mb-4">You need to create a template first.</p>
                                    <Link to="/templates/new/edit" className="text-indigo-600 font-black text-xs uppercase tracking-widest">Create Template <Plus size={14} className="inline ml-1" /></Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <ConfirmDialog 
                isOpen={deleteModal.isOpen}
                title="Delete Scheme?"
                message={`Are you sure you want to delete "${deleteModal.schemeName}"? This record and all its letter data will be permanently removed.`}
                confirmLabel="Yes, Delete"
                onConfirm={async () => {
                    await deleteScheme(deleteModal.schemeId);
                    setDeleteModal(prev => ({ ...prev, isOpen: false }));
                }}
                onCancel={() => setDeleteModal(prev => ({ ...prev, isOpen: false }))}
                variant="danger"
            />
        </div>
    );
};

