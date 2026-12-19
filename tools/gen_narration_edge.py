#!/usr/bin/env python3
"""Regenerate ALL narration clips with Microsoft's free Hebrew neural voice (edge-tts, no API key).

  pip install edge-tts
  node tools/dump_content.mjs
  python3 tools/gen_narration_edge.py           # overwrites public/audio/v/*.mp3 + manifest.json

Voice: he-IL-AvriNeural, pitch raised (VOICE / PITCH / RATE env vars).
The name "אותי" is sent to the voice as "Oti" so it is said OH-ti (stress on the first syllable);
the word "אותי" meaning "me" is left alone. Clip keys still come from the original text.
Behind a proxy: set HTTPS_PROXY (passed to edge-tts) and SSL_CERT_FILE if needed.
"""
import asyncio, json, os, re, subprocess, sys, tempfile
import edge_tts
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_narration import key, norm, ROOT, OUT  # noqa: E402

VOICE = os.environ.get("VOICE", "he-IL-AvriNeural")
PITCH = os.environ.get("PITCH", "+35Hz")
RATE = os.environ.get("RATE", "+0%")
PROXY = os.environ.get("HTTPS_PROXY") or None
JOBS = int(os.environ.get("JOBS", "6"))

NOT_NAME = {"זזזז... אני קצת עייף. לחצו עליי כדי להעיר אותי!"}  # here אותי means "me"
NAME = re.compile(r"(?<![ְ-ת])([ולשה][ְ-ׇ]*)?(אוֹ?תִ?י)(?![ְ-ת])")


# Pronunciation fixes: a word the voice says wrong -> the spelling it says right (usually full niqqud).
# Applied as whole words, everywhere they appear. Add a line per word shira reports.
FIXES = {
    "הזוהר": "הַזּוֹהֵר",
    # the vowel צירה is said "tsere" (shira, 2026-12-17)
    "צירה": "צֵרֵה", "הצירה": "ha-tsere", "והצירה": "ve-ha-tsere", "וצירה": "וְצֵרֵה",
    "צֵירֵה": "צֵרֵה", "וְצֵירֵה": "וְצֵרֵה",
    "הסגול": "הַסֶּגּוֹל",  # "segol", not "sgol"
    # shira's review list 2 (2026-12-17)
    "קראו": "קִרְאוּ", "וקראו": "וְקִרְאוּ",  # kir'u (imperative), everywhere
    "לחצו": "לִחְצוּ",  # lichtsu, everywhere
    "הברה": "הֲבָרָה", "אתכם": "אֶתְכֶם", "המדברות": "הַמְּדַבְּרוֹת", "הבית": "הַבַּיִת",
    # review list 3: plural imperatives, everywhere
    "ציירו": "צַיְּרוּ", "מצאו": "מִצְאוּ", "ומצאו": "וּמִצְאוּ", "אספו": "אִסְפוּ", "גררו": "גָּרְרוּ",
    "בנו": "bnu", "בחרו": "בִּחְרוּ", "ובחרו": "וּבִחְרוּ", "הטיסו": "הַטִּיסוּ",
    "חולם": "Cholam", "החולם": "הַ-Cholam", "חוֹלָם": "Cholam",
    # review list 5: Latin spelling straight away (niqqud alone kept failing)
    "גרות": "garot", "ופתח": "u-patach", "וּפַתָּח": "u-patach", "פתח": "patach", "הבריאו": "hevriu",
    "השקטים": "ha-shketim", "שווא": "shva", "השווא": "ha-shva", "למראה": "la-mar'a",
    "מצפה": "mitspe", "במצפה": "be-mitspe", "למצפה": "le-mitspe", "ו": "vav", "המוכרים": "ha-mochrim",
    "עזרו": "izru",
    # review list 6
    "ישנות": "yeshenot", "שני חברים": "shney chaverim", "תפוס": "tfos", "הפתח": "ha-patach", "והפתח": "ve-ha-patach",
    "חולה": "chola", "האכילו": "ha-achilu", "למבחנות": "la-mavchenot", "מעבדת": "ma'abadat",
    "בחרו": "bichru", "ובחרו": "u-vichru",
    # review list 7
    "חברו": "chabru", "תופי": "tupey", "הצמידו": "hatsmidu", "מראה": "mar'a", "ובנו": "וּבְנוּ",
    "תפסו": "tifsu",  "קובוץ": "kubutz", "הקובוץ": "ha-kubutz", "והקובוץ": "ve-ha-kubutz",
    "דיג": "dayig", "מיינו": "maynu", "הניחו": "hanichu",
    # review list 8 (stories and words; keys with niqqud match the voweled text exactly)
    "במשפט": "ba-mishpat", "אתגר": "etgár", "לָמָּה": "láma", "גְּלִידָה": "glida", "הַבַּיְתָה": "habáyta",
    "הֻלֶּדֶת": "hulédet", "הולדת": "hulédet", "חֻפְשָׁה": "chufsha", "יָשְׁנוּ": "yashnu", "הַפְתָּעָה": "hafta'á",
    "שֶׁלֶג": "shéleg", "וְשֶׁלֶג": "ve-shéleg", "שלג": "shéleg", "אִישׁ": "ish", "הַגֶּשֶׁר": "hagésher", "הַמַּפְתֵּחַ": "hamaftéach",
    "הַוָּרֹד": "havarod", "הַתֵּבָה": "hatevá", "לַחֲנוּת": "lechanut", "הַפִּיל": "hapil", "אוּפְּס": "oops",
    "שְׁתַּיִם": "shtáim", "שֶׁבָּרַח": "shebarách", "בַּסִּפְרִיָּה": "basifriya", "מֵהַמַּדָּף": "mehamadáf",
    "מִמֶּנּוּ": "mimeno", "בְּשֶׁקֶט": "beshéket", "אוֹפַנַּיִם": "ofanáim", "בַּמְּסִבָּה": "ba-mesiba",
}
FIXES = {norm(k): v for k, v in FIXES.items()}
# Whole clips said wrong: original text -> the exact text the voice says right (from shira's review list).
# A word alone often needs a period; a word inside a sentence gets niqqud on that word only, and a word
# that stays wrong even then gets a Latin spelling (as the name "Oti" does).
WHOLE = {
    "מִי בָּא לַחֲנוּת?": "מִי בָּא לְחָנוּת?",
    "מָה רָצָה הַפִּיל?": "מָה רָצָה hapíl?",
    "סֶגּוֹל": "סֶגּוֹל.",
    "חוֹלָם": "Cholam.", "חוֹלָם חָסֵר": "Cholam חָסֵר.",
    "יופי! עכשיו בחר דמות שתצא איתי למסע.": "יופי! עכשיו בְּחַר דמות שתצא איתי למסע.",
    "יופי! עכשיו בחרי דמות שתצא איתי למסע.": "יופי! עכשיו bichri דמות שתצא איתי למסע.",
    "אפשר להמשיך בדיוק מאיפה שעצרנו. לחצי על התחנה הזוהרת!": "אפשר להמשיך בדיוק מאיפה שעצרנו. לִחְצִי על התחנה הַזּוֹהֶרֶת!",
    "קראת את זה כמו גדול!": "קָרָאתָ את זה כמו גדול!",
    "קראת את זה כמו גדולה!": "קָרָאת את זה כמו גדולה!",
    "רמז! זה זוהר עכשיו.": "רמז! זה zohér עכשיו.",
    "הצלחת! השלמת את כל התחנה! תראה מה קיבלת!": "הֶצְלַחְתָּ! הִשְׁלַמְתָּ את כל התחנה! תראה מה קִבַּלְתָּ!",
    "הצלחת! השלמת את כל התחנה! תראי מה קיבלת!": "hetslacht! heshlamt את כל התחנה! תראי מה kibalt!",
    "הי הי הי! זה מדגדג!": "הי הי הי! זה medagdég!",
    "לחצו עליי, אני מדגדג!": "לחצו עליי, אני מְדַגְדֵּג!",
    "אני נראה מצחיק?": "אני niré מצחיק?",
    "תפסו רק את": "tifsu רק אֶת",
    # these two said צירה right with niqqud (shira 2026-12-17); keep them as they were
    "מכירים את הסגול והצירה": "מכירים את הַסֶּגּוֹל וְהַצֵּרֵה",
    "נכיר את הסגול, שלוש נקודות כמו משולש, ואת הצירה, שתי נקודות זו לצד זו. שניהם אומרים אֶ!": "נכיר את הַסֶּגּוֹל, שלוש נקודות כמו משולש, ואת הַצֵּרֵה, שתי נקודות זו לצד זו. שניהם אומרים אֶ!",
    "בנו את המילה": "bnu את המילה",
    "קראו את המשפט ובחרו את התמונה המתאימה": "קִרְאוּ את המשפט u-vichru את התמונה המתאימה",
    "בשווא הזה שומעים צליל, או שהוא שקט?": "ba-shva הזה שומעים צליל, או שהוא שקט?",
}
WHOLE = {norm(k): v for k, v in WHOLE.items()}
FIX_RE = re.compile(r"(?<![\u05B0-\u05EA\u05F3])(" + "|".join(map(re.escape, FIXES)) + r")(?![\u05B0-\u05EA])") if FIXES else None


def speech_text(t):
    t = norm(t)
    is_me = t in NOT_NAME
    voweled = re.search("[\u05B0-\u05BC]", t)  # the game text itself has niqqud (stories, reading lines)
    t = WHOLE.get(t, t)
    if FIX_RE:
        t = FIX_RE.sub(lambda m: FIXES[m.group(1)], t)
    if is_me:
        return t
    # in voweled lines (stories, sentences) plain "Oti" came out with the wrong stress; "Óti" marks it
    oti = "Óti" if voweled else "Oti"
    return NAME.sub(lambda m: (m.group(1) + "-" if m.group(1) else "") + oti, t)


AF = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
      "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,"
      "loudnorm=I=-16:TP=-1.5:LRA=11")


async def tts(text, dst, sem):
    async with sem:
        for attempt in range(5):
            raw = tempfile.mktemp(suffix=".mp3")
            try:
                await edge_tts.Communicate(speech_text(text), VOICE, pitch=PITCH, rate=RATE, proxy=PROXY).save(raw)
                if os.path.getsize(raw) > 500:
                    p = await asyncio.create_subprocess_exec("ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", AF,
                                                             "-ac", "1", "-ar", "24000", "-b:a", "64k", dst)
                    await p.wait()
                    if p.returncode == 0:
                        return True
            except Exception as e:  # network hiccup / throttling
                print("  !", type(e).__name__, text[:30], flush=True)
                await asyncio.sleep(2 + attempt * 3)
            finally:
                if os.path.exists(raw):
                    os.unlink(raw)
        return False


async def main():
    items = json.load(open(os.path.join(ROOT, "tools", ".content.json")))["narration"]
    os.makedirs(OUT, exist_ok=True)
    only_missing = "--missing" in sys.argv
    todo = [it for it in items if not (only_missing and os.path.exists(os.path.join(OUT, key(it["text"]) + ".mp3")))]
    print(f"{len(items)} clips, generating {len(todo)}", flush=True)
    sem = asyncio.Semaphore(JOBS)
    done = 0
    failed = []

    async def one(it):
        nonlocal done
        ok = await tts(it["text"], os.path.join(OUT, key(it["text"]) + ".mp3"), sem)
        done += 1
        if not ok:
            failed.append(it["text"])
        if done % 100 == 0:
            print(f"[{done}/{len(todo)}]", flush=True)

    await asyncio.gather(*(one(it) for it in todo))
    keys = {key(it["text"]) for it in items}
    for f in os.listdir(OUT):  # drop clips whose text no longer exists
        if f.endswith(".mp3") and f[:-4] not in keys:
            os.unlink(os.path.join(OUT, f))
    manifest = {key(it["text"]): 1 for it in items if os.path.exists(os.path.join(OUT, key(it["text"]) + ".mp3"))}
    json.dump(manifest, open(os.path.join(ROOT, "public", "audio", "manifest.json"), "w"))
    print("manifest:", len(manifest), "clips; failed:", len(failed))
    for t in failed:
        print("  FAILED", t)


if __name__ == "__main__":
    asyncio.run(main())
