import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Dices, Flame, Lock } from 'lucide-react';
import type { Character, Choice, StoryNode } from '@/types/game';
import { evaluateChoiceRisk } from '@/lib/riskEngine';
import { getChoiceSynergies, type WildcardChoice } from '@/lib/wildcards';
import type { CastMember } from '@/lib/castEngine';
import type { Keepsake } from '@/lib/keepsakes';
import type { EraBonus } from '@/lib/eraActions';

interface DecisionCardFanProps {
  node: StoryNode;
  character: Character;
  cast: CastMember[];
  keepsakes: Keepsake[];
  eraBonus: EraBonus | null;
  triedChoiceIds: string[];
  wildcardChoice: WildcardChoice | null;
  onChoice: (choiceId: string) => void;
  onWildcardChoice?: (wildcard: WildcardChoice) => void;
}

function isChoiceLocked(choice: Choice, character: Character): string | null {
  const req = choice.requires;
  if (!req) return null;
  if (req.money !== undefined && character.money < req.money) return `Needs Wealth ${req.money}+`;
  if (req.health !== undefined && character.health < req.health) return `Needs Health ${req.health}+`;
  if (req.happiness !== undefined && character.happiness < req.happiness) return `Needs Happy ${req.happiness}+`;
  return null;
}

const DecisionCardFan: React.FC<DecisionCardFanProps> = ({
  node,
  character,
  cast,
  keepsakes,
  eraBonus,
  triedChoiceIds,
  wildcardChoice,
  onChoice,
  onWildcardChoice,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const choices = node.choices ?? [];
  const triedSet = new Set(triedChoiceIds);
  const totalCards = choices.length + (wildcardChoice ? 1 : 0);

  const getFanAngle = (index: number) => {
    if (totalCards <= 1) return 0;
    const mid = (totalCards - 1) / 2;
    return (index - mid) * 2.2;
  };

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-amber-300/90 drop-shadow">
          Choose Your Path
        </span>
        <span className="font-mono-meta hidden sm:inline text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Keys A–{String.fromCharCode(64 + choices.length)} {wildcardChoice ? '· Wildcard' : ''}
        </span>
      </div>

      <div
        className={`grid gap-2.5 sm:gap-3 ${
          totalCards >= 4
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : totalCards === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {choices.map((choice, index) => {
          const lockReason = isChoiceLocked(choice, character);
          const locked = Boolean(lockReason);
          const wasTried = triedSet.has(choice.id);
          const risk = !locked
            ? evaluateChoiceRisk(choice, node, character, { cast, keepsakes, eraBonus })
            : null;
          const synergies = !locked ? getChoiceSynergies(choice, character) : [];
          const isHovered = hoveredId === choice.id;
          const fanAngle = getFanAngle(index);

          const oddsBadgeStyle = risk
            ? risk.chance >= 70
              ? 'border-emerald-400/55 bg-emerald-400/18 text-emerald-200'
              : risk.chance >= 50
                ? 'border-amber-400/55 bg-amber-400/18 text-amber-200'
                : 'border-rose-400/55 bg-rose-500/18 text-rose-200'
            : '';

          return (
            <motion.button
              key={choice.id}
              type="button"
              disabled={locked}
              onClick={() => !locked && onChoice(choice.id)}
              onMouseEnter={() => setHoveredId(choice.id)}
              onMouseLeave={() => setHoveredId(null)}
              initial={{ opacity: 0, y: 26, rotate: fanAngle }}
              animate={{
                opacity: locked ? 0.45 : 1,
                y: isHovered && !locked ? -10 : 0,
                rotate: isHovered && !locked ? 0 : fanAngle,
                scale: isHovered && !locked ? 1.025 : 1,
              }}
              transition={{
                delay: index * 0.055,
                type: 'spring',
                stiffness: 340,
                damping: 26,
              }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-2xl transition-shadow duration-300 ${
                locked
                  ? 'cursor-not-allowed border-white/10 bg-zinc-950/75'
                  : isHovered
                    ? 'border-amber-300/80 bg-zinc-950/88 shadow-[0_20px_50px_rgba(251,191,36,0.24),inset_0_1px_0_rgba(254,240,138,0.35)]'
                    : risk
                      ? 'border-amber-400/35 bg-zinc-950/78 shadow-[0_14px_34px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'border-white/18 bg-zinc-950/75 shadow-[0_14px_34px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)]'
              }`}
            >
              {/* Top specular light sweep */}
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-px transition-opacity duration-300 ${
                  isHovered ? 'opacity-100' : 'opacity-45'
                }`}
                style={{
                  background: risk
                    ? 'linear-gradient(90deg, transparent, #fbbf24, transparent)'
                    : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)',
                }}
              />

              <div>
                {/* Card Header: Key + Odds / Tried / Lock */}
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono-meta inline-flex h-6 w-6 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-400/12 text-[11px] font-bold text-amber-300">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {risk && (
                      <span
                        className={`font-mono-meta inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-[0.1em] ${oddsBadgeStyle}`}
                      >
                        <Dices className="h-3 w-3" />
                        {risk.chance}%
                      </span>
                    )}
                    {wasTried && (
                      <span className="font-mono-meta inline-flex items-center gap-0.5 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-1.5 py-0.5 text-[9px] uppercase text-cyan-200">
                        <Check className="h-2.5 w-2.5" />
                        Tried
                      </span>
                    )}
                    {locked && <Lock className="h-3.5 w-3.5 text-zinc-500" />}
                  </div>
                </div>

                {/* Title & Description */}
                <h4 className="text-[15px] font-bold leading-snug text-white group-hover:text-amber-100 transition-colors">
                  {choice.text}
                </h4>
                {choice.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300/85 line-clamp-3">
                    {choice.description}
                  </p>
                )}
              </div>

              {/* Footer: Synergies + Stat Effects */}
              <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                {synergies.map((syn) => (
                  <span
                    key={syn.label}
                    className={`font-mono-meta rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${
                      syn.kind === 'trait'
                        ? 'border-fuchsia-400/45 bg-fuchsia-400/18 text-fuchsia-200'
                        : 'border-cyan-400/45 bg-cyan-400/15 text-cyan-200'
                    }`}
                  >
                    ✦ {syn.label}
                  </span>
                ))}
                {lockReason && (
                  <span className="font-mono-meta rounded-md border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9px] uppercase text-zinc-400">
                    {lockReason}
                  </span>
                )}
                {!locked && choice.effects.health !== undefined && (
                  <span
                    className={`font-mono-meta rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      choice.effects.health > 0
                        ? 'border-emerald-400/35 bg-emerald-400/12 text-emerald-200'
                        : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    Health {choice.effects.health > 0 ? `+${choice.effects.health}` : choice.effects.health}
                  </span>
                )}
                {!locked && choice.effects.money !== undefined && (
                  <span
                    className={`font-mono-meta rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      choice.effects.money > 0
                        ? 'border-amber-400/40 bg-amber-400/14 text-amber-200'
                        : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    Wealth {choice.effects.money > 0 ? `+${choice.effects.money}` : choice.effects.money}
                  </span>
                )}
                {!locked && choice.effects.happiness !== undefined && (
                  <span
                    className={`font-mono-meta rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      choice.effects.happiness > 0
                        ? 'border-sky-300/40 bg-sky-400/14 text-sky-200'
                        : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    Happy {choice.effects.happiness > 0 ? `+${choice.effects.happiness}` : choice.effects.happiness}
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}

        {/* Violet Wildcard Card */}
        {wildcardChoice && onWildcardChoice && (
          <motion.button
            type="button"
            onClick={() => onWildcardChoice(wildcardChoice)}
            onMouseEnter={() => setHoveredId(wildcardChoice.id)}
            onMouseLeave={() => setHoveredId(null)}
            initial={{ opacity: 0, y: 28, rotate: getFanAngle(choices.length) }}
            animate={{
              opacity: 1,
              y: hoveredId === wildcardChoice.id ? -12 : 0,
              rotate: hoveredId === wildcardChoice.id ? 0 : getFanAngle(choices.length),
              scale: hoveredId === wildcardChoice.id ? 1.03 : 1,
            }}
            transition={{
              delay: choices.length * 0.055,
              type: 'spring',
              stiffness: 340,
              damping: 26,
            }}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-2xl transition-shadow duration-300 ${
              hoveredId === wildcardChoice.id
                ? 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-950/85 via-violet-950/85 to-zinc-950/92 shadow-[0_22px_55px_rgba(232,121,249,0.36),inset_0_1px_0_rgba(245,208,254,0.45)]'
                : 'border-fuchsia-400/45 bg-gradient-to-b from-fuchsia-950/70 via-violet-950/75 to-zinc-950/85 shadow-[0_14px_36px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(245,208,254,0.22)]'
            }`}
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px"
              style={{
                background: 'linear-gradient(90deg, transparent, #e879f9, transparent)',
              }}
            />

            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="font-mono-meta inline-flex items-center gap-1 rounded-lg border border-fuchsia-400/50 bg-fuchsia-400/18 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-fuchsia-200">
                  <Flame className="h-3 w-3" />
                  Wildcard
                </span>
                <span className="font-mono-meta rounded-full border border-fuchsia-400/45 bg-fuchsia-500/18 px-2 py-0.5 text-[10px] font-bold text-fuchsia-200">
                  {wildcardChoice.chance}%
                </span>
              </div>
              <h4 className="text-[15px] font-bold leading-snug text-fuchsia-50">
                {wildcardChoice.title}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-fuchsia-200/80 line-clamp-3">
                {wildcardChoice.description}
              </p>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-fuchsia-400/20 pt-2.5">
              <span className="font-mono-meta rounded-md border border-fuchsia-400/40 bg-fuchsia-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-fuchsia-200">
                {wildcardChoice.tag}
              </span>
            </div>
          </motion.button>
        )}
      </div>
    </div>
  );
};

export default DecisionCardFan;
