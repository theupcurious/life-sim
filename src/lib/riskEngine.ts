import type { Character, Choice, StoryNode } from '@/types/game';
import { getCastRiskModifier, type CastMember } from '@/lib/castEngine';
import { getKeepsakeRiskModifier, type Keepsake } from '@/lib/keepsakes';
import type { EraBonus } from '@/lib/eraActions';

export type RiskTier = 'Calculated Bet' | 'Bold Leap' | 'Long Shot';

export type RiskModifier = {
  label: string;
  delta: number;
};

export type ChoiceRiskProfile = {
  isRisky: boolean;
  chance: number; // 25..92
  tier: RiskTier;
  modifiers: RiskModifier[];
  focusStat: 'health' | 'money' | 'happiness';
  successBonus: {
    health?: number;
    money?: number;
    happiness?: number;
  };
  failurePenalty: {
    health?: number;
    money?: number;
    happiness?: number;
  };
};

export type RollOutcomeType = 'critical' | 'success' | 'setback';

export type RiskRollResult = {
  id: string;
  choiceId: string;
  choiceText: string;
  chance: number;
  roll: number; // 1..100
  outcome: RollOutcomeType;
  tier: RiskTier;
  headline: string;
  narrative: string;
  modifiers: RiskModifier[];
  statDelta: {
    health?: number;
    money?: number;
    happiness?: number;
  };
  nextNodeId: string;
};

export type StatEventKind = 'crisis' | 'breakthrough';

export type StatEventOption = {
  id: string;
  label: string;
  description: string;
  effects: {
    health?: number;
    money?: number;
    happiness?: number;
  };
  /** Optional risky gamble inside the crisis itself */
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

export type StatEvent = {
  id: string;
  kind: StatEventKind;
  stat: 'health' | 'money' | 'happiness';
  title: string;
  subtitle: string;
  description: string;
  options: StatEventOption[];
};

const HIGH_RISK_KEYWORDS = [
  'startup',
  'founder',
  'entrepreneur',
  'venture',
  'pitch',
  'launch',
  'quit',
  'gamble',
  'leap',
  'abroad',
  'global',
  'relocate',
  'emigrate',
  'pivot',
  'solo',
  'audition',
  'independent',
  'compete',
  'confront',
  'invest',
  'bet',
  'climb',
  'ambitious',
  'risk',
  'art',
  'creative',
  'travel',
  'freedom',
  'dream',
];

const SAFE_KEYWORDS = [
  'stay',
  'safe',
  'steady',
  'stable',
  'rest',
  'settle',
  'accept',
  'routine',
  'quiet',
  'home',
];

const clampChance = (value: number) => Math.max(25, Math.min(92, Math.round(value)));

function detectFocusStat(choice: Choice, textBlob: string): 'health' | 'money' | 'happiness' {
  if ((choice.effects.money ?? 0) > 0 || /startup|founder|career|climb|invest|business|wealth|work|venture|company|promotion/.test(textBlob)) {
    return 'money';
  }
  if ((choice.effects.health ?? 0) < 0 || /burnout|hospital|health|marathon|surgery|recover/.test(textBlob)) {
    return 'health';
  }
  return 'happiness';
}

export type RiskExtras = {
  cast?: CastMember[];
  keepsakes?: Keepsake[];
  eraBonus?: EraBonus | null;
};

export function evaluateChoiceRisk(
  choice: Choice,
  node: StoryNode,
  character: Character,
  extras?: RiskExtras,
): ChoiceRiskProfile | null {
  // Never turn childhood (under 14) choices into harsh gambles — keep early life approachable,
  // unless it explicitly has a stat trade-off.
  const textBlob = `${choice.id} ${choice.text} ${choice.description ?? ''}`.toLowerCase();

  const hasTradeoff =
    ((choice.effects.money ?? 0) > 0 && ((choice.effects.health ?? 0) < 0 || (choice.effects.happiness ?? 0) < 0)) ||
    ((choice.effects.happiness ?? 0) > 0 && ((choice.effects.money ?? 0) < 0 || (choice.effects.health ?? 0) < 0)) ||
    (choice.effects.money ?? 0) >= 2 ||
    (choice.effects.happiness ?? 0) >= 2;

  const highRiskHits = HIGH_RISK_KEYWORDS.filter((kw) => textBlob.includes(kw)).length;
  const safeHits = SAFE_KEYWORDS.filter((kw) => textBlob.includes(kw)).length;

  const isRisky =
    (node.age >= 14 && (highRiskHits >= 1 && safeHits === 0)) ||
    (node.age >= 16 && hasTradeoff && safeHits === 0);

  if (!isRisky) return null;

  const focusStat = detectFocusStat(choice, textBlob);
  let baseChance = highRiskHits >= 2 || hasTradeoff ? 54 : 62;
  if (/startup|founder|venture|quit|audition|emigrate|abroad|global/.test(textBlob)) {
    baseChance = 50;
  }

  const modifiers: RiskModifier[] = [];
  const traits = new Set(character.personality.map((t) => t.toLowerCase()));

  // Personality trait bonuses
  if (traits.has('ambitious') && (focusStat === 'money' || /climb|startup|founder|lead|career|power/.test(textBlob))) {
    modifiers.push({ label: 'Ambitious', delta: 14 });
  }
  if (traits.has('creative') && /art|creative|music|write|design|solo|dream|independent/.test(textBlob)) {
    modifiers.push({ label: 'Creative', delta: 14 });
  }
  if (traits.has('adventurous') && /travel|abroad|global|move|relocate|leap|freedom|explore/.test(textBlob)) {
    modifiers.push({ label: 'Adventurous', delta: 14 });
  }
  if (traits.has('analytical') && /university|tech|study|invest|business|startup|finance|career/.test(textBlob)) {
    modifiers.push({ label: 'Analytical', delta: 12 });
  }
  if ((traits.has('empathetic') || traits.has('outgoing')) && (node.category === 'relationship' || /love|partner|community|team|family|connect/.test(textBlob))) {
    modifiers.push({ label: traits.has('empathetic') ? 'Empathetic' : 'Outgoing', delta: 12 });
  }
  if (traits.has('cautious')) {
    if (/startup|gamble|quit|leap|abroad/.test(textBlob)) {
      modifiers.push({ label: 'Cautious hesitation', delta: -6 });
    } else {
      modifiers.push({ label: 'Cautious prep', delta: 8 });
    }
  }

  // Childhood dream alignment
  if (character.childhoodDream) {
    const dream = character.childhoodDream.toLowerCase();
    const dreamMatch =
      (dream === 'wealth' && focusStat === 'money') ||
      (dream === 'freedom' && /travel|abroad|solo|independent|quit|creative/.test(textBlob)) ||
      (dream === 'fame' && /art|creative|audition|startup|climb|lead/.test(textBlob)) ||
      (dream === 'love' && node.category === 'relationship') ||
      (dream === 'knowledge' && /university|study|research|academic|learn/.test(textBlob)) ||
      (dream === 'power' && /climb|lead|founder|startup|business/.test(textBlob)) ||
      (dream === 'happiness' && focusStat === 'happiness');
    if (dreamMatch) {
      modifiers.push({ label: `Dream: ${character.childhoodDream}`, delta: 8 });
    }
  }

  // Current stat momentum
  if (character.health <= 1) {
    modifiers.push({ label: 'Exhausted', delta: -12 });
  } else if (character.health >= 4 && focusStat !== 'money') {
    modifiers.push({ label: 'Strong health', delta: 6 });
  }

  if (character.money >= 4 && focusStat === 'money') {
    modifiers.push({ label: 'Financial cushion', delta: 10 });
  } else if (character.money === 0 && focusStat === 'money') {
    modifiers.push({ label: 'No safety net', delta: -10 });
  }

  if (character.happiness >= 4) {
    modifiers.push({ label: 'High morale', delta: 6 });
  } else if (character.happiness <= 1) {
    modifiers.push({ label: 'Low morale', delta: -10 });
  }

  // Living Cast backing
  if (extras?.cast?.length) {
    const castMod = getCastRiskModifier(extras.cast, choice, node);
    if (castMod) {
      modifiers.push(castMod);
    }
  }

  // Earned Keepsake bonus
  if (extras?.keepsakes?.length) {
    const ksMod = getKeepsakeRiskModifier(extras.keepsakes, choice, node);
    if (ksMod) {
      modifiers.push(ksMod);
    }
  }

  // Era Action preparation bonus
  if (extras?.eraBonus) {
    modifiers.push({ label: extras.eraBonus.label, delta: extras.eraBonus.delta });
  }

  const totalDelta = modifiers.reduce((sum, m) => sum + m.delta, 0);
  const chance = clampChance(baseChance + totalDelta);

  const tier: RiskTier =
    chance >= 70 ? 'Calculated Bet' : chance >= 50 ? 'Bold Leap' : 'Long Shot';

  const successBonus: ChoiceRiskProfile['successBonus'] =
    focusStat === 'money'
      ? { money: 1, happiness: 1 }
      : focusStat === 'health'
        ? { health: 1, happiness: 1 }
        : { happiness: 1 };

  const failurePenalty: ChoiceRiskProfile['failurePenalty'] =
    focusStat === 'money'
      ? { money: -1, happiness: -1 }
      : focusStat === 'health'
        ? { health: -1, happiness: -1 }
        : { happiness: -1, health: -1 };

  return {
    isRisky: true,
    chance,
    tier,
    modifiers,
    focusStat,
    successBonus,
    failurePenalty,
  };
}

export function resolveRiskRoll(
  profile: ChoiceRiskProfile,
  choice: Choice,
  character: Character,
): RiskRollResult {
  const roll = Math.floor(Math.random() * 100) + 1; // 1..100
  const criticalThreshold = Math.max(8, Math.floor(profile.chance * 0.25));

  let outcome: RollOutcomeType;
  if (roll <= criticalThreshold) {
    outcome = 'critical';
  } else if (roll <= profile.chance) {
    outcome = 'success';
  } else {
    outcome = 'setback';
  }

  const statDelta: RiskRollResult['statDelta'] = {};

  if (outcome === 'critical') {
    statDelta.health = (profile.successBonus.health ?? 0) + (profile.focusStat === 'health' ? 1 : 0);
    statDelta.money = (profile.successBonus.money ?? 0) + (profile.focusStat === 'money' ? 1 : 0);
    statDelta.happiness = (profile.successBonus.happiness ?? 0) + 1;
  } else if (outcome === 'success') {
    statDelta.health = profile.successBonus.health;
    statDelta.money = profile.successBonus.money;
    statDelta.happiness = profile.successBonus.happiness;
  } else {
    statDelta.health = profile.failurePenalty.health;
    statDelta.money = profile.failurePenalty.money;
    statDelta.happiness = profile.failurePenalty.happiness;
  }

  // Strip zero deltas
  if (!statDelta.health) delete statDelta.health;
  if (!statDelta.money) delete statDelta.money;
  if (!statDelta.happiness) delete statDelta.happiness;

  const firstName = character.name.split(' ')[0] || character.name;

  const headline =
    outcome === 'critical'
      ? 'BREAKTHROUGH GAMBLE'
      : outcome === 'success'
        ? 'THE LEAP PAID OFF'
        : 'A COSTLY SETBACK';

  const narrative =
    outcome === 'critical'
      ? `Everything aligned at once. ${firstName}'s bold call turned into a defining triumph that exceeded every expectation.`
      : outcome === 'success'
        ? `It took nerve, timing, and a little luck — ${firstName} pulled it off and came out ahead.`
        : `The gamble didn't break ${firstName}'s way. The path still moves forward, but the toll is real.`;

  return {
    id: `roll-${choice.id}-${Date.now()}`,
    choiceId: choice.id,
    choiceText: choice.text,
    chance: profile.chance,
    roll,
    outcome,
    tier: profile.tier,
    headline,
    narrative,
    modifiers: profile.modifiers,
    statDelta,
    nextNodeId: choice.nextNodeId,
  };
}

export function checkStatEvent(
  prevChar: Character,
  nextChar: Character,
  nextNode: StoryNode,
  triggeredEventIds: string[],
): StatEvent | null {
  // Never interrupt the very end screen or newborn start
  if (nextNode.type === 'end' || nextNode.age < 8) return null;

  const triggered = new Set(triggeredEventIds);
  const firstName = nextChar.name.split(' ')[0] || nextChar.name;
  const traits = new Set(nextChar.personality.map((t) => t.toLowerCase()));

  // 1. CRISES (highest priority — hitting 0 in any stat)
  if (nextChar.health === 0 && !triggered.has('crisis-burnout')) {
    return {
      id: 'crisis-burnout',
      kind: 'crisis',
      stat: 'health',
      title: 'Body at the Breaking Point',
      subtitle: 'HEALTH CRISIS · AGE ' + nextNode.age,
      description: `Years of running on fumes finally caught up with ${firstName}. A late-night collapse forces an immediate reckoning: something has to give right now.`,
      options: [
        {
          id: 'crisis-burnout-sabbatical',
          label: 'Take an Emergency Sabbatical',
          description: 'Step away completely and pay for real recovery.',
          effects: { health: 2, money: -1, happiness: 1 },
          requires: { money: 1 },
        },
        {
          id: 'crisis-burnout-grit',
          label: 'Push Through on Pure Grit',
          description: 'Refuse to slow down. High risk of deeper burnout, or walk away tougher.',
          effects: { health: 1 },
          riskChance: traits.has('ambitious') ? 62 : 48,
          riskSuccessEffects: { health: 1, money: 1 },
          riskFailEffects: { health: 1, happiness: -2 },
        },
        {
          id: 'crisis-burnout-lean',
          label: 'Ask Loved Ones for Help',
          description: 'Set pride aside and let the people around you carry some weight.',
          effects: { health: 2, happiness: traits.has('empathetic') ? 1 : 0 },
        },
      ],
    };
  }

  if (nextChar.money === 0 && nextNode.age >= 16 && !triggered.has('crisis-broke')) {
    return {
      id: 'crisis-broke',
      kind: 'crisis',
      stat: 'money',
      title: 'Account at Zero',
      subtitle: 'FINANCIAL CRISIS · AGE ' + nextNode.age,
      description: `Rent is due, the card just declined, and the margin for error has vanished. ${firstName} has to scramble out of the hole before it swallows the next chapter.`,
      options: [
        {
          id: 'crisis-broke-grind',
          label: 'Work Double Shifts & Odd Jobs',
          description: 'Trade sleep and health to get cash flowing fast.',
          effects: { money: 2, health: -1 },
        },
        {
          id: 'crisis-broke-hustle',
          label: 'Bet Everything on a Side Hustle',
          description: 'High-variance sprint: could catapult your finances or leave you drained.',
          effects: { money: 1 },
          riskChance: traits.has('ambitious') || traits.has('creative') ? 60 : 46,
          riskSuccessEffects: { money: 3, happiness: 1 },
          riskFailEffects: { money: 1, health: -1, happiness: -1 },
        },
        {
          id: 'crisis-broke-borrow',
          label: 'Swallow Pride & Borrow from Family',
          description: 'Immediate relief, at the cost of quiet embarrassment.',
          effects: { money: 2, happiness: -1 },
        },
      ],
    };
  }

  if (nextChar.happiness === 0 && !triggered.has('crisis-hollow')) {
    return {
      id: 'crisis-hollow',
      kind: 'crisis',
      stat: 'happiness',
      title: 'The Hollow Season',
      subtitle: 'SPIRIT CRISIS · AGE ' + nextNode.age,
      description: `Days blur into static. ${firstName} goes through the motions, wondering when life stopped feeling like theirs. A sharp turn is needed to break the fog.`,
      options: [
        {
          id: 'crisis-hollow-escape',
          label: 'Disappear Somewhere New for a Month',
          description: 'Spend savings to shock your system back awake.',
          effects: { happiness: 2, health: 1, money: -1 },
          requires: { money: 1 },
        },
        {
          id: 'crisis-hollow-work',
          label: 'Bury Yourself in Work',
          description: 'Channel the numbness into output — profitable, but exhausting.',
          effects: { money: 1, happiness: 1, health: -1 },
        },
        {
          id: 'crisis-hollow-confess',
          label: 'Open Up to Someone Who Matters',
          description: 'Break the silence and rebuild warmth from the ground up.',
          effects: { happiness: 2, health: traits.has('empathetic') || traits.has('outgoing') ? 1 : 0 },
        },
      ],
    };
  }

  // 2. BREAKTHROUGHS (hitting 5 from below 5)
  if (nextChar.money === 5 && prevChar.money < 5 && !triggered.has('breakthrough-windfall')) {
    return {
      id: 'breakthrough-windfall',
      kind: 'breakthrough',
      stat: 'money',
      title: 'Financial Freedom',
      subtitle: 'WEALTH BREAKTHROUGH · AGE ' + nextNode.age,
      description: `For the first time in ${firstName}'s life, money stops being a ceiling and becomes a lever. How do you spend this rare peak?`,
      options: [
        {
          id: 'breakthrough-windfall-time',
          label: 'Buy Back Your Time',
          description: 'Step off the treadmill to restore body and joy.',
          effects: { money: -1, health: 2, happiness: 2 },
        },
        {
          id: 'breakthrough-windfall-compound',
          label: 'Make a High-Stakes Investment',
          description: 'Put capital to work for a lasting legacy — or learn an expensive lesson.',
          effects: { happiness: 1 },
          riskChance: traits.has('analytical') || traits.has('ambitious') ? 68 : 55,
          riskSuccessEffects: { happiness: 2, health: 1 },
          riskFailEffects: { money: -2, happiness: -1 },
        },
        {
          id: 'breakthrough-windfall-fortress',
          label: 'Lock In Quiet Security',
          description: 'Keep the cushion intact and breathe easier for the next decade.',
          effects: { health: 1, happiness: 1 },
        },
      ],
    };
  }

  if (nextChar.happiness === 5 && prevChar.happiness < 5 && !triggered.has('breakthrough-radiance')) {
    return {
      id: 'breakthrough-radiance',
      kind: 'breakthrough',
      stat: 'happiness',
      title: 'A Golden Chapter',
      subtitle: 'JOY BREAKTHROUGH · AGE ' + nextNode.age,
      description: `Everything feels vivid and unhurried. People notice the glow around ${firstName} — momentum like this opens doors.`,
      options: [
        {
          id: 'breakthrough-radiance-craft',
          label: 'Pour the Momentum Into Your Ambition',
          description: 'Turn creative fire into tangible career and wealth gains.',
          effects: { money: 1, health: 1 },
        },
        {
          id: 'breakthrough-radiance-share',
          label: 'Share It With Everyone Around You',
          description: 'Invest in the people who got you here.',
          effects: { health: 2 },
        },
      ],
    };
  }

  if (nextChar.health === 5 && prevChar.health < 5 && nextNode.age >= 16 && !triggered.has('breakthrough-vitality')) {
    return {
      id: 'breakthrough-vitality',
      kind: 'breakthrough',
      stat: 'health',
      title: 'Peak Vitality',
      subtitle: 'HEALTH BREAKTHROUGH · AGE ' + nextNode.age,
      description: `${firstName} feels unstoppable — sharp mind, deep sleep, boundless energy. You can spend this surplus boldly.`,
      options: [
        {
          id: 'breakthrough-vitality-sprint',
          label: 'Sprint Toward a Major Goal',
          description: 'Convert spare energy into real wealth and progress.',
          effects: { money: 1, happiness: 1 },
        },
        {
          id: 'breakthrough-vitality-savor',
          label: 'Protect the Balance',
          description: 'Guard this rhythm so it carries you deep into the future.',
          effects: { happiness: 2 },
        },
      ],
    };
  }

  return null;
}
