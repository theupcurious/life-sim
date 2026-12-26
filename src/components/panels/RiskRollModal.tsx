import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, Sparkles, TrendingDown, CheckCircle2, ArrowRight, RotateCcw, Zap, Crosshair } from 'lucide-react';
import type { RiskRollResult } from '@/lib/riskEngine';
import { sfx } from '@/lib/sound';

interface RiskRollModalProps {
  roll: RiskRollResult;
  fateSparks?: number;
  onLockRoll?: (needleValue: number) => void;
  onUseSpark?: (mode: 'nudge' | 'reroll') => void;
  onDismiss: () => void;
}

const RiskRollModal: React.FC<RiskRollModalProps> = ({
  roll,
  fateSparks = 0,
  onLockRoll,
  onUseSpark,
  onDismiss,
}) => {
  const isSparkResolved = roll.id.includes('-spark-');
  const [locked, setLocked] = useState<boolean>(isSparkResolved);
  const [needle, setNeedle] = useState<number>(isSparkResolved ? roll.roll : 50);
  const needleRef = useRef<number>(isSparkResolved ? roll.roll : 50);

  // Reset when a spark override or new roll arrives
  useEffect(() => {
    if (roll.id.includes('-spark-')) {
      setLocked(true);
      setNeedle(roll.roll);
      needleRef.current = roll.roll;
    } else {
      setLocked(false);
    }
  }, [roll.id, roll.roll]);

  // Smooth 60fps sweeping timing needle until the player locks fate
  useEffect(() => {
    if (locked) return;
    let rafId = 0;
    const start = performance.now();
    // Speed scales slightly with risk difficulty so Long Shots feel tense!
    const speed = roll.chance < 55 ? 0.0044 : 0.0036;

    const tick = (now: number) => {
      const elapsed = now - start;
      // Triangle wave 2..98 for consistent, readable timing
      const phase = ((elapsed * speed) % 2);
      const t = phase <= 1 ? phase : 2 - phase;
      const val = Math.round(2 + t * 96);
      needleRef.current = val;
      setNeedle(val);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [locked, roll.chance]);

  const handleLock = useCallback(() => {
    if (locked) return;
    setLocked(true);
    const snapped = needleRef.current;
    setNeedle(snapped);
    if (onLockRoll) {
      onLockRoll(snapped);
    }
  }, [locked, onLockRoll]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!locked) {
          handleLock();
        } else {
          sfx.continue();
          onDismiss();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [locked, handleLock, onDismiss]);

  const displayVal = locked ? roll.roll : needle;
  const critWidth = Math.max(8, Math.floor(roll.chance * 0.25));
  const inCrit = displayVal <= critWidth;
  const inSuccess = displayVal <= roll.chance;

  const outcomeStyle =
    !locked
      ? {
          border: inCrit
            ? 'border-amber-300/80'
            : inSuccess
              ? 'border-emerald-400/55'
              : 'border-white/25',
          glow: 'shadow-[0_0_50px_rgba(251,191,36,0.2)]',
          badge: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
          accent: inCrit ? 'text-amber-300' : inSuccess ? 'text-emerald-300' : 'text-zinc-200',
        }
      : roll.outcome === 'critical'
        ? {
            border: 'border-amber-300/85',
            glow: 'shadow-[0_0_65px_rgba(251,191,36,0.38)]',
            badge: 'border-amber-300/60 bg-amber-400/20 text-amber-200',
            accent: 'text-amber-300',
          }
        : roll.outcome === 'success'
          ? {
              border: 'border-emerald-400/65',
              glow: 'shadow-[0_0_50px_rgba(52,211,153,0.26)]',
              badge: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300',
              accent: 'text-emerald-300',
            }
          : {
              border: 'border-rose-500/70',
              glow: 'shadow-[0_0_55px_rgba(244,63,94,0.28)]',
              badge: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
              accent: 'text-rose-400',
            };

  const markerLeft = `${Math.max(2, Math.min(98, displayVal))}%`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-lg p-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 16 }}
        animate={
          locked && roll.outcome === 'setback'
            ? { scale: 1, y: 0, x: [0, -8, 7, -5, 3, 0] }
            : { scale: 1, y: 0, x: 0 }
        }
        transition={{ duration: locked && roll.outcome === 'setback' ? 0.36 : 0.25 }}
        className={`w-full max-w-lg rounded-3xl border bg-zinc-950/92 backdrop-blur-2xl p-6 ${outcomeStyle.border} ${outcomeStyle.glow}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Dices className={`h-4 w-4 ${outcomeStyle.accent} ${!locked ? 'animate-pulse' : ''}`} />
            <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-300">
              {roll.tier} · Timing Roll
            </span>
          </div>
          <span className={`font-mono-meta rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] ${outcomeStyle.badge}`}>
            Window ≤ {roll.chance}
          </span>
        </div>

        <p className="mt-3 text-sm font-semibold text-white">
          {roll.choiceText}
        </p>

        {/* Interactive Timing Gauge */}
        <div className="mt-5">
          <div className="mb-2 flex items-end justify-between">
            <div className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              {locked ? 'Locked Position' : 'Hit SPACE or Click inside the zone!'}
            </div>
            <div className={`font-mono text-4xl font-black tracking-tight tabular-nums ${outcomeStyle.accent}`}>
              {displayVal}
            </div>
          </div>

          <div
            onClick={() => !locked && handleLock()}
            className={`relative h-7 w-full overflow-hidden rounded-full border border-white/20 bg-zinc-900/90 ${
              !locked ? 'cursor-pointer' : ''
            }`}
          >
            {/* Success zone */}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500/35 to-emerald-400/25 border-r-2 border-emerald-300"
              style={{ width: `${roll.chance}%` }}
            />
            {/* Golden Critical zone */}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-300/60 to-amber-400/35 border-r border-amber-200/70"
              style={{ width: `${critWidth}%` }}
            />
            {/* Sweeping / Locked Needle */}
            <div
              className={`absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-full ${
                inCrit
                  ? 'bg-amber-200 shadow-[0_0_16px_rgba(253,224,71,1)]'
                  : inSuccess
                    ? 'bg-emerald-200 shadow-[0_0_16px_rgba(52,211,153,1)]'
                    : 'bg-white shadow-[0_0_14px_rgba(255,255,255,0.95)]'
              }`}
              style={{ left: markerLeft }}
            />
          </div>

          <div className="font-mono-meta mt-2 flex justify-between text-[9px] uppercase tracking-[0.2em] text-zinc-500">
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

        {/* Result Reveal or Lock CTA */}
        <div className="mt-5 min-h-[96px]">
          {locked ? (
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
              <p className="font-prose mt-2 text-sm leading-6 text-zinc-200">{roll.narrative}</p>

              {(roll.statDelta.health || roll.statDelta.money || roll.statDelta.happiness) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {roll.statDelta.health !== undefined && (
                    <span className={`font-mono-meta rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${roll.statDelta.health > 0 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-rose-500/40 bg-rose-500/10 text-rose-300'}`}>
                      Health {roll.statDelta.health > 0 ? `+${roll.statDelta.health}` : roll.statDelta.health}
                    </span>
                  )}
                  {roll.statDelta.money !== undefined && (
                    <span className={`font-mono-meta rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${roll.statDelta.money > 0 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300' : 'border-rose-500/40 bg-rose-500/10 text-rose-300'}`}>
                      Wealth {roll.statDelta.money > 0 ? `+${roll.statDelta.money}` : roll.statDelta.money}
                    </span>
                  )}
                  {roll.statDelta.happiness !== undefined && (
                    <span className={`font-mono-meta rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${roll.statDelta.happiness > 0 ? 'border-sky-300/40 bg-sky-400/10 text-sky-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-300'}`}>
                      Happy {roll.statDelta.happiness > 0 ? `+${roll.statDelta.happiness}` : roll.statDelta.happiness}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-3">
              <button
                type="button"
                onClick={handleLock}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 py-4 text-sm font-black uppercase tracking-[0.26em] text-black shadow-[0_0_32px_rgba(251,191,36,0.45)] transition-transform active:scale-[0.98] hover:brightness-110 flex items-center justify-center gap-2"
              >
                <Crosshair className="h-4 w-4" />
                Lock Fate [Space]
              </button>
            </div>
          )}
        </div>

        {/* Interactive Fate Spark Override on Setback */}
        {locked && roll.outcome === 'setback' && fateSparks > 0 && onUseSpark && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3.5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono-meta inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Defy Fate · {fateSparks} {fateSparks === 1 ? 'Spark' : 'Sparks'}
              </span>
              {roll.roll - roll.chance <= 18 && (
                <span className="font-mono-meta text-[9px] uppercase tracking-[0.14em] text-emerald-300">
                  Near Miss! +18% wins
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {roll.roll - roll.chance <= 18 && (
                <button
                  onClick={() => onUseSpark('nudge')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-400/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200 hover:bg-emerald-400 hover:text-black transition-all"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Force Fate (+18%)
                </button>
              )}
              <button
                onClick={() => onUseSpark('reroll')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-400/15 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200 hover:bg-amber-400 hover:text-black transition-all"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Re-Roll Destiny
              </button>
            </div>
          </motion.div>
        )}

        {locked && (
          <div className="mt-5 flex justify-end">
            <button
              onClick={() => {
                sfx.continue();
                onDismiss();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.22em] text-white transition-all hover:border-amber-400 hover:bg-amber-400 hover:text-black"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default RiskRollModal;
