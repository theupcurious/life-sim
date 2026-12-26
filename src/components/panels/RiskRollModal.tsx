import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, Sparkles, TrendingDown, CheckCircle2, ArrowRight, RotateCcw, Zap } from 'lucide-react';
import type { RiskRollResult } from '@/lib/riskEngine';
import { sfx } from '@/lib/sound';

interface RiskRollModalProps {
  roll: RiskRollResult;
  fateSparks?: number;
  onUseSpark?: (mode: 'nudge' | 'reroll') => void;
  onDismiss: () => void;
}

const RiskRollModal: React.FC<RiskRollModalProps> = ({
  roll,
  fateSparks = 0,
  onUseSpark,
  onDismiss,
}) => {
  const [revealed, setRevealed] = useState(false);
  const [displayNumber, setDisplayNumber] = useState<number>(50);

  useEffect(() => {
    let step = 0;
    const totalSteps = 11;
    const interval = window.setInterval(() => {
      step++;
      if (step >= totalSteps) {
        window.clearInterval(interval);
        setDisplayNumber(roll.roll);
        setRevealed(true);
        if (roll.outcome === 'critical') {
          sfx.rollCritical();
        } else if (roll.outcome === 'success') {
          sfx.rollSuccess();
        } else {
          sfx.rollFail();
        }
      } else {
        setDisplayNumber(Math.floor(Math.random() * 100) + 1);
        sfx.rollTick(step);
      }
    }, 68);

    return () => window.clearInterval(interval);
  }, [roll]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!revealed) {
          setDisplayNumber(roll.roll);
          setRevealed(true);
        } else {
          sfx.continue();
          onDismiss();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [revealed, roll.roll, onDismiss]);

  const outcomeStyle =
    !revealed
      ? {
          border: 'border-amber-400/40',
          glow: 'shadow-[0_0_40px_rgba(251,191,36,0.16)]',
          badge: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
          accent: 'text-amber-300',
        }
      : roll.outcome === 'critical'
        ? {
            border: 'border-amber-300/80',
            glow: 'shadow-[0_0_55px_rgba(251,191,36,0.32)]',
            badge: 'border-amber-300/60 bg-amber-400/20 text-amber-200',
            accent: 'text-amber-300',
          }
        : roll.outcome === 'success'
          ? {
              border: 'border-emerald-400/60',
              glow: 'shadow-[0_0_45px_rgba(52,211,153,0.22)]',
              badge: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300',
              accent: 'text-emerald-300',
            }
          : {
              border: 'border-red-500/60',
              glow: 'shadow-[0_0_45px_rgba(239,68,68,0.25)]',
              badge: 'border-red-500/50 bg-red-500/15 text-red-300',
              accent: 'text-red-400',
            };

  const markerLeft = `${Math.max(2, Math.min(98, displayNumber))}%`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 16 }}
        animate={
          revealed && roll.outcome === 'setback'
            ? { scale: 1, y: 0, x: [0, -7, 6, -4, 3, 0] }
            : { scale: 1, y: 0, x: 0 }
        }
        transition={{ duration: revealed && roll.outcome === 'setback' ? 0.36 : 0.25 }}
        className={`w-full max-w-lg rounded-2xl border bg-zinc-950/95 p-6 ${outcomeStyle.border} ${outcomeStyle.glow}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Dices className={`h-4 w-4 ${outcomeStyle.accent} ${!revealed ? 'animate-spin' : ''}`} />
            <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-400">
              {roll.tier} · Fate Roll
            </span>
          </div>
          <span className={`font-mono-meta rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${outcomeStyle.badge}`}>
            {roll.chance}% Odds
          </span>
        </div>

        <p className="mt-3 text-xs uppercase tracking-[0.16em] text-zinc-500">
          {roll.choiceText}
        </p>

        {/* Odds Gauge */}
        <div className="mt-5">
          <div className="mb-2 flex items-end justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">
                Needed ≤ {roll.chance}
              </div>
            </div>
            <div className={`font-mono text-4xl font-black tracking-tight ${outcomeStyle.accent}`}>
              {displayNumber}
            </div>
          </div>

          <div className="relative h-4 w-full overflow-hidden rounded-full border border-white/15 bg-zinc-900">
            {/* Success zone */}
            <div
              className="absolute inset-y-0 left-0 bg-emerald-500/25 border-r-2 border-emerald-400"
              style={{ width: `${roll.chance}%` }}
            />
            {/* Critical zone */}
            <div
              className="absolute inset-y-0 left-0 bg-amber-400/35"
              style={{ width: `${Math.max(8, Math.floor(roll.chance * 0.25))}%` }}
            />
            {/* Rolling needle */}
            <div
              className="absolute top-0 bottom-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)] transition-all duration-75"
              style={{ left: markerLeft }}
            />
          </div>

          <div className="mt-1.5 flex justify-between text-[9px] uppercase tracking-[0.2em] text-zinc-600">
            <span className="text-amber-400/80">Crit</span>
            <span className="text-emerald-400/80">Success ({roll.chance}%)</span>
            <span className="text-red-400/70">Setback</span>
          </div>
        </div>

        {/* Modifiers */}
        {roll.modifiers.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {roll.modifiers.map((mod) => (
              <span
                key={mod.label}
                className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] ${
                  mod.delta > 0
                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                    : 'border-red-400/30 bg-red-500/10 text-red-300'
                }`}
              >
                {mod.label} {mod.delta > 0 ? `+${mod.delta}%` : `${mod.delta}%`}
              </span>
            ))}
          </div>
        )}

        {/* Result Reveal */}
        <div className="mt-5 min-h-[96px]">
          {revealed ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              <div className={`flex items-center gap-2 text-lg font-bold uppercase tracking-[0.16em] ${outcomeStyle.accent}`}>
                {roll.outcome === 'critical' && <Sparkles className="h-5 w-5" />}
                {roll.outcome === 'success' && <CheckCircle2 className="h-5 w-5" />}
                {roll.outcome === 'setback' && <TrendingDown className="h-5 w-5" />}
                {roll.headline}
              </div>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{roll.narrative}</p>

              {(roll.statDelta.health || roll.statDelta.money || roll.statDelta.happiness) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {roll.statDelta.health !== undefined && (
                    <span className={`border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${roll.statDelta.health > 0 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-red-500/40 bg-red-500/10 text-red-300'}`}>
                      Bonus Health {roll.statDelta.health > 0 ? `+${roll.statDelta.health}` : roll.statDelta.health}
                    </span>
                  )}
                  {roll.statDelta.money !== undefined && (
                    <span className={`border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${roll.statDelta.money > 0 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300' : 'border-red-500/40 bg-red-500/10 text-red-300'}`}>
                      Bonus Wealth {roll.statDelta.money > 0 ? `+${roll.statDelta.money}` : roll.statDelta.money}
                    </span>
                  )}
                  {roll.statDelta.happiness !== undefined && (
                    <span className={`border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${roll.statDelta.happiness > 0 ? 'border-orange-300/40 bg-orange-400/10 text-orange-200' : 'border-red-500/40 bg-red-500/10 text-red-300'}`}>
                      Bonus Happy {roll.statDelta.happiness > 0 ? `+${roll.statDelta.happiness}` : roll.statDelta.happiness}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="flex h-full items-center justify-center py-6 text-xs uppercase tracking-[0.26em] text-zinc-500 animate-pulse">
              Rolling fate...
            </div>
          )}
        </div>

        {/* Interactive Push-Your-Luck Fate Spark Controls on Setback */}
        {revealed && roll.outcome === 'setback' && fateSparks > 0 && onUseSpark && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono-meta inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Defy Fate · {fateSparks} {fateSparks === 1 ? 'Spark' : 'Sparks'} Left
              </span>
              {roll.roll - roll.chance <= 18 && (
                <span className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-emerald-300">
                  Near Miss! (+18% guarantees win)
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {roll.roll - roll.chance <= 18 && (
                <button
                  onClick={() => onUseSpark('nudge')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-400/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200 hover:bg-emerald-400 hover:text-black transition-all"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Force Fate (+18%)
                </button>
              )}
              <button
                onClick={() => onUseSpark('reroll')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-400/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200 hover:bg-amber-400 hover:text-black transition-all"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Re-Roll Destiny
              </button>
            </div>
          </motion.div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            onClick={() => {
              if (!revealed) {
                setDisplayNumber(roll.roll);
                setRevealed(true);
              } else {
                sfx.continue();
                onDismiss();
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.22em] text-white transition-all hover:border-amber-400 hover:bg-amber-400 hover:text-black"
          >
            {revealed ? 'Continue' : 'Skip Roll'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default RiskRollModal;
