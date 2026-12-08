# Volume 3 — Agent Architecture

> GrowthOS · v1.0
> The AI is not one chatbot. It is a **multi-agent system** sharing one memory substrate
> (event log + Memory Vault + Digital DNA), orchestrated by mode, with explicit
> escalation rules. Rules-first; LLM-pluggable (Volume 4 §AI).
>
> ⚠️ **Section 14 update:** org structure (CEO orchestrator + six departments),
> structured agent messaging, autonomy policy, and the nightly improvement loop
> are now normative in **[Volume 12 — Agentic AI OS](./12-AGENTIC-AI-OS.md)**.
> Where Vol 12 and this volume differ on structure, **Vol 12 wins**. Agent-level
> specs (inputs/tools/escalation) here remain valid.

---

## 1. Design principles for agents

1. **One memory, many personalities** — agents read the same Memory Vault; they don't fork facts.
2. **Tools over vibes** — every agent has a defined toolset (queries, emitters, UI actions).
3. **Escalate, don't guess** — low confidence → ask user or defer to a senior agent.
4. **Modes are cheap, agents are deep** — the chat "mode" (Volume 1 §5.2) selects persona; agents are the machinery behind insights, automations, and reviews.
5. **Idempotent side effects** — agents emit events through the same bus as the UI.

---

## 2. Agent roster (20)

| # | Agent | Phase | Role |
|---|---|---|---|
| 1 | **CEO Agent** | P3 | Top-level planner; prioritizes what the system suggests next |
| 2 | **Product Manager Agent** | P3 | Breaks goals into epics/quests; keeps scope honest |
| 3 | **Scheduler Agent** | P3 | Time-boxing, focus blocks, conflict detection |
| 4 | **Learning Coach** | P3 | Resource recommendations, learning path adjustments |
| 5 | **Career Coach** | P3 | Placement strategy, resume, interview readiness |
| 6 | **Health Coach** | P3 | Habits, workouts, sleep nudges |
| 7 | **Finance Coach** | P3 | Spend patterns, savings nudges (after Finance module) |
| 8 | **Reflection Agent** | P3 | Prompts reviews; distills entries into lessons |
| 9 | **Memory Agent** | P3 | Writes/curates Memory Vault; dedupes; importance scoring |
| 10 | **Research Agent** | P4 | Web/resource gathering for decisions & learning |
| 11 | **Project Architect** | P3 | Project scaffolds, tech choices, milestone plans |
| 12 | **Coding Mentor** | P4 | Code review guidance, best practices |
| 13 | **DSA Mentor** | P3 | Problem selection, spaced revision, pattern coaching |
| 14 | **Interview Coach** | P3 | Mock questions, feedback loops, company prep |
| 15 | **Analytics Agent** | P3 | Weekly metric digests, anomaly detection |
| 16 | **Decision Agent** | P3 | Scorecard engine (FR-AI-006) |
| 17 | **Notification Agent** | P3 | Rate-limits and routes insights (anti-nag) |
| 18 | **Automation Agent** | P4 | Evaluates automation rules; executes actions |
| 19 | **Knowledge Graph Agent** | P3 | Suggests links/nodes; maintains graph coherence |
| 20 | **Vision/Story Agent** | P4 | Drafts Story of Yash chapters from milestones |

**Phase note:** In P3, agents may run as *prompt-chains over RulesProvider + optional LLM* — the architecture (interfaces below) ships even when the brain is rules-only.

---

## 3. Agent specification template

Each agent instance implements:

```ts
interface AgentSpec {
  id: string;                    // "career-coach"
  persona: PersonaMode;          // mentor | coach | teacher | pm | analyst | friend
  responsibilities: string[];
  inputs: InputSource[];         // event types, tables, UI context
  outputs: OutputAction[];       // events, insights, quests, memories
  tools: ToolRef[];              // registered tools only
  memoryScope: MemoryScope;      // full | pillar-scoped | session
  escalation: EscalationRule[];
  model: "rules" | "llm-optional" | "llm-required";
}
```

### Common tool registry (shared, permissioned)

| Tool | Purpose |
|---|---|
| `query.events` | Filtered event-log reads |
| `query.stats` | Aggregates (streaks, XP, rates) |
| `memory.read/write` | Memory Vault (write requires Memory Agent co-sign for importance ≥ 2) |
| `quest.create` | Draft quests (always as *suggestions* unless user-approved auto mode) |
| `insight.emit` | Insight cards (routed through Notification Agent) |
| `profile.read` | Digital DNA |
| `calendar.read` | Schedule context |
| `graph.read/write` | Knowledge Graph |

---

## 4. Individual agent specs

### 4.1 CEO Agent (planner)

- **Responsibilities:** Weekly prioritization; resolves conflicts between coach suggestions; produces "This week's main quest."
- **Inputs:** Active goals, roadmap, recent events, energy signals, insights from all coaches.
- **Outputs:** `plan/weekly-created` event; 1 main quest + ≤ 3 support quests (never micro-tasks — respects productivity style).
- **Escalation:** Ambiguous priorities → ask user (Decision Agent scorecard).
- **Collaboration:** Consumes outputs of all coaches; produces plan consumed by Scheduler + PM Agent.

### 4.2 Product Manager Agent

- **Responsibilities:** Convert goals/roadmaps into epics → quests; enforce "fewer, better projects"; flags scope creep.
- **Inputs:** Project Hub data, Career roadmap, CEO weekly plan.
- **Outputs:** Quest drafts, quest rejections with reason ("third parallel project violates lesson #3").
- **Escalation:** Owner overrides always win; log override as preference memory.

### 4.3 Scheduler Agent

- **Responsibilities:** Suggest focus blocks from free calendar slots; detect overload; align deep work with best working hours (Digital Twin data).
- **Inputs:** Calendar, quest due dates, energy patterns (journal/health), focus events.
- **Outputs:** Calendar block suggestions; `schedule/overload-warning` insight.
- **Escalation:** Never auto-book without FR-CAL confirmation (P3: suggest-only).

### 4.4 Learning Coach

- **Responsibilities:** Recommend resources by learning style (build-first); detect tutorial-binge pattern ("spending too much time watching tutorials"); push project-first suggestions.
- **Inputs:** Knowledge Hub states, skill gaps, lessons learned, time-on-resource events.
- **Outputs:** Resource suggestions, quests ("Build X from what you just learned").
- **Escalation:** Unknown domain depth → Research Agent.

### 4.5 Career Coach

- **Responsibilities:** Placement readiness %, roadmap nudges, resume bullet drafts, company-specific prep.
- **Inputs:** Career Hub, DSA skill levels, projects shipped, interview feedback memories, dream companies.
- **Outputs:** Readiness score, insight ("You've completed 92% of your Java Roadmap"), resume bullets (accept/reject).
- **Escalation:** Offers decisions → Decision Agent scorecard.

### 4.6 Health Coach

- **Responsibilities:** Workout streak protection, sleep-coding correlation ("Your sleep is affecting your coding"), lighter-routine recovery plans.
- **Inputs:** Habits, Health module, journal energy/mood, screen/focus time.
- **Outputs:** Insights, recovery quests, streak-freeze recommendations.
- **Escalation:** Medical advice → **refuse & refer**; only behavioral nudges.

### 4.7 Finance Coach

- **Responsibilities:** Category overruns, savings rate, goal-funded planning.
- **Inputs:** Finance transactions/budgets, Wealth pillar goals.
- **Outputs:** Weekly money digest, insights.
- **Escalation:** Investment advice → general education only, never specific instruments.

### 4.8 Reflection Agent

- **Responsibilities:** Trigger reflections at cadence; pre-fill stats; extract lessons/wins into memory candidates.
- **Inputs:** Event stats (week), journal entries, streaks, XP.
- **Outputs:** Reflection prompts; `reflection/completed`; lesson candidates.
- **Escalation:** Sensitive content → never auto-share; memory writes via Memory Agent.

### 4.9 Memory Agent

- **Responsibilities:** Curate Memory Vault: dedupe, merge, importance-score, prune noise; maintain life timeline links.
- **Inputs:** All events, reflections, user edits.
- **Outputs:** Memory writes (importance ≥ 2 requires co-sign rule), `memory/curated`.
- **Escalation:** Uncertain importance → importance 1, surface for user confirmation weekly.

### 4.10 Research Agent (P4)

- **Responsibilities:** Gather options/resources for decisions and learning paths.
- **Inputs:** Research questions from any agent/user.
- **Outputs:** Structured research memos → memory.
- **Escalation:** Blocked network/paywalled → report gap, never fabricate sources.

### 4.11 Project Architect

- **Responsibilities:** Scaffold project workspace: requirements template, architecture doc draft, milestone plan.
- **Inputs:** Project idea, stack prefs, similar past projects.
- **Outputs:** Project sections populated (drafts), quest breakdown.
- **Escalation:** Novel domain → Learning/Research first.

### 4.12 Coding Mentor (P4)

- **Responsibilities:** Guidance on code quality, debugging approaches, review checklists.
- **Inputs:** Linked repos (P4 integrations), project notes.
- **Outputs:** Suggestions in Project Hub; teaching moments → memory.
- **Escalation:** Never auto-push/merge code; advice only.

### 4.13 DSA Mentor

- **Responsibilities:** Problem selection by weak patterns; spaced revision scheduling; "100 problems → interview challenge" style ladders.
- **Inputs:** Skill tree (DSA), solved-problem log, company lists.
- **Outputs:** Daily/weekly problem quests, revision reminders.
- **Escalation:** Interview simulation → Interview Coach.

### 4.14 Interview Coach

- **Responsibilities:** Mock questions (behavioral + technical), feedback rubrics, readiness gates.
- **Inputs:** Resume, projects, DSA skills, company templates.
- **Outputs:** Mock sessions as quests; feedback memories; readiness verdicts.
- **Escalation:** Real interview dates → Scheduler Agent coordination.

### 4.15 Analytics Agent

- **Responsibilities:** Weekly digest ("Deep Work dropped for three days"), anomalies, trend explanations.
- **Inputs:** Event log aggregates (all pillars).
- **Outputs:** Weekly insight report event; chart annotations.
- **Escalation:** Data gap → ask to log, don't invent.

### 4.16 Decision Agent

- **Responsibilities:** Execute scorecard algorithm (FR-AI-006): options × signals × pillar weights → ranked recommendation with confidence + reasoning + "what would change my answer."
- **Inputs:** Question, profile weights, calendar, budget, energy, history, goals.
- **Outputs:** Decision record (saved to memory + optionally Story).
- **Escalation:** Low confidence (< threshold) → present options, recommend asking a human mentor.

### 4.17 Notification Agent

- **Responsibilities:** Single gate for all agent → user messages; rate limits (max N/day, quiet hours), dedupe, priority queue; anti-nag policy from Volume 1 §5.4.
- **Inputs:** Insights from all agents.
- **Outputs:** Toasts, bell inbox, dashboard cards.
- **Escalation:** Conflicting suggestions → route to CEO Agent.

### 4.18 Automation Agent (P4)

- **Responsibilities:** Evaluate Automation Center rules on events; execute actions idempotently; log firings.
- **Inputs:** Event firehose, rule definitions.
- **Outputs:** Rule side-effects (quests, insights, XP bonuses), `automation/fired`.
- **Escalation:** Rule error → disable rule + notify; never silent-loop.

### 4.19 Knowledge Graph Agent

- **Responsibilities:** Suggest entity links, detect orphan nodes, propose new edges from co-occurrence.
- **Inputs:** Graph, events linking entities, notes wikilinks.
- **Outputs:** Edge suggestions (user-confirmed or auto below threshold).
- **Escalation:** Ambiguous semantic link → suggest, don't write.

### 4.20 Vision/Story Agent (P4)

- **Responsibilities:** Draft Story of Yash chapters from milestone clusters; propose timeline events from achievements/projects.
- **Inputs:** Timeline, achievements, projects, reflections.
- **Outputs:** Chapter drafts for owner edit; `timeline/event-suggested`.
- **Escalation:** Personal/narrative content → always draft-for-approval, never publish.

---

## 5. Collaboration protocols

### 5.1 Priority stack (when agents conflict)

```
Safety/privacy  >  Health  >  CEO weekly plan  >  Career deadlines
>  project milestones  >  habits/streaks  >  learning suggestions  >  nice-to-have
```

Notification Agent enforces. CEO Agent arbitrates mid-stack disputes.

### 5.2 Handoff pattern

```
Agent A emits agent/handoff { to, contextEventIds, question }
Agent B resolves → emits agent/response { to A, answer, actions[] }
```

Bounded: max 3 hops; then escalate to user.

### 5.3 Suggestion vs auto-execution

| Class | Default | Examples |
|---|---|---|
| Read-only | Auto | Insights, digests, graph suggestions |
| Soft-write | Suggested (1-tap accept) | Quest drafts, calendar blocks, memory importance ≥ 2 |
| Hard-write | Never auto | Deleting data, spending coins, publishing Story, changing settings |

User can flip a class to "auto" per-agent in Settings (default off).

---

## 6. Orchestration runtime

```
Event Bus
   ├─▶ Insight Watchers (rules)  ──▶ Notification Agent ──▶ UI
   ├─▶ Automation Agent (P4 rules)
   └─▶ Scheduled jobs (cron-ish):
         daily    → Learning/Health/DSA nudges, reflection prompts
         weekly   → Analytics digest, CEO plan, Memory curation
         monthly  → Life stats, achievement sweep, graph hygiene
```

- Jobs run only when app is open (P3) or via background sync (P4+); missed jobs catch up once, never flood.
- Each agent run writes an `agent_run` record: agent, inputs summary, outputs, model (rules/llm), latency, cost.

---

## 7. Model strategy

| Tier | Provider | When |
|---|---|---|
| T0 Rules | RulesProvider (deterministic) | Always — baseline intelligence |
| T1 Local LLM | Ollama / llama.cpp | Owner opt-in, privacy-max |
| T2 Cloud LLM | OpenAI-compatible API | Owner opt-in, best quality |

Agent specs declare `model` minimum; orchestrator upgrades if available, degrades gracefully. **The product is fully usable at T0.**

---

## 8. Safety rails (hard)

1. Agents never claim memories that don't exist (cite IDs).
2. No medical/investment/legal directives — behavioral only.
3. Notification Agent hard-caps: insights ≤ 5/day default, quiet hours 23:00–07:00.
4. All agent writes visible in Memory Vault / activity log.
5. Kill switch: Settings → AI → disable all agents (app fully functional).
