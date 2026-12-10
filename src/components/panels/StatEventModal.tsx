import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Sparkles, Dices } from 'lucide-react';
import type { Character } from '@/types/game';
import type { StatEvent } from '@/lib/riskEngine';
import { sfx } from '@/lib/sound';

interface StatEventModalProps {
  event: StatEvent;
  character: Character;
  onResolve: (optionId: string) => void;
}

const StatEventModal: React.FC<StatEventModalProps> = ({ event, character, onResolve }) => {
  const isCrisis = event.kind === 'crisis';

  useEffect(() => {
    if (isCrisis) {
      sfx.crisis();
    } else {
      sfx.breakthrough();
    }
  }, [isCrisis, event.id]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.94, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className={`w-full max-w-xl rounded-2xl border bg-zinc-950/95 p-6 ${
          isCrisis
            ? 'border-red-500/70 shadow-[0_0_60px_rgba(239,68,68,0.28)]'
            : 'border-amber-400/70 shadow-[0_0_60px_rgba(251,191,36,0.25)]'
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
          {isCrisis ? (
            <AlertTriangle className="h-4 w-4 text-red-400 animate-pulse" />
          ) : (
            <Sparkles className="h-4 w-4 text-amber-300" />
          )}
          <span
            className={`text-[10px] font-bold uppercase tracking-[0.28em] ${
              isCrisis ? 'text-red-400' : 'text-amber-300'
            }`}
          >
            {event.subtitle}
          </span>
        </div>

        <h3 className="font-display mt-4 text-2xl font-bold text-white sm:text-3xl">
          {event.title}
        </h3>
        <p className="font-prose mt-2 text-base leading-relaxed text-zinc-300">{event.description}</p>

        <div className="mt-5 space-y-2.5">
          {event.options.map((option, idx) => {
            const req = option.requires;
            const locked = Boolean(
              req &&
                ((req.money !== undefined && character.money < req.money) ||
                  (req.health !== undefined && character.health < req.health) ||
                  (req.happiness !== undefined && character.happiness < req.happiness)),
            );

            return (
              <button
                key={option.id}
                disabled={locked}
                onClick={() => {
                  if (locked) return;
                  sfx.choice();
                  onResolve(option.id);
                }}
                className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                  locked
                    ? 'cursor-not-allowed border-white/10 bg-white/[0.02] opacity-40'
                    : isCrisis
                      ? 'border-red-500/30 bg-red-500/[0.06] hover:border-red-400 hover:bg-red-500/15'
                      : 'border-amber-400/30 bg-amber-400/[0.06] hover:border-amber-300 hover:bg-amber-400/15'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">
                      <span className={isCrisis ? 'mr-2 text-red-400' : 'mr-2 text-amber-400'}>
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {option.label}
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">{option.description}</p>
                  </div>
                  {option.riskChance !== undefined && (
                    <span className="inline-flex shrink-0 items-center gap-1 border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                      <Dices className="h-3 w-3" />
                      {option.riskChance}%
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {locked && req && (
                    <span className="border border-white/10 bg-black/40 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                      Requires {req.money ? `Wealth ${req.money}+` : req.health ? `Health ${req.health}+` : `Happy ${req.happiness}+`}
                    </span>
                  )}
                  {!locked && option.riskChance === undefined && (
                    <>
                      {option.effects.health !== undefined && option.effects.health !== 0 && (
                        <span className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${option.effects.health > 0 ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300' : 'border-red-400/35 bg-red-500/10 text-red-300'}`}>
                          Health {option.effects.health > 0 ? `+${option.effects.health}` : option.effects.health}
                        </span>
                      )}
                      {option.effects.money !== undefined && option.effects.money !== 0 && (
                        <span className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${option.effects.money > 0 ? 'border-amber-400/35 bg-amber-400/10 text-amber-300' : 'border-red-400/35 bg-red-500/10 text-red-300'}`}>
                          Wealth {option.effects.money > 0 ? `+${option.effects.money}` : option.effects.money}
                        </span>
                      )}
                      {option.effects.happiness !== undefined && option.effects.happiness !== 0 && (
                        <span className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${option.effects.happiness > 0 ? 'border-orange-300/35 bg-orange-400/10 text-orange-200' : 'border-red-400/35 bg-red-500/10 text-red-300'}`}>
                          Happy {option.effects.happiness > 0 ? `+${option.effects.happiness}` : option.effects.happiness}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default StatEventModal;
