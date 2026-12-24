import React from 'react';

interface Props {
  instanceId: string;
  config: {
    closingRemarks?: string;
    signatureName?: string;
    signatureDesignation?: string;
    showDivider?: boolean;
  };
  onUpdate: (config: any) => void;
  isEditing?: boolean;
}

export const Footer: React.FC<Props> = ({ config, onUpdate, isEditing = true }) => {
  return (
    <div className="pt-12 pb-16 animate-in">
      {config.showDivider && <div className="h-px bg-slate-100 w-full mb-12" />}
      
      <div className="space-y-8">
        <div>
           <textarea
            className="w-full bg-transparent outline-none resize-none overflow-hidden text-sm text-slate-600 leading-relaxed placeholder:text-slate-300"
            value={config.closingRemarks}
            onChange={(e) => onUpdate({ ...config, closingRemarks: e.target.value })}
            placeholder="Closing remarks..."
            disabled={!isEditing}
            rows={Math.max(2, (config.closingRemarks || '').split('\n').length)}
          />
        </div>

        <div className="w-[200px] border-t-2 border-slate-900 pt-3">
          <input 
            type="text" 
            className="w-full font-black text-slate-900 uppercase tracking-widest text-sm bg-transparent outline-none"
            value={config.signatureName}
            onChange={(e) => onUpdate({ ...config, signatureName: e.target.value })}
            placeholder="SIGNATURE NAME"
            disabled={!isEditing}
          />
          <input 
            type="text" 
            className="w-full font-bold text-slate-400 uppercase tracking-widest text-[10px] mt-1 bg-transparent outline-none"
            value={config.signatureDesignation}
            onChange={(e) => onUpdate({ ...config, signatureDesignation: e.target.value })}
            placeholder="DESIGNATION"
            disabled={!isEditing}
          />
        </div>
      </div>
    </div>
  );
};
