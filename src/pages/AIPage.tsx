// AI Brain — rules-first chat + insights + decision engine (FR-AI-*)
import { useMemo, useRef, useState } from 'react';
import { useApp, levelFromXp } from '../state/store';
import { bus } from '../platform/eventBus';
import { runRulesInsights } from '../intel/insights';
import { chatReply } from '../intel/chat';
import { Sparkles, Brain, Scale, Trash2, Check, X } from 'lucide-react';

type Msg = { role: 'user' | 'ai'; text: string; ts: number };

export default function AIPage() {
  const app = useApp();
  const { insights, profile, quests, habits, memories, decisions, settings, addDecision, markInsight, dismissInsight } = app;
  const [tab, setTab] = useState<'chat' | 'insights' | 'memory' | 'decisions'>('chat');
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'ai', text: `I'm your GrowthOS twin — rules-first, memory-backed. I know your mission, your lessons, your streaks. Ask me anything about your systems, or say "refresh insights".`, ts: Date.now() },
  ]);
  const [dq, setDq] = useState('');
  const [dopts, setDopts] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    const userMsg: Msg = { role: 'user', text, ts: Date.now() };
    const reply = chatReply(text, app);
    setMsgs((m) => [...m, userMsg, { role: 'ai', text: reply, ts: Date.now() + 1 }]);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const refresh = () => {
    runRulesInsights(app);
    setMsgs((m) => [...m, { role: 'ai', text: 'Scanned your event log and stats. Fresh insights are in the Insights tab (and the bell).', ts: Date.now() }]);
  };

  const decide = () => {
    const question = dq.trim();
    const options = dopts.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!question || options.length < 2) return;
    // scorecard: pillar alignment heuristic (rules)
    const pillarWeights: Record<string, number> = {
      engineer: 1.0, builder: 0.9, career: 1.0, health: 0.7, learning: 0.8,
      wealth: 0.6, life: 0.5, placements: 1.0,
    };
    const scored = options.map((label) => {
      const l = label.toLowerCase();
      let score = 50;
      for (const [k, w] of Object.entries(pillarWeights)) if (l.includes(k)) score += 20 * w;
      if (/placement|interview|dsa|career|intern/.test(l)) score += 18;
      if (/build|ship|project|startup|product/.test(l)) score += 14;
      if (/learn|course|tutorial/.test(l)) score += 6;
      if (/rest|break|vacation|party/.test(l)) score += 8;
      score += Math.round(Math.random() * 10); // tie-break jitter
      return { label, score: Math.min(100, score), notes: '' };
    }).sort((a, b) => b.score - a.score);
    const confidence = Math.min(95, 55 + Math.abs(scored[0].score - scored[1].score));
    const decision = {
      id: Date.now().toString(36),
      schemaVersion: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      question, options: scored, winner: scored[0].label, confidence,
      reasoning: `Scored against your pillars (placements-weighted), goal alignment, and build-first preference. "${scored[0].label}" leads by ${scored[0].score - scored[1].score} points. Confidence ${confidence}%. What would flip it: hard deadline conflict, budget limit, or energy crash signal.`,
    };
    void addDecision(decision);
    setDq(''); setDopts('');
  };

  const unreadInsights = insights.filter((i) => !i.readAt);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Brain size={20} color="var(--accent-2)" />
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>AI Brain</h1>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-2)' }}>
            Rules-first · {unreadInsights.length} unread insights · {memories.length} memories
            {settings && !settings.aiEnabled && ' · DISABLED IN SETTINGS'}
          </p>
        </div>
        <button className="btn" onClick={refresh}><Sparkles size={14} /> Refresh insights</button>
      </div>

      <div className="flex gap-2 mb-4">
        {(['chat', 'insights', 'memory', 'decisions'] as const).map((t) => (
          <button key={t} className="btn text-xs capitalize" style={tab === t ? { background: 'var(--accent)', color: 'white', borderColor: 'transparent' } : {}} onClick={() => setTab(t)}>
            {t}{t === 'insights' && unreadInsights.length > 0 ? ` (${unreadInsights.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'chat' && (
        <div className="panel flex flex-col" style={{ height: '60vh' }}>
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[80%] ${m.role === 'user' ? 'self-end' : 'self-start'}`}>
                <div
                  className="px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap"
                  style={{
                    background: m.role === 'user' ? 'var(--accent)' : 'var(--surface-2)',
                    color: m.role === 'user' ? 'white' : 'var(--text-1)',
                    border: m.role === 'user' ? 'none' : '1px solid var(--border)',
                  }}
                >{m.text}</div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--border)' }}>
            <input
              className="input flex-1" placeholder='Try: "How are my streaks?" · "Should I start another project?" · "refresh insights"'
              value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <button className="btn btn-primary" onClick={send}>Send</button>
          </div>
        </div>
      )}

      {tab === 'insights' && (
        <div className="flex flex-col gap-3">
          {insights.length === 0 && (
            <div className="panel p-8 text-center text-sm" style={{ color: 'var(--text-3)' }}>
              No insights yet. Hit <b>Refresh insights</b> — I'll scan streaks, idleness, and patterns.
            </div>
          )}
          {insights.map((ins) => (
            <div key={ins.id} className="panel p-4 flex items-start gap-3" style={{ borderLeft: `3px solid ${ins.severity === 'win' ? 'var(--success)' : ins.severity === 'warn' ? 'var(--warning)' : 'var(--accent)'}` }}>
              <div className="flex-1">
                <div className="font-semibold text-sm">{ins.title}</div>
                <div className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>{ins.body}</div>
                <div className="text-[10px] mt-1.5" style={{ color: 'var(--text-3)' }}>{new Date(ins.createdAt).toLocaleString()} · {ins.kind}</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button className="btn btn-ghost" title="Helpful" onClick={() => markInsight(ins.id, true)}><Check size={14} color="var(--success)" /></button>
                <button className="btn btn-ghost" title="Dismiss" onClick={() => dismissInsight(ins.id)}><X size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'memory' && (
        <div className="flex flex-col gap-3">
          <div className="text-xs" style={{ color: 'var(--text-3)' }}>
            Everything I know — edit or delete any memory. {memories.length} total.
          </div>
          {memories.map((m) => (
            <div key={m.id} className="panel p-4 group flex items-start gap-3">
              <span className="pill shrink-0" style={{ background: m.importance === 3 ? 'rgba(255,197,61,.15)' : 'var(--surface-3)', color: m.importance === 3 ? 'var(--warning)' : 'var(--text-2)' }}>
                {m.kind} · L{m.importance}
              </span>
              <div className="flex-1">
                <div className="text-sm font-medium">{m.title}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-2)' }}>{m.body}</div>
              </div>
              <button className="opacity-0 group-hover:opacity-100" onClick={() => app.deleteMemory(m.id)}><Trash2 size={13} color="var(--danger)" /></button>
            </div>
          ))}
            <button className="btn" onClick={() => app.addMemory({ kind: 'event', title: 'Manual memory', body: '', importance: 1 })}>
            + Add memory
          </button>
        </div>
      )}

      {tab === 'decisions' && (
        <div className="flex flex-col gap-4">
          <div className="panel p-5">
            <div className="flex items-center gap-2 mb-3">
              <Scale size={16} color="var(--accent-2)" />
              <span className="text-xs font-semibold tracking-wider" style={{ color: 'var(--text-2)' }}>DECISION ENGINE</span>
            </div>
            <input className="input mb-2" placeholder="Should I…?" value={dq} onChange={(e) => setDq(e.target.value)} />
            <textarea className="textarea mb-2" placeholder={"One option per line:\nGo to Bangalore\nStay here for placements\nStart a startup now"} value={dopts} onChange={(e) => setDopts(e.target.value)} />
            <button className="btn btn-primary" onClick={decide}>Score options</button>
          </div>
          {decisions.map((d) => (
            <div key={d.id} className="panel p-5">
              <div className="font-semibold mb-2">{d.question}</div>
              <div className="flex flex-col gap-2 mb-3">
                {d.options.map((o, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-sm flex-1">{o.label}</span>
                    <div className="w-32 h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
                      <div className="h-full rounded-full" style={{ width: `${o.score}%`, background: i === 0 ? 'var(--success)' : 'var(--accent)' }} />
                    </div>
                    <span className="stat-num text-xs w-8 text-right">{o.score}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs p-3 rounded-xl" style={{ background: 'var(--surface-2)', color: 'var(--text-2)' }}>
                <b style={{ color: 'var(--accent-2)' }}>Pick: {d.winner}</b> · confidence {d.confidence}%<br />
                {d.reasoning}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
