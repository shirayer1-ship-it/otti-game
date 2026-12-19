/**
 * The ten worlds of the journey. Each station = intro cut-scene → guided teaching → practice games
 * → mixed challenge → celebratory finale. Activities are data: an engine id + a round generator.
 */
import type { Mood } from '../audio/music';
import type { VowelId } from '../content/niqqud';
import type { Profile } from '../progress/store';
import type { Round } from '../game/types';
import * as G from '../learning/generators';

export type EngineId =
  | 'explore-letters' | 'teach-vowel' | 'pop' | 'choice' | 'drag' | 'hidden' | 'trace' | 'memory' | 'train'
  | 'build' | 'sort' | 'catch' | 'fishing' | 'fly' | 'race' | 'jump' | 'maze' | 'scene' | 'command' | 'story' | 'story-order'
  // world 0 (kindergarten)
  | 'meet-letter' | 'mnemonic' | 'starts-with' | 'yes-no' | 'feast'
  // הגן של אותי – numbers
  | 'meet-number' | 'count' | 'math';

export type Skin = 'balloon' | 'bubble' | 'star' | 'shell' | 'scoop' | 'card' | 'bed' | 'mirror' | 'sign' | 'planet' | 'book' | 'speech' | 'stone' | 'tube' | 'wagon' | 'meteor' | 'drum' | 'leaf' | 'monster' | 'mound' | 'customer' | 'gate';

export interface ActivityDef {
  id: string;
  engine: EngineId;
  title: string;
  icon: string;               // asset used for the spot in the world
  intro: string;              // Otti's line when the activity starts
  skin?: Skin;
  rounds?: (p: Profile | undefined) => Round[];
  props?: Record<string, any>;
  challenge?: boolean;
  pos: [number, number];      // spot position in the world (stage px)
}

export type FinaleId = 'feast' | 'chest' | 'parade' | 'train' | 'mirror' | 'rocket' | 'castle' | 'cone' | 'bigbook' | 'party' | 'treasure';

export interface StationDef {
  n: number;
  title: string;
  world: string;
  bg: string;
  mood: Mood;
  color: string;
  ambient: 'sparkles' | 'bubbles' | 'stars' | 'leaves' | 'petals' | 'dust' | 'notes' | 'fireflies';
  landmark: string;
  focus: VowelId[];
  intro: string[];
  activities: ActivityDef[];
  finale: FinaleId;
  finaleIntro: string;
  reward: { medal: string; medalName: string; items: string[]; sticker: string };
}

const A = (o: ActivityDef) => o;
const W = (id: string) => `assets/words/w_${id}.webp`;
const P = (id: string) => `assets/props/${id}.webp`;

export const STATIONS: StationDef[] = [
  {
    n: 1, title: 'מַכִּירִים אֶת הָאוֹתִיּוֹת', world: 'בית האותיות הקסום', bg: 'assets/bg/s1.webp', mood: 'letters', color: '#ff7a59', ambient: 'sparkles', landmark: 'assets/map/m1.webp', focus: [],
    intro: ['ברוכים הבאים לבית האותיות הקסום!', 'כאן גרות כל האותיות. הן עוד ישנות... בואו נעיר אותן!', 'כל משחק שנשחק יעיר עוד אותיות. מוכנים?'],
    activities: [
      A({ id: 's1-explore', engine: 'explore-letters', title: 'האותיות מתעוררות', icon: W('house'), intro: 'לחצו על כל אות שקופצת מהבית, ותשמעו את השם שלה!', pos: [330, 600] }),
      A({ id: 's1-balloons', engine: 'pop', skin: 'balloon', title: 'תפוס את האות', icon: P('../decor/d_balloons'), intro: 'בלונים עם אותיות עפים בבית! פוצצו את הבלון עם האות שאני מבקש.', rounds: (p) => G.letterRounds(p, 6, G.INSTR.popLetter), pos: [560, 380] }),
      A({ id: 's1-picture', engine: 'drag', title: 'אות ותמונה', icon: W('lion'), intro: 'כל אות מחפשת תמונה שמתחילה בה. גררו את האות אל התמונה הנכונה!', rounds: (p) => G.letterToPictureRounds(p, 6), props: { mode: 'token-to-target' }, pos: [800, 640] }),
      A({ id: 's1-hidden', engine: 'hidden', title: 'האותיות המתחבאות', icon: W('closet'), intro: 'אוי! האותיות ברחו והתחבאו בכל הבית! עזרו לי למצוא אותן.', rounds: (p) => G.letterRounds(p, 5, G.INSTR.hiddenLetter), pos: [1040, 400] }),
      A({ id: 's1-trace', engine: 'trace', title: 'מציירים אותיות', icon: W('pencil'), intro: 'עכשיו נצייר אותיות! עקבו אחרי השביל הזוהר עם האצבע.', rounds: (p) => G.letterRounds(p, 4, G.INSTR.traceLetter), pos: [1250, 640] }),
      A({ id: 's1-memory', engine: 'memory', title: 'זוגות של אותיות', icon: P('chest'), intro: 'משחק זיכרון! מצאו לכל אות את התמונה שלה, ולכל אות את האות הסופית שלה.', props: { pairs: 'letters' }, pos: [1380, 360] }),
      A({ id: 's1-train', engine: 'train', title: 'רכבת האלפבית', icon: P('train'), intro: 'רכבת האלפבית יוצאת לדרך, אבל חסרות לה אותיות בקרונות! מי חסר?', challenge: true, pos: [700, 820 - 20] }),
    ],
    finale: 'chest', finaleIntro: 'כל האותיות התעוררו! בואו נאסוף את כל עשרים ושתיים האותיות לתיבת האוצר הקסומה!',
    reward: { medal: 'medal-letters', medalName: 'מדליית אלוף האותיות', items: ['d_teddy', 'h_party', 'd_balloons'], sticker: 'st-letters' },
  },
  {
    n: 2, title: 'קָמַץ וּפַתָּח', world: 'מרפאת האותיות', bg: 'assets/bg/s2.webp', mood: 'clinic', color: '#ff5d7a', ambient: 'bubbles', landmark: 'assets/map/m2.webp', focus: ['kamatz', 'patach'],
    intro: ['ברוכים הבאים למרפאת האותיות!', 'האותיות האלה איבדו את הקול שלהן. הן צריכות ניקוד כדי לדבר!', 'אתם הרופאים של האותיות. בואו נרפא אותן עם קמץ ופתח!'],
    activities: [
      A({ id: 's2-teach', engine: 'teach-vowel', title: 'מכירים את הקמץ והפתח', icon: P('../map/m2'), intro: 'זה קמץ, וזה פתח. שניהם אומרים אַ! לחצו על האותיות ותשמעו.', props: { vowels: ['kamatz', 'patach'] }, pos: [330, 620] }),
      A({ id: 's2-heal', engine: 'drag', title: 'מרפאים את האות', icon: P('../decor/d_bed'), intro: 'האות חולה! גררו אליה את הניקוד, והיא תתחיל לדבר.', rounds: (p) => G.healRounds(p, 6, ['kamatz', 'patach']), props: { mode: 'heal' }, pos: [560, 400] }),
      A({ id: 's2-listen', engine: 'choice', skin: 'bed', title: 'מזהים את הצליל', icon: W('doctor'), intro: 'הקשיבו טוב! איזו אות במיטה אמרה את הצליל?', rounds: (p) => G.syllableListenRounds(p, 6, ['kamatz', 'patach'], [], G.INSTR.whichSyllable), pos: [820, 640] }),
      A({ id: 's2-monsters', engine: 'drag', title: 'מפלצות רעבות', icon: P('monster2'), intro: 'המפלצות הקטנות רעבות! כל מפלצת רוצה לאכול רק הברה אחת. האכילו אותן!', rounds: (p) => G.syllableListenRounds(p, 6, ['kamatz', 'patach'], [], G.INSTR.feedMonster), props: { mode: 'feed' }, pos: [1060, 420] }),
      A({ id: 's2-lab', engine: 'build', skin: 'tube', title: 'מעבדת המילים', icon: W('bottle'), intro: 'במעבדה מחברים הברות למילים! גררו את ההברות למבחנות לפי הסדר.', rounds: (p) => G.buildWordRounds(p, 5, 2, ['kamatz', 'patach']), pos: [1280, 640] }),
      A({ id: 's2-alive', engine: 'choice', skin: 'card', title: 'המילה מתעוררת', icon: W('banana'), intro: 'קראו את המילה ובחרו את התמונה. אם תצליחו, התמונה תתעורר לחיים!', rounds: (p) => G.wordPictureRounds(p, 6, 2, ['kamatz', 'patach'], 'word-to-picture'), props: { alive: true }, pos: [1400, 380] }),
      A({ id: 's2-jump', engine: 'jump', title: 'אתגר הקפיצות', icon: P('stone'), intro: 'אתגר! עזרו לי לקפוץ על האבנים עם ההברה הנכונה.', rounds: (p) => G.syllableListenRounds(p, 6, ['kamatz', 'patach'], [], G.INSTR.jumpTo), challenge: true, pos: [720, 800] }),
    ],
    finale: 'parade', finaleIntro: 'כל האותיות במרפאה הבריאו! בואו נעשה להן מצעד חגיגי!',
    reward: { medal: 'medal-clinic', medalName: 'מדליית רופא האותיות', items: ['d_aquarium', 'h_cap', 'd_star'], sticker: 'st-clinic' },
  },
  {
    n: 3, title: 'שְׁוָא', world: 'פארק הצלילים השקטים', bg: 'assets/bg/s3.webp', mood: 'park', color: '#2fbf71', ambient: 'leaves', landmark: 'assets/map/m3.webp', focus: ['shva'],
    intro: ['ברוכים הבאים לפארק הצלילים השקטים!', 'כאן גר השווא: שתי נקודות קטנות, אחת מעל השנייה.', 'לפעמים השווא שקט, ולפעמים שומעים אותו קצת. בואו נכיר אותו!'],
    activities: [
      A({ id: 's3-teach', engine: 'teach-vowel', title: 'מכירים את השווא', icon: P('bench'), intro: 'זה השווא. בתחילת מילה שומעים אותו קצת, כמו במילה שְׁמַע. באמצע מילה הוא בדרך כלל שקט, כמו במילה יַלְדָּה.', props: { vowels: ['shva'], words: ['יַלְדָּה', 'מַלְכָּה', 'שְׁמַע', 'דְּבַשׁ'] }, pos: [330, 620] }),
      A({ id: 's3-signs', engine: 'pop', skin: 'leaf', title: 'מי עם שווא?', icon: P('../map/m3'), intro: 'עלים נושרים מהעצים! תפסו רק את העלים עם הניקוד שאני מבקש.', rounds: (p) => G.markFindRounds(p, 6, ['shva', 'kamatz', 'patach']), pos: [560, 400] }),
      A({ id: 's3-train', engine: 'build', skin: 'wagon', title: 'רכבת ההברות', icon: P('wagon'), intro: 'חברו את קרונות ההברות כדי לבנות מילה, והרכבת תיסע!', rounds: (p) => G.buildWordRounds(p, 5, 3, ['shva']), pos: [820, 640] }),
      A({ id: 's3-listen', engine: 'choice', skin: 'sign', title: 'מילים מנוקדות', icon: W('bench'), intro: 'הקשיבו למילה, ומצאו את השלט שעליו היא כתובה.', rounds: (p) => G.wordListenRounds(p, 6, 3, ['shva']), pos: [1060, 420] }),
      A({ id: 's3-missing', engine: 'choice', skin: 'card', title: 'הניקוד החסר', icon: W('notebook'), intro: 'חסר חלק במילה! בחרו מה משלים אותה.', rounds: (p) => G.missingRounds(p, 5, 3, ['shva']), props: { masked: true }, pos: [1280, 640] }),
      A({ id: 's3-music', engine: 'build', skin: 'drum', title: 'תופי ההברות', icon: W('drum'), intro: 'כל תוף משמיע הברה! תופפו על ההברות לפי הסדר, ונגנו את המילה.', rounds: (p) => G.buildWordRounds(p, 5, 3, ['shva', 'kamatz', 'patach']), props: { tapOrder: true }, pos: [1400, 380] }),
      A({ id: 's3-pictures', engine: 'catch', title: 'אתגר תפיסת המילים', icon: P('bucket'), intro: 'אתגר! מילים נופלות מהעצים. תפסו בסל רק את המילה שאני אומר!', rounds: (p) => G.wordListenRounds(p, 6, 3, ['shva']), challenge: true, pos: [720, 800] }),
    ],
    finale: 'train', finaleIntro: 'הרכבת הקסומה מחכה! כל מילה שתקראו תוסיף לה קרון. בואו נצא למסע!',
    reward: { medal: 'medal-park', medalName: 'מדליית נהג הרכבת', items: ['d_rocket', 'h_pirate', 'd_ball'], sticker: 'st-park' },
  },
  {
    n: 4, title: 'חִירִיק', world: 'חדר המראות המצחיקות', bg: 'assets/bg/s4.webp', mood: 'mirrors', color: '#e25bb4', ambient: 'bubbles', landmark: 'assets/map/m4.webp', focus: ['hiriq'],
    intro: ['ברוכים הבאים לחדר המראות המצחיקות!', 'כאן גר החיריק: נקודה אחת קטנה מתחת לאות.', 'החיריק אומר אִי, כמו חיוך גדול! תחייכו למראה: אִי!'],
    activities: [
      A({ id: 's4-teach', engine: 'teach-vowel', title: 'מכירים את החיריק', icon: P('mirror'), intro: 'זה החיריק. נקודה אחת מתחת לאות, והיא אומרת אִי. לפעמים בא אחריה יוד.', props: { vowels: ['hiriq'], words: ['פִּיל', 'שִׁיר', 'כִּיס', 'גִּיר'] }, pos: [330, 620] }),
      A({ id: 's4-dot', engine: 'drag', title: 'הצמדת החיריק', icon: P('../map/m4'), intro: 'המראה מחכה לחיוך! הצמידו את הניקוד הנכון לאות.', rounds: (p) => G.healRounds(p, 6, ['hiriq', 'kamatz', 'patach']), props: { mode: 'heal', skin: 'mirror' }, pos: [560, 400] }),
      A({ id: 's4-listen', engine: 'choice', skin: 'mirror', title: 'מראות מדברות', icon: W('mirror'), intro: 'כל מראה אומרת הברה. איזו מראה אמרה את מה ששמעתם?', rounds: (p) => G.syllableListenRounds(p, 6, ['hiriq'], ['kamatz']), pos: [820, 640] }),
      A({ id: 's4-bubbles', engine: 'pop', skin: 'bubble', title: 'בועות סבון', icon: W('soap'), intro: 'בועות סבון! פוצצו את הבועה עם ההברה שתשמעו.', rounds: (p) => G.syllableListenRounds(p, 6, ['hiriq'], ['kamatz', 'patach']), pos: [1060, 420] }),
      A({ id: 's4-build', engine: 'build', skin: 'tube', title: 'בונים מילים', icon: W('elephant'), intro: 'בנו את המילה מההברות!', rounds: (p) => G.buildWordRounds(p, 5, 4, ['hiriq']), pos: [1280, 640] }),
      A({ id: 's4-match', engine: 'choice', skin: 'mirror', title: 'מילה ותמונה', icon: W('pizza'), intro: 'מה מופיע במראה? בחרו את המילה הנכונה.', rounds: (p) => G.wordPictureRounds(p, 6, 4, ['hiriq']), pos: [1400, 380] }),
      A({ id: 's4-memory', engine: 'memory', title: 'זיכרון המראות', icon: W('glasses'), intro: 'משחק זיכרון! מצאו כל מילה והתמונה שלה.', props: { pairs: 'words', station: 4, focus: ['hiriq'] }, challenge: true, pos: [720, 800] }),
    ],
    finale: 'mirror', finaleIntro: 'מראת הקסמים נעולה. כדי לפתוח אותה צריך לקרוא חמש מילים!',
    reward: { medal: 'medal-mirror', medalName: 'מדליית קוסם המראות', items: ['d_lamp', 'h_bow', 'd_picture'], sticker: 'st-mirror' },
  },
  {
    n: 5, title: 'חוֹלָם מָלֵא וְחָסֵר', world: 'מצפה הכוכבים', bg: 'assets/bg/s5.webp', mood: 'space', color: '#5b7cff', ambient: 'stars', landmark: 'assets/map/m5.webp', focus: ['holam'],
    intro: ['ברוכים הבאים למצפה הכוכבים!', 'כאן גר החולם, והוא אומר אוֹ, כמו כשמסתכלים על כוכבים: אוֹ!', 'יש חולם חסר, נקודה למעלה, ויש חולם מלא, עם ו. בואו נכיר!'],
    activities: [
      A({ id: 's5-teach', engine: 'teach-vowel', title: 'מכירים את החולם', icon: P('../map/m5'), intro: 'זה חולם חסר: נקודה מעל האות. וזה חולם מלא: ו עם נקודה. שניהם אומרים אוֹ!', props: { vowels: ['holam'], words: ['דֹּב', 'אוֹר', 'חוֹל', 'כּוֹכָב'] }, pos: [330, 620] }),
      A({ id: 's5-catch', engine: 'catch', title: 'תופסים כוכבים', icon: W('star'), intro: 'כוכבים נופלים! תפסו רק את הכוכב עם ההברה שתשמעו.', skin: 'star', rounds: (p) => G.syllableListenRounds(p, 6, ['holam'], ['hiriq', 'kamatz'], G.INSTR.catchSyllable), pos: [560, 400] }),
      A({ id: 's5-type', engine: 'choice', skin: 'planet', title: 'מלא או חסר?', icon: P('planet1'), intro: 'הסתכלו על המילה: יש בה חולם מלא או חולם חסר?', rounds: (p) => G.holamRounds(p, 6), pos: [820, 640] }),
      A({ id: 's5-fly', engine: 'fly', title: 'הטסת החללית', icon: P('ship'), intro: 'היכנסו לחללית! הטיסו אותה אל הכוכב עם ההברה הנכונה.', rounds: (p) => G.syllableListenRounds(p, 6, ['holam'], ['hiriq', 'patach'], G.INSTR.flyTo), pos: [1060, 420] }),
      A({ id: 's5-missing', engine: 'choice', skin: 'card', title: 'השלמת ניקוד', icon: W('telephone'), intro: 'חסר חלק במילה. מה משלים אותה?', rounds: (p) => G.missingRounds(p, 5, 5, ['holam']), props: { masked: true }, pos: [1280, 640] }),
      A({ id: 's5-meteors', engine: 'build', skin: 'meteor', title: 'מטאורים מתחברים', icon: P('planet3'), intro: 'חברו את המטאורים לפי הסדר ובנו מילה!', rounds: (p) => G.buildWordRounds(p, 5, 5, ['holam']), pos: [1400, 380] }),
      A({ id: 's5-planets', engine: 'drag', title: 'מילה לכוכב הלכת', icon: P('planet2'), intro: 'אתגר! גררו כל מילה אל כוכב הלכת עם התמונה שלה.', rounds: (p) => G.wordPictureRounds(p, 6, 5, ['holam'], 'word-to-picture'), props: { mode: 'word-to-picture', skin: 'planet' }, challenge: true, pos: [720, 800] }),
    ],
    finale: 'rocket', finaleIntro: 'הטיל מוכן לשיגור! קראו את קוד השיגור, ואותי טס לחלל!',
    reward: { medal: 'medal-space', medalName: 'מדליית טייס החלל', items: ['d_globe', 'h_astro', 'd_clock'], sticker: 'st-space' },
  },
  {
    n: 6, title: 'שׁוּרוּק וְקֻבּוּץ', world: 'ממלכת ארמונות החול', bg: 'assets/bg/s6.webp', mood: 'beach', color: '#ffb02e', ambient: 'bubbles', landmark: 'assets/map/m6.webp', focus: ['shuruk', 'kubutz'],
    intro: ['ברוכים הבאים לממלכת ארמונות החול!', 'כאן גרים שני חברים שאומרים אוּ: השורוק, ו עם נקודה באמצע, והקובוץ, שלוש נקודות באלכסון.', 'כל הצלחה תוסיף חלק לארמון החול שלכם!'],
    activities: [
      A({ id: 's6-teach', engine: 'teach-vowel', title: 'מכירים את השורוק והקובוץ', icon: P('shell'), intro: 'זה השורוק, וזה הקובוץ. שניהם אומרים אוּ! מבחינים ביניהם רק לפי הצורה.', props: { vowels: ['shuruk', 'kubutz'], words: ['סוּס', 'תּוּת', 'דֻּבִּי', 'כֻּלָּם'] }, pos: [330, 620] }),
      A({ id: 's6-shells', engine: 'pop', skin: 'shell', title: 'אוספים צדפים', icon: W('seashell'), intro: 'צדפים על החוף! אספו את הצדף עם ההברה שתשמעו.', rounds: (p) => G.syllableListenRounds(p, 6, ['shuruk', 'kubutz'], ['holam', 'hiriq']), pos: [560, 400] }),
      A({ id: 's6-shape', engine: 'pop', skin: 'shell', title: 'שורוק או קובוץ?', icon: P('crab'), intro: 'הסתכלו טוב על הצורה! מצאו את ההברה עם הניקוד שאני מבקש.', rounds: (p) => G.markFindRounds(p, 6, ['shuruk', 'kubutz']), pos: [820, 640] }),
      A({ id: 's6-fishing', engine: 'fishing', title: 'דיג הברות', icon: P('fishrod'), intro: 'זורקים חכה! דוגו את הדג עם המילה שאני אומר.', rounds: (p) => G.wordListenRounds(p, 6, 6, ['shuruk', 'kubutz'], G.INSTR.fishWord), pos: [1060, 420] }),
      A({ id: 's6-build', engine: 'build', skin: 'wagon', title: 'בונים מילים', icon: P('bucket'), intro: 'בנו את המילה מההברות, וכל מילה מוסיפה מגדל לארמון!', rounds: (p) => G.buildWordRounds(p, 5, 6, ['shuruk', 'kubutz']), props: { skinOverride: 'bucket' }, pos: [1280, 640] }),
      A({ id: 's6-dig', engine: 'hidden', title: 'חופרים בחול', icon: W('sand'), intro: 'חפצים מתחבאים בחול! קראו את המילה על הגבעה וחפרו במקום הנכון.', rounds: (p) => G.wordPictureRounds(p, 5, 6, ['shuruk', 'kubutz'], 'picture-to-word'), props: { mode: 'dig' }, challenge: true, pos: [1400, 380] }),
    ],
    finale: 'castle', finaleIntro: 'הארמון כמעט מוכן! בואו נשלים אותו עם המגדלים, הדגלים והגשר!',
    reward: { medal: 'medal-beach', medalName: 'מדליית בונה הארמונות', items: ['d_castle', 'h_crown', 'd_cactus'], sticker: 'st-beach' },
  },
  {
    n: 7, title: 'סֶגּוֹל וְצֵירֵה', world: 'חנות הגלידה של אותי', bg: 'assets/bg/s7.webp', mood: 'icecream', color: '#9b5de5', ambient: 'petals', landmark: 'assets/map/m7.webp', focus: ['segol', 'tsere'],
    intro: ['ברוכים הבאים לחנות הגלידה שלי!', 'היום אתם המוכרים! הלקוחות כותבים הזמנות, ואתם צריכים לקרוא אותן.', 'נכיר את הסגול, שלוש נקודות כמו משולש, ואת הצירה, שתי נקודות זו לצד זו. שניהם אומרים אֶ!'],
    activities: [
      A({ id: 's7-teach', engine: 'teach-vowel', title: 'מכירים את הסגול והצירה', icon: P('../map/m7'), intro: 'זה הסגול, וזה הצירה. שניהם אומרים אֶ. מבחינים ביניהם לפי מספר הנקודות!', props: { vowels: ['segol', 'tsere'], words: ['סֵפֶר', 'לֶחֶם', 'עֵץ', 'פֶּרַח'] }, pos: [330, 620] }),
      A({ id: 's7-sort', engine: 'sort', title: 'מיון לגביעים', icon: W('ice_cream'), intro: 'מיינו את ההברות לשני הגביעים: גביע הסגול וגביע הצירה.', rounds: (p) => G.sortRounds(p, 3, 'segol', 'tsere', 7, 'syllable'), pos: [560, 400] }),
      A({ id: 's7-scoops', engine: 'choice', skin: 'scoop', title: 'כדורי גלידה', icon: P('bigcone'), intro: 'איזה כדור גלידה אומר את ההברה ששמעתם?', rounds: (p) => G.syllableListenRounds(p, 6, ['segol', 'tsere'], ['kamatz', 'hiriq', 'holam']), pos: [820, 640] }),
      A({ id: 's7-cone', engine: 'build', skin: 'scoop', title: 'גביע של מילה', icon: W('ice_cream'), intro: 'בנו מילה מכדורי גלידה! הניחו את הכדורים על הגביע לפי הסדר.', rounds: (p) => G.buildWordRounds(p, 5, 7, ['segol', 'tsere']), pos: [1060, 420] }),
      A({ id: 's7-orders', engine: 'choice', skin: 'customer', title: 'ההזמנות של הלקוחות', icon: P('cust3'), intro: 'לקוח הגיע! קראו את ההזמנה שלו ותנו לו את מה שביקש.', rounds: (p) => G.wordPictureRounds(p, 6, 7, ['segol', 'tsere'], 'word-to-picture'), pos: [1280, 640] }),
      A({ id: 's7-picture', engine: 'race', title: 'מרוץ הגלידה', icon: P('car'), intro: 'אתגר! כל מילה נכונה נותנת למכונית תאוצה. מהר, הגלידה נמסה!', rounds: (p) => G.wordListenRounds(p, 6, 7, ['segol', 'tsere']), challenge: true, pos: [1400, 380] }),
    ],
    finale: 'cone', finaleIntro: 'עכשיו נבנה לאותי את גביע הגלידה הכי גדול בעולם!',
    reward: { medal: 'medal-icecream', medalName: 'מדליית מלך הגלידה', items: ['d_cake', 'h_chef', 'd_beanbag'], sticker: 'st-icecream' },
  },
  {
    n: 8, title: 'אֲנִי קוֹרֵא! מִלִּים רִאשׁוֹנוֹת', world: 'ספריית הקסמים', bg: 'assets/bg/s8.webp', mood: 'library', color: '#c77dff', ambient: 'dust', landmark: 'assets/map/m8.webp', focus: [],
    intro: ['ששש... אנחנו בספריית הקסמים.', 'כאן, כשקוראים מילה, היא יוצאת מהספר ומתעוררת לחיים!', 'אתם כבר מכירים את כל הניקוד. בואו נקרא מילים אמיתיות!'],
    activities: [
      A({ id: 's8-alive', engine: 'choice', skin: 'book', title: 'מילים יוצאות מהספר', icon: P('bigbook_open'), intro: 'קראו את המילה ובחרו את התמונה. היא תקפוץ מהספר!', rounds: (p) => G.wordPictureRounds(p, 6, 8, undefined, 'word-to-picture'), props: { alive: true }, pos: [330, 620] }),
      A({ id: 's8-letters', engine: 'build', skin: 'book', title: 'אותיות מפוזרות', icon: W('notebook'), intro: 'האותיות התפזרו! סדרו אותן ובנו את המילה.', rounds: (p) => G.buildWordRounds(p, 5, 8, undefined, 'letter'), pos: [560, 400] }),
      A({ id: 's8-missing', engine: 'choice', skin: 'card', title: 'האות החסרה', icon: W('pencil'), intro: 'אות אחת ברחה מהמילה! איזו אות חסרה?', rounds: (p) => G.missingRounds(p, 5, 8, undefined, 'letter'), props: { masked: true }, pos: [820, 640] }),
      A({ id: 's8-memory', engine: 'memory', title: 'זיכרון מילים', icon: P('bigbook'), intro: 'משחק זיכרון! מצאו כל מילה והתמונה שלה.', props: { pairs: 'words', station: 8 }, pos: [1060, 420] }),
      A({ id: 's8-listen', engine: 'choice', skin: 'book', title: 'אותי מקריא', icon: W('book'), intro: 'אני אקריא מילה, ואתם תמצאו אותה על המדף!', rounds: (p) => G.wordListenRounds(p, 6, 8), pos: [1280, 640] }),
      A({ id: 's8-maze', engine: 'maze', title: 'מבוך הספרים', icon: P('gate'), intro: 'מבוך! כדי לפתוח כל שער צריך לקרוא את המילה שעליו.', rounds: (p) => G.wordPictureRounds(p, 4, 8, undefined, 'picture-to-word'), challenge: true, pos: [1400, 380] }),
    ],
    finale: 'bigbook', finaleIntro: 'הגיע הזמן לפתוח את ספר הקסמים הגדול!',
    reward: { medal: 'medal-library', medalName: 'מדליית הקורא הגדול', items: ['d_shelf', 'h_wizard', 'd_guitar'], sticker: 'st-library' },
  },
  {
    n: 9, title: 'מְחַבְּרִים מִשְׁפָּטִים', world: 'כפר הבועות המדברות', bg: 'assets/bg/s9.webp', mood: 'village', color: '#18a39a', ambient: 'notes', landmark: 'assets/map/m9.webp', focus: [],
    intro: ['ברוכים הבאים לכפר הבועות המדברות!', 'אוי לא! תושבי הכפר איבדו את הקול. המילים שלהם התפזרו לכל עבר!', 'עזרו להם לחבר את המילים למשפטים, והם יוכלו לדבר שוב!'],
    activities: [
      A({ id: 's9-order', engine: 'build', skin: 'speech', title: 'מסדרים משפט', icon: P('../map/m9'), intro: 'המילים התבלבלו! סדרו אותן למשפט.', rounds: (p) => G.orderSentenceRounds(p, 5, 9), props: { sentence: true }, pos: [330, 620] }),
      A({ id: 's9-picture', engine: 'choice', skin: 'card', title: 'משפט ותמונה', icon: P('villager1'), intro: 'קראו את המשפט ובחרו את התמונה המתאימה.', rounds: (p) => G.sentencePictureRounds(p, 6, 9), props: { sentence: true }, pos: [560, 400] }),
      A({ id: 's9-fill', engine: 'choice', skin: 'speech', title: 'המילה החסרה', icon: P('villager2'), intro: 'במשפט חסרה מילה. איזו מילה משלימה אותו?', rounds: (p) => G.fillSentenceRounds(p, 6, 9), props: { masked: true, sentence: true }, pos: [820, 640] }),
      A({ id: 's9-scene', engine: 'scene', title: 'מה קורה פה?', icon: W('elephant'), intro: 'הסתכלו על ההצגה! איזה משפט מתאר את מה שקורה?', rounds: (p) => G.sceneRounds(p, 5), pos: [1060, 420] }),
      A({ id: 's9-silly', engine: 'choice', skin: 'speech', title: 'משפטים מצחיקים', icon: P('villager3'), intro: 'חלק מהמשפטים הגיוניים, וחלק מצחיקים ולא יכולים לקרות! מה זה?', rounds: (p) => G.sillyRounds(p, 6), props: { sentence: true, silly: true }, pos: [1280, 640] }),
      A({ id: 's9-command', engine: 'command', title: 'קוראים ועושים', icon: P('villager4'), intro: 'אתגר! קראו את ההוראה, לחצו עליה, ואני אעשה בדיוק מה שכתוב!', rounds: () => G.commandRounds(6), challenge: true, pos: [1400, 380] }),
    ],
    finale: 'party', finaleIntro: 'כל תושבי הכפר יכולים לדבר שוב! בואו לחגיגה בכיכר!',
    reward: { medal: 'medal-village', medalName: 'מדליית מחבר המשפטים', items: ['d_drum', 'h_flower', 'd_table'], sticker: 'st-village' },
  },
  {
    n: 10, title: 'קוֹרְאִים סִפּוּר וּמְבִינִים', world: 'ממלכת הסיפורים', bg: 'assets/bg/s10.webp', mood: 'story', color: '#ff9f1c', ambient: 'fireflies', landmark: 'assets/map/m10.webp', focus: [],
    intro: ['ברוכים הבאים לממלכת הסיפורים!', 'כאן אתם הגיבורים. כל סיפור שתקראו יקרב אותנו לאוצר הגדול.', 'אבל אוי... אוצר האותיות הקסום שלי נעלם! נצטרך לקרוא רמזים כדי למצוא אותו.'],
    activities: [
      A({ id: 's10-balloon', engine: 'story', title: 'אותי והבלון', icon: P('../decor/d_balloons'), intro: 'בואו נקרא את הסיפור: אותי והבלון.', props: { story: 'balloon' }, pos: [330, 620] }),
      A({ id: 's10-icecream', engine: 'story', title: 'הגלידה של הפיל', icon: P('bigcone'), intro: 'בואו נקרא את הסיפור: הגלידה של הפיל.', props: { story: 'icecream' }, pos: [560, 400] }),
      A({ id: 's10-order', engine: 'story-order', title: 'סדר הסיפור', icon: W('book'), intro: 'סדרו את התמונות לפי הסדר שבו הדברים קרו בסיפור.', props: { story: 'balloon' }, pos: [820, 640] }),
      A({ id: 's10-star', engine: 'story', title: 'הכוכב שנפל', icon: W('star'), intro: 'בואו נקרא את הסיפור: הכוכב שנפל.', props: { story: 'star' }, pos: [1060, 420] }),
      A({ id: 's10-book', engine: 'story', title: 'הספר שברח', icon: P('bigbook'), intro: 'בואו נקרא את הסיפור: הספר שברח.', props: { story: 'book' }, pos: [1280, 640] }),
      A({ id: 's10-party', engine: 'story', title: 'יום הולדת בכפר', icon: W('cake'), intro: 'בואו נקרא את הסיפור: יום הולדת בכפר.', props: { story: 'party' }, pos: [1400, 380] }),
      A({ id: 's10-snow', engine: 'story', title: 'שלג במדבר', icon: W('camel'), intro: 'בואו נקרא את הסיפור: שלג במדבר.', props: { story: 'snow' }, challenge: true, pos: [720, 800] }),
    ],
    finale: 'treasure', finaleIntro: 'הגיע הזמן לחפש את אוצר האותיות! קראו כל רמז, ומצאו לאן ללכת.',
    reward: { medal: 'medal-story', medalName: 'גביע קורא הסיפורים', items: ['d_bed', 'h_crown', 'd_toybox'], sticker: 'st-story' },
  },
];

export const stationByN = (n: number) => STATIONS.find((s) => s.n === n)!;
