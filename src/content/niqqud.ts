/**
 * Hebrew nikud (vowel-point) model and automatic analysis.
 * Every word/sentence in the content bank is analysed with `analyzeVowels`, so the game can
 * decide automatically in which station it may appear (see `stationForVowels`).
 */

export type VowelId =
  | 'kamatz' | 'patach' | 'shva' | 'hiriq' | 'holam' | 'shuruk' | 'kubutz' | 'segol' | 'tsere' | 'hataf';

export const MARK = {
  SHVA: 'ְ', HATAF_SEGOL: 'ֱ', HATAF_PATACH: 'ֲ', HATAF_KAMATZ: 'ֳ',
  HIRIQ: 'ִ', TSERE: 'ֵ', SEGOL: 'ֶ', PATACH: 'ַ', KAMATZ: 'ָ',
  HOLAM: 'ֹ', HOLAM_VAV: 'ֺ', KUBUTZ: 'ֻ', DAGESH: 'ּ', METEG: 'ֽ',
  SHIN_DOT: 'ׁ', SIN_DOT: 'ׂ', KAMATZ_KATAN: 'ׇ',
} as const;

export interface VowelInfo {
  id: VowelId;
  name: string;          // display name with nikud
  plainName: string;
  mark: string;          // how it is shown on a dotted circle
  sound: string;         // the vowel sound (Latin hint, for parents)
  station: number;       // station that teaches it
  color: string;         // accent colour used in teaching scenes (never the only cue)
}

export const VOWELS: Record<VowelId, VowelInfo> = {
  kamatz: { id: 'kamatz', name: 'קָמַץ', plainName: 'קמץ', mark: MARK.KAMATZ, sound: 'a', station: 2, color: '#ff8a3d' },
  patach: { id: 'patach', name: 'פַּתַח', plainName: 'פתח', mark: MARK.PATACH, sound: 'a', station: 2, color: '#ffb02e' },
  shva: { id: 'shva', name: 'שְׁוָא', plainName: 'שווא', mark: MARK.SHVA, sound: 'e / -', station: 3, color: '#3fb8c9' },
  hiriq: { id: 'hiriq', name: 'חִירִיק', plainName: 'חיריק', mark: MARK.HIRIQ, sound: 'i', station: 4, color: '#e25bb4' },
  holam: { id: 'holam', name: 'חוֹלָם', plainName: 'חולם', mark: MARK.HOLAM, sound: 'o', station: 5, color: '#5b7cff' },
  shuruk: { id: 'shuruk', name: 'שׁוּרוּק', plainName: 'שורוק', mark: 'וּ', sound: 'u', station: 6, color: '#2fbf71' },
  kubutz: { id: 'kubutz', name: 'קֻבּוּץ', plainName: 'קובוץ', mark: MARK.KUBUTZ, sound: 'u', station: 6, color: '#18a39a' },
  segol: { id: 'segol', name: 'סֶגּוֹל', plainName: 'סגול', mark: MARK.SEGOL, sound: 'e', station: 7, color: '#9b5de5' },
  tsere: { id: 'tsere', name: 'צֵירֵה', plainName: 'צירה', mark: MARK.TSERE, sound: 'e', station: 7, color: '#c77dff' },
  hataf: { id: 'hataf', name: 'חֲטָף', plainName: 'חטף', mark: MARK.HATAF_PATACH, sound: 'a / e / o', station: 7, color: '#8d99ae' },
};

/** Vowels that sound the same in modern Hebrew. The game never asks a child to tell these apart by ear alone. */
export const SAME_SOUND: VowelId[][] = [['kamatz', 'patach'], ['segol', 'tsere'], ['shuruk', 'kubutz']];
export function soundGroup(v: VowelId): VowelId[] {
  return SAME_SOUND.find((g) => g.includes(v)) ?? [v];
}

const HEB_LETTER = /[א-ת]/;
const VOWEL_MARKS: Record<string, VowelId> = {
  [MARK.SHVA]: 'shva', [MARK.HATAF_SEGOL]: 'hataf', [MARK.HATAF_PATACH]: 'hataf', [MARK.HATAF_KAMATZ]: 'hataf',
  [MARK.HIRIQ]: 'hiriq', [MARK.TSERE]: 'tsere', [MARK.SEGOL]: 'segol', [MARK.PATACH]: 'patach',
  [MARK.KAMATZ]: 'kamatz', [MARK.KAMATZ_KATAN]: 'kamatz', [MARK.HOLAM]: 'holam', [MARK.HOLAM_VAV]: 'holam', [MARK.KUBUTZ]: 'kubutz',
};

export interface Cluster { letter: string; marks: string; text: string }

/** Split nikud text into letter clusters (letter + its marks). Non-letters become their own clusters. */
export function clusters(text: string): Cluster[] {
  const out: Cluster[] = [];
  for (const ch of text) {
    if (HEB_LETTER.test(ch) || !/[֑-ׇ]/.test(ch)) out.push({ letter: ch, marks: '', text: ch });
    else if (out.length) { const c = out[out.length - 1]; c.marks += ch; c.text += ch; }
  }
  return out;
}

const vowelOf = (marks: string): VowelId | null => {
  for (const m of marks) if (VOWEL_MARKS[m]) return VOWEL_MARKS[m];
  return null;
};

/** Returns the set of vowels used in a nikud string (shuruk / holam-male are detected on vav). */
export function analyzeVowels(text: string): Set<VowelId> {
  const res = new Set<VowelId>();
  const cs = clusters(text);
  cs.forEach((c, i) => {
    if (!HEB_LETTER.test(c.letter)) return;
    const prev = cs[i - 1];
    const prevHasVowel = prev && HEB_LETTER.test(prev.letter) && vowelOf(prev.marks) !== null;
    if (c.letter === 'ו') {
      const v = vowelOf(c.marks.replace(MARK.HOLAM, ''));
      if (c.marks.includes(MARK.DAGESH) && !v && !prevHasVowel && prev && HEB_LETTER.test(prev.letter)) { res.add('shuruk'); return; }
      if (c.marks.includes(MARK.DAGESH) && !v && (!prev || !HEB_LETTER.test(prev.letter))) { res.add('shuruk'); return; }
      if (c.marks.includes(MARK.HOLAM) && !v) { res.add('holam'); return; }
    }
    const v = vowelOf(c.marks);
    if (v) res.add(v);
  });
  return res;
}

/** Minimum station in which every vowel of the text has already been taught. */
export function stationForVowels(v: Set<VowelId>): number {
  let s = 2;
  v.forEach((id) => { s = Math.max(s, VOWELS[id].station); });
  return s;
}

export const stripNiqqud = (t: string) => t.replace(/[֑-ׇ]/g, '');
export const hasDagesh = (t: string) => t.includes(MARK.DAGESH);

/** Vowels in order of teaching — used by parents' dashboard and adaptive engine. */
export const VOWEL_ORDER: VowelId[] = ['kamatz', 'patach', 'shva', 'hiriq', 'holam', 'shuruk', 'kubutz', 'segol', 'tsere'];
