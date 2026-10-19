import React from 'react';
import { Plus, FileText, X } from 'lucide-react';

// רשימת הגליונות בצד
export default function VolumeSidebar({ volumes, activeIndex, canAdd, canRemove, onSelect, onAdd, onRemove }) {
  return (
    <aside className="w-36 bg-white border rounded-xl flex flex-col shrink-0 shadow-sm sticky top-16" style={{ height: 'calc(100vh - 80px)' }}>
      <div className="p-2 border-b bg-slate-50 shrink-0">
        {canAdd ? (
          <button type="button" onClick={onAdd} className="custom-btn-style w-full py-2 rounded text-[11px] font-bold flex items-center justify-center gap-1">
            <Plus size={14} className="text-white" /> הוסף גליון
          </button>
        ) : (
          <div className="text-center text-[11px] font-bold text-slate-400 py-1">רשימת גליונות</div>
        )}
      </div>
      <div className="overflow-y-auto flex-1 p-1.5 space-y-1 custom-scrollbar">
        {volumes.map((v, i) => (
          <div
            key={v.id}
            onClick={() => onSelect(i)}
            className={`group relative w-full text-right px-2 py-2.5 rounded text-[10px] font-bold cursor-pointer flex items-center justify-between transition-all ${activeIndex === i ? 'bg-indigo-50 text-indigo-700 border-r-4 border-indigo-600 shadow-sm' : 'hover:bg-slate-50 text-slate-600'}`}
          >
            <div className="flex items-center gap-2 truncate">
              <FileText size={12} /> {v.volumeTitle || `גליון ${i + 1}`}
            </div>
            {volumes.length > 1 && canRemove(v) && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onRemove(i); }}
                aria-label={`מחיקת גליון ${v.volumeTitle || i + 1}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-red-400 hover:text-red-600"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex' }}
              >
                <X size={12} />
              </button>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
