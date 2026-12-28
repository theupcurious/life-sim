import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Share2, Plane, DollarSign, Briefcase, HeartHandshake, Battery, Users } from 'lucide-react';
import useOneYearStore from '@/store/oneYearStore';
import {
  CAREER_TRACKS,
  CITY_LIVING_CONFIGS,
  computeYearScore,
  evaluateYearGoal,
  getYearEpithet,
} from '@/data/oneYearEngine';
import AgingPortrait from '@/components/visuals/AgingPortrait';
import { sfx } from '@/lib/sound';
import { createYearShareCard, shareYearCard, type ShareOutcome } from '@/lib/yearShareCard';

const SHARE_LABELS: Record<ShareOutcome | 'idle', string> = {
  idle: 'Share Your Year',
  cancelled: 'Share Your Year',
  shared: 'Shared',
  copied: 'Picture Copied',
  saved: 'Picture Saved',
};

const YearSummaryScreen: React.FC = () => {
  const {
    player,
    cast,
    history,
    leapsWon,
    endingChoiceId,
    goToCreate,
    rewindToMonth,
    returnToTitle,
  } = useOneYearStore();

  const score = computeYearScore(player, cast);
  const epithet = getYearEpithet(player, endingChoiceId, score);
  const goalEval = evaluateYearGoal(player, cast, leapsWon);
  const trackDef = CAREER_TRACKS.find((t) => t.id === player.track) ?? CAREER_TRACKS[0];
  const cityCfg = CITY_LIVING_CONFIGS[player.city];
  const sortedCast = [...cast].sort((a, b) => b.bond - a.bond);

  const endingLine =
    endingChoiceId === 'm12-stay'
      ? `You signed a fresh lease in ${cityCfg.neighborhood}. ${player.city} isn't an experiment anymore — it's home.`
      : endingChoiceId === 'm12-next-city'
        ? `You zipped up one suitcase with a sharper eye and a bolder heart, already scanning flights to your next skyline.`
        : `You boarded the flight home carrying twelve months of rain, late trains, and a version of yourself that didn't exist in January.`;

  const topBond = sortedCast[0];
  const closestBond = topBond && topBond.bond > 0 ? `${topBond.name}, ${topBond.roleLabel.toLowerCase()}` : null;
  const goalLine = goalEval.isComplete
    ? `${goalEval.goalLabel}, goal fulfilled`
    : `${goalEval.goalLabel}, ${goalEval.completedCount} of ${goalEval.stages.length} stages`;

  // Drawn ahead of the tap, because browsers only allow sharing and copying right after one
  const [shareCard, setShareCard] = useState<Blob | null>(null);
  const [shareState, setShareState] = useState<ShareOutcome | 'idle'>('idle');
  useEffect(() => {
    let stale = false;
    void createYearShareCard({
      player,
      roleTitle: trackDef.roleTitle,
      epithet,
      score,
      goalLine,
      endingLine,
      closestBond,
    }).then((blob) => {
      if (!stale) setShareCard(blob);
    });
    return () => {
      stale = true;
    };
  }, [player, trackDef.roleTitle, epithet, score, goalLine, endingLine, closestBond]);

  useEffect(() => {
    if (shareState === 'idle') return;
    const t = window.setTimeout(() => setShareState('idle'), 2500);
    return () => window.clearTimeout(t);
  }, [shareState]);

  const handleShare = async () => {
    if (!shareCard) return;
    sfx.click();
    setShareState(await shareYearCard(shareCard, player.name));
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-transparent px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 mx-auto max-w-2xl space-y-5 pb-10"
      >
        {/* Header */}
        <div className="flex items-center justify-center gap-4">
          <AgingPortrait
            character={{
              name: player.name,
              gender: player.gender,
              birthplace: player.city,
              location: player.city,
              birthYear: 2001,
              age: 27,
              health: Math.ceil(player.energy / 20),
              money: Math.min(5, Math.max(0, Math.floor(player.cash / 2500))),
              happiness: Math.ceil(player.belonging / 20),
              occupation: trackDef.roleTitle,
              personality: player.traits,
              skills: [],
            }}
            size="lg"
          />
          <div>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.26em] text-amber-300">
              Year in Review · {player.city}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">{player.name}</h1>
            <p className="font-mono-meta text-xs uppercase tracking-[0.2em] text-cyan-200 mt-0.5">
              {epithet}
            </p>
          </div>
        </div>

        {/* Score & Outcome */}
        <div className="rounded-3xl border border-amber-400/40 bg-zinc-950/75 p-6 text-center backdrop-blur-2xl shadow-[0_0_40px_rgba(251,191,36,0.16)]">
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.26em] text-amber-300">
            Year Score · {goalEval.isComplete ? 'Goal Fulfilled ✦' : `${goalEval.completedCount}/3 Goal Stages`}
          </p>
          <p className="font-mono-meta mt-1 text-5xl font-black text-amber-300">{score}%</p>
          <p className="font-prose mt-3 text-base italic text-zinc-200 leading-relaxed">
            {endingLine}
          </p>
        </div>

        {/* Final Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="glass-panel p-4 text-center">
            <DollarSign className="mx-auto h-4 w-4 text-emerald-300 mb-1" />
            <div className="font-mono-meta text-lg font-bold text-white">${player.cash.toLocaleString()}</div>
            <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-400">Final Cash</div>
          </div>
          <div className="glass-panel p-4 text-center">
            <Briefcase className="mx-auto h-4 w-4 text-amber-300 mb-1" />
            <div className="font-mono-meta text-lg font-bold text-white">{player.career}/100</div>
            <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-400">Career</div>
          </div>
          <div className="glass-panel p-4 text-center">
            <HeartHandshake className="mx-auto h-4 w-4 text-fuchsia-300 mb-1" />
            <div className="font-mono-meta text-lg font-bold text-white">{player.belonging}/100</div>
            <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-400">Belonging</div>
          </div>
          <div className="glass-panel p-4 text-center">
            <Battery className="mx-auto h-4 w-4 text-sky-300 mb-1" />
            <div className="font-mono-meta text-lg font-bold text-white">{player.energy}/100</div>
            <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-400">Energy</div>
          </div>
        </div>

        {/* People You Met */}
        <div className="glass-panel p-5">
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-cyan-300" />
            <span className="font-mono-meta text-xs uppercase tracking-[0.2em] text-cyan-200">
              Your {player.city} Circle
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {sortedCast.map((m) => (
              <div key={m.id} className="rounded-xl border border-white/10 bg-black/45 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{m.name}</span>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={`h-1.5 w-1.5 rounded-full ${i < m.bond ? 'bg-amber-400' : 'bg-zinc-700'}`} />
                    ))}
                  </div>
                </div>
                <div className="font-mono-meta text-[9px] uppercase tracking-[0.14em] text-zinc-400 mt-0.5">
                  {m.roleLabel}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 12-Month Timeline with 1-Click What-If Rewind */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono-meta text-xs uppercase tracking-[0.2em] text-amber-300">
              Your 12 Months · Tap Any Month to Rewind
            </span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {history.map((h) => (
              <button
                key={h.monthName}
                type="button"
                onClick={() => rewindToMonth(h.month)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-left hover:border-cyan-400/60 hover:bg-cyan-950/30 transition-all group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-meta text-[10px] font-bold uppercase text-amber-300">
                      {h.monthName}
                    </span>
                    <span className="text-xs font-semibold text-white truncate">{h.chapterTitle}</span>
                  </div>
                  <div className="text-xs text-zinc-400 truncate mt-0.5">↳ {h.choiceTitle}</div>
                </div>
                <span className="font-mono-meta shrink-0 text-[9px] uppercase tracking-[0.16em] text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  ↺ Rewind
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Share Card */}
        <button
          type="button"
          onClick={handleShare}
          disabled={!shareCard}
          aria-live="polite"
          className="w-full rounded-2xl border border-amber-400/50 bg-black/55 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-amber-200 backdrop-blur-xl hover:bg-amber-400/15 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
        >
          <Share2 className="h-4 w-4" />
          {SHARE_LABELS[shareState]}
        </button>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => rewindToMonth(6)}
            className="flex-1 rounded-2xl border border-cyan-400/50 bg-cyan-950/50 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-cyan-200 hover:bg-cyan-400 hover:text-black transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            What If? Rewind to June
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.milestone();
              goToCreate();
            }}
            className="flex-1 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 py-3.5 text-xs font-black uppercase tracking-[0.22em] text-black shadow-[0_0_28px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2"
          >
            <Plane className="h-4 w-4" />
            Move to a New City
          </button>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              sfx.click();
              returnToTitle();
            }}
            className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-zinc-400 hover:text-white"
          >
            Back to Title Screen
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default YearSummaryScreen;
