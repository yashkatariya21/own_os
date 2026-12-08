# Volume 8 — Database & Knowledge Graph

> GrowthOS · v1.0
> Entity catalog + relationship graph. Field-level schemas for core tables live in
> [ARCHITECTURE.md §4](./ARCHITECTURE.md) (normative). This volume is the **map**:
> every entity, every relation, every property that matters for connections.
> Storage: IndexedDB object stores (one per table). All records: `id`, `schemaVersion`,
> `createdAt`, `updatedAt`, `deletedAt?`.

---

## 1. Entity catalog (master list)

### Identity & config
| Table | Purpose | Owner module |
|---|---|---|
| `profile` | Digital DNA (singleton) | Settings |
| `settings` | App prefs, theme, AI config | Settings |
| `themes` | Custom theme definitions | Settings |
| `dashboards` | Named dashboards + layouts | Dashboard |
| `widget_instances` | Widget placements/config | Dashboard |
| `modules_config` | Enable/disable/order | Settings |

### Activity (Phase 1)
| Table | Purpose | Owner module |
|---|---|---|
| `quests` | All quest types | Quests |
| `habits` | Habit definitions | Habits |
| `habit_checkins` | Daily check-ins | Habits |
| `streaks` | Streak state per habit | Habits |
| `journal_entries` | All reflections/journal | Journal |
| `notes` | Notes + backlinks | Notes |
| `note_versions` | Version ring | Notes |
| `calendar_events` | Internal events/blocks | Calendar |

### Growth (Phase 2)
| Table | Purpose | Owner module |
|---|---|---|
| `xp_ledger` | Append-only XP/coins | Gamification |
| `xp_rules` | Configurable reward rules | Gamification |
| `levels_config` | Curve definition | Gamification |
| `titles` | Unlockable titles | Gamification |
| `character_sheet` | 10 attributes + history | Gamification |
| `skills` | Skill nodes | Skill Tree |
| `skill_edges` | Prereq/related edges | Skill Tree |
| `skill_trees` | Tree containers | Skill Tree |
| `achievements` | Definitions + unlock state | Achievements |
| `skills_points_tx` | Earn/spend log | Skill Tree |

### Career & knowledge (Phase 3)
| Table | Purpose | Owner module |
|---|---|---|
| `projects` | Project workspaces | Project Hub |
| `project_sections` | Section content/boards | Project Hub |
| `milestones` | Project milestones | Project Hub |
| `kanban_cards` | Cards across boards | Project Hub |
| `career_roadmap` | Placement phases | Career Hub |
| `applications` | Company applications | Career Hub |
| `resources` | Courses/books/papers… | Knowledge Hub |
| `graph_nodes` | Knowledge graph entities | Knowledge Graph |
| `graph_edges` | Typed relations | Knowledge Graph |
| `growth_corner_items` | Room cards | Growth Corner |
| `timeline_events` | Story of Yash | Story |

### Intelligence (Phase 4)
| Table | Purpose | Owner module |
|---|---|---|
| `memories` | Memory Vault | AI Brain |
| `insights` | Generated insight cards | AI Brain |
| `decisions` | Decision records + scorecards | AI Brain |
| `agent_runs` | Audit of agent executions | AI Brain |
| `reflections` | Structured review outputs | Reflection |
| `transactions` | Finance entries | Finance |
| `budgets` | Category budgets | Finance |
| `workouts` | Health logs | Health |
| `sleep_logs` | Sleep/energy | Health |

### Platform
| Table | Purpose | Owner |
|---|---|---|
| `events` | Append-only event log | Platform |
| `change_log` | Sync seam | Platform |
| `search_docs` | Search index docs | Platform |
| `automations` | Rules | Automation (P4) |
| `connections` | Integration status | Integrations (P4) |
| `plugins` | Installed plugins | Plugin runtime (P4) |
| `meta` | schemaVersion, cursors | Platform |

---

## 2. Relationship graph (core)

```
Profile ──owns──▶ Pillars (embedded) ──tags──▶ * most entities

Quest ──completes──▶ Event ──feeds──▶ XpLedger ──routes──▶ Attribute (CharacterSheet)
Quest ──belongs──▶ Project
Quest ──progresses──▶ Skill ◀──learns── Resource
Quest ──belongs──▶ Pillar

Habit ──generates──▶ CheckIn ──extends──▶ Streak
Habit ──emits──▶ Event ──analyzed──▶ AnalyticsAggregate

JournalEntry ──mentions──▶ Quest/Project ──summarized──▶ Memory
Note ──[[links]]──▶ Note / Quest / Project / Skill
Note ──backlink──▶ Note

Project ──contains──▶ Milestone ──completes──▶ Event
Project ──ships──▶ TimelineEvent ──forms──▶ Chapter (Story of Yash)
Achievement ──unlocks from──▶ Event rules
Memory ──importance──▶ Profile lessons
Insight ──derived from──▶ Event aggregates
Decision ──scores against──▶ Pillars + Goals(Profile)
GraphEdge ──types──▶ {prereq, relates, requires, produces, explains, part-of}
```

### Edge types (knowledge graph)

| Type | Example |
|---|---|
| `prereq` | Arrays → Linked Lists |
| `relates` | DSA ↔ Interview Prep |
| `requires` | Interview → Resume |
| `produces` | Project Sentinel → Resume bullet |
| `explains` | Note "LRU" → Skill "Hash Maps" |
| `part-of` | Java Roadmap → CS Fundamentals |
| `person` | Mentors/friends linked to chapters |

---

## 3. Indexes (query performance)

| Table | Indexes |
|---|---|
| `events` | type, occurredAt, source, correlationId |
| `quests` | status, dueAt, pillar, projectId, type |
| `habit_checkins` | habitId+date (unique) |
| `journal_entries` | date, type |
| `notes` | updatedAt, folderId |
| `memories` | importance, kind, occurredAt |
| `xp_ledger` | occurredAt, category |
| `timeline_events` | date, chapter |
| `graph_edges` | sourceId, targetId, type |
| `change_log` | syncedAt (partial), table |

---

## 4. Aggregates (derived, rebuildable)

Aggregates are **never primary truth** — computed from `events`/ledgers, cacheable in `search_docs`-style cache rows, rebuildable via `recompute` job:

- `habit_stats` (per habit: rate, best, current)
- `xp_daily` (per day/category)
- `deepwork_weekly`
- `mood_energy_series`
- `pillar_radar` (attribute levels)
- `readiness_score` (Career)
- `projects_shipped_ratio`

---

## 5. Export schema (canonical bundle)

```json
{
  "format": "growthos-export",
  "version": 1,
  "exportedAt": "ISO-8601",
  "schemaVersions": { "quests": 1, "memories": 1, "...": 1 },
  "tables": { "profile": [...], "quests": [...], "...": [] },
  "events": [ /* optional full log */ ],
  "checksum": "sha256"
}
```

Import: validate format/version → run migrations → preview diff → confirm → upsert.

---

## 6. Migration policy

1. Every schema change bumps `schemaVersion` on affected tables.
2. Migration functions are pure, ordered, idempotent (`migrations/00X_*.ts`).
3. CI runs migrations against fixture exports (including a golden v0.1 export).
4. Minimum supported: previous major export version (documented per release).

---

## 7. Full-text & vector search model

| Layer | Store | P1/P4 |
|---|---|---|
| Keywords | MiniSearch docs mirrored from writes | P1 |
| Tags/graph | Direct index queries | P2 |
| Semantic (memories) | Embeddings vector index | P4 |

Search doc shape: `{ id, table, title, body, tags, updatedAt, boost }`.

---

## 8. Schema evolution examples

| Change | How |
|---|---|
| New quest field `streakProtected` | Bump quests v1→v2; migration defaults false |
| Split `notes.body` html→md | Migrate content; keep original in `note_versions` |
| New event `integration/synced` | Additive EventMap entry; no table change |
| Agent memory links | New join table; backfill from sourceEventId |

---

## 9. Data volume expectations (sanity)

| Table | 1-year estimate | 10-year estimate |
|---|---|---|
| events | 50k–200k | 1M–5M (prune payload bodies > 1y, keep metadata) |
| habit_checkins | ~20k | 200k |
| notes | 500–2k | 10k |
| memories | 300–1k | 5k |
| xp_ledger | 20k | 200k |

Mitigations: payload archival for old events, index rebuild jobs, export sharding by year (future).
