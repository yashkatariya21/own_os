// Growth Corner — FR-GC-* digital study table
import { useState } from 'react';
import { useApp } from '../state/store';
import { Plus, Trash2, Pin } from 'lucide-react';

interface CornerItem {
  id: string;
  kind: 'poster' | 'quote' | 'vision' | 'focus' | 'sprint' | 'reminder';
  text: string;
}

const STORAGE_KEY = 'growthos.corner';

function load(): CornerItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* noop */ }
  return [
    { id: 'c1', kind: 'vision', text: 'Become an exceptional software engineer who builds products.' },
    { id: 'c2', kind: 'quote', text: 'Building teaches better than consuming.' },
    { id: 'c3', kind: 'focus', text: 'Placements first. Ship GrowthOS. Stay consistent.' },
  ];
}

export default function GrowthCornerPage() {
  const { profile, quests, toast } = useApp();
  const [items, setItems] = useState<CornerItem[]>(load);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<CornerItem['kind']>('quote');

  const save = (next: CornerItem[]) => {
    setItems(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const add = () => {
    if (!text.trim()) return;
    save([...items, { id: Date.now().toString(36), kind, text: text.trim() }]);
    setText('');
    toast('Pinned to your Growth Corner', 'info');
  };

  const activeQuests = quests.filter((q) => q.status !== 'completed' && q.status !== 'archived').slice(0, 3);

  const KIND_META: Record<CornerItem['kind'], { label: string; color: string }> = {
    vision: { label: 'VISION', color: 'var(--accent-2)' },
    quote: { label: 'QUOTE', color: 'var(--warning)' },
    poster: { label: 'POSTER', color: '#c084fc' },
    focus: { label: 'CURRENT FOCUS', color: 'var(--success)' },
    sprint: { label: 'SPRINT', color: 'var(--accent)' },
    reminder: { label: 'DAILY REMINDER', color: 'var(--danger)' },
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <div className="text-xs font-mono mb-1" style={{ color: 'var(--text-3)' }}>YOUR ROOM</div>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          GROWTH <span style={{ WebkitTextStroke: '1px var(--text-2)', color: 'transparent' }}>CORNER</span>
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>
          Opening this should feel like sitting at your study table — {profile?.identity.name ?? 'Yash'}'s digital room.
        </p>
      </div>

      {/* Focus board */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <div className="panel p-5 md:col-span-2" style={{ background: 'linear-gradient(135deg, var(--accent-glow), var(--surface-1))' }}>
          <div className="text-[10px] font-bold tracking-wider mb-2" style={{ color: 'var(--accent-2)' }}>CURRENT FOCUS</div>
          <div className="text-lg font-semibold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            {items.find((i) => i.kind === 'focus')?.text ?? 'Set your focus below'}
          </div>
          <div className="mt-4">
            <div className="text-[10px] font-bold tracking-wider mb-1.5" style={{ color: 'var(--text-3)' }}>ACTIVE QUESTS</div>
            {activeQuests.length === 0 && <div className="text-sm" style={{ color: 'var(--text-3)' }}>No active quests</div>}
            {activeQuests.map((q) => (
              <div key={q.id} className="text-sm mb-1" style={{ color: 'var(--text-2)' }}>⚔️ {q.title}</div>
            ))}
          </div>
        </div>
        <div className="panel p-5 flex flex-col justify-center items-center text-center">
          <div className="text-[10px] font-bold tracking-wider mb-2" style={{ color: 'var(--text-3)' }}>DAILY REMINDER</div>
          <div className="text-sm font-medium leading-snug" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            {items.find((i) => i.kind === 'reminder')?.text ?? 'Consistency beats motivation.'}
          </div>
        </div>
      </div>

      {/* Wall */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        {items.filter((i) => i.kind !== 'focus' && i.kind !== 'reminder').map((item) => (
          <div key={item.id} className="panel p-4 relative group" style={{ minHeight: 110 }}>
            <div className="text-[10px] font-bold tracking-wider mb-2" style={{ color: KIND_META[item.kind].color }}>
              {KIND_META[item.kind].label}
            </div>
            <div className="text-sm" style={{ fontFamily: item.kind === 'quote' ? 'Space Grotesk, sans-serif' : undefined }}>
              {item.kind === 'quote' ? `"${item.text}"` : item.text}
            </div>
            <button className="absolute top-3 right-3 opacity-0 group-hover:opacity-100" onClick={() => save(items.filter((x) => x.id !== item.id))}>
              <Trash2 size={13} color="var(--danger)" />
            </button>
          </div>
        ))}
      </div>

      {/* Add */}
      <div className="panel p-5">
        <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--text-2)' }}>PIN TO YOUR WALL</div>
        <div className="flex flex-wrap gap-2 mb-3">
          {(Object.keys(KIND_META) as CornerItem['kind'][]).map((k) => (
            <button key={k} className="btn text-xs capitalize" style={kind === k ? { background: 'var(--accent)', color: 'white', borderColor: 'transparent' } : {}} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="input flex-1" placeholder="Poster, quote, vision, focus, sprint, or reminder…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn btn-primary" onClick={add}><Plus size={14} /> Pin</button>
        </div>
      </div>
    </div>
  );
}
