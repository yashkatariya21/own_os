// Project Hub — FR-PROJ-* mini workspaces
import { useState } from 'react';
import { useApp } from '../state/store';
import type { Project, Pillar } from '../platform/types';
import { Plus, Trash2, Rocket, Github, ExternalLink } from 'lucide-react';

const PILLARS: Pillar[] = ['engineer', 'builder', 'health', 'learning', 'creativity', 'life', 'wealth', 'reflection'];
const STATUS_PILL: Record<string, string> = {
  idea: 'var(--text-3)', active: 'var(--accent-2)', paused: 'var(--warning)',
  shipped: 'var(--success)', archived: 'var(--text-3)',
};

export default function ProjectsPage() {
  const { projects, addProject, updateProject, deleteProject } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [vision, setVision] = useState('');
  const [pillar, setPillar] = useState<Pillar | ''>('');
  const [stack, setStack] = useState('');
  const [repo, setRepo] = useState('');

  const open = projects.find((p) => p.id === openId);

  const submit = async () => {
    if (!name.trim()) return;
    await addProject({
      name: name.trim(), vision: vision || undefined,
      pillar: (pillar || undefined) as Pillar | undefined,
      stack: stack ? stack.split(',').map((s) => s.trim()) : [],
      repoUrl: repo || undefined,
    });
    setName(''); setVision(''); setStack(''); setRepo(''); setPillar(''); setShowForm(false);
  };

  const toggleMilestone = async (p: Project, mid: string) => {
    const milestones = p.milestones.map((m) => (m.id === mid ? { ...m, done: !m.done } : m));
    await updateProject(p.id, { milestones });
  };

  const addMilestone = async (p: Project) => {
    const title = prompt('Milestone title?');
    if (!title) return;
    await updateProject(p.id, {
      milestones: [...p.milestones, { id: Date.now().toString(36), title, done: false }],
    });
  };

  if (open) {
    const done = open.milestones.filter((m) => m.done).length;
    const pct = open.milestones.length ? Math.round((done / open.milestones.length) * 100) : 0;
    return (
      <div className="max-w-3xl mx-auto">
        <button className="btn btn-ghost mb-4" onClick={() => setOpenId(null)}>← All projects</button>
        <div className="panel p-6">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{open.name}</h1>
                <span className="pill" style={{ background: 'var(--surface-3)', color: STATUS_PILL[open.status] }}>{open.status}</span>
              </div>
              {open.vision && <p className="text-sm mt-2" style={{ color: 'var(--text-2)' }}>{open.vision}</p>}
            </div>
            <div className="flex gap-2">
              {open.status !== 'shipped' && (
                <button className="btn btn-primary" onClick={() => updateProject(open.id, { status: 'shipped' })}>
                  <Rocket size={14} /> Ship it · +150 XP
                </button>
              )}
              <button className="btn btn-danger" onClick={() => { deleteProject(open.id); setOpenId(null); }}>
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 mt-5">
            <div className="panel-inner p-3">
              <div className="text-[10px] font-bold" style={{ color: 'var(--text-3)' }}>PROGRESS</div>
              <div className="stat-num text-2xl" style={{ color: 'var(--accent-2)' }}>{pct}%</div>
              <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden" style={{ background: 'var(--border)' }}>
                <div className="h-full" style={{ width: `${pct}%`, background: 'var(--accent-2)' }} />
              </div>
            </div>
            <div className="panel-inner p-3">
              <div className="text-[10px] font-bold" style={{ color: 'var(--text-3)' }}>STACK</div>
              <div className="text-sm mt-1 flex flex-wrap gap-1">
                {open.stack?.length ? open.stack.map((s) => (
                  <span key={s} className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>{s}</span>
                )) : <span style={{ color: 'var(--text-3)' }}>—</span>}
              </div>
            </div>
            <div className="panel-inner p-3">
              <div className="text-[10px] font-bold" style={{ color: 'var(--text-3)' }}>LINKS</div>
              <div className="flex gap-2 mt-1.5">
                {open.repoUrl && <a className="btn btn-ghost text-xs" href={open.repoUrl} target="_blank" rel="noreferrer"><Github size={13} /> Repo</a>}
                {open.demoUrl && <a className="btn btn-ghost text-xs" href={open.demoUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Demo</a>}
                {!open.repoUrl && !open.demoUrl && <span className="text-sm" style={{ color: 'var(--text-3)' }}>—</span>}
              </div>
            </div>
          </div>

          {/* Sections as tabs (simplified workspace) */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold tracking-wider" style={{ color: 'var(--text-2)' }}>MILESTONES</div>
              <button className="btn text-xs" onClick={() => addMilestone(open)}>+ Milestone</button>
            </div>
            <div className="flex flex-col gap-2">
              {open.milestones.length === 0 && <div className="text-sm" style={{ color: 'var(--text-3)' }}>No milestones yet — plan the path to shipped.</div>}
              {open.milestones.map((m) => (
                <label key={m.id} className="panel-inner px-4 py-3 flex items-center gap-3 cursor-pointer text-sm">
                  <input type="checkbox" checked={m.done} onChange={() => toggleMilestone(open, m.id)} style={{ accentColor: 'var(--success)' }} />
                  <span className={m.done ? 'line-through opacity-50' : ''}>{m.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t flex gap-2 flex-wrap" style={{ borderColor: 'var(--border)' }}>
            {['idea', 'active', 'paused', 'shipped', 'archived'].map((s) => (
              <button key={s} className="btn text-xs capitalize" style={open.status === s ? { background: 'var(--accent)', color: 'white', borderColor: 'transparent' } : {}} onClick={() => updateProject(open.id, { status: s as Project['status'] })}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Projects</h1>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>
            {projects.filter((p) => p.status === 'shipped').length} shipped · fewer, better projects
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={14} /> New Project</button>
      </div>

      {showForm && (
        <div className="panel p-5 mb-5 rise">
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="input sm:col-span-2" placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            <textarea className="textarea sm:col-span-2" placeholder="Vision — why does this exist?" value={vision} onChange={(e) => setVision(e.target.value)} />
            <select className="select" value={pillar} onChange={(e) => setPillar(e.target.value as Pillar | '')}>
              <option value="">No pillar</option>
              {PILLARS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input className="input" placeholder="Stack (comma-sep)" value={stack} onChange={(e) => setStack(e.target.value)} />
            <input className="input sm:col-span-2" placeholder="Repo URL (optional)" value={repo} onChange={(e) => setRepo(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-3">
            <button className="btn btn-primary" onClick={submit}>Create project</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        {projects.length === 0 && !showForm && (
          <div className="sm:col-span-2 panel p-10 text-center">
            <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-3)' }}>05</div>
            <div className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>CITIES TO BUILD</div>
            <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>Every project is a city in your civilization.</p>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={14} /> Start first project</button>
          </div>
        )}
        {projects.map((p) => {
          const done = p.milestones.filter((m) => m.done).length;
          const pct = p.milestones.length ? Math.round((done / p.milestones.length) * 100) : 0;
          return (
            <button key={p.id} className="panel p-5 text-left hover:border-[var(--accent)] transition-all" onClick={() => setOpenId(p.id)}>
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold">{p.name}</div>
                <span className="pill" style={{ background: 'var(--surface-3)', color: STATUS_PILL[p.status] }}>{p.status}</span>
              </div>
              {p.vision && <div className="text-xs mt-1.5 line-clamp-2" style={{ color: 'var(--text-3)' }}>{p.vision}</div>}
              <div className="flex items-center gap-2 mt-3">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: p.status === 'shipped' ? 'var(--success)' : 'var(--accent-2)' }} />
                </div>
                <span className="stat-num text-[11px]" style={{ color: 'var(--text-3)' }}>{pct}%</span>
              </div>
              <div className="flex gap-1 mt-2 flex-wrap">
                {p.stack?.slice(0, 4).map((s) => (
                  <span key={s} className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-3)', color: 'var(--text-3)' }}>{s}</span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
