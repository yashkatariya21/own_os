# Volume 4 — Technical Architecture

> GrowthOS · v1.0
> Companion to [ARCHITECTURE.md](./ARCHITECTURE.md) (engineering blueprint: event bus,
> schemas, plugin contracts — **normative for code**). This volume adds the wider system
> view: runtime topology, backend evolution, AI runtime, auth, deployment, security.

---

## 1. Runtime topology

### 1.1 Phase 1–4 (local-first, no backend required)

```
Browser (React SPA)
├── Shell (rail, topbar, ⌘K, router)
├── Modules (isolated folders)
├── Platform
│   ├── Event Bus + append-only event log
│   ├── Repositories → IndexedDB (idb)
│   ├── change_log (sync seam, unused until sync ships)
│   ├── Search index (MiniSearch)
│   └── Export/Import pipeline
├── Intelligence (RulesProvider → optional ModelProvider)
└── UI state (Zustand stores, one per module)
```

- **100% offline-capable.** LLM calls only when configured; failures degrade to rules.
- **No secrets in localStorage:** LLM keys in IndexedDB with explicit user entry + wipe on demand (browser-local by nature; documented).

### 1.2 Phase 5+ (optional sync & remote integrations)

```
Client (as above)
   │  change_log drain (push/pull)
   ▼
Sync Service (optional, self-hostable)
├── Auth (passkey / OAuth)
├── Conflict store (LWW + array append-merge)
└── Blob store (media)

Integration Workers (server-side where OAuth requires)
├── GitHub / Google / Spotify / Strava adapters
└── Webhook ingress → signed events → client bus
```

**Rule:** Remote services are *accelerators*, never requirements. A user can run GrowthOS forever with zero cloud.

---

## 2. Frontend architecture

### 2.1 Stack

| Layer | Choice | Notes |
|---|---|---|
| Build | Vite | Env: `GROWTHOS_*` vars |
| UI | React 18 + TypeScript strict | No `any` in platform code |
| Styling | Tailwind + CSS variables (tokens) | Themes = variable maps (Volume 5) |
| State | Zustand (store per module) | Cross-module reads via selectors + bus |
| Grid | react-grid-layout (or gridstack) | Dashboards FR-DASH-002 |
| Charts | Recharts (P1), consider visx for custom | Analytics |
| Markdown | unified/remark pipeline | Notes, journal, exports |
| Icons | Lucide (or equivalent stroke set) | Volume 5 §3.4 |
| Testing | Vitest + Testing Library + Playwright (smoke) | |

### 2.2 Module isolation (enforced)

```
modules/<name>/
├── index.ts          # registerModule() only public entry
├── routes.tsx
├── store.ts          # Zustand — owns module state
├── repository.ts     # only this module writes its tables
├── events.ts         # emitted/subscribed lists (typed)
├── widgets/          # widgets this module contributes
└── __tests__/
```

ESLint: `no-restricted-imports` — `modules/X/**` cannot import `modules/Y/**`.
Shared code lives in `shared/**` (generic only) or `platform/**` (infrastructure).

### 2.3 Typing the bus

```ts
// platform/event-bus/types.ts
interface EventMap {
  "quest/completed": { questId: string; xp: number; pillar?: string };
  "habit/completed": { habitId: string; date: string; streak: number };
  "xp/awarded": { amount: number; reason: string; sourceEventId: string };
  // ...generated per module, reviewed in PR
}
bus.emit<K extends keyof EventMap>(type: K, payload: EventMap[K], meta: EmitMeta);
```

Event names are **namespaced `domain/verb`**. Payloads are versioned if evolved.

### 2.4 Data layer

- IndexedDB stores: one object store per table + `events` + `change_log` + `meta`.
- Repositories implement `Repository<T>` (ARCHITECTURE §6.2) with soft delete + `updatedAt`.
- Migrations: `meta.schemaVersion` + ordered migration functions; fixtures tested in CI.
- **Write path:** UI → store action → repository → change_log append → bus emit (side effects).

### 2.5 Search

- P1: MiniSearch over note/journal/quest/habit fields, incremental index updates on write events.
- P4: optional vector store (hnswlib-wasm or provider embeddings) for memories; hybrid ranking = BM25-ish + cosine.

---

## 3. AI runtime

### 3.1 Provider interface (normative)

```ts
interface ModelProvider {
  id: "rules" | "openai-compatible" | "local";
  complete(req: {
    system: string;              // from Volume 6 prompt library
    messages: Msg[];
    tools?: ToolDef[];           // function-calling when supported
    maxTokens?: number;
  }): Promise<{ text: string; toolCalls?: ToolCall[]; usage?: Usage }>;
  embed?(texts: string[]): Promise<number[][]>;
}
```

### 3.2 Prompt assembly

```
Volume 6 prompt (persona/role)
+ Digital DNA digest (profile, pillars, lessons — importance ≥ 2 memories)
+ Task context (mode, module, recent events N)
+ Retrieved memories (rules search or embeddings)
+ User message
```

Token budget: digest capped (~1.5k tokens), memories top-k by relevance/importance.

### 3.3 Agent runtime (Volume 3)

- Agents = functions: `(run: AgentRun) => AgentOutput`; scheduled jobs + bus watchers invoke them.
- `agent_run` persisted (inputs digest, outputs, provider, latency, tokens).
- Notification Agent is the only path to user-facing push from agents (rate-limited).

### 3.4 Determinism rules

- RulesProvider insights must be pure functions of stats — unit-tested golden cases.
- LLM outputs are **drafts** unless class = read-only insight polish.
- Decision Engine scorecard computed in code; LLM may only *narrate* the scorecard, never replace scores.

---

## 4. Backend evolution

| Stage | Backend | Purpose |
|---|---|---|
| S0 (P1–P4) | None | Local-first product |
| S1 (P5) | Sync service | Multi-device optional |
| S2 (P5) | Integration workers | OAuth callbacks, polling, webhooks |
| S3 (future) | Managed API | Mobile apps, shared guilds |

Sync protocol (S1):

1. Client pushes `change_log` rows where `synced_at IS NULL` with cursor token.
2. Server applies per-table conflict rules (LWW scalar; append arrays).
3. Client pulls server changes since cursor; applies idempotently.
4. Full export remains canonical recovery path.

Auth at S1: passkeys first (WebAuthn), OAuth for integration workers only.

---

## 5. Security & privacy

| Area | Control |
|---|---|
| Data at rest | IndexedDB (browser profile); device OS encryption is the boundary |
| Secrets | Never in URL/query/log; integration tokens only in S2 worker store |
| XSS | React defaults; sanitize Markdown render; no `dangerouslySetInnerHTML` without sanitizer |
| Plugins (P4) | Manifest permissions; sandboxed render where feasible; no arbitrary script from remote by default |
| Export files | User-owned; warn on sensitive share |
| Telemetry | Off by default, ever (unless explicitly added with consent) |
| AI | Kill switch; memory transparency; no exfiltration — LLM calls send only assembled prompt the user can inspect |

---

## 6. Deployment

### 6.1 Client (all phases)

- Static hosting (Vercel/Netlify/Cloudflare Pages/GitHub Pages) — SPA with SPA fallback.
- CI: typecheck → lint (incl. isolation rule) → unit tests → build → Playwright smoke.
- Version stamp + migration notice on schema bump.

### 6.2 Sync/integration services (P5)

- Containerized (Docker), deployable anywhere (Fly/Railway/VPS).
- Config via env; no vendor lock.
- Health endpoint; migration job on boot.

### 6.3 Environments

| Env | Purpose |
|---|---|
| local | Daily driver (owner) |
| preview | PR previews on static host |
| prod | Main branch deploy |

---

## 7. Quality gates (CI)

1. `tsc --noEmit` strict
2. ESLint incl. module isolation + no-floating-promises
3. Unit tests (platform ≥ 85% statements; modules covered on P0 flows)
4. Migration fixture tests
5. Export/import round-trip test
6. Bundle budget: initial JS ≤ 250KB gzip (P1; revisit per phase)
7. Playwright smoke: boot → login-free onboarding → create quest → check habit → export

---

## 8. Repository layout (canonical)

```
own_os/
├── README.md
├── docs/                     ← this package
├── src/
│   ├── shell/
│   ├── platform/             # bus, data, search, plugin-runtime, agents runtime
│   ├── modules/              # one folder per module (isolated)
│   ├── growth/               # gamification services (P2)
│   ├── intelligence/         # providers, prompts, scorecards (P4)
│   ├── widgets/              # built-in widget components
│   ├── theme/
│   └── shared/
├── tests/
├── migrations/
└── .github/workflows/ci.yml
```

---

## 9. Decision log (architecture decisions recorded here)

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Local-first IndexedDB + repository pattern | Accepted |
| ADR-002 | Append-only event log as single truth for analytics/AI | Accepted |
| ADR-003 | Rules-first AI with pluggable ModelProvider | Accepted |
| ADR-004 | Zustand store-per-module + bus for cross-module effects | Accepted |
| ADR-005 | Theme = data (gradient/accent tokens) proven by refs 1/4 | Accepted |
| ADR-006 | Optional sync via change_log cursor protocol | Accepted (design) |
| ADR-007 | Static SPA now; services only when P5 needs them | Accepted |
| ADR-008 | Module isolation enforced by lint, not convention | Accepted |

*New ADRs appended with number, date, status.*
