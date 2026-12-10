import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Compass, Dices, Sparkles, ArrowRight } from 'lucide-react';
import type { Character } from '@/types/game';
import type { EraActionPrompt } from '@/lib/eraActions';

interface EraActionModalProps {
  prompt: EraActionPrompt;
  character: Character;
  onResolve: (optionId: string) => void;
}

const EraActionModal: React.FC<EraActionModalProps> = ({ prompt, character, onResolve }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onResolve('skip');
        return;
      }
      const key = e.key.toLowerCase();
      const idx = ['1', '2', '3', '4'].indexOf(key);
      if (idx >= 0 && idx < prompt.options.length) {
        const picked = prompt.options[idx];
        const req = picked.requires;
        const locked = Boolean(
          req &&
            ((req.money !== undefined && character.money < req.money) ||
              (req.health !== undefined && character.health < req.health) ||
              (req.happiness !== undefined && character.happiness < req.happiness)),
        );
        if (!locked) {
          e.preventDefault();
          onResolve(picked.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prompt, character.money, character.health, character.happiness, onResolve]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-xl rounded-2xl border border-amber-400/40 bg-zinc-950/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8),0_0_50px_rgba(251,191,36,0.16)]"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-amber-400" />
            <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-amber-300">
              {prompt.subtitle}
            </span>
          </div>
          <button
            onClick={() => onResolve('skip')}
            className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-200 transition-colors"
          >
            Skip [Esc]
          </button>
        </div>

        <h3 className="font-display mt-4 text-2xl font-bold text-white">
          {prompt.eraTitle}
        </h3>
        <p className="font-prose mt-1.5 text-[15px] leading-relaxed text-zinc-300">
          {prompt.description}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {prompt.options.map((option, idx) => {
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
                onClick={() => !locked && onResolve(option.id)}
                className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                  locked
                    ? 'cursor-not-allowed border-white/10 bg-white/[0.02] opacity-40'
                    : 'border-white/15 bg-white/[0.03] hover:border-amber-400/70 hover:bg-amber-400/10'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-meta text-[10px] font-bold text-amber-400">
                      0{idx + 1}
                    </span>
                    {option.riskChance !== undefined ? (
                      <span className="font-mono-meta inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        <Dices className="h-2.5 w-2.5" />
                        {option.riskChance}%
                      </span>
                    ) : option.eraBonus ? (
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 text-zinc-600 group-hover:text-amber-300 transition-colors" />
                    )}
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-white leading-snug">
                    {option.label}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {option.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-white/10">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.14em] text-amber-300/90">
                    {locked && req?.money ? `Requires Wealth ${req.money}+` : option.tag}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default EraActionModal;
