# Volume 7 — Development Roadmap

> GrowthOS · v1.0
> Binding build order. Scope-jumping requires an amendment note in Volume 0 changelog.

---

## 0. Roadmap philosophy

- **Blueprint first** (done) → **Foundation** → engines → brain → ecosystem.
- Every phase has **exit criteria**; don't start the next phase until met (or consciously waived).
- The app is always **demoable and daily-usable** at the end of each phase.
- Portfolio narrative: each phase is a storyable milestone.

---

## Phase 0 — Blueprint ✅

**Deliverables:** 10-volume documentation package, Phase 0 architecture, UI refs captured.
**Exit criteria:** Owner approval. → *Met 2026-12-08 (pending final sign-off).*

---

## Phase 1 — Foundation (MVP) — target: first usable month

### Scope

| Area | Items |
|---|---|
| Scaffold | Vite + React + TS + Tailwind, folder structure, ESLint module-isolation rule, CI (lint+test) |
| Platform | Event bus (typed, logged), IndexedDB + repositories + change_log, export/import, search v1 |
| Shell | Rail nav, topbar, ⌘K palette, routing, toasts, offline indicator |
| Theme | Token system, Nebula + Ember themes, toggle (studio later) |
| Modules | Dashboard (grid, 8 widgets), Quests, Habits, Journal, Notes, Settings/Profile |
| Motion | Entrance animations, XP placeholder count-up (real XP in P2) |

### Exit criteria

- [ ] Daily-driver: log habits, quests, journal, notes offline
- [ ] Full export → wipe → restore round-trip passes test
- [ ] Module isolation lint enforced in CI
- [ ] Event log captures all P0 actions
- [ ] Keyboard-only path through core flows
- [ ] Lighthouse a11y ≥ 90; cold start < 2s

### Not in Phase 1

XP real logic, skill tree, achievements, analytics charts, AI chat, integrations, calendar sync, finance/health, drag marketplace beyond grid basics.

---

## Phase 2 — Growth Engine — target: +1 month

### Scope

- XP ledger + rules-as-data, levels, coins, titles, level-up celebration
- Character sheet (10 attributes + graphs)
- Skill trees (graph view, unlocks, points)
- Achievement engine + ≥ 30 achievements
- Quest difficulty/reward/penalty UI; streak freeze; daily reward (light)
- Analytics v1 (productivity, habits, XP, pillar radar)
- Theme studio (custom gradient/accent), dashboard templates library
- Calendar (internal events, week view)

### Exit criteria

- [ ] Completing anything feels RPG-looped (XP → level → achievement)
- [ ] Skill tree visualizes DSA/engineering paths with real progress
- [ ] Analytics computed solely from event log
- [ ] ≥ 30 achievements unlockable; badge page complete

---

## Phase 3 — Career & Story — target: +6 weeks

### Scope

- Project Hub workspaces (sections, kanban, milestones, retro)
- Career Hub (roadmap, applications, resume bullets)
- Knowledge Hub + Knowledge Graph v1 + explorer
- Growth Corner module
- Story of Yash timeline + chapters
- Notes backlinks UI, graph view
- Reflection engine (cadences + templates)

### Exit criteria

- [ ] Placement workflow runs end-to-end inside GrowthOS
- [ ] One real project (GrowthOS itself!) managed in Project Hub
- [ ] Story has seeded chapters from Profile history
- [ ] Graph shows connected DSA → interview → project nodes

---

## Phase 4 — AI Brain — target: +6–8 weeks

### Scope

- Insight watchers (rules) + Notification Agent + insight cards
- AI chat (mode switching) with RulesProvider baseline
- LLM provider slot (OpenAI-compatible + local); settings
- Memory Vault UI + Memory Agent curation
- Digital DNA auto-updates
- Decision Engine scorecard
- Finance + Health modules
- Embeddings + semantic memory search (if LLM tier active)
- Vision/Story Agent drafts

### Exit criteria

- [ ] ≥ 1 genuinely useful proactive insight per week of normal use
- [ ] Decision scorecard produces explainable recommendations
- [ ] Memory Vault fully transparent/editable; kill switch works
- [ ] App fully useful with AI disabled (rules-only path tested)

---

## Phase 5 — Ecosystem — target: continuous

### Scope

- Integration adapters (GitHub, LeetCode, Codeforces, Google Calendar, Spotify, Strava, weather, RSS) — Volume 9
- Automation Center + Automation Agent
- Plugin runtime + widget registry marketplace (local first)
- API access (scoped keys), custom XP rules UI
- Multi-theme packs sharing, advanced nav customization
- Sync engine over change_log (cloud optional)
- Social/guild seams (design only until needed)

### Exit criteria

- [ ] ≥ 4 live integrations with sync status UI
- [ ] One automation template set functional
- [ ] Third-party widget loads via manifest without core changes
- [ ] Sync (if enabled) survives conflict drill; export still canonical

---

## 6. Cross-phase engineering standards

| Standard | Rule |
|---|---|
| Tests | Platform (bus, repos, migrations): high coverage; modules: interaction tests for P0 flows |
| Docs | Update volumes in the same PR as behavior changes |
| Migrations | Every schema bump ships with migration + fixture test |
| Perf budgets | Volume 5 / ARCHITECTURE §10.5 enforced at review |
| Accessibility | No merge of keyboard-breakage |
| FR trace | PR description cites FR IDs |

---

## 7. Technical debt policy

- **Track:** `DEBT-<area>-<n>` issues with cost-of-delay note.
- **Allow consciously:** UI polish slips, temporary localStorage flags.
- **Never allow:** schema dead-ends, cross-module imports, event-log gaps, export breakage.

---

## 8. Milestone narrative (portfolio story)

| Milestone | Story |
|---|---|
| M1 | "I designed a 10-volume spec before writing code" |
| M2 | "Offline-first life OS with event-sourced architecture" |
| M3 | "My life runs through an RPG engine I built" |
| M4 | "Career + story modules — the system knows my journey" |
| M5 | "Multi-agent AI coach with transparent memory" |
| M6 | "Ecosystem: integrations, automations, plugins" |

---

## 9. Suggested immediate next actions (post-approval)

1. Freeze Volume 1–5 v1.0 (amendments only via changelog).
2. Scaffold Phase 1 repo structure + CI.
3. Implement platform layer (event bus, repos, export) before any module UI.
4. Build Shell + Dashboard with 2 reference widgets (XP placeholder, habit grid) to validate the ambient-glass design.
5. Then Quests → Habits → Journal → Notes → Settings.
