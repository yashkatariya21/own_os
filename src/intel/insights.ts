// RulesProvider insight watchers (FR-AI-001) — pure, deterministic, no LLM
import { useApp, today } from '../state/store';

type App = ReturnType<typeof useApp.getState>;

export function runRulesInsights(app: App): number {
  let created = 0;
  const add = (kind: string, title: string, body: string, severity: 'info' | 'warn' | 'win') => {
    void app.addInsight({ kind, title, body, severity });
    created++;
  };

  const todayStr = today();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // 1. Streak at risk — habit unchecked yesterday and today
  for (const h of app.habits.filter((x) => !x.archivedAt)) {
    const streak = app.streaks.find((s) => s.habitId === h.id);
    if (streak && streak.current >= 3) {
      const doneYesterday = app.checkins.some((c) => c.habitId === h.id && c.date === yesterday);
      const doneToday = app.checkins.some((c) => c.habitId === h.id && c.date === todayStr);
      if (!doneYesterday && !doneToday) {
        add('streak.at-risk',
          `${h.name} streak at risk — ${streak.current} days`,
          `You've built ${streak.current} days of ${h.name}. One check-in today keeps the chain alive.`,
          'warn');
      }
    }
  }

  // 2. Streak win
  for (const s of app.streaks) {
    if (s.current === 7 || s.current === 30 || s.current === 100) {
      const h = app.habits.find((x) => x.id === s.habitId);
      add('streak.milestone',
        `${h?.name ?? 'Habit'} — ${s.current}-day streak!`,
        `That's identity-forming. ${s.current} consecutive days of ${h?.name ?? 'the habit'}.`,
        'win');
    }
  }

  // 3. Idle project
  for (const p of app.projects.filter((x) => x.status === 'active')) {
    const idleDays = Math.floor((Date.now() - new Date(p.updatedAt).getTime()) / 86400000);
    if (idleDays >= 7) {
      add('idle.project',
        `${p.name} idle for ${idleDays} days`,
        `Vision: ${(p.vision ?? 'untitled').slice(0, 100)}. Want a 30-minute re-entry quest, or consciously pause it?`,
        'warn');
    }
  }

  // 4. Open quest backlog
  const openQuests = app.quests.filter((q) => q.status !== 'completed' && q.status !== 'archived');
  if (openQuests.length > 12) {
    add('quest.backlog',
      `${openQuests.length} open quests — trim the list`,
      'Big missions over micro-tasks. Archive anything that no longer serves the vision.',
      'info');
  }

  // 5. Quest wins this week
  const weekAgo = Date.now() - 7 * 86400000;
  const completedWeek = app.quests.filter((q) => q.completedAt && new Date(q.completedAt).getTime() > weekAgo);
  if (completedWeek.length >= 5) {
    add('win.week',
      `${completedWeek.length} quests completed this week`,
      'Momentum is real. Consider promoting one side quest to a main quest while you\'re hot.',
      'win');
  }

  // 6. Journal gap
  const lastEntry = [...app.journal].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastEntry) {
    const daysSince = Math.floor((Date.now() - new Date(lastEntry.date).getTime()) / 86400000);
    if (daysSince >= 5) {
      add('journal.gap',
        `${daysSince} days since your last journal entry`,
        'Reflection converts experience into lessons. One evening entry is enough.',
        'info');
    }
  } else if (app.journal.length === 0 && app.quests.length > 3) {
    add('journal.gap', 'No journal entries yet', 'You\'re acting — now start recording. 5 XP per entry.', 'info');
  }

  // 7. Habit consistency praise / nudge (30d rate)
  if (app.habits.length > 0) {
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - i); return d.toISOString().slice(0, 10);
    });
    const possible = app.habits.filter((h) => !h.archivedAt).length * 7;
    const hit = app.checkins.filter((c) => dates.includes(c.date)).length;
    const rate = possible ? Math.round((hit / possible) * 100) : 0;
    if (possible > 0 && rate >= 85) {
      add('habit.strong', `Habit consistency ${rate}% this week`, 'Environment and systems are working. Protect them.', 'win');
    } else if (possible > 0 && rate < 40) {
      add('habit.weak', `Habit consistency only ${rate}% this week`, 'Shrink one habit until it\'s undeniable, then rebuild.', 'warn');
    }
  }

  // 8. Deep work / DSA nudge for placements
  const dsa = app.skills.find((s) => s.id === 'dsa/dp') || app.skills.find((s) => s.treeId === 'engineering');
  if (dsa && dsa.level < 30 && openQuests.some((q) => (q.tags ?? []).includes('deep-work'))) {
    add('career.focus', 'Placement signal: DSA progress is behind', 'Interview-coach rule: 1 hard-ish problem + 1 revision beats 5 random easy ones.', 'info');
  }

  // 9. XP pace
  const xpWeek = app.xp.filter((x) => new Date(x.occurredAt).getTime() > weekAgo).reduce((s, x) => s + x.amount, 0);
  if (xpWeek >= 500) {
    add('xp.pace', `${xpWeek} XP earned this week`, 'Strong week. Bank it — take the recovery you\'ve earned.', 'win');
  }

  // 10. Always-on baseline when quiet
  if (created === 0 && app.xp.length > 0) {
    const open = openQuests.length;
    add('baseline.quiet', 'All systems nominal',
      open === 0
        ? 'No open quests. The board is clear — choose the next main quest deliberately.'
        : `${open} quests active. Streaks checked. I'm watching for patterns — ask me anything.`,
      'info');
  }

  return created;
}

// Auto-run on hydrate + periodically when app open
let lastRun = 0;
export function scheduleInsights(): void {
  const run = () => {
    const app = (useApp as { getState: () => App }).getState();
    if (!app.settings?.aiEnabled) return;
    if (Date.now() - lastRun < 1000 * 60 * 60) return; // hourly max
    lastRun = Date.now();
    runRulesInsights(app);
  };
  run();
  setInterval(run, 1000 * 60 * 30);
}
