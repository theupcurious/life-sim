import { useRef } from 'react';
import { motion } from 'framer-motion';
import useGameStore from '@/store/gameStore';
import { Heart, Coins, Smile, RotateCcw, Share2 } from 'lucide-react';
import { getCityProfile } from '@/data/cityProfiles';
import {
  generateLifeSummary,
  getLifeEpithet,
  getReplayabilitySnapshot,
  prettifyTraceToken,
} from '@/lib/lifeSummary';
import { sfx } from '@/lib/sound';

const SummaryScreen: React.FC = () => {
  const shareRef = useRef<HTMLButtonElement>(null);
  const { character, lifeState, visitedNodes, madeDecisions, nodes, fateStats, resetGame, enterReliveMode } = useGameStore();

  const handleRelive = () => {
    sfx.relive();
    enterReliveMode();
  };

  const handleNewGame = () => {
    sfx.click();
    resetGame();
  };

  // Calculate statistics
  const visitedCount = visitedNodes.size;
  const totalNodes = nodes.length;
  const completionPercentage = totalNodes > 0 ? Math.round((visitedCount / totalNodes) * 100) : 0;

  // Get visited nodes in chronological order
  const visitedNodeList = nodes
    .filter(n => visitedNodes.has(n.id))
    .sort((a, b) => a.year - b.year || a.age - b.age);

  // Calculate life quality score
  const lifeQuality = Math.round(((character.health + character.money + character.happiness) / 3) * 20);
  const lifeEpithet = getLifeEpithet(character, lifeState, lifeQuality);
  const lifeSummary = generateLifeSummary(character, visitedNodeList, lifeQuality, lifeState);
  const replayability = getReplayabilitySnapshot(lifeState);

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

    // Atmospheric city-palette background gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, cityProfile.palette.skyTop);
    skyGrad.addColorStop(0.55, '#070709');
    skyGrad.addColorStop(1, '#000000');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = 'rgba(251,191,36,0.045)';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    // Stylized skyline silhouette band along bottom edge
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    const blocks = [
      [0, 560, 70, 70], [80, 520, 55, 110], [145, 545, 85, 85], [240, 495, 48, 135],
      [300, 540, 90, 90], [410, 515, 60, 115], [760, 510, 62, 120], [835, 540, 80, 90],
      [930, 485, 52, 145], [995, 535, 75, 95], [1080, 515, 58, 115], [1148, 550, 52, 80],
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(bx, by, bw, bh);
    }

    // Outer frame border
    ctx.strokeStyle = 'rgba(251,191,36,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Title
    ctx.font = 'bold 88px serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 22;
    ctx.fillText('IF', W / 2, 116);
    ctx.shadowBlur = 0;

    // Epithet
    ctx.fillStyle = cityProfile.palette.neon;
    ctx.font = '16px monospace';
    ctx.fillText(lifeEpithet.toUpperCase(), W / 2, 148);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2 - 280, 168); ctx.lineTo(W / 2 + 280, 168); ctx.stroke();

    // Character name & details
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px monospace';
    ctx.fillText(character.name, W / 2, 224);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '20px monospace';
    ctx.fillText(`${character.birthplace} · Age ${character.age} · ${character.occupation}`, W / 2, 258);

    // Score
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 18;
    ctx.font = 'bold 86px monospace';
    ctx.fillText(`${lifeQuality}%`, W / 2, 358);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#71717a';
    ctx.font = '15px monospace';
    ctx.fillText('LIFE QUALITY SCORE', W / 2, 386);

    // Compact stat pills
    ctx.font = '16px monospace';
    ctx.fillStyle = '#e4e4e7';
    ctx.fillText(
      `HEALTH ${character.health}/5   ·   WEALTH ${character.money}/5   ·   HAPPINESS ${character.happiness}/5`,
      W / 2,
      424,
    );

    // Summary
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '18px monospace';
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

    // Arcs footer left & Attribution footer right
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
        {/* Title */}
        <div className="shrink-0 text-center mb-4 md:mb-6">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="text-2xl md:text-4xl font-bold tracking-widest mb-1.5"
          >
            <span className="text-white">LIFE </span>
            <span className="text-amber-400">COMPLETE</span>
          </motion.h1>
          <p className="text-zinc-500 text-sm tracking-wider">
            The journey of {character.name} has ended
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {/* Life Quality Score & Epithet */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="border border-amber-400/40 bg-amber-400/10 backdrop-blur-md shadow-[0_0_20px_rgba(251,191,36,0.15)] p-4 md:p-6 mb-4 md:mb-6 text-center"
          >
            <p className="text-[11px] text-amber-300 uppercase tracking-[0.26em] mb-1">
              {lifeEpithet}
            </p>
            <p className="text-4xl md:text-5xl font-bold text-amber-400">{lifeQuality}%</p>
            <p className="text-xs text-zinc-400 mt-1.5 uppercase tracking-[0.2em]">
              {lifeQuality >= 80 ? 'A life well-lived' :
               lifeQuality >= 60 ? 'A balanced existence' :
               lifeQuality >= 40 ? 'A challenging journey' : 'A life of struggle'}
            </p>
          </motion.div>

          {/* Life Summary Obituary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="border-l-2 border-amber-400/50 bg-white/[0.02] px-4 py-3 mb-4 md:mb-6"
          >
            <p className="text-sm text-zinc-300 leading-relaxed italic">{lifeSummary}</p>
          </motion.div>

          {/* Character Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-panel p-4 md:p-6 mb-4 md:mb-6"
          >
            <div className="grid grid-cols-2 gap-3 md:gap-6">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Name</p>
                <p className="text-xl font-bold">{character.name}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Age at Passing</p>
                <p className="text-xl font-bold">{character.age} years</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Final Occupation</p>
                <p className="text-lg">{character.occupation}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Birthplace</p>
                <p className="text-lg">
                  {character.location && character.location !== character.birthplace
                    ? `${character.birthplace} → ${character.location}`
                    : character.birthplace}
                </p>
              </div>
            </div>

            {/* Final Stats */}
            <div className="mt-6 pt-6 border-t border-white/10">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3">Final Status</p>
              <div className="flex gap-4 md:gap-8 flex-wrap">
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

          {/* Replayability Recap */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="glass-panel p-4 md:p-5 mb-4 md:mb-6"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs text-amber-400 uppercase tracking-wider">Defining Arcs</p>
              <p className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                Queued {replayability.queuedConsequences} • Resolved {replayability.resolvedConsequences}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-zinc-300">
              This run was shaped most strongly by{' '}
              <span className="text-amber-300">
                {replayability.arcs.slice(0, 2).map(prettifyTraceToken).join(' and ') || 'early formative choices'}
              </span>.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {replayability.arcs.slice(0, 6).map((arc) => (
                <span
                  key={arc}
                  className="border border-amber-400/25 bg-black/40 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-amber-200"
                >
                  {prettifyTraceToken(arc)}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {replayability.tags.slice(0, 6).map((tag) => (
                <span
                  key={tag}
                  className="border border-white/10 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-zinc-400"
                >
                  {prettifyTraceToken(tag)}
                </span>
              ))}
            </div>
            {(fateStats.gamblesWon + fateStats.gamblesLost > 0 || fateStats.crisesSurvived > 0 || fateStats.breakthroughs > 0) && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-white/10 pt-3 text-center">
                <div className="border border-white/10 bg-black/30 px-2 py-2">
                  <div className="text-base font-bold text-emerald-300">
                    {fateStats.gamblesWon}/{fateStats.gamblesWon + fateStats.gamblesLost}
                  </div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">Leaps Won</div>
                </div>
                <div className="border border-white/10 bg-black/30 px-2 py-2">
                  <div className="text-base font-bold text-amber-300">{fateStats.criticals}</div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">Criticals</div>
                </div>
                <div className="border border-white/10 bg-black/30 px-2 py-2">
                  <div className="text-base font-bold text-red-400">{fateStats.crisesSurvived}</div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">Crises Survived</div>
                </div>
                <div className="border border-white/10 bg-black/30 px-2 py-2">
                  <div className="text-base font-bold text-amber-200">{fateStats.breakthroughs}</div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">Breakthroughs</div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Life Path Statistics */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-panel p-4 md:p-6 mb-4 md:mb-6"
          >
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-4">Life Path Statistics</p>
            <div className="flex justify-between items-center mb-4">
              <span className="text-zinc-400">Nodes Visited</span>
              <span className="text-amber-400 font-bold">{visitedCount} / {totalNodes}</span>
            </div>
            <div className="w-full bg-zinc-800 h-2 mb-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${completionPercentage}%` }}
                transition={{ delay: 0.6, duration: 0.8 }}
                className="h-full bg-amber-400"
              />
            </div>
            <p className="text-right text-xs text-zinc-500">{completionPercentage}% explored</p>
          </motion.div>

          {/* Full Chronological Life Timeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-panel p-4 md:p-6 mb-4 md:mb-6"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Life Timeline</p>
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-600">
                {timelineEvents.length} chapters
              </span>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {timelineEvents.map((node) => {
                const chosenId = madeDecisions.get(node.id);
                const chosen = chosenId ? node.choices?.find((c) => c.id === chosenId) : undefined;
                return (
                  <div key={node.id} className="flex gap-3 text-sm border-l border-white/10 pl-3">
                    <div className="shrink-0 w-16">
                      <span className="text-amber-400 font-mono text-xs">{node.year}</span>
                      <span className="block text-[10px] text-zinc-600">Age {node.age}</span>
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
          className="shrink-0 flex flex-col gap-3 mb-3 pt-4 sm:flex-row"
        >
          <button
            onClick={handleRelive}
            className="flex-1 game-button border-amber-400 text-amber-400"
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
          className="shrink-0 text-center"
        >
          <button
            ref={shareRef}
            onClick={handleShare}
            className="inline-flex items-center gap-2 text-zinc-500 hover:text-white text-sm transition-colors py-2"
          >
            <Share2 className="w-3 h-3" />
            Share this life
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default SummaryScreen;
