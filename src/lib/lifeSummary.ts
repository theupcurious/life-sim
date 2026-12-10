import type { Character, StoryNode } from '@/types/game';
import { getClosestCastMember, type CastMember } from '@/lib/castEngine';
import type { Keepsake } from '@/lib/keepsakes';

export const ARC_KEYS = [
  'educationArc',
  'careerArc',
  'relationshipArc',
  'familyArc',
  'healthArc',
  'mobilityArc',
] as const;

export function prettifyTraceToken(value: string): string {
  return value
    .replace(/^trait:/, '')
    .replace(/^city:/, '')
    .replace(/^dream:/, '')
    .replace(/^skill:/, '')
    .replace(/-/g, ' ');
}

export interface ReplayabilitySnapshot {
  arcs: string[];
  arcMap: Partial<Record<(typeof ARC_KEYS)[number], string>>;
  tags: string[];
  queuedConsequences: number;
  resolvedConsequences: number;
}

export function getReplayabilitySnapshot(lifeState: unknown): ReplayabilitySnapshot {
  const state = (lifeState && typeof lifeState === 'object')
    ? lifeState as Record<string, unknown>
    : {};

  const arcMap: Partial<Record<(typeof ARC_KEYS)[number], string>> = {};
  const arcs: string[] = [];

  for (const key of ARC_KEYS) {
    const value = state[key];
    if (typeof value === 'string' && value.length > 0) {
      arcMap[key] = value;
      arcs.push(value);
    }
  }

  const tags = Array.isArray(state.tags)
    ? state.tags.filter((tag): tag is string => typeof tag === 'string').slice(-8).reverse()
    : [];

  const queuedConsequences = Array.isArray(state.delayedConsequences)
    ? state.delayedConsequences.length
    : 0;

  const resolvedConsequences = Array.isArray(state.resolvedConsequences)
    ? state.resolvedConsequences.length
    : 0;

  return { arcs, arcMap, tags, queuedConsequences, resolvedConsequences };
}

export function getLifeEpithet(character: Character, lifeState: unknown, lifeQuality: number): string {
  const { arcMap } = getReplayabilitySnapshot(lifeState);
  const career = arcMap.careerArc;
  const mobility = arcMap.mobilityArc;
  const family = arcMap.familyArc;

  if (career === 'founder-volatility') {
    return lifeQuality >= 70 ? 'The Relentless Builder' : 'The High-Wire Gambler';
  }
  if (career === 'creative-precarity') {
    return lifeQuality >= 70 ? 'The Singular Voice' : 'The Devoted Maker';
  }
  if (career === 'public-service') {
    return 'The Civic Steward';
  }
  if (career === 'corporate-climb') {
    return mobility === 'global-opportunist' ? 'The Global Climber' : 'The Institutional Architect';
  }
  if (family === 'caregiver' || family === 'multigenerational') {
    return 'The Family Anchor';
  }
  if (mobility === 'migrant' || mobility === 'global-opportunist') {
    return 'The Horizon Seeker';
  }
  if (character.personality.includes('adventurous')) {
    return 'The Unbound Wanderer';
  }
  return lifeQuality >= 75 ? 'A Quietly Luminous Life' : 'The Steady Witness';
}

export function generateLifeSummary(
  character: Character,
  visitedNodeList: StoryNode[],
  lifeQuality: number,
  lifeState?: unknown,
  extras?: {
    cast?: CastMember[];
    keepsakes?: Keepsake[];
  },
): string {
  const p = character.gender === 'male'
    ? { sub: 'he', subCap: 'He', pos: 'his', posCap: 'His', obj: 'him' }
    : character.gender === 'female'
      ? { sub: 'she', subCap: 'She', pos: 'her', posCap: 'Her', obj: 'her' }
      : { sub: 'they', subCap: 'They', pos: 'their', posCap: 'Their', obj: 'them' };

  const { arcMap, resolvedConsequences } = getReplayabilitySnapshot(lifeState);

  const educationRef = visitedNodeList.find(n =>
    ['university-path', 'work-path', 'art-path', 'travel-path'].includes(n.id)
  );
  const careerRef = visitedNodeList.find(n =>
    ['corporate-path', 'stable-path', 'creative-career-path', 'entrepreneur-path'].includes(n.id)
  );
  const familyRef = visitedNodeList.find(n =>
    ['parent-path', 'childless-path', 'adoption-path'].includes(n.id)
  );

  const educationArc = arcMap.educationArc;
  const educationLine = educationRef
    ? `${p.subCap} ${
        educationRef.id === 'university-path' ? 'chose the academic path' :
        educationRef.id === 'work-path' ? 'entered the workforce early' :
        educationRef.id === 'art-path' ? 'bet on a creative life' :
        'spent years traveling before settling down'}.`
    : educationArc
      ? `${p.subCap} ${
          educationArc === 'elite-academic' ? 'forged an early identity through rigorous scholarship' :
          educationArc === 'creative-self-made' ? 'carved a self-directed creative apprenticeship' :
          educationArc === 'restless-explorer' ? 'learned more from motion and detours than classrooms' :
          'stepped straight into practical work and self-reliance'}.`
      : '';

  const careerArc = arcMap.careerArc;
  const careerLine = careerRef
    ? `${p.posCap} career became that of ${
        careerRef.id === 'corporate-path' ? 'a determined corporate climber' :
        careerRef.id === 'stable-path' ? 'a steady, trusted professional' :
        careerRef.id === 'creative-career-path' ? 'a committed creative voice' :
        'an entrepreneur navigating uncertain waters'}.`
    : careerArc
      ? `${p.posCap} working decades unfolded as ${
          careerArc === 'corporate-climb' ? 'a relentless climb through institutions and influence' :
          careerArc === 'founder-volatility' ? 'a volatile founder wagering on bold bets' :
          careerArc === 'creative-precarity' ? 'an artist balancing devotion with precarity' :
          careerArc === 'public-service' ? 'a quiet steward committed to public work' :
          'a craftsperson who valued steadiness over spectacle'}.`
      : '';

  const familyArc = arcMap.familyArc;
  const familyLine = familyRef
    ? `${p.subCap} ${
        familyRef.id === 'parent-path' ? 'raised children and built a loud, loving household' :
        familyRef.id === 'adoption-path' ? 'built family through adoption, with intention and care' :
        'chose to remain child-free, investing in work and chosen community'}.`
    : familyArc
      ? `${p.subCap} ${
          familyArc === 'caregiver' ? 'carried the quiet weight of caring for those around ' + p.obj :
          familyArc === 'multigenerational' ? 'kept a multigenerational household stitched together' :
          familyArc === 'childfree' ? 'invested deeply in chosen community and personal freedom' :
          familyArc === 'estranged' ? 'learned to stand alone after old ties frayed' :
          'focused on building security for the people who relied on ' + p.obj}.`
      : '';

  const rippleLine = resolvedConsequences >= 2
    ? `Earlier wagers echoed across decades, reshaping the final act.`
    : '';

  const closest = extras?.cast ? getClosestCastMember(extras.cast) : null;
  const bondLine = closest
    ? `${closest.name} (${closest.roleLabel.toLowerCase()}) remained a defining presence across the years.`
    : '';

  const cherished = extras?.keepsakes && extras.keepsakes.length > 0 ? extras.keepsakes[0] : null;
  const keepsakeLine = cherished
    ? `${p.subCap} kept ${p.pos} ${cherished.name.toLowerCase()} within reach to the end.`
    : '';

  const placeLine = character.location && character.location !== character.birthplace
    ? `${character.name} was born in ${character.birthplace}, moved to ${character.location}, and lived to ${character.age}.`
    : `${character.name} lived to ${character.age} in ${character.birthplace}.`;

  const closingLine = lifeQuality >= 80
    ? `By most measures — and ${p.pos} own — it was a life well-lived.`
    : lifeQuality >= 60
      ? `It was not a perfect life, but it was authentically ${p.pos} own.`
      : `It was a difficult road, but ${p.sub} walked it.`;

  return [
    placeLine,
    educationLine,
    careerLine,
    familyLine,
    bondLine,
    keepsakeLine,
    rippleLine,
    closingLine,
  ].filter(Boolean).join(' ');
}
