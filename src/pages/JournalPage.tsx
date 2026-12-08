// Journal — FR-JRN-*
import { useState } from 'react';
import { useApp } from '../state/store';
import type { JournalType } from '../platform/types';
import { Plus, Trash2, BookOpen } from 'lucide-react';

const TYPES: JournalType[] = ['morning', 'evening', 'free', 'weekly', 'monthly', 'life-review'];
const MOODS = ['😞', '😕', '😐', '🙂', '🤩'];

export default function JournalPage() {
  const { journal, addJournal, deleteJournal } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<JournalType>('free');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState<number | undefined>();
  const [energy, setEnergy] = useState<number | undefined>();
  const [gratitude, setGratitude] = useState('');
  const [wins, setWins] = useState('');
  const [lessons, setLessons] = useState('');

  const submit = async () => {
    if (!body.trim() && !title.trim()) return;
    await addJournal({
      type, title: title || undefined, body, mood, energy,
      gratitude: gratitude ? gratitude.split('\n').filter(Boolean) : undefined,
      wins: wins ? wins.split('\n').filter(Boolean) : undefined,
      lessons: lessons ? lessons.split('\n').filter(Boolean) : undefined,
    });
    setTitle(''); setBody(''); setGratitude(''); setWins(''); setLessons('');
    setMood(undefined); setEnergy(undefined); setShowForm(false);
  };

  const byDate = [...journal].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Journal</h1>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>{journal.length} entries · every lesson preserved</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={14} /> New Entry</button>
      </div>

      {showForm && (
        <div className="panel p-5 mb-5 rise">
          <div className="flex flex-wrap gap-2 mb-3">
            {TYPES.map((t) => (
              <button key={t} className="btn text-xs capitalize" style={type === t ? { background: 'var(--accent)', color: 'white', borderColor: 'transparent' } : {}} onClick={() => setType(t)}>{t}</button>
            ))}
          </div>
          <input className="input mb-2" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="textarea mb-3" placeholder="What's on your mind?" value={body} onChange={(e) => setBody(e.target.value)} rows={5} autoFocus />

          <div className="grid sm:grid-cols-2 gap-3 mb-3">
            <div>
              <div className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>MOOD</div>
              <div className="flex gap-1.5">
                {MOODS.map((f, i) => (
                  <button key={f} className="text-xl transition-transform hover:scale-110" style={{ opacity: mood === i + 1 ? 1 : 0.4 }} onClick={() => setMood(i + 1)}>{f}</button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-2)' }}>ENERGY</div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} className="w-8 h-8 rounded-full text-xs font-bold" style={{ background: energy === n ? 'var(--accent)' : 'var(--surface-3)', color: energy === n ? 'white' : 'var(--text-2)' }} onClick={() => setEnergy(n)}>{n}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <input className="input" placeholder="Gratitude (one per line)" value={gratitude} onChange={(e) => setGratitude(e.target.value)} />
            <input className="input" placeholder="Wins (one per line)" value={wins} onChange={(e) => setWins(e.target.value)} />
            <input className="input" placeholder="Lessons (one per line)" value={lessons} onChange={(e) => setLessons(e.target.value)} />
          </div>

          <div className="flex gap-2 mt-3">
            <button className="btn btn-primary" onClick={submit}>Save · +5 XP</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {byDate.length === 0 && !showForm && (
          <div className="panel p-10 text-center">
            <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-3)' }}>03</div>
            <div className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>THE STORY STARTS</div>
            <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>Historical records of who you're becoming.</p>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}><BookOpen size={14} /> Write first entry</button>
          </div>
        )}
        {byDate.map((e) => (
          <div key={e.id} className="panel p-5 group relative">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="pill" style={{ background: 'var(--accent-glow)', color: '#8fa8ff' }}>{e.type}</span>
              <span className="text-xs" style={{ color: 'var(--text-3)' }}>{e.date}</span>
              {e.mood && <span className="text-lg">{MOODS[e.mood - 1]}</span>}
              {e.energy && <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>energy {e.energy}/5</span>}
              <button className="ml-auto opacity-0 group-hover:opacity-100" onClick={() => deleteJournal(e.id)}><Trash2 size={14} color="var(--danger)" /></button>
            </div>
            {e.title && <div className="font-semibold mb-1">{e.title}</div>}
            <div className="text-sm whitespace-pre-wrap" style={{ color: 'var(--text-2)' }}>{e.body}</div>
            {(e.gratitude?.length || e.wins?.length || e.lessons?.length) ? (
              <div className="grid sm:grid-cols-3 gap-3 mt-3 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                {e.gratitude?.length ? (
                  <div><div className="text-[10px] font-bold mb-1" style={{ color: 'var(--accent-2)' }}>GRATITUDE</div>
                    {e.gratitude.map((g, i) => <div key={i} className="text-xs" style={{ color: 'var(--text-2)' }}>• {g}</div>)}</div>
                ) : null}
                {e.wins?.length ? (
                  <div><div className="text-[10px] font-bold mb-1" style={{ color: 'var(--success)' }}>WINS</div>
                    {e.wins.map((g, i) => <div key={i} className="text-xs" style={{ color: 'var(--text-2)' }}>• {g}</div>)}</div>
                ) : null}
                {e.lessons?.length ? (
                  <div><div className="text-[10px] font-bold mb-1" style={{ color: 'var(--warning)' }}>LESSONS</div>
                    {e.lessons.map((g, i) => <div key={i} className="text-xs" style={{ color: 'var(--text-2)' }}>• {g}</div>)}</div>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
