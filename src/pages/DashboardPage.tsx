// Dashboard — widget grid with drag-to-reorder (FR-DASH)
import { useState } from 'react';
import { useApp } from '../state/store';
import { WidgetRenderer } from '../widgets';
import { Plus, X, GripVertical } from 'lucide-react';
import { WIDGETS } from '../widgets';
import { uid } from '../platform/seed';

export default function DashboardPage() {
  const { dashboards, saveDashboard, settings } = useApp();
  const dash = dashboards.find((d) => d.isDefault) ?? dashboards[0];
  const [editing, setEditing] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  if (!dash) return <div className="text-sm" style={{ color: 'var(--text-3)' }}>Loading dashboard…</div>;

  const visible = dash.layout.filter((w) => w.visible);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= visible.length || from === to) return;
    const items = [...dash.layout];
    const vis = items.filter((w) => w.visible);
    const [moved] = vis.splice(from, 1);
    vis.splice(to, 0, moved);
    // rebuild layout: moved widgets in new order + hidden at end
    const hidden = items.filter((w) => !w.visible);
    void saveDashboard({ ...dash, layout: [...vis, ...hidden] });
  };

  const toggle = (id: string) => {
    void saveDashboard({
      ...dash,
      layout: dash.layout.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    });
  };

  const addWidget = (type: string) => {
    void saveDashboard({
      ...dash,
      layout: [...dash.layout, {
        id: uid(), widgetType: type,
        position: { x: 0, y: 99, w: 3, h: 2 },
        config: {}, visible: true,
      }],
    });
  };

  const allTypes = Object.keys(WIDGETS);
  const hidden = dash.layout.filter((w) => !w.visible);

  return (
    <div className="max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{dash.name}</h1>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>
            {visible.length} widgets · drag to reorder · everything is live
          </p>
        </div>
        <button className={`btn ${editing ? 'btn-primary' : ''}`} onClick={() => setEditing(!editing)}>
          {editing ? 'Done' : 'Customize'}
        </button>
      </div>

      {editing && (
        <div className="panel p-4 mb-5 flex flex-wrap items-center gap-2 rise">
          <span className="text-xs font-semibold mr-2" style={{ color: 'var(--text-2)' }}>ADD WIDGET:</span>
          {allTypes.map((t) => (
            <button key={t} className="btn btn-ghost text-xs" onClick={() => addWidget(t)}>
              <Plus size={12} /> {t}
            </button>
          ))}
          {hidden.length > 0 && (
            <>
              <span className="text-xs font-semibold ml-4 mr-2" style={{ color: 'var(--text-2)' }}>HIDDEN:</span>
              {hidden.map((w) => (
                <button key={w.id} className="btn text-xs" onClick={() => toggle(w.id)}>
                  <X size={11} /> {w.widgetType}
                </button>
              ))}
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visible.map((w, i) => (
          <div
            key={w.id}
            className="relative group min-h-[160px]"
            draggable={editing}
            onDragStart={() => setDragIdx(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (dragIdx !== null) move(dragIdx, i); setDragIdx(null); }}
          >
            {editing && (
              <div className="absolute -top-2 -left-2 z-10 flex gap-1">
                <button className="w-6 h-6 rounded-full flex items-center justify-center cursor-grab" style={{ background: 'var(--accent)' }} title="Drag">
                  <GripVertical size={12} color="white" />
                </button>
                <button className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: 'var(--danger)' }} onClick={() => toggle(w.id)} title="Hide">
                  <X size={12} color="white" />
                </button>
              </div>
            )}
            <WidgetRenderer type={w.widgetType} />
          </div>
        ))}
      </div>

      {settings && !settings.gamificationEnabled && (
        <div className="mt-6 text-xs" style={{ color: 'var(--text-3)' }}>Gamification is disabled in Settings.</div>
      )}
    </div>
  );
}
