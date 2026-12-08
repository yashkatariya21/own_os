// Workflow Engine — event → agent chain (docs/12 §3)
import type { AppState } from '../../state/store';
import type { Approval } from './types';

export interface WorkflowOutput {
  approvals: Pick<Approval, 'kind' | 'title' | 'body' | 'data' | 'reasoning' | 'confidence'>[];
}

/**
 * Chains (spec §3):
 * Course/quest complete → skills → resume → portfolio → XP → achievements
 * → dashboard → coach. XP/achievements already run via the event bus;
 * here we add the cross-agent *proposals* that need human gates.
 */
export async function runWorkflows(app: AppState): Promise<WorkflowOutput> {
  const approvals: WorkflowOutput['approvals'] = [];
  const day = 86400000;

  // Chain A: shipped project → story chapter + resume evidence
  const recentShips = app.projects.filter((p) =>
    p.status === 'shipped' && p.shippedAt &&
    Date.now() - new Date(p.shippedAt).getTime() < 14 * day);

  if (recentShips.length > 0 && app.timeline.length >= 0) {
    const p = recentShips[0];
    if (!app.timeline.some((t) => t.title.toLowerCase().includes(p.name.toLowerCase()))) {
      approvals.push({
        kind: 'story-chapter', title: `Chapter beat: shipped ${p.name}`,
        body: `Workflow auto-detect: "${p.name}" shipped ${p.shippedAt?.slice(0, 10)}.\n\nProposed timeline event:\n\n**${p.name}**\n${p.vision ?? 'Shipped end-to-end.'}\n\nChapter: Builder Origin / Placement Saga.`,
        data: { title: p.name, summary: p.vision ?? 'Shipped end-to-end.', importance: 3 },
        reasoning: 'Chain: project/shipped → Story Agent → timeline (owner approves, Vol 10).',
        confidence: 0.9,
      });
    }
  }

  // Chain B: skill mastered → interview/readiness nudge
  const justMastered = app.skills.filter((s) =>
    s.status === 'mastered' && s.updatedAt &&
    Date.now() - new Date(s.updatedAt).getTime() < 3 * day);

  if (justMastered.length >= 1) {
    const s = justMastered[0];
    const alreadyAsked = app.memories.some((m) => m.title.includes(`mastered ${s.name}`));
    if (!alreadyAsked) {
      approvals.push({
        kind: 'memory-write', title: `Milestone memory: mastered ${s.name}?`,
        body: `Skill "${s.name}" reached mastered. Record as a milestone memory (importance 2)?`,
        data: { title: `Mastered ${s.name}`, summary: `Skill tree: ${s.name} completed`, importance: 2 },
        reasoning: 'Chain: skill/updated(status=mastered) → Memory Agent → Story/Memory.',
        confidence: 0.8,
      });
    }
  }

  // Chain C: achievement streak → weekly review draft (low-risk draft filed as note via approval)
  const weekCompleted = app.quests.filter((q) =>
    q.status === 'completed' && q.completedAt &&
    Date.now() - new Date(q.completedAt).getTime() < 7 * day);

  if (weekCompleted.length >= 10) {
    const drafts = app.notes.filter((n) => n.title.startsWith('Weekly review draft'));
    const latest = drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const stale = !latest || Date.now() - new Date(latest.createdAt).getTime() > 6 * day;
    if (stale) {
      approvals.push({
        kind: 'plan-change', title: 'Draft weekly review?',
        body: `${weekCompleted.length} quests completed this chain-window. Auto-draft a weekly review note (wins / didn't / carries / system fix)?`,
        data: { weeklyReview: true, completed: weekCompleted.length },
        reasoning: 'Chain: quest/completed ×10 → Reflection Agent → weekly review draft (auto per §5, filed for visibility).',
        confidence: 0.75,
      });
    }
  }

  // Chain D: 3× missed workout-classic habit → lighter routine (Volume 2.23)
  const workoutHabits = app.habits.filter((h) => h.pillar === 'health');
  for (const h of workoutHabits) {
    const streak = app.streaks.find((s) => s.habitId === h.id);
    if (streak && streak.best >= 5 && streak.current === 0) {
      const already = app.quests.some((q) =>
        q.title.includes(h.name) && q.tags.includes('recovery') && q.status !== 'completed');
      if (!already) {
        approvals.push({
          kind: 'plan-change', title: `Recovery quest after ${h.name} lapse?`,
          body: `Streak was ${streak.best}d, now 0. Spec: recommend a LIGHTER routine, not punishment.\n\nPropose: "Easy ${h.name} — 50% volume" (easy, 10 XP, tag recovery).`,
          data: { recoveryHabit: h.id },
          reasoning: 'Volume 2.23: miss3 workouts → reduce streak pressure + lighter routine. No shame copy.',
          confidence: 0.85,
        });
      }
    }
  }

  return { approvals };
}
