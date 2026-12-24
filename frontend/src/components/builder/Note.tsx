import React from 'react';
import { Info } from 'lucide-react';

interface Props {
  instanceId: string;
  config: {
    prefix?: string;
    content: string;
    isItalic?: boolean;
    color?: string;
  };
  onUpdate: (config: any) => void;
  isEditing?: boolean;
}

export const Note: React.FC<Props> = ({ config, onUpdate, isEditing = true }) => {
  return (
    <div className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-100 rounded-xl group hover:border-slate-200 transition-all animate-in" onPointerDown={e => e.stopPropagation()} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      <div className="mt-1 text-slate-400">
        <Info size={16} />
      </div>
      <div className="flex-1 flex gap-2">
        <input 
          type="text" 
          className="font-bold text-slate-500 uppercase tracking-wider text-[11px] bg-transparent outline-none w-[50px]"
          value={config.prefix || 'Note:'}
          onChange={(e) => onUpdate({ ...config, prefix: e.target.value })}
          disabled={!isEditing}
        />
        <textarea
          className="w-full bg-transparent outline-none resize-none overflow-hidden text-sm text-slate-600 leading-relaxed italic placeholder:text-slate-300"
          value={config.content || ''}
          onChange={(e) => onUpdate({ ...config, content: e.target.value })}
          placeholder="Note details..."
          disabled={!isEditing}
          rows={Math.max(1, (config.content || '').split('\n').length)}
        />
      </div>
    </div>
  );
};
