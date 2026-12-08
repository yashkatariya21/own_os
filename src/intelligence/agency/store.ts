// Agency state — runs, approvals, messages, briefing
import { create } from 'zustand';
import { getAll, put, del } from '../../platform/db';
import type { AgentRun, Approval, AgentMessage, CeoBriefing } from './types';
import { executeApproval, runOrganization } from './engine';
import { useApp } from '../../state/store';

interface AgencyState {
  hydrated: boolean;
  runs: AgentRun[];
  approvals: Approval[];
  messages: AgentMessage[];
  briefing: CeoBriefing | null;
  lastRunAt: number;
  running: boolean;

  hydrateAgency: () => Promise<void>;
  runOrg: (force?: boolean) => Promise<void>;
  approve: (id: string) => Promise<string>;
  reject: (id: string) => Promise<void>;
  clearRunHistory: () => Promise<void>;
}

export const useAgency = create<AgencyState>((set, get) => ({
  hydrated: false,
  runs: [],
  approvals: [],
  messages: [],
  briefing: null,
  lastRunAt: 0,
  running: false,

  async hydrateAgency() {
    if (get().hydrated) return;
    try {
      const [runs, approvals, messages] = await Promise.all([
        getAll<AgentRun>('agent_runs' as never),
        getAll<Approval>('approvals' as never),
        getAll<AgentMessage>('agent_messages' as never),
      ]);
      runs.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      approvals.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      set({
        runs: runs.slice(0, 200),
        approvals,
        messages: messages.slice(0, 200),
        hydrated: true,
      });
    } catch (err) {
      console.error('[agency] hydrate failed', err);
      set({ hydrated: true });
    }
  },

  async runOrg(force = false) {
    set({ running: true });
    try {
      await runOrganization(force);
    } finally {
      set({ running: false });
    }
  },

  async approve(id) {
    const a = get().approvals.find((x) => x.id === id);
    if (!a || a.status !== 'pending') return 'Already resolved';
    const app = useApp.getState();
    let result = 'Approved';
    try {
      result = await executeApproval(a, app);
    } catch (err) {
      result = `Approval executed with error: ${err instanceof Error ? err.message : err}`;
    }
    const next: Approval = { ...a, status: 'approved', resolvedAt: new Date().toISOString() };
    await put('approvals' as never, next);
    set((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? next : x)) }));
    app.toast(`✅ ${result}`, 'achievement');
    return result;
  },

  async reject(id) {
    const a = get().approvals.find((x) => x.id === id);
    if (!a || a.status !== 'pending') return;
    const next: Approval = { ...a, status: 'rejected', resolvedAt: new Date().toISOString() };
    await put('approvals' as never, next);
    set((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? next : x)) }));
    useApp.getState().toast('Rejected — agent will adapt', 'info');
  },

  async clearRunHistory() {
    const { runs } = get();
    for (const r of runs) await del('agent_runs' as never, r.id);
    set({ runs: [] });
  },
}));
