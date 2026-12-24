import React from 'react';
import { 
  Plus, Layout, 
  Clock, CheckCircle2, FileDown, History, ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { clsx } from 'clsx';
import { useApp } from '../../context/AppContext';

export const CreatorDashboard: React.FC = () => {
    const { schemes } = useApp();
    
    // Mock current scheme for UI purposes as per image
    const currentScheme = {
        name: 'March 2026',
        step: 1,
        totalSteps: 3,
        status: 'IN PROGRESS',
        fiscalYear: 'FY 2025-26',
        regions: 3,
        depots: 0
    };

    const steps = [
        { id: 1, label: 'Drafting', sub: 'Build master scheme blocks' },
        { id: 2, label: 'Finalization', sub: 'Ready to generate PDFs' },
        { id: 3, label: 'PDFs Generated', sub: 'Scheme cycle complete' }
    ];

    return (
        <div className="animate-in space-y-10 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-end justify-between">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Scheme Dashboard</h2>
                    <p className="text-slate-500 font-medium opacity-70">Manage monthly scheme generation across all regions.</p>
                </div>
                <div className="flex gap-4">
                    <Link to="/templates" className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2">
                        <Layout size={18} /> Manage PDF Templates
                    </Link>
                    <button className="px-6 py-3 bg-slate-100 text-slate-400 rounded-xl text-sm font-bold cursor-not-allowed flex items-center gap-2">
                        <Plus size={18} /> Start Next Month
                    </button>
                </div>
            </div>

            {/* Current Working Scheme */}
            <section>
                <div className="flex items-center gap-2 mb-6">
                    <Clock size={16} className="text-brand-orange" />
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Current Working Scheme</h3>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden group">
                    <div className="h-1.5 w-full bg-gradient-to-r from-brand-green via-brand-yellow to-brand-orange" />
                    
                    <div className="p-10">
                        <div className="flex justify-between items-start mb-12">
                            <div>
                                <div className="flex items-center gap-4 mb-2">
                                    <h4 className="text-3xl font-black text-slate-900">{currentScheme.name}</h4>
                                    <span className="px-3 py-1 bg-slate-100 text-slate-500 text-[10px] font-black rounded-full uppercase tracking-widest">{currentScheme.status}</span>
                                </div>
                                <p className="text-sm font-bold text-slate-400">Step {currentScheme.step} of {currentScheme.totalSteps} · Drafting</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Fiscal Year</p>
                                <p className="text-lg font-black text-slate-700 bg-slate-50 px-4 py-2 rounded-xl inline-block">{currentScheme.fiscalYear}</p>
                            </div>
                        </div>

                        {/* Progress Steps */}
                        <div className="relative flex justify-between items-start mb-12 px-4">
                            <div className="absolute top-5 left-10 right-10 h-px bg-slate-100 -z-0" />
                            {steps.map((step, idx) => (
                                <div key={step.id} className="relative z-10 flex flex-col items-center text-center max-w-[150px]">
                                    <div className={clsx(
                                        "w-10 h-10 rounded-full flex items-center justify-center font-black text-sm mb-4 transition-all border-4",
                                        step.id === currentScheme.step 
                                            ? "bg-brand-black text-white border-white ring-4 ring-slate-100 shadow-xl" 
                                            : step.id < currentScheme.step 
                                                ? "bg-brand-green text-white border-white" 
                                                : "bg-white text-slate-300 border-slate-50"
                                    )}>
                                        {step.id < currentScheme.step ? <CheckCircle2 size={18} /> : step.id}
                                    </div>
                                    <h5 className={clsx("text-xs font-black uppercase tracking-widest mb-1", step.id === currentScheme.step ? "text-slate-900" : "text-slate-400")}>{step.label}</h5>
                                    <p className="text-[10px] font-medium text-slate-400 leading-tight">{step.sub}</p>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-between pt-10 border-t border-slate-50">
                            <Link to="/schemes" className="flex items-center gap-3 px-8 py-4 bg-brand-black text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-slate-200">
                                <ArrowRight size={18} /> Continue Drafting
                            </Link>
                            <div className="flex items-center gap-6">
                                <div className="flex items-center gap-2">
                                     <div className="w-2 h-2 bg-brand-green rounded-full" />
                                     <span className="text-xs font-bold text-slate-500">{currentScheme.regions} Regions</span>
                                </div>
                                <div className="flex items-center gap-2">
                                     <div className="w-2 h-2 bg-brand-orange rounded-full" />
                                     <span className="text-xs font-bold text-slate-500">{currentScheme.depots} Depots</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Historical Archives */}
            <section>
                <div className="flex items-center gap-2 mb-6">
                    <History size={16} className="text-brand-purple" />
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Historical Archives <span className="ml-2 px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full lowercase">2 finalized</span></h3>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 border-b border-slate-100">
                            <tr>
                                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Month & Year</th>
                                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Finalized</th>
                                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Regions</th>
                                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Depots</th>
                                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {[
                                { name: 'February 2026', date: '12 Feb 2026', regions: 3, depots: 0, status: 'Archived' },
                                { name: 'January 2026', date: '15 Jan 2026', regions: 3, depots: 0, status: 'Archived' }
                            ].map((row, i) => (
                                <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                                    <td className="px-10 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-brand-black text-white rounded-xl flex flex-col items-center justify-center text-[8px] font-black uppercase">
                                                <span className="opacity-50">{row.name.split(' ')[0].substring(0, 3)}</span>
                                                <span className="leading-none mt-0.5">{row.name.split(' ')[1].substring(2)}</span>
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-900">{row.name}</p>
                                                <p className="text-[10px] font-bold text-brand-green uppercase flex items-center gap-1"><CheckCircle2 size={10} /> {row.status}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-10 py-6 text-sm font-bold text-slate-500">{row.date}</td>
                                    <td className="px-10 py-6 text-sm font-bold text-slate-900 text-center">{row.regions}</td>
                                    <td className="px-10 py-6 text-sm font-bold text-slate-900 text-center">{row.depots}</td>
                                    <td className="px-10 py-6 text-right">
                                        <div className="flex items-center justify-end gap-3 text-[10px] font-black uppercase tracking-widest">
                                            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-all">
                                                <FileDown size={14} /> PDFs (.zip)
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};
