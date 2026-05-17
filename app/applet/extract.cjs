const fs = require('fs');

try {
  // Read transcript.jsonl
  const logContent = fs.readFileSync('/.gemini/antigravity/brain/794a3aeb-f1e3-4932-a0c5-82634f466aa2/.system_generated/logs/transcript.jsonl', 'utf8');
  const lines = logContent.split('\n');
  
  // Find the last user message
  let lastUserMessage = '';
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].trim()) continue;
    try {
      const entry = JSON.parse(lines[i]);
      if (entry.Role === 'USER') {
        const parts = entry.Content;
        // find text part
        if (Array.isArray(parts)) {
          lastUserMessage = parts.map(p => p.Text || '').join('\n');
        } else {
          lastUserMessage = typeof parts === 'string' ? parts : JSON.stringify(parts);
        }
        break; // found the latest user message
      }
    } catch(e) {}
  }
  
  // Actually we need the user message containing the JSON. Let's scan all user messages
  // and find the one that has the JSON.
  let jsonStr = '';
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    try {
      const entry = JSON.parse(lines[i]);
      if (entry.Role === 'USER') {
        let text = '';
        if (Array.isArray(entry.Content)) {
          text = entry.Content.map(p => p.Text || '').join('\n');
        }
        
        const idx = text.indexOf('{"temperature":');
        if (idx !== -1) {
          jsonStr = text.substring(idx);
          const endIdx = jsonStr.lastIndexOf('}');
          if (endIdx !== -1) {
            jsonStr = jsonStr.substring(0, endIdx + 1);
          }
        }
      }
    } catch(e) {}
  }
  
  if (jsonStr) {
    fs.writeFileSync('/tmp/tawa_preset_extracted.json', jsonStr);
    console.log("SUCCESS: Extracted to /tmp/tawa_preset_extracted.json");
  } else {
    console.log("FAIL: JSON not found");
  }
} catch (e) {
  console.log("Error:", e.message);
}
