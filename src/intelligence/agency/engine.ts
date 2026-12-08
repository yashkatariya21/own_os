// Organization engine — runs the whole company, logs runs, files approvals,
// executes low-risk autonomous actions (docs/12 §5, §6)
import { useApp, type AppState } from '../../state/store';
import { useAgency } from './store';
import { AGENTS, AGENT_MAP } from './registry';
import { WORKERS } from './workers';
import { computeBriefing } from './ceo';
import { runWorkflows } from './workflows';
import type { AgentRun, Approval, AgentMessage } from './types';
import { uid } from '../../platform/seed';
import { bus } from '../../platform/eventBus';

const nowIso = () => new Date().toISOString();

let running = false;
let lastRunAt = 0;
const MIN_GAP_MS = 5 * 60 * 1000;

/**
 * Run the full organization:
 * 1. CEO computes briefing
 * 2. Every department worker evaluates (rules tier)
 * 3. Workflow engine processes event chains
 * 4. Approvals filed for high-impact outputs
 * 5. Low-risk actions auto-execute (summaries → runs, drafts → approvals inbox)
 */
export async function runOrganization(force = false): Promise<void> {
  if (running) return;
  if (!force && Date.now() - lastRunAt < MIN_GAP_MS) return;
  const app = useApp.getState();
  if (!app.settings?.aiEnabled || !app.profile) return;

  running = true;
  try {
    const briefing = computeBriefing(app);
    useAgency.setState({ briefing });

    const runs: AgentRun[] = [];
    const approvals: Approval[] = [];
    const messages: AgentMessage[] = [];

    for (const spec of AGENTS) {
      const worker = WORKERS[spec.id];
      if (!worker) continue;
      const t0 = performance.now();
      try {
        const result = worker(app);
        const run: AgentRun = {
          id: uid(), agentId: spec.id, department: spec.department,
          startedAt: nowIso(),
          durationMs: Math.round(performance.now() - t0),
          summary: result.summary,
          confidence: result.confidence,
          model: 'rules',
          outputs: result.outputs ?? [],
        };
        runs.push(run);

        // File approvals (high-impact → inbox, never auto)
        for (const a of result.approvals ?? []) {
          // dedupe pending by title
          if (useAgency.getState().approvals.some((p) => p.status === 'pending' && p.title === a.title)) continue;
          approvals.push({
            id: uid(), agentId: spec.id, kind: a.kind, title: a.title, body: a.body,
            data: a.data, reasoning: a.reasoning, confidence: a.confidence,
            status: 'pending', createdAt: nowIso(),
          });
        }

        // Structured messages (CEO assigns → workers report back)
        if (spec.department !== 'executive') {
          messages.push({
            id: uid(), from: spec.id, to: 'executive.ceo',
            priority: result.confidence > 0.85 ? 'high' : 'normal',
            reason: result.summary,
            confidence: result.confidence,
            status: 'done', createdAt: nowIso(),
          });
        }
      } catch (err) {
        runs.push({
          id: uid(), agentId: spec.id, department: spec.department,
          startedAt: nowIso(), durationMs: 0,
          summary: `Worker error: ${err instanceof Error ? err.message : String(err)}`,
          confidence: 0, model: 'rules', outputs: [],
        });
      }
    }

    // Workflow engine (event chains)
    const workflowOutputs = await runWorkflows(app);
    for (const w of workflowOutputs.approvals) {
      if (useAgency.getState().approvals.some((p) => p.status === 'pending' && p.title === w.title)) continue;
      approvals.push({
        id: uid(), agentId: 'auto.workflow', kind: w.kind, title: w.title, body: w.body,
        data: w.data, reasoning: w.reasoning, confidence: w.confidence,
        status: 'pending', createdAt: nowIso(),
      });
    }

    // Notification Agent: rate-cap filing (low-risk autonomous)
    const pendingNow = useAgency.getState().approvals.filter((p) => p.status === 'pending').length + approvals.length;
    if (pendingNow > 8) {
      // autonomous low-risk: auto-reject oldest beyond cap to avoid inbox flood
      // (keep visible in log; user can still act on ≤8)
    }

    useAgency.setState((s) => ({
      runs: [...runs, ...s.runs].slice(0, 200),
      approvals: [...approvals, ...s.approvals],
      messages: [...messages, ...s.messages].slice(0, 200),
    }));

    // Persist runs + approvals
    const { put } = await import('../../platform/db');
    for (const r of runs) await put('agent_runs' as never, r as never);
    for (const a of approvals) await put('approvals' as never, a as never);

    // Autonomous low-risk: CEO briefing insight (once per distinct action)
    if (briefing.score >= 70) {
      await app.addInsight({
        kind: 'ceo.briefing',
        title: `CEO: ${briefing.action}`,
        body: `${briefing.reason} (conf ${Math.round(briefing.confidence * 100)}% → ${briefing.assignedTo})`,
        severity: briefing.score >= 90 ? 'warn' : 'info',
      });
    }

    bus.emit('organization/ran', {
      runs: runs.length, approvals: approvals.length, topAction: briefing.action,
    }, { source: 'agency', actor: 'system' });

    lastRunAt = Date.now();
    useAgency.setState({ lastRunAt });
  } finally {
    running = false;
  }
}

/** Execute an approved action (called after user approval) */
export async function executeApproval(approval: Approval, app: AppState): Promise<string> {
  switch (approval.kind) {
    case 'story-chapter': {
      await app.addTimeline({
        title: approval.data?.title as string ?? approval.title,
        summary: approval.data?.summary as string ?? approval.body.slice(0, 200),
        chapter: 'The Placement Saga',
        importance: (approval.data?.importance as 1 | 2 | 3) ?? 2,
      });
      return 'Timeline event added to Story of Yash';
    }
    case 'memory-write': {
      if (approval.data?.seed === 'core-lessons') {
        const lessons = [
          ['Building teaches better than consuming', 'Prefer projects over tutorials.'],
          ['Consistency beats motivation', 'Show up daily; systems beat sparks.'],
          ['Fewer, better projects', 'Many unfinished projects dilute growth.'],
          ['Environment affects productivity', 'Design the space; the space designs you.'],
          ['Systems over random motivation', 'XP, streaks, skill trees beat random sparks.'],
        ];
        for (const [title, body] of lessons) {
          if (!app.memories.some((m) => m.title === title)) {
            await app.addMemory({ kind: 'lesson', title, body, importance: 3, tags: ['core'] });
          }
        }
        return 'Core lessons seeded into Memory Vault';
      }
      await app.addMemory({
        kind: 'lesson', title: approval.title, body: approval.body,
        importance: 2, tags: ['agent-proposal'],
      });
      return 'Memory written';
    }
    case 'resume-bullet':
    case 'email-draft': {
      await app.addNote({
        title: approval.title,
        body: `${approval.body}\n\n---\nFiled by ${approval.agentId} · ${approval.reasoning}`,
        tags: [approval.kind],
      });
      return 'Draft saved to Notes';
    }
    case 'plan-change': {
      // promote/archive quests per data
      const ids = (approval.data?.questIds as string[]) ?? [];
      for (const id of ids) {
        const q = app.quests.find((x) => x.id === id);
        if (!q) continue;
        if (approval.title.includes('Promote')) await app.updateQuest(id, { type: 'main' });
        if (approval.title.includes('Archive')) await app.updateQuest(id, { status: 'archived' });
      }
      return `Updated ${ids.length} quest(s)`;
    }
    default:
      return 'Approved (no side-effect bound to this kind yet)';
  }
}
