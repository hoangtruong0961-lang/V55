import React from 'react';
import { CharacterSheet } from '../../../types';
import { ShieldAlert, Activity, Cpu } from 'lucide-react';

interface TextGroupProps {
    label: string;
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
    height?: string;
    description?: string;
}

const InputGroup: React.FC<TextGroupProps> = ({ label, value, onChange, placeholder, description }) => (
    <div className="mb-3">
        <label className="block text-xs font-bold text-mystic-accent mb-1 uppercase tracking-widest">{label}</label>
        {description && <p className="text-[10px] text-stone-500 mb-1 leading-snug">{description}</p>}
        <input 
            type="text"
            className="w-full bg-stone-100 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-lg p-2 text-stone-900 dark:text-slate-100 outline-none focus:border-mystic-accent text-sm transition-colors"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
        />
    </div>
);

const TextAreaGroup: React.FC<TextGroupProps> = ({ label, value, onChange, placeholder, height = "h-24", description }) => (
    <div className="mb-3">
        <label className="block text-xs font-bold text-mystic-accent mb-1 uppercase tracking-widest">{label}</label>
        {description && <p className="text-[10px] text-stone-500 mb-1 leading-snug">{description}</p>}
        <textarea 
            className={`w-full bg-stone-100 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-lg p-3 text-stone-900 dark:text-slate-100 outline-none focus:border-mystic-accent text-sm resize-none custom-scrollbar transition-colors ${height}`}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
        />
    </div>
);

interface CharacterSheetEditorProps {
    data: Partial<CharacterSheet>;
    onChange: (field: keyof CharacterSheet, value: string) => void;
}

export const CharacterSheetEditor: React.FC<CharacterSheetEditorProps> = ({ data, onChange }) => {
    return (
        <div className="space-y-6">
            {/* Identity Core */}
            <div className="border border-red-500/30 bg-red-500/5 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3 text-red-600 dark:text-red-400">
                    <ShieldAlert size={16} />
                    <h4 className="font-bold uppercase tracking-widest text-sm">Phần Cứng (Identity Core)</h4>
                </div>
                <p className="text-[11px] text-stone-600 dark:text-slate-400 mb-4 font-mono">Bản chất cốt lõi, không thay đổi dù hoàn cảnh nào.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <InputGroup label="Tên" value={data.name || ''} onChange={v => onChange('name', v)} placeholder="Ví dụ: Lương Thế Vinh" />
                        <div className="flex gap-2">
                            <div className="flex-1">
                                <label className="block text-xs font-bold text-mystic-accent mb-1 uppercase tracking-widest">Giới tính</label>
                                <select 
                                    value={data.gender || 'Nam'} 
                                    onChange={(e) => onChange('gender', e.target.value)}
                                    className="w-full bg-stone-100 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 rounded-lg p-2 text-stone-900 dark:text-slate-100 outline-none focus:border-mystic-accent text-sm transition-colors"
                                >
                                    <option value="Nam">Nam</option>
                                    <option value="Nữ">Nữ</option>
                                    <option value="Vô tính">Vô tính / Không xác định</option>
                                </select>
                            </div>
                            <div className="w-24">
                                <InputGroup label="Tuổi" value={data.age || '20'} onChange={v => onChange('age', v)} />
                            </div>
                        </div>
                        <TextAreaGroup label="Ngoại hình" value={data.appearance || ''} onChange={v => onChange('appearance', v)} height="h-20" description="Ngoại hình cơ bản"/>
                        <TextAreaGroup label="Giọng nói / Văn phong" value={data.voiceAndTone || ''} onChange={v => onChange('voiceAndTone', v)} height="h-16" description="Khô khan, ngắn gọn, thô lỗ, hay pha trò ngớ ngẩn?" />
                        <TextAreaGroup label="Tính cách" value={data.personality || ''} onChange={v => onChange('personality', v)} height="h-20" description="Đặc điểm tính cách chung." />
                     </div>
                     <div className="space-y-2">
                        <TextAreaGroup label="Giá trị cốt lõi" value={data.coreValues || ''} onChange={v => onChange('coreValues', v)} height="h-20" description="2-3 điều KHÔNG THỂ BẺ GÃY. VD: Không phản bội gia đình." />
                        <TextAreaGroup label="Hard Limits" value={data.hardLimits || ''} onChange={v => onChange('hardLimits', v)} height="h-16" description="Không bao giờ làm gì? VD: Không giết trẻ con, không quỳ lạy." />
                        <TextAreaGroup label="Sự kiện góc (Backstory Anchor)" value={data.definingEvents || ''} onChange={v => onChange('definingEvents', v)} height="h-24" description="1-2 sự kiện trong quá khứ định hình con người hiện tại (Why they are who they are)." />
                        <TextAreaGroup label="Tiểu sử" value={data.background || ''} onChange={v => onChange('background', v)} height="h-24" description="Lịch sử quá khứ của nhân vật." />
                     </div>
                </div>
            </div>

            {/* Soft Core */}
            <div className="border border-blue-500/30 bg-blue-500/5 rounded-xl p-4">
                 <div className="flex items-center gap-2 mb-3 text-blue-600 dark:text-blue-400">
                    <Activity size={16} />
                    <h4 className="font-bold uppercase tracking-widest text-sm">Phần Mềm (Internal & Skills)</h4>
                </div>
                <p className="text-[11px] text-stone-600 dark:text-slate-400 mb-4 font-mono">Thay đổi theo ngữ cảnh, mối quan hệ, arc câu chuyện.</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <TextAreaGroup label="Trạng thái nội tâm" value={data.currentMood || ''} onChange={v => onChange('currentMood', v)} height="h-20" description="Mood hiện tại & trigger làm thay đổi nó." />
                        <TextAreaGroup label="Relationship Tags" value={data.relationshipTags || ''} onChange={v => onChange('relationshipTags', v)} height="h-24" description="Mức độ tin tưởng, cách ứng xử với các nhóm (Người lạ, Đồng minh, Kẻ thù)." />
                    </div>
                    <div className="space-y-2">
                        <TextAreaGroup label="Điểm mạnh (Strengths)" value={data.strengths || ''} onChange={v => onChange('strengths', v)} height="h-20" description="Kỹ năng, ưu điểm thực tế." />
                        <TextAreaGroup label="Điểm yếu (Weaknesses)" value={data.weaknesses || ''} onChange={v => onChange('weaknesses', v)} height="h-24" description="Kém gì? Giới hạn là gì? Rất quan trọng để tránh God-Mode." />
                    </div>
                </div>
            </div>

            {/* Meta Core */}
            <div className="border border-purple-500/30 bg-purple-500/5 rounded-xl p-4">
                 <div className="flex items-center gap-2 mb-3 text-purple-600 dark:text-purple-400">
                    <Cpu size={16} />
                    <h4 className="font-bold uppercase tracking-widest text-sm">Phần Meta (AI Roleplay Guidance)</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <TextAreaGroup label="Narrative Role" value={data.narrativeRole || ''} onChange={v => onChange('narrativeRole', v)} height="h-24" description="Protagonist, Antagonist, Wildcard? Muốn gì vs Cần gì." />
                    <TextAreaGroup label="Mâu thuẫn (Contradiction)" value={data.contradictions || ''} onChange={v => onChange('contradictions', v)} height="h-24" description="Mâu thuẫn nội tâm hợp lệ (VD: Tỏ ra lạnh lùng nhưng thật ra sợ bị bỏ rơi)." />
                    <TextAreaGroup label="Chế độ sụp đổ (Failure Mode)" value={data.failureMode || ''} onChange={v => onChange('failureMode', v)} height="h-24" description="Sẽ phản ứng ra sao khi bị dồn vào góc tường, bất lực?" />
                </div>
                <div className="mt-4">
                    <TextAreaGroup label="Câu thoại ví dụ (Example Messages / Dialogue Examples)" value={data.exampleMessages || ''} onChange={v => onChange('exampleMessages', v)} height="h-48" description="Mỗi câu trên một dòng (hoặc cặp {{user}}: / {{char}}:), định hướng cách nhân vật nói chuyện." />
                </div>
            </div>
        </div>
    );
};
