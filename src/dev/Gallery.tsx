import { LETTER_AIDS } from '../kinder/letterAids';
import { LetterCreature } from '../kinder/LetterCreature';
import { MemMonster } from '../kinder/MemMonster';
import { Otti, OttiMood } from '../characters/Otti';
const MOODS: OttiMood[] = ['idle', 'happy', 'talk', 'laugh', 'run', 'jump', 'dance', 'excited', 'surprised', 'think', 'encourage', 'point', 'sleep', 'fall', 'spin', 'sad', 'wave', 'sing', 'eat'];
export function Gallery() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 20, background: '#bfe9d0', height: '100%', overflow: 'auto' }}>
      {MOODS.map((m) => (
        <div key={m} style={{ textAlign: 'center' }}>
          <Otti mood={m} size={150} talking={m === 'talk'} hat={m === 'happy' ? 'assets/decor/h_crown.webp' : undefined} />
          <div>{m}</div>
        </div>
      ))}
    </div>
  );
}

/** ?dev=letters – every letter's memory-aid character, for checking the drawings. */
export function LetterGallery() {
  const ids = ['mem', ...Object.keys(LETTER_AIDS)];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: 30, background: 'linear-gradient(#bfe9ff,#d8f5c8)', height: '100%', overflow: 'auto', direction: 'rtl' }}>
      {ids.map((id) => (
        <div key={id} className="nq" style={{ width: 230, textAlign: 'center', fontSize: 22, fontWeight: 700 }}>
          <div style={{ height: 230, display: 'grid', placeItems: 'end center' }}>
            {id === 'mem' ? <MemMonster size={190} /> : <LetterCreature letter={id} aid={LETTER_AIDS[id]} size={190} />}
          </div>
          <div>{id === 'mem' ? 'מֵם הָרְעֵבָה' : LETTER_AIDS[id].name}</div>
        </div>
      ))}
    </div>
  );
}

/** ?dev=aid&l=<letter> – one character on a transparent page (used to render the activity icons). */
export function AidIcon({ id }: { id: string }) {
  return (
    <div id="aid" style={{ width: 300, height: 300, display: 'grid', placeItems: 'center', background: 'transparent' }}>
      <LetterCreature letter={id} aid={LETTER_AIDS[id]} size={220} />
    </div>
  );
}
