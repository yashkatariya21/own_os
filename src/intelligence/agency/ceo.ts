// CEO Agent — orchestrator. Never does work itself (docs/12 §2.1)
import type { AppState } from '../../state/store';
import { today } from '../../state/store';
import type { CeoBriefing } from './types';

/** Standing question: "What is the highest impact action right now?" */
export function computeBriefing(app: AppState): CeoBriefing {
  const now = Date.now();
  const day = 86400000;
  const candidates: CeoBriefing[] = [];

  const openQuests = app.quests.filter((q) => q.status !== 'completed' && q.status !== 'archived');
  const overdue = openQuests.filter((q) => q.dueAt && q.dueAt < today());

  // 1. Overdue main quests — highest urgency
  const mainOverdue = overdue.find((q) => q.type === 'main' || q.type === 'epic');
  if (mainOverdue) {
    candidates.push({
      action: `Close overdue main quest: "${mainOverdue.title}"`,
      reason: `Due ${mainOverdue.dueAt} — main-line work slipping. ${overdue.length} total overdue.`,
      confidence: 0.92, assignedTo: 'planning.priority', score: 100,
    });
  }

  // 2. Streak at risk (identity-forming habits)
  const atRisk = app.streaks.find((s) => {
    if (s.current < 3) return false;
    const last = app.checkins.filter((c) => c.habitId === s.habitId)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return !last || last.date < today();
  });
  if (atRisk) {
    const h = app.habits.find((x) => x.id === atRisk.habitId);
    candidates.push({
      action: `Protect ${atRisk.current}-day streak: ${h?.name ?? 'habit'} — check in today`,
      reason: 'One check-in keeps identity-level chain alive. Missing today breaks it.',
      confidence: 0.95, assignedTo: 'personal.habit', score: 95,
    });
  }

  // 3. Active project idle
  const idleProject = app.projects
    .filter((p) => p.status === 'active')
    .map((p) => ({ p, idle: Math.floor((now - new Date(p.updatedAt).getTime()) / day) }))
    .filter((x) => x.idle >= 7)
    .sort((a, b) => b.idle - a.idle)[0];
  if (idleProject) {
    candidates.push({
      action: `Re-enter project "${idleProject.p.name}" (idle ${idleProject.idle} days)`,
      reason: `Vision: ${(idleProject.p.vision ?? '').slice(0, 80) || 'untitled'}. 30-min spark quest recommended.`,
      confidence: 0.8, assignedTo: 'career.project', score: 80,
    });
  }

  // 4. Career: DSA behind + placements priority
  const dsa = app.skills.find((s) => s.id === 'dsa') ?? app.skills.find((s) => s.treeId === 'engineering');
  const careerReady = app.projects.filter((p) => p.status === 'shipped').length;
  if (dsa && dsa.level < 40 && careerReady < 3) {
    candidates.push({
      action: 'Run a DSA focus session (weak-pattern problem + 1 revision)',
      reason: `Engineering tree at ${dsa.level}% · ${careerReady} shipped projects · placements are priority #1.`,
      confidence: 0.85, assignedTo: 'career.dsa', score: 88,
    });
  }

  // 5. No open quests — planning vacuum
  if (openQuests.length === 0) {
    candidates.push({
      action: 'Define this week\'s ONE main quest',
      reason: 'Board is clear. Big-missions style: one win that makes the week count.',
      confidence: 0.9, assignedTo: 'executive.planner', score: 85,
    });
  }

  // 6. Consumption vs build ratio (journal/quest tags show tutorial pattern)
  const weekAgo = now - 7 * day;
  const doneWeek = app.quests.filter((q) => q.completedAt && new Date(q.completedAt).getTime() > weekAgo);
  const buildWeek = doneWeek.filter((q) => q.pillar === 'engineer' || q.pillar === 'builder');
  if (doneWeek.length >= 4 && buildWeek.length === 0) {
    candidates.push({
      action: 'Ship one small build this week (tutorial detox)',
      reason: `${doneWeek.length} quests done but 0 in engineer/builder pillars. Lesson #1: building > consuming.`,
      confidence: 0.78, assignedTo: 'career.learning', score: 75,
    });
  }

  // 7. Reflection gap
  const lastEntry = [...app.journal].sort((a, b) => b.date.localeCompare(a.date))[0];
  const daysSinceEntry = lastEntry
    ? Math.floor((now - new Date(lastEntry.date).getTime()) / day) : 99;
  if (daysSinceEntry >= 5) {
    candidates.push({
      action: 'Write an evening reflection (5 min)',
      reason: daysSinceEntry >= 99 ? 'No journal entries yet — start the record.' : `${daysSinceEntry} days since last entry. Lessons compound.`,
      confidence: 0.7, assignedTo: 'personal.reflection', score: 70,
    });
  }

  // 8. XP pace collapse
  const xpWeek = app.xp.filter((x) => new Date(x.occurredAt).getTime() > weekAgo)
    .reduce((s, x) => s + x.amount, 0);
  if (app.xp.length > 20 && xpWeek < 50) {
    candidates.push({
      action: 'Bank quick wins: complete 2 medium quests today',
      reason: `Only ${xpWeek} XP this week vs your history. Momentum repair, not punishment.`,
      confidence: 0.72, assignedTo: 'xp.gamification', score: 72,
    });
  }

  // Default: steady state
  if (!candidates.length) {
    candidates.push({
      action: 'System nominal — protect the streaks and ship the next milestone',
      reason: `${openQuests.length} open quests, streaks alive, no overdue main work. Highest leverage: continue.`,
      confidence: 0.85, assignedTo: 'executive.ceo', score: 50,
    });
  }

  return candidates.sort((a, b) => b.score - a.score)[0];
}
