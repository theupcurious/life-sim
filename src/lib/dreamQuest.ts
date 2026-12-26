import type { Character, StoryNode } from '@/types/game';
import type { CastMember } from '@/lib/castEngine';
import type { Keepsake } from '@/lib/keepsakes';
import type { FateStats } from '@/store/gameStore';

export interface DreamStage {
  index: number;
  title: string;
  hint: string;
  completed: boolean;
}

export interface DreamQuestStatus {
  dreamId: string;
  dreamLabel: string;
  stages: DreamStage[];
  completedCount: number;
  isComplete: boolean;
  nextStage: DreamStage | null;
}

export interface RunChallenge {
  id: string;
  title: string;
  description: string;
  badge: string;
  check: (ctx: ChallengeCheckContext) => boolean;
}

export interface ChallengeCheckContext {
  character: Character;
  lifeQuality: number;
  citiesLived: string[];
  cast: Array<{ bond: number; status: string }>;
  keepsakes: Array<{ name: string }>;
  fateStats: FateStats;
  arcs: string[];
}

const DREAM_LABELS: Record<string, string> = {
  fame: 'Fame & Recognition',
  wealth: 'Wealth & Success',
  happiness: 'Happiness & Love',
  knowledge: 'Knowledge & Wisdom',
  freedom: 'Freedom & Adventure',
  peace: 'Peace & Harmony',
};

export function evaluateDreamQuest(params: {
  character: Character;
  cast: CastMember[];
  keepsakes: Keepsake[];
  fateStats: FateStats;
  citiesLived: string[];
  visitedCount: number;
}): DreamQuestStatus {
  const { character, cast, keepsakes, fateStats, citiesLived, visitedCount } = params;
  const dreamId = character.childhoodDream || 'happiness';
  const dreamLabel = DREAM_LABELS[dreamId] ?? 'A Life Well-Lived';

  const maxBond = cast.reduce((m, c) => Math.max(m, c.status === 'unmet' ? 0 : c.bond), 0);
  const closeBonds = cast.filter((c) => c.status !== 'unmet' && c.bond >= 4).length;

  let stages: Omit<DreamStage, 'index'>[];

  switch (dreamId) {
    case 'fame':
      stages = [
        {
          title: 'First Spotlight',
          hint: 'Win a risky leap or earn a keepsake',
          completed: fateStats.gamblesWon >= 1 || keepsakes.length >= 1,
        },
        {
          title: 'Rising Name',
          hint: 'Reach Wealth 4+ or win 2 risky leaps',
          completed: character.money >= 4 || fateStats.gamblesWon >= 2,
        },
        {
          title: 'Unforgettable Legacy',
          hint: 'Land a Critical Success or collect 2 keepsakes',
          completed: fateStats.criticals >= 1 || keepsakes.length >= 2 || (character.age >= 55 && character.money >= 4),
        },
      ];
      break;
    case 'wealth':
      stages = [
        {
          title: 'First Cushion',
          hint: 'Reach Wealth 3+ as a young adult',
          completed: character.age >= 18 && character.money >= 3,
        },
        {
          title: 'Prosperity',
          hint: 'Reach Wealth 4+',
          completed: character.money >= 4,
        },
        {
          title: 'Golden Security',
          hint: 'Reach Wealth 5 with Health 3+',
          completed: character.money >= 5 && character.health >= 3,
        },
      ];
      break;
    case 'happiness':
      stages = [
        {
          title: 'Kindred Spirit',
          hint: 'Build a bond to 3+ with someone in your circle',
          completed: maxBond >= 3,
        },
        {
          title: 'Joyful Prime',
          hint: 'Reach Happiness 4+ with a bond of 4+',
          completed: character.happiness >= 4 && maxBond >= 4,
        },
        {
          title: 'Full Heart',
          hint: 'Reach Happiness 5 or hold 2 close bonds (4+)',
          completed: character.happiness >= 5 || closeBonds >= 2,
        },
      ];
      break;
    case 'knowledge':
      stages = [
        {
          title: 'Curious Mind',
          hint: 'Explore 6+ life chapters',
          completed: visitedCount >= 6,
        },
        {
          title: 'Seasoned Thinker',
          hint: 'Earn a keepsake or win a risky leap',
          completed: keepsakes.length >= 1 || fateStats.gamblesWon >= 1,
        },
        {
          title: 'Quiet Mastery',
          hint: 'Reach Age 50+ with Health 3+ & Happiness 4+',
          completed: character.age >= 50 && character.health >= 3 && character.happiness >= 4,
        },
      ];
      break;
    case 'freedom':
      stages = [
        {
          title: 'First Leap',
          hint: 'Take a risky leap or relocate to a new city',
          completed: fateStats.gamblesWon + fateStats.gamblesLost >= 1 || citiesLived.length >= 2,
        },
        {
          title: 'Open Horizon',
          hint: 'Live in 2+ cities or win 2 leaps',
          completed: citiesLived.length >= 2 || fateStats.gamblesWon >= 2,
        },
        {
          title: 'Unbound Life',
          hint: 'Reach Happiness 4+ after Age 45',
          completed: character.age >= 45 && character.happiness >= 4,
        },
      ];
      break;
    case 'peace':
    default:
      stages = [
        {
          title: 'Steady Ground',
          hint: 'Keep Health 4+ & Happiness 3+ into adulthood',
          completed: character.age >= 20 && character.health >= 4 && character.happiness >= 3,
        },
        {
          title: 'Balanced Rhythm',
          hint: 'Hold Health 4+, Wealth 3+, and Happiness 4+',
          completed: character.health >= 4 && character.money >= 3 && character.happiness >= 4,
        },
        {
          title: 'Serene Horizon',
          hint: 'Reach Age 55+ with no stat below 3',
          completed: character.age >= 55 && character.health >= 3 && character.money >= 3 && character.happiness >= 3,
        },
      ];
      break;
  }

  const indexed: DreamStage[] = stages.map((s, idx) => ({ ...s, index: idx + 1 }));
  const completedCount = indexed.filter((s) => s.completed).length;
  const nextStage = indexed.find((s) => !s.completed) ?? null;

  return {
    dreamId,
    dreamLabel,
    stages: indexed,
    completedCount,
    isComplete: completedCount === indexed.length,
    nextStage,
  };
}

export const RUN_CHALLENGES: RunChallenge[] = [
  {
    id: 'global-nomad',
    title: 'Global Nomad',
    description: 'Live in at least 2 different cities in one lifetime.',
    badge: 'Nomad',
    check: (ctx) => ctx.citiesLived.length >= 2,
  },
  {
    id: 'charmed-life',
    title: 'Charmed Life',
    description: 'Finish a life with 85%+ Life Quality.',
    badge: '85%+ Quality',
    check: (ctx) => ctx.lifeQuality >= 85,
  },
  {
    id: 'daredevil',
    title: 'Fortune Favors the Bold',
    description: 'Win 3+ risky leaps or land a Critical Success.',
    badge: 'Bold',
    check: (ctx) => ctx.fateStats.gamblesWon >= 3 || ctx.fateStats.criticals >= 1,
  },
  {
    id: 'heart-of-gold',
    title: 'Heart of Gold',
    description: 'End with a Bond 5 relationship in your circle.',
    badge: 'Bond 5',
    check: (ctx) => ctx.cast.some((m) => m.status !== 'unmet' && m.bond >= 5),
  },
  {
    id: 'seoul-or-london',
    title: 'New Horizons',
    description: 'Complete a full life starting in Seoul or London.',
    badge: 'Seoul / London',
    check: (ctx) => ctx.character.birthplace === 'Seoul' || ctx.character.birthplace === 'London',
  },
  {
    id: 'collector',
    title: 'Keeper of Memories',
    description: 'Gather 2+ cherished keepsakes in one run.',
    badge: '2+ Keepsakes',
    check: (ctx) => ctx.keepsakes.length >= 2,
  },
];

export function isPureTransitionNode(node: StoryNode | undefined, nextCount: number): boolean {
  if (!node) return false;
  return node.type === 'time' && !node.choices?.length && nextCount === 1;
}
