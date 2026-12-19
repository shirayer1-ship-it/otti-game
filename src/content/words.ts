import raw from './data/words.txt?raw';
import { analyzeVowels, stationForVowels, stripNiqqud, VowelId, hasDagesh } from './niqqud';

export interface Word {
  id: string;
  text: string;            // with nikud
  plain: string;           // without nikud
  syllables: string[];     // syllable break-down (with nikud)
  vowels: VowelId[];
  station: number;         // first station in which the word may appear freely
  difficulty: 1 | 2 | 3 | 4 | 5;
  category: string;
  en: string;
  image?: string;          // illustration path (public/)
  needsReview: boolean;    // flagged for a reading specialist
  skills: string[];        // skills needed to read it (vowels + special features)
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

export function parseWords(src: string): Word[] {
  const out: Word[] = [];
  const seen = new Set<string>();
  for (const line of src.split('\n')) {
    if (!line.trim() || line.startsWith('#') || !line.includes('|')) continue;
    const [dashed, en, category, flags = ''] = line.split('|').map((s) => s.trim());
    const syllables = dashed.split(/[-\s]/).filter(Boolean);
    const text = dashed.replace(/-/g, '');
    const vowels = analyzeVowels(text);
    const plain = stripNiqqud(text);
    let id = slug(en) || 'w';
    while (seen.has(id)) id += '2';
    seen.add(id);
    const station = stationForVowels(vowels);
    const skills: string[] = [...vowels];
    if (hasDagesh(text)) skills.push('dagesh');
    if (/[ךםןףץ]/.test(plain)) skills.push('final');
    if (/[ׂ]/.test(text)) skills.push('sin');
    const len = syllables.length;
    const difficulty = Math.min(5, Math.max(1, len + (vowels.size > 2 ? 1 : 0) + (text.includes(' ') ? 1 : 0) - 1)) as Word['difficulty'];
    out.push({
      id, text, plain, syllables, vowels: [...vowels], station, difficulty, category, en,
      image: flags.split(/\s+/).includes('*') ? `assets/words/w_${slug(en)}.webp` : undefined,
      needsReview: flags.includes('?'),
      skills,
    });
  }
  return out;
}

export const WORDS: Word[] = parseWords(raw);
/** Extra words a separate product adds for itself (e.g. "הגן של אותי"); never used by the reading journey's games. */
const EXTRA_WORDS: Word[] = [];
export function addExtraWords(ws: Word[]) { for (const w of ws) if (!WORDS.some((x) => x.id === w.id) && !EXTRA_WORDS.some((x) => x.id === w.id)) EXTRA_WORDS.push(w); }
export const wordById = (id: string) => WORDS.find((w) => w.id === id) ?? EXTRA_WORDS.find((w) => w.id === id);
export const wordByText = (t: string) => WORDS.find((w) => w.text === t);

/** Words that can be read with the vowels learned up to (and including) `station`. */
export function wordsForStation(station: number, opts: { withImage?: boolean; maxSyllables?: number; exact?: VowelId[] } = {}) {
  return WORDS.filter((w) => {
    if (w.station > Math.max(station, 2)) return false;
    if (opts.withImage && !w.image) return false;
    if (opts.maxSyllables && w.syllables.length > opts.maxSyllables) return false;
    if (opts.exact && !opts.exact.some((v) => w.vowels.includes(v))) return false;
    if (w.category === 'verbs' && opts.withImage) return false;
    return true;
  });
}
