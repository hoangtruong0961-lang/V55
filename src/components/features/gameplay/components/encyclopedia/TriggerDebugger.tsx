import React, { useState, useMemo } from 'react';
import { VectorData } from '../../../../../../services/db/indexedDB';
import { ShieldAlert, Search } from 'lucide-react';

interface TriggerDebuggerProps {
  entries: VectorData[];
}

const matchKeyword = (text: string, keywords: string[] | undefined, mainKeyword: string | undefined): boolean => {
    if (!text) return false;
    const lowerText = text.toLowerCase();
    
    if (keywords && keywords.length > 0) {
        return keywords.some(k => lowerText.includes(k.toLowerCase()));
    }
    if (mainKeyword) {
        return lowerText.includes(mainKeyword.toLowerCase());
    }
    return false;
};

export const TriggerDebugger: React.FC<TriggerDebuggerProps> = ({ entries }) => {
  const [testText, setTestText] = useState('');

  const triggeredEntries = useMemo(() => {
      if (!testText.trim()) return [];
      return entries.filter(e => {
          if (e.isEnabled === false) return false;
          if (e.triggerMode === 'always' || e.isSticky) return true;
          if (e.triggerMode === 'keyword' || e.triggerMode === 'hybrid' || !e.triggerMode) {
              return matchKeyword(testText, e.keywords, e.keyword);
          }
          return false;
      });
  }, [testText, entries]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700/60 rounded-xl overflow-hidden shadow-sm">
      <div className="px-3 py-2 border-b border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-900/50 flex items-center justify-between">
        <h3 className="text-[11px] font-black uppercase text-stone-600 dark:text-slate-400 flex items-center gap-1.5 tracking-widest">
          <ShieldAlert size={14} className="text-red-500" />
          Trigger Debugger
        </h3>
      </div>
      <div className="p-3 flex flex-col h-full gap-2 text-xs">
         <div className="relative">
             <input 
                 value={testText}
                 onChange={e => setTestText(e.target.value)}
                 placeholder='Test: "Tôi đến Eldoria gặp Aria"'
                 className="w-full pl-8 pr-3 py-1.5 bg-stone-50 dark:bg-slate-950 border border-stone-300 dark:border-slate-700 rounded-lg text-stone-800 dark:text-slate-200 text-xs outline-none focus:border-amber-500 font-medium"
             />
             <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
         </div>
         <div className="flex-1 rounded-lg p-3 overflow-y-auto custom-scrollbar text-stone-600 dark:text-slate-400 font-mono bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-800">
            {testText.length > 0 ? (
                <div className="space-y-2">
                    <div className="text-emerald-500 font-bold flex items-center gap-1 text-[10px] uppercase"><ShieldAlert size={12}/> Đã kết nối ({triggeredEntries.length}):</div>
                    <div className="flex gap-2 flex-wrap">
                        {triggeredEntries.length > 0 ? triggeredEntries.map(e => (
                             <span key={e.id} className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded-md border border-emerald-200 dark:border-emerald-800 font-bold text-[10px]" title={e.triggerMode || 'keyword'}>
                                 {e.keyword} ✓
                             </span>
                        )) : (
                            <span className="text-stone-500 text-[10px]">Không phân giải được module nào.</span>
                        )}
                    </div>
                </div>
            ) : (
                <div className="text-stone-400 dark:text-slate-600 opacity-60 text-center mt-4 text-[11px]">
                    Nhập văn bản test để xem kết quả trigger.
                </div>
            )}
         </div>
      </div>
    </div>
  );
};
