/** The Hebrew alphabet: 22 letters + 5 final forms, with names, example words and tracing guides. */

export interface Letter {
  id: string;            // latin id, used for audio + progress
  char: string;
  name: string;          // letter name with nikud (spoken)
  final?: boolean;
  baseOf?: string;       // for finals: id of the regular form
  example?: string;      // example word (nikud) that begins with the letter (must exist in words.txt)
  strokes: number[][][]; // tracing guide: strokes of [x,y] points in a 100x100 box (y down)
}

export const LETTERS: Letter[] = [
  { id: 'alef', char: 'א', name: 'אָלֶף', example: 'אַרְיֵה', strokes: [[[26, 14], [76, 86]], [[74, 14], [74, 38], [58, 52]], [[42, 38], [30, 60], [28, 86]]] },
  { id: 'bet', char: 'ב', name: 'בֵּית', example: 'בַּיִת', strokes: [[[22, 18], [70, 18], [78, 26], [78, 82]], [[90, 82], [16, 82]]] },
  { id: 'gimel', char: 'ג', name: 'גִּימֶל', example: 'גָּמָל', strokes: [[[40, 16], [58, 16], [62, 22], [62, 84]], [[62, 62], [38, 86]]] },
  { id: 'dalet', char: 'ד', name: 'דָּלֶת', example: 'דָּג', strokes: [[[14, 18], [86, 18]], [[70, 18], [70, 86]]] },
  { id: 'he', char: 'ה', name: 'הֵא', example: 'הִיפּוֹפּוֹטָם', strokes: [[[16, 18], [78, 18], [84, 24], [84, 86]], [[26, 44], [26, 86]]] },
  { id: 'vav', char: 'ו', name: 'וָו', example: 'וָרֹד', strokes: [[[38, 16], [56, 16], [60, 22], [60, 86]]] },
  { id: 'zayin', char: 'ז', name: 'זַיִן', example: 'זַיִת', strokes: [[[28, 16], [74, 16]], [[52, 16], [50, 86]]] },
  { id: 'het', char: 'ח', name: 'חֵית', example: 'חָתוּל', strokes: [[[22, 86], [22, 24], [28, 18], [78, 18], [84, 24], [84, 86]]] },
  { id: 'tet', char: 'ט', name: 'טֵית', example: 'טֶלֶפוֹן', strokes: [[[58, 42], [66, 30], [78, 30], [84, 38], [84, 76], [76, 84], [28, 84], [20, 76], [20, 16]]] },
  { id: 'yod', char: 'י', name: 'יוֹד', example: 'יָד', strokes: [[[42, 18], [58, 18], [60, 26], [54, 46]]] },
  { id: 'kaf', char: 'כ', name: 'כַּף', example: 'כֶּלֶב', strokes: [[[20, 18], [74, 18], [82, 26], [82, 76], [74, 84], [20, 84]]] },
  { id: 'lamed', char: 'ל', name: 'לָמֶד', example: 'לִימוֹן', strokes: [[[26, 4], [26, 30], [74, 30], [80, 38], [70, 62], [52, 92]]] },
  { id: 'mem', char: 'מ', name: 'מֵם', example: 'מַפְתֵּחַ', strokes: [[[18, 20], [30, 30], [28, 86]], [[30, 40], [46, 22], [76, 18], [84, 26], [84, 86], [52, 86]]] },
  { id: 'nun', char: 'נ', name: 'נוּן', example: 'נָחָשׁ', strokes: [[[40, 16], [58, 16], [64, 24], [64, 84], [30, 84]]] },
  { id: 'samekh', char: 'ס', name: 'סָמֶךְ', example: 'סוּס', strokes: [[[20, 18], [76, 18], [84, 28], [84, 70], [70, 84], [34, 84], [20, 70], [20, 18]]] },
  { id: 'ayin', char: 'ע', name: 'עַיִן', example: 'עֵץ', strokes: [[[78, 16], [78, 60], [64, 80], [24, 86]], [[30, 16], [50, 62], [70, 72]]] },
  { id: 'pe', char: 'פ', name: 'פֵּא', example: 'פִּיל', strokes: [[[20, 18], [72, 18], [80, 26], [80, 76], [72, 84], [20, 84]], [[22, 20], [22, 44], [40, 44]]] },
  { id: 'tsadi', char: 'צ', name: 'צָדִי', example: 'צָב', strokes: [[[74, 16], [74, 40], [58, 52]], [[24, 16], [66, 66], [80, 84], [16, 84]]] },
  { id: 'qof', char: 'ק', name: 'קוֹף', example: 'קוֹף', strokes: [[[16, 16], [74, 16], [82, 24], [82, 62]], [[24, 34], [24, 96]]] },
  { id: 'resh', char: 'ר', name: 'רֵישׁ', example: 'רַכֶּבֶת', strokes: [[[18, 18], [70, 18], [80, 28], [80, 86]]] },
  { id: 'shin', char: 'ש', name: 'שִׁין', example: 'שֶׁמֶשׁ', strokes: [[[16, 16], [16, 70], [28, 84], [72, 84], [84, 70], [84, 16]], [[48, 18], [50, 62]]] },
  { id: 'tav', char: 'ת', name: 'תָּו', example: 'תַּפּוּחַ', strokes: [[[20, 18], [74, 18], [82, 26], [82, 86]], [[34, 18], [34, 80], [22, 86]]] },
  { id: 'kaf_sofit', char: 'ך', name: 'כַּף סוֹפִית', final: true, baseOf: 'kaf', strokes: [[[18, 16], [70, 16], [80, 26], [80, 96]]] },
  { id: 'mem_sofit', char: 'ם', name: 'מֵם סוֹפִית', final: true, baseOf: 'mem', strokes: [[[20, 16], [80, 16], [80, 84], [20, 84], [20, 16]]] },
  { id: 'nun_sofit', char: 'ן', name: 'נוּן סוֹפִית', final: true, baseOf: 'nun', strokes: [[[42, 16], [58, 16], [58, 96]]] },
  { id: 'pe_sofit', char: 'ף', name: 'פֵּא סוֹפִית', final: true, baseOf: 'pe', strokes: [[[20, 16], [72, 16], [80, 24], [80, 96]], [[22, 18], [22, 40], [38, 40]]] },
  { id: 'tsadi_sofit', char: 'ץ', name: 'צָדִי סוֹפִית', final: true, baseOf: 'tsadi', strokes: [[[74, 16], [74, 38], [58, 48]], [[24, 16], [60, 52], [60, 96]]] },
];

export const BASE_LETTERS = LETTERS.filter((l) => !l.final);
export const FINAL_LETTERS = LETTERS.filter((l) => l.final);
export const letterById = (id: string) => LETTERS.find((l) => l.id === id)!;
export const letterByChar = (c: string) => LETTERS.find((l) => l.char === c);

/** Letters that look alike — used to pick fair-but-challenging distractors. */
export const LOOKALIKES: string[][] = [
  ['bet', 'kaf', 'pe'], ['dalet', 'resh', 'kaf_sofit'], ['he', 'het', 'tav'], ['vav', 'zayin', 'nun_sofit', 'yod'],
  ['gimel', 'nun'], ['tet', 'mem_sofit', 'samekh'], ['ayin', 'tsadi', 'shin'], ['qof', 'he'],
];

/** Consonant forms used to build syllables (with dagesh variants for בכפ and dots for שׁ/שׂ). */
export const SYLLABLE_CONSONANTS: { c: string; letter: string; note?: string }[] = [
  { c: 'א', letter: 'alef' }, { c: 'בּ', letter: 'bet' }, { c: 'ב', letter: 'bet', note: 'vet' }, { c: 'גּ', letter: 'gimel' },
  { c: 'דּ', letter: 'dalet' }, { c: 'ה', letter: 'he' }, { c: 'ו', letter: 'vav' }, { c: 'ז', letter: 'zayin' },
  { c: 'ח', letter: 'het' }, { c: 'ט', letter: 'tet' }, { c: 'י', letter: 'yod' }, { c: 'כּ', letter: 'kaf' },
  { c: 'כ', letter: 'kaf', note: 'khaf' }, { c: 'ל', letter: 'lamed' }, { c: 'מ', letter: 'mem' }, { c: 'נ', letter: 'nun' },
  { c: 'ס', letter: 'samekh' }, { c: 'ע', letter: 'ayin' }, { c: 'פּ', letter: 'pe' }, { c: 'פ', letter: 'pe', note: 'fe' },
  { c: 'צ', letter: 'tsadi' }, { c: 'ק', letter: 'qof' }, { c: 'ר', letter: 'resh' }, { c: 'שׁ', letter: 'shin' },
  { c: 'שׂ', letter: 'shin', note: 'sin' }, { c: 'תּ', letter: 'tav' },
];
