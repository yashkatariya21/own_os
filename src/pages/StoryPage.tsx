// Story of Yash — FR-STORY-* editorial timeline (ref 3 typography)
import { useState } from 'react';
import { useApp } from '../state/store';
import { Plus, Trash2 } from 'lucide-react';

export default function StoryPage() {
  const { timeline, addTimeline, deleteTimeline } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [chapter, setChapter] = useState('');
  const [summary, setSummary] = useState('');
  const [impact, setImpact] = useState('');

  const events = [...timeline].sort((a, b) => a.date.localeCompare(b.date));
  const chapters = [...new Set(events.map((e) => e.chapter).filter(Boolean))] as string[];

  const submit = async () => {
    if (!title.trim()) return;
    await addTimeline({ title: title.trim(), date, chapter: chapter || undefined, summary: summary || undefined, impact: impact || undefined });
    setTitle(''); setSummary(''); setImpact(''); setChapter(''); setShowForm(false);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-end justify-between mb-8 flex-wrap gap-3">
        <div>
          <div className="text-xs font-mono mb-1" style={{ color: 'var(--text-3)' }}>VOL. 10</div>
          <h1 className="text-4xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            THE STORY <span style={{ WebkitTextStroke: '1px var(--text-2)', color: 'transparent' }}>OF YASH</span>
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>Not a journal — an autobiography, one chapter at a time</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={14} /> Add Event</button>
      </div>

      {showForm && (
        <div className="panel p-5 mb-6 rise">
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="input" placeholder="Milestone title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <input className="input" placeholder="Chapter — e.g. Builder Origin" value={chapter} onChange={(e) => setChapter(e.target.value)} />
            <input className="input" placeholder="Impact on future (optional)" value={impact} onChange={(e) => setImpact(e.target.value)} />
            <textarea className="textarea sm:col-span-2" placeholder="Summary…" value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-3">
            <button className="btn btn-primary" onClick={submit}>Add to story</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {events.length === 0 && !showForm && (
        <div className="panel p-12 text-center mb-6">
          <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-3)' }}>01</div>
          <div className="text-4xl font-bold mb-3" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            CHAPTER <span style={{ WebkitTextStroke: '1px var(--text-2)', color: 'transparent' }}>ONE</span>
          </div>
          <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>Your civilization has a history waiting to be written.</p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={14} /> Record first milestone</button>
        </div>
      )}

      {/* Timeline */}
      <div className="relative pl-6">
        <div className="absolute left-[7px] top-2 bottom-2 w-0.5" style={{ background: 'linear-gradient(180deg, var(--accent), transparent)' }} />
        {events.map((e, i) => (
          <div key={e.id} className="relative mb-8 group">
            <span
              className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full border-2"
              style={{ background: e.importance === 3 ? 'var(--warning)' : 'var(--accent)', borderColor: 'var(--bg-gradient-to)' }}
            />
            <div className="panel p-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-[11px] font-mono mb-1" style={{ color: 'var(--text-3)' }}>
                    {String(i + 1).padStart(2, '0')} · {e.date}
                  </div>
                  <h2 className="text-xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{e.title}</h2>
                  {e.chapter && (
                    <span className="pill mt-1 inline-flex" style={{ background: 'var(--accent-glow)', color: '#8fa8ff' }}>{e.chapter}</span>
                  )}
                </div>
                <button className="opacity-0 group-hover:opacity-100" onClick={() => deleteTimeline(e.id)}>
                  <Trash2 size={14} color="var(--danger)" />
                </button>
              </div>
              {e.summary && <p className="text-sm mt-3" style={{ color: 'var(--text-2)' }}>{e.summary}</p>}
              {e.impact && (
                <div className="mt-3 pt-3 border-t text-xs" style={{ borderColor: 'var(--border)', color: 'var(--accent-2)' }}>
                  ↳ Impact: {e.impact}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {chapters.length > 0 && (
        <div className="panel p-5 mt-4">
          <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--text-2)' }}>CHAPTERS</div>
          <div className="flex flex-wrap gap-2">
            {chapters.map((c) => (
              <span key={c} className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-1)', padding: '6px 14px', fontSize: 12 }}>{c}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
