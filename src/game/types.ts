/** Shared game types: tokens (things a child picks / drags / reads) and rounds. */
export type TokenKind = 'letter' | 'syllable' | 'word' | 'sentence' | 'picture' | 'mark' | 'text';

export interface Token {
  id: string;
  kind: TokenKind;
  text: string;        // what is shown (with nikud)
  say?: string;        // what is spoken when tapped (defaults to text)
  image?: string;      // optional picture
  skill?: string;      // mastery key, e.g. "letter:bet", "word:fish"
  meta?: Record<string, any>;
}

export interface Round {
  id: string;
  /** spoken + shown instruction for this round (sequence of clips) */
  prompt: string[];
  promptText?: string;           // bubble text (defaults to prompt joined)
  target: Token;                 // correct answer (or main item)
  targets?: Token[];             // multiple correct items (sorting, building)
  options: Token[];              // everything shown, including target(s)
  skills: string[];              // skills credited for this round
  hint?: string;                 // spoken hint text
  data?: Record<string, any>;    // engine-specific extras
}

export interface ActivityResult { rounds: number; firstTry: number; stars: number }
