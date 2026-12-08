// Habits — FR-HABIT-* with date strip (ref 2), streaks, heatmap
import { useState } from 'react';
import { useApp } from '../state/store';
import { Flame, Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';
import type { Pillar } from '../platform/types';

const PILLARS: Pillar[] = ['engineer', 'builder', 'health', 'learning', 'creativity', 'life', 'wealth', 'reflection'];

function dateStr(d: Date) { return d.toISOString().slice(0, 10); }

export default function HabitsPage() {
  const { habits, checkins, streaks, addHabit, toggleCheckin, deleteHabit } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [diff, setDiff] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [pillar, setPillar] = useState<Pillar | ''>('');
  const [cue, setCue] = useState('');
  const [selected, setSelected] = useState(dateStr(new Date()));

  // date strip: last 7 days
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const active = habits.filter((h) => !h.archivedAt);
  const doneToday = active.filter((h) => checkins.some((c) => c.habitId === h.id && c.date === selected)).length;

  const submit = async () => {
    if (!name.trim()) return;
    await addHabit({ name: name.trim(), difficulty: diff, pillar: (pillar || undefined) as Pillar | undefined, cue: cue || undefined });
    setName(''); setCue(''); setPillar(''); setShowForm(false);
  };

  // yearly heatmap for selected/all habits (last 15 weeks)
  const heatDays = Array.from({ length: 105 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (104 - i));
    return dateStr(d);
  });
  const heatCount = (date: string) => checkins.filter((c) => c.date === date).length;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Habits</h1>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>{doneToday}/{active.length} done on selected day · consistency &gt; motivation</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={14} /> New Habit</button>
      </div>

      {/* Date strip — ref 2 */}
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {days.map((d) => {
          const ds = dateStr(d);
          const isSel = ds === selected;
          const isToday = ds === dateStr(new Date());
          const count = active.filter((h) => checkins.some((c) => c.habitId === h.id && c.date === ds)).length;
          return (
            <button
              key={ds}
              onClick={() => setSelected(ds)}
              className="min-w-[64px] rounded-2xl px-3 py-2.5 text-center transition-all"
              style={{
                background: isSel ? 'var(--text-1)' : 'var(--surface-2)',
                color: isSel ? 'var(--bg-gradient-to)' : 'var(--text-1)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="text-[10px] font-semibold uppercase opacity-70">{d.toLocaleDateString([], { weekday: 'short' })}</div>
              <div className="stat-num text-lg leading-tight">{d.getDate()}</div>
              <div className="text-[9px] opacity-70">{count}/{active.length}</div>
            </button>
          );
        })}
      </div>

      {showForm && (
        <div className="panel p-5 mb-5 rise">
          <div className="grid md:grid-cols-2 gap-3">
            <input className="input md:col-span-2" placeholder="Habit name — e.g. Gym, DSA 1 problem, Read 20 pages" value={name} onChange={(e) => setName(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && submit()} />
            <select className="select" value={diff} onChange={(e) => setDiff(e.target.value as 'easy' | 'medium' | 'hard')}>
              <option value="easy">easy · 10 XP</option>
              <option value="medium">medium · 20 XP</option>
              <option value="hard">hard · 40 XP</option>
            </select>
            <select className="select" value={pillar} onChange={(e) => setPillar(e.target.value as Pillar | '')}>
              <option value="">No pillar</option>
              {PILLARS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input className="input md:col-span-2" placeholder="Cue — make it obvious (Atomic Habits)" value={cue} onChange={(e) => setCue(e.target.value)} />
          </div>
          <div className="flex gap-2 mt-3">
            <button className="btn btn-primary" onClick={submit}>Create habit</button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Habit cards */}
      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        {active.length === 0 && !showForm && (
          <div className="sm:col-2 panel p-10 text-center">
            <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-3)' }}>02</div>
            <div className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>BUILD THE CHAIN</div>
            <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>Habits are buildings in your civilization.</p>
            <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={14} /> Add first habit</button>
          </div>
        )}
        {active.map((h) => {
          const done = checkins.some((c) => c.habitId === h.id && c.date === selected);
          const streak = streaks.find((s) => s.habitId === h.id);
          const rate30 = (() => {
            const last30 = Array.from({ length: 30 }, (_, i) => {
              const d = new Date(); d.setDate(d.getDate() - i); return dateStr(d);
            });
            const hit = last30.filter((dt) => checkins.some((c) => c.habitId === h.id && c.date === dt)).length;
            return Math.round((hit / 30) * 100);
          })();
          return (
            <div
              key={h.id}
              className="panel p-4 cursor-pointer transition-all group relative"
              style={{ borderColor: done ? 'var(--success)' : undefined }}
              onClick={() => toggleCheckin(h.id, selected)}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{h.name}</div>
                  {h.cue && <div className="text-[11px] truncate" style={{ color: 'var(--text-3)' }}>{h.cue}</div>}
                </div>
                {done
                  ? <CheckCircle2 size={22} color="var(--success)" />
                  : <Circle size={22} color="var(--text-3)" className="group-hover:opacity-70" />}
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-2)' }}>
                  <span className="flex items-center gap-1" style={{ color: (streak?.current ?? 0) > 0 ? 'var(--warning)' : 'var(--text-3)' }}>
                    <Flame size={12} className={(streak?.current ?? 0) > 0 ? 'flame' : ''} /> {streak?.current ?? 0}d
                  </span>
                  <span>best {streak?.best ?? 0}</span>
                  <span>{rate30}%</span>
                </div>
                <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>{h.difficulty}</span>
              </div>
              <button
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100"
                onClick={(e) => { e.stopPropagation(); void deleteHabit(h.id); }}
                title="Delete"
              >
                <Trash2 size={13} color="var(--danger)" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Heatmap */}
      <div className="panel p-5">
        <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--text-2)' }}>YEARLY HEATMAP</div>
        <div className="flex flex-wrap gap-[3px]">
          {heatDays.map((d) => {
            const n = heatCount(d);
            const alpha = n === 0 ? 0.08 : Math.min(1, 0.3 + n * 0.25);
            return (
              <div
                key={d}
                title={`${d} · ${n} check-ins`}
                className="w-[14px] h-[14px] rounded-[3px]"
                style={{ background: n === 0 ? 'var(--surface-3)' : `color-mix(in srgb, var(--success) ${alpha * 100}%, transparent)` }}
              />
            );
          })}
        </div>
        <div className="flex items-center gap-2 mt-3 text-[10px]" style={{ color: 'var(--text-3)' }}>
          Less
          {[0.08, 0.35, 0.6, 0.85, 1].map((a) => (
            <span key={a} className="w-[12px] h-[12px] rounded-[3px]" style={{ background: a < 0.1 ? 'var(--surface-3)' : `color-mix(in srgb, var(--success) ${a * 100}%, transparent)` }} />
          ))}
          More
        </div>
      </div>
    </div>
  );
}
