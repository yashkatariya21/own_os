// Analytics — FR-AN-* computed from event log / ledgers
import { useMemo } from 'react';
import { useApp, levelFromXp } from '../state/store';
import { bus } from '../platform/eventBus';

function Stat({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="panel p-4">
      <div className="text-[10px] font-bold tracking-wider" style={{ color: 'var(--text-3)' }}>{label.toUpperCase()}</div>
      <div className="stat-num text-3xl mt-1" style={{ color: color ?? 'var(--text-1)' }}>{value}</div>
      {sub && <div className="text-[11px] mt-1" style={{ color: 'var(--text-3)' }}>{sub}</div>}
    </div>
  );
}

export default function AnalyticsPage() {
  const { xp, quests, habits, checkins, journal, streaks, projects, skills } = useApp();
  const events = bus.getLog();

  const stats = useMemo(() => {
    const totalXp = xp.reduce((s, x) => s + x.amount, 0);
    const { level } = levelFromXp(totalXp);
    const completedQ = quests.filter((q) => q.status === 'completed').length;
    const successRate = quests.length ? Math.round((completedQ / quests.length) * 100) : 0;
    const checkinRate30 = (() => {
      const dates = Array.from({ length: 30 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - i); return d.toISOString().slice(0, 10);
      });
      const possible = habits.length * 30;
      if (!possible) return 0;
      const hit = checkins.filter((c) => dates.includes(c.date)).length;
      return Math.round((hit / possible) * 100);
    })();
    const bestStreak = Math.max(0, ...streaks.map((s) => s.best));
    const shipped = projects.filter((p) => p.status === 'shipped').length;
    const mastered = skills.filter((s) => s.status === 'mastered').length;

    // XP last 14 days
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (13 - i));
      const ds = d.toISOString().slice(0, 10);
      const dayXp = xp.filter((x) => x.occurredAt.slice(0, 10) === ds).reduce((s, x) => s + x.amount, 0);
      return { ds, xp: dayXp, label: d.getDate().toString() };
    });
    const maxDayXp = Math.max(50, ...days.map((d) => d.xp));

    // events by source
    const bySource: Record<string, number> = {};
    for (const e of events) bySource[e.source] = (bySource[e.source] ?? 0) + 1;
    const sourceRows = Object.entries(bySource).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const maxSource = Math.max(1, ...sourceRows.map(([, n]) => n));

    return { totalXp, level, completedQ, successRate, checkinRate30, bestStreak, shipped, mastered, days, maxDayXp, sourceRows, maxSource };
  }, [xp, quests, habits, checkins, streaks, projects, skills, events]);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Analytics</h1>
        <p className="text-sm" style={{ color: 'var(--text-2)' }}>Everything computed from the event log — one truth</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Stat label="Total XP" value={stats.totalXp.toLocaleString()} sub={`Level ${stats.level}`} color="var(--xp)" />
        <Stat label="Quest success" value={`${stats.successRate}%`} sub={`${stats.completedQ} completed`} color="var(--accent-2)" />
        <Stat label="Habit rate (30d)" value={`${stats.checkinRate30}%`} sub="check-in consistency" color="var(--success)" />
        <Stat label="Best streak" value={`${stats.bestStreak}d`} sub="across all habits" color="var(--warning)" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* XP chart */}
        <div className="panel p-5">
          <div className="text-xs font-semibold tracking-wider mb-4" style={{ color: 'var(--text-2)' }}>XP · LAST 14 DAYS</div>
          <div className="flex items-end gap-1.5 h-36">
            {stats.days.map((d) => (
              <div key={d.ds} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div
                  className="w-full rounded-t-md transition-all"
                  style={{
                    height: `${Math.max(4, (d.xp / stats.maxDayXp) * 100)}%`,
                    background: d.xp > 0 ? 'var(--xp)' : 'var(--surface-3)',
                    opacity: d.xp > 0 ? 0.85 : 1,
                  }}
                  title={`${d.ds}: ${d.xp} XP`}
                />
                <span className="text-[9px]" style={{ color: 'var(--text-3)' }}>{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event sources */}
        <div className="panel p-5">
          <div className="text-xs font-semibold tracking-wider mb-4" style={{ color: 'var(--text-2)' }}>EVENTS BY MODULE</div>
          <div className="flex flex-col gap-2.5">
            {stats.sourceRows.map(([src, n]) => (
              <div key={src} className="flex items-center gap-3">
                <span className="text-xs w-24 truncate" style={{ color: 'var(--text-2)' }}>{src}</span>
                <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
                  <div className="h-full rounded-full" style={{ width: `${(n / stats.maxSource) * 100}%`, background: 'var(--accent)' }} />
                </div>
                <span className="stat-num text-xs w-8 text-right" style={{ color: 'var(--text-3)' }}>{n}</span>
              </div>
            ))}
            {!stats.sourceRows.length && <div className="text-sm" style={{ color: 'var(--text-3)' }}>No events yet — start acting.</div>}
          </div>
        </div>

        {/* Pillar radar (bars) */}
        <div className="panel p-5">
          <div className="text-xs font-semibold tracking-wider mb-4" style={{ color: 'var(--text-2)' }}>XP BY PILLAR</div>
          <PillarBars xp={xp} />
        </div>

        {/* Growth summary */}
        <div className="panel p-5">
          <div className="text-xs font-semibold tracking-wider mb-4" style={{ color: 'var(--text-2)' }}>CIVILIZATION STATUS</div>
          <div className="flex flex-col gap-3 text-sm">
            <Row label="Projects shipped" value={String(stats.shipped)} />
            <Row label="Skills mastered" value={String(stats.mastered)} />
            <Row label="Journal entries" value={String(journal.length)} />
            <Row label="Active habits" value={String(habits.filter((h) => !h.archivedAt).length)} />
            <Row label="Total events logged" value={String(events.length)} />
          </div>
        </div>
      </div>

      <div className="mt-4 text-[11px]" style={{ color: 'var(--text-3)' }}>
        CSV export of aggregates ships in Phase 2.1 · FR-AN-006
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--border)' }}>
      <span style={{ color: 'var(--text-2)' }}>{label}</span>
      <span className="stat-num">{value}</span>
    </div>
  );
}

function PillarBars({ xp }: { xp: { amount: number; category?: string }[] }) {
  const byPillar: Record<string, number> = {};
  for (const x of xp) {
    const k = x.category ?? 'uncategorized';
    byPillar[k] = (byPillar[k] ?? 0) + x.amount;
  }
  const rows = Object.entries(byPillar).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map(([, v]) => v));
  if (!rows.length) return <div className="text-sm" style={{ color: 'var(--text-3)' }}>No XP yet</div>;
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map(([p, v]) => (
        <div key={p} className="flex items-center gap-3">
          <span className="text-xs w-24 truncate capitalize" style={{ color: 'var(--text-2)' }}>{p}</span>
          <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
            <div className="h-full rounded-full" style={{ width: `${(v / max) * 100}%`, background: 'linear-gradient(90deg, var(--accent), var(--accent-2))' }} />
          </div>
          <span className="stat-num text-xs w-10 text-right" style={{ color: 'var(--xp)' }}>{v}</span>
        </div>
      ))}
    </div>
  );
}
