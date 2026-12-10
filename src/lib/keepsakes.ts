import type { Choice, StoryNode } from '@/types/game';

export type KeepsakeIcon =
  | 'book'
  | 'palette'
  | 'receipt'
  | 'compass'
  | 'key'
  | 'camera'
  | 'cup'
  | 'watch'
  | 'coin'
  | 'feather';

export type KeepsakeBonusCategory =
  | 'education'
  | 'creative'
  | 'career'
  | 'travel'
  | 'relationship'
  | 'resilience'
  | 'all';

export type KeepsakeDefinition = {
  id: string;
  name: string;
  icon: KeepsakeIcon;
  story: string;
  unlockHint: string;
  bonusCategory: KeepsakeBonusCategory;
  bonusChance: number;
};

export type Keepsake = KeepsakeDefinition & {
  earnedYear: number;
  earnedAge: number;
};

export const KEEPSAKE_CATALOG: KeepsakeDefinition[] = [
  {
    id: 'worn-library-card',
    name: 'Worn Library Card',
    icon: 'book',
    story: 'Dog-eared from late nights tracing margins under fluorescent lamps.',
    unlockHint: 'Choose an academic path in youth',
    bonusCategory: 'education',
    bonusChance: 6,
  },
  {
    id: 'torn-sketchbook',
    name: 'Torn Sketchbook',
    icon: 'palette',
    story: 'Charcoal smudges, train-window doodles, and margins filled with unfinished ideas.',
    unlockHint: 'Pursue art or a creative career',
    bonusCategory: 'creative',
    bonusChance: 6,
  },
  {
    id: 'first-paystub',
    name: 'Faded First Paystub',
    icon: 'receipt',
    story: 'Folded neatly inside a coat pocket — proof that your hours carried weight.',
    unlockHint: 'Step directly into early work',
    bonusCategory: 'career',
    bonusChance: 5,
  },
  {
    id: 'stamped-passport',
    name: 'Stamped Train Ticket',
    icon: 'compass',
    story: 'Ink blurred by rain from a platform where you barely caught the midnight express.',
    unlockHint: 'Take a travel detour or relocate to a new city',
    bonusCategory: 'travel',
    bonusChance: 6,
  },
  {
    id: 'brass-office-key',
    name: 'Brass Keychain',
    icon: 'key',
    story: 'Cold metal warmed by years of unlocking quiet rooms before dawn.',
    unlockHint: 'Make a bold career or founder leap',
    bonusCategory: 'career',
    bonusChance: 6,
  },
  {
    id: 'warm-polaroid',
    name: 'Sunlit Polaroid',
    icon: 'camera',
    story: 'Two crooked smiles caught on film before anyone knew how fast the years would move.',
    unlockHint: 'Build a relationship or family milestone',
    bonusCategory: 'relationship',
    bonusChance: 6,
  },
  {
    id: 'kintsugi-cup',
    name: 'Mended Ceramic Cup',
    icon: 'cup',
    story: 'Hairline gold seams holding clay together — proof that breaking was not the end.',
    unlockHint: 'Survive a major life Crisis',
    bonusCategory: 'resilience',
    bonusChance: 6,
  },
  {
    id: 'golden-watch',
    name: 'Sunlit Pocket Watch',
    icon: 'watch',
    story: 'Keeps steady time from a season when every door seemed to swing open.',
    unlockHint: 'Reach a peak stat Breakthrough',
    bonusCategory: 'all',
    bonusChance: 5,
  },
  {
    id: 'lucky-coin',
    name: 'Worn Lucky Coin',
    icon: 'coin',
    story: 'Smoothed by thumbprints from the moment a long-shot gamble somehow landed.',
    unlockHint: 'Land a Critical Roll on a risky bet',
    bonusCategory: 'all',
    bonusChance: 5,
  },
  {
    id: 'annotated-journal',
    name: 'Silver-Spined Journal',
    icon: 'feather',
    story: 'Six decades of small observations that suddenly read like a single thread.',
    unlockHint: 'Carry your story into age 60 and beyond',
    bonusCategory: 'all',
    bonusChance: 4,
  },
];

const BY_ID = new Map(KEEPSAKE_CATALOG.map((k) => [k.id, k]));

function makeKeepsake(id: string, year: number, age: number): Keepsake | null {
  const def = BY_ID.get(id);
  if (!def) return null;
  return { ...def, earnedYear: year, earnedAge: age };
}

export function checkEarnedKeepsake(
  existing: Keepsake[],
  params: {
    year: number;
    age: number;
    node?: StoryNode;
    choice?: Choice;
    eventKind?: 'crisis' | 'breakthrough';
    wasCriticalRoll?: boolean;
    relocated?: boolean;
  },
): Keepsake | null {
  if (existing.length >= 6) return null;
  const owned = new Set(existing.map((k) => k.id));

  const pick = (id: string) => (owned.has(id) ? null : makeKeepsake(id, params.year, params.age));

  if (params.wasCriticalRoll) {
    const k = pick('lucky-coin');
    if (k) return k;
  }

  if (params.eventKind === 'crisis') {
    const k = pick('kintsugi-cup');
    if (k) return k;
  }

  if (params.eventKind === 'breakthrough') {
    const k = pick('golden-watch');
    if (k) return k;
  }

  if (params.relocated) {
    const k = pick('stamped-passport');
    if (k) return k;
  }

  if (params.choice) {
    const id = params.choice.id.toLowerCase();
    const text = `${id} ${params.choice.text}`.toLowerCase();

    if (id.includes('university') || /university|academic|degree|scholarship/.test(text)) {
      const k = pick('worn-library-card');
      if (k) return k;
    }
    if (id.includes('art') || /creative|art|music|design|write|studio/.test(text)) {
      const k = pick('torn-sketchbook');
      if (k) return k;
    }
    if (id.includes('travel') || /travel|abroad|global|wander/.test(text)) {
      const k = pick('stamped-passport');
      if (k) return k;
    }
    if (id === 'choice-work' || /workforce|apprentice|trade/.test(text)) {
      const k = pick('first-paystub');
      if (k) return k;
    }
    if (id.includes('founder') || id.includes('entrepreneur') || id.includes('corporate') || /venture|startup|pitch|firm/.test(text)) {
      const k = pick('brass-office-key');
      if (k) return k;
    }
    if (params.node?.category === 'relationship' || /marry|family|partner|parent|adopt|love/.test(text)) {
      const k = pick('warm-polaroid');
      if (k) return k;
    }
  }

  if (params.age >= 60) {
    const k = pick('annotated-journal');
    if (k) return k;
  }

  return null;
}

export function getKeepsakeRiskModifier(
  keepsakes: Keepsake[],
  choice: Choice,
  node: StoryNode,
): { label: string; delta: number } | null {
  if (!keepsakes.length) return null;
  const blob = `${choice.id} ${choice.text} ${choice.description ?? ''}`.toLowerCase();

  for (const ks of keepsakes) {
    if (ks.bonusCategory === 'education' && (node.category === 'education' || /university|study|research/.test(blob))) {
      return { label: ks.name, delta: ks.bonusChance };
    }
    if (ks.bonusCategory === 'creative' && /art|creative|music|design|write|solo|dream/.test(blob)) {
      return { label: ks.name, delta: ks.bonusChance };
    }
    if (ks.bonusCategory === 'career' && (node.category === 'career' || /corporate|startup|founder|business|climb|work/.test(blob))) {
      return { label: ks.name, delta: ks.bonusChance };
    }
    if (ks.bonusCategory === 'travel' && /travel|abroad|global|relocate|move|freedom/.test(blob)) {
      return { label: ks.name, delta: ks.bonusChance };
    }
    if (ks.bonusCategory === 'relationship' && (node.category === 'relationship' || /love|family|partner/.test(blob))) {
      return { label: ks.name, delta: ks.bonusChance };
    }
  }

  const universal = keepsakes.find((k) => k.bonusCategory === 'all' || k.bonusCategory === 'resilience');
  if (universal) {
    return { label: universal.name, delta: universal.bonusChance };
  }

  return null;
}
