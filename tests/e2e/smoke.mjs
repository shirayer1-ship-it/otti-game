// End-to-end smoke test (Playwright, Chromium).
//   1. start the dev server:  npm run dev
//   2. run:                    npm run e2e            (or: node tests/e2e/smoke.mjs [baseUrl])
// Opens every activity of every station and every finale, reports page/console errors,
// plays a sample of activities to completion through the round engine and checks that
// stars + completion are recorded, and saves screenshots to tests/e2e/out/.
// Uses the dev-only hooks window.__otti (main.tsx) and window.__rounds (minigames/core.tsx).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// playwright: project-local install if present, else the global one
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.argv[2] || 'http://127.0.0.1:5173/';
const OUT = new URL('./out/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const PLAY = ['s1-balloons', 's2-listen', 's3-train', 's4-bubbles', 's5-planets', 's6-shells', 's7-sort', 's8-listen', 's9-picture'];

const seed = (station) => {
  const { store } = window.__otti;
  if (!store.getState().profiles.length) store.createProfile('בודק', 'm', 'cust1', '#5b7cff');
  store.setState((d) => {
    const p = d.profiles[0]; d.activeId = p.id; p.totalStars = 0; p.stars = 0;
    for (let n = 1; n <= 10; n++) { p.stations[n].unlocked = n <= station; p.stations[n].completed = n < station; p.stations[n].done = []; }
  });
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
let errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)); });
await page.goto(BASE);
await page.waitForFunction(() => window.__otti);
const stations = await page.evaluate(async () => (await import('/src/stations/stations.ts')).STATIONS.map((s) => ({ n: s.n, acts: s.activities.map((a) => a.id) })));

let failures = 0;
const report = (name, extra = '') => {
  const ok = errors.length === 0;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' ' + extra : ''}${ok ? '' : '\n     ' + errors.join('\n     ')}`);
  errors = [];
};

async function open(station, activity) {
  // fresh page load per activity: no state leaks between scenes
  await page.goto(BASE);
  await page.waitForFunction(() => window.__otti);
  await page.evaluate(([s, a, f]) => { (0, eval)(f)(s); window.__otti.nav.go('station', { station: s, activity: a }); }, [station, activity, `(${seed})`]);
  await page.waitForTimeout(1500);
  await page.mouse.click(1300, 860); // "let's play" on the activity intro (or skip on the finale intro)
  await page.waitForTimeout(2200);
}

for (const st of stations) {
  for (const act of st.acts) {
    await open(st.n, act);
    await page.screenshot({ path: `${OUT}${act}.png` });
    let extra = '';
    if (PLAY.includes(act)) {
      for (let k = 0; k < 60; k++) {
        const done = await page.evaluate(([s, a]) => window.__otti.store.getState().profiles[0].stations[s].done.includes(a), [st.n, act]);
        if (done) break;
        const r = await page.evaluate(() => window.__rounds && { locked: window.__rounds.locked });
        if (r && !r.locked) await page.evaluate(() => window.__rounds.answer(true, { x: 800, y: 450 }));
        await page.waitForTimeout(r && !r.locked ? 2200 : 400);
      }
      const res = await page.evaluate(([s, a]) => { const p = window.__otti.store.getState().profiles[0]; return { done: p.stations[s].done.includes(a), stars: p.totalStars }; }, [st.n, act]);
      extra = `played: done=${res.done} stars=${res.stars}`;
      if (!res.done || res.stars < 1) errors.push('activity did not complete');
    }
    report(`station ${st.n} / ${act}`, extra);
  }
  await open(st.n, 'finale');
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}finale_${st.n}.png` });
  report(`station ${st.n} / finale`);
}
for (const screen of ['house', 'arcade', 'parents', 'certificate', 'profiles', 'map']) {
  await page.evaluate((sc) => window.__otti.nav.go(sc), screen);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}screen_${screen}.png` });
  report(`screen ${screen}`);
}
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
