// Quests — FR-QUEST-*
import { useState } from 'react';
import { useApp } from '../state/store';
import type { Quest, QuestDifficulty, QuestType, Pillar } from '../platform/types';
import { Plus, Trash2, CheckCircle2, Circle, Filter } from 'lucide-react';

const DIFFS: QuestDifficulty[] = ['trivial', 'easy', 'medium', 'hard', 'epic', 'legendary'];
const TYPES: QuestType[] = ['main', 'side', 'daily', 'weekly', 'monthly', 'epic', 'legendary', 'life'];
const PILLARS: Pillar[] = ['engineer', 'builder', 'health', 'learning', 'creativity', 'life', 'wealth', 'reflection'];

const DIFF_COLOR: Record<string, string> = {
  trivial: 'var(--text-3)', easy: 'var(--success)', medium: 'var(--accent-2)',
  hard: 'var(--warning)', epic: '#c084fc', legendary: 'var(--xp)',
};

export default function QuestsPage() {
  const { quests, addQuest, completeQuest, deleteQuest, updateQuest } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<'open' | 'completed' | 'all'>('open');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [type, setType] = useState<QuestType>('side');
  const [diff, setDiff] = useState<QuestDifficulty>('medium');
  const [pillar, setPillar] = useState<Pillar | ''>('');
  const [due, setDue] = useState('');

  const list = quests
    .filter((q) => filter === 'all' ? true : filter === 'open' ? q.status !== 'completed' && q.status !== 'archived' : q.status === 'completed')
    .sort((a, b) => (a.dueAt ?? '9').localeCompare(b.dueAt ?? '9'));

  const submit = async () => {
    if (!title.trim()) return;
    await addQuest({
      title: title.trim(), description: desc || undefined, type, difficulty: diff,
      pillar: (pillar || undefined) as Pillar | undefined,
      dueAt: due || undefined,
    });
    setTitle(''); setDesc(''); setDue(''); setPillar(''); setShowForm(false);
  };

  const statusPill = (q: Quest) => {
    if (q.status === 'completed') return <span className="pill pill-done">done</span>;
    if (q.status === 'in-progress') return <span className="pill pill-progress">in progress</span>;
    if (q.status === 'failed') return <span className="pill pill-closed">failed</span>;
    return <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>open</span>;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Quests</h1>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>Big missions, not micro-tasks. {quests.filter((q) => q.status !== 'completed').length} active</p>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-full overflow-hidden" style={{ border: '1px solid var(--border)' }}>
            {(['open', 'completed', 'all'] as const).map((f) => (
              <button
                key={f} className="px-3 py-1.5 text-xs font-semibold capitalize"
                style={{ background: filter === f ? 'var(--accent)' : 'transparent', color: filter === f ? 'white' : 'var(--text-2)' }}
                onClick={() => setFilter(f)}
              >{f}</button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            <Plus size={14} /> New Quest
          </button>
        </div>
      </div>

      {showForm && (
        <div className="panel p-5 mb-5 rise">
          <div className="grid md:grid-cols-2 gap-3">
            <input className="input md:col-span-2" placeholder="Quest title — what's the mission?" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && submit()} />
            <textarea className="textarea md:col-span-2" placeholder="Why does this matter? (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <select className="select" value={type} onChange={(e) => setType(e.target.value as QuestType)}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="select" value={diff} onChange={(e) => setDiff(e.target.value as QuestDifficulty)}>
              {DIFFS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="select" value={pillar} onChange={(e) => setPillar(e.target.value as Pillar | '')}>
              <option value="">No pillar</option>
              {PILLARS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-3">
            <button className="btn btn-primary" onClick={submit}>Create quest · +{diff === 'trivial' ? 5 : diff === 'easy' ? 10 : diff === 'medium' ? 25 : diff === 'hard' ? 50 : diff === 'epic' ? 120 : 300} XP</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {list.length === 0 && (
          <div className="panel p-10 text-center">
            <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-3)' }}>01</div>
            <div className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>QUESTS AWAITING</div>
            <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>Every legend starts with one mission.</p>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={14} /> Create your first quest</button>
          </div>
        )}
        {list.map((q) => (
          <div key={q.id} className="panel px-4 py-3.5 flex items-center gap-3 group">
            <button
              className="shrink-0 transition-colors"
              style={{ color: q.status === 'completed' ? 'var(--success)' : 'var(--text-3)' }}
              onClick={() => q.status === 'completed' ? updateQuest(q.id, { status: 'open' }) : completeQuest(q.id)}
              title={q.status === 'completed' ? 'Reopen' : 'Complete'}
            >
              {q.status === 'completed' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
            </button>
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-medium ${q.status === 'completed' ? 'line-through opacity-50' : ''}`}>
                {q.title}
              </div>
              {q.description && <div className="text-xs truncate" style={{ color: 'var(--text-3)' }}>{q.description}</div>}
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="pill" style={{ background: 'var(--surface-3)', color: DIFF_COLOR[q.difficulty] }}>{q.difficulty}</span>
                <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>{q.type}</span>
                {q.pillar && <span className="pill" style={{ background: 'var(--accent-glow)', color: '#8fa8ff' }}>{q.pillar}</span>}
                {q.dueAt && <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>due {q.dueAt}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="stat-num text-sm" style={{ color: 'var(--xp)' }}>+{q.xpReward}</span>
              {statusPill(q)}
              <button className="opacity-0 group-hover:opacity-100 btn-ghost" onClick={() => deleteQuest(q.id)} title="Delete">
                <Trash2 size={14} color="var(--danger)" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
