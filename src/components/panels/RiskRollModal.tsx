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

  // Brief 380ms suspenseful reveal — no twitchy timing bar, always resolves cleanly
  useEffect(() => {
    setRevealed(false);
    const timer = window.setTimeout(() => {
      setRevealed(true);
      if (roll.outcome === 'critical') sfx.rollCritical();
      else if (roll.outcome === 'success') sfx.rollSuccess();
      else sfx.rollFail();
    }, 380);
    return () => window.clearTimeout(timer);
  }, [roll.id, roll.outcome]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!revealed) {
          setRevealed(true);
        } else {
          sfx.continue();
          onDismiss();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [revealed, onDismiss]);

  const critWidth = Math.max(8, Math.floor(roll.chance * 0.25));
  const markerLeft = `${Math.max(2, Math.min(98, roll.roll))}%`;

  const outcomeStyle =
    !revealed
      ? {
          border: 'border-amber-400/45',
          glow: 'shadow-[0_0_40px_rgba(251,191,36,0.18)]',
          badge: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
          accent: 'text-amber-300',
        }
      : roll.outcome === 'critical'
        ? {
            border: 'border-amber-300/85',
            glow: 'shadow-[0_0_60px_rgba(251,191,36,0.36)]',
            badge: 'border-amber-300/60 bg-amber-400/20 text-amber-200',
            accent: 'text-amber-300',
          }
        : roll.outcome === 'success'
          ? {
              border: 'border-emerald-400/65',
              glow: 'shadow-[0_0_48px_rgba(52,211,153,0.24)]',
              badge: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300',
              accent: 'text-emerald-300',
            }
          : {
              border: 'border-rose-500/70',
              glow: 'shadow-[0_0_52px_rgba(244,63,94,0.28)]',
              badge: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
              accent: 'text-rose-400',
            };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-black/75 backdrop-blur-lg p-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 14 }}
        animate={
          revealed && roll.outcome === 'setback'
            ? { scale: 1, y: 0, x: [0, -7, 6, -4, 2, 0] }
            : { scale: 1, y: 0, x: 0 }
        }
        transition={{ duration: 0.28 }}
        className={`my-auto h-fit w-full max-w-lg rounded-3xl border bg-zinc-950/94 backdrop-blur-2xl p-6 ${outcomeStyle.border} ${outcomeStyle.glow}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Dices className={`h-4 w-4 ${outcomeStyle.accent} ${!revealed ? 'animate-spin' : ''}`} />
            <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-300">
              {roll.tier}
            </span>
          </div>
          <span className={`font-mono-meta rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] ${outcomeStyle.badge}`}>
            {roll.chance}% Odds
          </span>
        </div>

        <p className="mt-3 text-sm font-semibold text-white">{roll.choiceText}</p>

        {/* Odds Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-end justify-between">
            <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Needed ≤ {roll.chance}
            </span>
            <span className={`font-mono text-3xl font-black tabular-nums ${outcomeStyle.accent}`}>
              {revealed ? roll.roll : '••'}
            </span>
          </div>

          <div className="relative h-4 w-full overflow-hidden rounded-full border border-white/20 bg-zinc-900/90">
            <div
              className="absolute inset-y-0 left-0 bg-emerald-500/30 border-r-2 border-emerald-300"
              style={{ width: `${roll.chance}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-amber-400/45 border-r border-amber-200/70"
              style={{ width: `${critWidth}%` }}
            />
            {revealed && (
              <motion.div
                initial={{ left: '50%', opacity: 0 }}
                animate={{ left: markerLeft, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_14px_rgba(255,255,255,0.95)]"
              />
            )}
          </div>

          <div className="font-mono-meta mt-1.5 flex justify-between text-[9px] uppercase tracking-[0.18em] text-zinc-500">
            <span className="text-amber-300/90">★ Crit (1–{critWidth})</span>
            <span className="text-emerald-300/90">Success (≤ {roll.chance})</span>
            <span className="text-rose-400/80">Setback</span>
          </div>
        </div>

        {/* Modifiers */}
        {roll.modifiers.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {roll.modifiers.map((mod) => (
              <span
                key={mod.label}
                className={`font-mono-meta rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                  mod.delta >= 0
                    ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                    : 'border-rose-400/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {mod.label} {mod.delta > 0 ? `+${mod.delta}%` : mod.delta < 0 ? `${mod.delta}%` : ''}
              </span>
            ))}
          </div>
        )}

        {/* Outcome */}
        <div className="mt-5 min-h-[82px]">
          {revealed ? (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              <div className={`flex items-center gap-2 text-lg font-bold uppercase tracking-[0.16em] ${outcomeStyle.accent}`}>
                {roll.outcome === 'critical' && <Sparkles className="h-5 w-5" />}
                {roll.outcome === 'success' && <CheckCircle2 className="h-5 w-5" />}
                {roll.outcome === 'setback' && <TrendingDown className="h-5 w-5" />}
                {roll.headline}
              </div>
              <p className="font-prose mt-1.5 text-sm leading-6 text-zinc-200">{roll.narrative}</p>
            </motion.div>
          ) : (
            <div className="flex h-full items-center justify-center py-5 font-mono-meta text-xs uppercase tracking-[0.24em] text-zinc-400 animate-pulse">
              Resolving...
            </div>
          )}
        </div>

        {/* Optional Fate Spark Rescue on Setback */}
        {revealed && roll.outcome === 'setback' && fateSparks > 0 && onUseSpark && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3.5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono-meta inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Use Fate Spark ({fateSparks} left)
              </span>
              {roll.roll - roll.chance <= 18 && (
                <span className="font-mono-meta text-[9px] uppercase text-emerald-300">
                  Near Miss · +18% wins!
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {roll.roll - roll.chance <= 18 && (
                <button
                  type="button"
                  onClick={() => onUseSpark('nudge')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-400/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-200 hover:bg-emerald-400 hover:text-black transition-all"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Force Fate (+18%)
                </button>
              )}
              <button
                type="button"
                onClick={() => onUseSpark('reroll')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-400/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200 hover:bg-amber-400 hover:text-black transition-all"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Re-Roll
              </button>
            </div>
          </motion.div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              sfx.continue();
              onDismiss();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 py-2.5 text-xs font-black uppercase tracking-[0.2em] text-black shadow-[0_0_20px_rgba(251,191,36,0.3)] hover:brightness-110 transition-all"
          >
            Continue
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default RiskRollModal;
