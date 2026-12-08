# GrowthOS — Documentation Package Index

> **"A Digital Twin that evolves with me."**
>
> This package is the complete specification for GrowthOS — a personal Life Operating
> System. It is designed to be consumed by **human builders and AI engineering agents
> alike**. Read volumes in order for context; reference them during implementation.

---

## The Volumes

| Vol | File | Purpose | Status |
|-----|------|---------|--------|
| 0 | [00-INDEX.md](./00-INDEX.md) | This file — navigation & reading guide | ✅ v1.0 |
| 1 | [01-VISION.md](./01-VISION.md) | Product Bible: vision, philosophy, principles, success metrics | ✅ v1.0 |
| 2 | [02-PRD.md](./02-PRD.md) | Product Requirements: every module, every feature, FR IDs | ✅ v1.0 |
| 3 | [03-AGENT-ARCHITECTURE.md](./03-AGENT-ARCHITECTURE.md) | Multi-agent AI system: 20 agents, protocols, escalation | ✅ v1.0 |
| 4 | [04-TECHNICAL-ARCHITECTURE.md](./04-TECHNICAL-ARCHITECTURE.md) | Full technical architecture (frontend/backend/AI/deploy) | ✅ v1.0 |
| 5 | [05-UI-UX-SPEC.md](./05-UI-UX-SPEC.md) | UI/UX Bible: design tokens, screens, motion, themes | ✅ v1.0 |
| 6 | [06-PROMPT-LIBRARY.md](./06-PROMPT-LIBRARY.md) | AI prompt library: system prompts for every agent/mode | ✅ v1.0 |
| 7 | [07-ROADMAP.md](./07-ROADMAP.md) | Development roadmap: MVP → v5.0, phases, milestones | ✅ v1.0 |
| 8 | [08-DATA-MODEL.md](./08-DATA-MODEL.md) | Database schema & knowledge graph: all entities/relations | ✅ v1.0 |
| 9 | [09-INTEGRATIONS.md](./09-INTEGRATIONS.md) | Integration specs: GitHub, LeetCode, Google, Spotify… | ✅ v1.0 |
| 10 | [10-STORY-OF-YASH.md](./10-STORY-OF-YASH.md) | The autobiography module: chapters, timeline, memory seed | ✅ v1.0 |
| 12 | [12-AGENTIC-AI-OS.md](./12-AGENTIC-AI-OS.md) | **Section 14 — Agentic AI OS: CEO orchestrator, 25 agents, departments, autonomy policy** | ✅ v1.0 |
| M | [11-MASTER-DEVELOPMENT-PROMPT.md](./11-MASTER-DEVELOPMENT-PROMPT.md) | Master prompt for AI coding teams/agent swarms | ✅ v1.0 |
| — | [ARCHITECTURE.md](./ARCHITECTURE.md) | Phase 0 engineering blueprint (event bus, schemas, contracts) | ✅ v0.1 |
| — | [refs/](./refs/) | UI reference screenshots (4 Dribbble shots) | ✅ |

---

## How to read this package

**If you are an AI coding agent starting a build session:**
1. Read `11-MASTER-DEVELOPMENT-PROMPT.md` first — it defines your mission and working rules.
2. Read `01-VISION.md` for principles that override feature-level convenience.
3. Open the volume covering your current task (usually `02-PRD.md` + `04-TECHNICAL-ARCHITECTURE.md` + `08-DATA-MODEL.md`).
4. Never implement a feature that contradicts Volumes 1 or 4 without an amendment to this package.

**If you are Yash (the owner):**
- Volume 1 is your north star — challenge it only when life changes.
- Volume 7 is the build order. Volumes 2–6 are the "what".
- Volume 10 is personal — seed it whenever you're ready.

**If you are a reviewer/collaborator:**
- FR IDs look like `FR-QUEST-012`. Reference them in issues/PRs.
- Every phase exit criteria lives in Volume 7.

---

## Ground rules (apply to all volumes)

1. **Everything is connected** — no orphan features, no orphan data.
2. **Local-first** — the app works fully offline; sync is additive.
3. **Data outlives the app** — full export in open formats always available.
4. **Modular isolation** — modules communicate only via the event bus (see ARCHITECTURE.md §2–3).
5. **AI is rules-first** — LLM upgrades intelligence, never availability.
6. **Build in phases** — Volume 7's order is binding. No scope-jumping.

---

## Change log

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-12-08 | Initial 10-volume package + master prompt. UI direction locked from 4 references. |
| 1.1 | 2026-12-08 | **Section 14 added:** Volume 12 Agentic AI Operating System (owner directive). Master prompt mission rewritten — "AI company inside one application", CEO orchestrator + department agents. Vol 3 superseded by Vol 12 on org structure conflicts. |
