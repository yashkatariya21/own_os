// GrowthOS platform types — see docs/ARCHITECTURE.md §3–4
export interface GrowthEvent<T = Record<string, unknown>> {
  id: string;
  type: string;
  occurredAt: string;
  source: string;
  actor: 'user' | 'system' | 'ai';
  payload: T;
  causationId?: string;
  correlationId?: string;
}

export type EntityBase = {
  id: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
};

export type Pillar =
  | 'engineer' | 'builder' | 'health' | 'learning'
  | 'creativity' | 'life' | 'wealth' | 'reflection';

export type QuestDifficulty = 'trivial' | 'easy' | 'medium' | 'hard' | 'epic' | 'legendary';
export type QuestType = 'main' | 'side' | 'daily' | 'weekly' | 'monthly' | 'epic' | 'legendary' | 'life';
export type QuestStatus = 'open' | 'in-progress' | 'completed' | 'failed' | 'archived';

export interface Quest extends EntityBase {
  title: string;
  description?: string;
  type: QuestType;
  difficulty: QuestDifficulty;
  status: QuestStatus;
  dueAt?: string;
  pillar?: Pillar;
  projectId?: string;
  skillIds?: string[];
  xpReward: number;
  penaltyXp?: number;
  progress?: { current: number; target: number; unit?: string };
  tags: string[];
  completedAt?: string;
}

export interface Habit extends EntityBase {
  name: string;
  icon?: string;
  pillar?: Pillar;
  cadence: 'daily' | 'weekly';
  difficulty: 'easy' | 'medium' | 'hard';
  xpReward: number;
  cue?: string;
  startDate: string;
  archivedAt?: string;
}

export interface HabitCheckIn {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  completedAt: string;
  note?: string;
}

export interface StreakState {
  habitId: string;
  current: number;
  best: number;
  lastCheckInDate: string;
  frozenUntil?: string;
}

export type JournalType = 'morning' | 'evening' | 'free' | 'weekly' | 'monthly' | 'life-review';

export interface JournalEntry extends EntityBase {
  date: string;
  type: JournalType;
  mood?: number;
  energy?: number;
  title?: string;
  body: string;
  gratitude?: string[];
  wins?: string[];
  lessons?: string[];
  tags: string[];
}

export interface Note extends EntityBase {
  title: string;
  body: string;
  folderId?: string;
  tags: string[];
  pinned: boolean;
  linksOut: string[];
}

export interface XpLedgerEntry {
  id: string;
  occurredAt: string;
  amount: number;
  reason: string;
  sourceEventId?: string;
  category?: Pillar;
}

export type AttributeKey =
  | 'strength' | 'discipline' | 'knowledge' | 'communication' | 'fitness'
  | 'leadership' | 'creativity' | 'finance' | 'wisdom' | 'confidence';

export interface Achievement extends EntityBase {
  defId: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt?: string;
  progress?: { current: number; target: number };
}

export interface Skill extends EntityBase {
  treeId: string;
  parentId?: string;
  name: string;
  pillar?: Pillar;
  level: number;
  xp: number;
  status: 'locked' | 'available' | 'in-progress' | 'mastered';
  edges: string[];
}

export interface TimelineEvent extends EntityBase {
  date: string;
  title: string;
  chapter?: string;
  summary?: string;
  importance: 1 | 2 | 3;
  relatedIds: string[];
  impact?: string;
}

export interface Project extends EntityBase {
  name: string;
  vision?: string;
  status: 'idea' | 'active' | 'paused' | 'shipped' | 'archived';
  pillar?: Pillar;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  milestones: { id: string; title: string; done: boolean }[];
  startedAt?: string;
  shippedAt?: string;
}

export interface Memory extends EntityBase {
  kind: 'event' | 'lesson' | 'preference' | 'person' | 'milestone' | 'failure' | 'breakthrough' | 'dream' | 'value';
  title: string;
  body: string;
  occurredAt?: string;
  importance: 1 | 2 | 3;
  tags: string[];
}

export interface Insight extends EntityBase {
  kind: string;
  title: string;
  body: string;
  severity: 'info' | 'warn' | 'win';
  helpful?: boolean;
  readAt?: string;
}

export interface Dashboard {
  id: string;
  name: string;
  icon?: string;
  isDefault?: boolean;
  layout: WidgetInstance[];
}

export interface WidgetInstance {
  id: string;
  widgetType: string;
  position: { x: number; y: number; w: number; h: number };
  config: Record<string, unknown>;
  visible: boolean;
}

export interface Profile {
  id: 'profile';
  schemaVersion: number;
  identity: {
    name: string;
    age?: number;
    college?: string;
    degree?: string;
    graduationYear?: number;
    semester?: number;
    mission?: string;
    careerVision?: string;
    dreamCompanies?: string[];
    longTermVision?: string;
  };
  pillars: Pillar[];
  learningStyle: { modes: string[]; notes?: string };
  productivityStyle: { prefersBigMissions: boolean; dislikedPatterns: string[] };
}

export interface Settings {
  id: 'settings';
  schemaVersion: number;
  themeId: string;
  intensity: 'gentle' | 'normal' | 'strict';
  aiEnabled: boolean;
  gamificationEnabled: boolean;
  enabledModules: string[];
}

export interface Decision extends EntityBase {
  question: string;
  options: { label: string; score: number; notes: string }[];
  winner?: string;
  confidence: number;
  reasoning: string;
}
