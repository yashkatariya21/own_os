// Built-in widgets — Volume 5 §5.1 patterns
import { useEffect, useMemo, useState } from 'react';
import { useApp, levelFromXp } from '../state/store';
import { bus } from '../platform/eventBus';
import { Flame, Zap, CheckCircle2, Circle, Sparkles, Quote as QuoteIcon, PenLine } from 'lucide-react';

function Panel({ title, children, className = '' }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`panel p-4 flex flex-col ${className}`}>
      {title && <div className="text-xs font-semibold tracking-wider mb-3" style={{ color: 'var(--text-2)' }}>{title.toUpperCase()}</div>}
      {children}
    </div>
  );
}

function XpWidget() {
  const { xp, settings } = useApp();
  const total = xp.reduce((s, x) => s + x.amount, 0);
  const recent = xp.slice(-8);
  if (!settings?.gamificationEnabled) return <Panel title="XP"><div className="text-sm" style={{ color: 'var(--text-3)' }}>Gamification off</div></Panel>;
  return (
    <Panel title="Max Score">
      <div className="stat-num text-4xl" style={{ color: 'var(--xp)' }}>{total.toLocaleString()}</div>
      <div className="flex gap-1 mt-2">
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: i < Math.min(9, recent.length) ? 'var(--xp)' : 'var(--border)' }} />
        ))}
      </div>
      <div className="text-[11px] mt-2" style={{ color: 'var(--text-3)' }}>+{xp.slice(-1)[0]?.amount ?? 0} last · {xp.length} events</div>
    </Panel>
  );
}

function LevelRingWidget() {
  const { xp, settings } = useApp();
  const total = xp.reduce((s, x) => s + x.amount, 0);
  const { level, into, need } = levelFromXp(total);
  const pct = need > 0 ? into / need : 0;
  const R = 52, C = 2 * Math.PI * R;
  if (!settings?.gamificationEnabled) return <Panel title="Level"><div className="text-sm" style={{ color: 'var(--text-3)' }}>Off</div></Panel>;
  return (
    <Panel title="Level">
      <div className="flex items-center gap-4 flex-1">
        <svg width="120" height="120" viewBox="0 0 120 120" className="shrink-0">
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--border)" strokeWidth="10" />
          <circle
            cx="60" cy="60" r={R} fill="none" stroke="var(--accent-2)" strokeWidth="10"
            strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)}
            transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
          />
          <text x="60" y="58" textAnchor="middle" fill="var(--text-1)" fontSize="28" fontWeight="700" fontFamily="Space Grotesk, sans-serif">{level}</text>
          <text x="60" y="78" textAnchor="middle" fill="var(--text-3)" fontSize="10">LEVEL</text>
        </svg>
        <div>
          <div className="stat-num text-lg">{into}<span style={{ color: 'var(--text-3)' }}>/{need}</span></div>
          <div className="text-[11px]" style={{ color: 'var(--text-3)' }}>XP to next level</div>
        </div>
      </div>
    </Panel>
  );
}

function StreaksWidget() {
  const { habits, streaks } = useApp();
  const top = [...streaks].sort((a, b) => b.current - a.current).slice(0, 3);
  return (
    <Panel title="Streaks">
      <div className="flex flex-col gap-2 flex-1 justify-center">
        {top.length === 0 && <div className="text-sm" style={{ color: 'var(--text-3)' }}>No habits yet</div>}
        {top.map((s) => {
          const h = habits.find((x) => x.id === s.habitId);
          return (
            <div key={s.habitId} className="flex items-center justify-between text-sm">
              <span className="truncate mr-2">{h?.name ?? '—'}</span>
              <span className="flex items-center gap-1 stat-num" style={{ color: s.current > 0 ? 'var(--warning)' : 'var(--text-3)' }}>
                <Flame size={13} className={s.current > 0 ? 'flame' : ''} /> {s.current}
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function ClockWidget() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Panel title="Clock">
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="stat-num text-3xl">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="text-[11px] mt-1" style={{ color: 'var(--text-3)' }}>{now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</div>
      </div>
    </Panel>
  );
}

function QuestListWidget() {
  const { quests, completeQuest } = useApp();
  const open = quests.filter((q) => q.status !== 'completed' && q.status !== 'archived').slice(0, 5);
  return (
    <Panel title="Active Quests">
      <div className="flex flex-col gap-2 flex-1 overflow-y-auto">
        {open.length === 0 && <div className="text-sm flex-1 flex items-center justify-center" style={{ color: 'var(--text-3)' }}>All quests clear ⚔️</div>}
        {open.map((q) => (
          <div key={q.id} className="panel-inner px-3 py-2.5 flex items-center gap-3 text-sm">
            <button onClick={() => completeQuest(q.id)} title="Complete" className="text-[var(--text-3)] hover:text-[var(--success)]">
              <Circle size={16} />
            </button>
            <span className="flex-1 truncate">{q.title}</span>
            <span className="pill pill-progress">{q.difficulty}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function HabitGridWidget() {
  const { habits, checkins, toggleCheckin, streaks } = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const active = habits.filter((h) => !h.archivedAt).slice(0, 6);
  return (
    <Panel title="Habits Today">
      <div className="grid grid-cols-2 gap-2 flex-1 content-start">
        {active.length === 0 && <div className="col-span-2 text-sm flex items-center justify-center" style={{ color: 'var(--text-3)' }}>No habits yet</div>}
        {active.map((h) => {
          const done = checkins.some((c) => c.habitId === h.id && c.date === today);
          const streak = streaks.find((s) => s.habitId === h.id)?.current ?? 0;
          return (
            <button
              key={h.id}
              onClick={() => toggleCheckin(h.id)}
              className="panel-inner p-3 text-left transition-all hover:border-[var(--accent)]"
              style={{ borderColor: done ? 'var(--success)' : undefined }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold truncate">{h.name}</span>
                {done ? <CheckCircle2 size={15} color="var(--success)" /> : <Circle size={15} color="var(--text-3)" />}
              </div>
              <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-3)' }}>
                {streak > 0 && <><Flame size={10} color="var(--warning)" /> {streak}d</>}
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

const ROBOT = (
  <svg viewBox="0 0 80 90" width="72" height="82" aria-hidden>
    <defs>
      <linearGradient id="rb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f4f6ff" /><stop offset="100%" stopColor="#c8cee0" />
      </linearGradient>
    </defs>
    <rect x="22" y="8" width="36" height="30" rx="12" fill="url(#rb)" stroke="rgba(255,255,255,.4)" />
    <rect x="28" y="16" width="24" height="12" rx="6" fill="#0a0e1a" />
    <circle cx="36" cy="22" r="2.5" fill="var(--accent-2)" /><circle cx="44" cy="22" r="2.5" fill="var(--accent-2)" />
    <rect x="18" y="42" width="44" height="34" rx="10" fill="url(#rb)" />
    <rect x="30" y="50" width="20" height="10" rx="3" fill="var(--accent)" opacity=".85" />
    <rect x="8" y="46" width="8" height="22" rx="4" fill="#dfe4f2" /><rect x="64" y="46" width="8" height="22" rx="4" fill="#dfe4f2" />
    <rect x="26" y="78" width="10" height="10" rx="3" fill="#dfe4f2" /><rect x="44" y="78" width="10" height="10" rx="3" fill="#dfe4f2" />
  </svg>
);

function AiCardWidget() {
  const { quests, insights, profile } = useApp();
  const open = quests.filter((q) => q.status !== 'completed' && q.status !== 'archived');
  const weekTarget = 5;
  const pct = Math.min(100, Math.round((open.length / weekTarget) * 100));
  const latest = insights[0];
  return (
    <Panel title="Personal AI">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-[11px] mb-1" style={{ color: 'var(--text-2)' }}>
            {latest ? latest.title : `Hey ${profile?.identity.name ?? 'there'} — I'm watching your systems.`}
          </div>
          <div className="flex items-baseline gap-1">
            <span className="stat-num text-3xl">{pct}%</span>
            <span className="text-[11px]" style={{ color: 'var(--text-3)' }}>active goals</span>
          </div>
          <div className="flex gap-1 mt-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: i < Math.min(9, open.length) ? 'var(--accent-2)' : 'var(--border)' }} />
            ))}
          </div>
        </div>
        <div className="shrink-0 opacity-90">{ROBOT}</div>
      </div>
      <div className="flex flex-col gap-1.5 mt-3">
        {open.slice(0, 2).map((q) => (
          <div key={q.id} className="flex items-center gap-2 text-[11px] panel-inner px-2 py-1.5">
            <span style={{ color: 'var(--text-3)' }}>main goal</span>
            <span className="flex-1 truncate font-medium">{q.title}</span>
            <span className="pill pill-progress">{q.status === 'in-progress' ? 'in progress' : 'open'}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function MoodWidget() {
  const { addJournal, journal } = useApp();
  const [mood, setMood] = useState<number | null>(null);
  const faces = ['😞', '😕', '😐', '🙂', '🤩'];
  const todayEntries = journal.filter((j) => j.date === new Date().toISOString().slice(0, 10));
  return (
    <Panel title="Mood">
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        <div className="flex gap-1.5">
          {faces.map((f, i) => (
            <button
              key={f} className="text-2xl transition-transform hover:scale-125"
              style={{ opacity: mood === i + 1 ? 1 : 0.45, transform: mood === i + 1 ? 'scale(1.2)' : undefined }}
              onClick={() => {
                setMood(i + 1);
                void addJournal({ type: 'free', mood: i + 1, title: 'Mood check', body: '' });
              }}
            >{f}</button>
          ))}
        </div>
        <div className="text-[11px]" style={{ color: 'var(--text-3)' }}>
          {todayEntries.some((j) => j.mood) ? 'Logged today ✓' : 'How do you feel?'}
        </div>
      </div>
    </Panel>
  );
}

function QuickNoteWidget() {
  const { addNote } = useApp();
  const [text, setText] = useState('');
  return (
    <Panel title="Quick Note">
      <div className="flex-1 flex flex-col gap-2">
        <textarea
          className="textarea flex-1 text-sm" placeholder="Capture a thought…"
          value={text} onChange={(e) => setText(e.target.value)}
        />
        <button
          className="btn btn-primary w-full"
          onClick={async () => {
            if (!text.trim()) return;
            await addNote({ title: text.slice(0, 40), body: text });
            setText('');
          }}
        >
          <PenLine size={13} /> Save note
        </button>
      </div>
    </Panel>
  );
}

function CountdownWidget() {
  const { quests } = useApp();
  const next = quests
    .filter((q) => q.dueAt && q.status !== 'completed')
    .sort((a, b) => (a.dueAt!).localeCompare(b.dueAt!))[0];
  const days = next?.dueAt
    ? Math.max(0, Math.ceil((new Date(next.dueAt).getTime() - Date.now()) / 86400000))
    : null;
  return (
    <Panel title="Countdown">
      <div className="flex-1 flex flex-col items-center justify-center">
        {next && days !== null ? (
          <>
            <div className="stat-num text-3xl" style={{ color: days <= 2 ? 'var(--danger)' : 'var(--accent-2)' }}>{days}d</div>
            <div className="text-[11px] text-center mt-1 truncate w-full" style={{ color: 'var(--text-3)' }}>{next.title}</div>
          </>
        ) : (
          <div className="text-sm text-center" style={{ color: 'var(--text-3)' }}>No deadlines<br />on the horizon</div>
        )}
      </div>
    </Panel>
  );
}

const QUOTES = [
  'Building teaches better than consuming.',
  'Consistency beats motivation.',
  'Fewer, better projects beat many unfinished ones.',
  'I work better with systems than random motivation.',
  'Your future self is walking through the map of the life you built.',
  'The system adapts to me — not the reverse.',
];

function QuoteWidget() {
  const q = QUOTES[new Date().getDate() % QUOTES.length];
  return (
    <Panel title="Daily Reminder">
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-2">
        <QuoteIcon size={18} color="var(--accent-2)" />
        <div className="text-sm font-medium leading-snug" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{q}</div>
      </div>
    </Panel>
  );
}

export const WIDGETS: Record<string, React.FC> = {
  xp: XpWidget,
  'level-ring': LevelRingWidget,
  streaks: StreaksWidget,
  clock: ClockWidget,
  'quest-list': QuestListWidget,
  'habit-grid': HabitGridWidget,
  'ai-card': AiCardWidget,
  mood: MoodWidget,
  'quick-note': QuickNoteWidget,
  countdown: CountdownWidget,
  quote: QuoteWidget,
};

export function WidgetRenderer({ type }: { type: string }) {
  const C = WIDGETS[type];
  if (!C) return <Panel title={type}><div className="text-sm" style={{ color: 'var(--text-3)' }}>Unknown widget</div></Panel>;
  return <C />;
}

export { bus, Sparkles };
