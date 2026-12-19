/** Everything the narrator may say (for pre-recording / generation). See tools/gen_narration.py */
import { PHRASES, audioText } from './phrases';
import { UI, startHereLine } from './uiLines';
import { LETTERS } from './letters';
import { SYLLABLES } from './syllables';
import { WORDS } from './words';
import { SENTENCES, sentenceWords } from './sentences';
import { STORIES, TREASURE_CLUES } from './stories';
import { VOWELS } from './niqqud';
import { INSTR } from '../learning/generators';
import { STATIONS } from '../stations/stations';
import { LESSONS, K } from '../kinder/lessons';
import { LETTER_AIDS, aidLines } from '../kinder/letterAids';
import { NUM_NAMES, GAN_WORDS } from '../gan/content';

export interface NarrationItem { text: string; kind: string }

export function allNarration(): NarrationItem[] {
  const out: NarrationItem[] = [];
  const add = (text: string, kind: string) => { const t = audioText(text); if (t) out.push({ text: t, kind }); };
  const addLine = (l: any, kind: string) => (typeof l === 'string' ? add(l, kind) : (add(l.m, kind), add(l.f, kind)));
  Object.values(PHRASES).forEach((v) => (Array.isArray(v) ? v.forEach((l) => addLine(l, 'otti')) : addLine(v, 'otti')));
  Object.values(UI).forEach((t) => add(t, 'ui'));
  Object.values(INSTR).forEach((t) => add(t, 'instruction'));
  STATIONS.forEach((s) => {
    add(s.title, 'station'); add(s.world, 'station'); if (s.n > 1) add(startHereLine(s.world), 'ui'); s.intro.forEach((t) => add(t, 'station')); add(s.finaleIntro, 'station'); add(s.reward.medalName, 'station');
    s.activities.forEach((a) => { add(a.intro, 'activity'); add(a.title, 'activity'); (a.props?.words ?? []).forEach((w: string) => add(w, 'word')); });
  });
  // world 0 (kindergarten)
  Object.values(K).forEach((t) => add(t, 'kinder'));
  Object.values(LESSONS).forEach((l) => {
    l.mnemonic.story.forEach((t) => add(t, 'kinder')); add(l.mnemonic.yum, 'kinder'); add(l.mnemonic.closing, 'kinder');
    add(`${K.notThis}-${l.sound}`, 'kinder');
  });
  Object.values(LETTER_AIDS).forEach((a) => aidLines(a).forEach((t) => add(t, 'kinder')));
  NUM_NAMES.forEach((t) => add(t, 'number'));
  GAN_WORDS.forEach((w) => add(w.text, 'word'));
  Object.values(VOWELS).forEach((v) => add(v.name, 'vowel'));
  LETTERS.forEach((l) => add(l.name, 'letter'));
  SYLLABLES.forEach((s) => add(s.text, 'syllable'));
  WORDS.forEach((w) => { add(w.text, 'word'); w.syllables.forEach((s) => add(s, 'syllable')); });
  SENTENCES.forEach((s) => { add(s.text, 'sentence'); sentenceWords(s.text).forEach((w) => add(w.replace(/[.,!?"]/g, ''), 'word')); });
  STORIES.forEach((s) => {
    add(s.title, 'story');
    s.pages.forEach((p) => { add(p.text, 'story'); p.text.split(/\s+/).forEach((w) => add(w.replace(/[.,!?"–:]/g, ''), 'word')); });
    s.questions.forEach((q) => { add(q.q, 'question'); q.options.forEach((o) => add(o, 'answer')); });
  });
  TREASURE_CLUES.forEach((c) => add(c.text, 'clue'));
  const seen = new Set<string>();
  return out.filter((x) => (seen.has(x.text) ? false : (seen.add(x.text), true)));
}
