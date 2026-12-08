// Central app state — hydrates from IndexedDB, writes through, emits bus events
import { create } from 'zustand';
import {
  getAll, put, del, loadEvents, exportAll, importAll,
} from '../platform/db';
import { bus } from '../platform/eventBus';
import { seedIfEmpty, uid, XP_RULES, ACHIEVEMENT_DEFS } from '../platform/seed';
import type {
  Quest, Habit, HabitCheckIn, StreakState, JournalEntry, Note,
  XpLedgerEntry, Achievement, Skill, TimelineEvent, Project, Memory,
  Insight, Dashboard, Profile, Settings, Decision, Pillar, QuestDifficulty,
} from '../platform/types';

// ── helpers ──────────────────────────────────────────────────
export const today = () => new Date().toISOString().slice(0, 10);
export const nowIso = () => new Date().toISOString();

export const LEVEL_XP = (lvl: number) => Math.floor(100 * Math.pow(lvl, 1.5));
export function levelFromXp(total: number): { level: number; into: number; need: number } {
  let level = 1;
  while (total >= LEVEL_XP(level + 1)) level++;
  const into = total - LEVEL_XP(level);
  const need = LEVEL_XP(level + 1) - LEVEL_XP(level);
  return { level, into, need };
}

const DIFF_XP: Record<QuestDifficulty, number> = {
  trivial: 5, easy: 10, medium: 25, hard: 50, epic: 120, legendary: 300,
};

const PILLAR_ATTR: Record<Pillar, string> = {
  engineer: 'knowledge', builder: 'creativity', health: 'fitness',
  learning: 'knowledge', creativity: 'creativity', life: 'confidence',
  wealth: 'finance', reflection: 'wisdom',
};

// ── store shape ──────────────────────────────────────────────
export interface AppState {
  hydrated: boolean;
  bootError: string | null;
  quests: Quest[];
  habits: Habit[];
  checkins: HabitCheckIn[];
  streaks: StreakState[];
  journal: JournalEntry[];
  notes: Note[];
  xp: XpLedgerEntry[];
  achievements: Achievement[];
  skills: Skill[];
  timeline: TimelineEvent[];
  projects: Project[];
  memories: Memory[];
  insights: Insight[];
  dashboards: Dashboard[];
  profile: Profile | null;
  settings: Settings | null;
  decisions: Decision[];
  toasts: { id: string; text: string; kind: 'xp' | 'achievement' | 'level' | 'info' }[];

  hydrate: () => Promise<void>;
  // quests
  addQuest: (q: Partial<Quest> & { title: string }) => Promise<void>;
  updateQuest: (id: string, patch: Partial<Quest>) => Promise<void>;
  completeQuest: (id: string) => Promise<void>;
  deleteQuest: (id: string) => Promise<void>;
  // habits
  addHabit: (h: Partial<Habit> & { name: string }) => Promise<void>;
  toggleCheckin: (habitId: string, date?: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  // journal
  addJournal: (e: Partial<JournalEntry>) => Promise<void>;
  deleteJournal: (id: string) => Promise<void>;
  // notes
  addNote: (n: Partial<Note>) => Promise<void>;
  updateNote: (id: string, patch: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  // growth
  awardXp: (amount: number, reason: string, category?: Pillar, sourceEventId?: string) => Promise<void>;
  // skills
  updateSkill: (id: string, patch: Partial<Skill>) => Promise<void>;
  // timeline
  addTimeline: (t: Partial<TimelineEvent>) => Promise<void>;
  deleteTimeline: (id: string) => Promise<void>;
  // projects
  addProject: (p: Partial<Project> & { name: string }) => Promise<void>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  // memory / insights
  addMemory: (m: Partial<Memory>) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  addInsight: (i: Partial<Insight>) => Promise<void>;
  markInsight: (id: string, helpful: boolean) => Promise<void>;
  dismissInsight: (id: string) => Promise<void>;
  // dashboards
  saveDashboard: (d: Dashboard) => Promise<void>;
  // profile / settings
  saveProfile: (p: Profile) => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
  // decisions
  addDecision: (d: Decision) => Promise<void>;
  // data
  exportData: () => Promise<string>;
  importData: (json: string) => Promise<{ ok: boolean; error?: string }>;
  // toasts
  toast: (text: string, kind?: 'xp' | 'achievement' | 'level' | 'info') => void;
  clearToasts: () => void;
}

export const useApp = create<AppState>((set, get) => ({
  hydrated: false,
  bootError: null,
  quests: [], habits: [], checkins: [], streaks: [],
  journal: [], notes: [], xp: [], achievements: [], skills: [],
  timeline: [], projects: [], memories: [], insights: [],
  dashboards: [], profile: null, settings: null, decisions: [],
  toasts: [],

  async hydrate() {
    if (get().hydrated) return;
    try {
      await seedIfEmpty();
      const [
        quests, habits, checkins, streaks, journal, notes, xp,
        achievements, skills, timeline, projects, memories, insights,
        dashboards, profile, settings, decisions,
      ] = await Promise.all([
        getAll<Quest>('quests'), getAll<Habit>('habits'),
        getAll<HabitCheckIn>('habit_checkins'), getAll<StreakState>('streaks'),
        getAll<JournalEntry>('journal_entries'), getAll<Note>('notes'),
        getAll<XpLedgerEntry>('xp_ledger'), getAll<Achievement>('achievements'),
        getAll<Skill>('skills'), getAll<TimelineEvent>('timeline_events'),
        getAll<Project>('projects'), getAll<Memory>('memories'),
        getAll<Insight>('insights'), getAll<Dashboard>('dashboards'),
        getAll<Profile>('profile'), getAll<Settings>('settings'),
        getAll<Decision>('decisions'),
      ]);
      const events = await loadEvents(2000);
      bus.hydrate(events);
      hydrateAchievementCounters(events);

      set({
        quests: quests.filter(q => !q.deletedAt),
        habits: habits.filter(h => !h.deletedAt),
        checkins, streaks,
        journal: journal.filter(j => !j.deletedAt),
        notes: notes.filter(n => !n.deletedAt),
        xp, achievements, skills,
        timeline: timeline.filter(t => !t.deletedAt),
        projects: projects.filter(p => !p.deletedAt),
        memories: memories.filter(m => !m.deletedAt),
        insights: insights.filter(i => !i.deletedAt),
        dashboards, profile: profile[0] ?? null, settings: settings[0] ?? null,
        decisions: decisions.filter(d => !d.deletedAt),
        hydrated: true,
      });
    } catch (err) {
      // Never trap the user on the boot screen — surface the error and enter the app
      console.error('[growthos] hydrate failed:', err);
      set({
        hydrated: true,
        bootError: err instanceof Error ? err.message : String(err),
      });
      get().toast('Storage issue on load — app started in reduced mode', 'info');
    }
  },

  // ── quests ───────────────────────────────────────────────
  async addQuest(q) {
    const quest: Quest = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      title: q.title, description: q.description, type: q.type ?? 'side',
      difficulty: q.difficulty ?? 'medium', status: q.status ?? 'open',
      dueAt: q.dueAt, pillar: q.pillar, projectId: q.projectId,
      skillIds: q.skillIds ?? [],
      xpReward: q.xpReward ?? DIFF_XP[q.difficulty ?? 'medium'],
      progress: q.progress, tags: q.tags ?? [],
    };
    await put('quests', quest);
    set((s) => ({ quests: [...s.quests, quest] }));
    bus.emit('quest/created', { questId: quest.id, title: quest.title }, { source: 'quests' });
  },

  async updateQuest(id, patch) {
    const q = get().quests.find((x) => x.id === id);
    if (!q) return;
    const next = { ...q, ...patch, updatedAt: nowIso() };
    await put('quests', next);
    set((s) => ({ quests: s.quests.map((x) => (x.id === id ? next : x)) }));
    bus.emit('quest/updated', { questId: id, patch }, { source: 'quests' });
  },

  async completeQuest(id) {
    const q = get().quests.find((x) => x.id === id);
    if (!q || q.status === 'completed') return;
    const next: Quest = { ...q, status: 'completed', completedAt: nowIso(), updatedAt: nowIso() };
    await put('quests', next);
    set((s) => ({ quests: s.quests.map((x) => (x.id === id ? next : x)) }));
    const evt = bus.emit('quest/completed', {
      questId: id, difficulty: q.difficulty, pillar: q.pillar, tags: q.tags,
    }, { source: 'quests' });
    await get().awardXp(q.xpReward, `quest: ${q.title}`, q.pillar, evt.id);
  },

  async deleteQuest(id) {
    await del('quests', id);
    set((s) => ({ quests: s.quests.filter((x) => x.id !== id) }));
    bus.emit('quest/deleted', { questId: id }, { source: 'quests' });
  },

  // ── habits ───────────────────────────────────────────────
  async addHabit(h) {
    const habit: Habit = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      name: h.name, icon: h.icon, pillar: h.pillar, cadence: h.cadence ?? 'daily',
      difficulty: h.difficulty ?? 'medium',
      xpReward: h.xpReward ?? (h.difficulty === 'easy' ? 10 : h.difficulty === 'hard' ? 40 : 20),
      cue: h.cue, startDate: h.startDate ?? today(),
    };
    await put('habits', habit);
    const streak: StreakState = { habitId: habit.id, current: 0, best: 0, lastCheckInDate: '' };
    await put('streaks', streak);
    set((s) => ({ habits: [...s.habits, habit], streaks: [...s.streaks, streak] }));
    bus.emit('habit/created', { habitId: habit.id, name: habit.name }, { source: 'habits' });
  },

  async toggleCheckin(habitId, date) {
    const d = date ?? today();
    const existing = get().checkins.find((c) => c.habitId === habitId && c.date === d);
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;

    if (existing) {
      await del('habit_checkins', existing.id);
      set((s) => ({ checkins: s.checkins.filter((c) => c.id !== existing.id) }));
      bus.emit('habit/unchecked', { habitId, date: d }, { source: 'habits' });
      return;
    }

    const checkin: HabitCheckIn = {
      id: uid(), habitId, date: d, completedAt: nowIso(),
    };
    await put('habit_checkins', checkin);

    // streak logic
    const streak = get().streaks.find((s) => s.habitId === habitId)
      ?? { habitId, current: 0, best: 0, lastCheckInDate: '' };
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let current = 1;
    let comeback = false;
    if (streak.lastCheckInDate === yesterday) current = streak.current + 1;
    else if (streak.lastCheckInDate === d) current = streak.current;
    else if (streak.lastCheckInDate && streak.lastCheckInDate !== d) comeback = streak.current > 0;
    const nextStreak: StreakState = {
      ...streak, current, best: Math.max(streak.best, current), lastCheckInDate: d,
    };
    await put('streaks', nextStreak);

    set((s) => ({
      checkins: [...s.checkins, checkin],
      streaks: s.streaks.map((x) => (x.habitId === habitId ? nextStreak : x)),
    }));

    const evt = bus.emit('habit/completed', {
      habitId, date: d, difficulty: habit.difficulty, streak: current, comeback,
    }, { source: 'habits' });
    if (current > 0) {
      bus.emit('streak/extended', { habitId, streak: current, comeback }, { source: 'habits' });
    }
    await get().awardXp(habit.xpReward, `habit: ${habit.name}`, habit.pillar, evt.id);
  },

  async deleteHabit(id) {
    await del('habits', id);
    set((s) => ({
      habits: s.habits.filter((x) => x.id !== id),
      streaks: s.streaks.filter((x) => x.habitId !== id),
      checkins: s.checkins.filter((x) => x.habitId !== id),
    }));
    bus.emit('habit/deleted', { habitId: id }, { source: 'habits' });
  },

  // ── journal ──────────────────────────────────────────────
  async addJournal(e) {
    const entry: JournalEntry = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      date: e.date ?? today(), type: e.type ?? 'free',
      mood: e.mood, energy: e.energy, title: e.title,
      body: e.body ?? '', gratitude: e.gratitude, wins: e.wins,
      lessons: e.lessons, tags: e.tags ?? [],
    };
    await put('journal_entries', entry);
    set((s) => ({ journal: [entry, ...s.journal] }));
    const evt = bus.emit('journal/entry-created', { entryId: entry.id, type: entry.type, mood: entry.mood }, { source: 'journal' });
    await get().awardXp(5, 'journal entry', 'reflection', evt.id);
  },

  async deleteJournal(id) {
    await del('journal_entries', id);
    set((s) => ({ journal: s.journal.filter((x) => x.id !== id) }));
  },

  // ── notes ────────────────────────────────────────────────
  async addNote(n) {
    const note: Note = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      title: n.title ?? 'Untitled', body: n.body ?? '',
      tags: n.tags ?? [], pinned: n.pinned ?? false, linksOut: n.linksOut ?? [],
    };
    await put('notes', note);
    set((s) => ({ notes: [note, ...s.notes] }));
    const evt = bus.emit('note/created', { noteId: note.id }, { source: 'notes' });
    await get().awardXp(3, 'note', 'learning', evt.id);
  },

  async updateNote(id, patch) {
    const n = get().notes.find((x) => x.id === id);
    if (!n) return;
    const next = { ...n, ...patch, updatedAt: nowIso() };
    await put('notes', next);
    set((s) => ({ notes: s.notes.map((x) => (x.id === id ? next : x)) }));
  },

  async deleteNote(id) {
    await del('notes', id);
    set((s) => ({ notes: s.notes.filter((x) => x.id !== id) }));
  },

  // ── XP / gamification ────────────────────────────────────
  async awardXp(amount, reason, category, sourceEventId) {
    if (amount <= 0) return;
    const st = get().settings;
    if (st && !st.gamificationEnabled) return;

    const entry: XpLedgerEntry = {
      id: uid(), occurredAt: nowIso(), amount, reason, sourceEventId, category,
    };
    await put('xp_ledger', entry);

    const prevTotal = get().xp.reduce((sum, x) => sum + x.amount, 0);
    const prevLevel = levelFromXp(prevTotal).level;
    const nextTotal = prevTotal + amount;
    const nextLevel = levelFromXp(nextTotal).level;

    set((s) => ({ xp: [...s.xp, entry] }));
    bus.emit('xp/awarded', { amount, reason, total: nextTotal }, { source: 'gamification' });

    get().toast(`+${amount} XP · ${reason}`, 'xp');

    if (nextLevel > prevLevel) {
      bus.emit('level/up', { level: nextLevel }, { source: 'gamification' });
      get().toast(`Level up! Level ${nextLevel}`, 'level');
      // update level achievements
      for (const def of ACHIEVEMENT_DEFS.filter((d) => d.event === 'level/up')) {
        if (nextLevel >= def.target) await unlockAchievement(def.defId);
      }
    }
    // xp achievements
    for (const def of ACHIEVEMENT_DEFS.filter((d) => d.event === 'xp/awarded')) {
      if (nextTotal >= def.target) await unlockAchievement(def.defId);
    }
  },

  // ── skills ───────────────────────────────────────────────
  async updateSkill(id, patch) {
    const s0 = get().skills.find((x) => x.id === id);
    if (!s0) return;
    const next = { ...s0, ...patch, updatedAt: nowIso() };
    await put('skills', next);
    set((s) => ({ skills: s.skills.map((x) => (x.id === id ? next : x)) }));
    bus.emit('skill/updated', { skillId: id, patch }, { source: 'skills' });
    // unlock children when mastered
    if (patch.status === 'mastered') {
      for (const child of get().skills.filter((sk) => sk.parentId === id && sk.status === 'locked')) {
        await get().updateSkill(child.id, { status: 'available' });
      }
    }
  },

  // ── timeline ─────────────────────────────────────────────
  async addTimeline(t) {
    const ev: TimelineEvent = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      date: t.date ?? today(), title: t.title ?? 'Milestone',
      chapter: t.chapter, summary: t.summary, importance: t.importance ?? 2,
      relatedIds: t.relatedIds ?? [], impact: t.impact,
    };
    await put('timeline_events', ev);
    set((s) => ({ timeline: [...s.timeline, ev].sort((a, b) => a.date.localeCompare(b.date)) }));
    bus.emit('timeline/event-added', { eventId: ev.id }, { source: 'story' });
  },

  async deleteTimeline(id) {
    await del('timeline_events', id);
    set((s) => ({ timeline: s.timeline.filter((x) => x.id !== id) }));
  },

  // ── projects ─────────────────────────────────────────────
  async addProject(p) {
    const proj: Project = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      name: p.name, vision: p.vision, status: p.status ?? 'idea',
      pillar: p.pillar, stack: p.stack ?? [], repoUrl: p.repoUrl,
      demoUrl: p.demoUrl, milestones: p.milestones ?? [], startedAt: nowIso(),
    };
    await put('projects', proj);
    set((s) => ({ projects: [...s.projects, proj] }));
    bus.emit('project/created', { projectId: proj.id, name: proj.name }, { source: 'projects' });
  },

  async updateProject(id, patch) {
    const p = get().projects.find((x) => x.id === id);
    if (!p) return;
    const next = { ...p, ...patch, updatedAt: nowIso() };
    if (patch.status === 'shipped' && !p.shippedAt) next.shippedAt = nowIso();
    await put('projects', next);
    set((s) => ({ projects: s.projects.map((x) => (x.id === id ? next : x)) }));
    if (patch.status === 'shipped' && p.status !== 'shipped') {
      const evt = bus.emit('project/shipped', { projectId: id, name: p.name }, { source: 'projects' });
      await get().awardXp(150, `shipped: ${p.name}`, 'builder', evt.id);
      await unlockAchievement('project-ship-1');
      const shipped = get().projects.filter((x) => x.status === 'shipped').length;
      if (shipped >= 3) await unlockAchievement('project-ship-3');
    }
    bus.emit('project/updated', { projectId: id }, { source: 'projects' });
  },

  async deleteProject(id) {
    await del('projects', id);
    set((s) => ({ projects: s.projects.filter((x) => x.id !== id) }));
  },

  // ── memory / insights ────────────────────────────────────
  async addMemory(m) {
    const mem: Memory = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      kind: m.kind ?? 'event', title: m.title ?? '', body: m.body ?? '',
      occurredAt: m.occurredAt, importance: m.importance ?? 1, tags: m.tags ?? [],
    };
    await put('memories', mem);
    set((s) => ({ memories: [mem, ...s.memories] }));
    bus.emit('memory/recorded', { memoryId: mem.id, kind: mem.kind }, { source: 'memory' });
  },

  async deleteMemory(id) {
    await del('memories', id);
    set((s) => ({ memories: s.memories.filter((x) => x.id !== id) }));
  },

  async addInsight(i) {
    // dedupe by kind+title
    if (get().insights.some((x) => x.kind === i.kind && x.title === i.title && !x.readAt)) return;
    const ins: Insight = {
      id: uid(), schemaVersion: 1, createdAt: nowIso(), updatedAt: nowIso(),
      kind: i.kind ?? 'info', title: i.title ?? '', body: i.body ?? '',
      severity: i.severity ?? 'info',
    };
    await put('insights', ins);
    set((s) => ({ insights: [ins, ...s.insights] }));
    bus.emit('insight/generated', { insightId: ins.id, kind: ins.kind }, { source: 'ai' });
  },

  async markInsight(id, helpful) {
    const i = get().insights.find((x) => x.id === id);
    if (!i) return;
    const next = { ...i, helpful, readAt: nowIso(), updatedAt: nowIso() };
    await put('insights', next);
    set((s) => ({ insights: s.insights.map((x) => (x.id === id ? next : x)) }));
    if (helpful) bus.emit('insight/read', { insightId: id }, { source: 'ai' });
  },

  async dismissInsight(id) {
    await del('insights', id);
    set((s) => ({ insights: s.insights.filter((x) => x.id !== id) }));
  },

  // ── dashboards ───────────────────────────────────────────
  async saveDashboard(d) {
    await put('dashboards', d);
    set((s) => ({
      dashboards: s.dashboards.some((x) => x.id === d.id)
        ? s.dashboards.map((x) => (x.id === d.id ? d : x))
        : [...s.dashboards, d],
    }));
    bus.emit('dashboard/saved', { dashboardId: d.id }, { source: 'dashboard' });
  },

  // ── profile / settings ───────────────────────────────────
  async saveProfile(p) {
    await put('profile', p);
    set({ profile: p });
    bus.emit('profile/updated', {}, { source: 'settings' });
  },

  async saveSettings(s0) {
    await put('settings', s0);
    set({ settings: s0 });
    bus.emit('settings/changed', { themeId: s0.themeId }, { source: 'settings' });
  },

  // ── decisions ────────────────────────────────────────────
  async addDecision(d) {
    await put('decisions', d);
    set((s) => ({ decisions: [d, ...s.decisions] }));
    bus.emit('decision/recorded', { decisionId: d.id }, { source: 'ai' });
  },

  // ── data ─────────────────────────────────────────────────
  async exportData() {
    return exportAll();
  },

  async importData(json) {
    const res = await importAll(json);
    if (res.ok) {
      set({ hydrated: false });
      await get().hydrate();
    }
    return res;
  },

  // ── toasts ───────────────────────────────────────────────
  toast(text, kind = 'info') {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts, { id, text, kind }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },
  clearToasts() { set({ toasts: [] }); },
}));

// ── achievement unlock helper ───────────────────────────────
export async function unlockAchievement(defId: string): Promise<void> {
  const state = useApp.getState();
  const ach = state.achievements.find((a) => a.defId === defId);
  if (!ach || ach.unlockedAt) return;
  const next = { ...ach, unlockedAt: nowIso(), updatedAt: nowIso() };
  await put('achievements', next);
  useApp.setState((s) => ({
    achievements: s.achievements.map((a) => (a.id === defId ? next : a)),
  }));
  bus.emit('achievement/unlocked', { defId, name: ach.name }, { source: 'achievements' });
  useApp.getState().toast(`${ach.icon} ${ach.name} unlocked!`, 'achievement');
}

// Achievement counter checks — subscribed once; counters rehydrate from persisted unlocks
let counters: Record<string, number> = {};
export function hydrateAchievementCounters(events: { type: string; payload: Record<string, unknown> }[]): void {
  counters = {};
  for (const e of events) {
    const defs = ACHIEVEMENT_DEFS.filter((d) => d.event === e.type);
    for (const def of defs) {
      const match = (def as { match?: Record<string, unknown> }).match;
      if (match) {
        let ok = true;
        for (const [k, v] of Object.entries(match)) {
          if ((e.payload as Record<string, unknown>)[k] !== v) { ok = false; break; }
        }
        if (!ok) continue;
      }
      if (e.type === 'streak/extended') {
        const streak = (e.payload as { streak?: number }).streak ?? 0;
        if (streak < def.target) continue;
      }
      counters[def.defId] = (counters[def.defId] ?? 0) + 1;
    }
  }
}
bus.onAny((e) => {
  const defs = ACHIEVEMENT_DEFS.filter((d) => d.event === e.type);
  if (!defs.length) return;
  for (const def of defs) {
    const match = (def as { match?: Record<string, unknown> }).match;
    if (match) {
      for (const [k, v] of Object.entries(match)) {
        if ((e.payload as Record<string, unknown>)[k] !== v) return;
      }
    }
    const key = `${def.defId}`;
    counters[key] = (counters[key] ?? 0) + 1;
    if (counters[key] >= def.target) void unlockAchievement(def.defId);
  }
  // streak achievements use payload.streak
  if (e.type === 'streak/extended') {
    const streak = (e.payload as { streak?: number }).streak ?? 0;
    for (const def of ACHIEVEMENT_DEFS.filter((d) => d.event === 'streak/extended')) {
      if (streak >= def.target) void unlockAchievement(def.defId);
    }
  }
});

export { XP_RULES, PILLAR_ATTR };
