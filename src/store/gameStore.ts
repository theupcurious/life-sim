import { create } from 'zustand';
import type { StoryNode, GameState, Character, CharacterInput, GameView } from '@/types/game';
import * as storyGenerator from '@/data/storyGenerator';
import { getCityGameplayProfile } from '@/data/cityProfiles';
import { generateLifeSummary, getLifeEpithet, getReplayabilitySnapshot } from '@/lib/lifeSummary';
import { setSoundEnabled, sfx } from '@/lib/sound';
import { musicEngine } from '@/lib/music';
import {
  checkStatEvent,
  evaluateChoiceRisk,
  resolveRiskRoll,
  type RiskRollResult,
  type StatEvent,
} from '@/lib/riskEngine';
import {
  generateInitialCast,
  getClosestCastMember,
  updateCastForStep,
  type CastMember,
} from '@/lib/castEngine';
import { checkEarnedKeepsake, type Keepsake } from '@/lib/keepsakes';
import { checkEraActionPrompt, type EraActionPrompt, type EraBonus } from '@/lib/eraActions';
import {
  loadDiscoveryJournal,
  recordCompletedLifeInJournal,
  type DiscoveryJournalData,
} from '@/lib/discoveryJournal';
import { evaluateDreamQuest } from '@/lib/dreamQuest';
import type { WildcardChoice } from '@/lib/wildcards';
import { resolveFocusAction, type FocusActionId } from '@/lib/focusActions';

const ACTIVE_RUN_STORAGE_KEY = 'if-lifesim-active-run-v1';
const ARCHIVE_STORAGE_KEY = 'if-lifesim-archive-v1';
const SOUND_STORAGE_KEY = 'if-lifesim-sound-v1';
const MUSIC_STORAGE_KEY = 'if-lifesim-music-v1';

export type StatDelta = {
  health?: number;
  money?: number;
  happiness?: number;
  nodeId: string;
};

export type FateStats = {
  gamblesWon: number;
  gamblesLost: number;
  criticals: number;
  crisesSurvived: number;
  breakthroughs: number;
};

const EMPTY_FATE_STATS: FateStats = {
  gamblesWon: 0,
  gamblesLost: 0,
  criticals: 0,
  crisesSurvived: 0,
  breakthroughs: 0,
};

export type NodeSnapshot = {
  character: Character;
  lifeState: GameLifeState;
  cast?: CastMember[];
  keepsakes?: Keepsake[];
  triggeredEraAges?: number[];
  eraBonus?: EraBonus | null;
};

export type ArchivedLife = {
  id: string;
  runId?: string;
  completedAt: string;
  name: string;
  gender: Character['gender'];
  birthplace: string;
  location: string;
  birthYear: number;
  age: number;
  occupation: string;
  health: number;
  money: number;
  happiness: number;
  lifeQuality: number;
  epithet: string;
  arcs: string[];
  summary: string;
  visitedCount: number;
  totalNodes: number;
  isAlternateTimeline?: boolean;
  keepsakeNames?: string[];
  closestBond?: { name: string; roleLabel: string; bond: number } | null;
};

type LocalLifeArc =
  | 'elite-academic'
  | 'practical-work'
  | 'creative-self-made'
  | 'restless-explorer'
  | 'corporate-climb'
  | 'creative-precarity'
  | 'founder-volatility'
  | 'stable-craft'
  | 'public-service'
  | 'early-family'
  | 'independent'
  | 'late-commitment'
  | 'serial-reinvention'
  | 'chosen-family'
  | 'caregiver'
  | 'provider'
  | 'estranged'
  | 'childfree'
  | 'multigenerational'
  | 'resilient'
  | 'neglected'
  | 'recovery'
  | 'disciplined'
  | 'rooted'
  | 'migrant'
  | 'global-opportunist';

type LocalLifeState = {
  city: string;
  educationArc?: LocalLifeArc;
  careerArc?: LocalLifeArc;
  relationshipArc?: LocalLifeArc;
  familyArc?: LocalLifeArc;
  healthArc?: LocalLifeArc;
  mobilityArc?: LocalLifeArc;
  values: string[];
  tags: string[];
  delayedConsequences: LocalDelayedConsequence[];
  resolvedConsequences: LocalDelayedConsequence[];
  unlockedChapterPools: string[];
  blockedChapterPools: string[];
  choiceHistory: string[];
};

type GameLifeState = GameState extends { lifeState: infer T } ? T : LocalLifeState;

type LocalDelayedConsequence = {
  id: string;
  sourceNodeId: string;
  sourceChoiceId: string;
  createdAtAge: number;
  resolveAtAge: number;
  status: 'queued' | 'resolved';
  tags: string[];
};

type ChoiceEffectExtension = {
  educationArc?: LocalLifeArc;
  careerArc?: LocalLifeArc;
  relationshipArc?: LocalLifeArc;
  familyArc?: LocalLifeArc;
  healthArc?: LocalLifeArc;
  mobilityArc?: LocalLifeArc;
  tags?: string[];
  values?: string[];
  unlockedChapterPools?: string[];
  blockedChapterPools?: string[];
  lifeState?: Partial<LocalLifeState> & {
    cityOverride?: string;
    addTags?: string[];
    removeTags?: string[];
    addValues?: string[];
    removeValues?: string[];
    addConsequences?: Array<string | Partial<LocalDelayedConsequence>>;
    resolveConsequences?: string[];
    unlockChapterPools?: string[];
    blockChapterPools?: string[];
  };
  arcs?: Partial<Pick<LocalLifeState, 'educationArc' | 'careerArc' | 'relationshipArc' | 'familyArc' | 'healthArc' | 'mobilityArc'>>;
  addTags?: string[];
  removeTags?: string[];
  addValues?: string[];
  removeValues?: string[];
  addUnlockedChapterPools?: string[];
  addBlockedChapterPools?: string[];
  clearBlockedChapterPools?: string[];
  delayedConsequences?: Array<string | Partial<LocalDelayedConsequence>>;
  resolveConsequences?: string[];
};

type StoryGeneratorRuntime = typeof storyGenerator & {
  generateInitialLifeStory?: (character: Character) => StoryNode[] | { nodes?: StoryNode[] };
  generateNextChapter?: (context: {
    character: Character;
    lifeState: GameLifeState;
    existingNodes?: StoryNode[];
    lastChoiceId?: string;
    nodes: StoryNode[];
    currentNodeId: string;
    previousNodeId?: string;
    choiceId?: string;
    visitedNodeIds: string[];
    madeDecisions: Record<string, string>;
  }) => StoryNode[] | { nodes?: StoryNode[] };
};

type ChapterGenerationContext = {
  character: Character;
  lifeState: GameLifeState;
  nodes: StoryNode[];
  currentNodeId: string;
  previousNodeId?: string;
  choiceId?: string;
  visitedNodes: Set<string>;
  madeDecisions: Map<string, string>;
};

interface GameStore extends GameState {
  currentView: GameView;
  nodes: StoryNode[];
  connections: { from: string; to: string }[];
  lifeState: GameLifeState;
  runId: string;
  nodeSnapshots: Record<string, NodeSnapshot>;
  exploredChoices: Record<string, string[]>;
  lastStatDelta: StatDelta | null;
  hasSavedRun: boolean;
  archivedLives: ArchivedLife[];
  soundEnabled: boolean;
  musicEnabled: boolean;
  pendingRoll: RiskRollResult | null;
  activeStatEvent: StatEvent | null;
  queuedStatEvent: StatEvent | null;
  triggeredStatEvents: string[];
  fateStats: FateStats;
  cast: CastMember[];
  keepsakes: Keepsake[];
  recentKeepsake: Keepsake | null;
  activeEraAction: EraActionPrompt | null;
  queuedEraAction: EraActionPrompt | null;
  triggeredEraAges: number[];
  eraBonus: EraBonus | null;
  originalTimeline: ArchivedLife | null;
  discoveryJournal: DiscoveryJournalData;
  fateSparks: number;
  rewindCharges: number;
  textSpeed: 'instant' | 'fast' | 'cinematic';
  citiesLived: string[];
  lastDecisionNodeId: string | null;
  dreamStagesCompleted: number;
  recentDreamMilestone: { title: string; reward: string } | null;
  rewindFlashAt: number;
  focusEnergy: number;
  recentFocusToast: string | null;
  
  // Actions
  startGame: () => void;
  createCharacter: (input: CharacterInput) => void;
  createRandomCharacter: () => void;
  resumeSavedGame: () => void;
  makeChoice: (choiceId: string) => void;
  triggerWildcardChoice: (wildcard: WildcardChoice) => void;
  performFocusAction: (actionId: FocusActionId) => void;
  dismissFocusToast: () => void;
  lockTimedRoll: (needlePosition: number) => void;
  useSparkOnRoll: (mode: 'nudge' | 'reroll') => void;
  useMidRunRewind: () => void;
  setTextSpeed: (speed: 'instant' | 'fast' | 'cinematic') => void;
  dismissDreamMilestone: () => void;
  dismissRoll: () => void;
  resolveStatEvent: (optionId: string) => void;
  resolveEraAction: (optionId: string) => void;
  dismissRecentKeepsake: () => void;
  navigateToNode: (nodeId: string) => void;
  toggleReliveMode: () => void;
  enterReliveMode: () => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  deleteArchivedLife: (id: string) => void;
  clearArchive: () => void;
  returnToTitle: () => void;
  resetGame: () => void;
  getCurrentNode: () => StoryNode | undefined;
  getNodeById: (id: string) => StoryNode | undefined;
  getNextNodes: (nodeId: string) => StoryNode[];
  getPreviousNodes: (nodeId: string) => StoryNode[];
  isNodeReachable: (nodeId: string) => boolean;
  isNodeVisited: (nodeId: string) => boolean;
}

const PERSONALITY_SKILLS: Record<string, string[]> = {
  creative:     ['art', 'music'],
  analytical:   ['technology', 'mathematics'],
  ambitious:    ['business', 'leadership'],
  adventurous:  ['languages', 'travel'],
  empathetic:   ['writing', 'counseling'],
  shy:          ['writing', 'art'],
  outgoing:     ['business', 'languages'],
  cautious:     ['mathematics', 'technology'],
};

const createCharacterFromInput = (input: CharacterInput): Character => {
  const derived = [...new Set(
    input.personalityTraits.flatMap(t => PERSONALITY_SKILLS[t] ?? [])
  )].slice(0, 3);

  return {
    name: input.name,
    gender: input.gender,
    birthplace: input.birthplace,
    birthYear: input.birthYear,
    age: 0,
    location: input.birthplace,
    occupation: 'Newborn',
    health: 5,
    money: 1,
    happiness: 3,
    personality: input.personalityTraits,
    skills: derived,
    childhoodDream: input.childhoodDream,
  };
};

const clampStat = (value: number) => Math.max(0, Math.min(5, value));

const uniqueStrings = (items: string[]) => [...new Set(items.filter(Boolean))];

const getDreamValue = (dream?: string): string[] => {
  if (!dream) return [];
  const dreamValues: Record<string, string[]> = {
    fame: ['recognition', 'status'],
    wealth: ['security', 'ambition'],
    happiness: ['joy', 'balance'],
    knowledge: ['curiosity', 'mastery'],
    freedom: ['autonomy', 'exploration'],
    peace: ['stability', 'calm'],
    love: ['connection', 'care'],
    power: ['influence', 'control'],
  };
  return dreamValues[dream] ?? [dream];
};

const createInitialLifeState = (character: Character): GameLifeState => {
  const cityGameplay = character.birthplace ? getCityGameplayProfile(character.birthplace) : null;
  const tags = uniqueStrings([
    ...character.personality,
    ...character.skills.map((skill) => `skill:${skill}`),
    ...(cityGameplay?.startingTags ?? []),
    `city:${character.birthplace}`,
    character.childhoodDream ? `dream:${character.childhoodDream}` : '',
  ]);
  const values = uniqueStrings([
    ...getDreamValue(character.childhoodDream),
    ...(cityGameplay?.favoredValues ?? []),
    ...(character.personality.includes('empathetic') ? ['care'] : []),
    ...(character.personality.includes('ambitious') ? ['achievement'] : []),
    ...(character.personality.includes('adventurous') ? ['novelty'] : []),
    ...(character.personality.includes('cautious') ? ['security'] : []),
  ]);

  const lifeState: LocalLifeState = {
    city: character.birthplace,
    educationArc: character.personality.includes('analytical') ? 'elite-academic'
      : character.personality.includes('creative') ? 'creative-self-made'
        : character.personality.includes('adventurous') ? 'restless-explorer'
          : 'practical-work',
    careerArc: character.personality.includes('ambitious') ? 'corporate-climb'
      : character.personality.includes('creative') ? 'creative-precarity'
        : character.personality.includes('empathetic') ? 'public-service'
          : 'stable-craft',
    relationshipArc: character.personality.includes('outgoing') ? 'late-commitment'
      : character.personality.includes('empathetic') ? 'chosen-family'
        : 'independent',
    familyArc: character.personality.includes('empathetic') ? 'caregiver' : 'provider',
    healthArc: 'resilient',
    mobilityArc: character.personality.includes('adventurous') ? 'global-opportunist' : 'rooted',
    values,
    tags,
    delayedConsequences: [],
    resolvedConsequences: [],
    unlockedChapterPools: uniqueStrings([
      character.birthplace.toLowerCase().replace(/\s+/g, '-'),
      ...(cityGameplay?.exclusiveChapterPools ?? []),
      ...character.personality.map((trait) => `trait:${trait}`),
    ]),
    blockedChapterPools: [],
    choiceHistory: [],
  };

  return lifeState as GameLifeState;
};

const getChoiceEffectExtension = (choice: NonNullable<StoryNode['choices']>[number]): ChoiceEffectExtension => {
  return choice.effects as typeof choice.effects & ChoiceEffectExtension;
};

const toQueuedConsequence = (
  item: string | Partial<LocalDelayedConsequence>,
  currentNodeId: string,
  choiceId: string,
  currentAge: number,
): LocalDelayedConsequence => {
  if (typeof item === 'string') {
    return {
      id: item,
      sourceNodeId: currentNodeId,
      sourceChoiceId: choiceId,
      createdAtAge: currentAge,
      resolveAtAge: currentAge + 10,
      status: 'queued',
      tags: [],
    };
  }

  return {
    id: item.id ?? `${currentNodeId}:${choiceId}:${currentAge}`,
    sourceNodeId: item.sourceNodeId ?? currentNodeId,
    sourceChoiceId: item.sourceChoiceId ?? choiceId,
    createdAtAge: item.createdAtAge ?? currentAge,
    resolveAtAge: item.resolveAtAge ?? currentAge + 10,
    status: 'queued',
    tags: item.tags ?? [],
  };
};

const updateLifeStateFromChoice = (
  lifeState: GameLifeState,
  currentNodeId: string,
  choiceId: string,
  currentAge: number,
  nextAge: number,
  choice: NonNullable<StoryNode['choices']>[number],
): GameLifeState => {
  const current = lifeState as LocalLifeState;
  const effects = getChoiceEffectExtension(choice);
  const nextLifeState: LocalLifeState = {
    ...current,
    delayedConsequences: [...current.delayedConsequences],
    resolvedConsequences: [...current.resolvedConsequences],
    values: [...current.values],
    tags: [...current.tags],
    unlockedChapterPools: [...current.unlockedChapterPools],
    blockedChapterPools: [...current.blockedChapterPools],
    choiceHistory: [...current.choiceHistory, choiceId],
  };

  if (effects.educationArc) nextLifeState.educationArc = effects.educationArc;
  if (effects.careerArc) nextLifeState.careerArc = effects.careerArc;
  if (effects.relationshipArc) nextLifeState.relationshipArc = effects.relationshipArc;
  if (effects.familyArc) nextLifeState.familyArc = effects.familyArc;
  if (effects.healthArc) nextLifeState.healthArc = effects.healthArc;
  if (effects.mobilityArc) nextLifeState.mobilityArc = effects.mobilityArc;
  if (effects.tags?.length) {
    nextLifeState.tags = uniqueStrings([...nextLifeState.tags, ...effects.tags]);
  }
  if (effects.values?.length) {
    nextLifeState.values = uniqueStrings([...nextLifeState.values, ...effects.values]);
  }
  if (effects.unlockedChapterPools?.length) {
    nextLifeState.unlockedChapterPools = uniqueStrings([
      ...nextLifeState.unlockedChapterPools,
      ...effects.unlockedChapterPools,
    ]);
  }
  if (effects.blockedChapterPools?.length) {
    nextLifeState.blockedChapterPools = uniqueStrings([
      ...nextLifeState.blockedChapterPools,
      ...effects.blockedChapterPools,
    ]);
  }

  if (effects.lifeState) {
    const ls = effects.lifeState;
    if (ls.cityOverride) nextLifeState.city = ls.cityOverride;
    if (ls.city) nextLifeState.city = ls.city;
    if (ls.educationArc) nextLifeState.educationArc = ls.educationArc;
    if (ls.careerArc) nextLifeState.careerArc = ls.careerArc;
    if (ls.relationshipArc) nextLifeState.relationshipArc = ls.relationshipArc;
    if (ls.familyArc) nextLifeState.familyArc = ls.familyArc;
    if (ls.healthArc) nextLifeState.healthArc = ls.healthArc;
    if (ls.mobilityArc) nextLifeState.mobilityArc = ls.mobilityArc;
    if (ls.addTags?.length) {
      nextLifeState.tags = uniqueStrings([...nextLifeState.tags, ...ls.addTags]);
    }
    if (ls.removeTags?.length) {
      const removed = new Set(ls.removeTags);
      nextLifeState.tags = nextLifeState.tags.filter((tag) => !removed.has(tag));
    }
    if (ls.addValues?.length) {
      nextLifeState.values = uniqueStrings([...nextLifeState.values, ...ls.addValues]);
    }
    if (ls.removeValues?.length) {
      const removed = new Set(ls.removeValues);
      nextLifeState.values = nextLifeState.values.filter((value) => !removed.has(value));
    }
    if (ls.unlockChapterPools?.length) {
      nextLifeState.unlockedChapterPools = uniqueStrings([
        ...nextLifeState.unlockedChapterPools,
        ...ls.unlockChapterPools,
      ]);
    }
    if (ls.blockChapterPools?.length) {
      nextLifeState.blockedChapterPools = uniqueStrings([
        ...nextLifeState.blockedChapterPools,
        ...ls.blockChapterPools,
      ]);
    }
    if (ls.addConsequences?.length) {
      nextLifeState.delayedConsequences = [
        ...nextLifeState.delayedConsequences,
        ...ls.addConsequences.map((item) => toQueuedConsequence(item, currentNodeId, choiceId, currentAge)),
      ];
    }
    if (ls.resolveConsequences?.length) {
      const resolvedIds = new Set(ls.resolveConsequences);
      const resolvedNow = nextLifeState.delayedConsequences
        .filter((consequence) => resolvedIds.has(consequence.id))
        .map((consequence) => ({ ...consequence, status: 'resolved' as const, resolveAtAge: nextAge }));
      nextLifeState.resolvedConsequences = [...nextLifeState.resolvedConsequences, ...resolvedNow];
      nextLifeState.delayedConsequences = nextLifeState.delayedConsequences
        .filter((consequence) => !resolvedIds.has(consequence.id));
    }
  }
  if (effects.arcs) {
    Object.assign(nextLifeState, effects.arcs);
  }
  if (effects.addTags?.length) {
    nextLifeState.tags = uniqueStrings([...nextLifeState.tags, ...effects.addTags]);
  }
  if (effects.removeTags?.length) {
    const removed = new Set(effects.removeTags);
    nextLifeState.tags = nextLifeState.tags.filter((tag) => !removed.has(tag));
  }
  if (effects.addValues?.length) {
    nextLifeState.values = uniqueStrings([...nextLifeState.values, ...effects.addValues]);
  }
  if (effects.removeValues?.length) {
    const removed = new Set(effects.removeValues);
    nextLifeState.values = nextLifeState.values.filter((value) => !removed.has(value));
  }
  if (effects.addUnlockedChapterPools?.length) {
    nextLifeState.unlockedChapterPools = uniqueStrings([
      ...nextLifeState.unlockedChapterPools,
      ...effects.addUnlockedChapterPools,
    ]);
  }
  if (effects.addBlockedChapterPools?.length) {
    nextLifeState.blockedChapterPools = uniqueStrings([
      ...nextLifeState.blockedChapterPools,
      ...effects.addBlockedChapterPools,
    ]);
  }
  if (effects.clearBlockedChapterPools?.length) {
    const cleared = new Set(effects.clearBlockedChapterPools);
    nextLifeState.blockedChapterPools = nextLifeState.blockedChapterPools.filter((pool) => !cleared.has(pool));
  }
  if (effects.delayedConsequences?.length) {
    nextLifeState.delayedConsequences = [
      ...nextLifeState.delayedConsequences,
      ...effects.delayedConsequences.map((item) => toQueuedConsequence(item, currentNodeId, choiceId, currentAge)),
    ];
  }
  if (effects.resolveConsequences?.length) {
    const resolvedIds = new Set(effects.resolveConsequences);
    const resolvedNow = nextLifeState.delayedConsequences
      .filter((consequence) => resolvedIds.has(consequence.id))
      .map((consequence) => ({ ...consequence, status: 'resolved' as const, resolveAtAge: nextAge }));
    nextLifeState.resolvedConsequences = [...nextLifeState.resolvedConsequences, ...resolvedNow];
    nextLifeState.delayedConsequences = nextLifeState.delayedConsequences
      .filter((consequence) => !resolvedIds.has(consequence.id));
  }

  const ageResolved = nextLifeState.delayedConsequences
    .filter((consequence) => consequence.resolveAtAge <= nextAge)
    .map((consequence) => ({ ...consequence, status: 'resolved' as const }));
  if (ageResolved.length > 0) {
    nextLifeState.resolvedConsequences = [...nextLifeState.resolvedConsequences, ...ageResolved];
    nextLifeState.delayedConsequences = nextLifeState.delayedConsequences
      .filter((consequence) => consequence.resolveAtAge > nextAge);
    nextLifeState.tags = uniqueStrings([
      ...nextLifeState.tags,
      ...ageResolved.flatMap((consequence) => consequence.tags),
    ]);
  }

  return nextLifeState as GameLifeState;
};

const getStoryGeneratorRuntime = (): StoryGeneratorRuntime => (
  storyGenerator as StoryGeneratorRuntime
);

const withLifeState = (character: Character, lifeState: GameLifeState): Character => (
  { ...character, lifeState } as Character
);

const normalizeGeneratedNodes = (
  segment: StoryNode[] | { nodes?: StoryNode[] } | undefined,
): StoryNode[] => {
  if (Array.isArray(segment)) return segment;
  if (segment && Array.isArray(segment.nodes)) return segment.nodes;
  return [];
};

const mergeChoices = (
  current: StoryNode['choices'],
  incoming: StoryNode['choices'],
): StoryNode['choices'] => {
  if (!current?.length) return incoming;
  if (!incoming?.length) return current;

  const byId = new Map(current.map((choice) => [choice.id, choice]));
  for (const choice of incoming) {
    byId.set(choice.id, choice);
  }

  return Array.from(byId.values());
};

const mergeNextNodeIds = (
  current: StoryNode['nextNodeIds'],
  incoming: StoryNode['nextNodeIds'],
): StoryNode['nextNodeIds'] => {
  if (!current?.length) return incoming;
  if (!incoming?.length) return current;
  return [...new Set([...current, ...incoming])];
};

const mergeNodesById = (existingNodes: StoryNode[], incomingNodes: StoryNode[]): StoryNode[] => {
  if (incomingNodes.length === 0) return existingNodes;

  const merged = new Map(existingNodes.map((node) => [node.id, node]));
  for (const incoming of incomingNodes) {
    const current = merged.get(incoming.id);
    if (!current) {
      merged.set(incoming.id, incoming);
      continue;
    }

    merged.set(incoming.id, {
      ...current,
      ...incoming,
      visited: current.visited || incoming.visited,
      choices: mergeChoices(current.choices, incoming.choices),
      nextNodeIds: mergeNextNodeIds(current.nextNodeIds, incoming.nextNodeIds),
    });
  }

  return Array.from(merged.values());
};

const rebuildConnections = (nodes: StoryNode[]): { from: string; to: string }[] => (
  storyGenerator.generateConnections(nodes)
);

const buildInitialGraph = (
  character: Character,
  lifeState: GameLifeState,
): { nodes: StoryNode[]; connections: { from: string; to: string }[] } => {
  const runtime = getStoryGeneratorRuntime();
  const generatedNodes = normalizeGeneratedNodes(
    runtime.generateInitialLifeStory?.(withLifeState(character, lifeState)),
  );
  const nodes = generatedNodes.length > 0
    ? generatedNodes
    : storyGenerator.generateLifeStory(withLifeState(character, lifeState));

  return {
    nodes,
    connections: rebuildConnections(nodes),
  };
};

const maybeGenerateNextChapter = (context: ChapterGenerationContext): StoryNode[] => {
  const runtime = getStoryGeneratorRuntime();
  if (!runtime.generateNextChapter) return [];

  try {
    return normalizeGeneratedNodes(runtime.generateNextChapter({
      character: withLifeState(context.character, context.lifeState),
      lifeState: context.lifeState,
      existingNodes: context.nodes,
      lastChoiceId: context.choiceId,
      nodes: context.nodes,
      currentNodeId: context.currentNodeId,
      previousNodeId: context.previousNodeId,
      choiceId: context.choiceId,
      visitedNodeIds: Array.from(context.visitedNodes),
      madeDecisions: Object.fromEntries(context.madeDecisions),
    }));
  } catch {
    return [];
  }
};

const appendGeneratedChapter = (
  nodes: StoryNode[],
  generatedNodes: StoryNode[],
): { nodes: StoryNode[]; connections: { from: string; to: string }[] } => {
  if (generatedNodes.length === 0) {
    return {
      nodes,
      connections: rebuildConnections(nodes),
    };
  }

  const mergedNodes = mergeNodesById(nodes, generatedNodes);
  return {
    nodes: mergedNodes,
    connections: rebuildConnections(mergedNodes),
  };
};

const cloneCharacter = (character: Character): Character => ({
  ...character,
  personality: [...character.personality],
  skills: [...character.skills],
});

const cloneLifeState = (lifeState: GameLifeState): GameLifeState => {
  const current = lifeState as LocalLifeState;
  return {
    ...current,
    values: [...current.values],
    tags: [...current.tags],
    delayedConsequences: current.delayedConsequences.map((c) => ({ ...c, tags: [...c.tags] })),
    resolvedConsequences: current.resolvedConsequences.map((c) => ({ ...c, tags: [...c.tags] })),
    unlockedChapterPools: [...current.unlockedChapterPools],
    blockedChapterPools: [...current.blockedChapterPools],
    choiceHistory: [...current.choiceHistory],
  } as GameLifeState;
};

const cloneCast = (cast: CastMember[]): CastMember[] => cast.map((m) => ({ ...m }));

const createSnapshot = (
  character: Character,
  lifeState: GameLifeState,
  cast?: CastMember[],
  keepsakes?: Keepsake[],
  triggeredEraAges?: number[],
  eraBonus?: EraBonus | null,
): NodeSnapshot => ({
  character: cloneCharacter(character),
  lifeState: cloneLifeState(lifeState),
  cast: cast ? cloneCast(cast) : undefined,
  keepsakes: keepsakes ? keepsakes.map((k) => ({ ...k })) : undefined,
  triggeredEraAges: triggeredEraAges ? [...triggeredEraAges] : undefined,
  eraBonus: eraBonus ? { ...eraBonus } : null,
});

const createRunId = () => `life-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

type PersistedActiveRun = {
  runId: string;
  character: Character;
  lifeState: GameLifeState;
  nodes: StoryNode[];
  connections: { from: string; to: string }[];
  currentNodeId: string;
  visitedNodes: string[];
  madeDecisions: [string, string][];
  nodeSnapshots: Record<string, NodeSnapshot>;
  exploredChoices: Record<string, string[]>;
  cast?: CastMember[];
  keepsakes?: Keepsake[];
  triggeredEraAges?: number[];
  eraBonus?: EraBonus | null;
  originalTimeline?: ArchivedLife | null;
};

const readSoundPreference = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
};

const readMusicPreference = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(MUSIC_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
};

const readSavedRun = (): PersistedActiveRun | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedActiveRun;
    if (!parsed?.character?.name || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const saveActiveRun = (run: PersistedActiveRun | null) => {
  if (typeof window === 'undefined') return;
  try {
    if (!run) {
      window.localStorage.removeItem(ACTIVE_RUN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(run));
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
};

const readArchive = (): ArchivedLife[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveArchive = (archive: ArchivedLife[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(archive.slice(0, 30)));
  } catch {
    // Ignore storage errors
  }
};

const buildArchivedLife = (
  runId: string,
  character: Character,
  lifeState: GameLifeState,
  nodes: StoryNode[],
  visitedNodes: Set<string>,
  existingArchive: ArchivedLife[],
  cast: CastMember[] = [],
  keepsakes: Keepsake[] = [],
): ArchivedLife => {
  const visitedNodeList = nodes.filter((n) => visitedNodes.has(n.id));
  const lifeQuality = Math.round(((character.health + character.money + character.happiness) / 3) * 20);
  const snapshot = getReplayabilitySnapshot(lifeState);
  const summary = generateLifeSummary(character, visitedNodeList, lifeQuality, lifeState, { cast, keepsakes });
  const epithet = getLifeEpithet(character, lifeState, lifeQuality);
  const isAlternateTimeline = existingArchive.some((item) => item.id.startsWith(`${runId}:`));
  const closest = getClosestCastMember(cast);

  return {
    id: `${runId}:${Date.now()}`,
    runId,
    completedAt: new Date().toISOString(),
    name: character.name,
    gender: character.gender,
    birthplace: character.birthplace,
    location: character.location,
    birthYear: character.birthYear,
    age: character.age,
    occupation: character.occupation,
    health: character.health,
    money: character.money,
    happiness: character.happiness,
    lifeQuality,
    epithet,
    arcs: snapshot.arcs.slice(0, 4),
    summary,
    visitedCount: visitedNodes.size,
    totalNodes: nodes.length,
    isAlternateTimeline,
    keepsakeNames: keepsakes.map((k) => k.name),
    closestBond: closest ? { name: closest.name, roleLabel: closest.roleLabel, bond: closest.bond } : null,
  };
};

const initialSoundEnabled = readSoundPreference();
setSoundEnabled(initialSoundEnabled);
const initialMusicEnabled = readMusicPreference();
musicEngine.setEnabled(initialMusicEnabled);
const initialArchive = readArchive();
const initialJournal = loadDiscoveryJournal(initialArchive);

const useGameStore = create<GameStore>((set, get) => ({
  // Initial state
  character: {
    name: '',
    gender: 'female',
    birthplace: '',
    birthYear: 2000,
    age: 0,
    location: '',
    occupation: '',
    health: 5,
    money: 1,
    happiness: 3,
    personality: [],
    skills: [],
  },
  currentNodeId: 'start',
  visitedNodes: new Set(['start']),
  madeDecisions: new Map(),
  isReliveMode: false,
  gameStarted: false,
  gameEnded: false,
  lifeState: createInitialLifeState({
    name: '',
    gender: 'female',
    birthplace: '',
    birthYear: 2000,
    age: 0,
    location: '',
    occupation: '',
    health: 5,
    money: 1,
    happiness: 3,
    personality: [],
    skills: [],
  }),
  currentView: 'title',
  nodes: [],
  connections: [],
  runId: '',
  nodeSnapshots: {},
  exploredChoices: {},
  lastStatDelta: null,
  hasSavedRun: readSavedRun() !== null,
  archivedLives: initialArchive,
  soundEnabled: initialSoundEnabled,
  musicEnabled: initialMusicEnabled,
  pendingRoll: null,
  activeStatEvent: null,
  queuedStatEvent: null,
  triggeredStatEvents: [],
  fateStats: { ...EMPTY_FATE_STATS },
  cast: [],
  keepsakes: [],
  recentKeepsake: null,
  activeEraAction: null,
  queuedEraAction: null,
  triggeredEraAges: [],
  eraBonus: null,
  originalTimeline: null,
  discoveryJournal: initialJournal,
  fateSparks: 2,
  rewindCharges: 2,
  textSpeed: 'fast',
  citiesLived: [],
  lastDecisionNodeId: null,
  dreamStagesCompleted: 0,
  recentDreamMilestone: null,
  rewindFlashAt: 0,
  focusEnergy: 3,
  recentFocusToast: null,

  // Start a new game - go to character creation
  startGame: () => {
    set({
      currentView: 'create',
    });
  },

  // Create character from user input
  createCharacter: (input: CharacterInput) => {
    const character = createCharacterFromInput(input);
    const lifeState = createInitialLifeState(character);
    const { nodes, connections } = buildInitialGraph(character, lifeState);

    // Mark start as visited
    const visitedNodes = new Set(['start']);
    const nodesWithVisited = nodes.map(n => ({
      ...n,
      visited: n.id === 'start',
    }));
    const runId = createRunId();
    const initialCast = generateInitialCast(character);
    const nodeSnapshots: Record<string, NodeSnapshot> = {
      start: createSnapshot(character, lifeState, initialCast, [], [], null),
    };
    const exploredChoices: Record<string, string[]> = {};

    saveActiveRun({
      runId,
      character,
      lifeState,
      nodes: nodesWithVisited,
      connections,
      currentNodeId: 'start',
      visitedNodes: Array.from(visitedNodes),
      madeDecisions: [],
      nodeSnapshots,
      exploredChoices,
      cast: initialCast,
      keepsakes: [],
      triggeredEraAges: [],
      eraBonus: null,
      originalTimeline: null,
    });

    set({
      runId,
      character,
      nodes: nodesWithVisited,
      connections,
      currentNodeId: 'start',
      visitedNodes,
      madeDecisions: new Map(),
      lifeState,
      nodeSnapshots,
      exploredChoices,
      lastStatDelta: null,
      pendingRoll: null,
      activeStatEvent: null,
      queuedStatEvent: null,
      triggeredStatEvents: [],
      fateStats: { ...EMPTY_FATE_STATS },
      cast: initialCast,
      keepsakes: [],
      recentKeepsake: null,
      activeEraAction: null,
      queuedEraAction: null,
      triggeredEraAges: [],
      eraBonus: null,
      originalTimeline: null,
      fateSparks: 2,
      rewindCharges: 2,
      citiesLived: [character.birthplace],
      lastDecisionNodeId: null,
      dreamStagesCompleted: 0,
      recentDreamMilestone: null,
      focusEnergy: 3,
      recentFocusToast: null,
      hasSavedRun: true,
      isReliveMode: false,
      gameStarted: true,
      gameEnded: false,
      currentView: 'game',
    });
  },

  // Create random character
  createRandomCharacter: () => {
    const character = storyGenerator.generateRandomCharacter();
    const lifeState = createInitialLifeState(character);
    const { nodes, connections } = buildInitialGraph(character, lifeState);

    const visitedNodes = new Set(['start']);
    const nodesWithVisited = nodes.map(n => ({
      ...n,
      visited: n.id === 'start',
    }));
    const runId = createRunId();
    const initialCast = generateInitialCast(character);
    const nodeSnapshots: Record<string, NodeSnapshot> = {
      start: createSnapshot(character, lifeState, initialCast, [], [], null),
    };
    const exploredChoices: Record<string, string[]> = {};

    saveActiveRun({
      runId,
      character,
      lifeState,
      nodes: nodesWithVisited,
      connections,
      currentNodeId: 'start',
      visitedNodes: Array.from(visitedNodes),
      madeDecisions: [],
      nodeSnapshots,
      exploredChoices,
      cast: initialCast,
      keepsakes: [],
      triggeredEraAges: [],
      eraBonus: null,
      originalTimeline: null,
    });

    set({
      runId,
      character,
      nodes: nodesWithVisited,
      connections,
      currentNodeId: 'start',
      visitedNodes,
      madeDecisions: new Map(),
      lifeState,
      nodeSnapshots,
      exploredChoices,
      lastStatDelta: null,
      pendingRoll: null,
      activeStatEvent: null,
      queuedStatEvent: null,
      triggeredStatEvents: [],
      fateStats: { ...EMPTY_FATE_STATS },
      cast: initialCast,
      keepsakes: [],
      recentKeepsake: null,
      activeEraAction: null,
      queuedEraAction: null,
      triggeredEraAges: [],
      eraBonus: null,
      originalTimeline: null,
      fateSparks: 2,
      rewindCharges: 2,
      citiesLived: [character.birthplace],
      lastDecisionNodeId: null,
      dreamStagesCompleted: 0,
      recentDreamMilestone: null,
      focusEnergy: 3,
      recentFocusToast: null,
      hasSavedRun: true,
      isReliveMode: false,
      gameStarted: true,
      gameEnded: false,
      currentView: 'game',
    });
  },

  // Resume saved in-progress life from localStorage
  resumeSavedGame: () => {
    const saved = readSavedRun();
    if (!saved) {
      set({ hasSavedRun: false });
      return;
    }

    const restoredLifeState = saved.lifeState ?? createInitialLifeState(saved.character);
    const restoredConnections = Array.isArray(saved.connections) && saved.connections.length > 0
      ? saved.connections
      : rebuildConnections(saved.nodes);
    const restoredVisited = Array.isArray(saved.visitedNodes) && saved.visitedNodes.length > 0
      ? saved.visitedNodes
      : ['start'];
    const restoredDecisions = Array.isArray(saved.madeDecisions)
      ? saved.madeDecisions
      : [];
    const restoredCast = Array.isArray(saved.cast) && saved.cast.length > 0
      ? saved.cast
      : generateInitialCast(saved.character);

    set({
      runId: saved.runId || createRunId(),
      character: saved.character,
      lifeState: restoredLifeState,
      nodes: saved.nodes,
      connections: restoredConnections,
      currentNodeId: saved.currentNodeId || 'start',
      visitedNodes: new Set(restoredVisited),
      madeDecisions: new Map(restoredDecisions),
      nodeSnapshots: saved.nodeSnapshots ?? {},
      exploredChoices: saved.exploredChoices ?? {},
      lastStatDelta: null,
      pendingRoll: null,
      activeStatEvent: null,
      queuedStatEvent: null,
      cast: restoredCast,
      keepsakes: Array.isArray(saved.keepsakes) ? saved.keepsakes : [],
      recentKeepsake: null,
      activeEraAction: null,
      queuedEraAction: null,
      triggeredEraAges: Array.isArray(saved.triggeredEraAges) ? saved.triggeredEraAges : [],
      eraBonus: saved.eraBonus ?? null,
      originalTimeline: saved.originalTimeline ?? null,
      isReliveMode: false,
      gameStarted: true,
      gameEnded: false,
      currentView: 'game',
    });
  },

  // Make a choice at a decision node
  makeChoice: (choiceId: string) => {
    const state = get();
    const currentNode = state.getCurrentNode();
    if (!currentNode || !currentNode.choices) return;

    const choice = currentNode.choices.find(c => c.id === choiceId);
    if (!choice) return;

    // Evaluate whether this choice is a risky push-your-luck bet
    const riskProfile = evaluateChoiceRisk(choice, currentNode, state.character, {
      cast: state.cast,
      keepsakes: state.keepsakes,
      eraBonus: state.eraBonus,
    });
    const rollResult = riskProfile ? resolveRiskRoll(riskProfile, choice, state.character) : null;
    const nextEraBonus = riskProfile ? null : state.eraBonus;

    // Update character based on choice effects + any risk roll bonus/penalty
    const newCharacter = cloneCharacter(state.character);
    const totalHealthEffect = (choice.effects.health ?? 0) + (rollResult?.statDelta.health ?? 0);
    const totalMoneyEffect = (choice.effects.money ?? 0) + (rollResult?.statDelta.money ?? 0);
    const totalHappinessEffect = (choice.effects.happiness ?? 0) + (rollResult?.statDelta.happiness ?? 0);

    if (choice.effects.health !== undefined || rollResult?.statDelta.health !== undefined) {
      newCharacter.health = clampStat(newCharacter.health + totalHealthEffect);
    }
    if (choice.effects.money !== undefined || rollResult?.statDelta.money !== undefined) {
      newCharacter.money = clampStat(newCharacter.money + totalMoneyEffect);
    }
    if (choice.effects.happiness !== undefined || rollResult?.statDelta.happiness !== undefined) {
      newCharacter.happiness = clampStat(newCharacter.happiness + totalHappinessEffect);
    }
    if (choice.effects.occupation) {
      newCharacter.occupation = choice.effects.occupation;
    }
    if (choice.effects.location) {
      newCharacter.location = choice.effects.location;
    }

    const healthDelta = newCharacter.health - state.character.health;
    const moneyDelta = newCharacter.money - state.character.money;
    const happinessDelta = newCharacter.happiness - state.character.happiness;

    const nextFateStats: FateStats = {
      ...state.fateStats,
      gamblesWon: state.fateStats.gamblesWon + (rollResult && rollResult.outcome !== 'setback' ? 1 : 0),
      gamblesLost: state.fateStats.gamblesLost + (rollResult && rollResult.outcome === 'setback' ? 1 : 0),
      criticals: state.fateStats.criticals + (rollResult && rollResult.outcome === 'critical' ? 1 : 0),
    };

    const prefetchedNodes = maybeGenerateNextChapter({
      character: state.character,
      lifeState: state.lifeState,
      nodes: state.nodes,
      currentNodeId: currentNode.id,
      previousNodeId: state.currentNodeId,
      choiceId: choice.id,
      visitedNodes: state.visitedNodes,
      madeDecisions: state.madeDecisions,
    });
    const prefetchedGraph = appendGeneratedChapter(state.nodes, prefetchedNodes);

    // Update age based on next node's year
    const nextNode = prefetchedGraph.nodes.find((node) => node.id === choice.nextNodeId);
    if (!nextNode) return;
    const newLifeState = updateLifeStateFromChoice(
      state.lifeState,
      currentNode.id,
      choice.id,
      state.character.age,
      nextNode.age,
      choice,
    );
    const prevAge = state.character.age;
    newCharacter.age = nextNode.age;

    const nextCast = updateCastForStep(state.cast, currentNode, choice, nextNode.age, newCharacter);
    const relocated = Boolean(choice.effects.location && choice.effects.location !== state.character.location);
    const earnedKeepsake = checkEarnedKeepsake(state.keepsakes, {
      year: nextNode.year,
      age: nextNode.age,
      node: nextNode,
      choice,
      wasCriticalRoll: rollResult?.outcome === 'critical',
      relocated,
    });
    const nextKeepsakes = earnedKeepsake ? [...state.keepsakes, earnedKeepsake] : state.keepsakes;
    if (earnedKeepsake) {
      sfx.milestone();
    }

    // Record the decision
    const newDecisions = new Map(state.madeDecisions);
    newDecisions.set(currentNode.id, choiceId);

    const prevExplored = state.exploredChoices[currentNode.id] ?? [];
    const newExploredChoices: Record<string, string[]> = {
      ...state.exploredChoices,
      [currentNode.id]: uniqueStrings([...prevExplored, choiceId]),
    };

    // Mark next node as visited
    const newVisitedNodes = new Set(state.visitedNodes);
    newVisitedNodes.add(choice.nextNodeId);

    // Update nodes array to mark as visited
    const visitedGraphNodes = prefetchedGraph.nodes.map(n =>
      n.id === choice.nextNodeId ? { ...n, visited: true } : n
    );
    const appendedNodes = maybeGenerateNextChapter({
      character: newCharacter,
      lifeState: newLifeState,
      nodes: visitedGraphNodes,
      currentNodeId: choice.nextNodeId,
      previousNodeId: currentNode.id,
      choiceId: choice.id,
      visitedNodes: newVisitedNodes,
      madeDecisions: newDecisions,
    });
    const appendedGraph = appendGeneratedChapter(visitedGraphNodes, appendedNodes);

    // Check if hitting 0 or 5 triggers a Crisis or Breakthrough event
    const isEnd = nextNode.type === 'end';
    const statEvent = isEnd ? null : checkStatEvent(state.character, newCharacter, nextNode, state.triggeredStatEvents);
    const nextTriggeredEvents = statEvent
      ? uniqueStrings([...state.triggeredStatEvents, statEvent.id])
      : state.triggeredStatEvents;

    // Check between-chapter Era Action milestone
    const eraPrompt = isEnd
      ? null
      : checkEraActionPrompt(prevAge, nextNode.age, newCharacter, nextCast, state.triggeredEraAges);
    const nextTriggeredEraAges = eraPrompt
      ? [...state.triggeredEraAges, eraPrompt.milestoneAge]
      : state.triggeredEraAges;

    const newNodeSnapshots: Record<string, NodeSnapshot> = {
      ...state.nodeSnapshots,
      [currentNode.id]: state.nodeSnapshots[currentNode.id] ?? createSnapshot(
        state.character,
        state.lifeState,
        state.cast,
        state.keepsakes,
        state.triggeredEraAges,
        state.eraBonus,
      ),
      [choice.nextNodeId]: createSnapshot(
        newCharacter,
        newLifeState,
        nextCast,
        nextKeepsakes,
        nextTriggeredEraAges,
        nextEraBonus,
      ),
    };

    const lastStatDelta: StatDelta | null =
      healthDelta !== 0 || moneyDelta !== 0 || happinessDelta !== 0
        ? {
            health: healthDelta || undefined,
            money: moneyDelta || undefined,
            happiness: happinessDelta || undefined,
            nodeId: choice.nextNodeId,
          }
        : null;

    let archivedLives = state.archivedLives;
    let originalTimeline = state.originalTimeline;
    let discoveryJournal = state.discoveryJournal;

    if (isEnd) {
      const archived = buildArchivedLife(
        state.runId || createRunId(),
        newCharacter,
        newLifeState,
        appendedGraph.nodes,
        newVisitedNodes,
        state.archivedLives,
        nextCast,
        nextKeepsakes,
      );
      archivedLives = [archived, ...state.archivedLives].slice(0, 30);
      if (!originalTimeline) {
        originalTimeline = archived;
      }
      discoveryJournal = recordCompletedLifeInJournal(
        state.discoveryJournal,
        archived,
        nextKeepsakes,
        nextTriggeredEvents,
        nextFateStats,
      );
      saveArchive(archivedLives);
      saveActiveRun(null);
    } else {
      saveActiveRun({
        runId: state.runId || createRunId(),
        character: newCharacter,
        lifeState: newLifeState,
        nodes: appendedGraph.nodes,
        connections: appendedGraph.connections,
        currentNodeId: choice.nextNodeId,
        visitedNodes: Array.from(newVisitedNodes),
        madeDecisions: Array.from(newDecisions.entries()),
        nodeSnapshots: newNodeSnapshots,
        exploredChoices: newExploredChoices,
        cast: nextCast,
        keepsakes: nextKeepsakes,
        triggeredEraAges: nextTriggeredEraAges,
        eraBonus: nextEraBonus,
        originalTimeline,
      });
    }

    const nextCitiesLived = uniqueStrings([
      ...state.citiesLived,
      newCharacter.birthplace,
      newCharacter.location,
    ].filter(Boolean));

    const dreamEval = evaluateDreamQuest({
      character: newCharacter,
      cast: nextCast,
      keepsakes: nextKeepsakes,
      fateStats: nextFateStats,
      citiesLived: nextCitiesLived,
      visitedCount: newVisitedNodes.size,
    });
    const newlyCompletedDream = dreamEval.completedCount > state.dreamStagesCompleted;
    const completedDreamStage = newlyCompletedDream
      ? dreamEval.stages[dreamEval.completedCount - 1]
      : null;
    const sparkGain = (newlyCompletedDream ? 1 : 0) + (earnedKeepsake ? 1 : 0);
    const nextFateSparks = Math.min(3, state.fateSparks + sparkGain);
    if (newlyCompletedDream) {
      sfx.milestone();
    }

    set({
      character: newCharacter,
      currentNodeId: choice.nextNodeId,
      visitedNodes: newVisitedNodes,
      madeDecisions: newDecisions,
      lifeState: newLifeState,
      nodes: appendedGraph.nodes,
      connections: appendedGraph.connections,
      nodeSnapshots: newNodeSnapshots,
      exploredChoices: newExploredChoices,
      lastStatDelta,
      pendingRoll: isEnd ? null : rollResult,
      activeStatEvent: isEnd ? null : (rollResult ? null : statEvent),
      queuedStatEvent: isEnd ? null : (rollResult ? statEvent : null),
      triggeredStatEvents: nextTriggeredEvents,
      activeEraAction: isEnd ? null : (!rollResult && !statEvent ? eraPrompt : null),
      queuedEraAction: isEnd ? null : (rollResult || statEvent ? eraPrompt : null),
      triggeredEraAges: nextTriggeredEraAges,
      eraBonus: nextEraBonus,
      cast: nextCast,
      keepsakes: nextKeepsakes,
      recentKeepsake: earnedKeepsake ?? state.recentKeepsake,
      fateStats: nextFateStats,
      fateSparks: nextFateSparks,
      focusEnergy: Math.min(3, state.focusEnergy + 2),
      citiesLived: nextCitiesLived,
      lastDecisionNodeId: currentNode.id,
      dreamStagesCompleted: Math.max(state.dreamStagesCompleted, dreamEval.completedCount),
      recentDreamMilestone: completedDreamStage
        ? {
            title: `${dreamEval.dreamLabel}: ${completedDreamStage.title}`,
            reward: '+1 Fate Spark',
          }
        : state.recentDreamMilestone,
      originalTimeline,
      discoveryJournal,
      archivedLives,
      hasSavedRun: !isEnd,
      gameEnded: isEnd,
      currentView: isEnd ? 'summary' : 'game',
    });
  },

  setTextSpeed: (speed) => set({ textSpeed: speed }),

  dismissDreamMilestone: () => set({ recentDreamMilestone: null }),

  dismissFocusToast: () => set({ recentFocusToast: null }),

  performFocusAction: (actionId) => {
    const state = get();
    if (state.focusEnergy <= 0 || state.gameEnded) return;

    const outcome = resolveFocusAction(actionId, state.character, state.cast, state.eraBonus);
    const newCharacter = cloneCharacter(state.character);
    if (outcome.healthDelta) newCharacter.health = clampStat(newCharacter.health + outcome.healthDelta);
    if (outcome.moneyDelta) newCharacter.money = clampStat(newCharacter.money + outcome.moneyDelta);
    if (outcome.happinessDelta) newCharacter.happiness = clampStat(newCharacter.happiness + outcome.happinessDelta);

    let nextCast = state.cast;
    if (outcome.boostedCastName) {
      nextCast = state.cast.map((m) =>
        m.name === outcome.boostedCastName ? { ...m, bond: Math.min(5, m.bond + 1) } : m,
      );
    }

    sfx.milestone();

    set({
      character: newCharacter,
      cast: nextCast,
      eraBonus: outcome.nextEraBonus,
      focusEnergy: Math.max(0, state.focusEnergy - 1),
      recentFocusToast: outcome.toast,
      lastStatDelta:
        outcome.healthDelta || outcome.moneyDelta || outcome.happinessDelta
          ? {
              health: outcome.healthDelta || undefined,
              money: outcome.moneyDelta || undefined,
              happiness: outcome.happinessDelta || undefined,
              nodeId: state.currentNodeId,
            }
          : state.lastStatDelta,
    });
  },

  lockTimedRoll: (needlePosition) => {
    const state = get();
    const roll = state.pendingRoll;
    if (!roll) return;

    const clamped = Math.max(1, Math.min(100, Math.round(needlePosition)));
    const critThreshold = Math.max(8, Math.floor(roll.chance * 0.25));
    const nextOutcome: RiskRollResult['outcome'] =
      clamped <= critThreshold
        ? 'critical'
        : clamped <= roll.chance
          ? 'success'
          : 'setback';

    const prevOutcome = roll.outcome;
    const newCharacter = cloneCharacter(state.character);
    let statDelta = roll.statDelta;

    if (prevOutcome === 'setback' && nextOutcome !== 'setback') {
      newCharacter.happiness = clampStat(newCharacter.happiness + 1);
      newCharacter.money = clampStat(newCharacter.money + (nextOutcome === 'critical' ? 2 : 1));
      statDelta = {
        happiness: 1,
        money: nextOutcome === 'critical' ? 2 : 1,
      };
    } else if (prevOutcome !== 'setback' && nextOutcome === 'setback') {
      newCharacter.happiness = clampStat(newCharacter.happiness - 1);
      statDelta = { happiness: -1 };
    }

    if (nextOutcome === 'critical') sfx.rollCritical();
    else if (nextOutcome === 'success') sfx.rollSuccess();
    else sfx.rollFail();

    set({
      character: newCharacter,
      pendingRoll: {
        ...roll,
        roll: clamped,
        outcome: nextOutcome,
        headline:
          nextOutcome === 'critical'
            ? 'PERFECT TIMING · CRITICAL'
            : nextOutcome === 'success'
              ? 'LOCKED IN · SUCCESS'
              : 'OFF THE MARK · SETBACK',
        narrative:
          nextOutcome === 'critical'
            ? 'Razor-sharp timing hit the golden zone — turning this crossroad into a defining triumph.'
            : nextOutcome === 'success'
              ? 'You locked the moment inside the window and carried the leap home.'
              : 'The needle slipped past the threshold. Spend a Fate Spark to defy fate, or wear the scar.',
        statDelta,
      },
      fateStats: {
        ...state.fateStats,
        gamblesWon:
          state.fateStats.gamblesWon +
          (prevOutcome === 'setback' && nextOutcome !== 'setback' ? 1 : 0) -
          (prevOutcome !== 'setback' && nextOutcome === 'setback' ? 1 : 0),
        gamblesLost: Math.max(
          0,
          state.fateStats.gamblesLost +
            (prevOutcome !== 'setback' && nextOutcome === 'setback' ? 1 : 0) -
            (prevOutcome === 'setback' && nextOutcome !== 'setback' ? 1 : 0),
        ),
        criticals: Math.max(
          0,
          state.fateStats.criticals +
            (prevOutcome !== 'critical' && nextOutcome === 'critical' ? 1 : 0) -
            (prevOutcome === 'critical' && nextOutcome !== 'critical' ? 1 : 0),
        ),
      },
    });
  },

  useSparkOnRoll: (mode) => {
    const state = get();
    const roll = state.pendingRoll;
    if (!roll || state.fateSparks <= 0) return;

    const newCharacter = cloneCharacter(state.character);
    const prevOutcome = roll.outcome;
    let nextRollNum = roll.roll;
    let nextChance = roll.chance;

    if (mode === 'nudge') {
      nextChance = Math.min(96, roll.chance + 18);
    } else {
      nextRollNum = Math.floor(Math.random() * 100) + 1;
    }

    const critThreshold = Math.max(8, Math.floor(nextChance * 0.25));
    const nextOutcome: RiskRollResult['outcome'] =
      nextRollNum <= critThreshold
        ? 'critical'
        : nextRollNum <= nextChance
          ? 'success'
          : 'setback';

    let extraDelta: { health?: number; money?: number; happiness?: number } = {};
    if (prevOutcome === 'setback' && nextOutcome !== 'setback') {
      // Reverse setback feel & award a clean breakthrough bounce
      newCharacter.happiness = clampStat(newCharacter.happiness + 1);
      newCharacter.money = clampStat(newCharacter.money + (nextOutcome === 'critical' ? 2 : 1));
      extraDelta = {
        happiness: 1,
        money: nextOutcome === 'critical' ? 2 : 1,
      };
      if (nextOutcome === 'critical') sfx.rollCritical();
      else sfx.rollSuccess();
    } else if (nextOutcome === 'setback') {
      sfx.rollFail();
    } else {
      sfx.rollSuccess();
    }

    const updatedRoll: RiskRollResult = {
      ...roll,
      id: `${roll.id}-spark-${Date.now()}`,
      chance: nextChance,
      roll: nextRollNum,
      outcome: nextOutcome,
      headline:
        nextOutcome === 'critical'
          ? 'FATE REWRITTEN · CRITICAL'
          : nextOutcome === 'success'
            ? 'SPARK OVERRIDE · SUCCESS'
            : 'FATE HELD FIRM',
      narrative:
        nextOutcome !== 'setback'
          ? mode === 'nudge'
            ? 'You refused to accept the miss — burning a Fate Spark to tip the moment in your favor.'
            : 'The second roll bent the timeline cleanly toward your side.'
          : 'Even with a Fate Spark spent, the odds refused to budge this time.',
      statDelta: nextOutcome !== 'setback' ? extraDelta : roll.statDelta,
    };

    const nextFateStats: FateStats = {
      ...state.fateStats,
      gamblesWon: state.fateStats.gamblesWon + (prevOutcome === 'setback' && nextOutcome !== 'setback' ? 1 : 0),
      gamblesLost: Math.max(0, state.fateStats.gamblesLost - (prevOutcome === 'setback' && nextOutcome !== 'setback' ? 1 : 0)),
      criticals: state.fateStats.criticals + (prevOutcome !== 'critical' && nextOutcome === 'critical' ? 1 : 0),
    };

    set({
      character: newCharacter,
      fateSparks: Math.max(0, state.fateSparks - 1),
      pendingRoll: updatedRoll,
      fateStats: nextFateStats,
    });
  },

  useMidRunRewind: () => {
    const state = get();
    if (state.rewindCharges <= 0 || !state.lastDecisionNodeId) return;
    const targetId = state.lastDecisionNodeId;
    if (!state.visitedNodes.has(targetId)) return;

    sfx.relive();
    const snapshot = state.nodeSnapshots[targetId];
    if (snapshot) {
      set({
        character: cloneCharacter(snapshot.character),
        lifeState: cloneLifeState(snapshot.lifeState),
        cast: snapshot.cast ? snapshot.cast.map((m) => ({ ...m })) : state.cast,
        keepsakes: snapshot.keepsakes ? snapshot.keepsakes.map((k) => ({ ...k })) : state.keepsakes,
        triggeredEraAges: snapshot.triggeredEraAges ? [...snapshot.triggeredEraAges] : state.triggeredEraAges,
        eraBonus: snapshot.eraBonus ?? null,
        currentNodeId: targetId,
        rewindCharges: Math.max(0, state.rewindCharges - 1),
        lastDecisionNodeId: null,
        pendingRoll: null,
        activeStatEvent: null,
        activeEraAction: null,
        rewindFlashAt: Date.now(),
      });
    } else {
      set({
        currentNodeId: targetId,
        rewindCharges: Math.max(0, state.rewindCharges - 1),
        lastDecisionNodeId: null,
        rewindFlashAt: Date.now(),
      });
    }
  },

  triggerWildcardChoice: (wildcard) => {
    const state = get();
    const currentNode = state.getCurrentNode();
    if (!currentNode || !currentNode.choices?.length) return;

    // Pick the first underlying choice to advance the graph cleanly, then apply Wildcard high-stakes roll + relocation
    const baseChoice = currentNode.choices[0];
    const roll = Math.floor(Math.random() * 100) + 1;
    const critThreshold = Math.max(8, Math.floor(wildcard.chance * 0.25));
    const outcome: RiskRollResult['outcome'] =
      roll <= critThreshold ? 'critical' : roll <= wildcard.chance ? 'success' : 'setback';

    const effects = outcome !== 'setback' ? wildcard.successEffects : wildcard.failEffects;
    const newCharacter = cloneCharacter(state.character);
    if (effects.health) newCharacter.health = clampStat(newCharacter.health + effects.health);
    if (effects.money) newCharacter.money = clampStat(newCharacter.money + effects.money);
    if (effects.happiness) newCharacter.happiness = clampStat(newCharacter.happiness + effects.happiness);
    if (wildcard.targetCity) {
      newCharacter.location = wildcard.targetCity;
    }

    const nextNode = state.nodes.find((n) => n.id === baseChoice.nextNodeId);
    if (nextNode) {
      newCharacter.age = nextNode.age;
    }

    const nextVisited = new Set(state.visitedNodes);
    nextVisited.add(baseChoice.nextNodeId);
    const nextCitiesLived = uniqueStrings([
      ...state.citiesLived,
      newCharacter.birthplace,
      newCharacter.location,
    ].filter(Boolean));

    const rollResult: RiskRollResult = {
      id: `wildcard-roll-${wildcard.id}-${Date.now()}`,
      choiceId: wildcard.id,
      choiceText: wildcard.title,
      chance: wildcard.chance,
      roll,
      outcome,
      tier: 'Long Shot',
      headline: outcome !== 'setback' ? wildcard.successHeadline.toUpperCase() : wildcard.failHeadline.toUpperCase(),
      narrative:
        outcome !== 'setback'
          ? `Going completely off-script paid off in spectacular fashion.${wildcard.targetCity ? ` You touched down in ${wildcard.targetCity} with a fresh horizon.` : ''}`
          : `The impulsive swing stung — but it gave you a story nobody else will ever live.${wildcard.targetCity ? ` Still, you made it to ${wildcard.targetCity}.` : ''}`,
      modifiers: [{ label: 'Wildcard Impulse', delta: 0 }],
      statDelta: effects,
      nextNodeId: baseChoice.nextNodeId,
    };

    const newNodeSnapshots: Record<string, NodeSnapshot> = {
      ...state.nodeSnapshots,
      [currentNode.id]: state.nodeSnapshots[currentNode.id] ?? createSnapshot(
        state.character,
        state.lifeState,
        state.cast,
        state.keepsakes,
        state.triggeredEraAges,
        state.eraBonus,
      ),
      [baseChoice.nextNodeId]: createSnapshot(
        newCharacter,
        state.lifeState,
        state.cast,
        state.keepsakes,
        state.triggeredEraAges,
        state.eraBonus,
      ),
    };

    set({
      character: newCharacter,
      currentNodeId: baseChoice.nextNodeId,
      visitedNodes: nextVisited,
      nodeSnapshots: newNodeSnapshots,
      citiesLived: nextCitiesLived,
      lastDecisionNodeId: currentNode.id,
      pendingRoll: rollResult,
      fateStats: {
        ...state.fateStats,
        gamblesWon: state.fateStats.gamblesWon + (outcome !== 'setback' ? 1 : 0),
        gamblesLost: state.fateStats.gamblesLost + (outcome === 'setback' ? 1 : 0),
        criticals: state.fateStats.criticals + (outcome === 'critical' ? 1 : 0),
      },
      lastStatDelta: {
        health: effects.health,
        money: effects.money,
        happiness: effects.happiness,
        nodeId: baseChoice.nextNodeId,
      },
    });
  },

  dismissRoll: () => {
    const state = get();
    const nextStatEvent = state.queuedStatEvent ?? state.activeStatEvent;
    const nextEraAction = !nextStatEvent ? (state.queuedEraAction ?? state.activeEraAction) : state.activeEraAction;
    set({
      pendingRoll: null,
      activeStatEvent: nextStatEvent,
      queuedStatEvent: null,
      activeEraAction: nextEraAction,
      queuedEraAction: nextStatEvent ? state.queuedEraAction : null,
    });
  },

  resolveStatEvent: (optionId: string) => {
    const state = get();
    const event = state.activeStatEvent;
    if (!event) return;

    const option = event.options.find((opt) => opt.id === optionId);
    if (!option) return;

    const newCharacter = cloneCharacter(state.character);
    let eventRoll: RiskRollResult | null = null;
    let appliedEffects = option.effects;

    if (option.riskChance !== undefined) {
      const roll = Math.floor(Math.random() * 100) + 1;
      const success = roll <= option.riskChance;
      appliedEffects = success
        ? (option.riskSuccessEffects ?? option.effects)
        : (option.riskFailEffects ?? option.effects);

      eventRoll = {
        id: `event-roll-${option.id}-${Date.now()}`,
        choiceId: option.id,
        choiceText: option.label,
        chance: option.riskChance,
        roll,
        outcome: success ? (roll <= Math.max(8, Math.floor(option.riskChance * 0.25)) ? 'critical' : 'success') : 'setback',
        tier: option.riskChance >= 65 ? 'Calculated Bet' : 'Bold Leap',
        headline: success ? 'CLUTCH RECOVERY' : 'ROUGH LANDING',
        narrative: success
          ? 'Against the pressure, the gamble held — you bought yourself breathing room.'
          : 'The desperate bet didn’t land cleanly, leaving a mark on the season ahead.',
        modifiers: [],
        statDelta: {
          health: appliedEffects.health,
          money: appliedEffects.money,
          happiness: appliedEffects.happiness,
        },
        nextNodeId: state.currentNodeId,
      };
    }

    if (appliedEffects.health !== undefined) {
      newCharacter.health = clampStat(newCharacter.health + appliedEffects.health);
    }
    if (appliedEffects.money !== undefined) {
      newCharacter.money = clampStat(newCharacter.money + appliedEffects.money);
    }
    if (appliedEffects.happiness !== undefined) {
      newCharacter.happiness = clampStat(newCharacter.happiness + appliedEffects.happiness);
    }

    const healthDelta = newCharacter.health - state.character.health;
    const moneyDelta = newCharacter.money - state.character.money;
    const happinessDelta = newCharacter.happiness - state.character.happiness;

    const currentNode = state.getCurrentNode();
    const earnedKeepsake = checkEarnedKeepsake(state.keepsakes, {
      year: currentNode?.year ?? newCharacter.birthYear + newCharacter.age,
      age: newCharacter.age,
      eventKind: event.kind,
      wasCriticalRoll: eventRoll?.outcome === 'critical',
    });
    const nextKeepsakes = earnedKeepsake ? [...state.keepsakes, earnedKeepsake] : state.keepsakes;
    if (earnedKeepsake) {
      sfx.milestone();
    }

    const nextFateStats: FateStats = {
      ...state.fateStats,
      crisesSurvived: state.fateStats.crisesSurvived + (event.kind === 'crisis' ? 1 : 0),
      breakthroughs: state.fateStats.breakthroughs + (event.kind === 'breakthrough' ? 1 : 0),
      gamblesWon: state.fateStats.gamblesWon + (eventRoll && eventRoll.outcome !== 'setback' ? 1 : 0),
      gamblesLost: state.fateStats.gamblesLost + (eventRoll && eventRoll.outcome === 'setback' ? 1 : 0),
      criticals: state.fateStats.criticals + (eventRoll && eventRoll.outcome === 'critical' ? 1 : 0),
    };

    const newNodeSnapshots: Record<string, NodeSnapshot> = {
      ...state.nodeSnapshots,
      [state.currentNodeId]: createSnapshot(
        newCharacter,
        state.lifeState,
        state.cast,
        nextKeepsakes,
        state.triggeredEraAges,
        state.eraBonus,
      ),
    };

    saveActiveRun({
      runId: state.runId || createRunId(),
      character: newCharacter,
      lifeState: state.lifeState,
      nodes: state.nodes,
      connections: state.connections,
      currentNodeId: state.currentNodeId,
      visitedNodes: Array.from(state.visitedNodes),
      madeDecisions: Array.from(state.madeDecisions.entries()),
      nodeSnapshots: newNodeSnapshots,
      exploredChoices: state.exploredChoices,
      cast: state.cast,
      keepsakes: nextKeepsakes,
      triggeredEraAges: state.triggeredEraAges,
      eraBonus: state.eraBonus,
      originalTimeline: state.originalTimeline,
    });

    set({
      character: newCharacter,
      nodeSnapshots: newNodeSnapshots,
      keepsakes: nextKeepsakes,
      recentKeepsake: earnedKeepsake ?? state.recentKeepsake,
      activeStatEvent: null,
      activeEraAction: !eventRoll ? (state.queuedEraAction ?? state.activeEraAction) : state.activeEraAction,
      queuedEraAction: !eventRoll ? null : state.queuedEraAction,
      pendingRoll: eventRoll,
      fateStats: nextFateStats,
      lastStatDelta:
        healthDelta !== 0 || moneyDelta !== 0 || happinessDelta !== 0
          ? {
              health: healthDelta || undefined,
              money: moneyDelta || undefined,
              happiness: happinessDelta || undefined,
              nodeId: state.currentNodeId,
            }
          : state.lastStatDelta,
    });
  },

  resolveEraAction: (optionId: string) => {
    const state = get();
    const prompt = state.activeEraAction;
    if (!prompt) return;

    if (optionId === 'skip') {
      sfx.click();
      set({ activeEraAction: null });
      return;
    }

    const option = prompt.options.find((opt) => opt.id === optionId);
    if (!option) return;

    const newCharacter = cloneCharacter(state.character);
    let eventRoll: RiskRollResult | null = null;
    let appliedEffects = option.effects;

    if (option.riskChance !== undefined) {
      const roll = Math.floor(Math.random() * 100) + 1;
      const success = roll <= option.riskChance;
      appliedEffects = success
        ? (option.riskSuccessEffects ?? option.effects)
        : (option.riskFailEffects ?? option.effects);

      eventRoll = {
        id: `era-roll-${option.id}-${Date.now()}`,
        choiceId: option.id,
        choiceText: option.label,
        chance: option.riskChance,
        roll,
        outcome: success ? (roll <= Math.max(8, Math.floor(option.riskChance * 0.25)) ? 'critical' : 'success') : 'setback',
        tier: 'Calculated Bet',
        headline: success ? 'SEASONAL DIVIDEND' : 'MISSED VENTURE',
        narrative: success
          ? 'Your quiet bet compounded smoothly over those unhurried years.'
          : 'The side venture stumbled, trimming your savings before the next turn.',
        modifiers: [],
        statDelta: {
          health: appliedEffects.health,
          money: appliedEffects.money,
          happiness: appliedEffects.happiness,
        },
        nextNodeId: state.currentNodeId,
      };
    } else {
      sfx.continue();
    }

    if (appliedEffects.health !== undefined) {
      newCharacter.health = clampStat(newCharacter.health + appliedEffects.health);
    }
    if (appliedEffects.money !== undefined) {
      newCharacter.money = clampStat(newCharacter.money + appliedEffects.money);
    }
    if (appliedEffects.happiness !== undefined) {
      newCharacter.happiness = clampStat(newCharacter.happiness + appliedEffects.happiness);
    }

    let nextCast = state.cast;
    if (option.boostCast) {
      let boosted = 0;
      nextCast = state.cast.map((m) => {
        if (m.status === 'unmet' || m.status === 'passed') return m;
        if (option.eraBonus && m.role === 'mentor') {
          const bond = Math.min(5, m.bond + 1);
          return {
            ...m,
            bond,
            status: bond >= 3 ? 'close' : 'strained',
            lastMoment: 'Encouraged your disciplined evenings of study and craft.',
          };
        }
        if (!option.eraBonus && boosted < 2) {
          boosted++;
          const bond = Math.min(5, m.bond + 1);
          return {
            ...m,
            bond,
            status: bond >= 3 ? 'close' : 'strained',
            lastMoment: 'Shared a quiet dinner that closed the distance between you.',
          };
        }
        return m;
      });
    } else if (option.strainPartner) {
      nextCast = state.cast.map((m) => {
        if (m.role !== 'partner' || m.status === 'unmet' || m.status === 'passed') return m;
        const bond = Math.max(0, m.bond - 1);
        return {
          ...m,
          bond,
          status: bond >= 3 ? 'close' : bond >= 1 ? 'strained' : 'estranged',
          lastMoment: 'Felt the long absences during those relentless overtime months.',
        };
      });
    }

    const nextEraBonus = option.eraBonus ?? state.eraBonus;
    const healthDelta = newCharacter.health - state.character.health;
    const moneyDelta = newCharacter.money - state.character.money;
    const happinessDelta = newCharacter.happiness - state.character.happiness;

    const nextFateStats: FateStats = {
      ...state.fateStats,
      gamblesWon: state.fateStats.gamblesWon + (eventRoll && eventRoll.outcome !== 'setback' ? 1 : 0),
      gamblesLost: state.fateStats.gamblesLost + (eventRoll && eventRoll.outcome === 'setback' ? 1 : 0),
      criticals: state.fateStats.criticals + (eventRoll && eventRoll.outcome === 'critical' ? 1 : 0),
    };

    const newNodeSnapshots: Record<string, NodeSnapshot> = {
      ...state.nodeSnapshots,
      [state.currentNodeId]: createSnapshot(
        newCharacter,
        state.lifeState,
        nextCast,
        state.keepsakes,
        state.triggeredEraAges,
        nextEraBonus,
      ),
    };

    saveActiveRun({
      runId: state.runId || createRunId(),
      character: newCharacter,
      lifeState: state.lifeState,
      nodes: state.nodes,
      connections: state.connections,
      currentNodeId: state.currentNodeId,
      visitedNodes: Array.from(state.visitedNodes),
      madeDecisions: Array.from(state.madeDecisions.entries()),
      nodeSnapshots: newNodeSnapshots,
      exploredChoices: state.exploredChoices,
      cast: nextCast,
      keepsakes: state.keepsakes,
      triggeredEraAges: state.triggeredEraAges,
      eraBonus: nextEraBonus,
      originalTimeline: state.originalTimeline,
    });

    set({
      character: newCharacter,
      cast: nextCast,
      eraBonus: nextEraBonus,
      nodeSnapshots: newNodeSnapshots,
      activeEraAction: null,
      pendingRoll: eventRoll,
      fateStats: nextFateStats,
      lastStatDelta:
        healthDelta !== 0 || moneyDelta !== 0 || happinessDelta !== 0
          ? {
              health: healthDelta || undefined,
              money: moneyDelta || undefined,
              happiness: happinessDelta || undefined,
              nodeId: state.currentNodeId,
            }
          : state.lastStatDelta,
    });
  },

  dismissRecentKeepsake: () => {
    set({ recentKeepsake: null });
  },

  // Navigate to a specific node (for normal advance or relive mode)
  navigateToNode: (nodeId: string) => {
    const state = get();
    const node = state.getNodeById(nodeId);
    if (!node) return;

    // In normal mode, only allow forward navigation to a directly connected next node.
    if (!state.isReliveMode) {
      const currentNode = state.getCurrentNode();
      if (currentNode?.type === 'decision') return;
      const isCurrentNode = nodeId === state.currentNodeId;
      const isNextNode = state.getNextNodes(state.currentNodeId).some(n => n.id === nodeId);
      if (!isCurrentNode && !isNextNode) return;
    }

    const prevAge = state.character.age;
    let newCharacter: Character;
    let newLifeState: GameLifeState;
    let nextCast: CastMember[];
    let nextKeepsakes: Keepsake[];
    let nextTriggeredEraAges: number[];
    let nextEraBonus: EraBonus | null;
    let earnedKeepsake: Keepsake | null = null;
    let eraPrompt: EraActionPrompt | null = null;

    const isEnd = node.type === 'end';

    if (state.isReliveMode && state.nodeSnapshots[nodeId]) {
      // Truly rewind character stats, occupation, location, lifeState, cast, and keepsakes to this node!
      const restored = state.nodeSnapshots[nodeId];
      newCharacter = cloneCharacter(restored.character);
      newCharacter.age = node.age;
      newLifeState = cloneLifeState(restored.lifeState);
      nextCast = restored.cast ? cloneCast(restored.cast) : cloneCast(state.cast);
      nextKeepsakes = restored.keepsakes ? restored.keepsakes.map((k) => ({ ...k })) : state.keepsakes;
      nextTriggeredEraAges = restored.triggeredEraAges ? [...restored.triggeredEraAges] : state.triggeredEraAges;
      nextEraBonus = restored.eraBonus !== undefined ? restored.eraBonus : state.eraBonus;
    } else {
      newCharacter = cloneCharacter(state.character);
      newCharacter.age = node.age;
      newLifeState = state.lifeState;
      nextCast = updateCastForStep(state.cast, node, null, node.age, newCharacter);
      earnedKeepsake = !state.isReliveMode
        ? checkEarnedKeepsake(state.keepsakes, { year: node.year, age: node.age, node })
        : null;
      nextKeepsakes = earnedKeepsake ? [...state.keepsakes, earnedKeepsake] : state.keepsakes;
      if (earnedKeepsake) {
        sfx.milestone();
      }
      eraPrompt = !isEnd && !state.isReliveMode
        ? checkEraActionPrompt(prevAge, node.age, newCharacter, nextCast, state.triggeredEraAges)
        : null;
      nextTriggeredEraAges = eraPrompt
        ? [...state.triggeredEraAges, eraPrompt.milestoneAge]
        : state.triggeredEraAges;
      nextEraBonus = state.eraBonus;
    }

    // Mark node as visited
    const newVisitedNodes = new Set(state.visitedNodes);
    newVisitedNodes.add(nodeId);

    const newNodes = state.nodes.map(n => 
      n.id === nodeId ? { ...n, visited: true } : n
    );

    const newNodeSnapshots: Record<string, NodeSnapshot> = {
      ...state.nodeSnapshots,
      [nodeId]: state.nodeSnapshots[nodeId] ?? createSnapshot(
        newCharacter,
        newLifeState,
        nextCast,
        nextKeepsakes,
        nextTriggeredEraAges,
        nextEraBonus,
      ),
    };

    let archivedLives = state.archivedLives;
    let originalTimeline = state.originalTimeline;
    let discoveryJournal = state.discoveryJournal;

    if (isEnd && !state.isReliveMode) {
      const archived = buildArchivedLife(
        state.runId || createRunId(),
        newCharacter,
        newLifeState,
        newNodes,
        newVisitedNodes,
        state.archivedLives,
        nextCast,
        nextKeepsakes,
      );
      archivedLives = [archived, ...state.archivedLives].slice(0, 30);
      if (!originalTimeline) {
        originalTimeline = archived;
      }
      discoveryJournal = recordCompletedLifeInJournal(
        state.discoveryJournal,
        archived,
        nextKeepsakes,
        state.triggeredStatEvents,
        state.fateStats,
      );
      saveArchive(archivedLives);
      saveActiveRun(null);
    } else if (!isEnd) {
      saveActiveRun({
        runId: state.runId || createRunId(),
        character: newCharacter,
        lifeState: newLifeState,
        nodes: newNodes,
        connections: state.connections,
        currentNodeId: nodeId,
        visitedNodes: Array.from(newVisitedNodes),
        madeDecisions: Array.from(state.madeDecisions.entries()),
        nodeSnapshots: newNodeSnapshots,
        exploredChoices: state.exploredChoices,
        cast: nextCast,
        keepsakes: nextKeepsakes,
        triggeredEraAges: nextTriggeredEraAges,
        eraBonus: nextEraBonus,
        originalTimeline,
      });
    }

    set({
      currentNodeId: nodeId,
      character: newCharacter,
      lifeState: newLifeState,
      visitedNodes: newVisitedNodes,
      nodes: newNodes,
      nodeSnapshots: newNodeSnapshots,
      cast: nextCast,
      keepsakes: nextKeepsakes,
      recentKeepsake: earnedKeepsake ?? null,
      triggeredEraAges: nextTriggeredEraAges,
      eraBonus: nextEraBonus,
      lastStatDelta: null,
      pendingRoll: null,
      activeStatEvent: null,
      queuedStatEvent: null,
      activeEraAction: isEnd ? null : eraPrompt,
      queuedEraAction: null,
      originalTimeline,
      discoveryJournal,
      archivedLives,
      hasSavedRun: !isEnd,
      isReliveMode: false,
      gameEnded: isEnd,
      currentView: isEnd ? 'summary' : 'game',
    });
  },

  // Toggle relive mode
  toggleReliveMode: () => {
    const state = get();
    set({ isReliveMode: !state.isReliveMode });
  },

  // Enter relive mode from summary or game screens
  enterReliveMode: () => {
    const state = get();
    if (state.nodes.length === 0) return;

    const reliveStartNodeId = state.visitedNodes.has('death') ? 'death' : state.currentNodeId;
    const reliveStartNode = state.getNodeById(reliveStartNodeId);

    set({
      currentView: 'game',
      gameEnded: false,
      isReliveMode: true,
      currentNodeId: reliveStartNodeId,
      character: reliveStartNode ? { ...state.character, age: reliveStartNode.age } : state.character,
    });
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    setSoundEnabled(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
    }
    set({ soundEnabled: next });
  },

  toggleMusic: () => {
    const next = !get().musicEnabled;
    musicEngine.setEnabled(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUSIC_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
    }
    set({ musicEnabled: next });
  },

  deleteArchivedLife: (id: string) => {
    const next = get().archivedLives.filter((life) => life.id !== id);
    saveArchive(next);
    set({ archivedLives: next });
  },

  clearArchive: () => {
    saveArchive([]);
    set({ archivedLives: [] });
  },

  // Return to Title Screen without wiping the saved in-progress run
  returnToTitle: () => {
    set({
      currentView: 'title',
      gameStarted: false,
      isReliveMode: false,
      pendingRoll: null,
      activeStatEvent: null,
      queuedStatEvent: null,
      activeEraAction: null,
      queuedEraAction: null,
      hasSavedRun: readSavedRun() !== null,
    });
  },

  // Reset the game
  resetGame: () => {
    saveActiveRun(null);
    set({
      runId: '',
      character: {
        name: '',
        gender: 'female',
        birthplace: '',
        birthYear: 2000,
        age: 0,
        location: '',
        occupation: '',
        health: 5,
        money: 1,
        happiness: 3,
        personality: [],
        skills: [],
      },
      currentNodeId: 'start',
      visitedNodes: new Set(['start']),
      madeDecisions: new Map(),
      nodeSnapshots: {},
      exploredChoices: {},
      lastStatDelta: null,
      pendingRoll: null,
      activeStatEvent: null,
      queuedStatEvent: null,
      triggeredStatEvents: [],
      fateStats: { ...EMPTY_FATE_STATS },
      cast: [],
      keepsakes: [],
      recentKeepsake: null,
      activeEraAction: null,
      queuedEraAction: null,
      triggeredEraAges: [],
      eraBonus: null,
      originalTimeline: null,
      hasSavedRun: false,
      isReliveMode: false,
      gameStarted: false,
      gameEnded: false,
      lifeState: createInitialLifeState({
        name: '',
        gender: 'female',
        birthplace: '',
        birthYear: 2000,
        age: 0,
        location: '',
        occupation: '',
        health: 5,
        money: 1,
        happiness: 3,
        personality: [],
        skills: [],
      }),
      currentView: 'title',
      nodes: [],
      connections: [],
    });
  },

  // Get current node
  getCurrentNode: () => {
    return get().nodes.find(n => n.id === get().currentNodeId);
  },

  // Get node by ID
  getNodeById: (id: string) => {
    return get().nodes.find(n => n.id === id);
  },

  // Get next nodes for a given node
  getNextNodes: (nodeId: string) => {
    const state = get();
    const nextIds = state.connections
      .filter(conn => conn.from === nodeId)
      .map(conn => conn.to);
    return state.nodes.filter(n => nextIds.includes(n.id));
  },

  // Get previous nodes for a given node
  getPreviousNodes: (nodeId: string) => {
    const state = get();
    const prevIds = state.connections
      .filter(conn => conn.to === nodeId)
      .map(conn => conn.from);
    return state.nodes.filter(n => prevIds.includes(n.id));
  },

  // Check if a node is reachable from current position
  isNodeReachable: (nodeId: string) => {
    const state = get();
    // In relive mode, all visited nodes are reachable
    if (state.isReliveMode) {
      return state.visitedNodes.has(nodeId);
    }
    // Otherwise, only next nodes are reachable
    const nextNodes = state.getNextNodes(state.currentNodeId);
    return nextNodes.some(n => n.id === nodeId);
  },

  // Check if a node has been visited
  isNodeVisited: (nodeId: string) => {
    return get().visitedNodes.has(nodeId);
  },
}));

export default useGameStore;
