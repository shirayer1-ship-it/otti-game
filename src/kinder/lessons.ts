/**
 * World 0 – "גן האותיות": a kindergarten module that teaches one letter at a time.
 * Every letter follows the same path: meet it → memory aid → write it → phonological-awareness games.
 * Kept self-contained (src/kinder/) so it can later ship as a separate product.
 *
 * To add a letter: add a LetterLesson here. Words are ids from words.txt (slug of the English gloss),
 * and must have an illustration.
 */
export interface LetterLesson {
  letter: string;          // id in content/letters.ts
  sound: string;           // the isolated sound, as recorded in the syllable clips (e.g. 'מְ')
  /** words that start with the letter's sound (shown in "meet", games and finale) */
  words: string[];
  /** clear, everyday pictures that do NOT start with the sound */
  others: string[];
  /** memory aid: what the letter-creature says and the food it loves */
  mnemonic: { name: string; story: string[]; yum: string; foods: string[]; closing: string };
}

export const LESSONS: Record<string, LetterLesson> = {
  mem: {
    letter: 'mem',
    sound: 'מְ',
    words: ['car', 'airplane', 'key', 'umbrella', 'bed', 'king', 'tower', 'lamp', 'truck', 'slide', 'water', 'gift_box'],
    others: ['cat', 'dog', 'elephant', 'fish', 'horse', 'apple', 'house', 'sun', 'banana', 'lion', 'ball', 'tree'],
    mnemonic: {
      name: 'מֵם הָרְעֵבָה',
      story: [
        'תַּכִּירוּ אֶת מֵם הָרְעֵבָה!',
        'רוֹאִים? לְמַטָּה יֵשׁ לָהּ פֶּה פָּתוּחַ.',
        'כְּשֶׁהִיא אוֹכֶלֶת מַשֶּׁהוּ טָעִים, הִיא אוֹמֶרֶת: מְמְמְ!',
        'בּוֹאוּ נַאֲכִיל אוֹתָהּ! לַחֲצוּ עַל הָאֹכֶל.',
      ],
      yum: 'מְמְמְ, טָעִים!',
      foods: ['strawberry', 'cake', 'ice_cream', 'watermelon'],
      closing: 'זֹאת מֵם, וְהִיא אוֹמֶרֶת מְ. כְּמוֹ מְמְמְ, טָעִים!',
    },
  },
};

/** Child-facing lines of world 0 (full nikud: parents read along). */
export const K = {
  // הגן של אותי – letters
  yumGeneric: 'נָכוֹן! טָעִים!',
  newLetter: 'בּוֹאוּ נַכִּיר אוֹת חֲדָשָׁה!',
  secret: 'לָאוֹת הַזֹּאת יֵשׁ סוֹד קָטָן. בּוֹאוּ נְגַלֶּה אוֹתוֹ!',
  traceIntro: 'עַכְשָׁו נִכְתֹּב אֶת הָאוֹת! עִקְבוּ אַחֲרֵי הַשְּׁבִיל הַזּוֹהֵר עִם הָאֶצְבַּע.',
  listenWell: 'הַקְשִׁיבוּ טוֹב! אֵיזוֹ תְּמוּנָה מַתְחִילָה בַּצְּלִיל שֶׁל הָאוֹת?',
  yesNoIntro: 'אֲנִי אַרְאֶה תְּמוּנָה. אִם הִיא מַתְחִילָה בַּצְּלִיל, תְּנוּ אוֹתָהּ לָאוֹת!',
  popIntro: 'בָּלוֹנִים עָפִים! פּוֹצְצוּ רַק אֶת הַבָּלוֹן עִם הָאוֹת שֶׁלָּנוּ.',
  feastTitle: 'אֲרוּחָה לָאוֹת',
  feastIntro: 'הָאוֹת רְעֵבָה! הַאֲכִילוּ אוֹתָהּ רַק בִּתְמוּנוֹת שֶׁמַּתְחִילוֹת בַּצְּלִיל שֶׁלָּהּ.',
  finalNote: 'הָאוֹת הַזֹּאת בָּאָה רַק בְּסוֹף מִלָּה.',
  wordsEnd: 'מִלִּים שֶׁנִּגְמָרוֹת בְּ',
  // numbers
  newNumber: 'בּוֹאוּ נַכִּיר מִסְפָּר חָדָשׁ!',
  thisNumber: 'זֶה הַמִּסְפָּר',
  letsCount: 'בּוֹאוּ נִסְפֹּר!',
  countIntro: 'כַּמָּה יֵשׁ? סִפְרוּ וּבַחֲרוּ אֶת הַמִּסְפָּר.',
  howMany: 'כַּמָּה יֵשׁ?',
  traceNumIntro: 'עַכְשָׁו נִכְתֹּב אֶת הַמִּסְפָּר! עִקְבוּ אַחֲרֵי הַשְּׁבִיל הַזּוֹהֵר.',
  traceNumber: 'כִּתְבוּ אֶת הַמִּסְפָּר עִם הָאֶצְבַּע. מַתְחִילִים בַּנְּקֻדָּה הַיְּרֻקָּה',
  popNumIntro: 'בָּלוֹנִים עָפִים! פּוֹצְצוּ רַק אֶת הַבָּלוֹן עִם הַמִּסְפָּר שֶׁלָּנוּ.',
  popNumber: 'פּוֹצְצוּ אֶת הַבָּלוֹן עִם הַמִּסְפָּר',
  plus: 'וְעוֹד',
  minus: 'פָּחוֹת',
  equalsQ: 'כַּמָּה זֶה?',
  addIntro: 'מְחַבְּרִים! כַּמָּה יֵשׁ בְּיַחַד?',
  subIntro: 'מְחַסְּרִים! כַּמָּה נִשְׁאַר?',
  mixIntro: 'תַּרְגִּיל מְסַכֵּם: גַּם חִבּוּר וְגַם חִסּוּר!',
  mapFirst: 'הַתַּחֲנָה הָרִאשׁוֹנָה מְחַכָּה לָנוּ. לַחֲצוּ עַל גַּן הָאוֹתִיּוֹת!',
  meetThis: 'זֹאת הָאוֹת',
  meetSays: 'הִיא אוֹמֶרֶת',
  meetWords: 'מִלִּים שֶׁמַּתְחִילוֹת בְּ',
  meetTap: 'לַחֲצוּ עַל הָאוֹת וְעַל הַתְּמוּנוֹת, וְתִשְׁמְעוּ!',
  next: 'הַלְאָה',
  whichStarts: 'אֵיזוֹ תְּמוּנָה מַתְחִילָה בַּצְּלִיל',
  doesStart: 'הַאִם זֶה מַתְחִיל בַּצְּלִיל',
  yes: 'כֵּן!',
  no: 'לֹא',
  notThis: 'לֹא, זֶה לֹא מַתְחִיל בְּ',
  feast: 'הַאֲכִילוּ אֶת הָאוֹת רַק בִּתְמוּנוֹת שֶׁמַּתְחִילוֹת בַּצְּלִיל',
  feastDone: 'כָּל הַכָּבוֹד! הִיא שְׂבֵעָה וּמְאֻשֶּׁרֶת!',
};
