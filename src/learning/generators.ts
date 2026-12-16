/**
 * Round generators: turn the content bank into playable rounds, choosing targets adaptively.
 * All instruction fragments live in INSTR so the narration tool can pre-record them.
 */
import { BASE_LETTERS, LETTERS, LOOKALIKES, FINAL_LETTERS, Letter, letterById } from '../content/letters';
import { SYLLABLES, Syllable } from '../content/syllables';
import { WORDS, Word, wordById, wordsForStation } from '../content/words';
import { SENTENCES, Sentence, sentenceWords } from '../content/sentences';
import { VOWELS, VowelId, soundGroup, clusters, analyzeVowels } from '../content/niqqud';
import type { Round, Token } from '../game/types';
import type { Profile } from '../progress/store';
import { practiceWeight, difficultyFor } from './mastery';
import { pick, sample, shuffle, weightedSample } from '../utils/rng';

export const INSTR = {
  findLetter: 'איפה האות',
  popLetter: 'פוצצו את הבלון עם האות',
  letterToPicture: 'גררו את האות אל התמונה שמתחילה בה',
  pictureStartsWith: 'באיזו אות מתחילה המילה',
  hiddenLetter: 'האות מתחבאת! מצאו את האות',
  traceLetter: 'ציירו את האות עם האצבע. מתחילים בנקודה הירוקה',
  memory: 'מצאו זוגות! הפכו שני קלפים',
  trainMissing: 'איזו אות חסרה ברכבת?',
  treasureLetters: 'אספו את כל האותיות לתיבת האוצר!',
  healLetter: 'תנו לאות את הניקוד הנכון. גררו את הסימן אל האות',
  whichSyllable: 'הקשיבו. איזו הברה שמעתם?',
  feedMonster: 'המפלצת רעבה! תנו לה את ההברה',
  buildWord: 'בנו את המילה',
  wordToPicture: 'איזו מילה מתאימה לתמונה?',
  pictureToWord: 'איזו תמונה מתאימה למילה?',
  findMark: 'מצאו את ההברה עם',
  sameSoundNote: 'שני הסימנים האלה נשמעים אותו דבר. הסתכלו על הצורה!',
  readWord: 'קראו את המילה',
  findWord: 'מצאו את המילה',
  missingLetter: 'איזו אות חסרה במילה?',
  missingMark: 'איזה ניקוד חסר כאן?',
  sortBy: 'מיינו את המילים לפי הניקוד',
  catchSyllable: 'תפסו רק את',
  fishWord: 'דוגו את הדג עם המילה',
  flyTo: 'הטיסו את החללית אל',
  jumpTo: 'עזרו לאותי לקפוץ על האבן עם',
  raceLetter: 'כל תשובה נכונה מאיצה את המכונית! לחצו על',
  orderSentence: 'סדרו את המילים למשפט',
  sentenceToScene: 'איזה משפט מתאר את מה שקורה?',
  sceneToSentence: 'קראו את המשפט ובחרו את התמונה המתאימה',
  fillSentence: 'איזו מילה חסרה במשפט?',
  sillyOrNot: 'המשפט הזה הגיוני או מצחיק?',
  command: 'קראו את ההוראה, ואותי יעשה מה שכתוב!',
  mazeGate: 'כדי לפתוח את השער, קראו את המילה',
  holamMaleOrHaser: 'זה חולם מלא או חולם חסר?',
  shvaHeard: 'בשווא הזה שומעים צליל, או שהוא שקט?',
  sentencePicture: 'איזו תמונה מתאימה למשפט?',
  orderStory: 'סדרו את התמונות לפי הסדר בסיפור',
  readAloud: 'קראו את המילה בקול',
};

// ---------- tokens ----------
export const letterToken = (l: Letter): Token => ({ id: 'L' + l.id, kind: 'letter', text: l.char, say: l.name, skill: 'letter:' + l.id, meta: { letter: l.id } });
export const syllableToken = (s: Syllable): Token => ({ id: 'S' + s.id, kind: 'syllable', text: s.text, say: s.text, skill: 'syl:' + s.id, meta: { vowel: s.vowel, letter: s.letter, consonant: s.consonant } });
export const wordToken = (w: Word): Token => ({ id: 'W' + w.id, kind: 'word', text: w.text, say: w.text, image: w.image, skill: 'word:' + w.id, meta: { word: w.id } });
export const pictureToken = (w: Word): Token => ({ id: 'P' + w.id, kind: 'picture', text: w.text, say: w.text, image: w.image, skill: 'word:' + w.id, meta: { word: w.id } });
export const sentenceToken = (s: Sentence): Token => ({ id: 'T' + s.id, kind: 'sentence', text: s.text, say: s.text, skill: 'sentence:' + s.id, meta: { sentence: s.id } });
export const markToken = (v: VowelId): Token => ({ id: 'M' + v, kind: 'mark', text: (v === 'shuruk' ? '' : '◌') + VOWELS[v].mark, say: VOWELS[v].name, skill: 'vowel:' + v, meta: { vowel: v } });

const wordSkills = (w: Word) => ['word:' + w.id, ...w.vowels.map((v) => 'vowel:' + v)];

function adaptive<T>(p: Profile | undefined, items: T[], key: (t: T) => string, n: number): T[] {
  if (!items.length) return [];
  const out: T[] = [];
  while (out.length < n) {
    const take = weightedSample(items, (t) => practiceWeight(p?.mastery[key(t)]), Math.min(n - out.length, items.length));
    out.push(...take);
  }
  return out.slice(0, n);
}

const optCount = (d: number, base = 3) => base + (d - 1);

/** Letters introduced so far in station 1 grow with progress; later stations use all letters. */
export function lettersPool(includeFinals = false) {
  return includeFinals ? LETTERS : BASE_LETTERS;
}

function letterDistractors(target: Letter, n: number, d: number): Letter[] {
  const look = LOOKALIKES.find((g) => g.includes(target.id))?.filter((id) => id !== target.id).map(letterById) ?? [];
  const pool = BASE_LETTERS.filter((l) => l.id !== target.id && !look.includes(l));
  const fromLook = d >= 2 ? sample(look, Math.min(look.length, d - 1)) : [];
  return [...fromLook, ...sample(pool, n - fromLook.length)].slice(0, n);
}

// ---------- station 1: letters ----------
export function letterRounds(p: Profile | undefined, n: number, instr = INSTR.findLetter, pool = BASE_LETTERS): Round[] {
  const d = difficultyFor(p, pool.map((l) => 'letter:' + l.id));
  return adaptive(p, pool, (l) => 'letter:' + l.id, n).map((l, i) => {
    const opts = shuffle([l, ...letterDistractors(l, optCount(d) - 1, d)]).map(letterToken);
    return { id: `lr${i}`, prompt: [instr, l.name], target: letterToken(l), options: opts, skills: ['letter:' + l.id] };
  });
}

export function letterPictureRounds(p: Profile | undefined, n: number): Round[] {
  const cands = BASE_LETTERS.map((l) => ({ l, w: WORDS.find((w) => w.image && w.plain[0] === l.char && w.category !== 'verbs' && w.syllables.length <= 3) }))
    .filter((x) => x.w) as { l: Letter; w: Word }[];
  const d = difficultyFor(p, cands.map((c) => 'letter:' + c.l.id));
  return adaptive(p, cands, (c) => 'letter:' + c.l.id, n).map(({ l, w }, i) => {
    const others = letterDistractors(l, optCount(d) - 1, d);
    return {
      id: `lp${i}`, prompt: [INSTR.pictureStartsWith, w.text], target: letterToken(l),
      options: shuffle([l, ...others]).map(letterToken), skills: ['letter:' + l.id],
      data: { picture: pictureToken(w) },
    };
  });
}

/** Drag-letter-to-picture rounds: several pictures, the child drags a letter to the right one. */
export function letterToPictureRounds(p: Profile | undefined, n: number): Round[] {
  const cands = BASE_LETTERS.map((l) => ({ l, w: WORDS.find((w) => w.image && w.plain[0] === l.char && w.category !== 'verbs') })).filter((x) => x.w) as { l: Letter; w: Word }[];
  return adaptive(p, cands, (c) => 'letter:' + c.l.id, n).map(({ l, w }, i) => {
    const others = sample(cands.filter((c) => c.l.id !== l.id), 2).map((c) => pictureToken(c.w));
    return { id: `ltp${i}`, prompt: [INSTR.letterToPicture], promptText: INSTR.letterToPicture, target: pictureToken(w), options: shuffle([pictureToken(w), ...others]), skills: ['letter:' + l.id], data: { drag: letterToken(l) } };
  });
}

export function finalsMemoryPairs(): [Token, Token][] {
  return sample(FINAL_LETTERS, 3).map((f) => [letterToken(letterById(f.baseOf!)), letterToken(f)] as [Token, Token]);
}

// ---------- syllables ----------
/** Pick syllable options that are distinguishable by ear (never two from the same sound group with the same consonant sound). */
function audibleDistinct(target: Syllable, pool: Syllable[], n: number): Syllable[] {
  const group = soundGroup(target.vowel);
  const soundKey = (s: Syllable) => `${s.consonant.replace('ׁ', '')}|${soundGroup(s.vowel)[0]}`;
  const used = new Set([soundKey(target)]);
  const out: Syllable[] = [];
  // prefer same consonant with a different-sounding vowel, then other consonants
  const sameCons = shuffle(pool.filter((s) => s.consonant === target.consonant && !group.includes(s.vowel)));
  const others = shuffle(pool.filter((s) => s.consonant !== target.consonant));
  for (const s of [...sameCons, ...others]) {
    if (out.length >= n) break;
    const k = soundKey(s);
    if (used.has(k)) continue;
    // avoid letters that sound identical (ב/ו, כ/ח, ט/ת, ק/כּ, ס/שׂ, א/ע) in listening rounds
    const homo = [['ב', 'ו'], ['כ', 'ח'], ['ט', 'תּ'], ['ק', 'כּ'], ['ס', 'שׂ'], ['א', 'ע']];
    const clash = out.concat(target).some((o) => homo.some((h) => h.includes(o.consonant) && h.includes(s.consonant) && soundGroup(o.vowel)[0] === soundGroup(s.vowel)[0]));
    if (clash) continue;
    used.add(k); out.push(s);
  }
  return out;
}

export function syllableListenRounds(p: Profile | undefined, n: number, vowels: VowelId[], review: VowelId[] = [], instr = INSTR.whichSyllable): Round[] {
  const pool = SYLLABLES.filter((s) => [...vowels, ...review].includes(s.vowel) && !['ע', 'ח'].includes(s.consonant));
  const targets = SYLLABLES.filter((s) => vowels.includes(s.vowel) && !['ע', 'ח'].includes(s.consonant));
  const d = difficultyFor(p, vowels.map((v) => 'vowel:' + v));
  return adaptive(p, targets, (s) => 'syl:' + s.id, n).map((s, i) => {
    const opts = shuffle([s, ...audibleDistinct(s, pool, optCount(d) - 1)]).map(syllableToken);
    return { id: `sl${i}`, prompt: [instr, s.text], promptText: instr, target: syllableToken(s), options: opts, skills: ['syl:' + s.id, 'vowel:' + s.vowel] };
  });
}

/** Visual vowel rounds: "find the syllable with KAMATZ" – the answer is chosen by the mark's shape, not by ear. */
export function markFindRounds(p: Profile | undefined, n: number, vowels: VowelId[]): Round[] {
  const out: Round[] = [];
  for (let i = 0; i < n; i++) {
    const v = vowels[i % vowels.length];
    const others = vowels.filter((x) => x !== v);
    const cons = pick(['בּ', 'ל', 'מ', 'שׁ', 'דּ', 'ר', 'נ', 'ס', 'פּ', 'גּ', 'תּ', 'ק']);
    // shva has no stand-alone syllables in the bank (it is taught inside words) – build a visual-only token
    const make = (vv: VowelId): Syllable => SYLLABLES.find((s) => s.consonant === cons && s.vowel === vv && !s.male) || SYLLABLES.find((s) => s.consonant === cons && s.vowel === vv)
      || { id: `${cons}_${vv}`, text: cons + VOWELS[vv].mark, consonant: cons, letter: '', vowel: vv };
    const target = make(v);
    const ds = (others.length ? others : ['hiriq' as VowelId]).map(make).filter(Boolean);
    const fill = sample(SYLLABLES.filter((s) => s.vowel !== v && s.consonant !== cons && vowels.includes(s.vowel)), Math.max(0, 3 - ds.length));
    out.push({
      id: `mf${i}`, prompt: [INSTR.findMark, VOWELS[v].name], target: { ...syllableToken(target), say: v === 'shva' ? VOWELS.shva.name : target.text },
      options: shuffle([target, ...ds, ...fill]).map((s) => ({ ...syllableToken(s), say: s.vowel === 'shva' ? VOWELS.shva.name : s.text })), skills: ['vowel:' + v], data: { mark: markToken(v), visual: true },
    });
  }
  return out;
}

/** Heal rounds: a bare letter + vowel marks to drag onto it (the produced syllable is heard). */
export function healRounds(p: Profile | undefined, n: number, vowels: VowelId[], targetSounds = true): Round[] {
  const cons = adaptive(p, ['בּ', 'ל', 'מ', 'דּ', 'ר', 'נ', 'ס', 'שׁ', 'גּ', 'תּ', 'פּ', 'כּ', 'ז', 'ק'], (c) => 'cons:' + c, n);
  return cons.map((c, i) => {
    const v = vowels[i % vowels.length];
    const syl = SYLLABLES.find((s) => s.consonant === c && s.vowel === v && !s.male) || SYLLABLES.find((s) => s.consonant === c && s.vowel === v)!;
    return {
      id: `h${i}`, prompt: targetSounds ? [INSTR.healLetter, syl.text] : [INSTR.healLetter], promptText: INSTR.healLetter,
      target: markToken(v), options: shuffle(vowels.map(markToken)), skills: ['vowel:' + v, 'syl:' + syl.id],
      data: { consonant: c, syllable: syllableToken(syl) },
    };
  });
}

// ---------- words ----------
export function stationWords(station: number, opts: { withImage?: boolean; focus?: VowelId[]; max?: number } = {}) {
  let ws = wordsForStation(station, { withImage: opts.withImage, maxSyllables: opts.max });
  if (opts.focus) {
    const f = ws.filter((w) => opts.focus!.some((v) => w.vowels.includes(v)));
    if (f.length >= 4) ws = f;
  }
  return ws;
}

function similarWords(target: Word, pool: Word[], n: number): Word[] {
  const others = pool.filter((w) => w.id !== target.id && w.plain !== target.plain);
  const close = others.filter((w) => Math.abs(w.plain.length - target.plain.length) <= 1 && (w.plain[0] === target.plain[0] || w.syllables.length === target.syllables.length));
  return [...sample(close, Math.min(close.length, Math.ceil(n / 2))), ...sample(others, n)].filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i).slice(0, n);
}

export function wordPictureRounds(p: Profile | undefined, n: number, station: number, focus?: VowelId[], mode: 'word-to-picture' | 'picture-to-word' = 'picture-to-word'): Round[] {
  const pool = stationWords(station, { withImage: true, focus, max: station <= 3 ? 3 : 5 });
  const all = stationWords(station, { withImage: true });
  const d = difficultyFor(p, (focus ?? []).map((v) => 'vowel:' + v));
  return adaptive(p, pool, (w) => 'word:' + w.id, n).map((w, i) => {
    const others = similarWords(w, all, optCount(d) - 1);
    const tok = mode === 'picture-to-word' ? wordToken : pictureToken;
    return {
      id: `wp${i}`, prompt: mode === 'picture-to-word' ? [INSTR.wordToPicture] : [INSTR.pictureToWord],
      target: tok(w), options: shuffle([w, ...others]).map(tok), skills: wordSkills(w),
      data: { picture: pictureToken(w), word: wordToken(w) },
    };
  });
}

export function wordListenRounds(p: Profile | undefined, n: number, station: number, focus?: VowelId[], instr = INSTR.findWord): Round[] {
  const pool = stationWords(station, { focus, max: station <= 3 ? 3 : 5 }).filter((w) => w.category !== 'x');
  const all = stationWords(station);
  const d = difficultyFor(p, (focus ?? []).map((v) => 'vowel:' + v));
  return adaptive(p, pool, (w) => 'word:' + w.id, n).map((w, i) => ({
    id: `wl${i}`, prompt: [instr, w.text], promptText: instr, target: wordToken(w),
    options: shuffle([w, ...similarWords(w, all, optCount(d) - 1)]).map(wordToken), skills: wordSkills(w),
  }));
}

/** Build a word from its syllables (plus distractor syllables at higher difficulty). */
export function buildWordRounds(p: Profile | undefined, n: number, station: number, focus?: VowelId[], unit: 'syllable' | 'letter' = 'syllable'): Round[] {
  const pool = stationWords(station, { withImage: true, focus, max: 3 }).filter((w) => w.syllables.length >= 2 || unit === 'letter');
  const d = difficultyFor(p, (focus ?? []).map((v) => 'vowel:' + v));
  return adaptive(p, pool, (w) => 'word:' + w.id, n).map((w, i) => {
    const parts = unit === 'syllable' ? w.syllables : clusters(w.text).filter((c) => /[א-ת]/.test(c.letter)).map((c) => c.text);
    const pieces: Token[] = parts.map((s, j) => ({ id: `p${j}`, kind: 'syllable', text: s, say: s, meta: { index: j } }));
    const extra = d >= 2 ? sample(SYLLABLES.filter((s) => !parts.includes(s.text) && (focus ?? ['kamatz']).includes(s.vowel)), d - 1)
      .map((s, j): Token => ({ id: `x${j}`, kind: 'syllable', text: s.text, say: s.text, meta: { index: -1 } })) : [];
    return {
      id: `bw${i}`, prompt: [INSTR.buildWord, w.text], promptText: INSTR.buildWord, target: wordToken(w), targets: pieces,
      options: shuffle([...pieces, ...extra]), skills: wordSkills(w), data: { picture: pictureToken(w) },
    };
  });
}

/** Missing letter (or missing vowel mark) inside a word. */
export function missingRounds(p: Profile | undefined, n: number, station: number, focus?: VowelId[], what: 'letter' | 'cluster' = 'cluster'): Round[] {
  const pool = stationWords(station, { withImage: true, focus, max: 3 }).filter((w) => w.plain.length >= 2 && !w.text.includes(' '));
  const taught = (s: Syllable) => VOWELS[s.vowel].station <= Math.max(station, 2);
  return adaptive(p, pool, (w) => 'word:' + w.id, n).map((w, i) => {
    const cs = clusters(w.text);
    const idxs = cs.map((c, j) => j).filter((j) => /[א-ת]/.test(cs[j].letter) && (!focus || focus.some((v) => analyzeVowels(cs[j].text + (cs[j + 1]?.letter === 'ו' ? cs[j + 1].text : '')).has(v)) || j === 0));
    const j = pick(idxs.length ? idxs : [0]);
    const answer = what === 'letter' ? cs[j].letter : cs[j].text;
    const wrongPool = what === 'letter'
      ? BASE_LETTERS.map((l) => l.char).filter((c) => c !== answer)
      : SYLLABLES.filter((s) => taught(s) && s.text !== answer && s.text[0] !== cs[j].letter).map((s) => s.text).filter((t) => !t.endsWith('י') && !t.includes('ו'));
    // never offer a wrong option that SOUNDS the same as the answer (e.g. קמץ vs פתח) – the child can't tell them apart by ear
    const ansVowels = [...analyzeVowels(answer)];
    const sameSound = (s: Syllable) => ansVowels.some((v) => soundGroup(v).includes(s.vowel));
    const sameLetterOtherVowel = SYLLABLES.filter((s) => taught(s) && s.text[0] === cs[j].letter && s.text !== answer && !s.male && !sameSound(s)).map((s) => s.text);
    const wrongs = what === 'cluster' ? [...sample(sameLetterOtherVowel, 1), ...sample(wrongPool, 2)].slice(0, 2) : sample(wrongPool, 2);
    const mk = (t: string, k: number): Token => ({ id: `m${k}`, kind: 'syllable', text: t, say: t });
    const masked = cs.map((c, k) => (k === j ? '＿' : c.text)).join('');
    return {
      id: `ms${i}`, prompt: [what === 'letter' ? INSTR.missingLetter : INSTR.missingMark, w.text], promptText: what === 'letter' ? INSTR.missingLetter : INSTR.missingMark,
      target: mk(answer, 0), options: shuffle([mk(answer, 0), ...wrongs.map((t, k) => mk(t, k + 1))]), skills: wordSkills(w),
      data: { masked, word: wordToken(w), picture: pictureToken(w) },
    };
  });
}

/** Sorting rounds: words (or syllables) to drop into two baskets by vowel. */
export function sortRounds(p: Profile | undefined, n: number, a: VowelId, b: VowelId, station: number, unit: 'word' | 'syllable' = 'word'): Round[] {
  const rounds: Round[] = [];
  for (let i = 0; i < n; i++) {
    let items: Token[];
    if (unit === 'syllable') {
      const sa = sample(SYLLABLES.filter((s) => s.vowel === a && !s.male), 3), sb = sample(SYLLABLES.filter((s) => s.vowel === b && !s.male), 3);
      items = shuffle([...sa.map((s) => ({ ...syllableToken(s), meta: { ...syllableToken(s).meta, bin: a } })), ...sb.map((s) => ({ ...syllableToken(s), meta: { ...syllableToken(s).meta, bin: b } }))]);
    } else {
      const wa = sample(stationWords(station, { max: 3 }).filter((w) => w.vowels.includes(a) && !w.vowels.includes(b)), 3);
      const wb = sample(stationWords(station, { max: 3 }).filter((w) => w.vowels.includes(b) && !w.vowels.includes(a)), 3);
      items = shuffle([...wa.map((w) => ({ ...wordToken(w), meta: { word: w.id, bin: a } })), ...wb.map((w) => ({ ...wordToken(w), meta: { word: w.id, bin: b } }))]);
    }
    rounds.push({ id: `so${i}`, prompt: [INSTR.sortBy], target: items[0], targets: items, options: items, skills: ['vowel:' + a, 'vowel:' + b], data: { bins: [markToken(a), markToken(b)], visual: true } });
  }
  return rounds;
}

// ---------- sentences ----------
export function sentencesForStation(station: number) {
  return SENTENCES.filter((s) => s.station <= Math.max(station, 2) && !s.command);
}

export function orderSentenceRounds(p: Profile | undefined, n: number, station: number): Round[] {
  const pool = sentencesForStation(station).filter((s) => sentenceWords(s.text).length >= 2 && sentenceWords(s.text).length <= 5 && !s.silly);
  return adaptive(p, pool, (s) => 'sentence:' + s.id, n).map((s, i) => {
    const words = sentenceWords(s.text);
    const pieces: Token[] = words.map((w, j) => ({ id: `o${j}`, kind: 'text', text: w, say: w.replace(/[.,!?]/g, ''), meta: { index: j } }));
    const pic = s.picture ? wordById(s.picture) : undefined;
    return { id: `os${i}`, prompt: [INSTR.orderSentence], target: sentenceToken(s), targets: pieces, options: shuffle(pieces), skills: ['skill:sentence-order', 'sentence:' + s.id], data: { picture: pic?.image } };
  });
}

export function fillSentenceRounds(p: Profile | undefined, n: number, station: number): Round[] {
  const pool = sentencesForStation(station).filter((s) => !s.silly && sentenceWords(s.text).length >= 3);
  const out: Round[] = [];
  for (const s of adaptive(p, pool, (x) => 'sentence:' + x.id, n * 2)) {
    if (out.length >= n) break;
    const ws = sentenceWords(s.text);
    const cand = ws.map((w, j) => ({ w: w.replace(/[.,!?]/g, ''), j })).filter(({ w }) => WORDS.some((x) => x.text === w || ('ה' + x.text) === w));
    const choice = cand.length ? pick(cand) : { w: ws[ws.length - 1].replace(/[.,!?]/g, ''), j: ws.length - 1 };
    const base = WORDS.find((x) => x.text === choice.w);
    const wrongs = sample(WORDS.filter((x) => x.text !== choice.w && x.category === (base?.category ?? 'animals') && x.station <= Math.max(station, 2)), 2).map((x) => x.text);
    if (wrongs.length < 2) continue;
    const punct = ws[choice.j].match(/[.,!?]$/)?.[0] ?? '';
    const masked = ws.map((w, k) => (k === choice.j ? '＿＿＿' + punct : w)).join(' ');
    const mk = (t: string, k: number): Token => ({ id: `f${k}`, kind: 'word', text: t, say: t });
    out.push({ id: `fs${out.length}`, prompt: [INSTR.fillSentence], target: mk(choice.w, 0), options: shuffle([mk(choice.w, 0), ...wrongs.map((t, k) => mk(t, k + 1))]), skills: ['skill:sentence-fill', 'sentence:' + s.id], data: { masked, sentence: sentenceToken(s) } });
  }
  return out;
}

export function sentencePictureRounds(p: Profile | undefined, n: number, station: number): Round[] {
  const pool = sentencesForStation(station).filter((s) => s.picture && wordById(s.picture)?.image && !s.silly);
  return adaptive(p, pool, (s) => 'sentence:' + s.id, n).map((s, i) => {
    const w = wordById(s.picture!)!;
    const others = sample(WORDS.filter((x) => x.image && x.id !== w.id && x.category !== 'verbs'), 2);
    return { id: `sp${i}`, prompt: [INSTR.sentencePicture], target: pictureToken(w), options: shuffle([w, ...others]).map(pictureToken), skills: ['skill:sentence-picture', 'sentence:' + s.id], data: { sentence: sentenceToken(s) } };
  });
}

/** Animated-scene rounds: one animation, three sentences about the same subject. */
export function sceneRounds(p: Profile | undefined, n: number): Round[] {
  const scene = SENTENCES.filter((s) => s.scene);
  const subjects = [...new Set(scene.map((s) => s.scene!.subj))].filter((sub) => scene.filter((s) => s.scene!.subj === sub).length >= 3);
  return sample(subjects, n).map((sub, i) => {
    const group = sample(scene.filter((s) => s.scene!.subj === sub), 3);
    const target = pick(group);
    return { id: `sc${i}`, prompt: [INSTR.sentenceToScene], target: sentenceToken(target), options: shuffle(group).map(sentenceToken), skills: ['skill:sentence-meaning', 'sentence:' + target.id], data: { scene: target.scene, all: group.map((g) => ({ id: 'T' + g.id, scene: g.scene })) } };
  });
}

export function sillyRounds(p: Profile | undefined, n: number): Round[] {
  const silly = SENTENCES.filter((s) => s.silly), sane = SENTENCES.filter((s) => !s.silly && !s.command && s.station <= 9);
  return shuffle([...sample(silly, Math.ceil(n / 2)), ...sample(sane, Math.floor(n / 2))]).map((s, i) => ({
    id: `si${i}`, prompt: [INSTR.sillyOrNot], target: { id: s.silly ? 'silly' : 'sane', kind: 'text', text: s.silly ? 'מצחיק' : 'הגיוני' },
    options: [{ id: 'sane', kind: 'text', text: 'הגיוני' }, { id: 'silly', kind: 'text', text: 'מצחיק' }], skills: ['skill:sentence-meaning', 'sentence:' + s.id], data: { sentence: sentenceToken(s), scene: s.scene, picture: s.picture ? wordById(s.picture)?.image : undefined },
  }));
}

export function commandRounds(n: number): Round[] {
  const cmds = SENTENCES.filter((s) => s.command);
  return sample(cmds, n).map((s, i) => {
    const others = sample(cmds.filter((c) => c.id !== s.id), 2);
    return { id: `cm${i}`, prompt: [INSTR.command], target: sentenceToken(s), options: shuffle([s, ...others]).map(sentenceToken), skills: ['skill:read-instructions'], data: { command: s.command, all: [s, ...others].map((x) => ({ id: 'T' + x.id, command: x.command })) } };
  });
}

/** Holam male / haser identification (visual). */
export function holamRounds(p: Profile | undefined, n: number): Round[] {
  const holam = WORDS.filter((w) => w.vowels.includes('holam') && w.station <= 5 && w.image);
  return sample(holam, n).map((w, i) => {
    const male = w.text.includes('וֹ');
    return { id: `ho${i}`, prompt: [INSTR.holamMaleOrHaser], target: { id: male ? 'male' : 'haser', kind: 'text', text: male ? 'חוֹלָם מָלֵא' : 'חוֹלָם חָסֵר', meta: { label: true } }, options: [{ id: 'male', kind: 'text', text: 'חוֹלָם מָלֵא', meta: { sample: 'וֹ', label: true } }, { id: 'haser', kind: 'text', text: 'חוֹלָם חָסֵר', meta: { sample: '◌ֹ', label: true } }], skills: ['vowel:holam', 'word:' + w.id], data: { word: wordToken(w), picture: pictureToken(w) } };
  });
}

export function memoryPairsWords(station: number, count: number, focus?: VowelId[]): [Token, Token][] {
  return sample(stationWords(station, { withImage: true, focus, max: 3 }), count).map((w) => [wordToken(w), pictureToken(w)]);
}
export function memoryPairsLetters(count: number): [Token, Token][] {
  const cands = BASE_LETTERS.map((l) => ({ l, w: WORDS.find((w) => w.image && w.plain[0] === l.char && w.category !== 'verbs') })).filter((x) => x.w) as { l: Letter; w: Word }[];
  return sample(cands, count).map(({ l, w }) => [letterToken(l), pictureToken(w)]);
}
export function memoryPairsSyllables(vowels: VowelId[], count: number): [Token, Token][] {
  // pairs of identical syllables (simple matching) – pairs differ in consonant so no two cards sound alike
  const cons = sample(['בּ', 'ל', 'מ', 'דּ', 'ר', 'נ', 'שׁ', 'גּ', 'תּ', 'פּ'], count);
  return cons.map((c, i) => {
    const s = SYLLABLES.find((x) => x.consonant === c && x.vowel === vowels[i % vowels.length] && !x.male) || SYLLABLES.find((x) => x.consonant === c && x.vowel === vowels[i % vowels.length])!;
    return [syllableToken(s), { ...syllableToken(s), id: syllableToken(s).id + 'b' }];
  });
}

export { WORDS, LETTERS, BASE_LETTERS, SYLLABLES };
