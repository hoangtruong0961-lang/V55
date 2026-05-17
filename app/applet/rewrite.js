const fs = require('fs');
const filepath = 'src/components/features/gameplay/components/TawaPresetManager.tsx';

let content = fs.readFileSync(filepath, 'utf8');

// The new file content
const newContent = `import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrainCircuit, Settings2, Edit2, Check, X, Download, Upload, Trash2, Plus, ArrowUp, ArrowDown } from 'lucide-react';
import { TawaPresetConfig, PromptModule } from '../../../../types';

interface TawaPresetManagerProps {
  onConfigChange: (config: TawaPresetConfig) => void;
  initialPreset?: TawaPresetConfig;
}

export interface SavedPreset {
  id: string;
  name: string;
  config: TawaPresetConfig;
}

const PRESETS_STORAGE_KEY = 'tawa_presets_list_v3';
const ACTIVE_PRESET_ID_KEY = 'tawa_active_preset_id_v3';

const TawaPresetManager: React.FC<TawaPresetManagerProps> = ({ onConfigChange, initialPreset }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const [presets, setPresets] = useState<SavedPreset[]>(() => {
    let baseList: SavedPreset[] = [];
    try {
      const savedList = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (savedList) {
        baseList = JSON.parse(savedList);
      }
    } catch(e) {}
    
    if (initialPreset) {
      const isMatchingExisting = baseList.some(p => p.id === initialPreset.id || p.id === 'custom_world');
      if (!isMatchingExisting) {
         baseList.push({ id: initialPreset.id || 'custom_world', name: initialPreset.name || 'World Preset', config: initialPreset });
      }
    }
    return baseList;
  });

  const [activePresetId, setActivePresetId] = useState<string>(() => {
    if (initialPreset?.id) return initialPreset.id;
    return localStorage.getItem(ACTIVE_PRESET_ID_KEY) || presets[0]?.id || '';
  });

  const [editingId, setEditingId] = useState<string | null>(null);

  const activePreset = presets.find(p => p.id === activePresetId) || presets[0];
  const config = activePreset?.config || { modules: [] };

  useEffect(() => {
    if (activePreset) {
        onConfigChange(activePreset.config);
    } else {
        onConfigChange({ modules: [] });
    }
  }, [config, onConfigChange, activePreset]);

  const updateConfig = (updater: (prev: TawaPresetConfig) => TawaPresetConfig) => {
    setPresets(prevList => {
       const newList = prevList.map(p => {
         if (p.id === activePresetId) {
           return { ...p, config: updater(p.config) };
         }
         return p;
       });
       localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(newList));
       return newList;
    });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const importedJson = JSON.parse(content);
        
        let modules: PromptModule[] = [];
        let name = file.name.replace('.json', '');

        // It could be an array of prompts directly, or an object
        if (Array.isArray(importedJson)) {
            modules = importedJson;
        } else if (importedJson.prompts && Array.isArray(importedJson.prompts)) {
            modules = importedJson.prompts;
            if (importedJson.name) name = importedJson.name;
        } else if (importedJson.modules && Array.isArray(importedJson.modules)) {
            modules = importedJson.modules;
            if (importedJson.name) name = importedJson.name;
        } else {
            alert("File không hợp lệ.");
            return;
        }

        const presetId = 'preset_' + Math.floor(Math.random() * 1000000);
        const newPreset: SavedPreset = {
            id: presetId,
            name: name,
            config: { modules: modules }
        };

        setPresets(prev => {
            const updated = [...prev, newPreset];
            localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
        
        setActivePresetId(presetId);
        localStorage.setItem(ACTIVE_PRESET_ID_KEY, presetId);
      } catch (error) {
        alert("Lỗi khi đọc file preset.");
      }
    };
    reader.readAsText(file);
    e.target.value = ''; 
  };

  const handleExport = () => {
    if (!config) return;
    try {
      const dataStr = JSON.stringify(config, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = \`tawa_preset_\${activePreset?.name || 'export'}.json\`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeletePreset = () => {
    setPresets(prev => {
      const newList = prev.filter(p => p.id !== activePresetId);
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(newList));
      return newList;
    });
    const nextPreset = presets.find(p => p.id !== activePresetId);
    const newId = nextPreset ? nextPreset.id : '';
    setActivePresetId(newId);
    localStorage.setItem(ACTIVE_PRESET_ID_KEY, newId);
  };

  if (!isOpen) {
    return (
      <button onClick={() => setIsOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-stone-800 text-stone-200 rounded-lg hover:bg-stone-700 transition">
        <Settings2 size={16} />
        <span className="text-sm font-medium">Tawa Preset Manager</span>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-stone-900 w-full max-w-4xl max-h-[90vh] rounded-xl flex flex-col shadow-2xl border border-stone-700 overflow-hidden">
        <div className="p-4 border-b border-stone-800 flex justify-between items-center bg-stone-800/50">
          <div className="flex items-center gap-3">
             <BrainCircuit className="text-mystic-accent" size={24} />
             <h2 className="text-xl font-bold text-stone-100">Tawa Preset Manager</h2>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-stone-400 hover:text-white transition">
             <X size={24} />
          </button>
        </div>

        <div className="p-4 flex flex-col md:flex-row gap-4 h-full min-h-0">
          {/* Sidebar */}
          <div className="w-full md:w-64 flex flex-col gap-2 shrink-0">
             <select 
               value={activePresetId} 
               onChange={e => { setActivePresetId(e.target.value); localStorage.setItem(ACTIVE_PRESET_ID_KEY, e.target.value); }}
               className="w-full p-2 bg-stone-800 text-sm text-stone-200 border border-stone-700 rounded-lg outline-none focus:border-mystic-accent"
             >
               {presets.length === 0 && <option value="">No presets</option>}
               {presets.map(p => (
                 <option key={p.id} value={p.id}>{p.name}</option>
               ))}
             </select>

             <div className="flex flex-col gap-2 mt-4">
               <label className="flex items-center gap-2 justify-center w-full py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm rounded cursor-pointer transition border border-stone-700">
                 <Upload size={16} /> Import JSON
                 <input type="file" accept=".json" onChange={handleImport} className="hidden" />
               </label>
               <button onClick={handleExport} disabled={!activePreset} className="flex items-center gap-2 justify-center w-full py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm rounded transition border border-stone-700 disabled:opacity-50 disabled:cursor-not-allowed">
                 <Download size={16} /> Export JSON
               </button>
               {activePreset && (
                 <button onClick={handleDeletePreset} className="flex items-center gap-2 justify-center w-full py-2 bg-red-900/20 hover:bg-red-900/40 text-red-400 text-sm rounded transition border border-red-900/50 mt-auto">
                   <Trash2 size={16} /> Xóa Preset
                 </button>
               )}
             </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 overflow-y-auto bg-stone-800/30 rounded-lg border border-stone-800 p-4">
            {activePreset ? (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-stone-200 mb-4 flex items-center gap-2">
                   Modules ({config.modules?.length || 0})
                </h3>
                {config.modules?.map((mod, idx) => (
                  <div key={idx} className="bg-stone-800 p-3 rounded-lg border border-stone-700 flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                       <div className="flex items-center gap-2">
                         <span className="font-bold text-stone-200 text-sm">{mod.name || mod.identifier}</span>
                         {mod.system_prompt && <span className="bg-mystic-accent/20 text-mystic-accent text-[10px] px-2 py-0.5 rounded font-bold uppercase">Main</span>}
                         {mod.role === 'system' && <span className="bg-sky-500/20 text-sky-400 text-[10px] px-2 py-0.5 rounded uppercase">System</span>}
                         {mod.role === 'assistant' && <span className="bg-purple-500/20 text-purple-400 text-[10px] px-2 py-0.5 rounded uppercase">Asst</span>}
                       </div>
                       <div className="text-xs text-stone-400">
                         Pos: {mod.injection_position} | Depth: {mod.injection_depth} | Order: {mod.injection_order}
                       </div>
                    </div>
                    {editingId === mod.identifier ? (
                        <div className="mt-2 text-xs text-stone-300">
                           <p><strong>Nội dung:</strong></p>
                           <pre className="whitespace-pre-wrap bg-stone-900 p-2 rounded max-h-40 overflow-y-auto font-mono text-[10px]">{mod.content}</pre>
                           <button onClick={() => setEditingId(null)} className="mt-2 text-mystic-accent hover:underline">Đóng</button>
                        </div>
                    ) : (
                        <div className="flex gap-4">
                           <button onClick={() => setEditingId(mod.identifier)} className="text-xs text-stone-400 hover:text-stone-200 flex items-center gap-1"><Edit2 size={12}/> View Content</button>
                        </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center space-y-4 text-stone-500 flex-col">
                <BrainCircuit size={48} className="opacity-20" />
                <p>Hãy import file Preset (.json) để bắt đầu.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TawaPresetManager;
\`;

fs.writeFileSync(filepath, newContent);
console.log('File successfully updated!');
