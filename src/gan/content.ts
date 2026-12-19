/**
 * "הגן של אותי" – content for the kindergarten app.
 *  - Letters: one lesson per letter א–ת, built from the illustrated word bank, plus the five final forms.
 *  - The last station of the letters path is world 1 of the reading journey (shared, same code).
 *  - Numbers: one lesson per number 1–20, and a closing station of addition and subtraction up to 10.
 */
import { BASE_LETTERS, FINAL_LETTERS, Letter, letterById } from '../content/letters';
import { WORDS, Word, parseWords, addExtraWords } from '../content/words';
import ganWordsRaw from './data/words.txt?raw';
import type { ActivityDef, StationDef } from '../stations/stations';
import { STATIONS } from '../stations/stations';
import type { Round, Token } from '../game/types';
import * as G from '../learning/generators';
import { LESSONS, LetterLesson, K } from '../kinder/lessons';
import { LETTER_AIDS } from '../kinder/letterAids';
import { sample, shuffle, pick, randInt } from '../utils/rng';

// ------------------------------------------------------------------ sounds
const NIQQUD = /[\u0591-\u05C7]/g;
const headOf = (w: Word) => (w.text.normalize('NFD').match(/^.[\u0591-\u05C7]*/u)?.[0] ?? '');
/** What a word sounds like at its start, so that same-sounding letters are never offered as distractors. */
export function firstSound(w: Word): string {
  const h = headOf(w), c = h[0], dag = h.includes('\u05BC');
  if ('אעה'.includes(c)) return 'V';
  if (c === 'ט' || c === 'ת') return 't';
  if (c === 'ק' || (c === 'כ' && dag)) return 'k';
  if (c === 'ח' || (c === 'כ' && !dag)) return 'kh';
  if (c === 'ו' || (c === 'ב' && !dag)) return 'v';
  if (c === 'ס' || (c === 'ש' && h.includes('\u05C2'))) return 's';
  if (c === 'פ') return dag ? 'p' : 'f';
  if (c === 'ש') return 'sh';
  return c;
}

/** The isolated sound clip each letter is taught with (all of these are recorded). */
const SOUND: Record<string, string> = {
  alef: 'אַ', bet: 'בְּ', gimel: 'גְּ', dalet: 'דְּ', he: 'הַ', vav: 'וַ', zayin: 'זַ', het: 'חַ', tet: 'טַ', yod: 'יַ',
  kaf: 'כְּ', lamed: 'לְ', mem: 'מְ', nun: 'נְ', samekh: 'סְ', ayin: 'עַ', pe: 'פַּ', tsadi: 'צְ', qof: 'קְ', resh: 'רַ', shin: 'שְׁ', tav: 'תְּ',
};
/** Words added for the kindergarten only (shira's picks for ה, ו, ט): always used for their letter, before the others. */
export const GAN_WORDS: Word[] = parseWords(ganWordsRaw);
addExtraWords(GAN_WORDS);
const illustrated = [...WORDS, ...GAN_WORDS].filter((w) => w.image && w.category !== 'verbs' && !w.needsReview);
const SIMPLE = (w: Word) => w.syllables.length <= 3 && !w.text.includes(' ');

/** Words that start with the letter's taught sound (e.g. בּ, not ב; שׁ, not שׂ). */
function wordsFor(l: Letter): Word[] {
  const chosen = GAN_WORDS.filter((w) => w.plain[0] === l.char);
  const rest = baseWordsFor(l).filter((w) => !chosen.includes(w));
  return [...chosen, ...rest];
}
function baseWordsFor(l: Letter): Word[] {
  const ok = illustrated.filter((w) => w.plain[0] === l.char && SIMPLE(w) && !GAN_WORDS.includes(w));
  const want = { bet: 'ב', kaf: 'k', pe: 'p', shin: 'sh' } as Record<string, string>; // the sound with dagesh / shin dot
  const pool = want[l.id] ? ok.filter((w) => firstSound(w) === want[l.id]) : ok;
  // vowel letters (א ע ה) are taught with the sound "אַ": keep words that start with that sound
  const aSound = (w: Word) => /[\u05B7\u05B8\u05B2]/.test(headOf(w));
  if ('אעה'.includes(l.char)) return pool.filter(aSound).sort((a, b) => a.syllables.length - b.syllables.length);
  // everyday, short words first
  return pool.sort((a, b) => a.syllables.length - b.syllables.length);
}

export interface GanLesson extends LetterLesson { char: string; name: string; final?: boolean; endWords?: string[] }

const MEM = LESSONS.mem;
/** The letter's memory aid (letterAids.ts); `yum` stays the generic praise used by the feeding games. */
function aidMnemonic(id: string): LetterLesson['mnemonic'] {
  const a = LETTER_AIDS[id];
  return a ? { name: a.name, story: a.story, yum: K.yumGeneric, foods: [], closing: a.closing } : { name: '', story: [], yum: K.yumGeneric, foods: [], closing: '' };
}
/** Icon for the memory-aid activity: the letter's character. */
const aidIcon = (id: string) => (LETTER_AIDS[id] ? `assets/aids/a_${id}.webp` : W('strawberry'));
export const LETTER_LESSONS: GanLesson[] = BASE_LETTERS.map((l) => {
  if (l.id === 'mem') return { ...MEM, char: l.char, name: l.name };
  const ws = wordsFor(l);
  const snd = new Set(ws.map(firstSound));
  const others = illustrated.filter((w) => SIMPLE(w) && !snd.has(firstSound(w)) && w.plain[0] !== l.char);
  return {
    letter: l.id, char: l.char, name: l.name, sound: SOUND[l.id] ?? l.name,
    words: ws.map((w) => w.id),
    others: sample(others, 14).map((w) => w.id),
    mnemonic: aidMnemonic(l.id),
  };
});
export const FINAL_LESSONS: GanLesson[] = FINAL_LETTERS.map((f) => ({
  letter: f.id, char: f.char, name: f.name, sound: '', final: true, words: [], others: [],
  endWords: illustrated.filter((w) => w.plain.endsWith(f.char) && SIMPLE(w)).slice(0, 3).map((w) => w.id),
  mnemonic: aidMnemonic(f.id),
}));
export const lessonById = (id: string) => [...LETTER_LESSONS, ...FINAL_LESSONS].find((l) => l.letter === id);
export const hasMnemonic = (l: GanLesson) => l.mnemonic.story.length > 0;
export const canPlaySounds = (l: GanLesson) => !l.final && l.words.length >= 3;

// ------------------------------------------------------------------ letter activities
const W = (id: string) => `assets/words/w_${id}.webp`;
const A = (o: ActivityDef) => o;
const iconOf = (l: GanLesson, i: number) => (l.words[i] ? W(l.words[i]) : l.endWords?.[i] ? W(l.endWords[i]) : W('pencil'));

/** Generic "starts with the sound" rounds for any lesson. */
function startsWith(l: GanLesson, n: number): Round[] {
  const yes = shuffle(l.words).slice(0, n).map((id) => G.pictureToken(illustrated.find((w) => w.id === id)!));
  const no = l.others.map((id) => G.pictureToken(illustrated.find((w) => w.id === id)!));
  return yes.map((t, i) => ({ id: `sw${i}`, prompt: [K.whichStarts, l.sound], promptText: `${K.whichStarts} ${l.sound}?`, target: t, options: shuffle([t, ...sample(no, 2)]), skills: ['phon:first:' + l.letter], hint: l.sound }));
}
function yesNo(l: GanLesson, n: number): Round[] {
  const tok = (id: string) => G.pictureToken(illustrated.find((w) => w.id === id)!);
  const yesT: Token = { id: 'yes', kind: 'text', text: K.yes, say: K.yes, meta: { label: true } };
  const noT: Token = { id: 'no', kind: 'text', text: K.no, say: K.no, meta: { label: true } };
  const ys = sample(l.words, Math.min(Math.ceil(n / 2), l.words.length)).map((id) => [tok(id), true] as const);
  const ns = sample(l.others, n - ys.length).map((id) => [tok(id), false] as const);
  return shuffle([...ys, ...ns]).map(([p, y], i) => ({ id: `yn${i}`, prompt: [p.say!, K.doesStart, l.sound], promptText: `${K.doesStart} ${l.sound}?`, target: y ? yesT : noT, options: [yesT, noT], skills: ['phon:first:' + l.letter], data: { picture: p, lesson: l.letter } }));
}
function balloons(l: GanLesson): Round[] {
  const L = letterById(l.letter);
  const base = l.final ? letterById(L.baseOf!) : null;
  return Array.from({ length: 4 }, (_, i) => {
    const others = sample(BASE_LETTERS.filter((x) => x.id !== l.letter && x.id !== base?.id), 2);
    const opts = shuffle([L, ...(base ? [base, others[0]] : others)]).map(G.letterToken);
    return { id: `bl${i}`, prompt: [G.INSTR.popLetter, L.name], target: G.letterToken(L), options: opts, skills: ['letter:' + l.letter] };
  });
}

export function letterActivities(l: GanLesson): ActivityDef[] {
  const L = letterById(l.letter);
  const acts: ActivityDef[] = [
    A({ id: `g-${l.letter}-meet`, engine: 'meet-letter', title: `מַכִּירִים אֶת ${l.name}`, icon: iconOf(l, 0), intro: K.newLetter, props: { lesson: l.letter }, pos: [0, 0] }),
  ];
  if (hasMnemonic(l)) acts.push(A({ id: `g-${l.letter}-yum`, engine: 'mnemonic', title: l.mnemonic.name, icon: aidIcon(l.letter), intro: K.secret, props: { lesson: l.letter }, pos: [0, 0] }));
  acts.push(A({ id: `g-${l.letter}-trace`, engine: 'trace', title: `כּוֹתְבִים ${l.name}`, icon: W('pencil'), intro: K.traceIntro, rounds: () => Array.from({ length: 3 }, (_, i) => ({ id: 'tr' + i, prompt: [G.INSTR.traceLetter], target: G.letterToken(L), options: [G.letterToken(L)], skills: ['letter:' + l.letter] })), pos: [0, 0] }));
  if (canPlaySounds(l)) {
    acts.push(A({ id: `g-${l.letter}-first`, engine: 'starts-with', title: `מָה מַתְחִיל בְּ-${l.sound}?`, icon: iconOf(l, 1), intro: K.listenWell, props: { lesson: l.letter }, rounds: () => startsWith(l, Math.min(5, l.words.length)), pos: [0, 0] }));
    acts.push(A({ id: `g-${l.letter}-yesno`, engine: 'yes-no', title: 'כֵּן אוֹ לֹא?', icon: iconOf(l, 2), intro: K.yesNoIntro, props: { lesson: l.letter }, rounds: () => yesNo(l, 6), pos: [0, 0] }));
  }
  acts.push(A({ id: `g-${l.letter}-pop`, engine: 'pop', skin: 'balloon', title: `בָּלוֹנֵי ${l.name}`, icon: 'assets/decor/d_balloons.webp', intro: K.popIntro, rounds: () => balloons(l), challenge: true, pos: [0, 0] }));
  if (canPlaySounds(l) && l.words.length >= 4) acts.push(A({ id: `g-${l.letter}-feast`, engine: 'feast', title: K.feastTitle, icon: 'assets/props/chest.webp', intro: K.feastIntro, props: { lesson: l.letter }, pos: [0, 0] }));
  return acts;
}

/** A StationDef wrapper so the shared engines get the context they expect. */
export const ganStation = (title: string, bg: string): StationDef => ({
  n: 0, title, world: 'הַגַּן שֶׁל אוֹתִי', bg, mood: 'letters', color: '#2ccfc4', ambient: 'sparkles', landmark: 'assets/decor/d_toybox.webp',
  focus: [], intro: [], activities: [], finale: 'feast', finaleIntro: '', reward: { medal: '', medalName: '', items: [], sticker: '' },
});

/** The shared last station of the letters path: world 1 of the reading journey. */
export const WORLD1 = STATIONS.find((s) => s.n === 1)!;

// ------------------------------------------------------------------ numbers
export const NUM_NAMES = ['', 'אַחַת', 'שְׁתַּיִם', 'שָׁלֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה', 'תֵּשַׁע', 'עֶשֶׂר',
  'אַחַת עֶשְׂרֵה', 'שְׁתֵּים עֶשְׂרֵה', 'שְׁלֹשׁ עֶשְׂרֵה', 'אַרְבַּע עֶשְׂרֵה', 'חֲמֵשׁ עֶשְׂרֵה', 'שֵׁשׁ עֶשְׂרֵה', 'שְׁבַע עֶשְׂרֵה', 'שְׁמוֹנֶה עֶשְׂרֵה', 'תְּשַׁע עֶשְׂרֵה', 'עֶשְׂרִים'];
/** Things to count (illustrated, friendly). */
export const COUNTABLES = ['apple', 'star', 'ball', 'fish', 'balloon', 'strawberry', 'flower', 'butterfly', 'car', 'banana', 'bee', 'cake'];
export const countImg = (id: string) => `assets/words/w_${id}.webp`;

/** Stroke guides for the digits 0–9, in a 100×100 box (y down), written the usual way. */
export const DIGIT_STROKES: Record<string, number[][][]> = {
  '0': [[[50, 10], [30, 18], [22, 50], [30, 82], [50, 90], [70, 82], [78, 50], [70, 18], [50, 10]]],
  '1': [[[34, 30], [56, 12], [56, 90]]],
  '2': [[[26, 30], [36, 15], [55, 10], [72, 18], [76, 35], [66, 52], [26, 88], [78, 88]]],
  '3': [[[26, 18], [50, 10], [72, 20], [72, 38], [50, 48]], [[50, 48], [74, 58], [76, 78], [52, 90], [26, 82]]],
  '4': [[[62, 10], [22, 64], [80, 64]], [[62, 36], [62, 92]]],
  '5': [[[74, 12], [32, 12], [28, 45]], [[28, 45], [55, 40], [74, 54], [74, 76], [55, 90], [26, 84]]],
  '6': [[[70, 14], [46, 14], [28, 40], [25, 70], [40, 90], [62, 88], [74, 70], [64, 52], [42, 50], [27, 62]]],
  '7': [[[24, 12], [78, 12], [42, 90]]],
  '8': [[[50, 48], [30, 34], [33, 16], [50, 10], [68, 16], [70, 34], [50, 48], [28, 62], [31, 84], [50, 92], [70, 84], [72, 62], [50, 48]]],
  '9': [[[72, 38], [60, 50], [38, 50], [26, 34], [35, 14], [56, 10], [72, 24], [72, 52], [66, 78], [46, 92], [28, 86]]],
};
export const numToken = (n: number): Token => ({ id: 'N' + n, kind: 'text', text: String(n), say: NUM_NAMES[n], skill: 'num:' + n, meta: { num: n, label: true } });

function countRounds(n: number): Round[] {
  // the station's number twice, plus two other amounts close to it (so number 1 also asks about 2 and 3)
  const others = shuffle([n - 2, n - 1, n + 1, n + 2].filter((x) => x >= 1 && x <= 20 && x !== n)).slice(0, 2);
  const targets = shuffle([n, n, ...others]);
  return targets.map((t, i) => {
    const near = shuffle([t - 1, t + 1, t + 2, t - 2].filter((x) => x >= 1 && x <= 20 && x !== t)).slice(0, 2);
    return { id: 'ct' + i, prompt: [K.howMany], promptText: K.howMany, target: numToken(t), options: shuffle([t, ...near]).map(numToken), skills: ['num:' + t], data: { count: t, item: pick(COUNTABLES) } };
  });
}
function numBalloons(n: number): Round[] {
  return Array.from({ length: 4 }, (_, i) => {
    const others = sample([...Array(20)].map((_, k) => k + 1).filter((x) => x !== n && Math.abs(x - n) <= 6), 2);
    return { id: 'nb' + i, prompt: [K.popNumber, NUM_NAMES[n]], promptText: `${K.popNumber} ${n}`, target: numToken(n), options: shuffle([n, ...others]).map(numToken), skills: ['num:' + n] };
  });
}
function numTrace(n: number): Round[] {
  if (n > 9) return [];
  return Array.from({ length: 3 }, (_, i) => ({ id: 'nt' + i, prompt: [K.traceNumber], target: { ...numToken(n), meta: { ...numToken(n).meta, strokes: DIGIT_STROKES[String(n)] } }, options: [], skills: ['num:' + n] }));
}

export function numberActivities(n: number): ActivityDef[] {
  const item = COUNTABLES[(n - 1) % COUNTABLES.length];
  const acts: ActivityDef[] = [
    A({ id: `g-n${n}-meet`, engine: 'meet-number', title: `מַכִּירִים אֶת ${n}`, icon: countImg(item), intro: K.newNumber, props: { n, item }, pos: [0, 0] }),
    A({ id: `g-n${n}-count`, engine: 'count', title: 'כַּמָּה יֵשׁ?', icon: countImg(COUNTABLES[n % COUNTABLES.length]), intro: K.countIntro, rounds: () => countRounds(n), pos: [0, 0] }),
  ];
  if (n <= 9) acts.push(A({ id: `g-n${n}-trace`, engine: 'trace', title: `כּוֹתְבִים ${n}`, icon: W('pencil'), intro: K.traceNumIntro, rounds: () => numTrace(n), pos: [0, 0] }));
  acts.push(A({ id: `g-n${n}-pop`, engine: 'pop', skin: 'balloon', title: `בָּלוֹנֵי ${n}`, icon: 'assets/decor/d_balloons.webp', intro: K.popNumIntro, rounds: () => numBalloons(n), challenge: true, pos: [0, 0] }));
  return acts;
}

/** Closing numbers station: addition and subtraction up to 10, with pictures. */
export function mathRounds(count: number, kind: 'add' | 'sub' | 'mix'): Round[] {
  const out: Round[] = [];
  for (let i = 0; i < count; i++) {
    const plus = kind === 'add' || (kind === 'mix' && i % 2 === 0);
    let a: number, b: number, ans: number;
    if (plus) { a = randInt(1, 6); b = randInt(1, Math.min(4, 10 - a)); ans = a + b; }
    else { a = randInt(3, 10); b = randInt(1, Math.min(4, a - 1)); ans = a - b; }
    const near = shuffle([ans - 1, ans + 1, ans + 2, ans - 2].filter((x) => x >= 1 && x <= 10 && x !== ans)).slice(0, 2);
    const say = [NUM_NAMES[a], plus ? K.plus : K.minus, NUM_NAMES[b], K.equalsQ];
    out.push({ id: 'm' + i, prompt: say, promptText: `\u2066${a} ${plus ? '+' : '−'} ${b} = ?\u2069`, target: numToken(ans), options: shuffle([ans, ...near]).map(numToken), skills: [plus ? 'math:add' : 'math:sub'], data: { a, b, plus, item: pick(COUNTABLES) } });
  }
  return out;
}
export const MATH_ACTIVITIES: ActivityDef[] = [
  A({ id: 'g-math-add', engine: 'math', title: 'חִבּוּר', icon: countImg('apple'), intro: K.addIntro, rounds: () => mathRounds(5, 'add'), pos: [0, 0] }),
  A({ id: 'g-math-sub', engine: 'math', title: 'חִסּוּר', icon: countImg('balloon'), intro: K.subIntro, rounds: () => mathRounds(5, 'sub'), pos: [0, 0] }),
  A({ id: 'g-math-mix', engine: 'math', title: 'תַּרְגִּיל מְסַכֵּם', icon: 'assets/props/trophy.webp', intro: K.mixIntro, rounds: () => mathRounds(8, 'mix'), challenge: true, pos: [0, 0] }),
];

export const stripNiqqud = (t: string) => t.replace(NIQQUD, '');
