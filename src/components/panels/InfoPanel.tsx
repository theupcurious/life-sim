import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Character, StoryNode } from '@/types/game';
import type { FateStats, StatDelta } from '@/store/gameStore';
import { Heart, Coins, Smile, ChevronDown, ChevronUp, Check, Dices, Users, Sparkles, X, RotateCcw, Zap, Target, Flame } from 'lucide-react';
import SceneStage from './SceneStage';
import AgingPortrait from '@/components/visuals/AgingPortrait';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import { getReplayabilitySnapshot, prettifyTraceToken } from '@/lib/lifeSummary';
import { evaluateChoiceRisk } from '@/lib/riskEngine';
import { getCastNarrativeNote, type CastMember } from '@/lib/castEngine';
import type { Keepsake } from '@/lib/keepsakes';
import type { EraBonus } from '@/lib/eraActions';
import { evaluateDreamQuest } from '@/lib/dreamQuest';
import { generateWildcardChoice, getChoiceSynergies, type WildcardChoice } from '@/lib/wildcards';
import { sfx } from '@/lib/sound';

interface InfoPanelProps {
  character: Character;
  currentNode: StoryNode | undefined;
  causalityState?: unknown;
  showCausality: boolean;
  onToggleCausality: () => void;
  onChoice: (choiceId: string) => void;
  onNext: () => void;
  onRelive: () => void;
  isReliveMode: boolean;
  gameEnded: boolean;
  lastStatDelta?: StatDelta | null;
  triedChoiceIds?: string[];
  modalOpen?: boolean;
  cast?: CastMember[];
  keepsakes?: Keepsake[];
  eraBonus?: EraBonus | null;
  recentKeepsake?: Keepsake | null;
  onDismissKeepsake?: () => void;
  fateSparks?: number;
  rewindCharges?: number;
  canMidRunRewind?: boolean;
  onMidRunRewind?: () => void;
  textSpeed?: 'instant' | 'fast' | 'cinematic';
  onCycleTextSpeed?: () => void;
  citiesLived?: string[];
  fateStats?: FateStats;
  visitedCount?: number;
  recentDreamMilestone?: { title: string; reward: string } | null;
  onDismissDreamMilestone?: () => void;
  onWildcardChoice?: (wildcard: WildcardChoice) => void;
}

function lifeStageLabel(age: number, occupation: string): string {
  if (occupation && occupation !== 'Newborn') return occupation;
  if (age < 2)  return 'Newborn';
  if (age < 6)  return 'Child';
  if (age < 13) return 'Kid';
  if (age < 18) return 'Teenager';
  if (age < 22) return 'Young Adult';
  return 'Finding Their Way';
}

// Typewriter effect component with instant-skip support
const TypewriterText: React.FC<{
  text: string;
  speed?: number;
  skipped: boolean;
  onComplete?: () => void;
}> = ({ text, speed = 22, skipped, onComplete }) => {
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    if (skipped) return;
    let index = 0;

    const timer = setInterval(() => {
      index++;
      if (index >= text.length) {
        setCharCount(text.length);
        clearInterval(timer);
        onComplete?.();
      } else {
        setCharCount(index);
      }
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed, skipped, onComplete]);

  const isComplete = skipped || charCount >= text.length;
  const displayedText = isComplete ? text : text.slice(0, charCount);

  return (
    <span>
      {displayedText}
      {!isComplete && <span className="animate-pulse text-amber-400">|</span>}
    </span>
  );
};

const StatDeltaBadge: React.FC<{ value?: number; nodeKey: string }> = ({ value, nodeKey }) => {
  if (!value) return null;
  const positive = value > 0;
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={`${nodeKey}-${value}`}
        initial={{ opacity: 0, y: 6, scale: 0.85 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.3 }}
        className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${
          positive
            ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40'
            : 'bg-red-500/20 text-red-300 border border-red-400/40'
        }`}
      >
        {positive ? `+${value}` : value}
      </motion.span>
    </AnimatePresence>
  );
};

const InfoPanel: React.FC<InfoPanelProps> = ({
  character,
  currentNode,
  causalityState,
  showCausality,
  onToggleCausality,
  onChoice,
  onNext,
  onRelive,
  isReliveMode,
  gameEnded,
  lastStatDelta,
  triedChoiceIds = [],
  modalOpen = false,
  cast = [],
  keepsakes = [],
  eraBonus = null,
  recentKeepsake = null,
  onDismissKeepsake,
  fateSparks = 2,
  rewindCharges = 2,
  canMidRunRewind = false,
  onMidRunRewind,
  textSpeed = 'fast',
  onCycleTextSpeed,
  citiesLived = [],
  fateStats = { gamblesWon: 0, gamblesLost: 0, criticals: 0, crisesSurvived: 0, breakthroughs: 0 },
  visitedCount = 1,
  recentDreamMilestone = null,
  onDismissDreamMilestone,
  onWildcardChoice,
}) => {
  const [mobileChoicesNodeId, setMobileChoicesNodeId] = useState<string | null>(null);
  const [skippedNodeId, setSkippedNodeId] = useState<string | null>(null);
  const [typingDoneNodeId, setTypingDoneNodeId] = useState<string | null>(null);
  const [showCircle, setShowCircle] = useState(false);

  const typewriterSpeedMs = textSpeed === 'instant' ? 0 : textSpeed === 'fast' ? 9 : 22;

  useEffect(() => {
    if (!recentKeepsake || !onDismissKeepsake) return;
    const timer = setTimeout(() => {
      onDismissKeepsake();
    }, 4500);
    return () => clearTimeout(timer);
  }, [recentKeepsake, onDismissKeepsake]);

  useEffect(() => {
    if (!recentDreamMilestone || !onDismissDreamMilestone) return;
    const timer = setTimeout(() => {
      onDismissDreamMilestone();
    }, 4500);
    return () => clearTimeout(timer);
  }, [recentDreamMilestone, onDismissDreamMilestone]);

  const handleTypingComplete = useCallback(() => {
    if (currentNode) {
      setTypingDoneNodeId(currentNode.id);
    }
  }, [currentNode]);

  const handleSkipTyping = useCallback(() => {
    if (!currentNode) return;
    setSkippedNodeId(currentNode.id);
    setTypingDoneNodeId(currentNode.id);
  }, [currentNode]);

  const handleChoiceClick = useCallback((choiceId: string) => {
    setMobileChoicesNodeId(null);
    setShowCircle(false);
    onChoice(choiceId);
  }, [onChoice]);

  const isChoiceLocked = useCallback((choice: NonNullable<StoryNode['choices']>[number]) => {
    const req = choice.requires;
    if (!req) return false;
    return (
      (req.money !== undefined && character.money < req.money) ||
      (req.health !== undefined && character.health < req.health) ||
      (req.happiness !== undefined && character.happiness < req.happiness)
    );
  }, [character.health, character.money, character.happiness]);

  // Keyboard shortcuts: Space/Enter to skip typing or continue; 1-4 / A-D to select choices
  useEffect(() => {
    if (!currentNode || gameEnded || isReliveMode || modalOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      const isTypingDone = typingDoneNodeId === currentNode.id;

      if (e.key === ' ' || e.key === 'Enter') {
        if (!isTypingDone) {
          e.preventDefault();
          handleSkipTyping();
          return;
        }
        if (currentNode.type !== 'decision') {
          e.preventDefault();
          onNext();
        }
        return;
      }

      if (currentNode.type === 'decision' && currentNode.choices) {
        const keyLower = e.key.toLowerCase();
        const numIndex = ['1', '2', '3', '4'].indexOf(keyLower);
        const letterIndex = ['a', 'b', 'c', 'd'].indexOf(keyLower);
        const idx = numIndex >= 0 ? numIndex : letterIndex;
        if (idx >= 0 && idx < currentNode.choices.length) {
          const picked = currentNode.choices[idx];
          if (!isChoiceLocked(picked)) {
            e.preventDefault();
            handleChoiceClick(picked.id);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentNode,
    gameEnded,
    isReliveMode,
    typingDoneNodeId,
    handleSkipTyping,
    handleChoiceClick,
    isChoiceLocked,
    onNext,
    modalOpen,
  ]);

  const renderHearts = () => {
    return Array(5).fill(0).map((_, i) => (
      <Heart
        key={i}
        className={`w-4 h-4 transition-colors duration-300 ${
          i < character.health 
            ? 'text-red-400 fill-red-400' 
            : 'text-zinc-700'
        }`}
      />
    ));
  };

  const renderMoney = () => {
    return Array(5).fill(0).map((_, i) => (
      <Coins
        key={i}
        className={`w-4 h-4 transition-colors duration-300 ${
          i < character.money 
            ? 'text-yellow-400' 
            : 'text-zinc-700'
        }`}
      />
    ));
  };

  const renderHappiness = () => {
    return Array(5).fill(0).map((_, i) => (
      <Smile
        key={i}
        className={`w-4 h-4 transition-colors duration-300 ${
          i < character.happiness 
            ? 'text-amber-400' 
            : 'text-zinc-700'
        }`}
      />
    ));
  };

  if (!currentNode) {
    return (
      <div className="info-panel h-full flex items-center justify-center">
        <p className="text-zinc-500">Loading...</p>
      </div>
    );
  }

  const agePercent = Math.min(100, (character.age / 90) * 100);
  const showChoices = currentNode.type === 'decision' && !!currentNode.choices;
  const isDecisionNode = currentNode.type === 'decision' && !!currentNode.choices;
  const {
    arcs,
    tags,
    queuedConsequences,
    resolvedConsequences,
  } = getReplayabilitySnapshot(causalityState);
  const tracePill = arcs[0] ?? tags[0] ?? currentNode.category;
  const isMobileChoicesOpen = mobileChoicesNodeId === currentNode.id;
  const sceneHeight = isDecisionNode
    ? 'clamp(124px, 19vh, 188px)'
    : 'clamp(168px, 26vh, 258px)';
  const activeDelta = lastStatDelta && lastStatDelta.nodeId === currentNode.id ? lastStatDelta : null;
  const triedSet = new Set(triedChoiceIds);
  const metCast = cast.filter((m) => m.status !== 'unmet');
  const castNarrativeNote = getCastNarrativeNote(cast, currentNode);
  const featuredCastMember = castNarrativeNote
    ? metCast.find((m) => castNarrativeNote.includes(m.name)) ?? metCast[0] ?? null
    : null;
  const dreamQuest = evaluateDreamQuest({
    character,
    cast,
    keepsakes,
    fateStats,
    citiesLived: citiesLived.length > 0 ? citiesLived : [character.birthplace],
    visitedCount,
  });
  const wildcardChoice =
    showChoices && onWildcardChoice ? generateWildcardChoice(currentNode, character) : null;

  const renderedChoices = showChoices && currentNode.choices
    ? currentNode.choices.map((choice, index) => {
        const req = choice.requires;
        const locked = isChoiceLocked(choice);
        const lockReason = locked && req
          ? `Requires ${req.money !== undefined && character.money < req.money ? `Wealth ${req.money}+` : req.health !== undefined && character.health < req.health ? `Health ${req.health}+` : `Happiness ${req.happiness}+`}`
          : null;
        const wasTried = triedSet.has(choice.id);
        const risk = !locked
          ? evaluateChoiceRisk(choice, currentNode, character, { cast, keepsakes, eraBonus })
          : null;
        const synergies = !locked ? getChoiceSynergies(choice, character) : [];
        const oddsColor = risk
          ? risk.chance >= 70
            ? 'border-emerald-400/45 bg-emerald-400/12 text-emerald-300'
            : risk.chance >= 50
              ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
              : 'border-red-400/50 bg-red-500/15 text-red-300'
          : '';

        return (
          <motion.button
            key={choice.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.14 + index * 0.05 }}
            onClick={() => !locked && handleChoiceClick(choice.id)}
            disabled={!!locked}
            className={`choice-button text-left ${locked ? 'cursor-not-allowed opacity-40' : ''} ${risk ? 'border-amber-400/35 hover:border-amber-300' : ''}`}
          >
            <div className="flex items-start gap-3">
              <span className="font-mono-meta mt-0.5 shrink-0 text-xs font-bold text-amber-400">
                {String.fromCharCode(65 + index)}.
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[15px] font-semibold leading-snug text-white">
                    {choice.text}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {risk && (
                      <span
                        title={risk.modifiers.map((m) => `${m.label} ${m.delta > 0 ? `+${m.delta}%` : `${m.delta}%`}`).join(', ') || risk.tier}
                        className={`font-mono-meta inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${oddsColor}`}
                      >
                        <Dices className="h-3 w-3" />
                        {risk.chance}%
                      </span>
                    )}
                    {wasTried && (
                      <span className="font-mono-meta inline-flex shrink-0 items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-400/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-cyan-300">
                        <Check className="h-2.5 w-2.5" />
                        Tried
                      </span>
                    )}
                  </div>
                </div>
                {choice.description && (
                  <div className="mt-1 text-xs leading-5 text-zinc-400">
                    {choice.description}
                  </div>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {synergies.map((syn) => (
                    <span
                      key={syn.label}
                      className={`font-mono-meta inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${
                        syn.kind === 'trait'
                          ? 'border-fuchsia-400/40 bg-fuchsia-400/15 text-fuchsia-200'
                          : 'border-cyan-400/40 bg-cyan-400/12 text-cyan-200'
                      }`}
                    >
                      ✦ {syn.label}
                    </span>
                  ))}
                  {risk && risk.modifiers.slice(0, 3).map((mod) => (
                    <span
                      key={mod.label}
                      className={`font-mono-meta rounded-md border px-2 py-0.5 text-[10px] tracking-[0.06em] ${
                        mod.delta > 0
                          ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                          : 'border-red-400/30 bg-red-500/10 text-red-300'
                      }`}
                    >
                      {mod.label} {mod.delta > 0 ? `+${mod.delta}%` : `${mod.delta}%`}
                    </span>
                  ))}
                  {lockReason && (
                    <span className="font-mono-meta rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                      {lockReason}
                    </span>
                  )}
                  {!locked && choice.effects.health !== undefined && (
                    <span className={`font-mono-meta rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] ${choice.effects.health > 0 ? 'border-green-400/30 bg-green-400/10 text-green-300' : 'border-red-400/25 bg-red-500/10 text-red-300'}`}>
                      Health {choice.effects.health > 0 ? '+' : ''}{choice.effects.health}
                    </span>
                  )}
                  {!locked && choice.effects.money !== undefined && (
                    <span className={`font-mono-meta rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] ${choice.effects.money > 0 ? 'border-amber-400/35 bg-amber-400/10 text-amber-300' : 'border-red-400/25 bg-red-500/10 text-red-300'}`}>
                      Wealth {choice.effects.money > 0 ? '+' : ''}{choice.effects.money}
                    </span>
                  )}
                  {!locked && choice.effects.happiness !== undefined && (
                    <span className={`font-mono-meta rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] ${choice.effects.happiness > 0 ? 'border-orange-300/35 bg-orange-300/10 text-orange-200' : 'border-red-400/25 bg-red-500/10 text-red-300'}`}>
                      Happy {choice.effects.happiness > 0 ? '+' : ''}{choice.effects.happiness}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.button>
        );
      })
    : null;
  const choiceCount = currentNode.choices?.length ?? 0;

  return (
    <div className="info-panel h-full flex flex-col overflow-hidden">
      {/* Header - Character Info */}
      <div className="border-b border-white/20 pb-2 mb-2">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <AgingPortrait character={character} />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold tracking-[0.18em] leading-tight uppercase text-zinc-100 md:text-base">{character.name}</h2>
              <p className="truncate text-[11px] text-zinc-400">{lifeStageLabel(character.age, character.occupation)}</p>
            </div>
          </div>
          <div className="pt-0.5 text-center">
            <div className="font-mono-meta inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/5 px-3 py-1 text-[12px] font-bold tracking-[0.22em] text-white md:text-[13px]">
              {currentNode.year}
            </div>
          </div>
          <div className="text-right text-[11px] text-zinc-400">
            <p className="font-mono-meta text-sm font-bold leading-tight text-zinc-100 md:text-base">{character.age} yrs</p>
            <p>{character.location}</p>
          </div>
        </div>

        {/* Age timeline bar */}
        <div className={`mt-2 ${isDecisionNode ? 'hidden sm:block' : ''}`}>
          <div className="mb-1 flex items-center justify-between text-[9px] uppercase tracking-[0.22em] text-zinc-500">
            <span>Birth</span>
            <span className="font-mono-meta text-amber-300/80">Age {character.age}</span>
          </div>
          <div className="relative w-full h-1.5 rounded-full bg-white/[0.08] overflow-visible">
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.55)] transition-all duration-700"
              style={{ width: `${agePercent}%` }}
            />
            <div
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-100 bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)] transition-all duration-700"
              style={{ left: `${agePercent}%` }}
            />
            {[20, 40, 60, 80].map(tick => (
              <div
                key={tick}
                className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-white/25"
                style={{ left: `${(tick / 90) * 100}%` }}
              />
            ))}
          </div>
        </div>

        {/* Stats with animated deltas, Fate Sparks, Mid-Run Rewind, and Dream Quest */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <div className={`flex items-center gap-1 rounded-full border px-2.5 py-1 backdrop-blur-md transition-all ${
              character.health <= 1
                ? 'animate-pulse border-red-400/50 bg-red-950/40 shadow-[0_0_14px_rgba(248,113,113,0.28)]'
                : 'border-white/10 bg-white/[0.04]'
            }`}>
              <span className={`font-mono-meta text-[9px] mr-0.5 uppercase tracking-wider ${character.health <= 1 ? 'text-red-300 font-bold' : 'text-zinc-400'}`}>Health</span>
              {renderHearts()}
              <StatDeltaBadge value={activeDelta?.health} nodeKey={`h-${currentNode.id}`} />
            </div>
            <div className={`flex items-center gap-1 rounded-full border px-2.5 py-1 backdrop-blur-md transition-all ${
              character.money === 0 && character.age >= 16
                ? 'animate-pulse border-red-400/50 bg-red-950/40 shadow-[0_0_14px_rgba(248,113,113,0.28)]'
                : 'border-white/10 bg-white/[0.04]'
            }`}>
              <span className={`font-mono-meta text-[9px] mr-0.5 uppercase tracking-wider ${character.money === 0 && character.age >= 16 ? 'text-red-300 font-bold' : 'text-zinc-400'}`}>Wealth</span>
              {renderMoney()}
              <StatDeltaBadge value={activeDelta?.money} nodeKey={`m-${currentNode.id}`} />
            </div>
            <div className={`flex items-center gap-1 rounded-full border px-2.5 py-1 backdrop-blur-md transition-all ${
              character.happiness <= 1
                ? 'animate-pulse border-red-400/50 bg-red-950/40 shadow-[0_0_14px_rgba(248,113,113,0.28)]'
                : 'border-white/10 bg-white/[0.04]'
            }`}>
              <span className={`font-mono-meta text-[9px] mr-0.5 uppercase tracking-wider ${character.happiness <= 1 ? 'text-red-300 font-bold' : 'text-zinc-400'}`}>Happy</span>
              {renderHappiness()}
              <StatDeltaBadge value={activeDelta?.happiness} nodeKey={`hp-${currentNode.id}`} />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              title="Fate Sparks: spend on a failed Fate Roll to Force Fate (+18%) or Re-Roll Destiny"
              className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200"
            >
              <Sparkles className="h-3 w-3 text-amber-300" />
              {fateSparks}/3
            </span>

            {canMidRunRewind && onMidRunRewind && (
              <button
                type="button"
                onClick={onMidRunRewind}
                title={`What If? Rewind to your previous crossroad (${rewindCharges} left)`}
                className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-400/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-400 hover:text-black transition-all"
              >
                <RotateCcw className="h-3 w-3" />
                <span>What If?</span>
                <span className="opacity-75">· {rewindCharges}</span>
              </button>
            )}

            {onCycleTextSpeed && (
              <button
                type="button"
                onClick={onCycleTextSpeed}
                title="Cycle text speed (Fast / Instant / Cinematic)"
                className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-2 py-1 text-[9px] uppercase tracking-[0.16em] text-zinc-300 hover:border-amber-400/60 hover:text-amber-200 transition-all"
              >
                <Zap className="h-2.5 w-2.5 text-amber-300" />
                {textSpeed}
              </button>
            )}
          </div>
        </div>

        {/* Live Childhood Dream Quest Strip */}
        <div className={`mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-1.5 ${isDecisionNode ? 'hidden sm:flex' : 'flex'}`}>
          <div className="flex min-w-0 items-center gap-2">
            <Target className={`h-3.5 w-3.5 shrink-0 ${dreamQuest.isComplete ? 'text-amber-300' : 'text-cyan-300'}`} />
            <span className="font-mono-meta shrink-0 text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200">
              Dream · {dreamQuest.dreamLabel}
            </span>
            <span className="truncate text-[11px] text-zinc-400">
              {dreamQuest.nextStage ? `Next: ${dreamQuest.nextStage.hint}` : 'Dream Fulfilled ✦'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {dreamQuest.stages.map((s) => (
              <span
                key={s.index}
                title={`${s.title}: ${s.hint}`}
                className={`h-2 w-4 rounded-full transition-all ${
                  s.completed
                    ? 'bg-gradient-to-r from-cyan-400 to-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.65)]'
                    : 'bg-white/15'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Personality Tags */}
        {character.personality.length > 0 && (
          <p className={`mt-2 text-[10px] uppercase tracking-[0.18em] text-zinc-500 ${isDecisionNode ? 'hidden sm:block' : ''}`}>
            {character.personality.join(' • ')}
          </p>
        )}
      </div>

      {/* Cinematic Illustrated Scene Stage */}
      <div
        className="shrink-0 mb-2.5 flex w-full justify-center overflow-hidden rounded-2xl border border-white/20 bg-zinc-950 shadow-[0_14px_38px_rgba(0,0,0,0.68),0_0_0_1px_rgba(255,255,255,0.06)_inset]"
        style={{ minHeight: isDecisionNode ? '128px' : '168px', height: sceneHeight }}
      >
        <SceneStage
          node={currentNode}
          birthplace={character.birthplace}
          location={character.location}
          isCrisis={character.health === 0 || character.happiness === 0}
        />
      </div>

      {/* Dream Milestone Toast */}
      <AnimatePresence>
        {recentDreamMilestone && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-2 shrink-0 flex items-center justify-between gap-2 rounded-xl border border-amber-400/55 bg-amber-950/60 px-3 py-2 backdrop-blur-md shadow-[0_0_24px_rgba(251,191,36,0.22)]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Target className="h-4 w-4 shrink-0 text-amber-300" />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-amber-100">
                  Dream Stage Reached: {recentDreamMilestone.title}
                  <span className="font-mono-meta ml-2 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                    {recentDreamMilestone.reward}
                  </span>
                </div>
              </div>
            </div>
            {onDismissDreamMilestone && (
              <button
                onClick={onDismissDreamMilestone}
                className="shrink-0 rounded p-1 text-amber-300/70 hover:text-white"
                aria-label="Dismiss dream milestone"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Earned Keepsake Toast */}
      <AnimatePresence>
        {recentKeepsake && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-2 shrink-0 flex items-center justify-between gap-2 rounded-xl border border-cyan-400/45 bg-cyan-950/55 px-3 py-2 backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-cyan-100">
                  Keepsake Earned: {recentKeepsake.name}
                  <span className="font-mono-meta ml-1.5 text-[10px] text-cyan-300">
                    +{recentKeepsake.bonusChance}% odds
                  </span>
                </div>
                <p className="font-prose truncate text-[11px] italic text-cyan-200/75">
                  {recentKeepsake.story}
                </p>
              </div>
            </div>
            {onDismissKeepsake && (
              <button
                onClick={onDismissKeepsake}
                className="shrink-0 rounded p-1 text-cyan-300/70 hover:text-white"
                aria-label="Dismiss keepsake"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-2 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em]">
        <div className="flex min-w-0 items-center gap-2.5">
          {currentNode.category && (
            <span className="font-mono-meta shrink-0 text-amber-400">{currentNode.category}</span>
          )}
          <span className="truncate text-zinc-500">{prettifyTraceToken(tracePill)}</span>
          {eraBonus && (
            <span className="font-mono-meta hidden sm:inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] text-emerald-300">
              +{eraBonus.delta}% {eraBonus.label}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {(metCast.length > 0 || keepsakes.length > 0) && (
            <button
              onClick={() => {
                sfx.click();
                setShowCircle((v) => !v);
              }}
              className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[9px] tracking-[0.18em] transition-all ${
                showCircle
                  ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                  : 'border-white/15 bg-white/5 text-zinc-400 hover:border-cyan-400/50 hover:text-cyan-200'
              }`}
            >
              <Users className="h-3 w-3" />
              <span>Circle</span>
              <span className="font-mono-meta text-[9px] text-cyan-300">
                {metCast.length}/{keepsakes.length}
              </span>
            </button>
          )}
          <button
            onClick={onToggleCausality}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/5 backdrop-blur-sm px-2 py-1 text-[9px] tracking-[0.2em] text-zinc-400 transition-all hover:border-amber-400/60 hover:text-amber-300"
          >
            Trace
            {showCausality ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {showCircle && (metCast.length > 0 || keepsakes.length > 0) && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mb-2 shrink-0 rounded-xl border border-cyan-400/30 bg-cyan-950/35 backdrop-blur-md px-3 py-2.5 space-y-2.5"
        >
          {metCast.length > 0 && (
            <div>
              <p className="font-mono-meta text-[9px] uppercase tracking-[0.22em] text-cyan-300 mb-1.5">
                Living Cast ({metCast.length})
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {metCast.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-start gap-2 rounded-lg border border-white/10 bg-black/40 px-2.5 py-2"
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br text-[11px] font-bold ${member.avatarHue}`}
                    >
                      {member.name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-white">{member.name}</span>
                        <div className="flex gap-0.5 shrink-0">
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
                      <div className="font-mono-meta text-[9px] uppercase tracking-[0.14em] text-zinc-500">
                        {member.roleLabel} · {member.status}
                      </div>
                      {member.lastMoment && (
                        <p className="font-prose mt-0.5 line-clamp-1 text-[11px] italic text-zinc-400">
                          {member.lastMoment}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {keepsakes.length > 0 && (
            <div>
              <p className="font-mono-meta text-[9px] uppercase tracking-[0.22em] text-amber-300 mb-1.5">
                Keepsakes ({keepsakes.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {keepsakes.map((ks) => (
                  <span
                    key={ks.id}
                    title={`${ks.story} (+${ks.bonusChance}% on ${ks.bonusCategory} leaps)`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200"
                  >
                    <Sparkles className="h-3 w-3 text-amber-300" />
                    <span>{ks.name}</span>
                    <span className="font-mono-meta text-[9px] text-amber-400">+{ks.bonusChance}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {showCausality && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mb-2 shrink-0 border border-amber-400/30 bg-amber-400/10 backdrop-blur-md shadow-[inset_0_0_15px_rgba(251,191,36,0.1)] px-3 py-2"
        >
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[9px] uppercase tracking-[0.24em] text-zinc-500">
            <span>Why This Branch</span>
            <span className="text-zinc-600">Queued {queuedConsequences}</span>
            <span className="text-zinc-600">Resolved {resolvedConsequences}</span>
          </div>
          <p className="text-[11px] leading-5 text-zinc-300">
            This {currentNode.category} branch is currently being pulled by{' '}
            <span className="text-amber-300">{prettifyTraceToken(tracePill)}</span>
            {tags.length > 1 ? ` and ${prettifyTraceToken(tags[1])}` : ''}.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {arcs.slice(0, 4).map((arc) => (
              <span
                key={arc}
                className="border border-amber-400/40 bg-amber-400/10 shadow-[0_0_10px_rgba(251,191,36,0.15)] px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-amber-200"
              >
                {prettifyTraceToken(arc)}
              </span>
            ))}
            {arcs.length === 0 && (
              <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                No persistent arcs yet
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="border border-white/10 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-zinc-400"
              >
                {prettifyTraceToken(tag)}
              </span>
            ))}
          </div>
        </motion.div>
      )}

      {/* Story + Actions */}
      <div className="flex-1 min-h-0 flex flex-col">
        {isDecisionNode ? (
          <div className="mt-1 flex min-h-0 flex-1 flex-col gap-3 overflow-hidden lg:grid lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-4">
            <div
              onClick={handleSkipTyping}
              title="Click to reveal full text"
              className="min-h-0 overflow-y-auto rounded-xl border border-white/10 bg-black/40 backdrop-blur-md px-4 py-3.5 shadow-[inset_0_0_20px_rgba(0,0,0,0.45)] cursor-pointer"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentNode.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  {currentNode.title && (
                    <h3 className="font-display mb-1.5 text-lg font-bold text-amber-300 md:text-xl">
                      {currentNode.title}
                    </h3>
                  )}
                  <p className="font-prose text-[16px] leading-[1.78] text-zinc-100 md:text-[17px]">
                    <TypewriterText
                      key={currentNode.id}
                      text={currentNode.description}
                      speed={typewriterSpeedMs}
                      skipped={textSpeed === 'instant' || skippedNodeId === currentNode.id}
                      onComplete={handleTypingComplete}
                    />
                  </p>
                  {castNarrativeNote && featuredCastMember && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-950/30 px-3 py-2.5 backdrop-blur-sm">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br text-xs font-bold ${featuredCastMember.avatarHue}`}
                      >
                        {featuredCastMember.name[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-cyan-100">
                            {featuredCastMember.name}
                            <span className="font-mono-meta ml-1.5 text-[9px] uppercase tracking-[0.14em] text-cyan-300/75">
                              {featuredCastMember.roleLabel}
                            </span>
                          </span>
                          <div className="flex gap-0.5 shrink-0">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span
                                key={i}
                                className={`h-1.5 w-1.5 rounded-full ${
                                  i < featuredCastMember.bond ? 'bg-amber-400' : 'bg-zinc-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="font-prose mt-0.5 text-[13px] italic leading-relaxed text-zinc-300">
                          {castNarrativeNote}
                        </p>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {showChoices && (
              <div className="shrink-0 lg:hidden">
                <button
                  onClick={() => setMobileChoicesNodeId(currentNode.id)}
                  className="game-button w-full border-amber-400 text-amber-300"
                >
                  View {choiceCount} Choices
                </button>
              </div>
            )}

            {showChoices && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}
                className="hidden min-h-0 overflow-y-auto rounded-xl border border-white/10 bg-black/40 backdrop-blur-md shadow-[inset_0_0_20px_rgba(0,0,0,0.45)] px-3 py-2.5 lg:block"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="font-mono-meta text-[10px] uppercase tracking-[0.24em] text-zinc-500">
                    Choose your path
                  </p>
                  <p className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                    Keys A–{String.fromCharCode(64 + choiceCount)} · {choiceCount} options
                  </p>
                </div>
                <div className="space-y-2.5">
                  {renderedChoices}
                  {wildcardChoice && onWildcardChoice && (
                    <motion.button
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.25 }}
                      onClick={() => {
                        sfx.choice();
                        setMobileChoicesNodeId(null);
                        onWildcardChoice(wildcardChoice);
                      }}
                      className="w-full rounded-xl border border-fuchsia-400/45 bg-gradient-to-r from-fuchsia-950/55 via-violet-950/55 to-black/70 p-4 text-left backdrop-blur-md transition-all duration-300 hover:border-fuchsia-300 hover:shadow-[0_0_26px_rgba(232,121,249,0.28)] hover:translate-x-1"
                    >
                      <div className="flex items-start gap-3">
                        <Flame className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[15px] font-semibold text-fuchsia-100">
                              {wildcardChoice.title}
                            </span>
                            <span className="font-mono-meta shrink-0 rounded-md border border-fuchsia-400/50 bg-fuchsia-400/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-fuchsia-200">
                              {wildcardChoice.tag}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-5 text-fuchsia-200/75">
                            {wildcardChoice.description}
                          </p>
                        </div>
                      </div>
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )}

            <Drawer
              open={isMobileChoicesOpen}
              onOpenChange={(open) => setMobileChoicesNodeId(open ? currentNode.id : null)}
            >
              <DrawerContent className="max-h-[88svh] border-white/15 bg-black text-white lg:hidden">
                <DrawerHeader className="border-b border-white/10 px-4 pb-3 pt-4 text-left">
                  <DrawerTitle className="text-sm uppercase tracking-[0.24em] text-zinc-100">
                    Choose Your Path
                  </DrawerTitle>
                  <DrawerDescription className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    {choiceCount} options for {currentNode.year}
                  </DrawerDescription>
                </DrawerHeader>
                <div className="overflow-y-auto px-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-3">
                  <div className="space-y-2.5">
                    {renderedChoices}
                  </div>
                </div>
              </DrawerContent>
            </Drawer>
          </div>
        ) : (
          <div
            onClick={handleSkipTyping}
            title="Click to reveal full text"
            className="min-h-0 flex-1 overflow-y-auto pr-1 cursor-pointer"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentNode.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                {currentNode.title && (
                  <h3 className="font-display mb-1.5 text-lg font-bold text-amber-300 md:text-xl">
                    {currentNode.title}
                  </h3>
                )}
                <p className="font-prose text-[16px] leading-[1.8] text-zinc-100 md:text-[18px]">
                  <TypewriterText
                    key={currentNode.id}
                    text={currentNode.description}
                    speed={typewriterSpeedMs}
                    skipped={textSpeed === 'instant' || skippedNodeId === currentNode.id}
                    onComplete={handleTypingComplete}
                  />
                </p>
                {castNarrativeNote && featuredCastMember && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-950/30 px-3 py-2.5 backdrop-blur-sm">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br text-xs font-bold ${featuredCastMember.avatarHue}`}
                    >
                      {featuredCastMember.name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-cyan-100">
                          {featuredCastMember.name}
                          <span className="font-mono-meta ml-1.5 text-[9px] uppercase tracking-[0.14em] text-cyan-300/75">
                            {featuredCastMember.roleLabel}
                          </span>
                        </span>
                        <div className="flex gap-0.5 shrink-0">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1.5 w-1.5 rounded-full ${
                                i < featuredCastMember.bond ? 'bg-amber-400' : 'bg-zinc-700'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="font-prose mt-0.5 text-sm italic leading-relaxed text-zinc-300">
                        {castNarrativeNote}
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {/* Next Button for non-decision nodes */}
        {currentNode.type !== 'decision' && !gameEnded && !isReliveMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-3 shrink-0"
          >
            <button
              onClick={onNext}
              className="game-button w-full flex items-center justify-center gap-2"
            >
              <span>Continue →</span>
              <span className="hidden sm:inline text-[10px] text-zinc-500 font-normal">[Space]</span>
            </button>
          </motion.div>
        )}

        {/* Game End / Relive Button */}
        {gameEnded && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-3 space-y-3 shrink-0"
          >
            <div className="text-center py-4 border border-amber-400/50 bg-amber-400/10 backdrop-blur-sm shadow-[0_0_20px_rgba(251,191,36,0.2)]">
              <p className="text-amber-400 uppercase tracking-widest text-sm mb-2">
                Life Complete
              </p>
              <p className="text-xs text-zinc-400">
                Age at passing: {character.age}
              </p>
            </div>
            <button
              onClick={onRelive}
              className="game-button w-full border-amber-400 text-amber-400"
            >
              Where to Relive?
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default InfoPanel;
