import type { Character, Choice, StoryNode } from '@/types/game';
import { SUPPORTED_CITIES, getCityProfile } from '@/data/cityProfiles';

export interface ChoiceSynergy {
  label: string;
  kind: 'trait' | 'city';
}

export interface WildcardChoice {
  id: string;
  title: string;
  description: string;
  tag: string;
  chance: number;
  targetCity?: string;
  successEffects: { health?: number; money?: number; happiness?: number };
  failEffects: { health?: number; money?: number; happiness?: number };
  successHeadline: string;
  failHeadline: string;
  nextNodeId: string;
}

const TRAIT_KEYWORDS: Record<string, string[]> = {
  ambitious: ['climb', 'founder', 'startup', 'corporate', 'pitch', 'lead', 'wealth', 'career', 'global', 'venture'],
  creative: ['art', 'creative', 'music', 'design', 'write', 'studio', 'independent', 'rebellion', 'passion'],
  analytical: ['study', 'studies', 'university', 'research', 'tech', 'finance', 'plan', 'invest', 'logic'],
  empathetic: ['family', 'friend', 'love', 'partner', 'care', 'community', 'service', 'help', 'mentor'],
  adventurous: ['travel', 'abroad', 'relocate', 'move', 'leap', 'freedom', 'explore', 'global', 'new'],
  outgoing: ['network', 'friend', 'social', 'party', 'stage', 'public', 'team', 'partner'],
  cautious: ['stable', 'safe', 'steady', 'save', 'protect', 'home', 'balance', 'health'],
  shy: ['quiet', 'solo', 'craft', 'study', 'read', 'reflect', 'inner'],
};

export function getChoiceSynergies(choice: Choice, character: Character): ChoiceSynergy[] {
  const hay = `${choice.id} ${choice.text} ${choice.description ?? ''}`.toLowerCase();
  const synergies: ChoiceSynergy[] = [];

  for (const trait of character.personality) {
    const key = trait.toLowerCase();
    const words = TRAIT_KEYWORDS[key];
    if (words && words.some((w) => hay.includes(w))) {
      synergies.push({ label: `${trait} Synergy`, kind: 'trait' });
      break;
    }
  }

  const city = character.location || character.birthplace;
  const profile = getCityProfile(city);
  const industryHits = profile.gameplay.dominantIndustries.some((ind) => {
    if (ind === 'technology' && (hay.includes('tech') || hay.includes('startup') || hay.includes('founder'))) return true;
    if (ind === 'finance' && (hay.includes('finance') || hay.includes('corporate') || hay.includes('wealth'))) return true;
    if (ind === 'arts' && (hay.includes('art') || hay.includes('creative') || hay.includes('studio'))) return true;
    if (ind === 'media' && (hay.includes('media') || hay.includes('creative') || hay.includes('fame'))) return true;
    if (ind === 'academia' && (hay.includes('university') || hay.includes('study') || hay.includes('studies'))) return true;
    return false;
  });

  if (industryHits) {
    synergies.push({ label: `${city} Pulse`, kind: 'city' });
  }

  return synergies;
}

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateWildcardChoice(
  node: StoryNode,
  character: Character,
): WildcardChoice | null {
  if (node.type !== 'decision' || !node.choices?.length) return null;
  if (node.age < 17 || node.age > 62) return null;

  // Deterministic check so ~55% of adult crossroads get a thrilling Wildcard option
  const seed = hashStr(`${character.name}-${character.birthYear}-${node.id}`);
  if (seed % 10 > 5) return null;

  const currentCity = character.location || character.birthplace;
  const otherCities = SUPPORTED_CITIES.filter((c) => c !== currentCity);
  const targetCity = otherCities[seed % otherCities.length] ?? 'Tokyo';
  const fallbackNext = node.choices[0].nextNodeId;
  const traits = new Set(character.personality.map((t) => t.toLowerCase()));
  const baseBonus = (traits.has('adventurous') ? 10 : 0) + (traits.has('ambitious') ? 6 : 0);

  const templates: Omit<WildcardChoice, 'id' | 'nextNodeId'>[] = [
    {
      title: `Book a Midnight One-Way Flight to ${targetCity}`,
      description: `Drop the script, pack one carry-on, and gamble on a brand-new chapter in ${targetCity}.`,
      tag: `Relocate · ${Math.min(78, 56 + baseBonus)}%`,
      chance: Math.min(78, 56 + baseBonus),
      targetCity,
      successEffects: { happiness: 2, money: 1 },
      failEffects: { money: -1, happiness: 1 },
      successHeadline: `A New Horizon in ${targetCity}`,
      failHeadline: `Rough Landing in ${targetCity}`,
    },
    {
      title: 'Go Off-Script & Bet Everything on a Moonshot',
      description: 'Ignore the safe playbook and pitch the boldest, most personal swing of your life.',
      tag: `High Stakes · ${Math.min(72, 48 + baseBonus)}%`,
      chance: Math.min(72, 48 + baseBonus),
      successEffects: { money: 2, happiness: 1 },
      failEffects: { money: -1, health: -1 },
      successHeadline: 'The Moonshot Landed',
      failHeadline: 'The Gamble Backfired',
    },
    {
      title: 'Say the Unspoken Truth Out Loud',
      description: 'Break the polite silence at a pivotal moment — it could either liberate you or burn a bridge.',
      tag: `Wildcard · ${Math.min(76, 54 + baseBonus)}%`,
      chance: Math.min(76, 54 + baseBonus),
      successEffects: { happiness: 2, health: 1 },
      failEffects: { happiness: -1 },
      successHeadline: 'Catharsis & Clarity',
      failHeadline: 'An Awkward Fallout',
    },
  ];

  const picked = templates[seed % templates.length];

  return {
    ...picked,
    id: `wildcard-${node.id}`,
    nextNodeId: fallbackNext,
  };
}
