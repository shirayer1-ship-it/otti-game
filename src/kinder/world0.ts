/** World 0 station definition + round generators for the kindergarten letter path. */
import type { Round, Token } from '../game/types';
import type { Profile } from '../progress/store';
import { letterById } from '../content/letters';
import { wordById } from '../content/words';
import * as G from '../learning/generators';
import { sample, shuffle } from '../utils/rng';
import { LESSONS, LetterLesson, K } from './lessons';

export const lessonPictures = (ids: string[]): Token[] =>
  ids.map((id) => wordById(id)).filter((w) => w && w.image).map((w) => G.pictureToken(w!));

/** "Which picture starts with מְ?" – 1 correct picture among `n` (kindergarten: 3 options). */
export function startsWithRounds(lesson: LetterLesson, n: number, opts = 3): Round[] {
  const yes = shuffle(lessonPictures(lesson.words));
  const no = lessonPictures(lesson.others);
  return yes.slice(0, n).map((t, i) => ({
    id: `sw${i}`,
    prompt: [K.whichStarts, lesson.sound],
    promptText: `${K.whichStarts} ${lesson.sound}?`,
    target: t,
    options: shuffle([t, ...sample(no, opts - 1)]),
    skills: ['phon:first:' + lesson.letter],
    hint: lesson.sound,
  }));
}

/** "Does it start with מְ?" – one picture, yes / no. About half the rounds are "yes". */
export function yesNoRounds(lesson: LetterLesson, n: number): Round[] {
  const yes = sample(lessonPictures(lesson.words), Math.ceil(n / 2));
  const no = sample(lessonPictures(lesson.others), Math.floor(n / 2));
  const yesTok: Token = { id: 'yes', kind: 'text', text: K.yes, say: K.yes, meta: { label: true } };
  const noTok: Token = { id: 'no', kind: 'text', text: K.no, say: K.no, meta: { label: true } };
  return shuffle([...yes.map((p) => [p, true] as const), ...no.map((p) => [p, false] as const)]).map(([p, isYes], i) => ({
    id: `yn${i}`,
    prompt: [p.say!, K.doesStart, lesson.sound],
    promptText: `${K.doesStart} ${lesson.sound}?`,
    target: isYes ? yesTok : noTok,
    options: [yesTok, noTok],
    skills: ['phon:first:' + lesson.letter],
    data: { picture: p, lesson: lesson.letter },
  }));
}

/** Balloon rounds: always the lesson's letter, few distractors. */
export function letterOnlyRounds(p: Profile | undefined, lesson: LetterLesson, n: number, instr: string): Round[] {
  return G.letterRounds(p, n, instr, [letterById(lesson.letter)]).map((r) => ({
    ...r, options: shuffle([r.target, ...r.options.filter((o) => o.id !== r.target.id).slice(0, 2)]),
  }));
}
