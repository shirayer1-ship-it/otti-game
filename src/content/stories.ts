/**
 * Original short stories for station 10 ("קוראים סיפור ומבינים").
 * Each page has an illustration (generated background, Otti is drawn on top by the game).
 * NOTE: texts were written with full nikud and should be proof-read by a reading specialist before wide release.
 */

export interface StoryQuestion {
  q: string;
  options: string[];      // first option is the correct one (the game shuffles)
  kind: 'who' | 'what' | 'where' | 'when' | 'why' | 'feeling';
}

export interface StoryPage {
  text: string;
  image: string;          // assets/stories/<story>_<n>.webp
  otti?: 'left' | 'right' | 'center' | 'none';
  ottiMood?: 'happy' | 'surprised' | 'laugh' | 'think' | 'sad' | 'dance' | 'jump';
}

export interface Story {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  cover: string;
  pages: StoryPage[];
  questions: StoryQuestion[];
  prompts: string[];      // illustration prompts (used by tools/stories.py)
}

const img = (id: string, n: number) => `assets/stories/${id}_${n}.webp`;

const mk = (id: string, title: string, level: Story['level'], pages: [string, string, StoryPage['otti']?, StoryPage['ottiMood']?][], questions: StoryQuestion[]): Story => ({
  id, title, level, cover: img(id, 1), questions,
  pages: pages.map(([text, , otti = 'right', ottiMood = 'happy'], i) => ({ text, image: img(id, i + 1), otti, ottiMood })),
  prompts: pages.map(([, p]) => p),
});

export const STORIES: Story[] = [
  mk('balloon', 'אוֹתִי וְהַבַּלּוֹן', 1, [
    ['אוֹתִי מָצָא בַּלּוֹן סָגֹל.', 'a single shiny purple balloon tied to a flower in a sunny meadow', 'right', 'happy'],
    ['הָרוּחַ בָּאָה, וְהַבַּלּוֹן עָף לַשָּׁמַיִם!', 'a purple balloon flying up into a windy blue sky with swirling wind and leaves', 'left', 'surprised'],
    ['אוֹתִי קָפַץ וְקָפַץ, אֲבָל הַבַּלּוֹן עָף גָּבוֹהַּ.', 'a purple balloon very high in the sky above treetops, seen from the meadow', 'center', 'jump'],
    ['צִפּוֹר קְטַנָּה תָּפְסָה אֶת הַבַּלּוֹן וְהֵבִיאָה אוֹתוֹ לְאוֹתִי.', 'a cute little blue bird flying down holding the string of a purple balloon in its beak', 'right', 'surprised'],
    ['אוֹתִי צָחַק: "תּוֹדָה, צִפּוֹר!"', 'a cute little blue bird sitting on a branch next to a purple balloon, sunny meadow', 'left', 'laugh'],
  ], [
    { q: 'מָה מָצָא אוֹתִי?', options: ['בַּלּוֹן', 'כַּדּוּר', 'סֵפֶר'], kind: 'what' },
    { q: 'אֵיזֶה צֶבַע הָיָה הַבַּלּוֹן?', options: ['סָגֹל', 'צָהֹב', 'כָּחֹל'], kind: 'what' },
    { q: 'מִי הֵבִיאָה אֶת הַבַּלּוֹן?', options: ['הַצִּפּוֹר', 'הַפִּיל', 'הֶחָתוּל'], kind: 'who' },
    { q: 'אֵיךְ הִרְגִּישׁ אוֹתִי בַּסּוֹף?', options: ['שָׂמֵחַ', 'עָצֵב', 'כּוֹעֵס'], kind: 'feeling' },
  ]),
  mk('icecream', 'הַגְּלִידָה שֶׁל הַפִּיל', 1, [
    ['פִּיל גָּדוֹל בָּא לַחֲנוּת הַגְּלִידָה שֶׁל אוֹתִי.', 'a big friendly grey elephant arriving at a pastel ice cream shop counter', 'left', 'surprised'],
    ['"אֲנִי רוֹצֶה גְּלִידָה גְּדוֹלָה מְאוֹד!" אָמַר הַפִּיל.', 'a big grey elephant pointing its trunk at ice cream tubs behind a counter, excited', 'left', 'think'],
    ['אוֹתִי שָׂם כַּדּוּר וְעוֹד כַּדּוּר וְעוֹד כַּדּוּר – עַד הַתִּקְרָה!', 'an extremely tall wobbly tower of colorful ice cream scoops on a cone reaching the ceiling of an ice cream shop', 'right', 'jump'],
    ['אוּפְּס! הַגְּלִידָה נָפְלָה עַל הָרֹאשׁ שֶׁל הַפִּיל.', 'a grey elephant with colorful ice cream scoops splattered on its head, funny', 'right', 'surprised'],
    ['הַפִּיל צָחַק וְאָכַל אֶת הַגְּלִידָה עִם הַחֶדֶק.', 'a happy laughing grey elephant eating ice cream with its trunk', 'left', 'laugh'],
  ], [
    { q: 'מִי בָּא לַחֲנוּת?', options: ['פִּיל', 'קוֹף', 'דֹּב'], kind: 'who' },
    { q: 'מָה רָצָה הַפִּיל?', options: ['גְּלִידָה גְּדוֹלָה', 'פִּיצָה', 'תַּפּוּחַ'], kind: 'what' },
    { q: 'עַל מָה נָפְלָה הַגְּלִידָה?', options: ['עַל הָרֹאשׁ שֶׁל הַפִּיל', 'עַל הַשֻּׁלְחָן', 'עַל אוֹתִי'], kind: 'where' },
    { q: 'בַּמֶּה אָכַל הַפִּיל אֶת הַגְּלִידָה?', options: ['בַּחֶדֶק', 'בְּכַף', 'בְּמַזְלֵג'], kind: 'what' },
  ]),
  mk('star', 'הַכּוֹכָב שֶׁנָּפַל', 2, [
    ['בַּלַּיְלָה, כּוֹכָב קָטָן נָפַל מִן הַשָּׁמַיִם.', 'a tiny glowing yellow star with a sparkly trail falling from a purple night sky over the sea', 'none'],
    ['הוּא נָחַת עַל הַחוֹף, לְיַד סַרְטָן אָדֹם.', 'a tiny glowing star lying on the sand of a beach at night next to a cute red crab', 'left', 'surprised'],
    ['"אֲנִי רוֹצֶה הַבַּיְתָה," בָּכָה הַכּוֹכָב.', 'a tiny sad glowing star with a tear on the beach at night, looking up to the starry sky', 'right', 'sad'],
    ['אוֹתִי בָּנָה חֲלָלִית מֵחוֹל וּמִצְּדָפִים.', 'a small rocket ship made of sand decorated with seashells on a beach at night', 'left', 'think'],
    ['שָׁלֹשׁ, שְׁתַּיִם, אַחַת – שִׁגּוּר! הַכּוֹכָב חָזַר לַשָּׁמַיִם וְזָרַח חָזָק.', 'a sand rocket launching into a starry night sky with a bright happy star shining above, sparkles', 'right', 'dance'],
  ], [
    { q: 'מָתַי נָפַל הַכּוֹכָב?', options: ['בַּלַּיְלָה', 'בַּבֹּקֶר', 'בַּצָּהֳרַיִם'], kind: 'when' },
    { q: 'אֵיפֹה נָחַת הַכּוֹכָב?', options: ['עַל הַחוֹף', 'בַּגַּן', 'עַל הַגַּג'], kind: 'where' },
    { q: 'לָמָּה בָּכָה הַכּוֹכָב?', options: ['הוּא רָצָה הַבַּיְתָה', 'הוּא הָיָה רָעֵב', 'הוּא הָיָה עָיֵף'], kind: 'why' },
    { q: 'מִמָּה בָּנָה אוֹתִי חֲלָלִית?', options: ['מֵחוֹל וּמִצְּדָפִים', 'מִנְּיָר', 'מֵעֵץ'], kind: 'what' },
  ]),
  mk('book', 'הַסֵּפֶר שֶׁבָּרַח', 2, [
    ['בַּסִּפְרִיָּה שֶׁל אוֹתִי גָּר סֵפֶר שׁוֹבָב.', 'a cute mischievous purple book with a smiling face on a library shelf among other books', 'left', 'happy'],
    ['יוֹם אֶחָד הַסֵּפֶר קָפַץ מֵהַמַּדָּף וּבָרַח!', 'a purple book with little legs jumping off a library shelf and running away, motion lines', 'right', 'surprised'],
    ['הָאוֹתִיּוֹת נָפְלוּ מִמֶּנּוּ עַל הָרִצְפָּה.', 'many colorful glowing alphabet shaped pieces scattered on a wooden library floor, abstract symbols', 'left', 'think'],
    ['אוֹתִי וְהַחֲבֵרִים אָסְפוּ אֶת כָּל הָאוֹתִיּוֹת.', 'cute small animals (a bunny, a hedgehog and a bird) collecting colorful glowing pieces into a basket in a library', 'right', 'jump'],
    ['הֵם הֶחֱזִירוּ אוֹתָן לַסֵּפֶר, וְהַסִּפּוּר חָזַר לִהְיוֹת שָׁלֵם.', 'an open glowing magic book with light and sparkles bursting from its pages in a cozy library', 'left', 'dance'],
  ], [
    { q: 'אֵיפֹה גָּר הַסֵּפֶר?', options: ['בַּסִּפְרִיָּה', 'בַּיָּם', 'בַּחֲלָל'], kind: 'where' },
    { q: 'מָה עָשָׂה הַסֵּפֶר?', options: ['קָפַץ וּבָרַח', 'יָשַׁן', 'שָׁר שִׁיר'], kind: 'what' },
    { q: 'מָה נָפַל מֵהַסֵּפֶר?', options: ['אוֹתִיּוֹת', 'תַּפּוּחִים', 'כּוֹכָבִים'], kind: 'what' },
    { q: 'מִי עָזַר לְאוֹתִי?', options: ['הַחֲבֵרִים', 'הַמֶּלֶךְ', 'אַף אֶחָד'], kind: 'who' },
  ]),
  mk('party', 'יוֹם הֻלֶּדֶת בַּכְּפָר', 3, [
    ['הַיּוֹם יֵשׁ לְאוֹתִי יוֹם הֻלֶּדֶת.', 'a cozy round bedroom in the morning with sunlight and a calendar with a circled day, a small wrapped present on a table', 'center', 'happy'],
    ['אוֹתִי הָלַךְ לַכְּפָר, אֲבָל לֹא רָאָה אַף אֶחָד.', 'an empty whimsical village square of round mushroom houses with no one around, quiet morning', 'right', 'think'],
    ['"אֵיפֹה כֻּלָּם?" שָׁאַל אוֹתִי בְּשֶׁקֶט.', 'an empty village square with closed round doors and a few hiding shadows behind a fountain', 'left', 'sad'],
    ['פִּתְאוֹם כֻּלָּם קָפְצוּ וְצָעֲקוּ: "הַפְתָּעָה!"', 'cute round colorful blob creatures jumping out from behind houses with confetti and party hats, surprise party', 'center', 'surprised'],
    ['הָיְתָה עוּגָה גְּדוֹלָה, בַּלּוֹנִים וּמוּזִיקָה. אוֹתִי רָקַד כָּל הַלַּיְלָה.', 'a festive village party at night with a giant birthday cake, balloons, string lights and dancing blob creatures', 'right', 'dance'],
  ], [
    { q: 'מָה הָיָה לְאוֹתִי הַיּוֹם?', options: ['יוֹם הֻלֶּדֶת', 'חֻפְשָׁה', 'טִיּוּל'], kind: 'what' },
    { q: 'לָמָּה אוֹתִי לֹא רָאָה אַף אֶחָד?', options: ['כֻּלָּם הִתְחַבְּאוּ', 'כֻּלָּם יָשְׁנוּ', 'כֻּלָּם נָסְעוּ'], kind: 'why' },
    { q: 'מָה צָעֲקוּ כֻּלָּם?', options: ['הַפְתָּעָה!', 'לַיְלָה טוֹב!', 'בֹּקֶר טוֹב!'], kind: 'what' },
    { q: 'מָה עָשָׂה אוֹתִי בַּמְּסִבָּה?', options: ['רָקַד', 'יָשַׁן', 'בָּכָה'], kind: 'what' },
  ]),
  mk('snow', 'שֶׁלֶג בַּמִּדְבָּר', 3, [
    ['גָּמָל קָטָן גָּר בַּמִּדְבָּר הַחַם.', 'a cute small camel standing in a warm golden sand desert with dunes and a palm tree', 'left', 'happy'],
    ['הוּא חָלַם לִרְאוֹת שֶׁלֶג לָבָן.', 'a cute small camel sleeping under a palm tree dreaming, a dream bubble with snowy mountains', 'right', 'think'],
    ['אוֹתִי הֵבִיא לוֹ מְקָרֵר קָסוּם.', 'a magical glowing turquoise refrigerator standing in the middle of a sand desert, sparkles', 'left', 'jump'],
    ['פָּתְחוּ אֶת הַדֶּלֶת – וְשֶׁלֶג עָף לְכָל הַכִּווּנִים!', 'an open magical refrigerator in the desert blasting swirling snowflakes everywhere, a camel surprised', 'center', 'surprised'],
    ['הַגָּמָל בָּנָה אִישׁ שֶׁלֶג רִאשׁוֹן בַּמִּדְבָּר וְצָחַק.', 'a happy camel next to a small snowman standing on desert sand dunes under the sun', 'right', 'laugh'],
  ], [
    { q: 'אֵיפֹה גָּר הַגָּמָל?', options: ['בַּמִּדְבָּר', 'בַּיַּעַר', 'בַּיָּם'], kind: 'where' },
    { q: 'עַל מָה חָלַם הַגָּמָל?', options: ['עַל שֶׁלֶג', 'עַל גְּלִידָה', 'עַל מָטוֹס'], kind: 'what' },
    { q: 'מָה הֵבִיא אוֹתִי?', options: ['מְקָרֵר קָסוּם', 'מִטְרִיָּה', 'סֵפֶר'], kind: 'what' },
    { q: 'מָה בָּנָה הַגָּמָל?', options: ['אִישׁ שֶׁלֶג', 'אַרְמוֹן חוֹל', 'בַּיִת'], kind: 'what' },
  ]),
];

/** Treasure-hunt clues for the grand finale. `answer` is a location id drawn by <TreasureHunt/>. */
export const TREASURE_CLUES: { text: string; answer: string; options: string[] }[] = [
  { text: 'הָרֶמֶז הָרִאשׁוֹן מְחַכֶּה מִתַּחַת לָעֵץ הַגָּדוֹל.', answer: 'tree', options: ['tree', 'bridge', 'sailing_boat'] },
  { text: 'עַכְשָׁו לְכוּ אֶל הַגֶּשֶׁר שֶׁעַל הַנָּהָר.', answer: 'bridge', options: ['house', 'bridge', 'tree'] },
  { text: 'הַמַּפְתֵּחַ מִסְתַּתֵּר בְּתוֹךְ הַצֶּדֶף הַוָּרֹד.', answer: 'seashell', options: ['seashell', 'cup', 'shoe'] },
  { text: 'בְּיָדְכֶם הַמַּפְתֵּחַ. פִּתְחוּ אֶת הַתֵּבָה!', answer: 'chest', options: ['door', 'chest', 'closet'] },
];
