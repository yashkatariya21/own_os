// App shell — rail, topbar, command palette, toasts
import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ListChecks, Repeat, BookOpen, StickyNote, GitBranch,
  Award, BarChart3, ScrollText, FolderKanban, Brain, Home, Settings as Cog,
  Search, Bell, Sun, Moon, Zap, X, Trophy, ArrowUp, Sparkles, Bot,
} from 'lucide-react';
import { useApp } from '../state/store';
import { bus } from '../platform/eventBus';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/quests', icon: ListChecks, label: 'Quests' },
  { to: '/habits', icon: Repeat, label: 'Habits' },
  { to: '/journal', icon: BookOpen, label: 'Journal' },
  { to: '/notes', icon: StickyNote, label: 'Notes' },
  { to: '/skills', icon: GitBranch, label: 'Skill Tree' },
  { to: '/achievements', icon: Award, label: 'Achievements' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/story', icon: ScrollText, label: 'Story' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/ai', icon: Brain, label: 'AI Brain' },
  { to: '/growth-corner', icon: Home, label: 'Growth Corner' },
  { to: '/agents', icon: Bot, label: 'AI Organization' },
  { to: '/settings', icon: Cog, label: 'Settings' },
];

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const { quests, habits, notes, toast } = useApp();
  const [q, setQ] = useState('');

  useEffect(() => { if (open) setQ(''); }, [open]);
  if (!open) return null;

  const items = [
    ...NAV.map((n) => ({ kind: 'Go', label: n.label, run: () => nav(n.to) })),
    ...quests.filter((x) => x.status !== 'completed').slice(0, 5)
      .map((x) => ({ kind: 'Quest', label: x.title, run: () => nav('/quests') })),
    ...habits.slice(0, 5)
      .map((x) => ({ kind: 'Habit', label: x.name, run: () => nav('/habits') })),
    ...notes.slice(0, 5)
      .map((x) => ({ kind: 'Note', label: x.title, run: () => nav('/notes') })),
    { kind: 'Action', label: 'New quest', run: () => { nav('/quests'); toast('Hit + to create a quest'); } },
    { kind: 'Action', label: 'New journal entry', run: () => nav('/journal') },
    { kind: 'Action', label: 'Export data', run: () => nav('/settings') },
  ].filter((i) => i.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/50" onClick={onClose}>
      <div className="panel w-[560px] max-w-[92vw] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <Search size={16} color="var(--text-2)" />
          <input
            autoFocus className="flex-1 bg-transparent outline-none text-sm"
            placeholder="Search or run a command…"
            value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && items[0]) { items[0].run(); onClose(); }
              if (e.key === 'Escape') onClose();
            }}
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>esc</kbd>
        </div>
        <div className="max-h-[320px] overflow-y-auto py-2">
          {items.slice(0, 12).map((item, i) => (
            <button
              key={`${item.kind}-${item.label}-${i}`}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-white/5"
              onClick={() => { item.run(); onClose(); }}
            >
              <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)', minWidth: 52, justifyContent: 'center' }}>{item.kind}</span>
              <span>{item.label}</span>
            </button>
          ))}
          {!items.length && <div className="px-4 py-6 text-sm text-center" style={{ color: 'var(--text-3)' }}>No matches</div>}
        </div>
      </div>
    </div>
  );
}

function Toasts() {
  const { toasts, clearToasts } = useApp();
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="panel px-4 py-3 text-sm flex items-center gap-3 rise" style={{ minWidth: 240 }}>
          <span className="stat-num" style={{ color: t.kind === 'xp' ? 'var(--xp)' : t.kind === 'level' ? 'var(--accent-2)' : t.kind === 'achievement' ? 'var(--warning)' : 'var(--text-1)' }}>
            {t.kind === 'xp' ? <Zap size={14} /> : t.kind === 'level' ? <ArrowUp size={14} /> : t.kind === 'achievement' ? <Trophy size={14} /> : <Sparkles size={14} />}
          </span>
          <span className="flex-1">{t.text}</span>
          <button className="btn-ghost" onClick={clearToasts}><X size={12} /></button>
        </div>
      ))}
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const { settings, saveSettings, insights, profile, xp } = useApp();
  const location = useLocation();

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setPaletteOpen(true); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const theme = settings?.themeId ?? 'nebula';
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);

  const toggleTheme = async () => {
    if (!settings) return;
    const order = ['nebula', 'ember', 'bloom', 'noir'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    await saveSettings({ ...settings, themeId: next });
  };

  const totalXp = xp.reduce((s, x) => s + x.amount, 0);
  const unread = insights.filter((i) => !i.readAt).length;

  return (
    <div className="min-h-screen flex">
      <div className="ambient" />

      {/* Rail */}
      <nav className="w-[72px] shrink-0 flex flex-col items-center py-4 gap-1 sticky top-0 h-screen border-r" style={{ borderColor: 'var(--border)', background: 'var(--surface-1)', backdropFilter: 'blur(20px)' }}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 stat-num text-lg" style={{ background: 'var(--accent)', boxShadow: '0 4px 16px var(--accent-glow)' }}>G</div>
        {NAV.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to} to={to} end={end} title={label}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all group relative"
            style={({ isActive }) => isActive
              ? { background: 'var(--accent)', boxShadow: '0 4px 12px var(--accent-glow)' }
              : { color: 'var(--text-2)' }}
          >
            <Icon size={18} />
          </NavLink>
        ))}
        <div className="mt-auto text-[9px] font-mono" style={{ color: 'var(--text-3)' }}>v0.1</div>
      </nav>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 shrink-0 flex items-center gap-4 px-6 border-b sticky top-0 z-40" style={{ borderColor: 'var(--border)', background: 'var(--surface-1)', backdropFilter: 'blur(20px)' }}>
          <button className="btn" onClick={toggleTheme} title="Cycle theme">
            {theme === 'noir' || theme === 'ember' ? <Moon size={14} /> : <Sun size={14} />}
            <span className="hidden sm:inline capitalize">{theme}</span>
          </button>

          <button
            className="flex-1 max-w-md flex items-center gap-2 px-4 py-2 rounded-full text-sm text-left"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text-3)' }}
            onClick={() => setPaletteOpen(true)}
          >
            <Search size={14} />
            <span className="flex-1">Search or run a command…</span>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--border)' }}>⌘K</kbd>
          </button>

          <div className="flex items-center gap-3 ml-auto">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
              <Zap size={13} color="var(--xp)" />
              <span className="stat-num text-sm" style={{ color: 'var(--xp)' }}>{totalXp.toLocaleString()}</span>
              <span className="text-[10px]" style={{ color: 'var(--text-3)' }}>XP</span>
            </div>

            <div className="relative">
              <button className="btn btn-ghost relative" onClick={() => setBellOpen(!bellOpen)} title="Insights">
                <Bell size={17} />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center" style={{ background: 'var(--danger)', color: 'white' }}>
                    {unread}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-11 w-80 panel p-3 z-50 max-h-96 overflow-y-auto">
                  <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text-2)' }}>INSIGHTS</div>
                  {insights.length === 0 && <div className="text-sm py-4 text-center" style={{ color: 'var(--text-3)' }}>Nothing yet — the AI is watching quietly.</div>}
                  {insights.slice(0, 8).map((ins) => (
                    <div key={ins.id} className="panel-inner p-3 mb-2 text-sm">
                      <div className="font-semibold mb-1">{ins.title}</div>
                      <div style={{ color: 'var(--text-2)' }}>{ins.body}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="w-9 h-9 rounded-full flex items-center justify-center stat-num text-sm" style={{ background: 'var(--accent)', boxShadow: '0 4px 12px var(--accent-glow)' }}>
              {(profile?.identity.name ?? 'Y').charAt(0)}
            </div>
          </div>
        </header>

        {/* Page */}
        <main key={location.pathname} className="flex-1 p-6 rise overflow-y-auto">
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Toasts />
    </div>
  );
}
