import type { Character } from '@/types/game';
import type { CastMember } from '@/lib/castEngine';

export type EraBonus = {
  label: string;
  delta: number;
};

export type EraActionOption = {
  id: string;
  label: string;
  description: string;
  tag: string;
  effects: {
    health?: number;
    money?: number;
    happiness?: number;
  };
  boostCast?: boolean;
  strainPartner?: boolean;
  eraBonus?: EraBonus;
  riskChance?: number;
  riskSuccessEffects?: {
    health?: number;
    money?: number;
    happiness?: number;
  };
  riskFailEffects?: {
    health?: number;
    money?: number;
    happiness?: number;
  };
  requires?: {
    health?: number;
    money?: number;
    happiness?: number;
  };
};

export type EraActionPrompt = {
  milestoneAge: number;
  eraTitle: string;
  subtitle: string;
  description: string;
  options: EraActionOption[];
};

export const ERA_MILESTONE_AGES = [17, 27, 39, 53, 66] as const;

const ERA_FLAVORS: Record<number, { title: string; line: string }> = {
  17: {
    title: 'Threshold of Youth',
    line: 'Before the major crossroads arrive, how do you spend these quiet months after dusk?',
  },
  27: {
    title: 'The Twenties Drift',
    line: 'Rent, ambition, and late-night conversations collide. Where do you pour your spare energy?',
  },
  39: {
    title: 'Midstream Turning',
    line: 'Half a lifetime of habits has taken shape. Choose how you tune your next decade.',
  },
  53: {
    title: 'Autumn Stewardship',
    line: 'Experience brings leverage — and fatigue. Decide what deserves protection now.',
  },
  66: {
    title: 'Golden Horizon',
    line: 'The noise softens into longer mornings. How do you shape your twilight chapter?',
  },
};

export function checkEraActionPrompt(
  prevAge: number,
  nextAge: number,
  character: Character,
  cast: CastMember[],
  triggeredEraAges: number[],
): EraActionPrompt | null {
  const triggered = new Set(triggeredEraAges);
  const crossed = ERA_MILESTONE_AGES.find(
    (m) => prevAge < m && nextAge >= m && !triggered.has(m),
  );
  if (!crossed) return null;

  const flavor = ERA_FLAVORS[crossed] ?? {
    title: 'Between Chapters',
    line: 'A quiet breath between milestones — invest your season deliberately.',
  };

  const traits = new Set(character.personality.map((t) => t.toLowerCase()));
  const hasMetCast = cast.some((m) => m.status !== 'unmet' && m.status !== 'passed');
  const activeRival = cast.find((m) => m.role === 'rival' && m.status !== 'unmet' && m.status !== 'passed');
  const activeMentor = cast.find((m) => m.role === 'mentor' && m.status !== 'unmet' && m.status !== 'passed');
  const stressed = character.health <= 2 || character.happiness <= 2;
  const investChance = Math.min(82, 65 + (traits.has('analytical') ? 10 : 0) + (traits.has('ambitious') ? 5 : 0));

  const options: EraActionOption[] = [
    {
      id: 'era-hustle',
      label: 'Hustle & Put Hours Away',
      description: 'Take on extra contracts and build financial cushion before the next big leap.',
      tag: '+1 Wealth · -1 Health',
      effects: { money: 1, health: -1 },
      strainPartner: true,
    },
    {
      id: 'era-rest',
      label: 'Slow Down & Recover',
      description: 'Protect sleep, cook real meals, and restore steady stamina for the road ahead.',
      tag: stressed ? '+2 Health · +1 Happy' : '+2 Health',
      effects: { health: 2, happiness: stressed ? 1 : 0 },
    },
    activeMentor
      ? {
          id: 'era-mentor-intro',
          label: `Meet ${activeMentor.name} for an Intro`,
          description: `Ask your mentor ${activeMentor.name} to open a door and critique your next move. Grants +16% odds on your next risky leap.`,
          tag: '+16% Next Leap · Mentor Bond',
          effects: {},
          eraBonus: { label: `${activeMentor.name.split(' ')[0]}'s Intro`, delta: 16 },
          boostCast: true,
        }
      : {
          id: 'era-study',
          label: 'Sharpen Your Craft',
          description: 'Devote quiet evenings to study and preparation. Grants +14% odds on your next risky leap.',
          tag: '+14% Next Leap · Mentor Bond',
          effects: {},
          eraBonus: { label: 'Seasoned Prep', delta: 14 },
          boostCast: true,
        },
    ...(activeRival
      ? [
          {
            id: 'era-rival-parley',
            label: `Clear the Air with ${activeRival.name}`,
            description: `Turn old rivalry with ${activeRival.name} into mutual respect over a late-night drink.`,
            tag: '+1 Happy · +10% Next Leap',
            effects: { happiness: 1 },
            eraBonus: { label: 'Rival Respect', delta: 10 },
            boostCast: true,
          },
        ]
      : []),
    hasMetCast && character.money >= 2
      ? {
          id: 'era-invest',
          label: 'Make a Quiet Side Investment',
          description: `Put savings to work on a calculated opportunity (${investChance}% chance of +2 Wealth, else -1 Wealth).`,
          tag: `${investChance}% · +2 / -1 Wealth`,
          effects: {},
          riskChance: investChance,
          riskSuccessEffects: { money: 2, happiness: 1 },
          riskFailEffects: { money: -1 },
          requires: { money: 2 },
        }
      : {
          id: 'era-reconnect',
          label: 'Reconnect With Your Circle',
          description: 'Make time for long overdue conversations, strengthening bonds and lifting morale.',
          tag: '+1 Happy · Heal Bonds',
          effects: { happiness: 1 },
          boostCast: true,
        },
  ];

  // Ensure both Reconnect and Invest feel meaningful if money >= 2 and Reconnect wasn't in slot 4
  if (hasMetCast && character.money >= 2 && options.length === 4) {
    // Replace hustle with reconnect if wealth is already high (4+)
    if (character.money >= 4) {
      options[0] = {
        id: 'era-reconnect',
        label: 'Reconnect With Your Circle',
        description: 'Invest in shared dinners and honest check-ins, strengthening bonds and lifting spirits.',
        tag: '+1 Happy · Heal Bonds',
        effects: { happiness: 1 },
        boostCast: true,
      };
    }
  }

  return {
    milestoneAge: crossed,
    eraTitle: flavor.title,
    subtitle: `BETWEEN CHAPTERS · AGE ${nextAge}`,
    description: flavor.line,
    options,
  };
}
