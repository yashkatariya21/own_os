# GrowthOS — Architecture Blueprint

> **"A Digital Twin that evolves with me."**
>
> Version 0.1 — Phase 0 deliverable
> Status: Awaiting owner approval
> Stack (locked): React + Vite + Tailwind · Local-first (IndexedDB) · Sync-ready data layer

---

## 0. What this document is

This is the **single source of truth** for every future build decision. If a PR, module, or AI feature contradicts this document, this document wins until it is amended.

It defines:

1. Design principles (non-negotiable)
2. The module map
3. The event bus (how modules talk)
4. Core data schemas
5. The widget/module plugin contract
6. The data layer + sync strategy
7. The AI Brain architecture
8. Gamification architecture
9. Security, privacy, extensibility
10. The 5-phase roadmap

---

## 1. Core Design Principles

These are laws. Every feature must pass them.

| # | Principle | Meaning in practice |
|---|---|---|
| P1 | **Everything is connected** | No orphan data. Every entity links to at least one other via relations or events. |
| P2 | **Nothing exists in isolation** | Modules never import each other's internals — they communicate only via the event bus and shared stores. |
| P3 | **Every action has meaning** | User actions emit events; events feed XP, analytics, and AI memory. |
| P4 | **Data creates intelligence** | Raw events → aggregates → patterns → insights. No insight without a data trail. |
| P5 | **Intelligence creates decisions** | The AI's job is recommendation, not decoration. |
| P6 | **The system adapts to the user** | No forced workflows. The user shapes modules, not vice versa. |
| P7 | **Every page is customizable** | Layout is data, not code. |
| P8 | **Every module is optional** | Enable / disable / hide / move / resize — all supported. |
| P9 | **Every metric contributes to growth** | If a number doesn't inform a decision, it doesn't ship. |
| P10 | **Jarvis meets RPG** | The experience feels like a living system with game soul. |
| P11 | **Data outlives the app** | Full export in open formats. The user can leave anytime with everything. |
| P12 | **Build for 10–20 years** | Schemas versioned. Migrations mandatory. No dead ends. |

---

## 2. Module Map

### 2.1 Top-level architecture

```
GrowthOS
│
├── Shell Layer
│   ├── App Shell (nav, layout, command palette, shortcuts)
│   ├── Theme Engine
│   ├── Widget Grid Engine
│   └── Router
│
├── Intelligence Layer
│   ├── Identity Engine (Digital DNA / Profile)
│   ├── AI Brain (coach, memory, decision engine)
│   ├── Knowledge Graph
│   └── Analytics Engine
│
├── Growth Layer
│   ├── Gamification Core (XP, levels, coins, titles)
│   ├── Skill Tree
│   ├── Achievement Engine
│   ├── Quest System (tasks, goals, streaks)
│   └── Habit Engine
│
├── Life Modules
│   ├── Dashboard (multi-dashboard)
│   ├── Career Hub
│   ├── Knowledge Hub
│   ├── Project Hub
│   ├── Journal
│   ├── Calendar
│   ├── Notes
│   ├── Finance
│   ├── Health
│   ├── Reflection Engine
│   ├── Story of Yash (timeline / autobiography)
│   └── Growth Corner (digital room)
│
├── Meta Modules
│   ├── Explorer (search / graph exploration)
│   ├── Memory Vault
│   ├── Social (future)
│   ├── Automation Center
│   ├── Settings
│   └── API Integrations
│
└── Platform Services
    ├── Event Bus
    ├── Data Layer (local-first + sync interface)
    ├── Plugin / Widget Runtime
    ├── Export / Import
    └── Search Index
```

### 2.2 Module dependency rules

```
Allowed direction:

  Life Modules ──emit──▶ Event Bus ──▶ Growth Layer
  Growth Layer ──emit──▶ Event Bus ──▶ Intelligence Layer
  Intelligence Layer ──emit──▶ Event Bus ──▶ Shell Layer (toasts, dashboard updates)

Forbidden:
  • Module A imports Module B's files
  • Module writes directly to another module's tables
  • Module bypasses the event bus for cross-module effects
```

**Rule:** Modules may *read* shared stores (profile, XP) but may only *write* their own domain data. All side effects go through events.

### 2.3 Module catalog (v1 → full)

| Module | Phase | Domain data it owns | Key events it emits |
|---|---|---|---|
| App Shell | 1 | layout prefs, shortcuts | `shell/command-palette-opened` |
| Dashboard | 1 | dashboard configs, widget placements | `dashboard/widget-moved` |
| Quests | 1 | quests, quest lists | `quest/completed`, `quest/created`, `quest/failed` |
| Habits | 1 | habits, check-ins, streaks | `habit/completed`, `habit/missed`, `streak/extended`, `streak/broken` |
| Journal | 1 | entries, moods | `journal/entry-created`, `journal/mood-logged` |
| Notes | 1 | notes, folders, links | `note/created`, `note/linked` |
| Theme Engine | 1 | themes, tokens | `theme/changed` |
| Gamification Core | 2 | xp ledger, levels, coins, titles | `xp/awarded`, `level/up`, `coin/changed` |
| Skill Tree | 2 | skills, skill edges, progress | `skill/leveled`, `skill/unlocked` |
| Achievement Engine | 2 | achievements, unlocks | `achievement/unlocked` |
| Career Hub | 3 | roadmaps, resume, applications | `career/milestone-reached` |
| Project Hub | 3 | projects, kanban, milestones | `project/created`, `project/milestone-completed` |
| Knowledge Hub | 3 | resources, courses, books | `learning/resource-completed` |
| Knowledge Graph | 3 | nodes, edges | `graph/node-linked` |
| Growth Corner | 3 | room items, focus, sprint | `focus/sprint-started` |
| Story of Yash | 3 | timeline events, chapters | `timeline/event-added` |
| Reflection Engine | 4 | reflections, reviews | `reflection/completed` |
| AI Brain | 4 | memories, insights, decisions | `insight/generated`, `decision/recommended` |
| Memory Vault | 4 | memories, searchable facts | `memory/recorded` |
| Finance | 4 | transactions, budgets | `finance/transaction-added` |
| Health | 4 | workouts, sleep, body metrics | `health/workout-logged` |
| Automation Center | 5 | rules, triggers, actions | `automation/fired` |
| Integrations | 5 | connections, sync state | `integration/synced` |
| Social | 5+ | connections, guilds | — |
| Explorer | 5 | saved queries, graph views | — |
| Settings | 1 | all user prefs | `settings/changed` |
| API / Extensibility | 5 | plugins, API keys, webhooks | `plugin/registered` |

---

## 3. Event Bus (the nervous system)

### 3.1 Design

- **Typed events** — every event has a namespaced name, a payload schema, and an emitter identity.
- **Synchronous dispatch in-process** — no network hop for local actions.
- **Replayable** — events are appended to an event log (see §3.3) so analytics and AI can reprocess history.
- **At-least-once delivery** to subscribers; subscribers must be idempotent.

### 3.2 Event envelope

```ts
interface GrowthEvent<T = unknown> {
  id: string;              // ULID
  type: string;            // "quest/completed"
  occurredAt: string;      // ISO-8601
  source: string;          // module id: "habits", "quests", ...
  actor: "user" | "system" | "ai";
  payload: T;
  causationId?: string;    // event that caused this one
  correlationId?: string;  // ties a chain together (e.g. one morning routine)
}
```

### 3.3 Event log

Every emitted event is also persisted to an append-only `events` table:

```
events(id, type, occurred_at, source, actor, payload_json, causation_id, correlation_id)
```

**Why:** Analytics, AI memory, automations, and debugging all read the same log. One truth.

### 3.4 Example flow (from your spec)

```
user completes "DSA — Arrays" in Knowledge Hub
  → emits learning/resource-completed
      → Skill Tree subscribes: adds progress to skill "DSA/Arrays"
          → emits skill/progressed (crossing threshold)
              → Gamification Core: awards XP
                  → emits xp/awarded
                      → Dashboard widget re-renders (XP bar)
                      → AI Brain: records memory, may emit insight
                      → Achievement Engine: checks unlock conditions
```

No module knew about any module two hops away. That is the point.

### 3.5 Subscription API (sketch)

```ts
bus.on("habit/completed", (e) => { ... });          // single
bus.onAny(({ type, payload }) => { ... });          // firehose (analytics, AI)
bus.emit("habit/completed", payload, { source: "habits" });
```

---

## 4. Core Data Schemas

All schemas are **versioned** (`schemaVersion`) and stored as JSON documents in IndexedDB (local-first). Relational-style indexes are maintained for query speed.

### 4.1 Identity — Digital DNA

```ts
interface Profile {
  schemaVersion: 1;
  identity: {
    name: string;
    age?: number;
    education?: { college: string; degree: string; graduationYear: number; semester: number };
    mission?: string;
    philosophy?: string;
    careerVision?: string;
    dreamCompanies?: string[];
    longTermVision?: string;
  };
  pillars: Pillar[];            // Engineer, Builder, Health, Learning, Creativity, Life, Wealth, Reflection
  goals: GoalRef[];             // links to goals/quests
  learningStyle: {
    modes: ("building" | "experimenting" | "visual" | "mindmaps" | "projects" | "examples" | "explaining" | "hands-on")[];
    notes?: string;
  };
  productivityStyle: {
    prefersBigMissions: boolean;      // true — no micro-tasking
    deepWorkPreference: "light" | "moderate" | "deep";
    dislikedPatterns: string[];       // e.g. "micromanagement", "100 tiny tasks"
  };
  preferences: Record<string, unknown>; // free-form, grows over time
}
```

### 4.2 Quests (tasks + goals unified)

```ts
type QuestDifficulty = "trivial" | "easy" | "medium" | "hard" | "epic" | "legendary";
type QuestCadence = "daily" | "weekly" | "monthly" | "one-off";
type QuestType = "main" | "side" | "daily" | "weekly" | "monthly" | "epic" | "legendary" | "life";

interface Quest {
  schemaVersion: 1;
  id: string;
  title: string;
  description?: string;
  type: QuestType;
  cadence?: QuestCadence;
  difficulty: QuestDifficulty;
  status: "open" | "in-progress" | "completed" | "failed" | "archived";
  dueAt?: string;
  scheduledFor?: string;
  pillar?: string;                 // life pillar tag
  projectId?: string;
  skillIds?: string[];             // skills this quest feeds
  xpReward: number;                // computed from difficulty, overridable
  penaltyXp?: number;              // for failed dailies/weeklies
  progress?: { current: number; target: number; unit?: string };
  streakProtected?: boolean;
  createdAt: string;
  completedAt?: string;
  tags: string[];
}
```

### 4.3 Habits

```ts
interface Habit {
  schemaVersion: 1;
  id: string;
  name: string;
  icon?: string;
  pillar?: string;
  cadence: "daily" | "weekly" | "custom";
  customRule?: { daysOfWeek: number[]; timesPerPeriod: number; period: "week" | "month" };
  difficulty: "easy" | "medium" | "hard";
  xpReward: number;
  penaltyOnMiss?: number;          // streak decay rules, not shame
  rewardCoins?: number;
  cue?: string;                    // Atomic Habits: make it obvious
  craving?: string;                // make it attractive
  response?: string;               // make it easy
  reward?: string;                 // make it satisfying
  startDate: string;
  archivedAt?: string;
}

interface HabitCheckIn {
  id: string;
  habitId: string;
  date: string;                    // YYYY-MM-DD (local)
  completedAt: string;
  note?: string;
}

interface StreakState {
  habitId: string;
  current: number;
  best: number;
  lastCheckInDate: string;
  frozenUntil?: string;            // streak freeze (gamified protection)
}
```

### 4.4 Skills & Skill Tree

```ts
interface Skill {
  schemaVersion: 1;
  id: string;                      // "dsa/arrays"
  name: string;
  parentId?: string;
  pillar?: string;
  level: number;                   // 0–100
  xp: number;
  status: "locked" | "available" | "in-progress" | "mastered";
  unlockCost?: number;             // skill points
  edges: string[];                 // prerequisite / related skill ids
  resources: ResourceRef[];
}

interface SkillTreeNode {
  skillId: string;
  graphPosition: { x: number; y: number };
  treeId: string;                  // e.g. "engineering", "ai", "fitness"
}
```

### 4.5 Journal & Reflections

```ts
interface JournalEntry {
  schemaVersion: 1;
  id: string;
  date: string;
  type: "morning" | "evening" | "free" | "weekly" | "monthly" | "quarterly" | "yearly" | "life-review";
  mood?: MoodLevel;                // 1–5 or emoji enum
  energy?: MoodLevel;
  title?: string;
  body: string;                    // Markdown
  gratitude?: string[];
  wins?: string[];
  lessons?: string[];
  tomorrowFocus?: string[];
  linkedQuestIds?: string[];
  linkedProjectIds?: string[];
  aiSummary?: string;              // filled by AI Brain (Phase 4)
  tags: string[];
}
```

### 4.6 Projects (mini workspaces)

```ts
interface Project {
  schemaVersion: 1;
  id: string;
  name: string;
  vision?: string;
  status: "idea" | "active" | "paused" | "shipped" | "archived";
  pillar?: string;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  sections: ProjectSection[];      // vision, requirements, research, design, architecture, tasks, bugs, retro...
  milestones: Milestone[];
  timeline: TimelineEvent[];
  startedAt?: string;
  shippedAt?: string;
  retro?: { whatWorked: string[]; whatFailed: string[]; lessons: string[] };
}

interface ProjectSection {
  id: string;
  kind: "vision" | "requirements" | "research" | "design" | "architecture" | "kanban" | "bugs" | "features" | "deployment" | "analytics" | "changelog" | "notes" | "retro";
  content?: string;                // markdown for text sections
  board?: KanbanBoard;             // for kanban kind
}
```

### 4.7 Memory & Timeline (AI substrate)

```ts
interface Memory {
  schemaVersion: 1;
  id: string;
  kind: "event" | "lesson" | "preference" | "person" | "milestone" | "failure" | "breakthrough" | "dream" | "value";
  title: string;
  body: string;
  occurredAt?: string;
  importance: 1 | 2 | 3;           // 3 = core memory
  sourceEventId?: string;
  embeddingsRef?: string;          // Phase 4: vector index key
  tags: string[];
}

interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  chapter?: string;                // "VIT Journey", "Placements", ...
  summary?: string;
  importance: 1 | 2 | 3;
  relatedIds: string[];            // quests, projects, memories, people
  media?: { kind: "image" | "file"; ref: string }[];
  impact?: string;                 // "Impact on future decisions"
}
```

### 4.8 Gamification ledger

```ts
interface XpLedgerEntry {
  id: string;
  occurredAt: string;
  amount: number;                  // signed
  reason: string;                  // "habit: gym", "quest: DSA 50"
  sourceEventId?: string;
  category?: string;               // pillar for radar charts
}

interface CharacterSheet {
  attributes: Record<AttributeKey, { xp: number; level: number; history: { date: string; level: number }[] }>;
  // AttributeKey: strength | discipline | knowledge | communication |
  //   fitness | leadership | creativity | finance | wisdom | confidence
}

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: "common" | "rare" | "epic" | "legendary";
  unlockedAt?: string;
  progress?: { current: number; target: number };
}
```

### 4.9 Dashboards & Widgets (layout as data)

```ts
interface Dashboard {
  id: string;
  name: string;                    // "Engineering", "Placement", "Fitness"...
  icon?: string;
  isDefault?: boolean;
  layout: WidgetInstance[];
}

interface WidgetInstance {
  id: string;
  widgetType: string;              // registered type id, see §5
  position: { x: number; y: number; w: number; h: number };  // grid units
  config: Record<string, unknown>; // widget-specific
  visible: boolean;
}
```

### 4.10 Notes (with backlinks)

```ts
interface Note {
  id: string;
  title: string;
  body: string;                    // Markdown with [[wikilinks]]
  folderId?: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  linksOut: string[];              // note ids referenced
  versionHistory: { at: string; body: string }[];  // capped
}
```

*(Finance, Health, Calendar, Integrations schemas follow the same pattern — defined when those phases open, same versioning rules.)*

---

## 5. Widget / Module Plugin Contract

### 5.1 Widget definition

Every dashboard widget is a registered component:

```ts
interface WidgetDefinition {
  type: string;                    // "habits.streak-grid", "xp.progress", "clock"
  name: string;
  category: "growth" | "career" | "health" | "finance" | "system" | "media";
  defaultSize: { w: number; h: number };
  minSize?: { w: number; h: number };
  configSchema?: JSONSchema;       // drives a generated settings form
  render: React.FC<{ config: unknown; instanceId: string }>;
  // Widgets READ stores and SUBSCRIBE to events.
  // Widgets MUST NOT write domain data directly.
}
```

### 5.2 Module definition (full pages)

```ts
interface ModuleDefinition {
  id: string;                      // "habits"
  name: string;
  route: string;                   // "/habits"
  navIcon: string;
  navOrder: number;
  ownedTables: string[];           // tables this module alone may write
  eventsEmitted: string[];
  eventsSubscribed: string[];
  settingsPage?: React.FC;
  enabledByDefault: boolean;
}
```

### 5.3 Registration

```ts
registerWidget(def);
registerModule(def);
// Shell and Dashboard discover them at runtime → enable/disable/hide works without recompilation.
```

### 5.4 Third-party plugins (Phase 5)

Same contracts, loaded from a manifest:

```json
{
  "id": "plugin.spotify",
  "name": "Spotify Now Playing",
  "version": "1.0.0",
  "widgets": ["spotify.now-playing"],
  "permissions": ["read:integrations.spotify"]
}
```

Permission-gated. Plugins get event-bus access only for their granted events.

---

## 6. Data Layer + Sync Strategy

### 6.1 Principles

- **Local-first:** the app is fully usable offline; IndexedDB is the primary store.
- **Repository pattern:** modules never touch IndexedDB directly — they use repositories.
- **Sync-ready:** every record has `id`, `updatedAt`, `deletedAt?` (soft delete), so a future sync engine is additive, not a rewrite.

### 6.2 Interface (designed now, implemented Phase 1)

```ts
interface Repository<T> {
  get(id: string): Promise<T | undefined>;
  query(filter: QueryFilter): Promise<T[]>;
  put(record: T): Promise<T>;          // upsert
  patch(id: string, partial: Partial<T>): Promise<T>;
  softDelete(id: string): Promise<void>;
  // Sync hooks (no-ops in v1):
  changesSince(cursor: string): Promise<ChangeSet>;
  pull(remote: ChangeSet): Promise<void>;
}
```

### 6.3 Change data capture (the sync seam)

Every write goes through the repository, which appends to a `change_log`:

```
change_log(id, table, record_id, op, at, data_json, synced_at NULL)
```

Phase 5 sync engine = "drain `change_log` where `synced_at IS NULL` → push; pull remote changes → apply with conflict rule."

**Conflict rule (default):** last-writer-wins on scalar fields; append-merge on arrays (event log, ledger). Documented, replaceable per table later.

### 6.4 Export / import (P11 — non-negotiable)

- **Full export:** single JSON bundle (`growthos-export-YYYY-MM-DD.json`) — all tables + event log.
- **Selective export:** per module (e.g. all Journal entries as Markdown).
- **Import:** versioned migration pipeline; never destroys existing data without explicit confirm.
- Formats: JSON (canonical), Markdown (notes/journal), CSV (tabular analytics).

### 6.5 Search

- Phase 1: lightweight inverted index over notes/quests/journal (client-side).
- Phase 4: + vector search over memories for semantic recall ("what did I learn about interviews?").

---

## 7. AI Brain Architecture

### 7.1 Layers

```
┌─────────────────────────────────────────────────────┐
│  Interaction Layer                                   │
│  mentor / coach / teacher / PM / analyst / friend    │
├─────────────────────────────────────────────────────┤
│  Reasoning Layer                                     │
│  insights · decision engine · recommendations        │
├─────────────────────────────────────────────────────┤
│  Memory Layer                                        │
│  Digital DNA · Memory Vault · event summaries ·      │
│  preferences · lessons learned · timeline            │
├─────────────────────────────────────────────────────┤
│  Data Substrate                                      │
│  event log · aggregates · embeddings (Phase 4)       │
└─────────────────────────────────────────────────────┘
```

### 7.2 Strategy: rules first, LLM pluggable

| Capability | Phase 1–3 (no key needed) | Phase 4 (with LLM key) |
|---|---|---|
| Streak/progress nudges | Rule: "habit missed N days" | Same rule, natural-language polish |
| "Deep Work dropped 3 days" | Aggregate query over events | LLM phrasing + context |
| Decision support | Scorecard: goals, deadlines, budget, energy, past behavior → weighted ranking | LLM reads scorecard + memory, explains tradeoffs |
| Memory recall | Tag + full-text search | Embeddings + retrieval |
| Journal prompts | Templates by time of day | Personalized from recent memories |

**Provider interface:**

```ts
interface ModelProvider {
  complete(prompt: ModelPrompt): Promise<string>;
  embed(text: string): Promise<number[]>;
}
// Implementations: RulesProvider (default), OpenAIProvider, LocalProvider (Ollama etc.)
```

The app must be **fully useful with `RulesProvider` only**. LLM upgrades intelligence, never availability.

### 7.3 Proactive insights (push, not just pull)

Insights are generated by **watchers** — background subscribers to the event bus:

```ts
insightWatchers: {
  id: "streak.at-risk",
  subscribesTo: ["habit/missed", "habit/completed"],
  evaluate(): Insight | null,   // e.g. "Gym streak at risk — 1 day left"
}
```

Insights stored in `insights` table → surfaced in Dashboard widget, AI chat, and (Phase 4) gentle notifications. Rate-limited; never nagging (P6).

### 7.4 Decision Engine scorecard

For any decision question ("Should I go to Bangalore?"):

1. Extract options
2. Gather signals: active goals, deadlines, calendar load, budget (if Finance enabled), energy (Health/Journal), recent behavior (event log), long-term vision (Profile)
3. Score each option against pillars (weighted by user's stated priorities)
4. Return: recommendation + confidence + reasoning + "what would change my answer"

All scores explainable — no black box.

### 7.5 AI relationship modes

The system prompt / response style switches by context:

| Mode | Trigger |
|---|---|
| Mentor | Career/long-term questions |
| Coach | Streaks, discipline, missed commitments |
| Teacher | Learning/notes/knowledge hub |
| Project Manager | Inside Project Hub |
| Analyst | Review/retros/analytics |
| Friend | Journal/reflection contexts |

Challenge respectfully. Celebrate milestones. Recover from setbacks without overbearing. **Configurable intensity** in Settings (encouraging ↔ strict).

---

## 8. Gamification Architecture

### 8.1 Core loop

```
Action → Event → XP/Coins awarded (ledger) → Level/Attribute updates
       → Skill progress → Achievement checks → AI memory
```

### 8.2 XP rules (data, not code)

XP rules are **configurable rows**, not hardcoded:

```ts
interface XpRule {
  id: string;
  eventType: string;           // "habit/completed"
  match?: Record<string, unknown>; // { difficulty: "hard" }
  baseXp: number;
  multipliers?: { streakBonus?: number; timeOfDay?: string }[];
  pillar?: string;             // routes XP to attribute category
  enabled: boolean;
}
```

Users can add custom XP rules (Extensibility ✓).

### 8.3 Difficulty → reward table (default)

| Difficulty | XP | Coins |
|---|---|---|
| Trivial | 5 | 1 |
| Easy | 10 | 2 |
| Medium | 25 | 5 |
| Hard | 50 | 10 |
| Epic | 120 | 25 |
| Legendary | 300 | 60 |

Habits: easy 10 / medium 20 / hard 40, ×streak multiplier (capped).

### 8.4 Quests, not tasks

Quest cadence, failure, streak protection, rewards — all from §4.2. Daily/weekly failures cost small XP (configurable), never shame-based copy.

### 8.5 Character attributes

Ten attributes (§4.8). XP routed by pillar → attribute. Each attribute: level curve, history graph, milestone titles ("Discipline Adept", "Knowledge Warden"…).

### 8.6 Achievement engine

```ts
interface AchievementDef {
  id: string;
  condition: (stats: AggregateStats, events: GrowthEvent[]) => boolean;
  // or declarative:
  rule?: { type: "count" | "streak" | "threshold"; event: string; target: number };
}
```

Declarative rules cover 80%; code conditions for the exotic ones. Checked async after each relevant event (batched).

### 8.7 Future-ready (do not build yet, leave seams)

Season pass, daily rewards, mystery boxes, guilds, boss battles — all fit as new `EventType`s + achievement/quest types. **No schema changes required** (P12).

---

## 9. Customization Engine

### 9.1 Levels of customization (v1 → v5)

| Level | Capability | Phase |
|---|---|---|
| L1 | Move/resize widgets, show/hide, pin favorites | 1 |
| L2 | Multiple named dashboards, save layouts | 1–2 |
| L3 | Theme engine: colors, fonts, density; theme packs | 1 (hooks) → 2 (UI) |
| L4 | Custom nav order, hide modules, custom fields | 3 |
| L5 | Custom workflows, automations, custom XP rules, plugins | 5 |

### 9.2 Theme engine

Design tokens (CSS variables) — every color/space/radius is a token. Theme = token map. User themes stored as data. *(Visual direction pending owner references — themes are data, so swapping direction later is cheap.)*

### 9.3 Command palette (Raycast-style)

Global ⌘K: search entities, navigate modules, run actions ("Log gym", "Start focus", "New journal"). Action registry fed by module definitions.

---

## 10. Technical Architecture

### 10.1 Stack (locked)

| Layer | Choice | Why |
|---|---|---|
| Build | Vite | Fast, simple, portfolio-friendly |
| UI | React 18 + TypeScript | Ecosystem for drag/dashboards/charts |
| Styling | Tailwind + CSS variable tokens | Speed + themable |
| State | Zustand (or Redux Toolkit — decide at scaffold) | Store-per-module matches module isolation |
| Grid | react-grid-layout (or equivalent) | Drag/resize dashboards |
| DB | IndexedDB via idb wrapper | Local-first |
| Search | MiniSearch (Phase 1) → + vector store (Phase 4) | Client-side, no server |
| Charts | Recharts or visx | Analytics engine |
| Testing | Vitest + Testing Library | Event bus and repositories must be tested |

### 10.2 Folder structure (proposed)

```
growthos/
├── docs/ARCHITECTURE.md          ← this document lives here
├── src/
│   ├── shell/                    # App shell, nav, palette, router
│   ├── platform/
│   │   ├── event-bus/
│   │   ├── data/                 # IndexedDB, repositories, change_log, export
│   │   ├── search/
│   │   └── plugin-runtime/
│   ├── modules/
│   │   ├── dashboard/
│   │   ├── quests/
│   │   ├── habits/
│   │   ├── journal/
│   │   ├── notes/
│   │   └── ...                   # one folder per module, never cross-import
│   ├── growth/                   # xp, skills, achievements (Phase 2)
│   ├── intelligence/             # AI brain (Phase 4)
│   ├── widgets/                  # built-in widget components
│   ├── theme/                    # tokens, themes
│   └── shared/                   # truly generic utils (dates, ids, md) — no domain logic
└── tests/
```

**Enforcement:** ESLint rule `no-restricted-imports` — `modules/A` cannot import from `modules/B`. CI fails on violation.

### 10.3 Event-driven page updates

Pages subscribe to bus events for live updates (e.g. Dashboard XP widget on `xp/awarded`). No prop-drilling across modules.

### 10.4 Keyboard-centric & accessibility

- Global shortcuts + command palette from Phase 1
- Focus rings, ARIA on all interactive widgets
- Reduced-motion respected
- Mobile-first responsive; power-user density on desktop

### 10.5 Performance budgets

- First interactive < 2s on mid-range hardware (local data)
- Event dispatch < 1ms typical
- Search results < 100ms for 10k notes
- Widget grid: virtualize if > 40 widgets/dashboard

---

## 11. Integrations (Phase 5 — seams now)

```ts
interface IntegrationAdapter {
  id: string;                      // "github"
  auth: "oauth" | "api-key" | "rss" | "webhook";
  sync(): Promise<IntegrationDelta>;
  widgets: string[];               // widgets it provides
  eventsEmitted: string[];         // "integration/github/commit"
}
```

Phase 1 only defines this interface + a `connections` table. Adapters (GitHub, LeetCode, Google Calendar, Spotify, …) ship in Phase 5. Public-API-only adapters (weather, some coding profiles) can land earlier if trivial.

**Never in URL/query/logs:** tokens, personal content. Secrets in OS keychain-backed storage (or extension storage), not localStorage.

---

## 12. Privacy & Ownership

- **Default: everything stays on device.** No telemetry unless explicitly enabled later.
- **Export always available** (Settings → Data → Export full bundle).
- **Delete = delete:** soft-delete for undo window; purge command hard-deletes + compacts.
- **AI memory is user-visible:** Memory Vault lists everything the AI "knows"; edit/delete any memory.
- **No dark patterns:** disabling gamification entirely must be possible (hide XP, keep functionality).

---

## 13. Roadmap (locked phases)

### Phase 0 — Blueprint ✅ (this document)
- Architecture, schemas, event bus design, plugin contract, roadmap
- **Exit criteria:** owner approval

### Phase 1 — Foundation
- App shell: nav, routing, ⌘K command palette, shortcuts
- Theme engine hooks (visual direction pending references)
- Data layer: IndexedDB, repositories, change_log, export/import
- Event bus (typed, logged)
- Modules: **Dashboard (multi, widget grid), Quests, Habits, Journal, Notes, Settings**
- Widget set: XP placeholder, habit grid, quick note, clock, mood, quest list, countdown
- **Exit criteria:** daily-driver usable offline; export/restore works; module isolation lint rule green

### Phase 2 — Growth Engine
- XP ledger, levels, coins, titles, character sheet (10 attributes)
- Skill trees (per pillar) with graph view
- Achievement engine + first 30 achievements
- Quest difficulty/rewards/penalties/streak protection UI
- Daily rewards / streak freeze (light)
- Analytics v1 (productivity, habits, XP)
- **Exit criteria:** completing anything feels like an RPG; stats tell a growth story

### Phase 3 — Career & Story
- Project Hub mini-workspaces (sections, kanban, milestones, retro)
- Career Hub (roadmap, resume bullets, applications)
- Knowledge Hub (courses/books/resources) + Knowledge Graph v1
- Growth Corner module (posters, quotes, focus, sprint)
- Story of Yash timeline + chapters
- Notes backlinks + graph explorer v1
- **Exit criteria:** placement/building workflow fully supported inside GrowthOS

### Phase 4 — AI Brain
- Memory Vault + Digital DNA deepening
- RulesProvider insights (proactive watchers)
- LLM provider slot (OpenAI/local) + chat with mentor/coach/… modes
- Decision Engine scorecard
- Reflection templates + life review
- Finance + Health modules (data feeds for AI)
- Embeddings + semantic search
- **Exit criteria:** system gives at least one genuinely useful proactive insight per week of use

### Phase 5 — Ecosystem
- Multi-theme studio + theme packs
- Automations (trigger → conditions → actions)
- Integration adapters (GitHub, LeetCode, Google, Spotify, …)
- Plugin runtime + widget marketplace (local registry first)
- API access (read/write with scoped keys)
- Social/guild seams
- **Exit criteria:** third-party widget can be added without core changes

---

## 14. Open questions (for owner)

1. **Visual references** — you said you'll provide them; theme work waits.
2. **State library:** Zustand (lighter) vs Redux Toolkit (more boilerplate, more structure)? *My lean: Zustand.*
3. **Name of default dashboard** and which widgets are your personal top-5 for Phase 1?
4. **Story of Yash & personal history** — do you want to seed real timeline entries during Phase 1, or start empty and grow organically?
5. **Language:** UI in English throughout? (Assumed yes.)

---

## 15. Definition of done (global)

Every phase ships with:

- [ ] Schemas versioned + migration path
- [ ] Full export/import tested
- [ ] Module isolation lint passing
- [ ] Event log coverage for new domain actions
- [ ] Keyboard reachable + basic a11y pass
- [ ] This blueprint updated in the same PR

---

*Amendments to this document require an explicit version bump (0.1 → 0.2) and a note in the changelog. GrowthOS architecture v0.1 — awaiting approval to begin Phase 1.*
