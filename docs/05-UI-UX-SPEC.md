# Volume 5 — UI/UX Specification (Design Bible)

> GrowthOS · v1.0
> Visual direction derived from 4 owner-provided references (see [refs/](./refs/)):
> 1. `ref1-ai-assistant.jpg` — ByteTown AI Assistant dashboard (blue)
> 2. `ref2-habits.png` — Daily Habits & Meditation app (playful mobile)
> 3. `ref3-laxing.png` — Laxing self-improvement site (editorial dark)
> 4. `ref4-visionai.jpg` — VisionAI dashboard (ember) — same layout as ref 1, different theme

---

## 1. Design language (one sentence)

**"Ambient glass dashboard"** — near-black rounded panels floating over a living gradient glow, giant data readouts, a persistent AI persona, with editorial typography moments and playful celebration energy borrowed from the mobile references.

---

## 2. What each reference contributes

| Ref | Contribution to GrowthOS |
|---|---|
| Ref 1 (blue AI dashboard) | **Core dashboard chrome**: left icon rail, top search/command bar, theme toggle, panel grid, status pills, dot-matrix viz, progress rings, Personal AI card with robot mascot, "Focus areas" silhouette card |
| Ref 4 (ember VisionAI) | **Proof of the theme engine**: identical layout, swapped ambient gradient + accent. GrowthOS themes = gradient + accent + glow, not just colors |
| Ref 2 (habits/meditation) | **Celebration & mobile energy**: date-strip selector, bold habit cards with checkbox circles, full-bleed color moments for achievements, mascot personality, black pill CTAs |
| Ref 3 (Laxing) | **Editorial moments**: oversized display typography for Story of Yash chapters, section numbers (`01`), vertical side labels, outline-text effects, neon accent photography |

**Synthesis rule:** Dashboard = refs 1/4 · Habits/achievements = ref 2 · Story/empty states/landing moments = ref 3.

---

## 3. Design tokens

All tokens are CSS variables. Themes remap them (see §7).

### 3.1 Color — base theme "Nebula" (from ref 1)

```css
:root {
  /* ambient backdrop */
  --bg-gradient-from: #0A2CE1;      /* deep electric blue */
  --bg-gradient-via:   #0B1662;     /* navy */
  --bg-gradient-to:    #020207;     /* near-black */

  /* surfaces (glass panels) */
  --surface-1: rgba(10, 14, 28, 0.72);   /* panel */
  --surface-2: rgba(18, 24, 44, 0.85);   /* nested card */
  --surface-3: rgba(255, 255, 255, 0.06);/* hover */
  --border:    rgba(255, 255, 255, 0.10);
  --border-strong: rgba(255, 255, 255, 0.18);

  /* text */
  --text-1: #FAFAFB;
  --text-2: #9DA7AF;
  --text-3: #525459;

  /* accents */
  --accent:        #0A2CE1;  /* primary actions, active nav */
  --accent-glow:   rgba(10, 44, 225, 0.45);
  --accent-2:      #4FA6AE;  /* teal — progress, positive */
  --success: #3DDC97;
  --warning: #FFC53D;
  --danger:  #FF5C5C;
  --xp:      #FFD66B;        /* XP/gold */
  --coin:    #C0C6FF;

  /* status pills (ref 1) */
  --pill-done-bg: rgba(61, 220, 151, 0.15);   --pill-done-fg: #3DDC97;
  --pill-progress-bg: rgba(10, 44, 225, 0.25);--pill-progress-fg: #8FA8FF;
  --pill-closed-bg: rgba(255, 92, 92, 0.15);  --pill-closed-fg: #FF8A8A;

  /* geometry */
  --radius-panel: 24px;
  --radius-card: 16px;
  --radius-pill: 999px;
  --rail-width: 72px;
  --topbar-height: 64px;
}
```

### 3.2 Typography

| Role | Font | Notes |
|---|---|---|
| Display (Story, empty states, marketing moments) | **Clash Display / Space Grotesk** (fallback: system-ui bold) | From ref 3 — huge, tight leading, 72–120px |
| UI headings & numbers | **Geist / Inter** | Giant numeric readouts (48–72px, tabular-nums) |
| Body | Inter / system-ui | 14–16px |
| Mono (data, IDs, code) | **JetBrains Mono / Geist Mono** | Metrics, event log, API |

Self-host or system-stack only (no runtime CDN dependency for core UI).

### 3.3 Spacing & depth

- Scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64
- Panel shadow: `0 24px 48px rgba(0,0,0,0.45)`
- Glass: `backdrop-filter: blur(20px)` on surface-1
- Ambient glow: 2–3 blurred radial blobs behind panel grid, colored by `--bg-gradient-from` (animatable slowly, ≤ 0.02 opacity units/sec)

### 3.4 Iconography

- Stroke icons, 1.5–2px, 20px default (Lucide-style)
- Active nav icon: filled circle chip with accent bg (ref 1 left rail)

---

## 4. Layout system

### 4.1 Desktop shell (primary, from refs 1/4)

```
┌──┬───────────────────────────────────────────────┐
│  │  [◐ theme]   [ ⌘K search............... ]  🔔 👤│  ← topbar
│r │───────────────────────────────────────────────│
│a │                                               │
│i │   ┌─────────────┐ ┌──────────┐ ┌───────────┐  │
│l │   │  widget     │ │ widget   │ │ widget    │  │  ← 12-col grid,
│  │   │  (calendar) │ │ (score)  │ │ (AI card) │  │    draggable
│7 │   └─────────────┘ └──────────┘ └───────────┘  │
│2 │   ┌────────────────────────┐ ┌─────────────┐  │
│px│   │        widget          │ │  widget     │  │
│  │   └────────────────────────┘ └─────────────┘  │
└──┴───────────────────────────────────────────────┘
```

- **Left rail:** 72px icon nav (Dashboard, Quests, Habits, Journal, Notes, Skills…), collapses to 56px; active item = accent chip.
- **Topbar:** theme toggle (moon/sun pill — ref 1), centered search (opens ⌘K palette), notifications, avatar.
- **Content:** fluid 12-column widget grid, min 320px panels, 24px gutters.
- **Ambient:** gradient glow behind everything; panels are glass over it.

### 4.2 Responsive

| Breakpoint | Behavior |
|---|---|
| ≥ 1440 | Full rail + 12-col |
| 1024–1439 | Rail auto-collapse, 8-col |
| 768–1023 | 6-col, rail → bottom bar |
| < 768 | Single column, mobile nav, ref-2-style cards, sticky primary CTA |

Mobile is **first-class** (refs 2 is mobile): date-strip, full-bleed celebration screens.

---

## 5. Core screen inventory

### 5.1 Dashboard (per-dashboard layouts, unlimited dashboards)

Widget patterns taken directly from refs 1/4:

| Widget | Pattern | Notes |
|---|---|---|
| Week calendar strip | Date headers, event chips (accent / white alternating) | Ref 1 |
| Max Score / XP | Giant number + dot-matrix 3×3 viz + 3D blob accent | Ref 1 "1208" |
| Main task ring | Circular progress (teal→amber gradient), % + label, CTA button | Ref 1 "240 Excellent" |
| AI persona card | Robot mascot, "Active goals NN↗", % goal completion, goal list with status pills | Ref 1 Personal AI |
| Focus areas card | Silhouette portrait on accent gradient + connected pill nodes | Ref 1 Focus areas |
| Habit grid | Ref-2 habit cards w/ icon, title, subtitle, check circle | Habits module |
| Date strip | Horizontal date selector, selected = black chip | Ref 2 |
| Quick note, mood, countdown, clock, weather, heatmap, streak, skill tree mini, music | Standard patterns | — |

### 5.2 Module pages

Common frame: topbar + rail + module content. Each module defines its own body but reuses:

- **Panel** (glass card), **Pill**, **Stat readout**, **Ring**, **Bars**, **List row**, **Empty state** (editorial display type + illustration + single CTA)

Key screens (full list with FR cross-refs in Volume 2):

- **Quests:** board (list/kanban), quest detail, difficulty badge, XP reward chip
- **Habits:** today strip, habit cards, streak flame, yearly heatmap, stats (best streak, success rate, monthly graph)
- **Journal:** entry editor (morning/evening templates), mood/energy selectors, entry list
- **Notes:** list + editor with [[backlinks]] panel
- **Skill Tree:** pannable node graph (edges = prerequisites), node = level ring + icon
- **Project Hub:** workspace with section tabs (Vision → … → Retro), kanban
- **Story of Yash:** chapter timeline, full-bleed chapter pages (ref 3 typography)
- **Analytics:** chart gallery, pillar radar, deep-work timeline
- **AI Brain:** chat with mode indicator (mentor/coach/…), insight cards, decision scorecard UI
- **Settings:** theme studio (live gradient/accent preview), module toggles, data export

### 5.3 Command palette (⌘K)

Centered modal, 560px, input + grouped results (Navigate / Actions / Recent / Entities). Keyboard-first: ↑↓ navigate, ⏎ open, ⌘↵ open-detail. Matches topbar search.

---

## 6. Motion & micro-interactions

| Moment | Motion | Timing |
|---|---|---|
| Panel entrance | Fade + 8px rise, staggered | 240ms ease-out, 40ms stagger |
| XP award | Number count-up + gold particle burst (ref-2 celebration energy) | 600ms |
| Level up | Full-screen color flash (theme accent) + mascot reaction | 1.2s, skippable |
| Streak extend | Flame scale-pulse | 300ms |
| Achievement unlock | Badge stamp + confetti (playful, ref 2) | 900ms |
| Ring progress | Smooth stroke-dashoffset | 800ms ease-out |
| Ambient gradient | Slow drift | continuous, subtle |
| Drag widget | Lift shadow + snap grid | 150ms |
| Page route | Crossfade, no slide circus | 150ms |

`prefers-reduced-motion`: all of the above → opacity-only or instant.

---

## 7. Theme engine

**A theme = ambient gradient + accent + glow + type tweaks.** (Proven by refs 1 vs 4.)

```ts
interface Theme {
  id: string;
  name: string;
  ambient: { from: string; via: string; to: string };
  accent: string;
  accent2: string;
  xp: string;
  radiusPanel?: number;
  fontDisplay?: string;
}
```

### Built-in themes (v2)

| Theme | Source |
|---|---|
| **Nebula** (default) | Ref 1 — electric blue |
| **Ember** | Ref 4 — orange/red |
| **Bloom** | Ref 2 — teal/purple/yellow playful |
| **Noir** | Ref 3 — editorial black + neon pink/cyan |
| **Zen** | Light, calm (accessibility + daylight) |

Users create custom themes (gradient picker + accent) — stored as data. Theme packs exportable as JSON.

---

## 8. Accessibility

- WCAG 2.1 AA: text contrast ≥ 4.5:1 on panels (verify `--text-2` on surface-1)
- All actions keyboard-reachable; focus ring visible (`2px solid accent-2`)
- ARIA labels on icon rail, rings (role="progressbar" + values), status pills
- Reduced motion respected (§6)
- Never color-only status: pills always carry text labels (done/in progress/closed)

---

## 9. Empty states (editorial, ref 3 style)

Every module's empty state:

1. Section number (`01`), huge display line ("QUESTS AWAITING"), one-sentence body, one primary CTA.
2. Optional outline-text treatment on the display line.
3. No clip-art. Prefer silhouette/gradient art consistent with ambient theme.

---

## 10. Mascot & AI persona

Ref 1/4 show a 3D robot in the AI card. GrowthOS AI persona ("the Twin"):

- Rendered as abstract 3D-ish robot/orb (CSS/SVG initially; asset swap allowed)
- Mood states: idle (slow breathe), thinking (pulse), celebrating (level-up anim)
- Appears in: AI card widget, AI Brain chat header, level-up moment
- Playful celebrations (ref 2) reuse the persona, not generic confetti alone

---

## 11. Do / Don't

**Do:** glass panels over ambient glow · giant tabular numbers · status pills · date strips · one mascot · editorial empty states · theme swaps that change the room's mood.

**Don't:** flat pure-black app without ambient · more than 3 accent colors per screen · shame copy · busy illustrations in data views · animations that delay input · hardcoding a single theme.
