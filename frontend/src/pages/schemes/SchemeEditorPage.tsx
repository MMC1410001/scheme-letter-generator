import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Eye, Layout,
  Send, ChevronDown, Zap,
  ArrowLeft, Edit3, CheckCircle, Save, Printer
} from 'lucide-react';
import { clsx } from 'clsx';
import { Builder } from '../../components/builder/Builder';
import { SchemeLetter } from '../../components/preview/SchemeLetter';
import { useApp } from '../../context/AppContext';
import { Scheme, ComponentInstance } from '../../types';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export const SchemeEditorPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { schemes, saveScheme } = useApp();
    const [scheme, setScheme] = useState<Scheme | null>(null);
    const [draftSections, setDraftSections] = useState<ComponentInstance[]>([]);
    const [initialScheme, setInitialScheme] = useState<Scheme | null>(null);
    const [activeScope, setActiveScope] = useState('master');
    const [showRegions, setShowRegions] = useState(true);
    const [isPreview, setIsPreview] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

    const editableScheme = useMemo(() => {
        if (!scheme) return null;
        return {
            ...scheme,
            sections: draftSections,
        };
    }, [scheme, draftSections]);

    const isDirty = useMemo(() => {
        if (!scheme) return false;
        return JSON.stringify(draftSections) !== JSON.stringify(scheme.sections);
    }, [draftSections, scheme]);

    useEffect(() => {
        const sch = schemes.find(s => s.id === id);
        if (sch && !initialScheme) {
            const clonedSections = JSON.parse(JSON.stringify(sch.sections || []));
            setScheme({
                ...sch,
                sections: clonedSections,
            });
            setInitialScheme({
                ...sch,
                sections: clonedSections,
            });
            setDraftSections(JSON.parse(JSON.stringify(sch.sections || [])));
        }
    }, [id, schemes, initialScheme]);

    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty) e.preventDefault();
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    const handleManualSave = async () => {
        if (!scheme) return;
        const updated = { ...scheme, sections: draftSections, updatedAt: new Date().toISOString() };
        setScheme(updated);
        await saveScheme(updated);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 3000);
    };

    const handleBack = () => {
        if (isDirty) setShowLeaveConfirm(true);
        else navigate('/schemes');
    };

    // Open a fresh popup window containing just the letter HTML (all inline
    // styles, so no external CSS needed) and trigger the browser print dialog.
    const handlePrint = () => {
        const letterEl = document.getElementById('scheme-letter-content');
        if (!letterEl) return;

        const win = window.open('', '_blank', 'width=900,height=1100');
        if (!win) {
            alert('Pop-up blocked. Please allow pop-ups for this site and try again.');
            return;
        }

        // Resolve relative image paths so they load inside the popup.
        const origin = window.location.origin;
        const html = letterEl.outerHTML.replace(/src="\/([^"]+)"/g, `src="${origin}/$1"`);

        win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${scheme?.name ?? 'Scheme Letter'} — Acme Paints</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #fff; font-family: Arial, sans-serif; }
    img { max-width: 100%; }
    table { border-collapse: collapse; }
    @page { size: A4 portrait; margin: 0; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  ${html}
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.focus(); window.print(); }, 300);
    });
  </script>
</body>
</html>`);
        win.document.close();
    };

    if (!scheme) return (
        <div className="h-screen flex items-center justify-center bg-slate-50">
            <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 border-4 border-brand-purple border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Loading Builder...</p>
            </div>
        </div>
    );

    const regions = ['Kerala', 'Karnataka East', 'Tamil Nadu (N & S)'];
    const canSubmit = activeScope !== 'master';

    return (
        <div className="h-screen flex flex-col bg-white overflow-hidden font-sans">

            {/* ── Top breadcrumb bar ── */}
            <header className="h-12 bg-white border-b border-slate-100 flex items-center justify-between px-6 shrink-0 z-20">
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleBack}
                        className="p-1.5 text-slate-400 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-50"
                    >
                        <ArrowLeft size={17} />
                    </button>
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                        <span>Scheme Gen</span>
                        <span className="text-slate-200">/</span>
                        <span>Scheme Editor</span>
                        <span className="text-slate-200">/</span>
                        <span className="text-slate-900">{scheme.name}</span>
                    </div>
                </div>

                {isSaved && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-600 rounded-lg text-[10px] font-black uppercase tracking-widest animate-in fade-in slide-in-from-right-4">
                        <CheckCircle size={13} /> Changes Saved
                    </div>
                )}
            </header>

            {/* ── Action / sub-header bar ── */}
            <div className="h-14 bg-white border-b border-slate-100 flex items-center justify-between px-8 shrink-0 shadow-sm z-10">
                {/* Left: scope label + preview toggle */}
                <div className="flex items-center gap-5">
                    <div className="flex items-center gap-2">
                        <div className="w-5 h-5 bg-brand-yellow/10 text-brand-yellow rounded flex items-center justify-center">
                            <Zap size={12} fill="currentColor" />
                        </div>
                        <h2 className="text-[11px] font-black text-slate-900 uppercase tracking-widest leading-none">
                            {activeScope === 'master' ? 'Master Base Scheme' : `${activeScope} Overrides`}
                        </h2>
                        <span className="px-2.5 py-0.5 bg-brand-yellow/10 text-brand-yellow text-[9px] font-black rounded-full border border-brand-yellow/20 uppercase tracking-widest">
                            {activeScope === 'master' ? 'Master' : 'Override'}
                        </span>
                        <span className="px-2.5 py-0.5 bg-slate-50 text-slate-500 text-[9px] font-black rounded-full border border-slate-100 uppercase tracking-widest">
                            {scheme.name}
                        </span>
                    </div>

                    <div className="h-5 w-px bg-slate-100" />

                    {/* Preview / Editor toggle */}
                    <button
                        onClick={() => setIsPreview(!isPreview)}
                        className={clsx(
                            "flex items-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all rounded-xl border",
                            isPreview
                                ? "bg-brand-purple text-white border-transparent shadow-lg shadow-brand-purple/20"
                                : "text-slate-500 hover:text-slate-900 border-slate-200 hover:bg-slate-50"
                        )}
                    >
                        {isPreview ? <Edit3 size={13} /> : <Eye size={13} />}
                        {isPreview ? 'Back to Editor' : 'Preview Letter'}
                    </button>

                    {/* Print button — only visible in preview */}
                    {isPreview && (
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all rounded-xl border border-slate-900 bg-slate-900 text-white hover:bg-slate-700 shadow-sm"
                        >
                            <Printer size={13} /> Download PDF
                        </button>
                    )}
                </div>

                {/* Right: save / submit */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/schemes')}
                        className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-red-400 hover:bg-red-50 rounded-xl transition-all"
                    >
                        Scrap Changes
                    </button>
                    <button
                        onClick={handleManualSave}
                        className="flex items-center gap-2 px-5 py-2 bg-slate-100 text-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all disabled:opacity-40"
                        disabled={!isDirty || isSaved}
                    >
                        {isSaved ? <><CheckCircle size={13} /> Saved!</> : <><Save size={13} /> Save</>}
                    </button>
                    <button
                        className="flex items-center gap-2 px-5 py-2 bg-brand-green text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-brand-green/20 disabled:opacity-30 disabled:hover:scale-100 disabled:cursor-not-allowed"
                        disabled={!canSubmit}
                    >
                        <Send size={13} /> {activeScope === 'master' ? 'Finalize Master' : 'Submit Overrides'}
                    </button>
                </div>
            </div>

            {/* ── Main layout ── */}
            <div className="flex-1 flex overflow-hidden">

                {/* Left scope sidebar */}
                <div className="w-56 bg-slate-50 border-r border-slate-100 flex flex-col p-5 shrink-0 overflow-y-auto">
                    <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-5 px-1">Scheme Scope</h3>

                    {/* Master */}
                    <button
                        onClick={() => setActiveScope('master')}
                        disabled={isPreview}
                        className={clsx(
                            "w-full flex flex-col gap-1 p-3.5 rounded-2xl text-left border mb-5 transition-all",
                            activeScope === 'master'
                                ? "bg-brand-yellow text-white border-transparent shadow-lg shadow-brand-yellow/20"
                                : "bg-white text-slate-900 border-slate-100 hover:border-brand-yellow/30",
                            isPreview && "opacity-50 cursor-not-allowed"
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <Zap
                                size={13}
                                fill={activeScope === 'master' ? 'white' : 'currentColor'}
                                className={activeScope === 'master' ? '' : 'text-brand-yellow'}
                            />
                            <span className="text-[10px] font-black uppercase tracking-widest leading-none">
                                Master Base
                            </span>
                        </div>
                        <span className={clsx(
                            "text-[9px] font-bold opacity-60",
                            activeScope === 'master' ? 'text-white' : 'text-slate-400'
                        )}>
                            Pan-India
                        </span>
                    </button>

                    {/* Regions */}
                    <div className="space-y-1">
                        <button
                            onClick={() => setShowRegions(!showRegions)}
                            disabled={isPreview}
                            className="w-full flex items-center justify-between p-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-700 transition-colors disabled:opacity-50"
                        >
                            <span className="flex items-center gap-2">
                                <Layout size={12} className="opacity-50" /> Regions
                                <span className="opacity-50">{regions.length}</span>
                            </span>
                            <ChevronDown size={12} className={clsx("transition-transform", !showRegions && "-rotate-90")} />
                        </button>

                        {showRegions && (
                            <div className="space-y-1 ml-2 pl-3 border-l border-slate-200 animate-in">
                                {regions.map(region => (
                                    <button
                                        key={region}
                                        onClick={() => setActiveScope(region)}
                                        disabled={isPreview}
                                        className={clsx(
                                            "w-full text-left px-3 py-2.5 rounded-xl text-[11px] font-bold transition-all",
                                            activeScope === region
                                                ? "bg-brand-purple text-white shadow-lg shadow-brand-purple/20"
                                                : "text-slate-600 hover:bg-slate-200/60",
                                            isPreview && "opacity-50 cursor-not-allowed"
                                        )}
                                    >
                                        {region}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Canvas / Preview area */}
                <div className={clsx(
                    "flex-1 overflow-y-auto custom-scrollbar transition-all",
                    isPreview ? "bg-[#e8ecf0]" : "bg-slate-50/50"
                )}>
                    {isPreview ? (
                        /* ── Preview: A4 page floats on grey ── */
                        <div className="py-10 px-8 animate-in min-h-full">
                            <div className="shadow-2xl shadow-slate-400/30 mx-auto" style={{ width: '210mm' }}>
                                <SchemeLetter
                                    scheme={editableScheme || scheme}
                                    regions={activeScope === 'master' ? ['Pan India'] : [activeScope]}
                                />
                            </div>
                        </div>
                    ) : (
                        <Builder
                            key={activeScope}
                            initialData={editableScheme || scheme}
                            onChange={setDraftSections}
                            type="scheme"
                            hideSidebars={true}
                        />
                    )}
                </div>
            </div>

            <ConfirmDialog
                isOpen={showLeaveConfirm}
                title="Unsaved Changes"
                message="You have unsaved changes. Leave without saving?"
                confirmLabel="Leave Anyway"
                cancelLabel="Stay & Save"
                variant="danger"
                onConfirm={() => navigate('/schemes')}
                onCancel={() => setShowLeaveConfirm(false)}
            />
        </div>
    );
};
