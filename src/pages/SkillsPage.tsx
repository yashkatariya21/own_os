// Skill Tree — FR-SKILL-* graph view (simplified tree columns)
import { useApp } from '../state/store';
import type { Skill } from '../platform/types';
import { Lock, CheckCircle2, Circle, Sparkles } from 'lucide-react';

const TREES = [
  { id: 'engineering', name: 'Engineering', color: '#3b5bfd' },
  { id: 'builder', name: 'AI & Builder', color: '#8b5cf6' },
  { id: 'health', name: 'Fitness', color: '#3ddc97' },
  { id: 'career', name: 'Career', color: '#f0a500' },
];

export default function SkillsPage() {
  const { skills, updateSkill } = useApp();

  const award = async (s: Skill) => {
    const nextXp = s.xp + 50;
    const nextLevel = Math.min(100, s.level + 10);
    const status = nextLevel >= 100 ? 'mastered' : 'in-progress';
    await updateSkill(s.id, { xp: nextXp, level: nextLevel, status: status as Skill['status'] });
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-5">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Skill Tree</h1>
        <p className="text-sm" style={{ color: 'var(--text-2)' }}>Technology tree of your civilization · master a node to unlock children</p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {TREES.map((tree) => {
          const nodes = skills.filter((s) => s.treeId === tree.id);
          if (!nodes.length) return null;
          const roots = nodes.filter((s) => !s.parentId);
          const childrenOf = (id: string) => nodes.filter((s) => s.parentId === id);
          return (
            <div key={tree.id} className="panel p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: tree.color }} />
                <span className="font-semibold text-sm" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{tree.name}</span>
                <span className="ml-auto text-[11px]" style={{ color: 'var(--text-3)' }}>
                  {nodes.filter((n) => n.status === 'mastered').length}/{nodes.length} mastered
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {roots.map((root) => (
                  <SkillNode key={root.id} skill={root} depth={0} children={childrenOf(root.id)} all={nodes} onAction={award} color={tree.color} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SkillNode({
  skill, depth, children, all, onAction, color,
}: {
  skill: Skill; depth: number; children: Skill[]; all: Skill[];
  onAction: (s: Skill) => void; color: string;
}) {
  const { updateSkill } = useApp();
  const grandkids = (id: string) => all.filter((s) => s.parentId === id);

  const icon = skill.status === 'mastered' ? <CheckCircle2 size={15} color="var(--success)" />
    : skill.status === 'locked' ? <Lock size={13} color="var(--text-3)" />
    : <Circle size={15} color={color} />;

  return (
    <div style={{ marginLeft: depth * 16 }}>
      <div
        className="panel-inner px-3 py-2.5 flex items-center gap-2.5 mb-1.5 cursor-pointer transition-all hover:border-[var(--accent)]"
        style={{ opacity: skill.status === 'locked' ? 0.5 : 1, borderColor: skill.status === 'mastered' ? 'var(--success)' : undefined }}
        onClick={() => { if (skill.status !== 'locked') void onAction(skill); }}
        title={skill.status === 'locked' ? 'Master the parent to unlock' : 'Click to +10% progress'}
      >
        {icon}
        <span className="text-sm font-medium flex-1">{skill.name}</span>
        {skill.level > 0 && (
          <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
            <div className="h-full rounded-full" style={{ width: `${skill.level}%`, background: color, transition: 'width 0.5s' }} />
          </div>
        )}
        {skill.status === 'mastered' && <Sparkles size={12} color="var(--warning)" />}
      </div>
      {skill.status !== 'locked' && children.length > 0 && (
        <button
          className="text-[10px] ml-3 mb-1 hover:underline"
          style={{ color: 'var(--text-3)' }}
          onClick={() => void updateSkill(skill.id, { status: 'mastered' })}
        >
          ⌄ master to unlock {children.length} child node{children.length > 1 ? 's' : ''}
        </button>
      )}
      {skill.status === 'mastered' && children.map((c) => (
        <SkillNode key={c.id} skill={c} depth={depth + 1} children={grandkids(c.id)} all={all} onAction={onAction} color={color} />
      ))}
    </div>
  );
}
