# Volume 2 — Product Requirements Document (PRD)

> GrowthOS · v1.0
> FR IDs are canonical: reference them in issues/PRs (`FR-QUEST-012`).
> Module details expand Volumes 4/5/8. When in conflict: Volume 1 (Vision) wins.

---

## 1. Feature priority legend

| Tag | Meaning |
|---|---|
| **P0** | Phase 1 — Foundation (ship first) |
| **P1** | Phase 2 — Growth Engine |
| **P2** | Phase 3 — Career & Story |
| **P3** | Phase 4 — AI Brain |
| **P4** | Phase 5 — Ecosystem |

---

## 2. Module requirements

### 2.1 App Shell (P0)

| ID | Requirement |
|---|---|
| FR-SHELL-001 | Left icon rail navigation with active state; collapsible |
| FR-SHELL-002 | Global ⌘K command palette: navigate, run actions, search entities |
| FR-SHELL-003 | Topbar: theme toggle, search trigger, notifications bell, avatar |
| FR-SHELL-004 | Keyboard shortcut map; user-viewable & remappable (P4) |
| FR-SHELL-005 | Enable/disable/hide modules from Settings without code changes |
| FR-SHELL-006 | Global toasts for events (XP award, achievement, insight) |
| FR-SHELL-007 | Offline indicator; app fully functional offline |
| FR-SHELL-008 | Responsive: desktop rail → tablet bottom bar → mobile single column |

### 2.2 Dashboard (P0)

| ID | Requirement |
|---|---|
| FR-DASH-001 | Unlimited named dashboards; one default |
| FR-DASH-002 | 12-column draggable, resizable widget grid (snap, no overlap) |
| FR-DASH-003 | Add/remove/duplicate widgets from widget registry |
| FR-DASH-004 | Save layout per dashboard; restore on any device (via export/sync later) |
| FR-DASH-005 | Widget config panel (per-widget settings via configSchema) |
| FR-DASH-006 | Preset dashboard templates (Engineering, Placement, Fitness, Finance, Life, Exam, Hackathon…) |
| FR-DASH-007 | Widgets live-update from event bus without page reload |
| FR-DASH-008 | P0 widget set: XP placeholder, habit grid, quest list, quick note, mood, clock, countdown, streak |

### 2.3 Quest System (P0)

| ID | Requirement |
|---|---|
| FR-QUEST-001 | Create quests with title, description, type (main/side/daily/weekly/monthly/epic/legendary/life) |
| FR-QUEST-002 | Difficulty: trivial→legendary; drives default XP/coins |
| FR-QUEST-003 | Status flow: open → in-progress → completed / failed / archived |
| FR-QUEST-004 | Due dates, optional schedule; overdue surfacing (not shaming) |
| FR-QUEST-005 | Progress counters (current/target) for multi-step quests |
| FR-QUEST-006 | Link quests to pillars, projects, skills |
| FR-QUEST-007 | Completion emits `quest/completed` → XP (P1), analytics, AI memory |
| FR-QUEST-008 | Failed recurring quests apply configurable XP penalty (P1) |
| FR-QUEST-009 | Views: list, board (kanban by status), calendar (P1) |
| FR-QUEST-010 | Search & filter (type, status, pillar, tag, date) |
| FR-QUEST-011 | Bulk complete/archive; keyboard navigation |
| FR-QUEST-012 | XP reward override per quest (custom rules respected) |

### 2.4 Habit Engine (P0)

| ID | Requirement |
|---|---|
| FR-HABIT-001 | Create habits: daily / weekly / custom cadence |
| FR-HABIT-002 | Difficulty tiers with XP/coin defaults; penalty-on-miss config |
| FR-HABIT-003 | Today view with date-strip selector (ref 2) and one-tap check-in |
| FR-HABIT-004 | Streaks: current, best, last check-in; auto-extend on check-in |
| FR-HABIT-005 | Streak freeze (consumable protection) — P1 |
| FR-HABIT-006 | Heatmap: monthly + yearly grids |
| FR-HABIT-007 | Stats: success rate, best streak, missed-day reasons (optional note) |
| FR-HABIT-008 | Atomic Habits fields: cue, craving, response, reward (optional) |
| FR-HABIT-009 | Miss emits `habit/missed` → streak logic, AI insight (no shame copy) |
| FR-HABIT-010 | Archive habit without deleting history |

### 2.5 Journal (P0)

| ID | Requirement |
|---|---|
| FR-JRN-001 | Entries with types: morning, evening, free, weekly, monthly, quarterly, yearly, life-review |
| FR-JRN-002 | Mood & energy selectors (1–5) |
| FR-JRN-003 | Structured templates: gratitude, wins, lessons, tomorrow focus |
| FR-JRN-004 | Markdown editor; tags; link to quests/projects |
| FR-JRN-005 | Calendar list of entries; search full-text |
| FR-JRN-006 | Entry create emits `journal/entry-created` → analytics, AI memory |
| FR-JRN-007 | (P3) AI summary field populated on demand |

### 2.6 Notes (P0)

| ID | Requirement |
|---|---|
| FR-NOTE-001 | Notes with folders, tags, pin |
| FR-NOTE-002 | Markdown + `[[wikilinks]]` with backlink panel |
| FR-NOTE-003 | Version history (capped ring, restore) |
| FR-NOTE-004 | Full-text search (instant) |
| FR-NOTE-005 | Export single note as Markdown |
| FR-NOTE-006 | Linked-entity detection (quest/project/skill mentions) |

### 2.7 Settings & Theme (P0 hooks, P1 studio)

| ID | Requirement |
|---|---|
| FR-SET-001 | Profile (Digital DNA) editor: identity, pillars, goals, learning & productivity style |
| FR-SET-002 | Module enable/disable list |
| FR-SET-003 | Theme switcher (built-in themes) — P0; full studio (custom gradient/accent) — P1 |
| FR-SET-004 | Data: full JSON export, selective export, import with preview |
| FR-SET-005 | Danger zone: soft-delete undo window; purge |
| FR-SET-006 | AI intensity (encouraging ↔ strict); insight opt-outs |
| FR-SET-007 | Units, week start, locale (English default) |

### 2.8 Gamification Core (P1)

| ID | Requirement |
|---|---|
| FR-GAME-001 | XP ledger (append-only) with source event links |
| FR-GAME-002 | Levels with curves; level-up celebration (motion per Volume 5 §6) |
| FR-GAME-003 | Coins; spendable shop (P1: cosmetics only — themes/trails) |
| FR-GAME-004 | Titles unlocked by milestones; equipable |
| FR-GAME-005 | XP rules as data (event, match filters, base, multipliers, pillar routing) |
| FR-GAME-006 | Character sheet: 10 attributes with XP, level, history graph |
| FR-GAME-007 | Daily login reward (streak-aware) — P1 light |
| FR-GAME-008 | Disable-gamification mode (hides XP/coins, keeps function) |

### 2.9 Skill Tree (P1)

| ID | Requirement |
|---|---|
| FR-SKILL-001 | Skills hierarchical per tree (Engineering, AI, Fitness, …) |
| FR-SKILL-002 | Graph view: nodes (level ring), edges (prerequisites), pan/zoom |
| FR-SKILL-003 | Unlock via skill points earned from XP milestones |
| FR-SKILL-004 | Progress fed by linked quests/learning events |
| FR-SKILL-005 | Mastered state; recommendations from AI (P3) |
| FR-SKILL-006 | Manual skill adjust; import skill packs (JSON) |

### 2.10 Achievement Engine (P1)

| ID | Requirement |
|---|---|
| FR-ACH-001 | Declarative achievement rules (count/streak/threshold on events) + code conditions |
| FR-ACH-002 | Unlock toast + badge collection page (rarity tiers) |
| FR-ACH-003 | Progress previews for locked achievements |
| FR-ACH-004 | ≥ 30 launch achievements across pillars |
| FR-ACH-005 | Achievements can grant titles/coins |

### 2.11 Analytics Engine (P1 core, grows P2–P4)

| ID | Requirement |
|---|---|
| FR-AN-001 | Dashboards of charts: productivity, habits, XP, mood, deep work |
| FR-AN-002 | Pillar radar (attribute distribution) |
| FR-AN-003 | Streak/consistency heatmaps across habits |
| FR-AN-004 | Time-based trends (7/30/90 day, custom) |
| FR-AN-005 | All aggregates computed from event log — no parallel truth |
| FR-AN-006 | Export chart data as CSV |

### 2.12 Project Hub (P2)

| ID | Requirement |
|---|---|
| FR-PROJ-001 | Projects as workspaces: vision, requirements, research, design, architecture |
| FR-PROJ-002 | Kanban section, bugs, features, changelog, notes, retro |
| FR-PROJ-003 | Milestones + timeline; percent complete |
| FR-PROJ-004 | Stack, repo/demo links; GitHub integration stub (real: P4) |
| FR-PROJ-005 | Ship action → portfolio progress event; retro template |
| FR-PROJ-006 | Project-scoped quests roll up to project progress |

### 2.13 Career Hub (P2)

| ID | Requirement |
|---|---|
| FR-CAR-001 | Placement roadmap with phases & progress |
| FR-CAR-002 | Applications tracker (company, round, status, feedback) |
| FR-CAR-003 | Resume bullets auto-drafted from shipped projects/achievements (accept/reject) |
| FR-CAR-004 | Interview prep checklist linked to DSA skills |
| FR-CAR-005 | Company shortlist (dream companies from Profile) |

### 2.14 Knowledge Hub & Graph (P2)

| ID | Requirement |
|---|---|
| FR-KNOW-001 | Resources: courses, books, papers, videos, podcasts (status: planned/reading/done) |
| FR-KNOW-002 | Completion events feed skills + XP |
| FR-KNOW-003 | Knowledge graph: nodes (concepts/resources/projects) + typed edges |
| FR-KNOW-004 | Graph explorer: pan/zoom, filter by pillar, click-through |
| FR-KNOW-005 | Suggested links (rule-based; AI-enhanced P3) |

### 2.15 Growth Corner (P2)

| ID | Requirement |
|---|---|
| FR-GC-001 | Digital room: posters, quotes, vision, mission, daily reminder |
| FR-GC-002 | Current focus + current sprint display |
| FR-GC-003 | Optional landing screen: "sitting at my study table" mode |
| FR-GC-004 | Items editable rich-cards; pin to dashboard |

### 2.16 Story of Yash (P2)

| ID | Requirement |
|---|---|
| FR-STORY-001 | Timeline events: date, title, chapter, summary, importance |
| FR-STORY-002 | Chapters group events; editorial chapter pages (Volume 5 §9) |
| FR-STORY-003 | Attach media refs; link related quests/projects/people/memories |
| FR-STORY-004 | "Impact on future decisions" field |
| FR-STORY-005 | Auto-suggest milestone events from system data (achievements, projects shipped) — P3 |

### 2.17 Reflection Engine (P3)

| ID | Requirement |
|---|---|
| FR-REFL-001 | Cadence prompts: morning/evening/weekly/monthly/quarterly/yearly/life review |
| FR-REFL-002 | Templates pre-filled with the week's stats (quests done, streaks, XP) |
| FR-REFL-003 | Completed reflections stored as journal type + feed AI memory |

### 2.18 AI Brain (P3)

| ID | Requirement |
|---|---|
| FR-AI-001 | RulesProvider insights with zero configuration (streak at risk, progress dropped, goal idle) |
| FR-AI-002 | Insight cards: surface on dashboard + bell; dismiss/helpful feedback |
| FR-AI-003 | Chat with mode switching (mentor/coach/teacher/PM/analyst/friend) |
| FR-AI-004 | Memory Vault: list/edit/delete everything AI knows; searchable |
| FR-AI-005 | Digital DNA profile auto-updates from behavior (with user visibility) |
| FR-AI-006 | Decision Engine: options → scorecard vs pillars/goals/budget/energy → ranked rec + confidence + reasoning |
| FR-AI-007 | LLM provider slot (OpenAI-compatible + local); config in Settings |
| FR-AI-008 | Semantic search over memories (embeddings) |
| FR-AI-009 | Never invent memories; cite linked event/memory IDs in answers |

### 2.19 Finance (P3)

| ID | Requirement |
|---|---|
| FR-FIN-001 | Transactions (income/expense) with categories → Wealth pillar |
| FR-FIN-002 | Budgets per category; overrun warnings |
| FR-FIN-003 | Savings rate & runway metrics on dashboard |
| FR-FIN-004 | Export CSV; no bank logins (manual/file import only in v1) |

### 2.20 Health (P3)

| ID | Requirement |
|---|---|
| FR-HLT-001 | Workout log (type, duration, intensity) → Fitness attribute |
| FR-HLT-002 | Sleep & energy entries; correlation hints in analytics |
| FR-HLT-003 | Badminton/cycling/walking first-class types |
| FR-HLT-004 | Integration import (Strava/Health) deferred to P4 |

### 2.21 Calendar (P1 light, P4 full)

| ID | Requirement |
|---|---|
| FR-CAL-001 | Internal events & focus blocks; week view (ref 1 pattern) |
| FR-CAL-002 | Quest due dates render on calendar |
| FR-CAL-003 | Two-way Google Calendar sync — P4 (see Volume 9) |

### 2.22 Automation Center (P4)

| ID | Requirement |
|---|---|
| FR-AUTO-001 | Rules: trigger event → conditions → actions (create quest, award bonus, send insight, update widget) |
| FR-AUTO-002 | Template automations from Volume 2.23 examples |
| FR-AUTO-003 | Rule log (fired/failed); disable per rule |

### 2.23 Example automations (acceptance scenarios)

| Trigger | Action |
|---|---|
| `project/milestone-completed` | Suggest portfolio update quest |
| `learning/resource-completed` | Suggest related project quest |
| `habit/missed` ×3 (workout) | Reduce streak per rule + recommend lighter routine quest |
| Skill "DSA" reaches N problems | Unlock interview challenge quest |
| Hackathon date − 7 days | Auto-create preparation checklist quest |

### 2.24 Integrations (P4, interfaces earlier)

See Volume 9. Core FRs:

| ID | Requirement |
|---|---|
| FR-INT-001 | Adapter interface (auth, sync, widgets, events) |
| FR-INT-002 | Connections page: add/status/disconnect |
| FR-INT-003 | Secrets never in URLs/logs/localStorage |
| FR-INT-004 | Sync state + last-synced timestamps |

### 2.25 Explorer & Search (P1 light, grows)

| ID | Requirement |
|---|---|
| FR-EXP-001 | Global search across notes/quests/journal/habits (inverted index) |
| FR-EXP-002 | Saved queries; recent searches in ⌘K |
| FR-EXP-003 | Graph explorer shared with Knowledge Graph (FR-KNOW-004) |

### 2.26 API & Extensibility (P4)

| ID | Requirement |
|---|---|
| FR-API-001 | Local read/write API (typed client) for plugins |
| FR-API-002 | Scoped API keys (future remote) with permission grants |
| FR-API-003 | Plugin manifest: id, version, widgets, permissions |
| FR-API-004 | Custom XP rules, custom fields, custom dashboards (already P1/P4 split) |

---

## 3. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-001 | Offline-first; full functionality without network (LLM features gracefully degrade) |
| NFR-002 | Cold start < 2s; interaction response < 100ms (local ops) |
| NFR-003 | Full JSON export/restore; Markdown/CSV selective export |
| NFR-004 | WCAG 2.1 AA contrast; keyboard reachable; reduced motion |
| NFR-005 | Schema versioning + migrations for every release |
| NFR-006 | Module isolation enforced by lint (no cross-module imports) |
| NFR-007 | Event log append-only; subscribers idempotent |
| NFR-008 | No telemetry by default |
| NFR-009 | Mobile-first responsive + desktop power features |
| NFR-010 | Performance: 10k notes search < 100ms; 40+ widgets virtualized |

---

## 4. Out of scope (v1 → until phase says otherwise)

- Multi-user / social / guilds (P5+)
- Mobile native apps (responsive web first)
- Bank/credential aggregators
- Public marketplace for paid plugins
- Real-money economies (coins are cosmetic)

---

## 5. Acceptance overview per phase

Phase exit criteria live in Volume 7. Each FR ships with tests at the level appropriate: event emissions, repository round-trips, and UI interaction for P0 modules.
