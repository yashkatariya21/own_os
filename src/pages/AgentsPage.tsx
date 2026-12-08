// Agents page — org chart, CEO briefing, approvals inbox, activity feed (Vol 12)
import { useEffect, useState } from 'react';
import { useAgency } from '../intelligence/agency/store';
import { AGENTS, DEPARTMENTS } from '../intelligence/agency/registry';
import { useApp } from '../state/store';
import {
  Building2, Play, ShieldCheck, X, Activity, ChevronRight, Bot, Zap,
} from 'lucide-react';

const DEPT_META: Record<string, { color: string }> = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.id, { color: d.color }]),
);

export default function AgentsPage() {
  const agency = useAgency();
  const { settings, toast } = useApp();
  const [tab, setTab] = useState<'org' | 'approvals' | 'activity'>('org');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    void agency.hydrateAgency();
    // initial org run shortly after page open
    const t = setTimeout(() => void agency.runOrg(true), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = agency.approvals.filter((a) => a.status === 'pending');
  const aiOff = settings && !settings.aiEnabled;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Building2 size={20} color="var(--accent-2)" />
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              AI Organization
            </h1>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>
            {AGENTS.length} agents · 6 departments · CEO orchestrator · rules tier
            {agency.lastRunAt > 0 && ` · last run ${new Date(agency.lastRunAt).toLocaleTimeString()}`}
          </p>
        </div>
        <button
          className="btn btn-primary"
          disabled={agency.running || !!aiOff}
          onClick={() => void agency.runOrg(true)}
        >
          <Play size={14} /> {agency.running ? 'Running…' : 'Run organization'}
        </button>
      </div>

      {aiOff && (
        <div className="panel p-4 mb-5 text-sm" style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
          AI is disabled in Settings — the organization is on hold.
        </div>
      )}

      {/* CEO Briefing */}
      <div className="panel p-5 mb-5" style={{ background: 'linear-gradient(135deg, var(--accent-glow), var(--surface-1))' }}>
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            <svg viewBox="0 0 80 90" width="56" height="64" aria-hidden>
              <defs>
                <linearGradient id="rb2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f4f6ff" /><stop offset="100%" stopColor="#c8cee0" />
                </linearGradient>
              </defs>
              <rect x="22" y="8" width="36" height="30" rx="12" fill="url(#rb2)" />
              <rect x="28" y="16" width="24" height="12" rx="6" fill="#0a0e1a" />
              <circle cx="36" cy="22" r="2.5" fill="var(--accent-2)" /><circle cx="44" cy="22" r="2.5" fill="var(--accent-2)" />
              <rect x="18" y="42" width="44" height="34" rx="10" fill="url(#rb2)" />
              <rect x="30" y="50" width="20" height="10" rx="3" fill="var(--accent)" opacity=".85" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold tracking-wider mb-1" style={{ color: 'var(--accent-2)' }}>
              CEO BRIEFING · WHAT IS THE HIGHEST IMPACT ACTION RIGHT NOW?
            </div>
            {agency.briefing ? (
              <>
                <div className="text-lg font-semibold leading-snug" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {agency.briefing.action}
                </div>
                <div className="text-sm mt-1.5" style={{ color: 'var(--text-2)' }}>{agency.briefing.reason}</div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--accent-2)' }}>
                    conf {Math.round(agency.briefing.confidence * 100)}%
                  </span>
                  <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>
                    → {agency.briefing.assignedTo}
                  </span>
                  <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>
                    score {agency.briefing.score}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-sm" style={{ color: 'var(--text-2)' }}>
                Briefing computes when the organization runs. Hit <b>Run organization</b>.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {([
          ['org', `Org chart`],
          ['approvals', `Approvals${pending.length ? ` (${pending.length})` : ''}`],
          ['activity', `Activity (${agency.runs.length})`],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            className="btn text-xs"
            style={tab === id ? { background: 'var(--accent)', color: 'white', borderColor: 'transparent' } : {}}
            onClick={() => setTab(id)}
          >{label}</button>
        ))}
      </div>

      {tab === 'org' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DEPARTMENTS.filter((d) => d.id !== 'executive').map((dept) => {
            const members = AGENTS.filter((a) => a.department === dept.id);
            const lastRuns = members.map((m) => agency.runs.find((r) => r.agentId === m.id)).filter(Boolean);
            return (
              <div key={dept.id} className="panel p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: dept.color }} />
                  <span className="font-semibold text-sm" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    {dept.name} Department
                  </span>
                  <span className="ml-auto text-[10px]" style={{ color: 'var(--text-3)' }}>
                    {members.length} agents
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {members.map((m) => {
                    const last = agency.runs.find((r) => r.agentId === m.id);
                    const isOpen = expanded === m.id;
                    return (
                      <div key={m.id}>
                        <button
                          className="w-full panel-inner px-3 py-2 flex items-center gap-2 text-left text-[13px]"
                          onClick={() => setExpanded(isOpen ? null : m.id)}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ background: last ? 'var(--success)' : 'var(--text-3)' }}
                          />
                          <span className="flex-1 truncate font-medium">{m.name}</span>
                          {last && (
                            <span className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                              {Math.round(last.confidence * 100)}%
                            </span>
                          )}
                          <ChevronRight size={12} color="var(--text-3)" style={{ transform: isOpen ? 'rotate(90deg)' : undefined }} />
                        </button>
                        {isOpen && (
                          <div className="px-3 py-2 text-xs rise" style={{ color: 'var(--text-2)' }}>
                            <div className="mb-1"><b style={{ color: 'var(--text-1)' }}>{m.role}</b></div>
                            <div className="mb-1">{m.responsibilities.join(' · ')}</div>
                            <div className="mb-1" style={{ color: 'var(--text-3)' }}>Tools: {m.tools.join(', ')}</div>
                            <div className="mb-1" style={{ color: 'var(--text-3)' }}>Escalation: {m.escalation}</div>
                            {last && (
                              <div className="mt-1.5 p-2 rounded-lg" style={{ background: 'var(--surface-3)' }}>
                                <b>Last run:</b> {last.summary}
                                {last.outputs.length > 0 && (
                                  <ul className="mt-1 ml-4 list-disc">
                                    {last.outputs.map((o, i) => <li key={i}>{o}</li>)}
                                  </ul>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'approvals' && (
        <div className="flex flex-col gap-3">
          <div className="text-xs flex items-center gap-2" style={{ color: 'var(--text-3)' }}>
            <ShieldCheck size={13} /> High-impact actions never run unsupervised — you are the board of directors.
          </div>
          {pending.length === 0 && agency.approvals.length === 0 && (
            <div className="panel p-8 text-center text-sm" style={{ color: 'var(--text-3)' }}>
              No proposals yet. Run the organization to let agents file their recommendations.
            </div>
          )}
          {pending.length === 0 && agency.approvals.length > 0 && (
            <div className="text-xs mb-1" style={{ color: 'var(--text-3)' }}>Resolved:</div>
          )}
          {agency.approvals.map((a) => (
            <div
              key={a.id}
              className="panel p-4"
              style={{ opacity: a.status !== 'pending' ? 0.55 : 1, borderLeft: `3px solid ${a.status === 'approved' ? 'var(--success)' : a.status === 'rejected' ? 'var(--danger)' : 'var(--warning)'}` }}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>{a.kind}</span>
                    <span className="text-[10px]" style={{ color: 'var(--text-3)' }}>{a.agentId}</span>
                    <span className="pill" style={{ background: 'var(--surface-3)', color: 'var(--accent-2)' }}>
                      {Math.round(a.confidence * 100)}%
                    </span>
                    {a.status !== 'pending' && (
                      <span className={`pill ${a.status === 'approved' ? 'pill-done' : 'pill-closed'}`}>{a.status}</span>
                    )}
                  </div>
                  <div className="font-semibold text-sm mt-1.5">{a.title}</div>
                  <div className="text-sm mt-1 whitespace-pre-wrap" style={{ color: 'var(--text-2)' }}>{a.body}</div>
                  <div className="text-[11px] mt-2" style={{ color: 'var(--text-3)' }}>
                    Reasoning: {a.reasoning}
                  </div>
                </div>
                {a.status === 'pending' && (
                  <div className="flex flex-col gap-2 shrink-0">
                    <button className="btn btn-primary text-xs" onClick={() => void agency.approve(a.id)}>
                      <ShieldCheck size={13} /> Approve
                    </button>
                    <button className="btn btn-danger text-xs" onClick={() => void agency.reject(a.id)}>
                      <X size={13} /> Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'activity' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="text-xs flex items-center gap-2" style={{ color: 'var(--text-3)' }}>
              <Activity size={13} /> Every autonomous decision logged with reasoning (agent_runs)
            </div>
            {agency.runs.length > 0 && (
              <button className="btn text-xs" onClick={() => void agency.clearRunHistory()}>Clear</button>
            )}
          </div>
          {agency.runs.length === 0 && (
            <div className="panel p-8 text-center text-sm" style={{ color: 'var(--text-3)' }}>
              No runs yet — hit <b>Run organization</b>.
            </div>
          )}
          {agency.runs.map((r) => {
            const spec = AGENTS.find((a) => a.id === r.agentId);
            const color = DEPT_META[r.department]?.color ?? 'var(--accent)';
            return (
              <div key={r.id} className="panel px-4 py-3 flex items-start gap-3">
                <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: color }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{spec?.name ?? r.agentId}</span>
                    <span className="text-[10px]" style={{ color: 'var(--text-3)' }}>
                      {new Date(r.startedAt).toLocaleTimeString()} · {r.durationMs}ms · rules
                    </span>
                    <span className="pill" style={{ background: 'var(--surface-3)', color: r.confidence >= 0.8 ? 'var(--success)' : 'var(--warning)' }}>
                      {Math.round(r.confidence * 100)}%
                    </span>
                  </div>
                  <div className="text-sm mt-0.5" style={{ color: 'var(--text-2)' }}>{r.summary}</div>
                  {r.outputs.length > 0 && (
                    <div className="text-[11px] mt-1" style={{ color: 'var(--text-3)' }}>
                      {r.outputs.join(' · ')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 text-[11px]" style={{ color: 'var(--text-3)' }}>
        <Bot size={11} className="inline mr-1" />
        Rules tier (T0) — fully offline. LLM tier plugs into each agent without architecture changes (Vol 4 §3).
        <Zap size={11} className="inline ml-2 mr-1" />
        Low-risk actions auto-run; external-system actions always land in Approvals first.
      </div>
    </div>
  );
}
