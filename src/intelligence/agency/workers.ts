// Worker agents — rules-tier implementations (docs/12 §2)
// Each returns AgentResult; CEO/Workflow never bypass these for real work.
import type { AppState } from '../../state/store';
import { today } from '../../state/store';
import type { AgentResult } from './types';
import { computeBriefing } from './ceo';

const day = 86400000;

function lastCheckin(app: AppState, habitId: string): string {
  const rows = app.checkins.filter((c) => c.habitId === habitId)
    .sort((a, b) => b.date.localeCompare(a.date));
  return rows[0]?.date ?? '';
}

// ── Executive ────────────────────────────────────────────────
export function ceoWorker(app: AppState): AgentResult {
  const b = computeBriefing(app);
  return {
    summary: `Briefing: ${b.action}`,
    confidence: b.confidence,
    outputs: [`Assigned → ${b.assignedTo}`, b.reason],
  };
}

export function plannerWorker(app: AppState): AgentResult {
  const open = app.quests.filter((q) => q.status !== 'completed' && q.status !== 'archived');
  const main = open.filter((q) => q.type === 'main');
  const due = open.filter((q) => q.dueAt).sort((a, b) => a.dueAt!.localeCompare(b.dueAt!));
  const outputs = [
    `Open: ${open.length} · main-line: ${main.length} · dated: ${due.length}`,
    due[0] ? `Next deadline: ${due[0].title} (${due[0].dueAt})` : 'No dated deadlines — schedule one',
  ];
  return {
    summary: main.length
      ? `Plan holds: ${main.length} main quest(s) drive the week`
      : 'Planning vacuum — no main quest set',
    confidence: 0.85, outputs,
    approvals: main.length === 0 && open.length > 0 ? [{
      kind: 'plan-change', agentId: 'executive.planner',
      title: 'Promote a side quest to MAIN quest?',
      body: `The board has ${open.length} side quests but no main line. Pick one that makes the week count:\n\n${open.slice(0, 3).map((q) => `• ${q.title}`).join('\n')}`,
      reasoning: 'Big-missions style: one main quest anchors the week (productivityStyle.prefersBigMissions).',
      confidence: 0.8, data: { questIds: open.slice(0, 3).map((q) => q.id) },
    }] : [],
  };
}

// ── Planning ─────────────────────────────────────────────────
export function schedulerWorker(app: AppState): AgentResult {
  const open = app.quests.filter((q) => q.status !== 'completed').length;
  const todayXp = app.xp.filter((x) => x.occurredAt.slice(0, 10) === today()).length;
  return {
    summary: todayXp > 40
      ? 'Day is warm — protect one deep block before evening'
      : `Light day so far (${todayXp} XP) — propose 1 focus block on top quest`,
    confidence: 0.7,
    outputs: [`${open} open items in queue`, 'Suggest-only: no calendar writes'],
  };
}

export function calendarWorker(app: AppState): AgentResult {
  const now = Date.now();
  const soon = app.quests.filter((q) =>
    q.dueAt && q.status !== 'completed' &&
    new Date(q.dueAt).getTime() > now - day &&
    new Date(q.dueAt).getTime() < now + 3 * day);
  return {
    summary: soon.length
      ? `${soon.length} deadline(s) in 72h: ${soon.map((q) => q.title).slice(0, 2).join(', ')}`
      : 'No deadlines in next 72h — clear runway',
    confidence: 0.9,
    outputs: soon.map((q) => `${q.title} due ${q.dueAt}`),
  };
}

export function priorityWorker(app: AppState): AgentResult {
  const open = app.quests.filter((q) => q.status !== 'completed' && q.status !== 'archived');
  const overdue = open.filter((q) => q.dueAt && q.dueAt < today());
  const ranked = [...open].sort((a, b) => {
    const ao = a.dueAt && a.dueAt < today() ? 0 : 1;
    const bo = b.dueAt && b.dueAt < today() ? 0 : 1;
    if (ao !== bo) return ao - bo;
    const at = a.type === 'main' ? 0 : 1;
    const bt = b.type === 'main' ? 0 : 1;
    if (at !== bt) return at - bt;
    return b.xpReward - a.xpReward;
  });
  return {
    summary: overdue.length
      ? `${overdue.length} overdue — reorder: ${ranked[0]?.title ?? '—'} first`
      : `Priority order set: ${ranked[0]?.title ?? 'board clear'}`,
    confidence: 0.88,
    outputs: ranked.slice(0, 3).map((q, i) => `${i + 1}. ${q.title} (${q.difficulty})`),
    approvals: overdue.length > 3 ? [{
      kind: 'plan-change', agentId: 'planning.priority',
      title: `Archive stale quests? (${overdue.length} overdue)`,
      body: `Backlog rule: big missions, not micro-tasks. Propose archiving oldest overdue side quests:\n\n${overdue.filter((q) => q.type === 'side').slice(0, 4).map((q) => `• ${q.title} (due ${q.dueAt})`).join('\n')}`,
      reasoning: 'FR-QUEST backlog trim — archiving is reversible; shaming is not allowed, pruning is healthy.',
      confidence: 0.7, data: { questIds: overdue.filter((q) => q.type === 'side').slice(0, 4).map((q) => q.id) },
    }] : [],
  };
}

export function timeOptWorker(app: AppState): AgentResult {
  const byHour: Record<number, number> = {};
  for (const x of app.xp) {
    const h = new Date(x.occurredAt).getHours();
    byHour[h] = (byHour[h] ?? 0) + x.amount;
  }
  const best = Object.entries(byHour).sort((a, b) => b[1] - a[1])[0];
  return {
    summary: best ? `Peak XP hour: ${best[0]}:00 (+${best[1]} XP historically)` : 'Not enough XP data yet',
    confidence: best ? 0.75 : 0.4,
    outputs: best ? [`Schedule deep work near ${best[0]}:00`] : ['Log more actions to detect patterns'],
  };
}

// ── Career ───────────────────────────────────────────────────
export function learningWorker(app: AppState): AgentResult {
  const gaps = app.skills.filter((s) => s.status === 'available' && s.level === 0);
  const inProgress = app.skills.filter((s) => s.status === 'in-progress');
  return {
    summary: gaps.length
      ? `${gaps.length} unlocked skill(s) untouched — start ${gaps[0].name} with a build project`
      : inProgress.length
        ? `Continue ${inProgress[0].name} (${inProgress[0].level}%) before opening new fronts`
        : 'No open skill fronts — master a parent to unlock children',
    confidence: 0.8,
    outputs: [...gaps, ...inProgress].slice(0, 3).map((s) => `${s.name} · ${s.status} · L${s.level}`),
  };
}

export function dsaWorker(app: AppState): AgentResult {
  const dsaNodes = app.skills.filter((s) => s.treeId === 'engineering' && s.id.startsWith('dsa'));
  const weak = dsaNodes.filter((s) => s.status !== 'mastered' && s.status !== 'locked');
  const progress = dsaNodes.length
    ? Math.round(dsaNodes.reduce((s, x) => s + x.level, 0) / dsaNodes.length) : 0;
  return {
    summary: progress < 40
      ? `DSA at ${progress}% — placements need this first.1 hard-ish problem + 1 revision today.`
      : `DSA at ${progress}% — hold pace; next weak node: ${weak[0]?.name ?? 'review'}`,
    confidence: 0.87,
    outputs: weak.slice(0, 3).map((s) => `${s.name} (${s.level}%)`),
    approvals: progress < 20 ? [{
      kind: 'plan-change', agentId: 'career.dsa',
      title: 'Create daily DSA quest?',
      body: 'Propose a daily quest: "DSA — 1 pattern problem" (medium, 25 XP). Spaced revision beats cramming.',
      reasoning: 'Placements priority #1; DSA tree under 20%; consistency beats motivation (lesson #2).',
      confidence: 0.85, data: { habitSuggestion: 'DSA daily' },
    }] : [],
  };
}

export function interviewWorker(app: AppState): AgentResult {
  const ready = app.projects.filter((p) => p.status === 'shipped').length;
  const intSkill = app.skills.find((s) => s.id === 'career/interviews');
  return {
    summary: ready >= 3
      ? `${ready} shipped projects — mock interview window is open`
      : `Need more shipped evidence (${ready}/3) before mock pressure`,
    confidence: 0.75,
    outputs: [`Interview skill: ${intSkill ? `${intSkill.status} L${intSkill.level}` : 'not found'}`],
  };
}

export function resumeWorker(app: AppState): AgentResult {
  const shipped = app.projects.filter((p) => p.status === 'shipped');
  const achievements = app.achievements.filter((a) => a.unlockedAt);
  const score = Math.min(100, shipped.length * 25 + achievements.length * 5);
  return {
    summary: `Resume readiness ${score}% — ${shipped.length} shipped, ${achievements.length} badges`,
    confidence: 0.8,
    outputs: shipped.slice(0, 3).map((p) => `• Shipped ${p.name}${p.stack?.length ? ` (${p.stack.join(', ')})` : ''}`),
    approvals: shipped.length > 0 && score >= 50 ? [{
      kind: 'resume-bullet', agentId: 'career.resume',
      title: 'New resume bullet from recent shipping',
      body: shipped.slice(0, 2).map((p) =>
        `• Built and shipped ${p.name}${p.stack?.length ? ` using ${p.stack.join(', ')}` : ''} — ${p.vision ? p.vision.slice(0, 80) : 'end-to-end delivery'}`).join('\n'),
      reasoning: 'Evidence-backed bullet generated from Project Hub shipped records.',
      confidence: 0.82, data: { projectIds: shipped.slice(0, 2).map((p) => p.id) },
    }] : [],
  };
}

export function projectWorker(app: AppState): AgentResult {
  const active = app.projects.filter((p) => p.status === 'active');
  const idle = active.filter((p) => Date.now() - new Date(p.updatedAt).getTime() > 7 * day);
  const shipped = app.projects.filter((p) => p.status === 'shipped').length;
  const ratio = active.length + shipped > 0 ? shipped / (active.length + shipped) : 1;
  return {
    summary: idle.length
      ? `${idle[0].name} idle — spark quest (30 min) or conscious pause?`
      : ratio < 0.5 && active.length > 2
        ? `${active.length} active, ${shipped} shipped — fewer, better projects (lesson #3)`
        : 'Project portfolio healthy',
    confidence: 0.8,
    outputs: active.map((p) => `${p.name} (${p.status})`).slice(0, 4),
  };
}

export function githubWorker(_app: AppState): AgentResult {
  return {
    summary: 'Adapter seam ready — OAuth worker lands Phase 5 (Volume 9)',
    confidence: 0.5,
    outputs: ['No live GitHub connection yet', 'Linked repo URLs still displayed on Project Hub'],
  };
}

// ── Personal ─────────────────────────────────────────────────
export function healthWorker(app: AppState): AgentResult {
  const energy = app.journal.filter((j) => j.energy != null).slice(-7);
  const avg = energy.length
    ? energy.reduce((s, j) => s + (j.energy ?? 0), 0) / energy.length : 0;
  return {
    summary: energy.length
      ? `7-entry energy avg ${avg.toFixed(1)}/5${avg > 0 && avg < 2.5 ? ' — sleep/repair first' : ''}`
      : 'No energy logs — add energy to evening entries',
    confidence: energy.length >= 3 ? 0.75 : 0.4,
    outputs: ['Behavioral only — not medical advice'],
  };
}

export function fitnessWorker(app: AppState): AgentResult {
  const fitHabits = app.habits.filter((h) => h.pillar === 'health');
  const streaks = fitHabits.map((h) => ({
    h, s: app.streaks.find((x) => x.habitId === h.id)?.current ?? 0,
  })).sort((a, b) => b.s - a.s);
  return {
    summary: streaks.length
      ? `Top fitness streak: ${streaks[0].h.name} ${streaks[0].s}d`
      : 'No health-pillar habits yet — add one (gym / walk / sleep)',
    confidence: 0.8,
    outputs: streaks.slice(0, 3).map((x) => `${x.h.name}: ${x.s}d`),
  };
}

export function financeWorker(_app: AppState): AgentResult {
  return {
    summary: 'Finance module lands Phase 4 (FR-FIN) — Wealth pillar tracked manually for now',
    confidence: 0.5,
    outputs: ['Add expense notes to Journal until Finance ships'],
  };
}

export function reflectionWorker(app: AppState): AgentResult {
  const last = [...app.journal].sort((a, b) => b.date.localeCompare(a.date))[0];
  const gap = last ? Math.floor((Date.now() - new Date(last.date).getTime()) / day) : 99;
  const lessons = app.journal.flatMap((j) => j.lessons ?? []);
  return {
    summary: gap >= 5
      ? `Reflection gap ${gap} days — evening template ready`
      : `Reflection cadence OK (last ${gap}d ago)`,
    confidence: 0.85,
    outputs: [
      ...lessons.slice(-2).map((l) => `Lesson captured: ${l}`),
      `${app.journal.length} total entries`,
    ],
  };
}

export function habitWorker(app: AppState): AgentResult {
  const active = app.habits.filter((h) => !h.archivedAt);
  const checkedToday = active.filter((h) => lastCheckin(app, h.id) === today()).length;
  const best = [...app.streaks].sort((a, b) => b.current - a.current)[0];
  return {
    summary: `${checkedToday}/${active.length} habits checked today · best streak ${best?.current ?? 0}d`,
    confidence: 0.95,
    outputs: active.slice(0, 4).map((h) => {
      const s = app.streaks.find((x) => x.habitId === h.id);
      return `${h.name}: ${lastCheckin(app, h.id) === today() ? '✓' : '✗'} (${s?.current ?? 0}d)`;
    }),
  };
}

// ── Intelligence ─────────────────────────────────────────────
export function researchWorker(app: AppState): AgentResult {
  const inProgress = app.skills.filter((s) => s.status === 'in-progress')[0];
  return {
    summary: inProgress
      ? `Research pack queued for ${inProgress.name}: docs → 1 repo → 1 blog → community`
      : 'No active research target — pick a skill to study',
    confidence: 0.7,
    outputs: ['Summaries land as Notes when LLM tier enabled (T1/T2)'],
  };
}

export function knowledgeWorker(app: AppState): AgentResult {
  const orphan = app.notes.filter((n) => n.body.includes('[[') === false && n.tags.length === 0);
  const linked = app.notes.filter((n) => n.body.includes('[['));
  return {
    summary: app.notes.length === 0
      ? 'No notes yet — capture first knowledge node'
      : `${linked.length}/${app.notes.length} notes wikilinked · ${orphan.length} unlinked`,
    confidence: 0.8,
    outputs: orphan.slice(0, 3).map((n) => `Link candidate: ${n.title}`),
  };
}

export function memoryWorker(app: AppState): AgentResult {
  const core = app.memories.filter((m) => m.importance === 3);
  const recent = app.memories.slice(0, 5);
  return {
    summary: `Memory Vault: ${app.memories.length} entries · ${core.length} core lessons`,
    confidence: 0.9,
    outputs: recent.map((m) => `[L${m.importance}] ${m.title}`),
    approvals: app.memories.length === 0 ? [{
      kind: 'memory-write', agentId: 'intel.memory',
      title: 'Seed core lessons from Vision §5.3?',
      body: 'Propose importing your 5 core lessons (building>consuming, consistency, fewer projects, environment, systems>motivation) as importance-3 memories.',
      reasoning: 'Vol 1 §5.3 — these must influence all future recommendations.',
      confidence: 0.95, data: { seed: 'core-lessons' },
    }] : [],
  };
}

export function analyticsWorker(app: AppState): AgentResult {
  const weekAgo = Date.now() - 7 * day;
  const xpWeek = app.xp.filter((x) => new Date(x.occurredAt).getTime() > weekAgo)
    .reduce((s, x) => s + x.amount, 0);
  const completedWeek = app.quests.filter((q) => q.completedAt && new Date(q.completedAt).getTime() > weekAgo);
  const byDay: Record<string, number> = {};
  for (const q of completedWeek) {
    const d = q.completedAt!.slice(0, 10);
    byDay[d] = (byDay[d] ?? 0) + 1;
  }
  const bestDay = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  return {
    summary: `Week: ${xpWeek} XP · ${completedWeek.length} quests done${bestDay ? ` · peak ${bestDay[0]}` : ''}`,
    confidence: 0.9,
    outputs: [
      `Burnout risk: ${xpWeek > 800 ? 'high — schedule recovery' : 'normal'}`,
      `Consistency: ${completedWeek.length >= 5 ? 'strong' : 'thin — protect main quest'}`,
    ],
  };
}

export function decisionWorker(app: AppState): AgentResult {
  return {
    summary: 'Scorecard engine ready — ask via AI Brain → Decisions',
    confidence: 0.85,
    outputs: [
      `${app.decisions.length} decision records on file`,
      'Factors: pillars, deadlines, budget, energy, past behavior, long-term impact',
    ],
  };
}

// ── Automation ───────────────────────────────────────────────
export function notificationWorker(app: AppState): AgentResult {
  const unread = app.insights.filter((i) => !i.readAt).length;
  return {
    summary: `${unread} unread insights in queue · rate cap 5/day · quiet hours 23:00–07:00`,
    confidence: 0.95,
    outputs: unread > 5 ? ['Backlog > cap — oldest will hold until read'] : ['Queue within limits'],
  };
}

export function emailWorker(_app: AppState): AgentResult {
  return {
    summary: 'Email drafts only — every send requires your approval (never unsupervised)',
    confidence: 0.6,
    outputs: ['SMTP/OAuth adapter: Phase 5', 'Drafts appear in Approvals inbox'],
  };
}

export function calSyncWorker(_app: AppState): AgentResult {
  return {
    summary: 'Calendar sync seam ready — Google adapter lands Phase 5 (FR-CAL-003)',
    confidence: 0.5,
    outputs: ['Internal calendar events only for now'],
  };
}

export function workflowWorker(app: AppState): AgentResult {
  return {
    summary: 'Workflow chains listening on event bus',
    confidence: 0.9,
    outputs: [
      'course/quest complete → skills → resume → XP → achievements → dashboard',
      `${app.quests.filter((q) => q.status === 'completed').length} completions processed historically`,
    ],
  };
}

// ── Experience ───────────────────────────────────────────────
export function gamificationWorker(app: AppState): AgentResult {
  const total = app.xp.reduce((s, x) => s + x.amount, 0);
  const nextAch = app.achievements.filter((a) => !a.unlockedAt).slice(0, 3);
  return {
    summary: `XP bank ${total.toLocaleString()} · ${app.achievements.filter((a) => a.unlockedAt).length}/${app.achievements.length} badges`,
    confidence: 0.95,
    outputs: nextAch.map((a) => `Next: ${a.icon} ${a.name} — ${a.description}`),
  };
}

export function uiWorker(_app: AppState): AgentResult {
  const hour = new Date().getHours();
  const suggest = hour >= 22 || hour < 6 ? 'noir' : hour >= 17 ? 'ember' : 'nebula';
  return {
    summary: `Theme suggestion for this hour: ${suggest}`,
    confidence: 0.6,
    outputs: ['Applied manually in Settings — auto-suggest only (P4+)'],
  };
}

export function avatarWorker(app: AppState): AgentResult {
  const best = [...app.streaks].sort((a, b) => b.current - a.current)[0];
  const mood = (best?.current ?? 0) >= 7 ? 'celebrating 🔥' : app.xp.length > 0 ? 'focused' : 'idle';
  return {
    summary: `Avatar mood: ${mood}`,
    confidence: 0.7,
    outputs: [`Longest chain: ${best?.current ?? 0} days`],
  };
}

export function storyWorker(app: AppState): AgentResult {
  const shipped = app.projects.filter((p) => p.status === 'shipped' && !p.shippedAt);
  const recentAch = app.achievements.filter((a) =>
    a.unlockedAt && Date.now() - new Date(a.unlockedAt).getTime() < 7 * day);
  const needsChapter = app.timeline.length === 0;
  return {
    summary: needsChapter
      ? 'Story empty — first chapter waiting for your seed events (Volume 10 §4)'
      : `${app.timeline.length} timeline events · ${recentAch.length} achievements this week to weave in`,
    confidence: 0.8,
    outputs: [
      ...recentAch.slice(0, 2).map((a) => `Chapter beat candidate: ${a.name}`),
      ...shipped.slice(0, 1).map((p) => `Chapter beat candidate: shipped ${p.name}`),
    ],
    approvals: recentAch.filter((a) => a.rarity === 'legendary' || a.rarity === 'epic').slice(0, 1).map((a) => ({
      kind: 'story-chapter' as const, agentId: 'xp.story',
      title: `Story beat: ${a.icon} ${a.name}`,
      body: `Add a timeline event for achievement "${a.name}"?\n\n${a.description}\n\nChapter: The Placement Saga (or your choice on edit).`,
      reasoning: 'Epic/legendary unlocks are identity-shaping — auto-suggest, never auto-publish (Vol 10).',
      confidence: 0.85, data: { title: a.name, summary: a.description, importance: 2 },
    })),
  };
}

// ── Worker map ───────────────────────────────────────────────
export const WORKERS: Record<string, (app: AppState) => AgentResult> = {
  'executive.ceo': ceoWorker,
  'executive.planner': plannerWorker,
  'planning.scheduler': schedulerWorker,
  'planning.calendar': calendarWorker,
  'planning.priority': priorityWorker,
  'planning.timeopt': timeOptWorker,
  'career.learning': learningWorker,
  'career.dsa': dsaWorker,
  'career.interview': interviewWorker,
  'career.resume': resumeWorker,
  'career.project': projectWorker,
  'career.github': githubWorker,
  'personal.health': healthWorker,
  'personal.fitness': fitnessWorker,
  'personal.finance': financeWorker,
  'personal.reflection': reflectionWorker,
  'personal.habit': habitWorker,
  'intel.research': researchWorker,
  'intel.knowledge': knowledgeWorker,
  'intel.memory': memoryWorker,
  'intel.analytics': analyticsWorker,
  'intel.decision': decisionWorker,
  'auto.notification': notificationWorker,
  'auto.email': emailWorker,
  'auto.calsync': calSyncWorker,
  'auto.workflow': workflowWorker,
  'xp.gamification': gamificationWorker,
  'xp.ui': uiWorker,
  'xp.avatar': avatarWorker,
  'xp.story': storyWorker,
};
