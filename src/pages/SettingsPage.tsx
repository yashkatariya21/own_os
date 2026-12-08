// Settings — profile (Digital DNA), theme, AI, gamification, data export/import
import { useRef, useState } from 'react';
import { useApp, levelFromXp } from '../state/store';
import { storageMode } from '../platform/db';
import { Download, Upload, Sun, Moon, Zap, Brain, User } from 'lucide-react';

const THEMES = [
  { id: 'nebula', name: 'Nebula', from: '#0A2CE1', to: '#020207' },
  { id: 'ember', name: 'Ember', from: '#E4320D', to: '#050202' },
  { id: 'bloom', name: 'Bloom', from: '#00A5A4', to: '#090F0E' },
  { id: 'noir', name: 'Noir', from: '#FF2D78', to: '#050505' },
];

export default function SettingsPage() {
  const {
    profile, saveProfile, settings, saveSettings, exportData, importData,
    xp, toast, decisions, memories, insights, quests, habits, notes, journal,
  } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [exportText, setExportText] = useState('');

  if (!profile || !settings) return <div className="text-sm" style={{ color: 'var(--text-3)' }}>Loading…</div>;

  const totalXp = xp.reduce((s, x) => s + x.amount, 0);
  const { level } = levelFromXp(totalXp);

  const doExport = async () => {
    const json = await exportData();
    setExportText(json);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `growthos-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast('Full export downloaded', 'info');
  };

  const doImport = async (file: File) => {
    const text = await file.text();
    const res = await importAll(text);
    if (res.ok) toast('Import complete — civilization restored', 'achievement');
    else toast(`Import failed: ${res.error}`, 'info');
  };

  async function importAll(text: string) {
    return importData(text);
  }

  const updateIdentity = (patch: Partial<typeof profile.identity>) => {
    void saveProfile({ ...profile, identity: { ...profile.identity, ...patch } });
  };

  const rowStats = [
    ['Quests', quests.length], ['Habits', habits.length], ['Notes', notes.length],
    ['Journal', journal.length], ['Memories', memories.length], ['Insights', insights.length],
    ['Decisions', decisions.length], ['Level', level],
  ] as const;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Settings</h1>
        <p className="text-sm" style={{ color: 'var(--text-2)' }}>Digital DNA, themes, AI, data ownership</p>
      </div>

      {/* Profile */}
      <div className="panel p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <User size={16} color="var(--accent-2)" />
          <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--text-2)' }}>DIGITAL DNA</span>
          <span className="ml-auto stat-num text-sm" style={{ color: 'var(--xp)' }}>LVL {level} · {totalXp.toLocaleString()} XP</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs" style={{ color: 'var(--text-3)' }}>Name
            <input className="input mt-1" value={profile.identity.name} onChange={(e) => updateIdentity({ name: e.target.value })} />
          </label>
          <label className="text-xs" style={{ color: 'var(--text-3)' }}>College
            <input className="input mt-1" value={profile.identity.college ?? ''} onChange={(e) => updateIdentity({ college: e.target.value })} />
          </label>
          <label className="text-xs sm:col-span-2" style={{ color: 'var(--text-3)' }}>Mission
            <input className="input mt-1" value={profile.identity.mission ?? ''} onChange={(e) => updateIdentity({ mission: e.target.value })} />
          </label>
          <label className="text-xs sm:col-span-2" style={{ color: 'var(--text-3)' }}>Career vision
            <textarea className="textarea mt-1" value={profile.identity.careerVision ?? ''} onChange={(e) => updateIdentity({ careerVision: e.target.value })} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.pillars.map((p) => (
            <span key={p} className="pill capitalize" style={{ background: 'var(--accent-glow)', color: '#8fa8ff' }}>{p}</span>
          ))}
        </div>
        <div className="mt-3 text-[11px]" style={{ color: 'var(--text-3)' }}>
          Learning: {profile.learningStyle.modes.join(', ')} · Big missions: {profile.productivityStyle.prefersBigMissions ? 'yes' : 'no'}
        </div>
      </div>

      {/* Themes */}
      <div className="panel p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Sun size={16} color="var(--warning)" />
          <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--text-2)' }}>THEME</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              className="rounded-2xl p-3 text-left border transition-all"
              style={{
                borderColor: settings.themeId === t.id ? 'var(--accent)' : 'var(--border)',
                background: `linear-gradient(135deg, ${t.from}, ${t.to})`,
                boxShadow: settings.themeId === t.id ? '0 0 0 2px var(--accent-glow)' : undefined,
              }}
              onClick={() => void saveSettings({ ...settings, themeId: t.id })}
            >
              <div className="text-xs font-bold">{t.name}</div>
              <div className="text-[10px] opacity-70">{t.id === settings.themeId ? 'active' : 'apply'}</div>
            </button>
          ))}
        </div>
      </div>

      {/* AI & Gamification */}
      <div className="panel p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Brain size={16} color="var(--accent-2)" />
          <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--text-2)' }}>AI & GAMIFICATION</span>
        </div>
        <div className="flex flex-col gap-3">
          <Toggle
            label="AI insights & chat" desc="Rules-first coach — works offline"
            on={settings.aiEnabled}
            onChange={(v) => void saveSettings({ ...settings, aiEnabled: v })}
          />
          <Toggle
            label="Gamification" desc="XP, levels, achievements, celebrations"
            on={settings.gamificationEnabled}
            onChange={(v) => void saveSettings({ ...settings, gamificationEnabled: v })}
          />
          <label className="text-xs" style={{ color: 'var(--text-3)' }}>AI intensity
            <select className="select mt-1" value={settings.intensity} onChange={(e) => void saveSettings({ ...settings, intensity: e.target.value as typeof settings.intensity })}>
              <option value="gentle">gentle</option>
              <option value="normal">normal</option>
              <option value="strict">strict</option>
            </select>
          </label>
        </div>
      </div>

      {/* Data */}
      <div className="panel p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Download size={16} color="var(--success)" />
          <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--text-2)' }}>DATA OWNERSHIP</span>
        </div>
        <p className="text-sm mb-3" style={{ color: 'var(--text-2)' }}>
          Local-first. Your data never leaves this device — saved on every action, restored on every open.
          Full JSON export always available (NFR-003).
        </p>
        <div className="text-[11px] mb-3" style={{ color: 'var(--text-3)' }}>
          Storage: <b style={{ color: 'var(--accent-2)' }}>{storageMode() === 'idb' ? 'IndexedDB (full)' : storageMode() === 'ls' ? 'localStorage (fallback)' : 'memory (session only — export recommended!)'}</b>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={doExport}><Download size={14} /> Export full bundle</button>
          <button className="btn" onClick={() => fileRef.current?.click()}><Upload size={14} /> Import export</button>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void doImport(f); }} />
        </div>
        {exportText && (
          <details className="mt-3">
            <summary className="text-xs cursor-pointer" style={{ color: 'var(--text-3)' }}>Preview last export ({(exportText.length / 1024).toFixed(1)} KB)</summary>
            <pre className="text-[10px] mt-2 p-3 rounded-xl overflow-x-auto max-h-40" style={{ background: 'var(--surface-2)', color: 'var(--text-2)' }}>{exportText.slice(0, 2000)}…</pre>
          </details>
        )}
      </div>

      {/* Civilization stats */}
      <div className="panel p-5">
        <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--text-2)' }}>CIVILIZATION AT A GLANCE</div>
        <div className="grid grid-cols-4 gap-3">
          {rowStats.map(([label, n]) => (
            <div key={label} className="text-center">
              <div className="stat-num text-xl">{n}</div>
              <div className="text-[10px]" style={{ color: 'var(--text-3)' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, desc, on, onChange }: { label: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <button
        role="switch" aria-checked={on}
        className="w-11 h-6 rounded-full transition-all relative shrink-0"
        style={{ background: on ? 'var(--accent)' : 'var(--surface-3)', border: '1px solid var(--border)' }}
        onClick={() => onChange(!on)}
      >
        <span className="absolute top-0.5 w-4.5 h-4.5 rounded-full transition-all" style={{ left: on ? 22 : 3, width: 18, height: 18, background: 'white' }} />
      </button>
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-[11px]" style={{ color: 'var(--text-3)' }}>{desc}</div>
      </div>
    </label>
  );
}
