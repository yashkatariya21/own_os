// Notes — FR-NOTE-* with [[wikilinks]] and backlinks
import { useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { Plus, Trash2, Pin, Search, ArrowLeft } from 'lucide-react';

function renderBody(body: string): React.ReactNode {
  // simple markdown-lite + [[wikilinks]]
  const lines = body.split('\n');
  return lines.map((line, i) => {
    if (line.startsWith('## ')) return <h3 key={i} className="text-base font-bold mt-3 mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{line.slice(3)}</h3>;
    if (line.startsWith('- ')) return <li key={i} className="text-sm ml-4" style={{ color: 'var(--text-2)' }}>{inline(line.slice(2))}</li>;
    if (!line.trim()) return <div key={i} className="h-2" />;
    return <p key={i} className="text-sm mb-1" style={{ color: 'var(--text-2)' }}>{inline(line)}</p>;
  });
}
function inline(text: string): React.ReactNode[] {
  const parts = text.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith('[[') && p.endsWith(']]')) {
      return <span key={i} className="font-medium" style={{ color: 'var(--accent-2)', cursor: 'pointer' }}>{p.slice(2, -2)}</span>;
    }
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    return <span key={i}>{p}</span>;
  });
}

export default function NotesPage() {
  const { notes, addNote, updateNote, deleteNote } = useApp();
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const filtered = notes
    .filter((n) => n.title.toLowerCase().includes(q.toLowerCase()) || n.body.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));

  const selected = notes.find((n) => n.id === selectedId);

  // backlinks: notes whose body mentions [[selected.title]]
  const backlinks = useMemo(() => {
    if (!selected) return [];
    return notes.filter((n) => n.id !== selected.id && n.body.includes(`[[${selected.title}]]`));
  }, [selected, notes]);

  const create = async () => {
    const title = newTitle.trim() || 'Untitled';
    await addNote({ title, body: '' });
    setNewTitle(''); setCreating(false);
  };

  if (selected) {
    return (
      <div className="max-w-3xl mx-auto">
        <button className="btn btn-ghost mb-4" onClick={() => setSelectedId(null)}><ArrowLeft size={14} /> All notes</button>
        <div className="panel p-6">
          <input
            className="w-full bg-transparent text-2xl font-bold outline-none mb-1"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            value={selected.title}
            onChange={(e) => updateNote(selected.id, { title: e.target.value })}
          />
          <div className="text-xs mb-4" style={{ color: 'var(--text-3)' }}>
            updated {new Date(selected.updatedAt).toLocaleString()} · use [[Title]] to link notes
          </div>
          <textarea
            className="w-full bg-transparent outline-none text-sm leading-relaxed resize-none"
            style={{ color: 'var(--text-2)', minHeight: 320 }}
            value={selected.body}
            onChange={(e) => updateNote(selected.id, { body: e.target.value })}
            placeholder="Start writing…"
          />
          {backlinks.length > 0 && (
            <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <div className="text-[10px] font-bold mb-2" style={{ color: 'var(--text-3)' }}>BACKLINKS</div>
              {backlinks.map((b) => (
                <button key={b.id} className="block text-sm mb-1 hover:underline" style={{ color: 'var(--accent-2)' }} onClick={() => setSelectedId(b.id)}>
                  ← {b.title}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 mt-4 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <button className="btn" onClick={() => updateNote(selected.id, { pinned: !selected.pinned })}>
              <Pin size={13} /> {selected.pinned ? 'Unpin' : 'Pin'}
            </button>
            <button className="btn btn-danger" onClick={() => { deleteNote(selected.id); setSelectedId(null); }}>
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Notes</h1>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>{notes.length} notes · wikilinks connect everything</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" color="var(--text-3)" />
            <input className="input pl-9 w-44" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={14} /> New</button>
        </div>
      </div>

      {creating && (
        <div className="panel p-4 mb-4 flex gap-2 rise">
          <input className="input flex-1" placeholder="Note title…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && create()} />
          <button className="btn btn-primary" onClick={create}>Create · +3 XP</button>
          <button className="btn btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.length === 0 && !creating && (
          <div className="sm:col-span-2 lg:col-span-3 panel p-10 text-center">
            <div className="text-xs font-mono mb-2" style={{ color: 'var(--text-3)' }}>04</div>
            <div className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>EMPTY ARCHIVE</div>
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>Capture knowledge. Link it with [[wikilinks]].</p>
          </div>
        )}
        {filtered.map((n) => (
          <button
            key={n.id}
            className="panel p-4 text-left transition-all hover:border-[var(--accent)] group"
            onClick={() => setSelectedId(n.id)}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-sm truncate">{n.title}</div>
              {n.pinned && <Pin size={12} color="var(--accent-2)" />}
            </div>
            <div className="text-xs mt-1.5 line-clamp-3" style={{ color: 'var(--text-3)' }}>
              {n.body.slice(0, 120) || 'Empty note'}
            </div>
            <div className="text-[10px] mt-2" style={{ color: 'var(--text-3)' }}>
              {new Date(n.updatedAt).toLocaleDateString()}
            </div>
          </button>
        ))}
      </div>

      {/* preview of rendered selected-style body in list? keep list simple */}
      <div className="mt-6 text-[11px]" style={{ color: 'var(--text-3)' }}>
        Tip: open a note to edit; type [[Another Note]] to create backlinks.
      </div>
    </div>
  );
}
