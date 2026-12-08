# GrowthOS

> **"A Digital Twin that evolves with me."**

A highly scalable, AI-powered, modular, deeply customizable, gamified **Life Operating System** — not a productivity app, not a task manager: all of them, as modules of one system.

## Documentation package (start here)

📖 **[docs/00-INDEX.md](docs/00-INDEX.md)** — navigation through the full spec

| | Volume | File |
|---|---|---|
| 0 | Index & ground rules | [docs/00-INDEX.md](docs/00-INDEX.md) |
| 1 | Vision & Product Bible | [docs/01-VISION.md](docs/01-VISION.md) |
| 2 | PRD (FR IDs per feature) | [docs/02-PRD.md](docs/02-PRD.md) |
| 3 | Agent Architecture (20 agents) | [docs/03-AGENT-ARCHITECTURE.md](docs/03-AGENT-ARCHITECTURE.md) |
| 4 | Technical Architecture | [docs/04-TECHNICAL-ARCHITECTURE.md](docs/04-TECHNICAL-ARCHITECTURE.md) |
| 5 | UI/UX Specification | [docs/05-UI-UX-SPEC.md](docs/05-UI-UX-SPEC.md) |
| 6 | AI Prompt Library | [docs/06-PROMPT-LIBRARY.md](docs/06-PROMPT-LIBRARY.md) |
| 7 | Development Roadmap | [docs/07-ROADMAP.md](docs/07-ROADMAP.md) |
| 8 | Database & Knowledge Graph | [docs/08-DATA-MODEL.md](docs/08-DATA-MODEL.md) |
| 9 | Integrations | [docs/09-INTEGRATIONS.md](docs/09-INTEGRATIONS.md) |
| 10 | The Story of Yash | [docs/10-STORY-OF-YASH.md](docs/10-STORY-OF-YASH.md) |
| 12 | **Agentic AI OS (Section 14)** | [docs/12-AGENTIC-AI-OS.md](docs/12-AGENTIC-AI-OS.md) |
| M | **Master AI Development Prompt** | [docs/11-MASTER-DEVELOPMENT-PROMPT.md](docs/11-MASTER-DEVELOPMENT-PROMPT.md) |
| — | Engineering blueprint (event bus, schemas) | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| — | UI references | [docs/refs/](docs/refs/) |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production → dist/
npm run typecheck  # strict TS
```

**Phase 1–4 (client) is implemented:** event bus · IndexedDB · export/import · shell + ⌘K · 4 themes · Dashboard widgets · Quests · Habits (streaks + heatmap) · Journal · Notes (wikilinks) · Skill tree · Achievements · Analytics · Story of Yash · Projects · AI Brain (rules-first chat, insights, decision engine) · Growth Corner · Settings (Digital DNA, themes, data ownership).

## Stack (locked)

- **React 18 + TypeScript + Vite + Tailwind**
- **Local-first** (IndexedDB) with sync-ready change log
- **Event-sourced** platform layer (append-only event log)
- **Rules-first AI** with pluggable LLM providers

## Build order

Phase 0 (blueprint) ✅ → **Phase 1 Foundation** → 2 Growth Engine → 3 Career & Story → 4 AI Brain → 5 Ecosystem

Details: [docs/07-ROADMAP.md](docs/07-ROADMAP.md)

## For AI coding systems

Use [docs/11-MASTER-DEVELOPMENT-PROMPT.md](docs/11-MASTER-DEVELOPMENT-PROMPT.md) as the entry point. It defines mission loop, hard constraints, agent team composition, and the Phase 1 starter sequence.

---

*Spec v1.0 — 2026-12-08. Amendments only via docs/00 changelog.*
