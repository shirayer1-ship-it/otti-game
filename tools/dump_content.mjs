// Loads the TypeScript content modules through Vite and writes tools/.content.json
// (story prompts + the full narration list). Usage: node tools/dump_content.mjs
import { createServer } from 'vite';
import fs from 'node:fs';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const n = await server.ssrLoadModule('/src/content/narration.ts');
  const s = await server.ssrLoadModule('/src/content/stories.ts');
  const items = n.allNarration();
  fs.writeFileSync('tools/.content.json', JSON.stringify({ narration: items, stories: s.STORIES.map((x) => ({ id: x.id, prompts: x.prompts })) }, null, 1));
  console.log('narration items:', items.length);
} finally { await server.close(); }
