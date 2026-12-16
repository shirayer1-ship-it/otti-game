/**
 * Adaptive learning model.
 * - Every item (letter / vowel / syllable / word / skill) has its own Mastery record.
 * - Mastery level is an exponential moving average of answer quality, where quality reflects
 *   first-try success, number of attempts and hint use. Time since last practice decays confidence.
 * - Game rewards (stars) are tracked separately in the profile and never drive progression on their own.
 */
import type { Mastery, Profile } from '../progress/store';

export interface AnswerResult {
  skills: string[];       // e.g. ['letter:bet'] or ['word:dag', 'vowel:kamatz']
  attempts: number;       // 1 = first try
  usedHint: boolean;
  shownAnswer: boolean;
  station: number;
}

const DAY = 86400000;

export function quality(r: Pick<AnswerResult, 'attempts' | 'usedHint' | 'shownAnswer'>) {
  if (r.shownAnswer) return 0.1;
  if (r.attempts <= 1 && !r.usedHint) return 1;
  if (r.attempts === 2 && !r.usedHint) return 0.6;
  return r.usedHint ? 0.35 : 0.45;
}

export function emptyMastery(): Mastery {
  return { attempts: 0, correct: 0, firstTry: 0, hints: 0, streak: 0, level: 0.25, lastSeen: 0 };
}

export function applyAnswer(p: Profile, r: AnswerResult, now = Date.now()) {
  const q = quality(r);
  for (const key of r.skills) {
    const m = (p.mastery[key] ??= emptyMastery());
    m.attempts += 1;
    if (!r.shownAnswer) m.correct += 1;
    if (r.attempts <= 1 && !r.usedHint) { m.firstTry += 1; m.streak += 1; } else m.streak = 0;
    if (r.usedHint) m.hints += 1;
    if (q < 0.5) m.lastWrong = now;
    // learn faster at the beginning, steadier later
    const alpha = m.attempts < 4 ? 0.45 : 0.25;
    m.level = Math.max(0, Math.min(1, m.level * (1 - alpha) + q * alpha));
    m.lastSeen = now;
  }
  p.history.push({ t: now, skill: r.skills[0], ok: !r.shownAnswer, first: r.attempts <= 1 && !r.usedHint, station: r.station });
  if (p.history.length > 1500) p.history.splice(0, p.history.length - 1500);
}

/** Effective mastery with forgetting: confidence slowly decays with days since last practice. */
export function effectiveLevel(m: Mastery | undefined, now = Date.now()) {
  if (!m) return 0;
  const days = (now - m.lastSeen) / DAY;
  const decay = Math.exp(-days / (6 + m.streak * 4 + m.firstTry));
  return m.level * (0.6 + 0.4 * decay);
}

/** Weight for picking an item as a practice target: weaker / older / recently-missed items come up more. */
export function practiceWeight(m: Mastery | undefined, now = Date.now()) {
  if (!m) return 1.4;                      // new items: show them
  const lvl = effectiveLevel(m, now);
  const recentMiss = m.lastWrong && now - m.lastWrong < DAY * 2 ? 0.8 : 0;
  const stale = Math.min(1, (now - m.lastSeen) / (DAY * 3)) * 0.4;
  return 0.15 + (1 - lvl) * 1.6 + recentMiss + stale;
}

export type Status = 'new' | 'learning' | 'good' | 'mastered' | 'needs-work';
export function statusOf(m: Mastery | undefined): Status {
  if (!m || m.attempts === 0) return 'new';
  const lvl = effectiveLevel(m);
  if (m.attempts >= 4 && lvl < 0.45) return 'needs-work';
  if (lvl >= 0.82 && m.attempts >= 5) return 'mastered';
  if (lvl >= 0.62) return 'good';
  return 'learning';
}

/** Difficulty level (1..3) for an activity based on mastery of its main skills. */
export function difficultyFor(p: Profile | undefined, skills: string[]): 1 | 2 | 3 {
  if (!p || !skills.length) return 1;
  const avg = skills.reduce((s, k) => s + effectiveLevel(p.mastery[k]), 0) / skills.length;
  return avg > 0.78 ? 3 : avg > 0.5 ? 2 : 1;
}

/** Skills that need reinforcement (for the parents area and for mixing review into later stations). */
export function weakSkills(p: Profile, prefix?: string, limit = 8) {
  return Object.entries(p.mastery)
    .filter(([k, m]) => (!prefix || k.startsWith(prefix)) && m.attempts >= 3 && effectiveLevel(m) < 0.5)
    .sort((a, b) => effectiveLevel(a[1]) - effectiveLevel(b[1]))
    .slice(0, limit)
    .map(([k]) => k);
}
