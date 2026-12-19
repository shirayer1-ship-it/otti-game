import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { LETTER_LESSONS, GAN_WORDS, canPlaySounds } from './content';
import { WORDS, wordById } from '../content/words';

const pub = (p: string) => existsSync(resolve(__dirname, '../../public', p));

describe('הגן של אותי – letter lessons', () => {
  it('every lesson word exists and has its picture', () => {
    for (const l of LETTER_LESSONS) for (const id of [...l.words, ...l.others]) {
      const w = wordById(id);
      expect(w, id).toBeTruthy();
      expect(w!.image && pub(w!.image), id).toBeTruthy();
    }
  });
  it('ה, ו and ט have the sound games, with shira\'s words first', () => {
    for (const ch of 'הוט') {
      const l = LETTER_LESSONS.find((x) => x.char === ch)!;
      expect(canPlaySounds(l), ch).toBe(true);
      expect(l.words.length, ch).toBeGreaterThanOrEqual(4);
      const mine = GAN_WORDS.filter((w) => w.plain[0] === ch).map((w) => w.id);
      expect(l.words.slice(0, mine.length)).toEqual(mine);
    }
  });
  it('kindergarten-only words stay out of the reading journey', () => {
    for (const w of GAN_WORDS) expect(WORDS.includes(w)).toBe(false);
  });
});
