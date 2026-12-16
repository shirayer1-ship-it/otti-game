import { SYLLABLE_CONSONANTS } from './letters';
import { MARK, VowelId } from './niqqud';

export interface Syllable {
  id: string;
  text: string;        // e.g. "בָּ"
  consonant: string;   // e.g. "בּ"
  letter: string;      // letter id
  vowel: VowelId;
  male?: boolean;      // full spelling (חולם מלא / חיריק מלא / שורוק)
}

const VOWEL_BUILD: { vowel: VowelId; build: (c: string) => string; male?: boolean }[] = [
  { vowel: 'kamatz', build: (c) => c + MARK.KAMATZ },
  { vowel: 'patach', build: (c) => c + MARK.PATACH },
  { vowel: 'hiriq', build: (c) => c + MARK.HIRIQ },
  { vowel: 'hiriq', build: (c) => c + MARK.HIRIQ + 'י', male: true },
  { vowel: 'holam', build: (c) => c + MARK.HOLAM },
  { vowel: 'holam', build: (c) => c + 'וֹ', male: true },
  { vowel: 'shuruk', build: (c) => c + 'וּ', male: true },
  { vowel: 'kubutz', build: (c) => c + MARK.KUBUTZ },
  { vowel: 'segol', build: (c) => c + MARK.SEGOL },
  { vowel: 'tsere', build: (c) => c + MARK.TSERE },
];

/** All consonant+vowel syllables (≈260). Shva syllables are taught inside words, never alone. */
export const SYLLABLES: Syllable[] = SYLLABLE_CONSONANTS.flatMap(({ c, letter, note }) =>
  VOWEL_BUILD.filter(({ vowel }) => !(c === 'ו' && (vowel === 'shuruk' || vowel === 'holam'))).map(({ vowel, build, male }) => {
    const text = build(c);
    return { id: `${note ?? letter}_${vowel}${male ? '_m' : ''}`, text, consonant: c, letter, vowel, male };
  }),
);

export const syllablesFor = (vowels: VowelId[], opts: { male?: boolean } = {}) =>
  SYLLABLES.filter((s) => vowels.includes(s.vowel) && (opts.male === undefined || !!s.male === opts.male));
