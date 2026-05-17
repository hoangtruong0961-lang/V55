
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Sparkles, Plus, Trash2, Edit2, Wand2, Play, 
  User, Compass, ScrollText, Users, Upload, Download, Clock,
  Eye, EyeOff, SlidersHorizontal
} from 'lucide-react';
import { NavigationProps, GameState, WorldData, AppSettings, PlayerProfile, WorldSettingConfig } from '../../../types';
import Button from '../../ui/Button';
import MarkdownRenderer from '../../common/MarkdownRenderer';
import { useWorldCreationStore } from '../../../store/worldCreationStore';
import EntityForm from './EntityForm';
import { CharacterSheetEditor } from './CharacterSheetEditor';
import WorldInfoSidebar from '../gameplay/components/WorldInfoSidebar';
import { worldAiService } from '../../../services/ai/world-creation/service';
import { dbService } from '../../../services/db/indexedDB';
import { OUTPUT_LENGTHS, DIFFICULTY_LEVELS } from '../../../constants/promptTemplates';

const TABS = [
  { id: 0, label: "Nhân vật", icon: User },
  { id: 1, label: "Thế giới", icon: Compass },
  { id: 2, label: "Quy tắc", icon: ScrollText },
  { id: 3, label: "Thực thể", icon: Users },
  { id: 4, label: "Cấu hình", icon: SlidersHorizontal },
];

interface WorldCreationProps extends NavigationProps {
  initialData?: WorldData | null;
}

const WorldCreationScreen: React.FC<WorldCreationProps> = ({ onNavigate, onGameStart, initialData }) => {
  const store = useWorldCreationStore();
  
  // Destructure state from store for convenience
  const state = {
    currentTab: store.currentTab,
    player: store.player,
    world: store.world,
    config: store.config,
    entities: store.entities,
    gameTime: store.gameTime,
    lorebook: store.lorebook,
    isGenerating: store.isGenerating,
    generatingField: store.generatingField
  };

  const [showEntityForm, setShowEntityForm] = useState(false);
  const [editingEntityId, setEditingEntityId] = useState<string | null>(null);
  const [conceptInput, setConceptInput] = useState('');
  const [aiModel, setAiModel] = useState<string>('gemini-3.1-pro-preview');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bgImage, setBgImage] = useState<string | null>(null);
  const bgBlur = localStorage.getItem('ark_v2_bg_blur') !== 'false';
  
  // Initial Load (Settings, Import Data, and Background)
  useEffect(() => {
    store.reset(); // Reset on clear mount if needed, or you can omit
    dbService.getSettings().then(s => {
      setSettings(s);
      if (s.aiModel) setAiModel(s.aiModel);
    });

    dbService.getAsset('ark_v2_custom_bg').then(savedBg => {
      if (savedBg) {
        setBgImage(savedBg);
      } else {
        dbService.getAsset('ark_v1_custom_bg').then(legacyBg => {
          if (legacyBg) setBgImage(legacyBg);
        });
      }
    });

    // Check if there is initial data passed from Main Menu Import
    if (initialData) {
       store.importData(initialData);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData]);

  // --- AI Helper Function (UPDATED WITH VALIDATION & ENRICHMENT) ---
  const handleAiGenerate = async (field: string, category: 'player' | 'world') => {
    // 1. Validation Logic
    if (category === 'player') {
        const { name, gender, age } = state.player;
        if (!name || !gender || !age) {
            return;
        }
    } else if (category === 'world') {
        if (!state.world.genre && field !== 'genre') {
            return;
        }
    }

    store.setGenerating(true, field);
    try {
      // 2. Build Explicit Context
      const contextData = category === 'player' 
        ? { ...state.player, genre: state.world.genre } 
        : { genre: state.world.genre, worldName: state.world.worldName, concept: conceptInput };

      // 3. Get Current Value for Enrichment
      let currentValue = "";
      if (category === 'player') {
          // @ts-expect-error - Dynamic access
          currentValue = state.player[field] || "";
      } else {
          // @ts-expect-error - Dynamic access
          currentValue = state.world[field] || "";
      }

      const content = await worldAiService.generateFieldContent(category, field, contextData, aiModel, currentValue, settings || undefined);
      
      // Dispatch based on field type
      if (['name', 'gender', 'age', 'personality', 'background', 'appearance', 'skills', 'goal'].includes(field)) {
        store.updatePlayer(field as keyof PlayerProfile, content);
      } else if (['worldName', 'context', 'genre'].includes(field)) {
        store.updateWorld(field as keyof WorldSettingConfig, content);
      }
    } catch (error: unknown) {
      console.error("AI Error", error);
    } finally {
      store.setGenerating(false);
    }
  };

  const handleAiSuggestTime = async () => {
    if (!state.world.genre) {
        return;
    }

    store.setGenerating(true, 'gameTime');
    try {
      const timeData = await worldAiService.generateInitialTime(state.world.genre, state.world.context, aiModel, settings || undefined);
      store.autoFillAll({ gameTime: timeData });
    } catch (error: unknown) {
      console.error("AI Time Error", error);
    } finally {
      store.setGenerating(false);
    }
  };

  const handleAutoFillAll = async () => {
    if (!conceptInput.trim()) return;
    store.setGenerating(true);
    try {
      const data = await worldAiService.generateFullWorld(conceptInput, aiModel, settings || undefined);
      store.autoFillAll(data);
    } finally {
      store.setGenerating(false);
    }
  };

  // --- Import / Export Logic ---
  const handleExportWorld = () => {
    if (!settings) return;

    const exportData: WorldData = {
        player: state.player,
        world: state.world,
        config: {
            ...state.config,
            difficulty: settings.difficulty,
            outputLength: settings.outputLength,
            perspective: settings.perspective,
            customMinWords: settings.customMinWords,
            customMaxWords: settings.customMaxWords
        },
        entities: state.entities,
        gameTime: state.gameTime,
        lorebook: state.lorebook
    };
    
    const worldName = state.world.worldName.replace(/\s+/g, '_') || 'unknown_world';
    const playerName = state.player.name.replace(/\s+/g, '_') || 'unknown_player';
    const timestamp = Date.now();
    const fileName = `ARK_${worldName}_${playerName}_${timestamp}.json`;
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", fileName);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content) as WorldData;
        
        if (!parsedData.player || !parsedData.world || !parsedData.config) {
            throw new Error("Cấu trúc file không hợp lệ");
        }

        store.importData(parsedData);
      } catch (error: unknown) {
        console.error(error);
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset
  };

   // --- Start Game Logic ---
  const handleStartGame = async () => {
     if (!settings) return;

     const worldData: WorldData = {
        id: initialData?.id || `campaign-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        player: state.player,
        world: state.world,
        config: {
            ...state.config,
            difficulty: settings.difficulty,
            outputLength: settings.outputLength,
            perspective: settings.perspective,
            customMinWords: settings.customMinWords,
            customMaxWords: settings.customMaxWords
        },
        entities: state.entities,
        gameTime: state.gameTime,
        lorebook: state.lorebook,
        savedState: { history: [], turnCount: 0 }
     };
     
     if (!worldData.player.name || !worldData.world.worldName) {
         return;
     }

     try {
         await dbService.saveAutosave({
             id: `autosave-${Date.now()}`,
             name: `${worldData.world.worldName} - Khởi tạo`,
             createdAt: Date.now(),
             updatedAt: Date.now(),
             data: worldData
         });
     } catch (err: unknown) {
         console.error("Autosave failed", err);
     }

     if (onGameStart) {
         onGameStart(worldData);
     }
  };

  // --- RENDER FUNCTIONS FOR TABS ---

  const renderPlayerTab = () => (
    <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-0.5 mb-1 flex items-center gap-2" style={{ fontFamily: 'Arial', lineHeight: '18px' }}>
        <User size={18} className="text-mystic-accent" /> Thiết lập Nhân Vật Chính
      </h3>
      <CharacterSheetEditor 
         data={state.player} 
         onChange={(field, value) => store.updatePlayer(field as any, value)} 
      />
    </div>
  );

  const renderWorldTab = () => {
    return (
      <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-0.5 mb-1 flex items-center gap-2" style={{ fontFamily: 'Arial', lineHeight: '18px' }}>
          <Compass size={18} className="text-mystic-accent" /> Bối Cảnh Thế Giới
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <InputGroup 
              label="Tên thế giới" 
              value={state.world.worldName} 
              onChange={(v) => store.updateWorld('worldName', v)} 
              onAi={() => handleAiGenerate('worldName', 'world')}
              loading={state.isGenerating && state.generatingField === 'worldName'}
              placeholder="Ví dụ: Đại Lục Huyền Bí, Thành Phố Ngầm..."
            />
            <InputGroup 
              label="Thể loại" 
              value={state.world.genre} 
              onChange={(v) => store.updateWorld('genre', v)} 
              onAi={() => handleAiGenerate('genre', 'world')}
              loading={state.isGenerating && state.generatingField === 'genre'}
              placeholder="Ví dụ: Tiên Hiệp, Cyberpunk, Hậu Tận Thế..."
            />
        </div>
        <TextAreaGroup 
          label="Bối cảnh & Lịch sử" 
          value={state.world.context} 
          onChange={(v) => store.updateWorld('context', v)} 
          height="h-56"
          placeholder="Mô tả xã hội (phong kiến, hiện đại...), công nghệ (hơi nước, AI...), hệ thống phép thuật (tu tiên, ma pháp...), lịch sử hình thành..."
          onAi={() => handleAiGenerate('context', 'world')}
          loading={state.isGenerating && state.generatingField === 'context'}
        />

        <div className="bg-stone-100 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-mystic-accent">
                    <Clock size={16} />
                    <span>Thời gian khởi đầu</span>
                </div>
                <button 
                    onClick={handleAiSuggestTime}
                    disabled={state.isGenerating}
                    className="flex items-center gap-1.5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-stone-50 dark:bg-mystic-900 hover:bg-mystic-accent/10 hover:border-mystic-accent hover:text-mystic-accent text-xs text-slate-500 dark:text-slate-400 transition-all"
                    title="AI Gợi ý thời gian hợp lý"
                >
                    {state.isGenerating && state.generatingField === 'gameTime' ? (
                        <span className="animate-spin block w-3 h-3 border-2 border-mystic-accent border-t-transparent rounded-full" />
                    ) : (
                        <Sparkles size={12} />
                    )}
                    <span>AI Gợi ý</span>
                </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                <TimeInput 
                    label="Năm" 
                    value={state.gameTime.year} 
                    onChange={(v) => store.updateGameTime('year', v)} 
                />
                <TimeInput 
                    label="Tháng" 
                    value={state.gameTime.month} 
                    min={1} max={12}
                    onChange={(v) => store.updateGameTime('month', v)} 
                />
                <TimeInput 
                    label="Ngày" 
                    value={state.gameTime.day} 
                    min={1} max={31}
                    onChange={(v) => store.updateGameTime('day', v)} 
                />
                <TimeInput 
                    label="Giờ" 
                    value={state.gameTime.hour} 
                    min={0} max={23}
                    onChange={(v) => store.updateGameTime('hour', v)} 
                />
                <TimeInput 
                    label="Phút" 
                    value={state.gameTime.minute} 
                    min={0} max={59}
                    onChange={(v) => store.updateGameTime('minute', v)} 
                />
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 italic">
                * Bạn có thể tự nhập mốc thời gian tùy ý (VD: Năm 2026 hoặc Năm 1).
            </p>
        </div>

        <TextAreaGroup 
          label="Kịch bản khởi đầu (Tùy chọn)" 
          value={state.world.startingScenario || ''} 
          onChange={(v) => store.updateWorld('startingScenario', v)} 
          height="h-28"
          placeholder="Nhập hành động hoặc tình huống bắt đầu cụ thể. VD: Tôi tỉnh dậy trong một nhà tù cháy rực, tay bị xích..."
        />
      </div>
    );
  };

  const renderConfigTab = () => (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
       <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-0.5 mb-2 flex items-center gap-2" style={{ fontFamily: 'Arial', lineHeight: '18px' }}>
          <ScrollText size={18} className="text-mystic-accent" /> Quy Tắc Thế Giới
       </h3>
       
       <div className="bg-stone-100 dark:bg-slate-800/30 rounded-lg p-6 border border-stone-400 dark:border-slate-700 flex flex-col flex-1 min-h-[400px]">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <label className="text-lg font-medium text-mystic-accent">Quy tắc bổ sung (Rules)</label>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Thiết lập các quy tắc đặc biệt cho thế giới của bạn (VD: Không được dùng từ ngữ hiện đại, Nhân vật không được giết người...).
                    </p>
                </div>
                <button 
                    onClick={() => store.addRule('')}
                    className="text-sm flex items-center gap-1.5 px-3 py-1.5 rounded bg-mystic-accent/10 text-mystic-accent hover:bg-mystic-accent/20 transition-colors"
                >
                    <Plus size={16} /> Thêm quy tắc
                </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                {state.config.rules.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700/50 rounded-lg">
                        <Plus size={32} className="mb-2 opacity-20" />
                        <p className="text-sm italic">Chưa có quy tắc nào được thiết lập.</p>
                    </div>
                )}
                {state.config.rules.map((rule, idx) => (
                    <div key={idx} className="flex gap-2 group animate-in fade-in slide-in-from-left-2 duration-200">
                        <div className="flex items-center justify-center w-8 h-10 text-xs font-bold text-slate-400 dark:text-slate-600">
                            {idx + 1}.
                        </div>
                        <input 
                            type="text" 
                            value={rule}
                            onChange={(e) => {
                                const newRules = [...state.config.rules];
                                newRules[idx] = e.target.value;
                                store.updateConfig('rules', newRules);
                            }}
                            className="flex-1 bg-stone-100 dark:bg-slate-900 border border-stone-400 dark:border-slate-700 rounded px-4 py-2 text-sm text-stone-900 dark:text-slate-200 focus:border-mystic-accent outline-none transition-all"
                            placeholder="Nhập quy tắc (VD: Hệ thống tiền tệ là Vàng)..."
                        />
                        <button 
                            onClick={() => store.removeRule(idx)}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-900/10 p-2 rounded transition-all"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>
       </div>
    </div>
  );

  const renderEntitiesTab = () => (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
       <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-0.5 mb-1 flex items-center gap-2" style={{ fontFamily: 'Arial', lineHeight: '18px' }}>
          <Users size={18} className="text-mystic-accent" /> Danh Sách Thực Thể & NPC
       </h3>
       <div className="flex justify-between items-center mb-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
             Thêm ít nhất 4 thực thể để thế giới sống động hơn. ({state.entities.length}/5 khuyến nghị)
          </p>
          <Button variant="primary" onClick={() => { setEditingEntityId(null); setShowEntityForm(true); }} icon={<Plus size={16} />}>
             Thêm thực thể
          </Button>
       </div>

       <div className="flex-1 overflow-y-auto pb-4 custom-scrollbar pr-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {state.entities.map(ent => (
                    <div key={ent.id} className="bg-stone-100 dark:bg-slate-800 border border-stone-400 dark:border-slate-700 p-4 rounded-lg hover:border-mystic-accent/50 transition-colors group relative">
                        <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                    ent.type === 'NPC' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' : 
                                    ent.type === 'LOCATION' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 
                                    ent.type === 'ITEM' ? 'bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200' :
                                    'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200'
                                }`}>
                                    {ent.type}
                                </span>
                                <h4 className="font-bold text-slate-800 dark:text-slate-200">{ent.name}</h4>
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setEditingEntityId(ent.id); setShowEntityForm(true); }} className="p-1 hover:text-mystic-accent"><Edit2 size={14}/></button>
                                <button onClick={() => store.removeEntity(ent.id)} className="p-1 hover:text-red-400"><Trash2 size={14}/></button>
                            </div>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">{ent.description}</p>
                        {ent.type === 'NPC' && <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 italic">Tính cách: {ent.personality}</p>}
                    </div>
                ))}
                {state.entities.length === 0 && (
                    <div className="col-span-full border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-center h-32 text-slate-400 dark:text-slate-500">
                        Chưa có thực thể nào (VD: NPC Sư Phụ, Địa danh Cấm Địa...).
                    </div>
                )}
            </div>

            <div className="mt-4">
                <WorldInfoSidebar 
                    lorebook={state.lorebook} 
                    onUpdateLorebook={(lorebook) => store.updateLorebook(lorebook)} 
                />
            </div>
       </div>
    </div>
  );

  const renderSettingsTab = () => {
    if (!settings) return null;

    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-0.5 mb-1 flex items-center gap-2" style={{ fontFamily: 'Arial', lineHeight: '18px' }}>
          <SlidersHorizontal size={18} className="text-mystic-accent" /> Cấu hình AI & Game
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4 bg-stone-100 dark:bg-slate-800/40 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
            <div>
              <label className="block text-sm font-bold text-mystic-accent mb-2">Độ dài phản hồi AI (Mệnh lệnh tối cao)</label>
              <div className="grid grid-cols-1 gap-2">
                {OUTPUT_LENGTHS.map((len) => (
                  <button
                    key={len.id}
                    onClick={() => {
                      const newSettings = { ...settings, outputLength: len };
                      setSettings(newSettings);
                      dbService.saveSettings(newSettings);
                    }}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg border transition-all text-left ${
                      settings.outputLength.id === len.id
                        ? 'bg-mystic-accent/20 border-mystic-accent text-mystic-accent shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                        : 'bg-stone-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-bold">{len.label}</span>
                      {len.id === 'supreme' && (
                        <span className="text-[10px] uppercase tracking-wider font-black text-red-500 animate-pulse">Mệnh lệnh tối cao: 5000+ từ</span>
                      )}
                    </div>
                    {settings.outputLength.id === len.id && <Sparkles size={16} />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 bg-stone-100 dark:bg-slate-800/40 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
            <div>
              <label className="block text-sm font-bold text-mystic-accent mb-2">Độ khó thế giới</label>
              <div className="grid grid-cols-1 gap-2">
                {DIFFICULTY_LEVELS.map((diff) => (
                  <button
                    key={diff.id}
                    onClick={() => {
                      const newSettings = { ...settings, difficulty: diff };
                      setSettings(newSettings);
                      dbService.saveSettings(newSettings);
                    }}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg border transition-all text-left ${
                      settings.difficulty.id === diff.id
                        ? 'bg-mystic-accent/20 border-mystic-accent text-mystic-accent shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                        : 'bg-stone-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <span className="text-sm font-bold">{diff.label}</span>
                    {settings.difficulty.id === diff.id && <Sparkles size={16} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
          <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
            <strong>Lưu ý:</strong> Chế độ <strong>Tối thượng</strong> yêu cầu AI viết cực kỳ chi tiết (trên 5000 từ). 
            Thời gian phản hồi có thể lâu hơn bình thường (1-2 phút). Vui lòng kiên nhẫn khi AI đang "sáng tác".
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full w-full relative overflow-hidden">
      {/* Background Layer */}
      {bgImage && (
        <>
          <div 
            className="absolute inset-0 z-0 transition-all duration-700"
            style={{ 
              backgroundImage: `url(${bgImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: `brightness(0.4) ${bgBlur ? 'blur(8px)' : 'blur(0px)'}`
            }}
          />
          <div className="absolute inset-0 z-0 bg-stone-100/30 dark:bg-black/40 backdrop-blur-[4px]" />
        </>
      )}

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".json" 
        className="hidden" 
      />

      <div className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4 md:p-8 relative z-10 w-full overflow-hidden mt-safe">
          {/* Header */}
          <div className="w-full max-w-6xl flex items-center justify-between mb-4 mt-2 xl:mb-6">
            <div className="w-32 flex justify-start">
              <button onClick={() => onNavigate(GameState.MENU)} className="text-slate-600 dark:text-slate-300 hover:text-mystic-accent transition-colors flex items-center gap-2 bg-white/80 dark:bg-slate-900/80 p-2 rounded-xl backdrop-blur-md shadow-sm border border-slate-200 dark:border-slate-800">
                  <ArrowLeft size={18} /> <span className="hidden sm:inline font-bold uppercase tracking-wider text-xs">Quay lại</span>
              </button>
            </div>
            <h2 className="text-xl md:text-3xl font-black text-slate-800 dark:text-white drop-shadow-md tracking-[0.2em] uppercase font-serif text-center flex-1">
                Khởi Tạo Thế Giới
            </h2>
            <div className="w-32 flex justify-end" />
          </div>

          {/* Main Wizard Card */}
          <div className="w-full max-w-5xl flex-1 flex flex-col bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl min-h-0 mx-auto">
            
            {/* Top Concept Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 md:p-6 border-b border-slate-200 dark:border-slate-800">
               <div className="flex-1 w-full bg-slate-50 dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 focus-within:border-mystic-accent/50 focus-within:shadow-[0_0_15px_rgba(56,189,248,0.15)] flex gap-3 items-center transition-all">
                  <div className="p-2 bg-mystic-accent/10 rounded-xl">
                      <Wand2 className="text-mystic-accent shrink-0" size={20} />
                  </div>
                  <input 
                     value={conceptInput}
                     onChange={(e) => setConceptInput(e.target.value)}
                     placeholder="Nhập ý tưởng sơ khởi (VD: Tu tiên đô thị, cyberpunk ma pháp...)"
                     className="flex-1 bg-transparent border-none text-sm font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
                  />
               </div>
               <div className="w-full sm:w-auto shrink-0 flex gap-2">
                 <Button 
                    variant="ghost" 
                    className="flex-1 sm:flex-none py-3 px-6 text-sm bg-gradient-to-br from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 transition-all font-bold group rounded-2xl" 
                    onClick={handleAutoFillAll}
                    isLoading={state.isGenerating && !state.generatingField}
                 >
                    <div className="flex items-center justify-center gap-2">
                        <Sparkles size={18} className="group-hover:rotate-12 group-hover:scale-110 transition-transform text-amber-500" />
                        Tạo Nhanh Bằng AI
                    </div>
                 </Button>
               </div>
            </div>

            {/* Horizontal Stepper (Tabs) */}
            <div className="px-4 md:px-8 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-center bg-slate-50/50 dark:bg-slate-900/30 overflow-x-auto no-scrollbar">
               <div className="flex items-center gap-2 sm:gap-4 lg:gap-8 min-w-max">
                  {TABS.map((tab, idx) => {
                      const isActive = state.currentTab === tab.id;
                      return (
                          <div key={tab.id} className="flex items-center">
                              <button
                                 onClick={() => store.setTab(tab.id)}
                                 className={`flex flex-col sm:flex-row items-center gap-2 sm:gap-3 py-2 px-3 sm:px-4 rounded-2xl transition-all duration-300 relative group ${
                                     isActive 
                                         ? 'bg-mystic-accent/10 dark:bg-mystic-accent/20 text-mystic-accent border border-mystic-accent/20 shadow-sm' 
                                         : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400 border border-transparent'
                                 }`}
                              >
                                  <div className={`p-2 rounded-xl transition-all ${isActive ? 'bg-white dark:bg-slate-900 shadow-sm text-mystic-accent' : 'group-hover:scale-110'}`}>
                                    <tab.icon size={18} className={isActive ? 'animate-pulse' : ''} />
                                  </div>
                                  <div className="flex flex-col items-center sm:items-start">
                                     <span className="hidden sm:block text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Bước {idx + 1}</span>
                                     <span className="font-bold text-[10px] sm:text-sm tracking-wide">{tab.label}</span>
                                  </div>
                              </button>
                              {idx < TABS.length - 1 && (
                                  <div className="hidden sm:block w-4 lg:w-8 h-[2px] rounded-full mx-2 lg:mx-4 bg-slate-200 dark:bg-slate-800" />
                              )}
                          </div>
                      );
                  })}
               </div>
            </div>

            {/* Stepper Content Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8 relative">
               <AnimatePresence mode="wait">
                  {state.currentTab === 0 && <motion.div key="tab0" initial={{opacity:0, y:-10, filter: 'blur(4px)'}} animate={{opacity:1, y:0, filter: 'blur(0px)'}} exit={{opacity:0, y:10, filter: 'blur(4px)'}} transition={{ duration: 0.2 }} className="h-full max-w-4xl mx-auto">{renderPlayerTab()}</motion.div>}
                  {state.currentTab === 1 && <motion.div key="tab1" initial={{opacity:0, y:-10, filter: 'blur(4px)'}} animate={{opacity:1, y:0, filter: 'blur(0px)'}} exit={{opacity:0, y:10, filter: 'blur(4px)'}} transition={{ duration: 0.2 }} className="h-full max-w-4xl mx-auto">{renderWorldTab()}</motion.div>}
                  {state.currentTab === 2 && <motion.div key="tab2" initial={{opacity:0, y:-10, filter: 'blur(4px)'}} animate={{opacity:1, y:0, filter: 'blur(0px)'}} exit={{opacity:0, y:10, filter: 'blur(4px)'}} transition={{ duration: 0.2 }} className="h-full max-w-4xl mx-auto">{renderConfigTab()}</motion.div>}
                  {state.currentTab === 3 && <motion.div key="tab3" initial={{opacity:0, y:-10, filter: 'blur(4px)'}} animate={{opacity:1, y:0, filter: 'blur(0px)'}} exit={{opacity:0, y:10, filter: 'blur(4px)'}} transition={{ duration: 0.2 }} className="h-full max-w-4xl mx-auto">{renderEntitiesTab()}</motion.div>}
                  {state.currentTab === 4 && <motion.div key="tab4" initial={{opacity:0, y:-10, filter: 'blur(4px)'}} animate={{opacity:1, y:0, filter: 'blur(0px)'}} exit={{opacity:0, y:10, filter: 'blur(4px)'}} transition={{ duration: 0.2 }} className="h-full max-w-4xl mx-auto">{renderSettingsTab()}</motion.div>}
               </AnimatePresence>
            </div>
            
            {/* Bottom Action Bar */}
            <div className="p-4 md:p-6 bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0 rounded-b-3xl">
               <div className="flex gap-2 w-full sm:w-auto">
                  <Button variant="ghost" icon={<Upload size={16}/>} className="flex-1 sm:flex-none py-3 px-5 text-sm font-semibold bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl text-slate-600 dark:text-slate-300 transition-colors" onClick={handleImportClick}>Nhập</Button>
                  <Button variant="ghost" icon={<Download size={16}/>} className="flex-1 sm:flex-none py-3 px-5 text-sm font-semibold bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl text-slate-600 dark:text-slate-300 transition-colors" onClick={handleExportWorld}>Xuất</Button>
               </div>

               <div className="hidden lg:flex items-center gap-4 bg-white dark:bg-slate-950 rounded-2xl p-2 px-4 border border-slate-200 dark:border-slate-800 shadow-sm">
                   <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                       <User size={14} className="text-mystic-accent shrink-0" />
                       <span className="font-bold max-w-[150px] truncate">{state.player.name || <span className="text-slate-400 font-normal italic">Chưa có nhân vật</span>}</span>
                   </div>
                   <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-800" />
                   <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                       <Compass size={14} className="text-mystic-accent shrink-0" />
                       <span className="font-bold max-w-[150px] truncate">{state.world.worldName || <span className="text-slate-400 font-normal italic">Chưa có bối cảnh</span>}</span>
                   </div>
               </div>

               <div className="w-full sm:w-auto sm:min-w-[240px]">
                  <Button 
                     variant="primary" 
                     className="w-full py-4 shadow-[0_4px_20px_rgba(56,189,248,0.25)] hover:shadow-[0_6px_25px_rgba(56,189,248,0.4)] hover:-translate-y-1 text-sm font-black uppercase tracking-widest bg-gradient-to-r from-mystic-accent to-blue-600 hover:from-blue-500 hover:to-mystic-accent transition-all disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed group rounded-2xl"
                     disabled={state.entities.length < 1 || !state.player.name || !state.world.worldName}
                     onClick={handleStartGame}
                  >
                     <div className="flex items-center justify-center gap-2">
                         <Play size={20} className="group-disabled:opacity-50 group-hover:translate-x-1 transition-transform fill-white" />
                         Tạo Trò Chơi
                     </div>
                  </Button>
               </div>
            </div>
          </div>
      </div>

      {showEntityForm && (
        <EntityForm 
            initialData={editingEntityId ? state.entities.find(e => e.id === editingEntityId) : undefined}
            onCancel={() => setShowEntityForm(false)}
            onSave={(entity) => {
                if (editingEntityId) {
                    store.updateEntity(editingEntityId, entity);
                } else {
                    store.addEntity(entity);
                }
                setShowEntityForm(false);
            }}
        />
      )}
    </div>
  );
};

const InputGroup = ({ label, value, onChange, placeholder, onAi, loading = false }: { label: string, value: string, onChange: (v: string) => void, placeholder?: string, onAi?: () => void, loading?: boolean }) => (
    <div className="mb-1 relative flex flex-col">
        <div className="flex justify-between items-center mb-0.5">
            <label className="text-xs font-medium text-mystic-accent">{label}</label>
            {onAi && (
                <button 
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onAi();
                    }} 
                    disabled={loading} 
                    className="group flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-stone-50 dark:bg-mystic-900 hover:bg-mystic-accent/10 hover:border-mystic-accent hover:text-mystic-accent text-[10px] text-slate-500 dark:text-slate-400 transition-all cursor-pointer z-10"
                >
                    {loading ? (
                        <span className="animate-spin block w-2.5 h-2.5 border-2 border-mystic-accent border-t-transparent rounded-full" />
                    ) : (
                        <Sparkles size={10} className="group-hover:scale-110 transition-transform" />
                    )}
                    <span>AI Gợi ý</span>
                </button>
            )}
        </div>
        <input 
            type="text" 
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-stone-100 dark:bg-mystic-900 border border-stone-400 dark:border-slate-700 rounded p-1.5 text-stone-900 dark:text-slate-100 outline-none focus:border-mystic-accent transition-colors text-xs"
            placeholder={placeholder}
        />
    </div>
);

const TimeInput = ({ label, value, onChange, min, max }: { label: string, value: number, onChange: (v: number) => void, min?: number, max?: number }) => (
    <div className="flex flex-col gap-0.5">
        <label className="text-[9px] uppercase font-bold text-slate-500 dark:text-slate-400 text-center">{label}</label>
        <input 
            type="number" 
            value={value}
            min={min}
            max={max}
            onChange={(e) => {
                const val = parseInt(e.target.value);
                if (!isNaN(val)) onChange(val);
            }}
            className="w-full bg-stone-100 dark:bg-mystic-900 border border-stone-400 dark:border-slate-700 rounded p-1 text-stone-900 dark:text-slate-100 outline-none focus:border-mystic-accent text-center text-xs font-mono"
        />
    </div>
);

const TextAreaGroup = ({ label, value, onChange, onAi, height = 'h-24', loading = false, placeholder }: { label: string, value: string, onChange: (v: string) => void, onAi?: () => void, height?: string, loading?: boolean, placeholder?: string }) => {
    const [isPreview, setIsPreview] = useState(false);
    
    return (
        <div className="relative flex flex-col mb-1">
            <div className="flex justify-between items-center mb-0.5">
                <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-mystic-accent">{label}</label>
                    <button 
                        type="button"
                        onClick={() => setIsPreview(!isPreview)}
                        className="text-slate-400 hover:text-mystic-accent transition-colors"
                        title={isPreview ? "Chỉnh sửa" : "Xem trước Markdown"}
                    >
                        {isPreview ? <EyeOff size={12} /> : <Eye size={12} />}
                    </button>
                </div>
                {onAi && (
                    <button 
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onAi();
                        }} 
                        disabled={loading} 
                        className="group flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-stone-50 dark:bg-mystic-900 hover:bg-mystic-accent/10 hover:border-mystic-accent hover:text-mystic-accent text-[10px] text-slate-500 dark:text-slate-400 transition-all cursor-pointer z-10"
                    >
                        {loading ? (
                            <span className="animate-spin block w-2.5 h-2.5 border-2 border-mystic-accent border-t-transparent rounded-full" />
                        ) : (
                            <Sparkles size={10} className="group-hover:scale-110 transition-transform" />
                        )}
                        <span>AI Gợi ý</span>
                    </button>
                )}
            </div>
            {isPreview ? (
                <div className={`w-full bg-stone-100 dark:bg-mystic-900 border border-stone-400 dark:border-slate-700 rounded p-2 text-stone-900 dark:text-slate-100 overflow-y-auto custom-scrollbar text-xs ${height}`}>
                    <MarkdownRenderer content={value || "*Chưa có nội dung*"} />
                </div>
            ) : (
                <textarea 
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`w-full bg-stone-100 dark:bg-mystic-900 border border-stone-400 dark:border-slate-700 rounded p-2 text-stone-900 dark:text-slate-100 outline-none focus:border-mystic-accent transition-colors text-xs resize-none custom-scrollbar ${height}`}
                    placeholder={placeholder}
                />
            )}
        </div>
    );
};

export default WorldCreationScreen;
