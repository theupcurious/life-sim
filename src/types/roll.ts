export type RiskTier = 'Calculated Bet' | 'Bold Leap' | 'Long Shot';

export type RiskModifier = {
  label: string;
  delta: number;
};

export type RiskRollResult = {
  id: string;
  choiceId: string;
  choiceText: string;
  chance: number;
  roll: number; // 1..100
  outcome: 'critical' | 'success' | 'setback';
  tier: RiskTier;
  headline: string;
  narrative: string;
  modifiers: RiskModifier[];
};
