/**
 * Memory aids (תומכי זיכרון) for every letter of "הגן של אותי", chosen by shira (2026-12-19).
 * Like "מֵם הָרְעֵבָה": the letter's shape is a character, and the character makes the letter's sound.
 * Each aid: a short story, then the child taps things (or the letter itself) and the letter says its sound.
 * All child-facing text has full nikud. Lines without a recording go on the "משפטים להקלטה" list.
 */

/** How the letter-creature moves when the child taps. */
export type AidMove =
  | 'jump' | 'bigjump' | 'kick' | 'drum' | 'giggle' | 'flash' | 'buzz' | 'breathe' | 'sing'
  | 'nod' | 'wiggle' | 'look' | 'puff' | 'shake' | 'dance' | 'stretch' | 'chew';

/** Small drawn extras that make the letter into its character. */
export type AidProp = 'wings' | 'siren' | 'tongue' | 'beak' | 'ears' | 'pond' | 'gems' | 'teddy' | 'headband' | 'scarf' | 'notes';

export interface LetterAid {
  name: string;
  story: string[];
  /** what the letter says on every tap */
  act: string;
  closing: string;
  /** things to tap: word-picture ids, or drawn shapes ('@bubble', '@drop', '@note', '@seed', '@leaf').
   *  Empty: the child taps the letter itself `taps` times. */
  items: string[];
  /** what happens to a tapped thing: flies to the letter / pops in place / goes out (candles) / stays and is tapped again (drum) */
  itemFx?: 'fly' | 'pop' | 'out' | 'stay';
  taps?: number;
  move: AidMove;
  color: [string, string, string]; // light, main, dark
  face: { eyes: [number, number][]; mouth: [number, number]; sleepy?: boolean };
  props?: AidProp[];
}

const PURPLE: LetterAid['color'] = ['#c79bff', '#8a3ffc', '#4b1fa0'];
const PINK: LetterAid['color'] = ['#ffb3d1', '#ff5fa2', '#a0164f'];
const ORANGE: LetterAid['color'] = ['#ffc98a', '#ff8a2a', '#a34800'];
const TEAL: LetterAid['color'] = ['#9ff0e6', '#22b8a8', '#0b6b62'];
const BLUE: LetterAid['color'] = ['#a8d4ff', '#3d8bff', '#103f9a'];
const GREEN: LetterAid['color'] = ['#b8f08a', '#4cbf3a', '#1d6b12'];
const GOLD: LetterAid['color'] = ['#fff09a', '#ffc61a', '#9a6a00'];
const RED: LetterAid['color'] = ['#ffb0a0', '#f0503a', '#8f1a0c'];
const BROWN: LetterAid['color'] = ['#e8c39a', '#b27a45', '#5e3a17'];

const finalClosing = (name: string) => `זֹאת ${name}. הִיא בָּאָה רַק בְּסוֹף מִלָּה.`;

export const LETTER_AIDS: Record<string, LetterAid> = {
  alef: {
    name: 'אָלֶף הַמִּתְעַמֶּלֶת',
    story: ['תַּכִּירוּ אֶת אָלֶף הַמִּתְעַמֶּלֶת!', 'רוֹאִים? יֵשׁ לָהּ שְׁתֵּי יָדַיִם, אַחַת לְמַעְלָה וְאַחַת לְמַטָּה.', 'כְּשֶׁהִיא עוֹשָׂה הִתְעַמְּלוּת, הִיא קוֹרֵאת: אַ!', 'לַחֲצוּ עַל אָלֶף, וְהִיא תִּקְפֹּץ!'],
    act: 'אַ!', closing: 'זֹאת אָלֶף, וְהִיא אוֹמֶרֶת אַ. כְּמוֹ בְּהִתְעַמְּלוּת: אַ!',
    items: [], taps: 4, move: 'jump', color: ORANGE, face: { eyes: [[21, 6], [34, 8]], mouth: [33, 23] }, props: ['headband'],
  },
  bet: {
    name: 'בֵּית וְהַבּוּעוֹת',
    story: ['תַּכִּירוּ אֶת בֵּית!', 'רוֹאִים? הִיא נִרְאֵית כְּמוֹ אַמְבַּטְיָה קְטַנָּה.', 'בָּאַמְבַּטְיָה יֵשׁ בּוּעוֹת, וְכָל בּוּעָה שֶׁמִּתְפּוֹצֶצֶת אוֹמֶרֶת: בְּ!', 'לַחֲצוּ עַל הַבּוּעוֹת!'],
    act: 'בְּ!', closing: 'זֹאת בֵּית, וְהִיא אוֹמֶרֶת בְּ. כְּמוֹ בּוּעָה: בְּ!',
    items: ['@bubble', '@bubble', '@bubble', '@bubble', '@bubble'], itemFx: 'pop', move: 'giggle', color: BLUE, face: { eyes: [[42, 10], [58, 10]], mouth: [50, 19] },
  },
  gimel: {
    name: 'גִּימֶל הַבּוֹעֶטֶת',
    story: ['תַּכִּירוּ אֶת גִּימֶל הַבּוֹעֶטֶת!', 'רוֹאִים? יֵשׁ לָהּ רֶגֶל קְטַנָּה לְמַטָּה.', 'כְּשֶׁהִיא בּוֹעֶטֶת בַּכַּדּוּר וְהוּא נִכְנָס לַשַּׁעַר, הִיא צוֹעֶקֶת: גּוֹל!', 'תְּנוּ לָהּ כַּדּוּרִים!'],
    act: 'גּוֹל!', closing: 'זֹאת גִּימֶל, וְהִיא אוֹמֶרֶת גְּ. כְּמוֹ גּוֹל!',
    items: ['ball', 'ball', 'ball', 'ball'], itemFx: 'fly', move: 'kick', color: GREEN, face: { eyes: [[44, 8], [58, 8]], mouth: [51, 17] },
  },
  dalet: {
    name: 'דָּלֶת הַמְּתוֹפֶפֶת',
    story: ['תַּכִּירוּ אֶת דָּלֶת הַמְּתוֹפֶפֶת!', 'רוֹאִים? לְמַעְלָה יָד, וּלְמַטָּה מַקֵּל תִּפּוּף.', 'כְּשֶׁהִיא מְתוֹפֶפֶת, הַתֹּף אוֹמֵר: דּוּם, דּוּם!', 'לַחֲצוּ עַל הַתֹּף!'],
    act: 'דּוּם!', closing: 'זֹאת דָּלֶת, וְהִיא אוֹמֶרֶת דְּ. כְּמוֹ תֹּף: דּוּם!',
    items: ['drum'], itemFx: 'stay', taps: 4, move: 'drum', color: RED, face: { eyes: [[56, 10], [72, 10]], mouth: [64, 19] },
  },
  he: {
    name: 'הֵא הַצּוֹחֶקֶת',
    story: ['תַּכִּירוּ אֶת הֵא הַצּוֹחֶקֶת!', 'רוֹאִים? לְמַעְלָה יֵשׁ לָהּ חַלּוֹן קָטָן.', 'כְּשֶׁמְּדַגְדְּגִים אוֹתָהּ, הַצְּחוֹק בּוֹרֵחַ מֵהַחַלּוֹן: הָה, הָה, הָה!', 'לַחֲצוּ עַל הֵא כְּדֵי לְדַגְדֵּג אוֹתָהּ!'],
    act: 'הָה, הָה, הָה!', closing: 'זֹאת הֵא, וְהִיא אוֹמֶרֶת הַ. כְּמוֹ צְחוֹק: הָה, הָה!',
    items: [], taps: 4, move: 'giggle', color: PINK, face: { eyes: [[48, 10], [64, 10]], mouth: [56, 19] },
  },
  vav: {
    name: 'וָו הַסִּירֶנָה',
    story: ['תַּכִּירוּ אֶת וָו הַסִּירֶנָה!', 'רוֹאִים? הִיא עַמּוּד גָּבוֹהַּ, וּלְמַעְלָה יֵשׁ לָהּ אוֹר.', 'כְּשֶׁהָאַמְבּוּלַנְס נוֹסֵעַ, הִיא אוֹמֶרֶת: וִיוּ, וִיוּ!', 'לַחֲצוּ עַל וָו, וְהָאוֹר יִדָּלֵק!'],
    act: 'וִיוּ, וִיוּ!', closing: 'זֹאת וָו, וְהִיא אוֹמֶרֶת וַ. כְּמוֹ סִירֶנָה: וִיוּ, וִיוּ!',
    items: [], taps: 3, move: 'flash', color: BLUE, face: { eyes: [[43, 9], [56, 9]], mouth: [52, 18] }, props: ['siren'],
  },
  zayin: {
    name: 'זַיִן הַדְּבוֹרָה',
    story: ['תַּכִּירוּ אֶת זַיִן הַדְּבוֹרָה!', 'רוֹאִים? לְמַעְלָה כְּנָפַיִם, וּלְמַטָּה גּוּף דַּק.', 'כְּשֶׁהִיא עָפָה, הִיא אוֹמֶרֶת: זְזְזְ!', 'לַחֲצוּ עַל הַפְּרָחִים, וְהַדְּבוֹרָה תָּעוּף אֲלֵיהֶם!'],
    act: 'זְזְזְ!', closing: 'זֹאת זַיִן, וְהִיא אוֹמֶרֶת זַ. כְּמוֹ דְּבוֹרָה: זְזְזְ!',
    items: ['flower', 'flower', 'flower', 'flower'], itemFx: 'fly', move: 'buzz', color: GOLD, face: { eyes: [[44, 9], [60, 9]], mouth: [52, 18] }, props: ['wings'],
  },
  het: {
    name: 'חֵית הַנּוֹחֶרֶת',
    story: ['תַּכִּירוּ אֶת חֵית!', 'רוֹאִים? הִיא נִרְאֵית כְּמוֹ אֹהֶל: שְׁנֵי קִירוֹת וְגַג.', 'בָּאֹהֶל מִישֶׁהוּ יָשֵׁן וְנוֹחֵר: חְחְחְ!', 'לַחֲצוּ עַל הָאֹהֶל, וְתִשְׁמְעוּ!'],
    act: 'חְחְחְ!', closing: 'זֹאת חֵית, וְהִיא אוֹמֶרֶת חַ. כְּמוֹ נְחִירָה: חְחְחְ!',
    items: [], taps: 3, move: 'breathe', color: TEAL, face: { eyes: [[46, 10], [62, 10]], mouth: [54, 19] }, props: ['teddy'],
  },
  tet: {
    name: 'טֵית וְהַטִּפּוֹת',
    story: ['תַּכִּירוּ אֶת טֵית!', 'רוֹאִים? הִיא עֲגֻלָּה, כְּמוֹ קְעָרָה.', 'יוֹרֵד גֶּשֶׁם, וְכָל טִפָּה שֶׁנּוֹפֶלֶת לַקְּעָרָה אוֹמֶרֶת: טִיף!', 'לַחֲצוּ עַל הַטִּפּוֹת!'],
    act: 'טִיף!', closing: 'זֹאת טֵית, וְהִיא אוֹמֶרֶת טַ. כְּמוֹ טִפָּה: טִיף!',
    items: ['@drop', '@drop', '@drop', '@drop'], itemFx: 'fly', move: 'nod', color: BLUE, face: { eyes: [[65, 23], [79, 25]], mouth: [72, 31] },
  },
  yod: {
    name: 'יוֹד הַקּוֹפֶצֶת',
    story: ['תַּכִּירוּ אֶת יוֹד הַקּוֹפֶצֶת!', 'רוֹאִים? הִיא הָאוֹת הֲכִי קְטַנָּה, וְהִיא תָּמִיד לְמַעְלָה.', 'בְּכָל קְפִיצָה הִיא קוֹרֵאת: יוּפִּי!', 'לַחֲצוּ עַל יוֹד, וְהִיא תִּקְפֹּץ!'],
    act: 'יוּפִּי!', closing: 'זֹאת יוֹד, וְהִיא אוֹמֶרֶת יַ. כְּמוֹ יוּפִּי!',
    items: [], taps: 4, move: 'bigjump', color: PINK, face: { eyes: [[44, 10], [57, 10]], mouth: [52, 19] },
  },
  kaf: {
    name: 'כַּף הַמִּשְׁתַּעֶלֶת',
    story: ['תַּכִּירוּ אֶת כַּף!', 'רוֹאִים? הִיא פְּתוּחָה בַּצַּד, כְּמוֹ פֶּה.', 'כַּף הִצְטַנְּנָה קְצָת, וְהִיא מִשְׁתַּעֶלֶת: כְּ, כְּ, כְּ!', 'בּוֹאוּ נִתֵּן לָהּ תֵּה חַם!'],
    act: 'כְּ, כְּ!', closing: 'זֹאת כַּף, וְהִיא אוֹמֶרֶת כְּ. כְּמוֹ שִׁעוּל: כְּ, כְּ!',
    items: ['tea', 'honey', 'lemon'], itemFx: 'fly', move: 'shake', color: TEAL, face: { eyes: [[44, 10], [60, 10]], mouth: [52, 19] }, props: ['scarf'],
  },
  lamed: {
    name: 'לָמֶד הַזַּמֶּרֶת',
    story: ['תַּכִּירוּ אֶת לָמֶד הַזַּמֶּרֶת!', 'רוֹאִים? הִיא הָאוֹת הֲכִי גְּבוֹהָה.', 'הִיא מְרִימָה אֶת הָרֹאשׁ וְשָׁרָה: לָה, לָה, לָה!', 'לַחֲצוּ עַל הַתָּוִים!'],
    act: 'לָה, לָה, לָה!', closing: 'זֹאת לָמֶד, וְהִיא אוֹמֶרֶת לְ. כְּמוֹ שִׁיר: לָה, לָה!',
    items: ['@note', '@note', '@note', '@note'], itemFx: 'pop', move: 'sing', color: PURPLE, face: { eyes: [[20, -3], [33, -3]], mouth: [26, 8] }, props: ['notes'],
  },
  nun: {
    name: 'נוּן הַמְנַמְנֶמֶת',
    story: ['תַּכִּירוּ אֶת נוּן הַמְנַמְנֶמֶת!', 'רוֹאִים? הִיא יוֹשֶׁבֶת, וְהָרֹאשׁ שֶׁלָּהּ נוֹפֵל קָדִימָה.', 'הִיא עֲיֵפָה, וְשָׁרָה לְעַצְמָהּ: נוּמִי, נוּמִי...', 'לַחֲצוּ עַל הַכּוֹכָבִים!'],
    act: 'נוּמִי, נוּמִי...', closing: 'זֹאת נוּן, וְהִיא אוֹמֶרֶת נְ. כְּמוֹ נוּמִי, נוּמִי.',
    items: ['star', 'star', 'star'], itemFx: 'pop', move: 'nod', color: BLUE, face: { eyes: [[44, 8], [58, 8]], mouth: [51, 17], sleepy: true },
  },
  samekh: {
    name: 'סָמֶךְ הַנָּחָשׁ',
    story: ['תַּכִּירוּ אֶת סָמֶךְ!', 'רוֹאִים? הִיא עֲגֻלָּה, כְּמוֹ נָחָשׁ שֶׁהִתְקַפֵּל.', 'כְּשֶׁהַנָּחָשׁ מִתְעוֹרֵר, הוּא אוֹמֵר: סְסְסְ!', 'לַחֲצוּ עַל הַנָּחָשׁ!'],
    act: 'סְסְסְ!', closing: 'זֹאת סָמֶךְ, וְהִיא אוֹמֶרֶת סְ. כְּמוֹ נָחָשׁ: סְסְסְ!',
    items: [], taps: 3, move: 'wiggle', color: GREEN, face: { eyes: [[44, 10], [62, 10]], mouth: [53, 19] }, props: ['tongue'],
  },
  ayin: {
    name: 'עַיִן הַחִלָּזוֹן',
    story: ['תַּכִּירוּ אֶת עַיִן הַחִלָּזוֹן!', 'רוֹאִים? יֵשׁ לָהּ שְׁתֵּי עֵינַיִם עַל מַקְלוֹת.', 'הִיא מִסְתַּכֶּלֶת לְכָל הַצְּדָדִים, כִּי הַשֵּׁם שֶׁלָּהּ הוּא עַיִן!', 'לַחֲצוּ עַל הַדְּבָרִים, וְעַיִן תִּסְתַּכֵּל עֲלֵיהֶם!'],
    act: 'עַיִן רוֹאָה!', closing: 'זֹאת עַיִן, וְהִיא אוֹמֶרֶת עַ. כְּמוֹ עַיִן!',
    items: ['butterfly', 'flower', 'apple', 'star'], itemFx: 'pop', move: 'look', color: BROWN, face: { eyes: [[30, 9], [78, 9]], mouth: [46, 83] },
  },
  pe: {
    name: 'פֵּא הַנּוֹשֶׁפֶת',
    story: ['תַּכִּירוּ אֶת פֵּא הַנּוֹשֶׁפֶת!', 'רוֹאִים? הַלְּחָיַיִם שֶׁלָּהּ מְנֻפָּחוֹת, וּבִפְנִים יֵשׁ אֲוִיר.', 'הַיּוֹם יֵשׁ לָהּ יוֹם הֻלֶּדֶת, וְהִיא מְכַבָּה נֵרוֹת: פּוּ!', 'לַחֲצוּ עַל הַנֵּרוֹת!'],
    act: 'פּוּ!', closing: 'זֹאת פֵּא, וְהִיא אוֹמֶרֶת פַּ. כְּמוֹ פּוּ!',
    items: ['candle', 'candle', 'candle', 'candle'], itemFx: 'out', move: 'puff', color: ORANGE, face: { eyes: [[48, 10], [64, 10]], mouth: [56, 19] },
  },
  tsadi: {
    name: 'צָדִי הַצִּפּוֹר',
    story: ['תַּכִּירוּ אֶת צָדִי הַצִּפּוֹר!', 'רוֹאִים? לְמַעְלָה יֵשׁ לָהּ רֹאשׁ קָטָן עִם מַקּוֹר.', 'כְּשֶׁהִיא שְׂמֵחָה, הִיא מְצַיֶּצֶת: צִיף, צִיף!', 'לַחֲצוּ עַל הַגַּרְעִינִים!'],
    act: 'צִיף, צִיף!', closing: 'זֹאת צָדִי, וְהִיא אוֹמֶרֶת צְ. כְּמוֹ צִיף, צִיף!',
    items: ['@seed', '@seed', '@seed', '@seed'], itemFx: 'fly', move: 'nod', color: GOLD, face: { eyes: [[69, 9], [80, 9]], mouth: [74, 19] }, props: ['beak'],
  },
  qof: {
    name: 'קוֹף הַצְּפַרְדֵּעַ',
    story: ['תַּכִּירוּ אֶת קוֹף הַצְּפַרְדֵּעַ!', 'רוֹאִים? יֵשׁ לָהּ רֶגֶל אֲרֻכָּה שֶׁיּוֹרֶדֶת לַמַּיִם.', 'הִיא קוֹפֶצֶת וְקוֹרֵאת: קְוָוא, קְוָוא!', 'לַחֲצוּ עַל עֲלֵי הַמַּיִם!'],
    act: 'קְוָוא, קְוָוא!', closing: 'זֹאת קוֹף, וְהִיא אוֹמֶרֶת קְ. כְּמוֹ צְפַרְדֵּעַ: קְוָוא!',
    items: ['@leaf', '@leaf', '@leaf', '@leaf'], itemFx: 'pop', move: 'jump', color: GREEN, face: { eyes: [[44, 8], [62, 8]], mouth: [53, 17] }, props: ['pond'],
  },
  resh: {
    name: 'רֵישׁ הַכְּלַבְלָבָה',
    story: ['תַּכִּירוּ אֶת רֵישׁ הַכְּלַבְלָבָה!', 'רוֹאִים? יֵשׁ לָהּ אַף אָרֹךְ שֶׁמְּרַחְרֵחַ לְמַטָּה.', 'כְּשֶׁהִיא מְשַׂחֶקֶת, הִיא נוֹהֶמֶת: רְרְרְ!', 'זִרְקוּ לָהּ צַעֲצוּעִים!'],
    act: 'רְרְרְ!', closing: 'זֹאת רֵישׁ, וְהִיא אוֹמֶרֶת רַ. כְּמוֹ רְרְרְ!',
    items: ['ball', 'rope', 'teddy_bear'], itemFx: 'fly', move: 'shake', color: BROWN, face: { eyes: [[44, 10], [60, 10]], mouth: [52, 19] }, props: ['ears'],
  },
  shin: {
    name: 'שִׁין הַכֶּתֶר',
    story: ['תַּכִּירוּ אֶת שִׁין!', 'רוֹאִים? יֵשׁ לָהּ שְׁלוֹשָׁה רָאשִׁים, כְּמוֹ כֶּתֶר.', 'הַמֶּלֶךְ יָשֵׁן, אָז מְדַבְּרִים בְּשֶׁקֶט: שְׁשְׁשְׁ!', 'הַנִּיחוּ מַתָּנוֹת לַמֶּלֶךְ, בְּשֶׁקֶט!'],
    act: 'שְׁשְׁשְׁ!', closing: 'זֹאת שִׁין, וְהִיא אוֹמֶרֶת שְׁ. כְּמוֹ שְׁשְׁשְׁ!',
    items: ['gift_box', 'gift_box', 'gift_box'], itemFx: 'fly', move: 'nod', color: GOLD, face: { eyes: [[34, 72], [64, 72]], mouth: [50, 84] }, props: ['gems'],
  },
  tav: {
    name: 'תָּו הָרַקְדָנִית',
    story: ['תַּכִּירוּ אֶת תָּו הָרַקְדָנִית!', 'רוֹאִים? לְמַטָּה יֵשׁ לָהּ רֶגֶל קְטַנָּה.', 'כְּשֶׁהִיא רוֹקֶדֶת, הִיא מַקִּישָׁה בָּרֶגֶל: תַּק, תַּק, תַּק!', 'לַחֲצוּ עַל תָּו, וְהִיא תִּרְקֹד!'],
    act: 'תַּק, תַּק, תַּק!', closing: 'זֹאת תָּו, וְהִיא אוֹמֶרֶת תְּ. כְּמוֹ תַּק, תַּק!',
    items: [], taps: 4, move: 'dance', color: PINK, face: { eyes: [[48, 10], [64, 10]], mouth: [56, 19] },
  },
  // ---------------------------------------------------------------- final forms: they continue the regular letter's story
  mem_sofit: {
    name: 'מֵם הַשְּׂבֵעָה',
    story: ['זֹאת מֵם סוֹפִית.', 'מֵם אָכְלָה הַכֹּל, וְעַכְשָׁו הִיא שְׂבֵעָה!', 'בּוֹאוּ נִתֵּן לָהּ אֶת הַבִּיס הָאַחֲרוֹן.'],
    act: 'מְמְמְ, טָעִים!', closing: 'עַכְשָׁו הִיא סוֹגֶרֶת אֶת הַפֶּה. ' + finalClosing('מֵם סוֹפִית'),
    items: ['strawberry', 'cake'], itemFx: 'fly', move: 'chew', color: PURPLE, face: { eyes: [[42, 8], [58, 8]], mouth: [50, 17] },
  },
  kaf_sofit: {
    name: 'כַּף מִתְמַתַּחַת',
    story: ['זֹאת כַּף סוֹפִית.', 'בְּסוֹף הַמִּלָּה הָאוֹת עֲיֵפָה, אָז הִיא מוֹרִידָה רֶגֶל אֲרֻכָּה לָרִצְפָּה וְנָחָה.', 'לַחֲצוּ עָלֶיהָ, וְהִיא תִּתְמַתַּח!'],
    act: 'אֵיזֶה כֵּיף לָנוּחַ!', closing: finalClosing('כַּף סוֹפִית'),
    items: [], taps: 2, move: 'stretch', color: TEAL, face: { eyes: [[40, 8], [56, 8]], mouth: [48, 17] }, props: ['scarf'],
  },
  nun_sofit: {
    name: 'נוּן נִרְדֶּמֶת',
    story: ['זֹאת נוּן סוֹפִית.', 'נוּן נִרְדְּמָה, וְהִתְמַתְּחָה בַּמִּטָּה עַד לְמַטָּה!', 'לַחֲצוּ עָלֶיהָ, בְּשֶׁקֶט...'],
    act: 'נוּמִי, נוּמִי...', closing: finalClosing('נוּן סוֹפִית'),
    items: [], taps: 2, move: 'breathe', color: BLUE, face: { eyes: [[44, 8], [57, 8]], mouth: [52, 17], sleepy: true },
  },
  pe_sofit: {
    name: 'פֵּא נוֹשֶׁפֶת לְאַט',
    story: ['זֹאת פֵּא סוֹפִית.', 'בְּסוֹף הַמִּלָּה פֵּא נוֹשֶׁפֶת לְאַט, כְּמוֹ רוּחַ: פְפְפְ...', 'לַחֲצוּ עָלֶיהָ, וְהִיא תִּנְשֹׁף!'],
    act: 'פְפְפְ...', closing: finalClosing('פֵּא סוֹפִית'),
    items: [], taps: 3, move: 'puff', color: ORANGE, face: { eyes: [[44, 8], [60, 8]], mouth: [52, 17] },
  },
  tsadi_sofit: {
    name: 'צָדִי יוֹרֶדֶת מֵהָעָנָף',
    story: ['זֹאת צָדִי סוֹפִית.', 'הַצִּפּוֹר מוֹרִידָה רֶגֶל אֲרֻכָּה וְעוֹמֶדֶת עַל הָאֲדָמָה.', 'לַחֲצוּ עַל הַגַּרְעִינִים!'],
    act: 'צִיף, צִיף!', closing: finalClosing('צָדִי סוֹפִית'),
    items: ['@seed', '@seed', '@seed'], itemFx: 'fly', move: 'nod', color: GOLD, face: { eyes: [[69, 9], [80, 9]], mouth: [74, 19] }, props: ['beak'],
  },
};

/** Every line of every aid (for the narration list / recording list). */
export const aidLines = (a: LetterAid) => [a.name, ...a.story, a.act, a.closing];
