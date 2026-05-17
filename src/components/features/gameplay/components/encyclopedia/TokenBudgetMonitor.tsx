import React from 'react';
import { VectorData } from '../../../../../../services/db/indexedDB';
import { BarChart3 } from 'lucide-react';

interface TokenBudgetMonitorProps {
  entries: VectorData[];
}

export const TokenBudgetMonitor: React.FC<TokenBudgetMonitorProps> = ({ entries }) => {
  const totalBudget = 8000;
  const characterCard = 1500;
  const conversation = 4000;

  const alwaysEntries = entries
    .filter(e => e.isEnabled !== false && (e.triggerMode === 'always' || e.isSticky))
    .reduce((acc, e) => acc + Math.round((e.text?.length || 0) / 4), 0);

  const triggeredEntries = entries
    .filter(e => e.isEnabled !== false && e.triggerMode !== 'always' && !e.isSticky)
    .reduce((acc, e) => acc + Math.round((e.text?.length || 0) / 4), 0);

  // We assume max 1500 for triggered, but show what's available
  const activeTriggerBudget = Math.min(triggeredEntries, 1500);

  const totalUsed = characterCard + alwaysEntries + activeTriggerBudget + conversation;
  
  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700/60 rounded-xl overflow-hidden shadow-sm">
      <div className="px-3 py-2 border-b border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-900/50 flex items-center justify-between">
        <h3 className="text-[11px] font-black uppercase text-stone-600 dark:text-slate-400 flex items-center gap-1.5 tracking-widest">
          <BarChart3 size={14} className="text-emerald-500" />
          Token Budget (Est)
        </h3>
        <span className="text-[10px] font-mono text-stone-500 dark:text-slate-500 font-bold bg-stone-200 dark:bg-slate-800 px-1.5 py-0.5 rounded">{totalUsed.toLocaleString()} / {totalBudget.toLocaleString()}</span>
      </div>
      <div className="p-4 text-xs flex flex-col justify-center flex-1 gap-4">
        <div className="w-full h-3 bg-stone-100 dark:bg-slate-800 rounded-full overflow-hidden flex shadow-inner border border-stone-200 dark:border-slate-700">
            <div style={{ width: `${(characterCard / totalBudget) * 100}%` }} className="bg-pink-500 h-full border-r border-pink-600/30" title="Character Card" />
            <div style={{ width: `${(alwaysEntries / totalBudget) * 100}%` }} className="bg-amber-500 h-full border-r border-amber-600/30" title="Always Entries" />
            <div style={{ width: `${(activeTriggerBudget / totalBudget) * 100}%` }} className="bg-emerald-500 h-full border-r border-emerald-600/30" title="Triggered Max" />
            <div style={{ width: `${(conversation / totalBudget) * 100}%` }} className="bg-blue-500 h-full" title="Conversation" />
        </div>
        <div className="flex flex-col gap-2 text-[10px] font-mono text-stone-600 dark:text-slate-400 font-medium">
            <div className="flex justify-between items-center bg-stone-50 dark:bg-slate-800/50 px-2 py-1.5 rounded"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-pink-500"></span> Character Card (Est)</span> <span className="font-bold">{characterCard}</span></div>
            <div className="flex justify-between items-center bg-stone-50 dark:bg-slate-800/50 px-2 py-1.5 rounded"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-500"></span> Always Active/Sticky</span> <span className="font-bold">{alwaysEntries}</span></div>
            <div className="flex justify-between items-center bg-stone-50 dark:bg-slate-800/50 px-2 py-1.5 rounded" title={`Available pool: ${triggeredEntries}`}><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Triggered (Cap)</span> <span className="font-bold">{activeTriggerBudget} / 1500</span></div>
            <div className="flex justify-between items-center bg-stone-50 dark:bg-slate-800/50 px-2 py-1.5 rounded"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Chat Context (Est)</span> <span className="font-bold">{conversation}</span></div>
        </div>
      </div>
    </div>
  );
};
