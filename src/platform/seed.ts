// First-run seed — profile, XP rules, achievements, skills, story, dashboard
import { put, getAll, type TableName } from './db';
import { bus } from './eventBus';
import type {
  Profile, Settings, Dashboard, Skill, TimelineEvent, Achievement,
  XpLedgerEntry, Pillar,
} from './types';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const now = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);

export const XP_RULES = [
  { id: 'xp-quest-trivial', eventType: 'quest/completed', match: { difficulty: 'trivial' }, baseXp: 5, pillar: null },
  { id: 'xp-quest-easy', eventType: 'quest/completed', match: { difficulty: 'easy' }, baseXp: 10, pillar: null },
  { id: 'xp-quest-medium', eventType: 'quest/completed', match: { difficulty: 'medium' }, baseXp: 25, pillar: null },
  { id: 'xp-quest-hard', eventType: 'quest/completed', match: { difficulty: 'hard' }, baseXp: 50, pillar: null },
  { id: 'xp-quest-epic', eventType: 'quest/completed', match: { difficulty: 'epic' }, baseXp: 120, pillar: null },
  { id: 'xp-quest-legendary', eventType: 'quest/completed', match: { difficulty: 'legendary' }, baseXp: 300, pillar: null },
  { id: 'xp-habit-easy', eventType: 'habit/completed', match: { difficulty: 'easy' }, baseXp: 10, pillar: null },
  { id: 'xp-habit-medium', eventType: 'habit/completed', match: { difficulty: 'medium' }, baseXp: 20, pillar: null },
  { id: 'xp-habit-hard', eventType: 'habit/completed', match: { difficulty: 'hard' }, baseXp: 40, pillar: null },
  { id: 'xp-journal', eventType: 'journal/entry-created', match: {}, baseXp: 5, pillar: 'reflection' },
  { id: 'xp-note', eventType: 'note/created', match: {}, baseXp: 3, pillar: 'learning' },
  { id: 'xp-project-ship', eventType: 'project/shipped', match: {}, baseXp: 150, pillar: 'builder' },
];

export const ACHIEVEMENT_DEFS = [
  { defId: 'first-quest', name: 'First Blood', description: 'Complete your first quest', icon: '⚔️', rarity: 'common' as const, event: 'quest/completed', target: 1 },
  { defId: 'quest-10', name: 'Quest Runner', description: 'Complete 10 quests', icon: '🏃', rarity: 'common' as const, event: 'quest/completed', target: 10 },
  { defId: 'quest-50', name: 'Quest Slayer', description: 'Complete 50 quests', icon: '🗡️', rarity: 'rare' as const, event: 'quest/completed', target: 50 },
  { defId: 'quest-200', name: 'Legend of Growth', description: 'Complete 200 quests', icon: '👑', rarity: 'legendary' as const, event: 'quest/completed', target: 200 },
  { defId: 'habit-7', name: 'Week of Fire', description: '7-day streak on any habit', icon: '🔥', rarity: 'rare' as const, event: 'streak/extended', target: 7 },
  { defId: 'habit-30', name: 'Iron Month', description: '30-day streak on any habit', icon: '🛡️', rarity: 'epic' as const, event: 'streak/extended', target: 30 },
  { defId: 'habit-100', name: 'Centurion', description: '100-day streak on any habit', icon: '💯', rarity: 'legendary' as const, event: 'streak/extended', target: 100 },
  { defId: 'journal-7', name: 'Storyteller', description: 'Write 7 journal entries', icon: '📓', rarity: 'common' as const, event: 'journal/entry-created', target: 7 },
  { defId: 'journal-30', name: 'Chronicler', description: 'Write 30 journal entries', icon: '📖', rarity: 'rare' as const, event: 'journal/entry-created', target: 30 },
  { defId: 'note-10', name: 'Archivist', description: 'Create 10 notes', icon: '🗂️', rarity: 'common' as const, event: 'note/created', target: 10 },
  { defId: 'level-5', name: 'Rising', description: 'Reach level 5', icon: '⭐', rarity: 'common' as const, event: 'level/up', target: 5 },
  { defId: 'level-10', name: 'Ascendant', description: 'Reach level 10', icon: '🌟', rarity: 'rare' as const, event: 'level/up', target: 10 },
  { defId: 'level-25', name: 'Mythic', description: 'Reach level 25', icon: '✨', rarity: 'epic' as const, event: 'level/up', target: 25 },
  { defId: 'xp-1000', name: 'Thousand Paths', description: 'Earn 1000 XP', icon: '💎', rarity: 'rare' as const, event: 'xp/awarded', target: 1000 },
  { defId: 'xp-10000', name: 'Ten Thousand Hours', description: 'Earn 10,000 XP', icon: '🏆', rarity: 'legendary' as const, event: 'xp/awarded', target: 10000 },
  { defId: 'early-bird', name: 'Early Bird', description: 'Log a morning journal entry', icon: '🌅', rarity: 'common' as const, event: 'journal/entry-created', target: 1, match: { type: 'morning' } },
  { defId: 'night-owl', name: 'Night Owl', description: 'Log an evening journal entry', icon: '🌙', rarity: 'common' as const, event: 'journal/entry-created', target: 1, match: { type: 'evening' } },
  { defId: 'project-ship-1', name: 'Ship It', description: 'Ship your first project', icon: '🚀', rarity: 'rare' as const, event: 'project/shipped', target: 1 },
  { defId: 'project-ship-3', name: 'Serial Builder', description: 'Ship 3 projects', icon: '🏗️', rarity: 'epic' as const, event: 'project/shipped', target: 3 },
  { defId: 'story-5', name: 'Chapter One', description: 'Add 5 timeline events', icon: '📜', rarity: 'common' as const, event: 'timeline/event-added', target: 5 },
  { defId: 'insight-read', name: 'Self Aware', description: 'Read 10 AI insights', icon: '🧠', rarity: 'rare' as const, event: 'insight/read', target: 10 },
  { defId: 'streak-save', name: 'Comeback', description: 'Extend a streak after a missed day', icon: '💆', rarity: 'rare' as const, event: 'streak/extended', target: 1, match: { comeback: true } },
  { defId: 'weekly-review', name: 'Reflective', description: 'Complete a weekly reflection', icon: '🪞', rarity: 'common' as const, event: 'reflection/completed', target: 1 },
  { defId: 'deep-work-10', name: 'Deep Diver', description: 'Complete 10 deep-work quests', icon: '🤿', rarity: 'epic' as const, event: 'quest/completed', target: 10, match: { tag: 'deep-work' } },
];

const PILLARS: Pillar[] = ['engineer', 'builder', 'health', 'learning', 'creativity', 'life', 'wealth', 'reflection'];

function skill(id: string, treeId: string, name: string, parentId: string | undefined, pillar: Pillar, edges: string[] = []): Skill {
  return {
    id, treeId, parentId, name, pillar, level: 0, xp: 0,
    status: parentId ? 'locked' : 'available',
    edges, schemaVersion: 1, createdAt: now(), updatedAt: now(),
  };
}

export const SEED_SKILLS: Skill[] = [
  // DSA tree
  skill('dsa', 'engineering', 'DSA', undefined, 'engineer'),
  skill('dsa/arrays', 'engineering', 'Arrays', 'dsa', 'engineer', ['dsa']),
  skill('dsa/strings', 'engineering', 'Strings', 'dsa', 'engineer', ['dsa']),
  skill('dsa/linked-lists', 'engineering', 'Linked Lists', 'dsa', 'engineer', ['dsa/arrays']),
  skill('dsa/stacks-queues', 'engineering', 'Stacks & Queues', 'dsa', 'engineer', ['dsa/arrays']),
  skill('dsa/trees', 'engineering', 'Trees', 'dsa', 'engineer', ['dsa/linked-lists']),
  skill('dsa/graphs', 'engineering', 'Graphs', 'dsa', 'engineer', ['dsa/trees']),
  skill('dsa/dp', 'engineering', 'Dynamic Programming', 'dsa', 'engineer', ['dsa/graphs']),
  skill('dsa/advanced', 'engineering', 'Advanced DSA', 'dsa', 'engineer', ['dsa/dp']),
  // CS fundamentals
  skill('cs', 'engineering', 'CS Fundamentals', undefined, 'engineer'),
  skill('cs/os', 'engineering', 'Operating Systems', 'cs', 'engineer', ['cs']),
  skill('cs/dbms', 'engineering', 'DBMS', 'cs', 'engineer', ['cs']),
  skill('cs/cn', 'engineering', 'Computer Networks', 'cs', 'engineer', ['cs']),
  skill('cs/oop', 'engineering', 'OOP', 'cs', 'engineer', ['cs']),
  skill('cs/sd', 'engineering', 'System Design', 'cs', 'engineer', ['cs/dbms', 'cs/os']),
  // AI tree
  skill('ai', 'builder', 'AI & ML', undefined, 'builder'),
  skill('ai/python', 'builder', 'Python', 'ai', 'builder', ['ai']),
  skill('ai/ml', 'builder', 'Machine Learning', 'ai', 'builder', ['ai/python']),
  skill('ai/dl', 'builder', 'Deep Learning', 'ai', 'builder', ['ai/ml']),
  skill('ai/llm', 'builder', 'LLMs', 'ai', 'builder', ['ai/dl']),
  skill('ai/agents', 'builder', 'AI Agents', 'ai', 'builder', ['ai/llm']),
  skill('ai/rag', 'builder', 'RAG Systems', 'ai', 'builder', ['ai/llm']),
  // Health
  skill('fit', 'health', 'Fitness', undefined, 'health'),
  skill('fit/strength', 'health', 'Strength', 'fit', 'health', ['fit']),
  skill('fit/cardio', 'health', 'Cardio', 'fit', 'health', ['fit']),
  skill('fit/sleep', 'health', 'Sleep Hygiene', 'fit', 'health', ['fit']),
  // Career
  skill('career', 'career', 'Career', undefined, 'engineer'),
  skill('career/resume', 'career', 'Resume', 'career', 'engineer', ['career']),
  skill('career/interviews', 'career', 'Interviews', 'career', 'engineer', ['career/resume']),
  skill('career/system-design', 'career', 'System Design Interviews', 'career', 'engineer', ['cs/sd']),
  skill('career/behavioral', 'career', 'Behavioral', 'career', 'engineer', ['career']),
];

function tl(id: string, date: string, title: string, chapter: string, summary: string, importance: 1 | 2 | 3 = 2): TimelineEvent {
  return {
    id, date, title, chapter, summary, importance,
    relatedIds: [], schemaVersion: 1, createdAt: now(), updatedAt: now(),
  };
}

export const SEED_TIMELINE: TimelineEvent[] = [
  tl('t-vit', '2023-07-01', 'Started VIT', 'The VIT Chapter Begins', 'Began engineering at VIT — hostel life, new friends, and the start of the builder journey.'),
  tl('t-gravitas', '2023-10-01', 'First Gravitas Experience', 'Builder Origin', 'Stepped into large-scale event operations for the first time.'),
  tl('t-riviera', '2024-02-01', 'Riviera Nights', 'Builder Origin', 'Event management under pressure — teams, deadlines, growth.'),
  tl('t-codetitans', '2024-11-01', 'Won CODETITANS', 'Builder Origin', 'First major hackathon victory — proof that building wins.', 3),
  tl('t-brandguard', '2025-01-01', 'Built BrandGuard', 'Builder Origin', 'Shipped a real product end-to-end — first taste of shipping.', 3),
  tl('t-sentinel', '2025-05-01', 'SENTINEL Project', 'Builder Origin', 'Deeper engineering — systems thinking in practice.'),
  tl('t-growthcorner', '2025-08-01', 'Created Growth Corner', 'Builder Origin', 'Physical space became a mindset shift — systems over motivation.', 3),
  tl('t-growthos', '2026-12-08', 'Started GrowthOS', 'The Placement Saga', 'Began building the digital twin — the flagship system.', 3),
];

function defaultDashboard(): Dashboard {
  const w = (widgetType: string, x: number, y: number, ww: number, hh: number, config = {}) => ({
    id: uid(), widgetType,
    position: { x, y, w: ww, h: hh },
    config, visible: true,
  });
  return {
    id: 'default', name: 'Life Dashboard', isDefault: true,
    layout: [
      w('xp', 0, 0, 3, 2),
      w('level-ring', 3, 0, 3, 2),
      w('streaks', 6, 0, 3, 2),
      w('clock', 9, 0, 3, 2),
      w('quest-list', 0, 2, 5, 3),
      w('habit-grid', 5, 2, 4, 3),
      w('ai-card', 9, 2, 3, 3),
      w('mood', 0, 5, 3, 2),
      w('quick-note', 3, 5, 4, 2),
      w('countdown', 7, 5, 2, 2),
      w('quote', 9, 5, 3, 2),
    ],
  };
}

const QUOTES = [
  'Building teaches better than consuming.',
  'Consistency beats motivation.',
  'Fewer, better projects beat many unfinished ones.',
  'I work better with systems than random motivation.',
  'The system should adapt to me, not the reverse.',
  'Your future self is walking through the map of the life you built.',
];

export async function seedIfEmpty(): Promise<boolean> {
  const existing = await getAll('settings' as TableName);
  if (existing.length > 0) return false;

  const profile: Profile = {
    id: 'profile', schemaVersion: 1,
    identity: {
      name: 'Yash',
      college: 'VIT',
      degree: 'Engineering',
      mission: 'Become an exceptional software engineer who builds products.',
      careerVision: 'Exceptional SWE → founder. AI specialization. Placements first.',
      dreamCompanies: [],
      longTermVision: 'Build systems that outlive trends — products, wealth, family.',
    },
    pillars: PILLARS,
    learningStyle: { modes: ['building', 'experimenting', 'visual', 'projects', 'hands-on'] },
    productivityStyle: { prefersBigMissions: true, dislikedPatterns: ['micromanagement', '100 tiny tasks'] },
  };

  const settings: Settings = {
    id: 'settings', schemaVersion: 1,
    themeId: 'nebula', intensity: 'normal', aiEnabled: true,
    gamificationEnabled: true,
    enabledModules: ['dashboard', 'quests', 'habits', 'journal', 'notes', 'skills',
      'achievements', 'analytics', 'story', 'projects', 'ai', 'growth-corner', 'settings'],
  };

  const achievements: Achievement[] = ACHIEVEMENT_DEFS.map((d) => ({
    id: d.defId, defId: d.defId, name: d.name, description: d.description,
    icon: d.icon, rarity: d.rarity, schemaVersion: 1, createdAt: now(), updatedAt: now(),
  }));

  const xpSeed: XpLedgerEntry[] = [];

  await put('profile', profile);
  await put('settings', settings);
  await put('dashboards', defaultDashboard());
  for (const s of SEED_SKILLS) await put('skills', s);
  for (const t of SEED_TIMELINE) await put('timeline_events', t);
  for (const a of achievements) await put('achievements', a);
  for (const r of XP_RULES) await put('xp_rules', r);
  for (const x of xpSeed) await put('xp_ledger', x);

  // Seed lesson memories (importance 3) — Volume 1 §5.3
  const lessons: { title: string; body: string }[] = [
    { title: 'Building teaches better than consuming', body: 'Prefer projects over tutorials.' },
    { title: 'Consistency beats motivation', body: 'Show up daily; systems beat sparks.' },
    { title: 'Fewer, better projects', body: 'Many unfinished projects dilute growth.' },
    { title: 'Environment affects productivity', body: 'Design the space; the space designs you.' },
    { title: 'Systems over random motivation', body: 'I work best with visible systems: XP, streaks, skill trees.' },
  ];
  for (const l of lessons) {
    await put('memories', {
      id: uid(), kind: 'lesson', title: l.title, body: l.body,
      importance: 3 as const, tags: ['core'],
      schemaVersion: 1, createdAt: now(), updatedAt: now(),
    });
  }

  bus.emit('system/seeded', { at: today() }, { source: 'seed', actor: 'system' });
  return true;
}

export async function isSeeded(): Promise<boolean> {
  const existing = await getAll('settings' as TableName);
  return existing.length > 0;
}

export { getAll };
