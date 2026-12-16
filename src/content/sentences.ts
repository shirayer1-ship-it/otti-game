import { analyzeVowels, stationForVowels } from './niqqud';

/** Animation verbs understood by <SceneAnimation/>. */
export type SceneVerb = 'eat' | 'ride' | 'read' | 'play' | 'sleep' | 'jump' | 'dance' | 'drink' | 'wear' | 'fly' | 'swim' | 'run' | 'sing';

export interface Sentence {
  id: string;
  text: string;
  station: number;           // computed from nikud
  silly?: boolean;           // "funny / impossible" sentence (for the silly-sentence game)
  scene?: { subj: string; verb: SceneVerb; obj?: string }; // word ids (en-slugs) of illustrated words
  picture?: string;          // word id whose picture illustrates the sentence
  command?: OttiCommand;     // "read and do" instruction for Otti
}

export type OttiCommand = 'jump' | 'dance' | 'sleep' | 'laugh' | 'wave' | 'spin' | 'think' | 'sing';

type Raw = [string, Partial<Omit<Sentence, 'id' | 'text' | 'station'>>?];
const S = (subj: string, verb: SceneVerb, obj?: string, silly?: boolean) => ({ scene: { subj, verb, obj }, silly, picture: subj });

const RAW: Raw[] = [
  // ----- animated scene sentences (groups share a subject, so they can be compared) -----
  ['הַפִּיל אוֹכֵל בָּנָנָה.', S('elephant', 'eat', 'banana')],
  ['הַפִּיל אוֹכֵל נַעַל.', S('elephant', 'eat', 'shoe', true)],
  ['הַפִּיל רוֹכֵב עַל אוֹפַנַּיִם.', S('elephant', 'ride', 'bicycle', true)],
  ['הַפִּיל קוֹרֵא סֵפֶר.', S('elephant', 'read', 'book', true)],
  ['הֶחָתוּל שׁוֹתֶה חָלָב.', S('cat', 'drink', 'milk')],
  ['הֶחָתוּל מְשַׂחֵק בְּכַדּוּר.', S('cat', 'play', 'ball')],
  ['הֶחָתוּל יָשֵׁן.', S('cat', 'sleep')],
  ['הֶחָתוּל רוֹכֵב עַל סוּס.', S('cat', 'ride', 'horse', true)],
  ['הַקּוֹף אוֹכֵל תַּפּוּחַ.', S('monkey', 'eat', 'apple')],
  ['הַקּוֹף קוֹפֵץ.', S('monkey', 'jump')],
  ['הַקּוֹף חוֹבֵשׁ כּוֹבַע.', S('monkey', 'wear', 'hat')],
  ['הַקּוֹף אוֹכֵל שָׁעוֹן.', S('monkey', 'eat', 'clock', true)],
  ['הַיַּלְדָּה קוֹרֵאת סֵפֶר.', S('girl', 'read', 'book')],
  ['הַיַּלְדָּה רוֹקֶדֶת.', S('girl', 'dance')],
  ['הַיַּלְדָּה אוֹכֶלֶת גְּלִידָה.', S('girl', 'eat', 'ice_cream')],
  ['הַיַּלְדָּה רוֹכֶבֶת עַל אוֹפַנַּיִם.', S('girl', 'ride', 'bicycle')],
  ['הַיֶּלֶד מְשַׂחֵק בְּכַדּוּר.', S('boy', 'play', 'ball')],
  ['הַיֶּלֶד אוֹכֵל פִּיצָה.', S('boy', 'eat', 'pizza')],
  ['הַיֶּלֶד יָשֵׁן.', S('boy', 'sleep')],
  ['הַיֶּלֶד רוֹכֵב עַל פִּיל.', S('boy', 'ride', 'elephant', true)],
  ['הַכֶּלֶב רָץ.', S('dog', 'run')],
  ['הַכֶּלֶב אוֹכֵל עוּגָה.', S('dog', 'eat', 'cake')],
  ['הַכֶּלֶב קוֹרֵא עִתּוֹן.', S('dog', 'read', 'newspaper', true)],
  ['הַדֹּב אוֹכֵל דְּבַשׁ.', S('bear', 'eat', 'honey')],
  ['הַדֹּב רוֹקֵד.', S('bear', 'dance')],
  ['הַדֹּב מְשַׂחֵק בְּתוֹף.', S('bear', 'play', 'drum')],
  ['הָאַרְנָב אוֹכֵל גֶּזֶר.', S('rabbit', 'eat', 'carrot')],
  ['הָאַרְנָב קוֹפֵץ.', S('rabbit', 'jump')],
  ['הָאַרְנָב אוֹכֵל פִּיצָה.', S('rabbit', 'eat', 'pizza', true)],
  ['הַצְּפַרְדֵּעַ קוֹפֶצֶת.', S('frog', 'jump')],
  ['הַצְּפַרְדֵּעַ שׂוֹחָה.', S('frog', 'swim')],
  ['הַדָּג שׂוֹחֶה.', S('fish', 'swim')],
  ['הַדָּג רוֹכֵב עַל אוֹפַנַּיִם.', S('fish', 'ride', 'bicycle', true)],
  ['הַצִּפּוֹר עָפָה.', S('bird', 'fly')],
  ['הַצִּפּוֹר שָׁרָה.', S('bird', 'sing')],
  ['הַצָּב יָשֵׁן.', S('turtle', 'sleep')],
  ['הַצָּב אוֹכֵל חַסָּה.', S('turtle', 'eat', 'lettuce')],
  ['הָאַרְיֵה רוֹקֵד.', S('lion', 'dance')],
  ['הָאַרְיֵה חוֹבֵשׁ כֶּתֶר.', S('lion', 'wear', 'crown')],
  ['הָעַכְבָּר אוֹכֵל גְּבִינָה.', S('mouse', 'eat', 'cheese')],
  ['הָעַכְבָּר רוֹכֵב עַל חָתוּל.', S('mouse', 'ride', 'cat', true)],
  ['הַפַּנְדָּה אוֹכֶלֶת אֲבַטִּיחַ.', S('panda', 'eat', 'watermelon')],
  ['הַסּוּס רָץ.', S('horse', 'run')],
  ['הַסּוּס אוֹכֵל תַּפּוּחַ.', S('horse', 'eat', 'apple')],

  // ----- first sentences (early vowels) -----
  ['אַבָּא בָּא.', { picture: 'dad' }],
  ['סַבָּא שָׁר.', { picture: 'grandpa' }],
  ['דָּג צָף בַּיָּם.', { picture: 'fish' }],
  ['צָב קָטָן.', { picture: 'turtle' }],
  ['גָּמָל רָץ.', { picture: 'camel' }],
  ['נָחָשׁ זָז.', { picture: 'snake' }],
  ['הַכַּד חַם.', { picture: 'jug' }],
  ['חָלָב קַר.', { picture: 'milk' }],
  ['אָדָם רָץ לַגַּן.', { picture: 'garden' }],
  ['פָּרָה אָכְלָה.', { picture: 'cow' }],
  ['יַלְדָּה רָצָה.', { picture: 'girl' }],
  ['מַלְכָּה בָּאָה.', { picture: 'queen' }],
  ['סַבְתָּא קָרְאָה.', { picture: 'grandma' }],
  ['אַרְנָב קָפַץ לַגַּן.', { picture: 'rabbit' }],
  ['פַּרְפַּר טָס.', { picture: 'butterfly' }],
  ['הַפִּיל בַּבַּיִת.', { picture: 'elephant' }],
  ['אִמָּא שָׁרָה שִׁיר.', { picture: 'mom' }],
  ['מִי בַּגַּן?', { picture: 'garden' }],
  ['הַתִּיק בַּכִּתָּה.', { picture: 'school_bag' }],
  ['דָּג בַּמַּיִם.', { picture: 'fish' }],
  ['הַדֹּב גָּדוֹל.', { picture: 'bear' }],
  ['שָׁלוֹם, אִמָּא!', { picture: 'mom' }],
  ['הַמָּטוֹס טָס.', { picture: 'airplane' }],
  ['יוֹם טוֹב!'],
  ['כּוֹכָב בַּשָּׁמַיִם.', { picture: 'star' }],
  ['הַצִּפּוֹר עַל הַחַלּוֹן.', { picture: 'bird' }],
  ['הֶחָתוּל עַל הַשֻּׁלְחָן.', { picture: 'cat' }],
  ['כֻּלָּם בַּסֻּכָּה.', { picture: 'sukkah' }],
  ['הַכַּדּוּר בַּגַּן.', { picture: 'ball' }],
  ['דֻּבִּי בַּמִּטָּה.', { picture: 'teddy_bear' }],
  ['תּוּת אָדֹם.', { picture: 'strawberry' }],

  // ----- everyday sentences -----
  ['יֵשׁ לִי כֶּלֶב קָטָן.', { picture: 'dog' }],
  ['הַשֶּׁמֶשׁ חַמָּה.', { picture: 'sun' }],
  ['אֲנִי אוֹהֵב גְּלִידָה.', { picture: 'ice_cream' }],
  ['הַגֶּשֶׁם יוֹרֵד.', { picture: 'rain' }],
  ['הַבַּיִת שֶׁל סַבְתָּא גָּדוֹל.', { picture: 'house' }],
  ['אוֹתִי אוֹהֵב לִקְרֹא.', { picture: 'book' }],
  ['הַפֶּרַח אָדֹם.', { picture: 'flower' }],
  ['הַיָּרֵחַ בַּשָּׁמַיִם.', { picture: 'crescent_moon' }],
  ['הַדָּג שׂוֹחֶה בַּיָּם.', { picture: 'fish' }],
  ['יֵשׁ עוּגָה עַל הַשֻּׁלְחָן.', { picture: 'cake' }],
  ['הַיְּלָדִים בַּגַּן.', { picture: 'garden' }],
  ['אַבָּא נוֹהֵג בִּמְכוֹנִית.', { picture: 'car' }],
  ['הַתַּפּוּחַ אָדֹם וּמָתוֹק.', { picture: 'apple' }],
  ['הֶחָתוּל יָשֵׁן עַל הַכִּסֵּא.', { picture: 'cat' }],
  ['אִמָּא קוֹנָה לֶחֶם.', { picture: 'bread' }],
  ['הַכֶּלֶב נוֹבֵחַ.', { picture: 'dog' }],
  ['הַפַּרְפַּר עַל הַפֶּרַח.', { picture: 'butterfly' }],
  ['הַשָּׁעוֹן עַל הַקִּיר.', { picture: 'clock' }],
  ['הָרַכֶּבֶת נוֹסַעַת מַהֵר.', { picture: 'train' }],
  ['אֲנִי שׁוֹתֶה מַיִם.', { picture: 'water' }],
  ['הַכּוֹכָבִים זוֹרְחִים בַּלַּיְלָה.', { picture: 'night' }],
  ['הַגְּלִידָה קָרָה וּמְתוּקָה.', { picture: 'ice_cream' }],
  ['סַבָּא מְסַפֵּר סִפּוּר.', { picture: 'grandpa' }],
  ['הַיַּלְדָּה מְצַיֶּרֶת פֶּרַח.', { picture: 'flower' }],
  ['הַדְּבוֹרָה עָפָה אֶל הַפֶּרַח.', { picture: 'bee' }],
  ['הַיָּם כָּחֹל.', { picture: 'sea' }],
  ['הַבָּנָנָה צְהֻבָּה.', { picture: 'banana' }],
  ['הַשֶּׁלֶג לָבָן.', { picture: 'snow' }],
  ['אוֹתִי רוֹקֵד בַּגַּן.', { picture: 'garden' }],
  ['אוֹתִי מְחַפֵּשׂ אוֹצָר.', { picture: 'map' }],
  ['הַמַּפְתֵּחַ בַּכִּיס.', { picture: 'key' }],
  ['הַיֶּלֶד פּוֹתֵחַ אֶת הַדֶּלֶת.', { picture: 'door' }],
  ['הַמֶּלֶךְ יוֹשֵׁב עַל הַכִּסֵּא.', { picture: 'king' }],
  ['הַנְּסִיכָה רוֹקֶדֶת בָּאַרְמוֹן.', { picture: 'princess' }],
  ['הַדֹּב יָשֵׁן בַּמְּעָרָה.', { picture: 'cave' }],
  ['הַתַּרְנְגוֹל קָם בַּבֹּקֶר.', { picture: 'rooster' }],
  ['הַצָּב הוֹלֵךְ לְאַט.', { picture: 'turtle' }],
  ['הָאַרְנָב רָץ מַהֵר.', { picture: 'rabbit' }],
  ['הַיְּלָדִים בּוֹנִים אַרְמוֹן מֵחוֹל.', { picture: 'sand' }],
  ['הַסַּרְטָן הוֹלֵךְ עַל הַחוֹף.', { picture: 'crab' }],
  ['יֵשׁ גַּלִּים בַּיָּם.', { picture: 'wave' }],
  ['אֲנִי אוֹהֶבֶת לִקְרֹא סְפָרִים.', { picture: 'book' }],
  ['הַקֶּשֶׁת בַּשָּׁמַיִם.', { picture: 'rainbow' }],
  ['הַתֻּכִּי מְדַבֵּר.', { picture: 'parrot' }],
  ['הַיַּנְשׁוּף עֵר בַּלַּיְלָה.', { picture: 'owl' }],
  ['הַשּׁוּעָל רָעֵב.', { picture: 'fox' }],
  ['הַשַּׁבְלוּל זוֹחֵל לְאַט.', { picture: 'snail' }],
  ['הַקִּפּוֹד קָטָן.', { picture: 'hedgehog' }],
  ['הַמָּטוֹס בֵּין הָעֲנָנִים.', { picture: 'airplane' }],
  ['הַסְּפִינָה בַּיָּם.', { picture: 'sailing_boat' }],
  ['הַגַּמָּד בַּגַּן.', { picture: 'garden_gnome' }],
  ['הַמַּתָּנָה בַּקֻּפְסָה.', { picture: 'gift_box' }],

  // ----- silly sentences -----
  ['הַדָּג טָס בַּשָּׁמַיִם.', { silly: true, picture: 'fish' }],
  ['הֶחָתוּל קוֹרֵא עִתּוֹן.', { silly: true, picture: 'cat' }],
  ['הַבַּיִת אוֹכֵל עוּגָה.', { silly: true, picture: 'house' }],
  ['הַגְּלִידָה חַמָּה מְאוֹד.', { silly: true, picture: 'ice_cream' }],
  ['הַשֶּׁלֶג שָׁחֹר.', { silly: true, picture: 'snow' }],
  ['הַפָּרָה טָסָה בַּשָּׁמַיִם.', { silly: true, picture: 'cow' }],
  ['הַכֶּלֶב מְדַבֵּר בַּטֶּלֶפוֹן.', { silly: true, picture: 'dog' }],
  ['הַבָּנָנָה כְּחֻלָּה.', { silly: true, picture: 'banana' }],
  ['הַיֶּלֶד שׁוֹתֶה נַעַל.', { silly: true, picture: 'shoe' }],
  ['הָעֵץ רוֹקֵד בַּמִּטְבָּח.', { silly: true, picture: 'tree' }],
  ['הַצָּב רָץ מַהֵר מִמָּטוֹס.', { silly: true, picture: 'turtle' }],
  ['הַפִּיל יָשֵׁן בְּתוֹךְ כּוֹס.', { silly: true, picture: 'elephant' }],

  // ----- "read and do" commands for Otti -----
  ['אוֹתִי, קְפֹץ!', { command: 'jump' }],
  ['אוֹתִי, רְקֹד!', { command: 'dance' }],
  ['אוֹתִי, לֵךְ לִישֹׁן!', { command: 'sleep' }],
  ['אוֹתִי, צְחַק!', { command: 'laugh' }],
  ['אוֹתִי, נוֹפֵף בַּיָּד!', { command: 'wave' }],
  ['אוֹתִי, הִסְתּוֹבֵב!', { command: 'spin' }],
  ['אוֹתִי, חֲשֹׁב!', { command: 'think' }],
  ['אוֹתִי, שִׁיר שִׁיר!', { command: 'sing' }],
];

export const SENTENCES: Sentence[] = RAW.map(([text, extra = {}], i) => ({
  id: `s${String(i + 1).padStart(3, '0')}`,
  text,
  station: stationForVowels(analyzeVowels(text)),
  ...extra,
}));

/** Splits a sentence into words (keeps trailing punctuation attached to the last word). */
export const sentenceWords = (t: string) => t.split(/\s+/).filter(Boolean);
export const sceneSentences = () => SENTENCES.filter((s) => s.scene);
export const sentenceById = (id: string) => SENTENCES.find((s) => s.id === id);
