// Achievements — FR-ACH-*
import { useApp } from '../state/store';
import { Lock } from 'lucide-react';

const RARITY_COLOR: Record<string, string> = {
  common: 'var(--text-2)', rare: 'var(--accent-2)', epic: '#c084fc', legendary: 'var(--xp)',
};

export default function AchievementsPage() {
  const { achievements, settings } = useApp();
  const unlocked = achievements.filter((a) => a.unlockedAt);

  if (settings && !settings.gamificationEnabled) {
    return <div className="max-w-3xl mx-auto panel p-10 text-center text-sm" style={{ color: 'var(--text-3)' }}>
      Gamification is disabled in Settings. Enable it to see your badges.
    </div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Achievements</h1>
        <p className="text-sm" style={{ color: 'var(--text-2)' }}>
          <span className="stat-num" style={{ color: 'var(--warning)' }}>{unlocked.length}</span>
          {' '}/ {achievements.length} unlocked · monuments of your civilization
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {achievements.map((a) => {
          const isUnlocked = !!a.unlockedAt;
          return (
            <div
              key={a.id}
              className="panel p-4 relative overflow-hidden"
              style={{ borderColor: isUnlocked ? RARITY_COLOR[a.rarity] : undefined }}
            >
              {!isUnlocked && (
                <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.35)' }}>
                  <Lock size={18} color="var(--text-3)" />
                </div>
              )}
              <div className="text-2xl mb-2">{isUnlocked ? a.icon : '🔒'}</div>
              <div className="font-semibold text-sm">{a.name}</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{a.description}</div>
              <div className="flex items-center justify-between mt-2.5">
                <span className="pill" style={{ background: 'var(--surface-3)', color: RARITY_COLOR[a.rarity] }}>{a.rarity}</span>
                {isUnlocked && (
                  <span className="text-[10px]" style={{ color: 'var(--success)' }}>
                    {new Date(a.unlockedAt!).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
