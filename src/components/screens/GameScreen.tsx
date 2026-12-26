import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch,
  BookOpen,
  Volume2,
  VolumeX,
  Music,
  Home,
  FastForward,
  Heart,
  Coins,
  Smile,
  Sparkles,
  RotateCcw,
  Zap,
  Users,
  Target,
  X,
  ArrowRight,
  Compass,
} from 'lucide-react';
import Flowchart from '@/components/flowchart/Flowchart';
import SceneStage from '@/components/panels/SceneStage';
import DecisionCardFan from '@/components/panels/DecisionCardFan';
import AgingPortrait from '@/components/visuals/AgingPortrait';
import ActTitleCard, { type ActCardPayload } from '@/components/visuals/ActTitleCard';
import RiskRollModal from '@/components/panels/RiskRollModal';
import StatEventModal from '@/components/panels/StatEventModal';
import EraActionModal from '@/components/panels/EraActionModal';
import useGameStore from '@/store/gameStore';
import { sfx } from '@/lib/sound';
import { MOOD_LABELS, resolveMusicMood } from '@/lib/music';
import { evaluateDreamQuest, isPureTransitionNode } from '@/lib/dreamQuest';
import { generateWildcardChoice } from '@/lib/wildcards';
import { getCastNarrativeNote } from '@/lib/castEngine';
import { FOCUS_ACTIONS, getLifeActForAge } from '@/lib/focusActions';
import { getCityProfile } from '@/data/cityProfiles';

function lifeStageLabel(age: number, occupation: string): string {
  if (occupation && occupation !== 'Newborn') return occupation;
  if (age < 2) return 'Newborn';
  if (age < 6) return 'Child';
  if (age < 13) return 'Kid';
  if (age < 18) return 'Teenager';
  if (age < 22) return 'Young Adult';
  return 'Finding Their Way';
}

const TypewriterText: React.FC<{
  text: string;
  speed: number;
  skipped: boolean;
  onComplete?: () => void;
}> = ({ text, speed, skipped, onComplete }) => {
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    if (skipped || speed <= 0) return;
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

  const isComplete = skipped || speed <= 0 || charCount >= text.length;
  const displayedText = isComplete ? text : text.slice(0, charCount);

  return (
    <span>
      {displayedText}
      {!isComplete && <span className="animate-pulse text-amber-400">|</span>}
    </span>
  );
};

const StatPill: React.FC<{
  icon: React.ReactNode;
  value: number;
  label: string;
  delta?: number;
  lowWarning?: boolean;
  accentClass: string;
}> = ({ icon, value, label, delta, lowWarning, accentClass }) => (
  <div
    title={`${label}: ${value}/5`}
    className={`relative flex items-center gap-1.5 rounded-full border px-2.5 py-1 backdrop-blur-xl transition-all ${
      lowWarning
        ? 'animate-pulse border-rose-400/60 bg-rose-950/60 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
        : 'border-white/15 bg-zinc-950/60'
    }`}
  >
    <span className={accentClass}>{icon}</span>
    <span className="font-mono-meta text-xs font-bold text-white tabular-nums">{value}</span>
    <span className="font-mono-meta hidden xl:inline text-[9px] uppercase tracking-wider text-zinc-400">
      {label}
    </span>
    {delta !== undefined && delta !== 0 && (
      <motion.span
        key={`${label}-${value}-${delta}`}
        initial={{ opacity: 0, y: 6, scale: 0.85 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={`font-mono-meta rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
          delta > 0 ? 'bg-emerald-400/25 text-emerald-200' : 'bg-rose-500/25 text-rose-200'
        }`}
      >
        {delta > 0 ? `+${delta}` : delta}
      </motion.span>
    )}
  </div>
);

const GameScreen: React.FC = () => {
  const {
    character,
    nodes,
    connections,
    currentNodeId,
    visitedNodes,
    exploredChoices,
    lastStatDelta,
    isReliveMode,
    gameEnded,
    soundEnabled,
    musicEnabled,
    pendingRoll,
    activeStatEvent,
    activeEraAction,
    cast,
    keepsakes,
    eraBonus,
    recentKeepsake,
    fateSparks,
    rewindCharges,
    textSpeed,
    citiesLived,
    lastDecisionNodeId,
    recentDreamMilestone,
    rewindFlashAt,
    fateStats,
    focusEnergy,
    recentFocusToast,
    makeChoice,
    triggerWildcardChoice,
    performFocusAction,
    dismissFocusToast,
    lockTimedRoll,
    useSparkOnRoll,
    useMidRunRewind,
    setTextSpeed,
    dismissDreamMilestone,
    dismissRoll,
    resolveStatEvent,
    resolveEraAction,
    dismissRecentKeepsake,
    navigateToNode,
    toggleReliveMode,
    toggleSound,
    toggleMusic,
    returnToTitle,
    getCurrentNode,
    getNextNodes,
  } = useGameStore();

  const [activeTab, setActiveTab] = useState<'story' | 'map'>(() => (isReliveMode ? 'map' : 'story'));
  const [showCircle, setShowCircle] = useState(false);
  const [skippedNodeId, setSkippedNodeId] = useState<string | null>(null);
  const [showRewindFlash, setShowRewindFlash] = useState(false);
  const [actCard, setActCard] = useState<ActCardPayload | null>(null);

  const lastActRef = useRef<string | null>(null);
  const lastCityRef = useRef<string | null>(null);

  const currentNode = getCurrentNode();
  const nextNodesForCurrent = getNextNodes(currentNodeId);
  const modalOpen = Boolean(pendingRoll || activeStatEvent || activeEraAction || actCard);

  // Trigger A24 / Shinkai Full-Screen Act Title Cards when crossing into a new Act or relocating cities
  useEffect(() => {
    if (!currentNode || isReliveMode || gameEnded) return;
    const act = getLifeActForAge(currentNode.age);
    const activeCity = character.location || character.birthplace || 'Tokyo';

    if (lastActRef.current === null) {
      lastActRef.current = act.actNumber;
      lastCityRef.current = activeCity;
      return;
    }

    const actChanged = act.actNumber !== lastActRef.current;
    const cityChanged = activeCity !== lastCityRef.current;

    if (actChanged || cityChanged) {
      lastActRef.current = act.actNumber;
      lastCityRef.current = activeCity;
      setActCard({
        id: `${act.actNumber}-${activeCity}-${currentNode.year}`,
        actNumber: cityChanged && !actChanged ? 'NEW HORIZON' : act.actNumber,
        title: cityChanged && !actChanged ? activeCity : act.title,
        subtitle: cityChanged && !actChanged ? `A new chapter begins in ${activeCity}` : act.subtitle,
        city: activeCity,
        year: currentNode.year,
        age: currentNode.age,
      });
    }
  }, [currentNode, character.location, character.birthplace, isReliveMode, gameEnded]);

  // Auto-dismiss transient toasts
  useEffect(() => {
    if (!recentKeepsake) return;
    const t = window.setTimeout(dismissRecentKeepsake, 4200);
    return () => window.clearTimeout(t);
  }, [recentKeepsake, dismissRecentKeepsake]);

  useEffect(() => {
    if (!recentDreamMilestone) return;
    const t = window.setTimeout(dismissDreamMilestone, 4200);
    return () => window.clearTimeout(t);
  }, [recentDreamMilestone, dismissDreamMilestone]);

  useEffect(() => {
    if (!recentFocusToast) return;
    const t = window.setTimeout(dismissFocusToast, 2800);
    return () => window.clearTimeout(t);
  }, [recentFocusToast, dismissFocusToast]);

  // Auto-glide past pure transitional time nodes
  const isAutoTransitioning =
    activeTab === 'story' &&
    !isReliveMode &&
    !gameEnded &&
    !modalOpen &&
    isPureTransitionNode(currentNode, nextNodesForCurrent.length);

  useEffect(() => {
    if (!isAutoTransitioning || nextNodesForCurrent.length !== 1) return;
    const nextTarget = nextNodesForCurrent[0];
    const timer = window.setTimeout(() => {
      sfx.continue();
      navigateToNode(nextTarget.id);
    }, 480);
    return () => window.clearTimeout(timer);
  }, [isAutoTransitioning, nextNodesForCurrent, navigateToNode]);

  useEffect(() => {
    if (!rewindFlashAt) return;
    setShowRewindFlash(true);
    const timer = window.setTimeout(() => setShowRewindFlash(false), 650);
    return () => window.clearTimeout(timer);
  }, [rewindFlashAt]);

  const handleChoice = useCallback(
    (choiceId: string) => {
      const choice = currentNode?.choices?.find((c) => c.id === choiceId);
      const targetNode = choice ? nodes.find((n) => n.id === choice.nextNodeId) : undefined;
      if (targetNode?.type === 'end') sfx.lifeEnd();
      else if (targetNode?.type === 'milestone') sfx.milestone();
      else sfx.choice();
      setShowCircle(false);
      makeChoice(choiceId);
    },
    [currentNode, nodes, makeChoice],
  );

  const handleNext = useCallback(() => {
    const nextNodes = getNextNodes(currentNodeId);
    if (nextNodes.length === 1) {
      const next = nextNodes[0];
      if (next.type === 'end') sfx.lifeEnd();
      else if (next.type === 'milestone') sfx.milestone();
      else sfx.continue();
      navigateToNode(next.id);
    }
  }, [currentNodeId, getNextNodes, navigateToNode]);

  const handleNodeClick = (nodeId: string) => {
    if (!currentNode) return;
    if (isReliveMode) {
      sfx.relive();
      navigateToNode(nodeId);
      setActiveTab('story');
      return;
    }
    if (currentNode.type === 'decision') return;
    const nextNodes = getNextNodes(currentNodeId);
    if (nextNodes.some((n) => n.id === nodeId)) {
      sfx.continue();
      navigateToNode(nodeId);
      setActiveTab('story');
    }
  };

  // Keyboard shortcuts: Space/Enter to skip or continue; A-D / 1-4 to pick cards
  useEffect(() => {
    if (!currentNode || gameEnded || isReliveMode || modalOpen || activeTab !== 'story') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === ' ' || e.key === 'Enter') {
        if (currentNode.type !== 'decision') {
          e.preventDefault();
          handleNext();
        }
        return;
      }

      if (currentNode.type === 'decision' && currentNode.choices) {
        const keyLower = e.key.toLowerCase();
        const numIdx = ['1', '2', '3', '4'].indexOf(keyLower);
        const letterIdx = ['a', 'b', 'c', 'd'].indexOf(keyLower);
        const idx = numIdx >= 0 ? numIdx : letterIdx;
        if (idx >= 0 && idx < currentNode.choices.length) {
          const picked = currentNode.choices[idx];
          const req = picked.requires;
          const locked =
            req &&
            ((req.money !== undefined && character.money < req.money) ||
              (req.health !== undefined && character.health < req.health) ||
              (req.happiness !== undefined && character.happiness < req.happiness));
          if (!locked) {
            e.preventDefault();
            handleChoice(picked.id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentNode, gameEnded, isReliveMode, modalOpen, activeTab, character, handleChoice, handleNext]);

  const handleCycleTextSpeed = () => {
    sfx.click();
    const order: Array<'fast' | 'instant' | 'cinematic'> = ['fast', 'instant', 'cinematic'];
    setTextSpeed(order[(order.indexOf(textSpeed) + 1) % order.length]);
  };

  const handleRelive = () => {
    sfx.relive();
    toggleReliveMode();
    setActiveTab('map');
  };

  if (!currentNode) return null;

  const isCrisis = character.health === 0 || character.happiness === 0;
  const activeCity = character.location || character.birthplace || 'Tokyo';
  const cityProfile = getCityProfile(activeCity);
  const agePercent = Math.min(100, (character.age / 90) * 100);
  const activeDelta = lastStatDelta && lastStatDelta.nodeId === currentNode.id ? lastStatDelta : null;
  const isDecisionNode = currentNode.type === 'decision' && !!currentNode.choices?.length;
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
    visitedCount: visitedNodes.size,
  });
  const wildcardChoice = isDecisionNode ? generateWildcardChoice(currentNode, character) : null;
  const typewriterSpeedMs = textSpeed === 'instant' ? 0 : textSpeed === 'fast' ? 8 : 20;
  const untakenBranchCount = nodes.reduce((total, node) => {
    if (node.type !== 'decision' || !node.choices?.length || !visitedNodes.has(node.id)) return total;
    const tried = new Set(exploredChoices[node.id] ?? []);
    return total + node.choices.filter((c) => !tried.has(c.id)).length;
  }, 0);
  const canMidRunRewind = Boolean(rewindCharges > 0 && lastDecisionNodeId && !isReliveMode && !gameEnded);
  const currentMoodLabel = MOOD_LABELS[resolveMusicMood({ currentView: 'game', isReliveMode, age: character.age })];

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-zinc-950 select-none">
      {/* LAYER 0: FULL-BLEED 2027 INTERACTIVE CINEMA WORLD */}
      <div className="fixed inset-0 z-0">
        <SceneStage
          node={currentNode}
          birthplace={character.birthplace}
          location={character.location}
          isCrisis={isCrisis}
          hideCaption
        />
        {/* Cinema Editorial Gradient: keeps top sky crisp and bottom cards razor-legible */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,6,12,0.72) 0%, rgba(4,6,12,0.12) 26%, rgba(4,6,12,0.22) 50%, rgba(4,6,12,0.88) 78%, rgba(4,6,12,0.96) 100%)',
          }}
        />
      </div>

      {/* LAYER 1: FLOATING SPATIAL TOP HUD */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] sm:px-5">
        {/* Left: Living Portrait + Identity + City */}
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-zinc-950/60 px-3 py-2 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
          <AgingPortrait character={character} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold tracking-[0.14em] uppercase text-white">
                {character.name}
              </h2>
              <span className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-amber-200">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: cityProfile.palette.neon }}
                />
                {activeCity}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-300/90">
              <span className="truncate">{lifeStageLabel(character.age, character.occupation)}</span>
              <span className="text-zinc-600">·</span>
              <span className="font-mono-meta text-amber-300 font-bold">
                {currentNode.year} · Age {character.age}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Stats + Focus Energy + Fate Sparks */}
        <div className="flex flex-wrap items-center gap-1.5">
          <StatPill
            icon={<Heart className="h-3.5 w-3.5 fill-rose-400" />}
            value={character.health}
            label="Health"
            delta={activeDelta?.health}
            lowWarning={character.health <= 1}
            accentClass="text-rose-400"
          />
          <StatPill
            icon={<Coins className="h-3.5 w-3.5" />}
            value={character.money}
            label="Wealth"
            delta={activeDelta?.money}
            lowWarning={character.money === 0 && character.age >= 16}
            accentClass="text-amber-300"
          />
          <StatPill
            icon={<Smile className="h-3.5 w-3.5" />}
            value={character.happiness}
            label="Happy"
            delta={activeDelta?.happiness}
            lowWarning={character.happiness <= 1}
            accentClass="text-sky-300"
          />
          <div
            title="Focus Energy: spend on Life Actions before making a decision"
            className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-950/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-xl"
          >
            <Zap className="h-3 w-3 text-cyan-300" />
            {focusEnergy}/3
          </div>
          <div
            title="Fate Sparks: defy fate on a failed Timing Roll"
            className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-950/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200 backdrop-blur-xl"
          >
            <Sparkles className="h-3 w-3 text-amber-300" />
            {fateSparks}/3
          </div>
        </div>

        {/* Right: Quick Controls */}
        <div className="flex items-center gap-1.5">
          {canMidRunRewind && (
            <button
              type="button"
              onClick={useMidRunRewind}
              title={`What If? Rewind to your previous crossroad (${rewindCharges} left)`}
              className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-950/70 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-xl hover:bg-cyan-400 hover:text-black transition-all"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">What If?</span>
              <span>· {rewindCharges}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              sfx.click();
              setActiveTab((t) => (t === 'story' ? 'map' : 'story'));
            }}
            className={`font-mono-meta inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur-xl transition-all ${
              activeTab === 'map'
                ? 'border-amber-300 bg-amber-400 text-black'
                : 'border-white/15 bg-zinc-950/60 text-zinc-200 hover:border-amber-400/60 hover:text-amber-200'
            }`}
          >
            {activeTab === 'map' ? <BookOpen className="h-3.5 w-3.5" /> : <GitBranch className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{activeTab === 'map' ? 'Stage' : 'Life Map'}</span>
            {activeTab === 'story' && untakenBranchCount > 0 && (
              <span className="text-amber-300">+{untakenBranchCount}</span>
            )}
          </button>

          {(metCast.length > 0 || keepsakes.length > 0) && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setShowCircle((v) => !v);
              }}
              className={`font-mono-meta inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] backdrop-blur-xl transition-all ${
                showCircle
                  ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100'
                  : 'border-white/15 bg-zinc-950/60 text-zinc-300 hover:border-cyan-400/50'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>{metCast.length}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCycleTextSpeed}
            title="Cycle text speed"
            className="font-mono-meta hidden md:inline-flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/60 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.16em] text-zinc-300 backdrop-blur-xl hover:border-amber-400/60"
          >
            <Compass className="h-3 w-3 text-amber-300" />
            {textSpeed}
          </button>

          <button
            type="button"
            onClick={toggleMusic}
            title={musicEnabled ? `Music: ${currentMoodLabel}` : 'Enable music'}
            className={`rounded-full border p-2 backdrop-blur-xl transition-all ${
              musicEnabled
                ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-zinc-950/60 text-zinc-400'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Mute SFX' : 'Unmute SFX'}
            className="rounded-full border border-white/15 bg-zinc-950/60 p-2 text-zinc-300 backdrop-blur-xl hover:border-amber-400/60 hover:text-amber-200 transition-all"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              returnToTitle();
            }}
            title="Title Screen"
            className="rounded-full border border-white/15 bg-zinc-950/60 p-2 text-zinc-300 backdrop-blur-xl hover:border-amber-400/60 hover:text-amber-200 transition-all"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Subtle Life Progress Scrubber + Dream Quest Ribbon */}
      <div className="relative z-20 mx-auto mt-2 flex w-full max-w-[1360px] flex-col gap-1.5 px-3 sm:px-5">
        <div className="relative h-1 w-full rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)] transition-all duration-700"
            style={{ width: `${agePercent}%` }}
          />
          <div
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-100 bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)] transition-all duration-700"
            style={{ left: `${agePercent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/55 px-3 py-1 backdrop-blur-xl">
            <Target className={`h-3 w-3 ${dreamQuest.isComplete ? 'text-amber-300' : 'text-cyan-300'}`} />
            <span className="font-mono-meta font-bold uppercase tracking-[0.16em] text-amber-200">
              {dreamQuest.dreamLabel}
            </span>
            <span className="hidden sm:inline text-zinc-300/80">
              {dreamQuest.nextStage ? `· ${dreamQuest.nextStage.hint}` : '· Fulfilled ✦'}
            </span>
            <div className="flex items-center gap-1 ml-1">
              {dreamQuest.stages.map((s) => (
                <span
                  key={s.index}
                  className={`h-1.5 w-3.5 rounded-full ${
                    s.completed ? 'bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {eraBonus && (
            <span className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-950/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200 backdrop-blur-xl">
              <Zap className="h-3 w-3" />+{eraBonus.delta}% {eraBonus.label}
            </span>
          )}
        </div>
      </div>

      {/* Floating Toasts (Focus Action / Dream Milestone / Keepsake / Year Advance) */}
      <div className="pointer-events-none fixed top-36 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {isAutoTransitioning && (
            <motion.div
              key={`flip-${currentNode.id}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-zinc-950/90 px-4 py-1.5 backdrop-blur-xl shadow-[0_0_24px_rgba(251,191,36,0.3)]"
            >
              <FastForward className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
              <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200">
                {currentNode.year} · Age {currentNode.age}
              </span>
            </motion.div>
          )}
          {recentFocusToast && (
            <motion.div
              key="focus-toast"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-full border border-cyan-400/50 bg-cyan-950/85 px-4 py-1.5 text-xs font-semibold text-cyan-100 backdrop-blur-xl shadow-[0_0_24px_rgba(34,211,238,0.28)]"
            >
              ⚡ {recentFocusToast}
            </motion.div>
          )}
          {recentDreamMilestone && (
            <motion.div
              key="dream-toast"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-full border border-amber-300/65 bg-amber-950/90 px-4 py-1.5 text-xs font-bold text-amber-100 backdrop-blur-xl shadow-[0_0_30px_rgba(251,191,36,0.35)]"
            >
              ✦ Dream Stage: {recentDreamMilestone.title} ({recentDreamMilestone.reward})
            </motion.div>
          )}
          {recentKeepsake && (
            <motion.div
              key="keepsake-toast"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-full border border-fuchsia-400/55 bg-fuchsia-950/85 px-4 py-1.5 text-xs font-bold text-fuchsia-100 backdrop-blur-xl shadow-[0_0_26px_rgba(232,121,249,0.3)]"
            >
              ✦ Keepsake: {recentKeepsake.name} (+{recentKeepsake.bonusChance}% odds)
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* LAYER 2: MAIN INTERACTIVE STAGE OR LIFE MAP */}
      {activeTab === 'map' ? (
        <div className="relative z-20 mx-auto mt-3 flex h-[calc(100dvh-132px)] w-full max-w-[1320px] px-3 pb-4 sm:px-5">
          <div className="h-full w-full overflow-hidden rounded-3xl border border-white/15 bg-zinc-950/85 backdrop-blur-2xl shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
            <Flowchart
              nodes={nodes}
              connections={connections}
              currentNodeId={currentNodeId}
              visitedNodes={visitedNodes}
              exploredChoices={exploredChoices}
              isReliveMode={isReliveMode}
              onNodeClick={handleNodeClick}
            />
          </div>
        </div>
      ) : (
        <main className="relative z-10 mx-auto flex h-[calc(100dvh-124px)] w-full max-w-[1260px] flex-col justify-end gap-3 overflow-y-auto px-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-4 sm:px-6">
          {/* Editorial Story Overlay + On-Stage Cast Presence */}
          <div className="mx-auto w-full max-w-4xl">
            <motion.div
              key={currentNode.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setSkippedNodeId(currentNode.id)}
              className="cursor-pointer rounded-3xl border border-white/16 bg-zinc-950/68 px-5 py-4 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.16)] sm:px-7 sm:py-5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-amber-300/90">
                  {currentNode.category} · {currentNode.year}
                </span>
                <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                  {character.personality.slice(0, 3).join(' · ')}
                </span>
              </div>

              {currentNode.title && (
                <h1 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
                  {currentNode.title}
                </h1>
              )}

              <p className="font-prose mt-2 text-[16px] leading-[1.72] text-zinc-100 sm:text-[18px]">
                <TypewriterText
                  key={currentNode.id}
                  text={currentNode.description}
                  speed={typewriterSpeedMs}
                  skipped={textSpeed === 'instant' || skippedNodeId === currentNode.id}
                />
              </p>

              {/* On-Stage Cast Presence Card */}
              {castNarrativeNote && featuredCastMember && (
                <div className="mt-3 flex items-start gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-950/35 px-3.5 py-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br text-xs font-bold ${featuredCastMember.avatarHue}`}
                  >
                    {featuredCastMember.name[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-cyan-100">
                        {featuredCastMember.name}
                        <span className="font-mono-meta ml-1.5 text-[9px] uppercase tracking-[0.14em] text-cyan-300/75">
                          {featuredCastMember.roleLabel}
                        </span>
                      </span>
                      <div className="flex gap-0.5">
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
                    <p className="font-prose mt-0.5 text-sm italic text-zinc-200/90">
                      {castNarrativeNote}
                    </p>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Tactile Focus Action Bar (Spend Focus Energy before choosing!) */}
            {!gameEnded && !isReliveMode && currentNode.age >= 12 && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/12 bg-zinc-950/60 px-3 py-2 backdrop-blur-xl">
                <div className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">
                    Focus Actions ({focusEnergy}/3)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FOCUS_ACTIONS.map((act) => {
                    const disabled = focusEnergy < act.cost;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => performFocusAction(act.id)}
                        title={`${act.label}: ${act.summary}`}
                        className={`font-mono-meta inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] transition-all ${
                          disabled
                            ? 'cursor-not-allowed border-white/10 bg-white/[0.03] text-zinc-600'
                            : 'border-white/20 bg-white/[0.07] text-zinc-100 hover:border-cyan-300 hover:bg-cyan-400/20 hover:text-white active:scale-95'
                        }`}
                      >
                        <span>{act.shortLabel}</span>
                        <span className="text-[9px] font-normal text-zinc-400">{act.summary}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3D Fanned Decision Card Deck OR Continue CTA */}
          {isDecisionNode ? (
            <div className="w-full pt-1">
              <DecisionCardFan
                node={currentNode}
                character={character}
                cast={cast}
                keepsakes={keepsakes}
                eraBonus={eraBonus}
                triedChoiceIds={exploredChoices[currentNode.id] ?? []}
                wildcardChoice={wildcardChoice}
                onChoice={handleChoice}
                onWildcardChoice={triggerWildcardChoice}
              />
            </div>
          ) : !gameEnded && !isReliveMode ? (
            <div className="mx-auto w-full max-w-md pt-1">
              <button
                type="button"
                onClick={handleNext}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 py-3.5 text-xs font-black uppercase tracking-[0.26em] text-black shadow-[0_12px_36px_rgba(251,191,36,0.35)] transition-all hover:brightness-110 active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <span>Continue Story</span>
                <ArrowRight className="h-4 w-4" />
                <span className="hidden sm:inline font-mono-meta text-[10px] opacity-65">[Space]</span>
              </button>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-md pt-1">
              <button
                type="button"
                onClick={handleRelive}
                className="w-full rounded-2xl border border-amber-300/70 bg-amber-400/20 py-3.5 text-xs font-black uppercase tracking-[0.26em] text-amber-200 backdrop-blur-xl hover:bg-amber-400 hover:text-black transition-all"
              >
                Where to Relive?
              </button>
            </div>
          )}
        </main>
      )}

      {/* Circle & Keepsakes Floating Drawer */}
      <AnimatePresence>
        {showCircle && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className="fixed top-20 right-4 z-40 w-[320px] max-w-[90vw] rounded-2xl border border-cyan-400/35 bg-zinc-950/92 p-4 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
                Your Circle & Keepsakes
              </span>
              <button
                onClick={() => setShowCircle(false)}
                className="rounded-lg p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[60vh] space-y-3 overflow-y-auto">
              {metCast.map((member) => (
                <div key={member.id} className="rounded-xl border border-white/10 bg-black/50 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{member.name}</span>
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
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.14em] text-zinc-500">
                    {member.roleLabel} · {member.status}
                  </div>
                </div>
              ))}
              {keepsakes.length > 0 && (
                <div className="border-t border-white/10 pt-2">
                  <div className="font-mono-meta mb-1.5 text-[9px] uppercase tracking-[0.2em] text-amber-300">
                    Keepsakes ({keepsakes.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {keepsakes.map((ks) => (
                      <span
                        key={ks.id}
                        className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200"
                      >
                        ✦ {ks.name} (+{ks.bonusChance}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 3: CINEMA OVERLAYS & INTERACTIVE MODALS */}
      <AnimatePresence>
        {showRewindFlash && (
          <motion.div
            key="rewind-flash"
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none fixed inset-0 z-50"
            style={{
              background:
                'radial-gradient(circle at center, rgba(34,211,238,0.4) 0%, rgba(14,116,144,0.18) 55%, transparent 100%)',
            }}
          />
        )}
        {actCard && (
          <ActTitleCard
            key={actCard.id}
            card={actCard}
            onComplete={() => setActCard(null)}
          />
        )}
        {!actCard && pendingRoll && (
          <RiskRollModal
            key={pendingRoll.id}
            roll={pendingRoll}
            fateSparks={fateSparks}
            onLockRoll={lockTimedRoll}
            onUseSpark={useSparkOnRoll}
            onDismiss={dismissRoll}
          />
        )}
        {!actCard && !pendingRoll && activeStatEvent && (
          <StatEventModal
            key={activeStatEvent.id}
            event={activeStatEvent}
            character={character}
            onResolve={resolveStatEvent}
          />
        )}
        {!actCard && !pendingRoll && !activeStatEvent && activeEraAction && (
          <EraActionModal
            key={`era-${activeEraAction.milestoneAge}`}
            prompt={activeEraAction}
            character={character}
            onResolve={resolveEraAction}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default GameScreen;
