import type { Character } from '@/types/game';
import type { CastMember } from '@/lib/castEngine';
import type { EraBonus } from '@/lib/eraActions';

export type FocusActionId = 'prepare' | 'hustle' | 'connect' | 'breathe';

export interface FocusActionDef {
  id: FocusActionId;
  label: string;
  shortLabel: string;
  cost: number;
  summary: string;
  accent: 'amber' | 'emerald' | 'cyan' | 'rose';
}

export const FOCUS_ACTIONS: FocusActionDef[] = [
  {
    id: 'prepare',
    label: 'Prepare & Study',
    shortLabel: 'Prepare',
    cost: 1,
    summary: '+12% next Fate Roll',
    accent: 'amber',
  },
  {
    id: 'hustle',
    label: 'Side Hustle',
    shortLabel: 'Hustle',
    cost: 1,
    summary: '+1 Wealth (may tire)',
    accent: 'emerald',
  },
  {
    id: 'connect',
    label: 'Call Your Circle',
    shortLabel: 'Connect',
    cost: 1,
    summary: '+1 Happy · +1 Bond',
    accent: 'cyan',
  },
  {
    id: 'breathe',
    label: 'Rest & Recharge',
    shortLabel: 'Breathe',
    cost: 1,
    summary: '+1 Health',
    accent: 'rose',
  },
];

export interface FocusActionOutcome {
  healthDelta: number;
  moneyDelta: number;
  happinessDelta: number;
  nextEraBonus: EraBonus | null;
  boostedCastName?: string;
  toast: string;
}

export function resolveFocusAction(
  actionId: FocusActionId,
  character: Character,
  cast: CastMember[],
  currentEraBonus: EraBonus | null,
): FocusActionOutcome {
  switch (actionId) {
    case 'prepare': {
      const prevDelta = currentEraBonus?.delta ?? 0;
      const nextDelta = Math.min(30, prevDelta + 12);
      return {
        healthDelta: 0,
        moneyDelta: 0,
        happinessDelta: 0,
        nextEraBonus: {
          label: nextDelta >= 24 ? 'Deep Mastery' : 'Focused Prep',
          delta: nextDelta,
        },
        toast: `Focused Prep locked in (+${nextDelta}% next Fate Roll)`,
      };
    }
    case 'hustle': {
      const tired = character.health <= 2;
      return {
        healthDelta: tired ? -1 : 0,
        moneyDelta: character.money < 5 ? 1 : 0,
        happinessDelta: 0,
        nextEraBonus: currentEraBonus,
        toast:
          character.money < 5
            ? tired
              ? 'Side Hustle paid off (+1 Wealth, -1 Health)'
              : 'Side Hustle paid off (+1 Wealth)'
            : 'Already at peak Wealth — saved momentum instead',
      };
    }
    case 'connect': {
      const activeCast = cast.find((m) => m.status !== 'unmet' && m.status !== 'passed');
      return {
        healthDelta: 0,
        moneyDelta: 0,
        happinessDelta: character.happiness < 5 ? 1 : 0,
        nextEraBonus: currentEraBonus,
        boostedCastName: activeCast?.name,
        toast: activeCast
          ? `Reconnected with ${activeCast.name} (+1 Happy · +1 Bond)`
          : 'Spent quiet time with people you care about (+1 Happy)',
      };
    }
    case 'breathe':
    default:
      return {
        healthDelta: character.health < 5 ? 1 : 0,
        moneyDelta: 0,
        happinessDelta: character.happiness <= 2 ? 1 : 0,
        nextEraBonus: currentEraBonus,
        toast:
          character.health < 5
            ? 'Stepped back to recover (+1 Health)'
            : 'Feeling centered and steady',
      };
  }
}

export interface LifeActInfo {
  actNumber: string;
  title: string;
  subtitle: string;
}

export function getLifeActForAge(age: number): LifeActInfo {
  if (age < 13) {
    return { actNumber: 'ACT I', title: 'Dawn', subtitle: 'First Horizons' };
  }
  if (age < 21) {
    return { actNumber: 'ACT II', title: 'Coming of Age', subtitle: 'The First Crossroads' };
  }
  if (age < 36) {
    return { actNumber: 'ACT III', title: 'The Leap', subtitle: 'Ambition & Identity' };
  }
  if (age < 55) {
    return { actNumber: 'ACT IV', title: 'Midstream', subtitle: 'Weight of Choices' };
  }
  return { actNumber: 'ACT V', title: 'Twilight Horizon', subtitle: 'Legacy & Reflection' };
}
