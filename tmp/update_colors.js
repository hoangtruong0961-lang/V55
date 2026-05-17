const fs = require('fs');
const file = 'src/components/features/gameplay/components/TawaPresetManager.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/stone-950/g, 'slate-950');
content = content.replace(/stone-900/g, 'slate-900');
content = content.replace(/stone-800/g, 'slate-800');
content = content.replace(/stone-700/g, 'slate-700');
content = content.replace(/stone-600/g, 'slate-600');
content = content.replace(/stone-500/g, 'slate-500');
content = content.replace(/stone-400/g, 'slate-400');
content = content.replace(/stone-300/g, 'slate-300');
content = content.replace(/stone-200/g, 'slate-200');
content = content.replace(/stone-100/g, 'white');
content = content.replace(/pink-600/g, 'mystic-accent');
content = content.replace(/pink-500/g, 'mystic-accent');
content = content.replace(/pink-400/g, 'mystic-accent');
content = content.replace(/pink-900/g, 'slate-700');
// Also maybe add a bit of styling to the modal itself
content = content.replace(/bg-black\/80/, 'bg-slate-950/80 backdrop-blur-sm');

fs.writeFileSync(file, content);
console.log("Replaced colors.");
