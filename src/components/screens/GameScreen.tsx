import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitBranch, BookOpen, Volume2, VolumeX, Music, Home, FastForward } from 'lucide-react';
import Flowchart from '@/components/flowchart/Flowchart';
import InfoPanel from '@/components/panels/InfoPanel';
import RiskRollModal from '@/components/panels/RiskRollModal';
import StatEventModal from '@/components/panels/StatEventModal';
import EraActionModal from '@/components/panels/EraActionModal';
import useGameStore from '@/store/gameStore';
import { sfx } from '@/lib/sound';
import { MOOD_LABELS, resolveMusicMood } from '@/lib/music';
import { isPureTransitionNode } from '@/lib/dreamQuest';

const GameScreen: React.FC = () => {
  const {
    character,
    nodes,
    connections,
    lifeState,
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
    makeChoice,
    triggerWildcardChoice,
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
  const [showCausality, setShowCausality] = useState(false);
  const [showRewindFlash, setShowRewindFlash] = useState(false);

  const currentNode = getCurrentNode();
  const nextNodesForCurrent = getNextNodes(currentNodeId);
  const isAutoTransitioning =
    activeTab === 'story' &&
    !isReliveMode &&
    !gameEnded &&
    !pendingRoll &&
    !activeStatEvent &&
    !activeEraAction &&
    isPureTransitionNode(currentNode, nextNodesForCurrent.length);

  // Snappy auto-glide past pure transitional time nodes to eliminate dead-air clicks
  useEffect(() => {
    if (!isAutoTransitioning || nextNodesForCurrent.length !== 1) return;
    const nextTarget = nextNodesForCurrent[0];
    const timer = window.setTimeout(() => {
      sfx.continue();
      navigateToNode(nextTarget.id);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [isAutoTransitioning, nextNodesForCurrent, navigateToNode]);

  // Cyan time-warp flash when triggering a Mid-Run "What If?" Rewind
  useEffect(() => {
    if (!rewindFlashAt) return;
    setShowRewindFlash(true);
    const timer = window.setTimeout(() => setShowRewindFlash(false), 650);
    return () => window.clearTimeout(timer);
  }, [rewindFlashAt]);

  const handleCycleTextSpeed = () => {
    sfx.click();
    const order: Array<'fast' | 'instant' | 'cinematic'> = ['fast', 'instant', 'cinematic'];
    const next = order[(order.indexOf(textSpeed) + 1) % order.length];
    setTextSpeed(next);
  };

  const handleNodeClick = (nodeId: string) => {
    if (!currentNode) return;

    if (isReliveMode) {
      sfx.relive();
      navigateToNode(nodeId);
      setActiveTab('story');
      return;
    }

    // Enforce explicit choice selection on decision nodes.
    if (currentNode.type === 'decision') return;

    // Normal mode - only navigate to next nodes
    const nextNodes = getNextNodes(currentNodeId);
    if (nextNodes.some(n => n.id === nodeId)) {
      sfx.continue();
      navigateToNode(nodeId);
      setActiveTab('story');
    }
  };

  const handleChoice = (choiceId: string) => {
    const choice = currentNode?.choices?.find((c) => c.id === choiceId);
    const targetNode = choice ? nodes.find((n) => n.id === choice.nextNodeId) : undefined;
    if (targetNode?.type === 'end') {
      sfx.lifeEnd();
    } else if (targetNode?.type === 'milestone') {
      sfx.milestone();
    } else {
      sfx.choice();
    }
    makeChoice(choiceId);
  };

  const handleNext = () => {
    const nextNodes = getNextNodes(currentNodeId);
    if (nextNodes.length === 1) {
      const next = nextNodes[0];
      if (next.type === 'end') {
        sfx.lifeEnd();
      } else if (next.type === 'milestone') {
        sfx.milestone();
      } else {
        sfx.continue();
      }
      navigateToNode(next.id);
    }
  };

  const handleRelive = () => {
    sfx.relive();
    toggleReliveMode();
    setActiveTab('map');
  };

  const untakenBranchCount = nodes.reduce((total, node) => {
    if (node.type !== 'decision' || !node.choices?.length || !visitedNodes.has(node.id)) {
      return total;
    }
    const tried = new Set(exploredChoices[node.id] ?? []);
    const remaining = node.choices.filter((c) => !tried.has(c.id)).length;
    return total + remaining;
  }, 0);

  const currentMoodLabel = MOOD_LABELS[
    resolveMusicMood({ currentView: 'game', isReliveMode, age: character.age })
  ];

  const tabs = [
    { id: 'story' as const, label: 'Story', icon: BookOpen },
    { id: 'map' as const, label: 'Life Map', icon: GitBranch },
  ];

  return (
    <div className="relative h-[100dvh] min-h-[100svh] w-full overflow-hidden bg-transparent">
      <div className="relative z-10 flex h-full w-full items-stretch justify-center px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.5rem)] sm:px-4 lg:px-6">
        <div className="relative flex h-full w-full max-w-[980px] flex-col overflow-hidden glass-panel lg:max-w-[1040px]">
          <div className="flex min-h-0 flex-1 flex-col">
            {activeTab === 'story' && (
              <motion.div
                key="story"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="flex-1 min-h-0 overflow-hidden p-2 sm:p-3 lg:p-3"
              >
                <div className="mx-auto h-full w-full max-w-[860px]">
                  <InfoPanel
                    character={character}
                    currentNode={currentNode}
                    causalityState={lifeState}
                    showCausality={showCausality}
                    onToggleCausality={() => {
                      sfx.click();
                      setShowCausality((current) => !current);
                    }}
                    onChoice={handleChoice}
                    onNext={handleNext}
                    onRelive={handleRelive}
                    isReliveMode={isReliveMode}
                    gameEnded={gameEnded}
                    lastStatDelta={lastStatDelta}
                    triedChoiceIds={currentNode ? (exploredChoices[currentNode.id] ?? []) : []}
                    modalOpen={Boolean(pendingRoll || activeStatEvent || activeEraAction)}
                    cast={cast}
                    keepsakes={keepsakes}
                    eraBonus={eraBonus}
                    recentKeepsake={recentKeepsake}
                    onDismissKeepsake={dismissRecentKeepsake}
                    fateSparks={fateSparks}
                    rewindCharges={rewindCharges}
                    canMidRunRewind={Boolean(rewindCharges > 0 && lastDecisionNodeId && !isReliveMode && !gameEnded)}
                    onMidRunRewind={useMidRunRewind}
                    textSpeed={textSpeed}
                    onCycleTextSpeed={handleCycleTextSpeed}
                    citiesLived={citiesLived}
                    fateStats={fateStats}
                    visitedCount={visitedNodes.size}
                    recentDreamMilestone={recentDreamMilestone}
                    onDismissDreamMilestone={dismissDreamMilestone}
                    onWildcardChoice={triggerWildcardChoice}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === 'map' && (
              <motion.div
                key="map"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="flex-1 min-h-0 overflow-hidden p-0 lg:p-3"
              >
                <div className="h-full w-full rounded-xl bg-black/50 backdrop-blur-sm shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] border border-white/10 overflow-hidden">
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
              </motion.div>
            )}

            {activeTab === 'map' && (
              <div className="pointer-events-none absolute bottom-16 left-4 hidden text-[10px] uppercase tracking-[0.25em] text-zinc-600 lg:block">
                <span className="mr-4">Scroll to Zoom</span>
                <span className="mr-4">Drag to Pan</span>
                <span>{isReliveMode ? 'Tap Visited Nodes to Rewind' : 'Tap Next Node to Continue'}</span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-black/40 backdrop-blur-md px-2 py-2">
            <button
              onClick={() => {
                sfx.click();
                returnToTitle();
              }}
              title="Return to Title Screen (progress saved)"
              aria-label="Return to Title Screen"
              className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2.5 text-zinc-400 hover:border-amber-400/60 hover:text-amber-300 transition-all"
            >
              <Home className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    sfx.click();
                    setActiveTab(id);
                  }}
                  className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs uppercase tracking-[0.22em] transition-all lg:flex-none lg:min-w-[180px] backdrop-blur-sm overflow-hidden relative ${
                    activeTab === id
                      ? 'bg-amber-400 text-black shadow-[0_0_15px_rgba(251,191,36,0.3)] font-bold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {id === 'map' && untakenBranchCount > 0 && activeTab !== 'map' && (
                    <span className="font-mono-meta ml-1 rounded-md bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-bold tracking-normal text-amber-300">
                      +{untakenBranchCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleMusic}
                title={musicEnabled ? `Music: ${currentMoodLabel} (click to mute)` : 'Enable background music'}
                aria-label={musicEnabled ? 'Mute background music' : 'Enable background music'}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-[10px] uppercase tracking-[0.18em] transition-all ${
                  musicEnabled
                    ? 'border-amber-400/35 bg-amber-400/10 text-amber-300 hover:border-amber-400'
                    : 'border-white/10 bg-white/5 text-zinc-500 hover:border-amber-400/60 hover:text-amber-300'
                }`}
              >
                <Music className="h-4 w-4" />
                <span className="hidden md:inline">{musicEnabled ? currentMoodLabel : 'Music Off'}</span>
              </button>
              <button
                onClick={toggleSound}
                title={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
                className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2.5 text-zinc-400 hover:border-amber-400/60 hover:text-amber-300 transition-all"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {isAutoTransitioning && currentNode && (
              <motion.div
                key={`year-flip-${currentNode.id}`}
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="pointer-events-none absolute top-4 left-1/2 z-30 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-zinc-950/90 px-4 py-1.5 backdrop-blur-xl shadow-[0_0_24px_rgba(251,191,36,0.28)]"
              >
                <FastForward className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
                <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200">
                  Advancing to {currentNode.year} · Age {currentNode.age}
                </span>
              </motion.div>
            )}
            {showRewindFlash && (
              <motion.div
                key="rewind-flash"
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="pointer-events-none absolute inset-0 z-50 rounded-2xl"
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(34,211,238,0.38) 0%, rgba(14,116,144,0.18) 55%, transparent 100%)',
                }}
              />
            )}
            {pendingRoll && (
              <RiskRollModal
                key={pendingRoll.id}
                roll={pendingRoll}
                fateSparks={fateSparks}
                onUseSpark={useSparkOnRoll}
                onDismiss={dismissRoll}
              />
            )}
            {!pendingRoll && activeStatEvent && (
              <StatEventModal
                key={activeStatEvent.id}
                event={activeStatEvent}
                character={character}
                onResolve={resolveStatEvent}
              />
            )}
            {!pendingRoll && !activeStatEvent && activeEraAction && (
              <EraActionModal
                key={`era-${activeEraAction.milestoneAge}`}
                prompt={activeEraAction}
                character={character}
                onResolve={resolveEraAction}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default GameScreen;
