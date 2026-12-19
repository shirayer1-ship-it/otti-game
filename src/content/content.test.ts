/**
 * Automatic content checks. Run with `npm test`.
 * These guard the pedagogy rules (no vowel before it is taught, no same-sound distractors)
 * and the integrity of the content bank (unique ids, every referenced asset exists).
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { LETTERS, BASE_LETTERS, SYLLABLE_CONSONANTS, letterById } from './letters';
import { WORDS, wordById } from './words';
import { SYLLABLES } from './syllables';
import { SENTENCES } from './sentences';
import { STORIES, TREASURE_CLUES } from './stories';
import { analyzeVowels, soundGroup, VOWELS, VowelId } from './niqqud';
import { STATIONS } from '../stations/stations';
import { LESSONS } from '../kinder/lessons';
import type { Round, Token } from '../game/types';

const ROOT = resolve(__dirname, '../..');
const PUB = join(ROOT, 'public');
const asset = (p: string) => existsSync(join(PUB, p.replace(/^\.?\//, '')));
const dupes = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);

/** Highest station a text may appear in, by the vowels it uses. */
const stationOf = (text: string) => {
  let s = 1;
  analyzeVowels(text).forEach((v) => { s = Math.max(s, VOWELS[v].station); });
  return s;
};

/** The consonant with its dagesh / shin-sin dot, vowel marks removed (בּ and ב sound different). */
const consonantKey = (t: string) => t.replace(/[\u05B0-\u05BB\u05C7]/g, '').replace(/ו$/, '');

function tokensOf(r: Round): Token[] {
  return [r.target, ...(r.targets ?? []), ...r.options].filter(Boolean);
}

describe('content bank', () => {
  it('has 22 base letters and 5 finals', () => {
    expect(BASE_LETTERS.length).toBe(22);
    expect(LETTERS.length).toBe(27);
  });
  it('ids are unique', () => {
    expect(dupes(LETTERS.map((l) => l.id))).toEqual([]);
    expect(dupes(WORDS.map((w) => w.id))).toEqual([]);
    expect(dupes(SYLLABLES.map((s) => s.id))).toEqual([]);
    expect(dupes(SENTENCES.map((s) => s.id))).toEqual([]);
    expect(dupes(STORIES.map((s) => s.id))).toEqual([]);
    expect(dupes(STATIONS.flatMap((s) => s.activities.map((a) => a.id)))).toEqual([]);
  });
  it('words have text, syllables and a sane station', () => {
    expect(WORDS.length).toBeGreaterThan(300);
    for (const w of WORDS) {
      expect(w.text.length, w.id).toBeGreaterThan(0);
      expect(w.syllables.join(''), w.id).toBe(w.text.replace(/\s/g, ''));
      expect(w.station, w.id).toBeGreaterThanOrEqual(2);
      expect(w.station, w.id).toBeLessThanOrEqual(7);
    }
  });
  it('every word illustration exists', () => {
    const missing = WORDS.filter((w) => w.image && !asset(w.image)).map((w) => w.image);
    expect(missing).toEqual([]);
  });
  it('every syllable consonant produces syllables', () => {
    for (const c of SYLLABLE_CONSONANTS) expect(SYLLABLES.some((s) => s.text.startsWith(c.c)), c.c).toBe(true);
  });
  it('has at least 5 stories, each with pages, images and questions', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(5);
    for (const s of STORIES) {
      expect(s.pages.length, s.id).toBeGreaterThanOrEqual(3);
      expect(s.questions.length, s.id).toBeGreaterThanOrEqual(2);
      for (const p of s.pages) expect(asset(p.image), p.image).toBe(true);
      for (const q of s.questions) expect(new Set(q.options).size, q.q).toBe(q.options.length);
    }
  });
  it('treasure clues have their answer among the options, and pictures exist', () => {
    for (const c of TREASURE_CLUES) {
      expect(c.options).toContain(c.answer);
      // 'chest' falls back to the chest prop in Finales.tsx
      for (const o of c.options) expect(asset(`assets/words/w_${o}.webp`) || (o === 'chest' && asset('assets/props/chest.webp')), o).toBe(true);
    }
  });
});

describe('stations', () => {
  it('there are 10 stations, each with activities, a challenge and assets', () => {
    expect(STATIONS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const s of STATIONS) {
      expect(asset(s.bg), s.bg).toBe(true);
      expect(asset(s.landmark), s.landmark).toBe(true);
      expect(s.activities.length, `station ${s.n}`).toBeGreaterThanOrEqual(3);
      expect(s.activities.some((a) => a.challenge), `station ${s.n} challenge`).toBe(true);
      for (const a of s.activities) expect(asset(a.icon), a.icon).toBe(true);
    }
  });

  // Generators are random: sample each one several times.
  for (const st of STATIONS) {
    for (const act of st.activities) {
      if (!act.rounds) continue;
      it(`${act.id}: generates rounds that only use vowels taught by station ${st.n}`, () => {
        for (let k = 0; k < 8; k++) {
          const rounds = act.rounds!(undefined);
          expect(rounds.length, act.id).toBeGreaterThan(0);
          for (const r of rounds) {
            expect(r.target, r.id).toBeTruthy();
            expect(r.prompt.length, r.id).toBeGreaterThan(0);
            for (const t of tokensOf(r)) {
              // mark tokens show a vowel on purpose (the vowel being taught)
              // pictures are heard, not read; mark-name labels are spoken by the narrator
              if (t.kind === 'mark' || t.kind === 'picture' || t.meta?.label) continue;
              expect(stationOf(t.text), `${act.id} "${t.text}"`).toBeLessThanOrEqual(Math.max(st.n, 2));
              if (t.image) expect(asset(t.image), t.image).toBe(true);
            }
          }
        }
      });

      it(`${act.id}: never asks to tell same-sound vowels apart`, () => {
        for (let k = 0; k < 8; k++) {
          for (const r of act.rounds!(undefined)) {
            const kind = r.target.kind;
            if (kind !== 'syllable' && kind !== 'mark') continue;
            if (r.data?.visual || r.data?.heal) continue; // visual-only / accepts both
            const tv = [...analyzeVowels(r.target.text)];
            if (tv.length !== 1) continue;
            const group = soundGroup(tv[0] as VowelId);
            if (group.length < 2) continue;
            for (const o of r.options) {
              if (o.id === r.target.id) continue;
              const ov = [...analyzeVowels(o.text)];
              const sameSound = ov.length === 1 && group.includes(ov[0] as VowelId) && ov[0] !== tv[0];
              const sameLetter = consonantKey(o.text) === consonantKey(r.target.text);
              expect(sameSound && sameLetter, `${act.id}: ${r.target.text} vs ${o.text}`).toBe(false);
            }
          }
        }
      });
    }
  }
});

describe('world 0 (kindergarten) lessons', () => {
  it('every lesson word exists, is illustrated and starts (or does not start) with the letter', () => {
    for (const lesson of Object.values(LESSONS)) {
      const ch = letterById(lesson.letter).char;
      for (const id of [...lesson.words, ...lesson.others, ...lesson.mnemonic.foods]) {
        const w = wordById(id);
        expect(w, id).toBeTruthy();
        expect(w!.image && asset(w!.image), id).toBeTruthy();
      }
      for (const id of lesson.words) expect(wordById(id)!.plain[0], id).toBe(ch);
      for (const id of lesson.others) expect(wordById(id)!.plain[0], id).not.toBe(ch);
      expect(lesson.words.length).toBeGreaterThanOrEqual(6);
      expect(lesson.others.length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('source references', () => {
  it('every literal asset path in the source exists', () => {
    const files: string[] = [];
    const walk = (d: string) => readdirSync(d).forEach((f) => {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f) && !f.endsWith('.test.ts')) files.push(p);
    });
    walk(join(ROOT, 'src'));
    const missing: string[] = [];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/['"`](assets\/[a-z0-9_./-]+\.(?:webp|png|jpg))['"`]/gi)) if (!asset(m[1])) missing.push(`${f}: ${m[1]}`);
      for (const m of src.matchAll(/\bW\('([a-z0-9_]+)'\)/g)) if (!asset(`assets/words/w_${m[1]}.webp`)) missing.push(`${f}: W(${m[1]})`);
    }
    expect(missing).toEqual([]);
  });
});
