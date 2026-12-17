/**
 * Parents area (behind a parent gate). Shows progress per child in plain language, skills,
 * areas to strengthen, play time and history, recommendations; settings; profiles; data export / delete.
 * No diagnoses – this is a game-progress summary, not an assessment.
 */
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { go } from '../game/nav';
import { getState, useSave, updateSettings, deleteProfile, resetProfileProgress, exportData, wipeAll, setState, Profile, selectProfile } from '../progress/store';
import { STATIONS } from '../stations/stations';
import { statusOf, effectiveLevel, weakSkills, Status } from '../learning/mastery';
import { LETTERS } from '../content/letters';
import { VOWELS, VowelId } from '../content/niqqud';
import { wordById } from '../content/words';
import { SYLLABLES } from '../content/syllables';
import { voiceReport, narrator } from '../audio/narrator';
import { refreshMusic, requestMusic } from '../audio/music';
import { avatarImg } from '../components/ui';
import { randInt } from '../utils/rng';
import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAccess } from '../access/access';
import { AccessCodeModal } from '../access/AccessCodeModal';

const STATUS_HE: Record<Status, [string, string]> = {
  new: ['עוד לא תורגל', '#ddd'], learning: ['בלמידה', '#ffe7a3'], good: ['טוב', '#c9f2c0'], mastered: ['שולט', '#8fe07f'], 'needs-work': ['כדאי לחזק', '#ffc7c7'],
};

function skillName(k: string): string {
  const [kind, id] = k.split(':');
  if (kind === 'letter') return 'האות ' + (LETTERS.find((l) => l.id === id)?.char ?? id);
  if (kind === 'vowel') return 'ניקוד: ' + (VOWELS[id as VowelId]?.plainName ?? id);
  if (kind === 'word') return 'המילה ' + (wordById(id)?.text ?? id);
  if (kind === 'syl') return 'ההברה ' + (SYLLABLES.find((s) => s.id === id)?.text ?? id);
  if (kind === 'sentence') return 'קריאת משפט';
  const names: Record<string, string> = { 'sentence-order': 'סידור משפטים', 'sentence-fill': 'השלמת משפט', 'sentence-picture': 'הבנת משפט (תמונה)', 'sentence-meaning': 'הבנת משמעות משפט', 'read-instructions': 'קריאת הוראות', comprehension: 'הבנת הנקרא', 'story-order': 'רצף בסיפור', 'read-clue': 'קריאת רמזים' };
  if (kind === 'skill') return names[id] ?? id;
  if (kind === 'story') return 'סיפור';
  return k;
}
const fmtMin = (ms: number) => `${Math.round(ms / 60000)} דק׳`;

export function ParentsArea() {
  const [ok, setOk] = useState(false);
  useEffect(() => { narrator.stop(); requestMusic('parents'); }, []);
  if (!ok) return <Gate onPass={() => setOk(true)} />;
  return <Dashboard />;
}

function Gate({ onPass }: { onPass: () => void }) {
  const q = useMemo(() => { const a = randInt(3, 9), b = randInt(3, 9); return { a, b, ans: a * b, opts: [a * b, a * b + randInt(1, 4), a * b - randInt(1, 4) + 0, a * b + 10].sort(() => Math.random() - 0.5) }; }, []);
  const [err, setErr] = useState(false);
  return (
    <div className="layer parents" style={{ background: 'linear-gradient(160deg,#2a1752,#4b2a8a)', display: 'grid', placeItems: 'center', color: '#fff' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 48, margin: 0 }}>אזור הורים</h1>
        <p style={{ fontSize: 26, opacity: 0.9 }}>כדי להיכנס, פתרו את התרגיל:</p>
        <div style={{ fontSize: 80, fontWeight: 700, direction: 'ltr', margin: 20 }}>{q.a} × {q.b} = ?</div>
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
          {[...new Set(q.opts)].map((o) => <button key={o} className="btn3d white" style={{ fontSize: 40, minWidth: 140 }} onClick={() => (o === q.ans ? onPass() : setErr(true))}>{o}</button>)}
        </div>
        {err && <p style={{ fontSize: 24, color: '#ffc7c7' }}>לא נכון. נסו שוב.</p>}
        <button className="btn3d orange" style={{ marginTop: 40, fontSize: 28 }} onClick={() => go(getState().activeId ? 'map' : 'profiles')}>חזרה למשחק</button>
      </div>
    </div>
  );
}

function Dashboard() {
  const save = useSave((d) => d);
  const [tab, setTab] = useState<'progress' | 'settings' | 'profiles' | 'data'>('progress');
  const [pid, setPid] = useState(save.activeId ?? save.profiles[0]?.id);
  const p = save.profiles.find((x) => x.id === pid);
  const full = useAccess();
  const [askCode, setAskCode] = useState(false);
  return (
    <div className="layer parents" style={{ background: '#f6f3fb', display: 'flex', flexDirection: 'column' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '14px 30px', background: 'linear-gradient(90deg,#5b1fb0,#8a3ffc)', color: '#fff' }}>
        <h1 style={{ margin: 0, fontSize: 36 }}>אזור הורים</h1>
        <nav style={{ display: 'flex', gap: 10, marginInlineStart: 30 }}>
          {([['progress', 'התקדמות'], ['settings', 'הגדרות'], ['profiles', 'פרופילים ותחנות'], ['data', 'נתונים ופרטיות']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} style={{ fontSize: 22, padding: '10px 20px', borderRadius: 14, border: 'none', background: tab === k ? '#fff' : 'rgba(255,255,255,.18)', color: tab === k ? '#5b1fb0' : '#fff', fontWeight: 700, cursor: 'pointer' }}>{l}</button>
          ))}
        </nav>
        <div style={{ flex: 1 }} />
        {full ? <span style={{ fontSize: 20, fontWeight: 700 }}>✓ גרסה מלאה</span>
          : <button className="btn3d green" style={{ fontSize: 22, padding: '8px 20px' }} onClick={() => setAskCode(true)}>הזנת קוד גישה</button>}
        <button className="btn3d orange" style={{ fontSize: 24, padding: '8px 24px' }} onClick={() => { refreshMusic(); go(save.activeId ? 'map' : 'profiles'); }}>חזרה למשחק</button>
      </header>
      {save.profiles.length > 1 && tab !== 'settings' && tab !== 'data' && (
        <div style={{ display: 'flex', gap: 10, padding: '10px 30px' }}>
          {save.profiles.map((x) => (
            <button key={x.id} onClick={() => setPid(x.id)} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 22, padding: '6px 16px', borderRadius: 999, border: `3px solid ${x.id === pid ? x.color : '#ddd'}`, background: '#fff', cursor: 'pointer' }}>
              <img src={avatarImg(x.avatar)} alt="" style={{ width: 36, height: 36, objectFit: 'contain' }} />{x.name}
            </button>
          ))}
        </div>
      )}
      <main className="scroll-y" style={{ flex: 1, padding: '16px 30px 40px' }}>
        {tab === 'progress' && (p ? <Progress p={p} /> : <p style={{ fontSize: 24 }}>אין עדיין פרופילים.</p>)}
        {tab === 'settings' && <SettingsPanel />}
        {tab === 'profiles' && (p ? <ProfilesPanel p={p} onDeleted={() => setPid(getState().profiles[0]?.id)} /> : <p style={{ fontSize: 24 }}>אין עדיין פרופילים.</p>)}
        {tab === 'data' && <DataPanel />}
      </main>
      <AnimatePresence>{askCode && <AccessCodeModal onClose={() => setAskCode(false)} onUnlocked={() => setAskCode(false)} />}</AnimatePresence>
    </div>
  );
}

const Card = ({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) => (
  <section style={{ background: '#fff', borderRadius: 20, padding: 20, boxShadow: '0 4px 14px rgba(60,20,120,.08)', gridColumn: wide ? '1 / -1' : undefined }}>
    <h2>{title}</h2>{children}
  </section>
);

function Progress({ p }: { p: Profile }) {
  const entries = Object.entries(p.mastery);
  const group = (prefix: string) => entries.filter(([k]) => k.startsWith(prefix));
  const counts = (prefix: string) => {
    const c: Record<Status, number> = { new: 0, learning: 0, good: 0, mastered: 0, 'needs-work': 0 };
    group(prefix).forEach(([, m]) => { c[statusOf(m)]++; });
    return c;
  };
  const weak = weakSkills(p, undefined, 10);
  const recent = p.history.slice(-400);
  const firstRate = recent.length ? Math.round((recent.filter((h) => h.first).length / recent.length) * 100) : 0;
  const days = new Map<string, { n: number; ok: number }>();
  p.history.forEach((h) => { const d = new Date(h.t).toLocaleDateString('he-IL'); const v = days.get(d) ?? { n: 0, ok: 0 }; v.n++; if (h.first) v.ok++; days.set(d, v); });
  const curStation = STATIONS.find((s) => p.stations[s.n]?.unlocked && !p.stations[s.n]?.completed);
  const recs: string[] = [];
  if (weak.length) recs.push(`כדאי לתרגל שוב: ${weak.slice(0, 4).map(skillName).join(', ')}. המשחק כבר מציג פריטים אלה בתדירות גבוהה יותר.`);
  if (curStation) recs.push(`התחנה הנוכחית: ${curStation.world}. מומלץ להשלים בה את המשחקים לפי הסדר.`);
  if (p.sessions.length > 2) { const avg = p.sessions.slice(-10).reduce((a, s) => a + s.ms, 0) / Math.min(10, p.sessions.length); if (avg > 25 * 60000) recs.push('המפגשים ארוכים יחסית. מפגשים קצרים של 10–20 דקות עובדים טוב בגיל הזה.'); }
  if (!recs.length) recs.push('ממשיכים לשחק בקצב שלכם. אין צורך ב"שיעורי בית" – משחק קצר וקבוע עדיף.');
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
      <Card title={`${p.name} – סיכום`}>
        <table><tbody>
          <tr><td>כוכבים שנאספו</td><td>{p.totalStars}</td></tr>
          <tr><td>זמן משחק כולל</td><td>{fmtMin(p.playMs)}</td></tr>
          <tr><td>מספר מפגשים</td><td>{p.sessions.length}</td></tr>
          <tr><td>תשובות נכונות בניסיון ראשון (אחרונות)</td><td>{firstRate}%</td></tr>
          <tr><td>משחקי בונוס</td><td>{p.bonusPlays}</td></tr>
        </tbody></table>
      </Card>
      <Card title="התחנות">
        <table><tbody>
          {STATIONS.map((s) => { const sp = p.stations[s.n]; return (
            <tr key={s.n}><td>{s.n}. {s.world}</td><td>{sp?.completed ? '✓ הושלמה' : sp?.unlocked ? `${sp.done.length}/${s.activities.length} משחקים` : 'נעולה'}</td></tr>
          ); })}
        </tbody></table>
      </Card>
      <Card title="המלצות">
        <ul style={{ fontSize: 20, lineHeight: 1.6, paddingInlineStart: 20 }}>{recs.map((r, i) => <li key={i}>{r}</li>)}</ul>
        <p style={{ fontSize: 16, color: '#777' }}>הנתונים משקפים את המשחק בלבד ואינם אבחון. לשאלות על התפתחות הקריאה כדאי להתייעץ עם הגננת, המורה או איש מקצוע.</p>
      </Card>
      <Card title="מיומנויות" wide>
        <table>
          <thead><tr><th>תחום</th>{(Object.keys(STATUS_HE) as Status[]).map((s) => <th key={s}>{STATUS_HE[s][0]}</th>)}</tr></thead>
          <tbody>
            {([['letter:', 'אותיות'], ['vowel:', 'סימני ניקוד'], ['syl:', 'הברות'], ['word:', 'מילים'], ['sentence:', 'משפטים'], ['skill:', 'הבנה ומיומנויות']] as const).map(([pre, name]) => {
              const c = counts(pre);
              return <tr key={pre}><td>{name}</td>{(Object.keys(STATUS_HE) as Status[]).map((s) => <td key={s} style={{ background: c[s] ? STATUS_HE[s][1] : undefined }}>{c[s] || ''}</td>)}</tr>;
            })}
          </tbody>
        </table>
        <div style={{ marginTop: 14 }}>
          <b style={{ fontSize: 20 }}>ניקוד:</b>{' '}
          {(Object.keys(VOWELS) as VowelId[]).filter((v) => v !== 'hataf').map((v) => {
            const m = p.mastery['vowel:' + v]; const st = statusOf(m);
            return <span key={v} className="chip" style={{ background: STATUS_HE[st][1] }}>{VOWELS[v].plainName}: {STATUS_HE[st][0]}{m ? ` (${Math.round(effectiveLevel(m) * 100)}%)` : ''}</span>;
          })}
        </div>
      </Card>
      <Card title="תחומים לחיזוק">
        {weak.length ? <ul style={{ fontSize: 20 }}>{weak.map((k) => <li key={k}>{skillName(k)}</li>)}</ul> : <p style={{ fontSize: 20 }}>אין כרגע תחומים בולטים לחיזוק.</p>}
      </Card>
      <Card title="היסטוריה לפי ימים" wide={false}>
        <table><thead><tr><th>יום</th><th>תשובות</th><th>ניסיון ראשון</th></tr></thead>
          <tbody>{[...days.entries()].slice(-10).reverse().map(([d, v]) => <tr key={d}><td>{d}</td><td>{v.n}</td><td>{Math.round((v.ok / v.n) * 100)}%</td></tr>)}</tbody></table>
      </Card>
      <Card title="תרגול ממוקד">
        <p style={{ fontSize: 20 }}>אפשר לפתוח תחנה מסוימת (בלשונית "פרופילים ותחנות") ולשחק שוב במשחקים שלה. המשחקים בוחרים אוטומטית פריטים שדורשים חיזוק, ומשלבים חזרה על פריטים ישנים.</p>
      </Card>
    </div>
  );
}

function Toggle({ label, value, onChange, note }: { label: string; value: boolean; onChange: (v: boolean) => void; note?: string }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 22, margin: '10px 0', cursor: 'pointer' }}>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} style={{ width: 28, height: 28 }} />
      <span>{label}{note && <small style={{ display: 'block', color: '#777', fontSize: 16 }}>{note}</small>}</span>
    </label>
  );
}

function SettingsPanel() {
  const s = useSave((d) => d.settings);
  const vr = voiceReport();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18 }}>
      <Card title="צלילים">
        <Toggle label="מוזיקה" value={s.music} onChange={(v) => { updateSettings((x) => { x.music = v; }); refreshMusic(); }} />
        <label style={{ fontSize: 20, display: 'flex', gap: 12, alignItems: 'center' }}>עוצמת מוזיקה <input type="range" min={0} max={1} step={0.05} value={s.musicVolume} onChange={(e) => { updateSettings((x) => { x.musicVolume = +e.target.value; }); refreshMusic(); }} /></label>
        <Toggle label="קול הקריינות של אותי" value={s.voice} onChange={(v) => updateSettings((x) => { x.voice = v; })} />
        <Toggle label="אפקטים קוליים" value={s.sfx} onChange={(v) => updateSettings((x) => { x.sfx = v; })} />
        <label style={{ fontSize: 20, display: 'block', marginTop: 10 }}>מקור הקול:{' '}
          <select value={s.voiceProvider} style={{ fontSize: 20 }} onChange={(e) => updateSettings((x) => { x.voiceProvider = e.target.value as any; })}>
            <option value="auto">אוטומטי (הקלטות, ואם חסר – קול הדפדפן)</option>
            <option value="recorded">הקלטות בלבד</option>
            <option value="browser">קול הדפדפן</option>
            <option value="off">ללא קול (כתוביות בלבד)</option>
          </select>
        </label>
        <p style={{ fontSize: 16, color: '#777' }}>הקלטות זמינות: {vr.recordedClips}. קול עברי בדפדפן: {vr.browserHebrew ? 'יש' : 'אין'}. הברות בודדות מושמעות רק מהקלטות (קול הדפדפן אינו מדויק בהן).</p>
      </Card>
      <Card title="נגישות ונוחות">
        <Toggle label="כתוביות (בועות דיבור)" value={s.captions} onChange={(v) => updateSettings((x) => { x.captions = v; })} />
        <Toggle label="הפחתת תנועה" value={s.reducedMotion} onChange={(v) => updateSettings((x) => { x.reducedMotion = v; })} note="פחות אנימציות רקע ותנועות מהירות" />
        <label style={{ fontSize: 20, display: 'block', marginTop: 10 }}>תזכורת להפסקה אחרי:{' '}
          <select value={s.sessionMinutes} style={{ fontSize: 20 }} onChange={(e) => updateSettings((x) => { x.sessionMinutes = +e.target.value; })}>
            {[0, 10, 15, 20, 30, 45].map((m) => <option key={m} value={m}>{m ? `${m} דקות` : 'ללא תזכורת'}</option>)}
          </select>
        </label>
      </Card>
      <Card title="מיקרופון (אופציונלי)" wide>
        <Toggle label="לאפשר תרגול קריאה בקול עם מיקרופון" value={s.micEnabled} onChange={(v) => updateSettings((x) => { x.micEnabled = v; })} />
        <p style={{ fontSize: 18, lineHeight: 1.6 }}>
          כשהאפשרות פעילה, יופיע כפתור מיקרופון בשלב הלימוד של חלק מהתחנות. הדפדפן יבקש רשות רק כשהילד/ה ילחצו עליו.
          הקול <b>אינו נשמר ואינו נשלח לשום מקום</b>: המשחק רק מזהה במכשיר עצמו שנשמע קול, ומעודד את הילד/ה. אין זיהוי דיבור ואין בדיקת נכונות, והמשחק לעולם לא נתקע אם אין מיקרופון.
        </p>
      </Card>
    </div>
  );
}

function ProfilesPanel({ p, onDeleted }: { p: Profile; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState<'' | 'reset' | 'delete'>('');
  const setUnlock = (n: number, v: boolean) => setState((d) => { const x = d.profiles.find((q) => q.id === p.id); if (x) x.stations[n].unlocked = v; });
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18 }}>
      <Card title={`פתיחת תחנות – ${p.name}`}>
        <p style={{ fontSize: 18 }}>כברירת מחדל תחנה נפתחת אחרי שמסיימים את הקודמת. כאן אפשר לפתוח תחנה ידנית (למשל אם הילד/ה כבר מכירים את הניקוד).</p>
        {STATIONS.map((s) => (
          <Toggle key={s.n} label={`${s.n}. ${s.world}`} value={!!p.stations[s.n]?.unlocked} onChange={(v) => setUnlock(s.n, v)} note={p.stations[s.n]?.completed ? 'הושלמה' : undefined} />
        ))}
      </Card>
      <Card title="ניהול פרופיל">
        <p style={{ fontSize: 20 }}>{p.name} · נוצר {new Date(p.createdAt).toLocaleDateString('he-IL')}</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn3d teal" style={{ fontSize: 22 }} onClick={() => { selectProfile(p.id); go('map'); }}>לשחק עם {p.name}</button>
          <button className="btn3d orange" style={{ fontSize: 22 }} onClick={() => setConfirm('reset')}>איפוס התקדמות</button>
          <button className="btn3d pink" style={{ fontSize: 22 }} onClick={() => setConfirm('delete')}>מחיקת פרופיל</button>
        </div>
        {confirm && (
          <div style={{ marginTop: 16, padding: 16, borderRadius: 14, background: '#fff3f3', fontSize: 20 }}>
            {confirm === 'reset' ? `לאפס את כל ההתקדמות של ${p.name}? לא ניתן לבטל.` : `למחוק את הפרופיל של ${p.name} לגמרי? לא ניתן לבטל.`}
            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <button className="btn3d pink" style={{ fontSize: 20 }} onClick={() => { if (confirm === 'reset') resetProfileProgress(p.id); else { deleteProfile(p.id); onDeleted(); } setConfirm(''); }}>כן</button>
              <button className="btn3d white" style={{ fontSize: 20 }} onClick={() => setConfirm('')}>ביטול</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function DataPanel() {
  const [wiped, setWiped] = useState(false);
  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'otti-progress.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18 }}>
      <Card title="פרטיות">
        <ul style={{ fontSize: 19, lineHeight: 1.7 }}>
          <li>כל הנתונים נשמרים רק במכשיר הזה (בזיכרון הדפדפן). אין חשבון, אין שרת ואין מעקב.</li>
          <li>אין פרסומות, אין רכישות ואין הגרלות.</li>
          <li>הקלטות קול אינן נשמרות ואינן נשלחות.</li>
        </ul>
      </Card>
      <Card title="ייצוא ומחיקה">
        <button className="btn3d teal" style={{ fontSize: 22 }} onClick={download}>הורדת הנתונים (JSON)</button>
        <div style={{ marginTop: 20 }}>
          {!wiped ? <button className="btn3d pink" style={{ fontSize: 22 }} onClick={() => { if (window.confirm('למחוק את כל הנתונים של כל הפרופילים במכשיר הזה?')) { wipeAll(); setWiped(true); } }}>מחיקת כל הנתונים</button>
            : <p style={{ fontSize: 20 }}>כל הנתונים נמחקו.</p>}
        </div>
      </Card>
    </div>
  );
}
