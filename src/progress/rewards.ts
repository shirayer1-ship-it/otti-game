/** Rewards: stars, medals, stickers, treasure chests, decor items and hats. No real-money anything. */
import { updateProfile, activeProfile, Profile } from './store';
import { STATIONS } from '../stations/stations';
import { statusOf } from '../learning/mastery';

export interface ItemDef { id: string; name: string; kind: 'decor' | 'hat'; img: string; w: number }

export const ITEMS: ItemDef[] = [
  ['d_bed', 'מיטה', 230], ['d_rug', 'שטיח', 260], ['d_aquarium', 'אקווריום', 150], ['d_plant', 'עציץ', 120], ['d_lamp', 'מנורה', 120],
  ['d_table', 'שולחן', 140], ['d_shelf', 'מדף ספרים', 170], ['d_toybox', 'ארגז צעצועים', 150], ['d_picture', 'תמונה', 130], ['d_beanbag', 'פוף', 150],
  ['d_ball', 'כדור', 90], ['d_teddy', 'דובי', 110], ['d_rocket', 'טיל צעצוע', 100], ['d_guitar', 'גיטרה', 100], ['d_clock', 'שעון', 100],
  ['d_star', 'מנורת כוכב', 100], ['d_cactus', 'קקטוס', 90], ['d_globe', 'גלובוס', 100], ['d_drum', 'תוף', 100], ['d_cake', 'עוגה', 110],
  ['d_balloons', 'בלונים', 120], ['d_castle', 'טירה', 130],
].map(([id, name, w]): ItemDef => ({ id: id as string, name: name as string, kind: 'decor', img: `assets/decor/${id}.webp`, w: w as number }))
  .concat([
    ['h_crown', 'כתר'], ['h_party', 'כובע מסיבה'], ['h_pirate', 'כובע פיראט'], ['h_wizard', 'כובע קוסם'], ['h_chef', 'כובע שף'],
    ['h_cap', 'כובע מצחייה'], ['h_flower', 'זר פרחים'], ['h_astro', 'קסדת חלל'], ['h_bow', 'פפיון'],
  ].map(([id, name]): ItemDef => ({ id, name, kind: 'hat', img: `assets/decor/${id}.webp`, w: 120 })));
export const itemById = (id: string) => ITEMS.find((i) => i.id === id);

export const STICKERS: { id: string; name: string; img: string }[] = [
  ...STATIONS.map((s) => ({ id: s.reward.sticker, name: s.world, img: s.landmark })),
  { id: 'st-improve', name: 'שיפור אישי', img: 'assets/props/medal.webp' },
  { id: 'st-streak', name: 'רצף הצלחות', img: 'assets/words/w_star.webp' },
  { id: 'st-arcade', name: 'אלוף המשחקים', img: 'assets/props/trophy.webp' },
  { id: 'st-house', name: 'מעצב הבית', img: 'assets/decor/d_bed.webp' },
];

export const CHEST_EVERY = 25; // a treasure chest appears for every 25 stars collected

export function addStars(n: number) {
  updateProfile((p) => { p.stars += n; p.totalStars += n; });
}

export function chestsAvailable(p: Profile) {
  const earned = Math.floor(p.totalStars / CHEST_EVERY);
  const opened = p.medals.filter((m) => m.startsWith('chest:')).length;
  return Math.max(0, earned - opened);
}

/** Opens a chest: returns the reward item id (a decor item or hat the child doesn't own yet). */
export function openChest(): ItemDef | undefined {
  const p = activeProfile();
  if (!p || chestsAvailable(p) <= 0) return undefined;
  const missing = ITEMS.filter((i) => !p.inventory.includes(i.id));
  const item = missing.length ? missing[Math.floor(Math.random() * missing.length)] : undefined;
  updateProfile((pp) => { pp.medals.push('chest:' + Date.now()); if (item) pp.inventory.push(item.id); });
  return item;
}

export function completeActivity(station: number, activityId: string, stars: number) {
  updateProfile((p) => {
    const sp = p.stations[station];
    if (!sp.done.includes(activityId)) sp.done.push(activityId);
    sp.bestStars[activityId] = Math.max(sp.bestStars[activityId] ?? 0, stars);
    sp.stars = Object.values(sp.bestStars).reduce((a, b) => a + b, 0);
    const def = STATIONS.find((s) => s.n === station)!;
    const idx = def.activities.findIndex((a) => a.id === activityId);
    sp.activity = Math.max(sp.activity, idx + 1);
  });
}

/** Station finished: unlock the next one and grant medal + items + sticker. Returns what was newly granted. */
export function completeStation(n: number) {
  const def = STATIONS.find((s) => s.n === n)!;
  const granted: string[] = [];
  updateProfile((p) => {
    const sp = p.stations[n];
    sp.completed = true;
    if (p.stations[n + 1]) p.stations[n + 1].unlocked = true;
    if (!p.medals.includes(def.reward.medal)) { p.medals.push(def.reward.medal); granted.push(def.reward.medal); }
    def.reward.items.forEach((i) => { if (!p.inventory.includes(i)) { p.inventory.push(i); granted.push(i); } });
    if (!p.stickers.includes(def.reward.sticker)) { p.stickers.push(def.reward.sticker); granted.push(def.reward.sticker); }
    if (n === 10 && !p.certificate) p.certificate = Date.now();
  });
  return granted;
}

/** Personal-improvement reward: a skill that used to need work is now good. */
export function checkImprovement(skillsBefore: Record<string, string>, p: Profile) {
  const improved = Object.entries(skillsBefore).some(([k, st]) => st === 'needs-work' && ['good', 'mastered'].includes(statusOf(p.mastery[k])));
  if (improved && !p.stickers.includes('st-improve')) updateProfile((pp) => { pp.stickers.push('st-improve'); });
  return improved;
}

export function grantSticker(id: string) {
  updateProfile((p) => { if (!p.stickers.includes(id)) p.stickers.push(id); });
}
