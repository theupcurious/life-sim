import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useGameStore from '@/store/gameStore';
import { Heart, Coins, Smile, RotateCcw, Share2, Compass, Sparkles, GitCompare, Users } from 'lucide-react';
import { getCityProfile } from '@/data/cityProfiles';
import {
  generateLifeSummary,
  getLifeEpithet,
  getReplayabilitySnapshot,
  prettifyTraceToken,
} from '@/lib/lifeSummary';
import { getClosestCastMember } from '@/lib/castEngine';
import { getJournalCompletion } from '@/lib/discoveryJournal';
import AgingPortrait from '@/components/visuals/AgingPortrait';
import DiscoveryJournalModal from '@/components/panels/DiscoveryJournalModal';
import { sfx } from '@/lib/sound';

const SummaryScreen: React.FC = () => {
  const shareRef = useRef<HTMLButtonElement>(null);
  const [showJournal, setShowJournal] = useState(false);

  const {
    character,
    lifeState,
    visitedNodes,
    madeDecisions,
    nodes,
    fateStats,
    cast,
    keepsakes,
    originalTimeline,
    archivedLives,
    discoveryJournal,
    resetGame,
    enterReliveMode,
  } = useGameStore();

  const handleRelive = () => {
    sfx.relive();
    enterReliveMode();
  };

  const handleNewGame = () => {
    sfx.click();
    resetGame();
  };

  const visitedCount = visitedNodes.size;
  const totalNodes = nodes.length;
  const completionPercentage = totalNodes > 0 ? Math.round((visitedCount / totalNodes) * 100) : 0;

  const visitedNodeList = nodes
    .filter(n => visitedNodes.has(n.id))
    .sort((a, b) => a.year - b.year || a.age - b.age);

  const lifeQuality = Math.round(((character.health + character.money + character.happiness) / 3) * 20);
  const lifeEpithet = getLifeEpithet(character, lifeState, lifeQuality);
  const lifeSummary = generateLifeSummary(character, visitedNodeList, lifeQuality, lifeState, { cast, keepsakes });
  const replayability = getReplayabilitySnapshot(lifeState);
  const metCast = cast.filter((m) => m.status !== 'unmet');
  const closestBond = getClosestCastMember(cast);
  const journalProgress = getJournalCompletion(discoveryJournal);

  // Detect whether this run is a Relived branch differing from its originalTimeline
  const latestArchived = archivedLives[0];
  const showParallelComparison = Boolean(
    originalTimeline &&
      latestArchived &&
      originalTimeline.id !== latestArchived.id &&
      latestArchived.isAlternateTimeline,
  );
  const qualityDiff = originalTimeline ? lifeQuality - originalTimeline.lifeQuality : 0;

  const timelineEvents = visitedNodeList.filter(
    n => n.type === 'decision' || n.type === 'milestone' || n.type === 'event'
  );

  const handleShare = async () => {
    sfx.click();
    const btn = shareRef.current;
    if (!btn) return;
    const original = btn.textContent;

    const W = 1200, H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    const cityProfile = getCityProfile(character.birthplace);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, cityProfile.palette.skyTop);
    skyGrad.addColorStop(0.55, '#070709');
    skyGrad.addColorStop(1, '#000000');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(251,191,36,0.045)';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    const blocks = [
      [0, 560, 70, 70], [80, 520, 55, 110], [145, 545, 85, 85], [240, 495, 48, 135],
      [300, 540, 90, 90], [410, 515, 60, 115], [760, 510, 62, 120], [835, 540, 80, 90],
      [930, 485, 52, 145], [995, 535, 75, 95], [1080, 515, 58, 115], [1148, 550, 52, 80],
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(bx, by, bw, bh);
    }

    ctx.strokeStyle = 'rgba(251,191,36,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.font = 'bold 88px serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 22;
    ctx.fillText('IF', W / 2, 116);
    ctx.shadowBlur = 0;

    ctx.fillStyle = cityProfile.palette.neon;
    ctx.font = '16px monospace';
    ctx.fillText(lifeEpithet.toUpperCase(), W / 2, 148);

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 280, 168); ctx.lineTo(W / 2 + 280, 168); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px serif';
    ctx.fillText(character.name, W / 2, 224);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '20px sans-serif';
    ctx.fillText(`${character.birthplace} · Age ${character.age} · ${character.occupation}`, W / 2, 258);

    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 18;
    ctx.font = 'bold 86px monospace';
    ctx.fillText(`${lifeQuality}%`, W / 2, 358);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#71717a';
    ctx.font = '15px monospace';
    ctx.fillText('LIFE QUALITY SCORE', W / 2, 386);

    ctx.font = '16px monospace';
    ctx.fillStyle = '#e4e4e7';
    ctx.fillText(
      `HEALTH ${character.health}/5   ·   WEALTH ${character.money}/5   ·   HAPPINESS ${character.happiness}/5`,
      W / 2,
      424,
    );

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = 'italic 19px serif';
    const words = lifeSummary.split(' ');
    let line = '';
    const maxW = 920;
    const lines: string[] = [];
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, 474 + i * 28));

    ctx.font = '14px monospace';
    ctx.fillStyle = 'rgba(251,191,36,0.75)';
    ctx.textAlign = 'left';
    const arcLabel = replayability.arcs.slice(0, 3).map(prettifyTraceToken).join(' · ').toUpperCase();
    if (arcLabel) {
      ctx.fillText(arcLabel, 48, H - 44);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.textAlign = 'right';
    ctx.fillText('IF by Upcurious', W - 48, H - 44);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        if (btn) btn.textContent = '✓ Copied!';
      } catch {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `if-${character.name.toLowerCase().replace(/\s+/g, '-')}.png`;
        a.click();
        URL.revokeObjectURL(url);
        if (btn) btn.textContent = '✓ Saved!';
      }
      setTimeout(() => {
        if (btn) btn.textContent = original;
      }, 2500);
    }, 'image/png');
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-transparent px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 mx-auto flex h-full w-full max-w-2xl flex-col"
      >
        {/* Title + Aging Portrait Header */}
        <div className="shrink-0 flex items-center justify-center gap-4 mb-4 md:mb-5">
          <AgingPortrait character={character} size="lg" />
          <div className="text-left">
            <motion.h1
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 }}
              className="font-display text-2xl md:text-4xl font-bold tracking-wide"
            >
              <span className="text-white">{character.name}</span>
            </motion.h1>
            <p className="font-mono-meta text-xs uppercase tracking-[0.22em] text-amber-400 mt-0.5">
              {lifeEpithet}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              {character.birthYear}–{character.birthYear + character.age} · Lived {character.age} years
            </p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1 space-y-4 md:space-y-5">
          {/* Life Quality Score */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="rounded-2xl border border-amber-400/40 bg-amber-400/10 backdrop-blur-md shadow-[0_0_24px_rgba(251,191,36,0.16)] p-4 md:p-6 text-center"
          >
            <p className="font-mono-meta text-[11px] text-amber-300 uppercase tracking-[0.24em] mb-1">
              Life Quality Score
            </p>
            <p className="font-mono-meta text-4xl md:text-5xl font-bold text-amber-400">{lifeQuality}%</p>
            <p className="text-xs text-zinc-300 mt-1.5 uppercase tracking-[0.18em]">
              {lifeQuality >= 80 ? 'A life well-lived' :
               lifeQuality >= 60 ? 'A balanced existence' :
               lifeQuality >= 40 ? 'A challenging journey' : 'A life of struggle'}
            </p>
          </motion.div>

          {/* Parallel Lives Comparison (Original vs Relived) */}
          {showParallelComparison && originalTimeline && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="glass-panel border-cyan-400/35 bg-cyan-950/25 p-4 md:p-5"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-cyan-300">
                  <GitCompare className="h-4 w-4" />
                  <span className="font-mono-meta text-xs font-bold uppercase tracking-[0.2em]">
                    Parallel Lives: Then vs. Now
                  </span>
                </div>
                <span
                  className={`font-mono-meta rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                    qualityDiff > 0
                      ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                      : qualityDiff < 0
                        ? 'border-red-400/40 bg-red-500/15 text-red-300'
                        : 'border-white/20 bg-white/5 text-zinc-300'
                  }`}
                >
                  {qualityDiff > 0 ? `+${qualityDiff}%` : `${qualityDiff}%`} Quality
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.2em] text-zinc-500">
                    Original Timeline
                  </div>
                  <div className="mt-1 font-semibold text-zinc-200">{originalTimeline.epithet}</div>
                  <div className="font-mono-meta text-xl font-bold text-zinc-300 mt-0.5">
                    {originalTimeline.lifeQuality}%
                  </div>
                  <div className="mt-1.5 text-xs text-zinc-400 space-y-0.5">
                    <div>Age {originalTimeline.age} · {originalTimeline.occupation}</div>
                    <div>{originalTimeline.location}</div>
                    <div className="font-mono-meta text-[10px] text-zinc-500">
                      H {originalTimeline.health} · W {originalTimeline.money} · J {originalTimeline.happiness}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-cyan-400/35 bg-cyan-400/[0.06] p-3">
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.2em] text-cyan-300">
                    This Relived Branch
                  </div>
                  <div className="mt-1 font-semibold text-white">{lifeEpithet}</div>
                  <div className="font-mono-meta text-xl font-bold text-amber-400 mt-0.5">
                    {lifeQuality}%
                  </div>
                  <div className="mt-1.5 text-xs text-zinc-300 space-y-0.5">
                    <div>Age {character.age} · {character.occupation}</div>
                    <div>{character.location}</div>
                    <div className="font-mono-meta text-[10px] text-cyan-200/80">
                      H {character.health} · W {character.money} · J {character.happiness}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Life Summary Obituary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="rounded-r-xl border-l-2 border-amber-400/60 bg-black/40 backdrop-blur-md px-5 py-4"
          >
            <p className="font-prose text-base text-zinc-200 leading-relaxed italic">{lifeSummary}</p>
          </motion.div>

          {/* Character Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-panel p-4 md:p-6"
          >
            <div className="grid grid-cols-2 gap-3 md:gap-6">
              <div>
                <p className="font-mono-meta text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Final Occupation</p>
                <p className="text-base font-semibold text-white">{character.occupation}</p>
              </div>
              <div>
                <p className="font-mono-meta text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Home</p>
                <p className="text-base font-semibold text-white">
                  {character.location && character.location !== character.birthplace
                    ? `${character.birthplace} → ${character.location}`
                    : character.birthplace}
                </p>
              </div>
              {closestBond && (
                <div>
                  <p className="font-mono-meta text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Closest Bond</p>
                  <p className="text-sm text-cyan-200">{closestBond.name} ({closestBond.roleLabel})</p>
                </div>
              )}
              <div>
                <p className="font-mono-meta text-[10px] text-zinc-500 uppercase tracking-wider mb-1">Traits</p>
                <p className="text-sm text-zinc-300 capitalize">{character.personality.join(' · ')}</p>
              </div>
            </div>

            {/* Final Stats */}
            <div className="mt-5 pt-5 border-t border-white/10">
              <p className="font-mono-meta text-[10px] text-zinc-500 uppercase tracking-wider mb-3">Final Status</p>
              <div className="flex gap-5 md:gap-8 flex-wrap">
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Health</p>
                  <div className="flex gap-1">
                    {Array(5).fill(0).map((_, i) => (
                      <Heart
                        key={i}
                        className={`w-5 h-5 ${
                          i < character.health ? 'text-red-400 fill-red-400' : 'text-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Wealth</p>
                  <div className="flex gap-1">
                    {Array(5).fill(0).map((_, i) => (
                      <Coins
                        key={i}
                        className={`w-5 h-5 ${
                          i < character.money ? 'text-yellow-400' : 'text-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Happiness</p>
                  <div className="flex gap-1">
                    {Array(5).fill(0).map((_, i) => (
                      <Smile
                        key={i}
                        className={`w-5 h-5 ${
                          i < character.happiness ? 'text-amber-400' : 'text-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* People Who Shaped You */}
          {metCast.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.33 }}
              className="glass-panel p-4 md:p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <Users className="h-4 w-4 text-cyan-300" />
                <p className="font-mono-meta text-xs text-cyan-300 uppercase tracking-wider">People Who Shaped You</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {metCast.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-xl border border-white/10 bg-black/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">{member.name}</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-1.5 w-1.5 rounded-full ${
                              i < member.bond ? 'bg-amber-400' : 'bg-zinc-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="font-mono-meta text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      {member.roleLabel} · {member.status}
                    </div>
                    {member.lastMoment && (
                      <p className="font-prose mt-1 text-xs italic text-zinc-400">
                        {member.lastMoment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Cherished Keepsakes */}
          {keepsakes.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34 }}
              className="glass-panel p-4 md:p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <p className="font-mono-meta text-xs text-amber-300 uppercase tracking-wider">
                  Cherished Keepsakes ({keepsakes.length})
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {keepsakes.map((ks) => (
                  <div
                    key={ks.id}
                    className="rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-amber-100">{ks.name}</span>
                      <span className="font-mono-meta text-[10px] text-amber-400">
                        {ks.earnedYear} · Age {ks.earnedAge}
                      </span>
                    </div>
                    <p className="font-prose mt-1 text-xs italic text-zinc-400">{ks.story}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Replayability Recap */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="glass-panel p-4 md:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-mono-meta text-xs text-amber-400 uppercase tracking-wider">Defining Arcs</p>
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Queued {replayability.queuedConsequences} · Resolved {replayability.resolvedConsequences}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-zinc-300">
              This run was shaped most strongly by{' '}
              <span className="text-amber-300 font-medium">
                {replayability.arcs.slice(0, 2).map(prettifyTraceToken).join(' and ') || 'early formative choices'}
              </span>.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {replayability.arcs.slice(0, 6).map((arc) => (
                <span
                  key={arc}
                  className="font-mono-meta rounded-md border border-amber-400/25 bg-black/40 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-amber-200"
                >
                  {prettifyTraceToken(arc)}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {replayability.tags.slice(0, 6).map((tag) => (
                <span
                  key={tag}
                  className="font-mono-meta rounded-md border border-white/10 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-zinc-400"
                >
                  {prettifyTraceToken(tag)}
                </span>
              ))}
            </div>
            {(fateStats.gamblesWon + fateStats.gamblesLost > 0 || fateStats.crisesSurvived > 0 || fateStats.breakthroughs > 0) && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-white/10 pt-3 text-center">
                <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-2">
                  <div className="font-mono-meta text-base font-bold text-emerald-300">
                    {fateStats.gamblesWon}/{fateStats.gamblesWon + fateStats.gamblesLost}
                  </div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-500">Leaps Won</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-2">
                  <div className="font-mono-meta text-base font-bold text-amber-300">{fateStats.criticals}</div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-500">Criticals</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-2">
                  <div className="font-mono-meta text-base font-bold text-red-400">{fateStats.crisesSurvived}</div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-500">Crises Survived</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-2">
                  <div className="font-mono-meta text-base font-bold text-amber-200">{fateStats.breakthroughs}</div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-500">Breakthroughs</div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Life Path Statistics */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-panel p-4 md:p-6"
          >
            <p className="font-mono-meta text-xs text-zinc-500 uppercase tracking-wider mb-4">Constellation Explored</p>
            <div className="flex justify-between items-center mb-4">
              <span className="text-zinc-400">Nodes Visited</span>
              <span className="font-mono-meta text-amber-400 font-bold">{visitedCount} / {totalNodes}</span>
            </div>
            <div className="w-full rounded-full bg-zinc-800 h-2 mb-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${completionPercentage}%` }}
                transition={{ delay: 0.6, duration: 0.8 }}
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400"
              />
            </div>
            <p className="font-mono-meta text-right text-xs text-zinc-500">{completionPercentage}% explored</p>
          </motion.div>

          {/* Full Chronological Life Timeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-panel p-4 md:p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="font-mono-meta text-xs text-zinc-500 uppercase tracking-wider">Life Timeline</p>
              <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-zinc-600">
                {timelineEvents.length} chapters
              </span>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {timelineEvents.map((node) => {
                const chosenId = madeDecisions.get(node.id);
                const chosen = chosenId ? node.choices?.find((c) => c.id === chosenId) : undefined;
                return (
                  <div key={node.id} className="flex gap-3 text-sm border-l border-white/15 pl-3">
                    <div className="shrink-0 w-16">
                      <span className="font-mono-meta text-amber-400 text-xs">{node.year}</span>
                      <span className="block text-[10px] text-zinc-500">Age {node.age}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-zinc-200 font-medium leading-snug">
                        {node.title || node.type}
                      </div>
                      {chosen && (
                        <div className="text-xs text-amber-300/80 mt-0.5">
                          ↳ {chosen.text}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="shrink-0 flex flex-col gap-3 mb-2 pt-4 sm:flex-row"
        >
          <button
            onClick={handleRelive}
            className="flex-1 game-button border-amber-400/70 text-amber-300"
          >
            Where to Relive?
          </button>
          <button
            onClick={handleNewGame}
            className="flex-1 game-button"
          >
            <RotateCcw className="w-4 h-4 inline mr-2" />
            New Life
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="shrink-0 flex items-center justify-center gap-6"
        >
          <button
            ref={shareRef}
            onClick={handleShare}
            className="inline-flex items-center gap-2 text-zinc-400 hover:text-white text-xs uppercase tracking-[0.16em] transition-colors py-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share this life
          </button>
          <button
            onClick={() => {
              sfx.click();
              setShowJournal(true);
            }}
            className="inline-flex items-center gap-2 text-cyan-300/80 hover:text-cyan-200 text-xs uppercase tracking-[0.16em] transition-colors py-1.5"
          >
            <Compass className="w-3.5 h-3.5" />
            Journal ({journalProgress.percent}%)
          </button>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {showJournal && (
          <DiscoveryJournalModal
            journal={discoveryJournal}
            onClose={() => setShowJournal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default SummaryScreen;
