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
