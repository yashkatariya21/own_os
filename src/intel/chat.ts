// RulesProvider chat — deterministic, memory-aware replies (no LLM required)
import { levelFromXp } from '../state/store';
import { today } from '../state/store';

type App = ReturnType<typeof import('../state/store').useApp.getState>;

export function chatReply(input: string, app: App): string {
  const q = input.toLowerCase().trim();
  const name = app.profile?.identity.name ?? 'there';
  const totalXp = app.xp.reduce((s, x) => s + x.amount, 0);
  const { level, into, need } = levelFromXp(totalXp);
  const openQuests = app.quests.filter((x) => x.status !== 'completed' && x.status !== 'archived');
  const doneQuests = app.quests.filter((x) => x.status === 'completed');
  const bestStreak = Math.max(0, ...app.streaks.map((s) => s.best));
  const activeStreaks = app.streaks.filter((s) => s.current > 0);
  const todayStr = today();

  // refresh
  if (/refresh|scan|insight/.test(q)) {
    return 'Open the Insights tab and hit "Refresh insights" — I\'ll scan streaks, idle projects, quest load, journal gaps, and XP pace. Everything is rules-based, so it works offline.';
  }

  // streaks / habits
  if (/streak|habit/.test(q)) {
    if (!app.habits.length) return 'No habits yet. Habits are buildings in your civilization — add one in the Habits tab. I\'d start with something under 10 minutes with a clear cue.';
    const lines = activeStreaks.slice(0, 5).map((s) => {
      const h = app.habits.find((x) => x.id === s.habitId);
      const doneToday = app.checkins.some((c) => c.habitId === s.habitId && c.date === todayStr);
      return `• ${h?.name ?? 'Habit'}: ${s.current}d streak (best ${s.best})${doneToday ? ' ✓ today' : ' — not checked today'}`;
    });
    return `Your streaks:\n${lines.join('\n')}\n\nBest ever: ${bestStreak} days. ${activeStreaks.length > 0 ? 'Protect the longest one first today.' : 'Nothing active — pick one habit to chain.'}`;
  }

  // quests / productivity
  if (/quest|task|todo|productiv|focus|work/.test(q)) {
    const top = openQuests.slice(0, 3).map((x) => `• ${x.title} (${x.difficulty}, +${x.xpReward} XP)`);
    if (!openQuests.length) return 'Board is clear. Choose your next MAIN quest deliberately — one win that would make this week count. Not five small things.';
    return `${openQuests.length} open quests · ${doneQuests.length} completed.\n\nTop of the board:\n${top.join('\n')}\n\nComplete anything from the widget or Quests page — XP flows automatically.`;
  }

  // XP / level / gamification
  if (/xp|level|score|points|gamif/.test(q)) {
    return `You're level ${level} with ${totalXp.toLocaleString()} XP (${into}/${need} to next level).\n\nXP comes from quests (5–300 by difficulty), habits (10–40), journal (+5), notes (+3), and shipping projects (+150). Ledger is append-only in Analytics.`;
  }

  // journal / reflect
  if (/journal|reflect|mood|grateful/.test(q)) {
    const last = [...app.journal].sort((a, b) => b.date.localeCompare(a.date))[0];
    return last
      ? `Last entry: ${last.date} (${last.type}${last.mood ? `, mood ${last.mood}/5` : ''}).\n\nEvening template: win of the day? energy? lesson worth remembering? one main quest for tomorrow?`
      : 'No entries yet. Write one evening entry — gratitude, one win, one lesson. +5 XP and it feeds my memory.';
  }

  // projects
  if (/project|build|ship|startup/.test(q)) {
    const active = app.projects.filter((p) => p.status === 'active');
    const shipped = app.projects.filter((p) => p.status === 'shipped');
    if (!app.projects.length) return 'No projects yet. Projects are cities — fewer, better ones beat a crowded map. Start with GrowthOS itself or one placement-relevant build.';
    return `Projects: ${shipped.length} shipped, ${active.length} active.\n${active.slice(0, 3).map((p) => `• ${p.name} (${p.status})`).join('\n')}\n\nLesson #3: fewer, better projects. If you have >2 active, pause one deliberately.`;
  }

  // career / placement / interview
  if (/placement|interview|career|resume|job|intern|company/.test(q)) {
    const careerSkills = app.skills.filter((s) => s.treeId === 'career' || s.treeId === 'engineering');
    const mastered = careerSkills.filter((s) => s.status === 'mastered').length;
    return `Career readout:\n• ${mastered}/${careerSkills.length} career-related skills mastered\n• ${doneQuests.length} quests completed as evidence\n• ${app.projects.filter((p) => p.status === 'shipped').length} shipped projects\n\nYour mission: ${app.profile?.identity.careerVision ?? 'exceptional SWE'}.\n\nNext move principle: build-first. Convert any "watch tutorial" impulse into a small shipped feature.`;
  }

  // decision
  if (/should i|decide|choice|better|go to|start|accept/.test(q)) {
    return 'Use the Decisions tab — the Decision Engine scores options against your pillars, placements priority, build-first preference, and current load. Give me 2+ options, one per line, and I\'ll rank them with confidence and reasoning.';
  }

  // who are you / ai / memory
  if (/who are you|what are you|how do you work|memory|know about me/.test(q)) {
    const lessons = app.memories.filter((m) => m.kind === 'lesson').slice(0, 3);
    return `I'm your GrowthOS twin — ${app.memories.length} memories, ${app.quests.length} quests, ${app.habits.length} habits in context.\n\nCore lessons I run on:\n${lessons.map((m) => `• ${m.title}`).join('\n')}\n\nI'm rules-first: every reply comes from your actual data. LLM polish is an optional upgrade, never a requirement.`;
  }

  // motivation
  if (/motivat|tired|burn|sad|give up|hard|stuck/.test(q)) {
    const intensity = app.settings?.intensity ?? 'normal';
    if (intensity === 'strict') {
      return `${name}, feelings are data, not orders. Your system says: ${openQuests.length} quests open, ${activeStreaks.length} live streaks.\n\nDo the smallest meaningful quest now. Momentum is a decision before it's a feeling.`;
    }
    if (intensity === 'gentle') {
      return `Hey ${name} — hard days are part of the story you're writing. Your streaks show ${bestStreak} best days in a row, so you've done hard before.\n\nPick one tiny win. I'll be here either way.`;
    }
    return `${name}, remember: consistency beats motivation, and you've logged ${totalXp.toLocaleString()} XP proving it.\n\nOne quest. One check-in. Then reassess.`;
  }

  // time/date
  if (/time|date|today|day/.test(q)) {
    return `It's ${new Date().toLocaleString()}.\n\nToday so far: ${app.checkins.filter((c) => c.date === todayStr).length} habit check-ins, ${app.xp.filter((x) => x.occurredAt.slice(0, 10) === todayStr).reduce((s, x) => s + x.amount, 0)} XP earned.`;
  }

  // default
  const open = openQuests.length;
  return `Got it, ${name}. Quick state: level ${level}, ${open} open quests, ${activeStreaks.length} live streaks, ${app.journal.length} journal entries.\n\nTry asking about:\n• streaks / habits\n• quests / focus\n• XP / level\n• projects / shipping\n• placements / career\n• "refresh insights"\n• or open Decisions for a scorecard`;
}
