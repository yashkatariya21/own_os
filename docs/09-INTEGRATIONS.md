# Volume 9 — Integrations

> GrowthOS · v1.0
> Adapter specs for connecting GrowthOS to the outside world. Interfaces ship in
> Phase 1 (`FR-INT-001`); adapters land in Phase 5 (public-API-only ones may slip earlier).

---

## 1. Adapter contract (normative)

```ts
interface IntegrationAdapter {
  id: string;                         // "github"
  name: string;
  auth: "oauth" | "api-key" | "rss" | "webhook" | "public-api";
  scopes?: string[];                  // oauth scopes requested
  sync(): Promise<IntegrationDelta>;  // pull-only unless noted
  widgets: string[];                  // contributed widget types
  eventsEmitted: string[];            // "integration/github/push"
  settingsSchema?: JSONSchema;        // username, repo filter, etc.
  health(): Promise<{ ok: boolean; message?: string }>;
}

interface IntegrationDelta {
  since?: string;
  items: { table: string; records: Record<string, unknown>[] }[];
  cursor: string;
}
```

**Rules:** secrets never in URLs/logs/localStorage (worker store or OS keychain at S2); every sync sets `connections.lastSyncedAt`; failures surface in Connections UI, never silent.

---

## 2. Adapter catalog

### 2.1 GitHub — `github` (auth: OAuth / PAT)

| Aspect | Spec |
|---|---|
| Pull | Repos, commits, PRs, stars, contribution activity (scoped) |
| Events | `integration/github/push`, `integration/github/pr-merged` |
| Widgets | Commit heatmap (year), repo card list, PR status |
| Feeds | Career Hub (evidence), Project Hub (repo link enrichment), XP bonus rules (optional) |
| Settings | Username, repos include/exclude, heatmap style |
| Phase | P4–P5 (PAT mode can ship P4 as manual key) |

### 2.2 LeetCode — `leetcode` (public profile API)

| Aspect | Spec |
|---|---|
| Pull | Solved counts by difficulty, contest rating, recent submissions |
| Events | `integration/leetcode/solved` (diff on sync) |
| Widgets | Solved ring (easy/med/hard), rating sparkline |
| Feeds | DSA skill progress, Career readiness, achievements ("200 solved") |
| Settings | Profile slug, sync cadence |
| Phase | P4 (no OAuth — public profile) |

### 2.3 Codeforces — `codeforces` (public API)

Same shape as LeetCode: rating, solved tags, contests. Feeds DSA skill tree + achievements.

### 2.4 Google Calendar — `gcal` (OAuth: `calendar.readonly` first)

| Aspect | Spec |
|---|---|
| Pull | Events 14d window both directions |
| Push (later) | Create focus blocks **only on user confirm** (suggest-only in P3) |
| Events | `integration/gcal/event-changed` |
| Widgets | Week strip enrichment (ref 1 pattern), free-slot finder |
| Feeds | Scheduler Agent overload detection |
| Phase | P5 (worker required for OAuth) |

### 2.5 Google Drive / Gmail — `gdrive`, `gmail` (OAuth)

- Drive: attach files to notes/projects (metadata + link; media fetch explicit).
- Gmail: **labels-only triage suggestions** (never send email in v1); extract interview invites → Career applications.
- Phase: P5, privacy review required; Gmail scope minimal (`gmail.readonly`).

### 2.6 Spotify — `spotify` (OAuth)

| Aspect | Spec |
|---|---|
| Pull | Now playing, top tracks, focus-playlist metadata |
| Events | `integration/spotify/session-ended` (optional focus correlation) |
| Widgets | Now Playing, "Deep Work playlist" launcher |
| Phase | P5 (P4 widget via manual auth ok) |

### 2.7 Strava / Health — `strava`, `health`

- Strava: OAuth, activities (run/ride) → Health workouts + Fitness attribute.
- Health: Apple/Google Health export CSV/manual import first-class; live sync later.
- Phase: P5; CSV import P4.

### 2.8 Weather — `weather` (public API, keyless or free key)

- Widget: ambient conditions; optional hydration/outdoor-workout nudge (rules).
- Phase: P4 (trivial).

### 2.9 RSS — `rss` (user feeds)

- Pull items → Knowledge Hub resources (auto-status planned).
- Phase: P4.

### 2.10 VS Code — `vscode` (local companion, future)

- Local extension writes coding sessions/events (focus time, repo touched) to a local endpoint.
- Feeds deep-work analytics + Project Hub activity.
- Phase: P5+ (design seam only earlier).

### 2.11 Jira/Trello — `jira`, `trello`

- Import boards → Project Hub kanban; one-way import first (P5).
- Phase: P5 (low priority).

### 2.12 LinkedIn — `linkedin` (API limited)

- Manual profile export import → Career Hub; automated analytics deferred (API constraints).
- Phase: P5 manual import.

### 2.13 YouTube playlists — `youtube` (API key)

- Playlist → Knowledge Hub resources with progress tracking (manual check-off or Data API).
- Phase: P5.

### 2.14 Notion / Obsidian importers — `notion-import`, `obsidian-import`

- One-time importers, not live sync: Markdown vault → Notes (wikilinks preserved); Notion export ZIP → Notes/projects.
- Phase: P4 (Obsidian), P5 (Notion).

### 2.15 AI providers — `openai`, `local-llm`

- Not "integrations" in the sync sense — ModelProvider config (Volume 4 §3).
- Settings UI: base URL, key, model; local = Ollama discovery.
- Phase: P4.

---

## 3. Connections UI

Settings → Connections:

```
[GitHub        Connected ● last sync 2h ago    Sync now  Disconnect]
[LeetCode      Connected ●                     Sync now  Disconnect]
[Google Cal    Connect ▸]  (explains scopes in plain language)
...
```

- Per-adapter status, last sync, error banner, manual "Sync now".
- Dashboard widget: "Sync health".

---

## 4. Event & widget contribution map

| Adapter | Key events | Widgets |
|---|---|---|
| github | push, pr-merged | heatmap, repo-list, pr-board |
| leetcode | solved | solved-ring, rating-spark |
| codeforces | solved, rating | rating-spark |
| gcal | event-changed | week-strip+, free-slots |
| spotify | session-ended | now-playing |
| strava | activity-added | weekly-volume |
| weather | conditions | weather-tile |
| rss | item-added | feed-reader |

All widgets obey Volume 5 tokens; adapters never render custom CSS beyond widget config.

---

## 5. Security checklist per adapter (ship gate)

- [ ] Scopes minimized & explained in UI
- [ ] Tokens stored per ADR-005/Volume 4 §5 (never localStorage/logs/URLs)
- [ ] Disconnect truly revokes (OAuth revoke endpoint when available)
- [ ] Rate-limit handling + backoff
- [ ] PII fields documented; telemetry off
- [ ] Manual sync + auto cadence both tested
- [ ] Failure does not block core app (degrades widget only)

---

## 6. Phasing summary

| Wave | Adapters |
|---|---|
| P4 early (public/simple) | LeetCode, Codeforces, Weather, RSS, Obsidian import, OpenAI/local |
| P5 core OAuth | GitHub, Google Calendar, Spotify, Strava |
| P5 secondary | Gmail, Drive, YouTube, Notion import, Trello/Jira import, LinkedIn import |
| Future | VS Code companion, Fitbit, Apple Health live |
