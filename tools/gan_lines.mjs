// Collects the texts the kindergarten app speaks (static), writes tools/.gan_lines.json
import { createServer } from 'vite';
import fs from 'node:fs';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const out = new Set();
const add = (t) => { if (typeof t === 'string' && /[\u05d0-\u05ea]/.test(t)) out.add(t); };
const deep = (v, depth = 0) => { if (depth > 6 || v == null) return; if (typeof v === 'string') add(v); else if (Array.isArray(v)) v.forEach((x) => deep(x, depth + 1)); else if (typeof v === 'object') Object.values(v).forEach((x) => deep(x, depth + 1)); };
try {
  const L = await server.ssrLoadModule('/src/kinder/lessons.ts');
  const C = await server.ssrLoadModule('/src/gan/content.ts');
  const G = await server.ssrLoadModule('/src/gan/GanApp.tsx');
  deep(L.K);
  Object.values(G.GL).forEach(deep);
  for (const l of [...C.LETTER_LESSONS, ...C.FINAL_LESSONS]) {
    add(l.name); add(l.sound); deep(l.mnemonic);
    add(`${L.K.notThis}-${l.sound}`);
    for (const a of C.letterActivities(l)) { add(a.intro); try { const rs = a.rounds?.({ mastery: {}, history: [] }) ?? []; for (const r of rs) { deep(r.prompt); for (const o of [r.target, ...(r.options||[])]) if (o && o.kind !== 'picture') add(o.say ?? o.text); else if (o) add(o.say); } } catch (e) { console.error('rounds', a.id, e.message); } }
  }
  for (let n = 1; n <= 20; n++) for (const a of C.numberActivities(n)) { add(a.intro); try { for (const r of a.rounds?.({}) ?? []) deep(r.prompt); } catch {} }
  for (const a of C.MATH_ACTIVITIES) { add(a.intro); for (const r of a.rounds?.({}) ?? []) deep(r.prompt); }
  C.NUM_NAMES.forEach(add);
  fs.writeFileSync('tools/.gan_lines.json', JSON.stringify([...out], null, 1));
  console.log('lines', out.size);
} finally { await server.close(); }
