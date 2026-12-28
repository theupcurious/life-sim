import { create } from 'zustand';
import type { SupportedCity } from '@/data/cityProfiles';
import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import {
  CAREER_TRACKS,
  CITY_LIVING_CONFIGS,
  MONTH_META,
  SYNERGY_ODDS_BONUS,
  YEAR_GOALS,
  computeYearScore,
  createCityCast,
  evaluateYearGoal,
  getChoiceSynergy,
  getLateMonthChapter,
  getMonthChapter,
  getYearEpithet,
  type CareerTrackId,
  type LocalCastMember,
  type MonthlyChapter,
  type MonthlyChoice,
  type MonthlyEffects,
  type OneYearPlayer,
  type YearGoalId,
} from '@/data/oneYearEngine';
import type { RiskRollResult } from '@/lib/riskEngine';
import { setSoundEnabled, sfx } from '@/lib/sound';
import { musicEngine } from '@/lib/music';

export type OneYearView = 'title' | 'create' | 'game' | 'summary';
export type WeekendActionId = 'prep' | 'freelance' | 'hangout' | 'rest';

export interface MonthHistoryEntry {
  month: number;
  monthName: string;
  chapterTitle: string;
  choiceTitle: string;
  netCashflow: number;
  rollOutcome?: 'critical' | 'success' | 'setback';
}

export interface MonthSnapshot {
  month: number;
  player: OneYearPlayer;
  cast: LocalCastMember[];
  history: MonthHistoryEntry[];
  leapsWon: number;
  leapsLost: number;
  criticals: number;
  goalStagesCompleted: number;
  fateSparks: number;
}

export interface ArchivedYear {
  id: string;
  completedAt: string;
  name: string;
  gender: OneYearPlayer['gender'];
  city: SupportedCity;
  track: CareerTrackId;
  goal: YearGoalId;
  cash: number;
  career: number;
  belonging: number;
  energy: number;
  score: number;
  epithet: string;
  endingChoiceId: string;
  closestBond: { name: string; roleLabel: string; bond: number } | null;
}

export interface CreateYearInput {
  name: string;
  gender: 'male' | 'female' | 'nonbinary';
  city: SupportedCity;
  track: CareerTrackId;
  goal: YearGoalId;
  traits: string[];
}

export interface PendingMonthlyRoll {
  roll: RiskRollResult;
  choice: MonthlyChoice;
  monthNumber: number;
}

const ARCHIVE_KEY = 'if-oneyear-archive-v1';
const ACTIVE_KEY = 'if-oneyear-active-v1';

const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const clampBond = (n: number) => Math.max(0, Math.min(5, Math.round(n)));

function loadArchive(): ArchivedYear[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY);
    return raw ? (JSON.parse(raw) as ArchivedYear[]) : [];
  } catch {
    return [];
  }
}

function saveArchive(items: ArchivedYear[]) {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // ignore storage errors
  }
}

interface PersistedYearRun {
  month: number;
  half: 1 | 2;
  player: OneYearPlayer;
  cast: LocalCastMember[];
  history: MonthHistoryEntry[];
  snapshots: Record<number, MonthSnapshot>;
  focusPoints: number;
  prepBonus: number;
  fateSparks: number;
  rewindCharges: number;
  leapsWon: number;
  leapsLost: number;
  criticals: number;
  goalStagesCompleted: number;
}

function loadActiveRun(): PersistedYearRun | null {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    return raw ? (JSON.parse(raw) as PersistedYearRun) : null;
  } catch {
    return null;
  }
}

function saveActiveRun(run: PersistedYearRun | null) {
  try {
    if (!run) localStorage.removeItem(ACTIVE_KEY);
    else localStorage.setItem(ACTIVE_KEY, JSON.stringify(run));
  } catch {
    // ignore storage errors
  }
}

function toPersistedRun(state: PersistedYearRun): PersistedYearRun {
  return {
    month: state.month,
    half: state.half,
    player: state.player,
    cast: state.cast,
    history: state.history,
    snapshots: state.snapshots,
    focusPoints: state.focusPoints,
    prepBonus: state.prepBonus,
    fateSparks: state.fateSparks,
    rewindCharges: state.rewindCharges,
    leapsWon: state.leapsWon,
    leapsLost: state.leapsLost,
    criticals: state.criticals,
    goalStagesCompleted: state.goalStagesCompleted,
  };
}

function applyEffects(
  player: OneYearPlayer,
  cast: LocalCastMember[],
  eff: MonthlyEffects,
): { player: OneYearPlayer; cast: LocalCastMember[] } {
  const nextPlayer: OneYearPlayer = {
    ...player,
    cash: Math.round(player.cash + (eff.cash ?? 0)),
    energy: clamp100(player.energy + (eff.energy ?? 0)),
    career: clamp100(player.career + (eff.career ?? 0)),
    belonging: clamp100(player.belonging + (eff.belonging ?? 0)),
    salary: Math.max(1200, Math.round(player.salary + (eff.salaryDelta ?? 0))),
    rent: Math.max(800, Math.round(player.rent + (eff.rentDelta ?? 0))),
  };
  let nextCast = cast;
  if (eff.bondRole && eff.bondDelta) {
    nextCast = cast.map((m) =>
      m.role === eff.bondRole ? { ...m, bond: clampBond(m.bond + eff.bondDelta!) } : m,
    );
  }
  return { player: nextPlayer, cast: nextCast };
}

export function computeChoiceOdds(
  choice: MonthlyChoice,
  player: OneYearPlayer,
  prepBonus: number,
): number | null {
  if (choice.riskChance === undefined) return null;
  let chance = choice.riskChance + prepBonus + getChoiceSynergy(choice, player).oddsBonus;
  if (player.energy < 25) chance -= 10;
  if (player.career >= 65) chance += 6;
  return Math.max(20, Math.min(94, chance));
}

const DEFAULT_PLAYER: OneYearPlayer = {
  name: 'Alex',
  gender: 'female',
  city: 'Tokyo',
  track: 'tech',
  goal: 'breakthrough',
  traits: ['ambitious', 'creative'],
  cash: 6500,
  salary: 3200,
  rent: 1650,
  energy: 82,
  career: 30,
  belonging: 24,
};

interface OneYearStore {
  view: OneYearView;
  month: number; // 1..12
  half: 1 | 2; // 1 = Early Month, 2 = Late Month
  player: OneYearPlayer;
  cast: LocalCastMember[];
  history: MonthHistoryEntry[];
  snapshots: Record<number, MonthSnapshot>;
  focusPoints: number;
  prepBonus: number;
  fateSparks: number;
  rewindCharges: number;
  leapsWon: number;
  leapsLost: number;
  criticals: number;
  goalStagesCompleted: number;
  endingChoiceId: string;
  pendingRoll: PendingMonthlyRoll | null;
  toast: string | null;
  ledgerToast: string | null;
  rewindFlashAt: number;
  textSpeed: 'fast' | 'instant' | 'cinematic';
  soundEnabled: boolean;
  musicEnabled: boolean;
  hasSavedRun: boolean;
  archivedYears: ArchivedYear[];

  // Getters
  getCurrentChapter: () => MonthlyChapter;

  // Actions
  goToCreate: () => void;
  returnToTitle: () => void;
  startYear: (input: CreateYearInput) => void;
  startRandomYear: () => void;
  resumeSavedYear: () => void;
  performWeekendAction: (action: WeekendActionId) => void;
  selectMonthlyChoice: (choiceId: string) => void;
  lockTimingRoll: (needleValue: number) => void;
  useSparkOnRoll: (mode: 'nudge' | 'reroll') => void;
  dismissRollAndAdvance: () => void;
  rewindToMonth: (targetMonth: number) => void;
  dismissToast: () => void;
  dismissLedgerToast: () => void;
  cycleTextSpeed: () => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  deleteArchivedYear: (id: string) => void;
}

const useOneYearStore = create<OneYearStore>((set, get) => ({
  view: 'title',
  month: 1,
  half: 1,
  player: DEFAULT_PLAYER,
  cast: createCityCast('Tokyo'),
  history: [],
  snapshots: {},
  focusPoints: 2,
  prepBonus: 0,
  fateSparks: 2,
  rewindCharges: 2,
  leapsWon: 0,
  leapsLost: 0,
  criticals: 0,
  goalStagesCompleted: 0,
  endingChoiceId: '',
  pendingRoll: null,
  toast: null,
  ledgerToast: null,
  rewindFlashAt: 0,
  textSpeed: 'fast',
  soundEnabled: true,
  musicEnabled: true,
  hasSavedRun: loadActiveRun() !== null,
  archivedYears: loadArchive(),

  getCurrentChapter: () => {
    const state = get();
    if (state.half === 2 && state.month < 12) {
      return getLateMonthChapter(state.month, state.player, state.cast);
    }
    return getMonthChapter(state.month, state.player, state.cast);
  },

  goToCreate: () => set({ view: 'create' }),

  returnToTitle: () => set({ view: 'title', pendingRoll: null }),

  startYear: (input) => {
    const cityCfg = CITY_LIVING_CONFIGS[input.city];
    const trackDef = CAREER_TRACKS.find((t) => t.id === input.track) ?? CAREER_TRACKS[0];
    const player: OneYearPlayer = {
      name: input.name.trim() || 'Alex',
      gender: input.gender,
      city: input.city,
      track: input.track,
      goal: input.goal,
      traits: input.traits.length ? input.traits : ['ambitious', 'creative'],
      cash: cityCfg.startingCash,
      salary: trackDef.baseSalary,
      rent: cityCfg.monthlyRent,
      energy: 84,
      career: trackDef.startingCareer,
      belonging: 22,
    };
    const cast = createCityCast(input.city);
    const snap1: MonthSnapshot = {
      month: 1,
      player: { ...player },
      cast: cast.map((c) => ({ ...c })),
      history: [],
      leapsWon: 0,
      leapsLost: 0,
      criticals: 0,
      goalStagesCompleted: 0,
      fateSparks: 2,
    };
    const run: PersistedYearRun = {
      month: 1,
      half: 1,
      player,
      cast,
      history: [],
      snapshots: { 1: snap1 },
      focusPoints: 2,
      prepBonus: 0,
      fateSparks: 2,
      rewindCharges: 2,
      leapsWon: 0,
      leapsLost: 0,
      criticals: 0,
      goalStagesCompleted: 0,
    };
    saveActiveRun(run);
    set({
      ...run,
      view: 'game',
      endingChoiceId: '',
      pendingRoll: null,
      toast: null,
      ledgerToast: null,
      hasSavedRun: true,
    });
  },

  startRandomYear: () => {
    const city = SUPPORTED_CITIES[Math.floor(Math.random() * SUPPORTED_CITIES.length)];
    const genders: Array<'male' | 'female' | 'nonbinary'> = ['female', 'male', 'nonbinary'];
    const gender = genders[Math.floor(Math.random() * genders.length)];
    const names: Record<typeof gender, string[]> = {
      female: ['Hana', 'Maya', 'Clara', 'Seoyeon', 'Elena', 'Priya'],
      male: ['Kenji', 'Minjun', 'Callum', 'Marcus', 'Theo', 'Ren'],
      nonbinary: ['Sora', 'Rowan', 'Quinn', 'Haneul', 'Ellis'],
    };
    const name = names[gender][Math.floor(Math.random() * names[gender].length)];
    const track = CAREER_TRACKS[Math.floor(Math.random() * CAREER_TRACKS.length)].id;
    const goal = YEAR_GOALS[Math.floor(Math.random() * YEAR_GOALS.length)].id;
    const allTraits = ['ambitious', 'creative', 'outgoing', 'analytical', 'empathetic', 'adventurous'];
    const shuffled = [...allTraits].sort(() => Math.random() - 0.5);
    get().startYear({
      name,
      gender,
      city,
      track,
      goal,
      traits: shuffled.slice(0, 2),
    });
  },

  resumeSavedYear: () => {
    const saved = loadActiveRun();
    if (!saved) {
      get().goToCreate();
      return;
    }
    set({
      ...saved,
      half: saved.half ?? 1,
      view: 'game',
      pendingRoll: null,
      toast: null,
      ledgerToast: null,
      hasSavedRun: true,
    });
  },

  performWeekendAction: (action) => {
    const state = get();
    if (state.focusPoints <= 0 || state.pendingRoll) return;

    let player = { ...state.player };
    let cast = state.cast.map((c) => ({ ...c }));
    let prepBonus = state.prepBonus;
    let toast = '';

    if (action === 'prep') {
      prepBonus = Math.min(28, prepBonus + 14);
      toast = `Weekend Prep locked in (+${prepBonus}% on this month's roll)`;
    } else if (action === 'freelance') {
      player.cash += 750;
      player.energy = clamp100(player.energy - 10);
      player.career = clamp100(player.career + 5);
      toast = 'Weekend Freelance Gig (+$750 · +5 Career · -10 Energy)';
    } else if (action === 'hangout') {
      player.cash -= 120;
      player.belonging = clamp100(player.belonging + 10);
      const target = cast[state.month % cast.length];
      cast = cast.map((m) => (m.id === target.id ? { ...m, bond: clampBond(m.bond + 1) } : m));
      toast = `Hung out with ${target.name} (-$120 · +10 Belonging · +1 Bond)`;
    } else {
      player.energy = clamp100(player.energy + 18);
      toast = 'Slow Sunday Reset (+18 Energy)';
    }

    sfx.milestone();
    const focusPoints = state.focusPoints - 1;
    set({ player, cast, prepBonus, focusPoints, toast });
    saveActiveRun(toPersistedRun(get()));
  },

  selectMonthlyChoice: (choiceId) => {
    const state = get();
    const chapter = state.getCurrentChapter();
    const choice = chapter.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    const odds = computeChoiceOdds(choice, state.player, state.prepBonus);

    // If this choice has odds, resolve the roll cleanly right away!
    if (odds !== null) {
      const modifiers: Array<{ label: string; delta: number }> = [];
      if (state.prepBonus > 0) modifiers.push({ label: 'Weekend Prep', delta: state.prepBonus });
      if (choice.synergyTrack === state.player.track) modifiers.push({ label: 'Track Synergy', delta: SYNERGY_ODDS_BONUS });
      if (choice.synergyTrait && state.player.traits.includes(choice.synergyTrait)) {
        modifiers.push({ label: `${choice.synergyTrait} Synergy`, delta: SYNERGY_ODDS_BONUS });
      }
      if (state.player.energy < 25) modifiers.push({ label: 'Burnout', delta: -10 });

      const rollVal = Math.floor(Math.random() * 100) + 1;
      const critThreshold = Math.max(8, Math.floor(odds * 0.25));
      const outcome: RiskRollResult['outcome'] =
        rollVal <= critThreshold ? 'critical' : rollVal <= odds ? 'success' : 'setback';

      const pendingRoll: PendingMonthlyRoll = {
        choice,
        monthNumber: state.month,
        roll: {
          id: `m${state.month}-${choice.id}-${Date.now()}`,
          choiceId: choice.id,
          choiceText: choice.title,
          chance: odds,
          roll: rollVal,
          outcome,
          tier: choice.riskTier ?? 'Bold Leap',
          headline:
            outcome === 'critical'
              ? 'CRITICAL BREAKTHROUGH'
              : outcome === 'success'
                ? 'IT LANDED'
                : 'TOUGH BREAK',
          narrative:
            outcome === 'critical'
              ? `Everything clicked in ${state.player.city} — earning a +$500 bonus, +5 Career, and +1 Fate Spark!`
              : outcome === 'success'
                ? `Your preparation paid off cleanly in ${state.player.city}.`
                : 'The odds didn’t break your way this month. Spend a Fate Spark to turn it around, or carry on.',
          modifiers,
          statDelta: {},
          nextNodeId: '',
        },
      };
      set({ pendingRoll });
      return;
    }

    // Direct non-roll choice: apply effects and advance month!
    sfx.choice();
    advanceMonthInternal(get, set, choice, chapter, undefined);
  },

  lockTimingRoll: (needleValue) => {
    const state = get();
    if (!state.pendingRoll) return;
    const { roll } = state.pendingRoll;
    const clamped = Math.max(1, Math.min(100, Math.round(needleValue)));
    const critThreshold = Math.max(8, Math.floor(roll.chance * 0.25));
    const outcome: RiskRollResult['outcome'] =
      clamped <= critThreshold ? 'critical' : clamped <= roll.chance ? 'success' : 'setback';

    if (outcome === 'critical') sfx.rollCritical();
    else if (outcome === 'success') sfx.rollSuccess();
    else sfx.rollFail();

    set({
      pendingRoll: {
        ...state.pendingRoll,
        roll: {
          ...roll,
          roll: clamped,
          outcome,
          headline:
            outcome === 'critical'
              ? 'PERFECT TIMING · CRITICAL'
              : outcome === 'success'
                ? 'LOCKED IN · SUCCESS'
                : 'OFF THE MARK · SETBACK',
          narrative:
            outcome === 'critical'
              ? 'You nailed the golden window — earning a bonus payout and +1 Fate Spark!'
              : outcome === 'success'
                ? `The leap paid off in ${state.player.city}.`
                : 'The needle slipped past the threshold. Spend a Fate Spark to defy fate, or take the hit.',
          statDelta: {},
        },
      },
    });
  },

  useSparkOnRoll: (mode) => {
    const state = get();
    if (!state.pendingRoll || state.fateSparks <= 0) return;
    const { roll } = state.pendingRoll;
    const nextChance = mode === 'nudge' ? Math.min(96, roll.chance + 18) : roll.chance;
    const nextRoll = mode === 'reroll' ? Math.floor(Math.random() * 100) + 1 : roll.roll;
    const critThreshold = Math.max(8, Math.floor(nextChance * 0.25));
    const outcome: RiskRollResult['outcome'] =
      nextRoll <= critThreshold ? 'critical' : nextRoll <= nextChance ? 'success' : 'setback';

    if (outcome === 'critical') sfx.rollCritical();
    else if (outcome === 'success') sfx.rollSuccess();
    else sfx.rollFail();

    set({
      fateSparks: state.fateSparks - 1,
      pendingRoll: {
        ...state.pendingRoll,
        roll: {
          ...roll,
          id: `${roll.id}-spark-${Date.now()}`,
          chance: nextChance,
          roll: nextRoll,
          outcome,
          headline:
            outcome === 'critical'
              ? 'FATE REWRITTEN · CRITICAL'
              : outcome === 'success'
                ? 'SPARK OVERRIDE · SUCCESS'
                : 'FATE HELD FIRM',
          narrative:
            outcome !== 'setback'
              ? 'You burned a Fate Spark and bent the month in your favor.'
              : 'Even with a Spark spent, the odds held firm.',
        },
      },
    });
  },

  dismissRollAndAdvance: () => {
    const state = get();
    if (!state.pendingRoll) return;
    const { choice, roll } = state.pendingRoll;
    const chapter = state.getCurrentChapter();
    set({ pendingRoll: null });
    advanceMonthInternal(get, set, choice, chapter, roll.outcome);
  },

  rewindToMonth: (targetMonth) => {
    const state = get();
    const snap = state.snapshots[targetMonth];
    if (!snap) return;
    const fromSummary = state.view === 'summary';
    if (!fromSummary && state.rewindCharges <= 0) return;

    sfx.relive();
    set({
      view: 'game',
      month: snap.month,
      half: 1,
      player: { ...snap.player },
      cast: snap.cast.map((c) => ({ ...c })),
      history: [...snap.history],
      leapsWon: snap.leapsWon,
      leapsLost: snap.leapsLost,
      criticals: snap.criticals,
      goalStagesCompleted: snap.goalStagesCompleted,
      fateSparks: snap.fateSparks,
      focusPoints: 2,
      prepBonus: 0,
      pendingRoll: null,
      rewindCharges: fromSummary ? state.rewindCharges : Math.max(0, state.rewindCharges - 1),
      rewindFlashAt: Date.now(),
      toast: `Rewound to ${MONTH_META[snap.month - 1].name} — try a different path`,
      hasSavedRun: true,
    });
    saveActiveRun(toPersistedRun(get()));
  },

  dismissToast: () => set({ toast: null }),
  dismissLedgerToast: () => set({ ledgerToast: null }),

  cycleTextSpeed: () => {
    sfx.click();
    const order: Array<'fast' | 'instant' | 'cinematic'> = ['fast', 'instant', 'cinematic'];
    const cur = get().textSpeed;
    set({ textSpeed: order[(order.indexOf(cur) + 1) % order.length] });
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    setSoundEnabled(next);
    if (next) sfx.click();
    set({ soundEnabled: next });
  },

  toggleMusic: () => {
    const next = !get().musicEnabled;
    musicEngine.setEnabled(next);
    if (next) musicEngine.ensureStarted();
    set({ musicEnabled: next });
  },

  deleteArchivedYear: (id) => {
    const next = get().archivedYears.filter((y) => y.id !== id);
    saveArchive(next);
    set({ archivedYears: next });
  },
}));

function advanceMonthInternal(
  get: () => OneYearStore,
  set: (partial: Partial<OneYearStore>) => void,
  choice: MonthlyChoice,
  chapter: MonthlyChapter,
  rollOutcome?: 'critical' | 'success' | 'setback',
) {
  const state = get();
  let { player, cast } = applyEffects(state.player, state.cast, {
    ...choice.effects,
    energy: (choice.effects.energy ?? 0) + getChoiceSynergy(choice, state.player).energyBonus,
  });

  if (rollOutcome === 'critical' || rollOutcome === 'success') {
    if (choice.successEffects) {
      ({ player, cast } = applyEffects(player, cast, choice.successEffects));
    }
    if (rollOutcome === 'critical') {
      player.cash += 500;
      player.career = clamp100(player.career + 5);
    }
  } else if (rollOutcome === 'setback' && choice.failEffects) {
    ({ player, cast } = applyEffects(player, cast, choice.failEffects));
  }

  // Monthly Rent & Salary Ledger Tick only at the end of Late Month (half === 2)
  const finishingMonth = state.half === 2 || state.month >= 12;
  const netMonthly = player.salary - player.rent;
  let ledgerToast: string | null = null;
  if (finishingMonth && state.month < 12) {
    player.cash += netMonthly;
    if (player.cash < 0) {
      player.energy = clamp100(player.energy - 12);
      ledgerToast = `Rent Crunch! Cash dipped to $${player.cash.toLocaleString()} (-12 Energy)`;
    } else {
      ledgerToast = `Month-End: +$${player.salary.toLocaleString()} salary − $${player.rent.toLocaleString()} rent (${netMonthly >= 0 ? '+' : ''}$${netMonthly.toLocaleString()})`;
    }
  }

  const leapsWon = state.leapsWon + (rollOutcome && rollOutcome !== 'setback' ? 1 : 0);
  const leapsLost = state.leapsLost + (rollOutcome === 'setback' ? 1 : 0);
  const criticals = state.criticals + (rollOutcome === 'critical' ? 1 : 0);

  const goalEval = evaluateYearGoal(player, cast, leapsWon);
  const gainedGoalStage = goalEval.completedCount > state.goalStagesCompleted;
  const sparkBonus = (gainedGoalStage ? 1 : 0) + (rollOutcome === 'critical' ? 1 : 0);
  const nextSparks = Math.min(3, state.fateSparks + sparkBonus);

  const entry: MonthHistoryEntry = {
    month: state.month,
    monthName: `${state.half === 1 ? 'Early' : 'Late'} ${MONTH_META[state.month - 1].name}`,
    chapterTitle: chapter.title,
    choiceTitle: choice.title,
    netCashflow: finishingMonth ? netMonthly : 0,
    rollOutcome,
  };
  const nextHistory = [...state.history, entry];

  // Finished Month 12 -> Year in Review!
  if (state.month >= 12) {
    sfx.lifeEnd();
    const score = computeYearScore(player, cast);
    const epithet = getYearEpithet(player, choice.id, score);
    const sortedCast = [...cast].sort((a, b) => b.bond - a.bond);
    const top = sortedCast[0];
    const archived: ArchivedYear = {
      id: `yr-${Date.now()}`,
      completedAt: new Date().toISOString(),
      name: player.name,
      gender: player.gender,
      city: player.city,
      track: player.track,
      goal: player.goal,
      cash: player.cash,
      career: player.career,
      belonging: player.belonging,
      energy: player.energy,
      score,
      epithet,
      endingChoiceId: choice.id,
      closestBond: top ? { name: top.name, roleLabel: top.roleLabel, bond: top.bond } : null,
    };
    const nextArchive = [archived, ...state.archivedYears].slice(0, 24);
    saveArchive(nextArchive);
    saveActiveRun(null);

    set({
      player,
      cast,
      history: nextHistory,
      leapsWon,
      leapsLost,
      criticals,
      fateSparks: nextSparks,
      goalStagesCompleted: Math.max(state.goalStagesCompleted, goalEval.completedCount),
      endingChoiceId: choice.id,
      archivedYears: nextArchive,
      hasSavedRun: false,
      view: 'summary',
      ledgerToast: null,
      toast: null,
    });
    return;
  }

  // If we just finished Early Month (half === 1), advance to Late Month (half === 2) in the SAME month!
  if (state.half === 1) {
    const persistedMid: PersistedYearRun = {
      month: state.month,
      half: 2,
      player,
      cast,
      history: nextHistory,
      snapshots: state.snapshots,
      focusPoints: state.focusPoints,
      prepBonus: 0,
      fateSparks: nextSparks,
      rewindCharges: state.rewindCharges,
      leapsWon,
      leapsLost,
      criticals,
      goalStagesCompleted: Math.max(state.goalStagesCompleted, goalEval.completedCount),
    };
    saveActiveRun(persistedMid);
    set({
      ...persistedMid,
      ledgerToast: null,
      toast: gainedGoalStage ? `✦ Goal Milestone Reached! (+1 Fate Spark)` : null,
    });
    return;
  }

  const nextMonth = state.month + 1;
  const nextSnap: MonthSnapshot = {
    month: nextMonth,
    player: { ...player },
    cast: cast.map((c) => ({ ...c })),
    history: [...nextHistory],
    leapsWon,
    leapsLost,
    criticals,
    goalStagesCompleted: Math.max(state.goalStagesCompleted, goalEval.completedCount),
    fateSparks: nextSparks,
  };
  const nextSnapshots = { ...state.snapshots, [nextMonth]: nextSnap };

  const persisted: PersistedYearRun = {
    month: nextMonth,
    half: 1,
    player,
    cast,
    history: nextHistory,
    snapshots: nextSnapshots,
    focusPoints: 2,
    prepBonus: 0,
    fateSparks: nextSparks,
    rewindCharges: state.rewindCharges,
    leapsWon,
    leapsLost,
    criticals,
    goalStagesCompleted: Math.max(state.goalStagesCompleted, goalEval.completedCount),
  };
  saveActiveRun(persisted);

  set({
    ...persisted,
    ledgerToast,
    toast: gainedGoalStage ? `✦ Goal Milestone Reached! (+1 Fate Spark)` : null,
  });
}

export default useOneYearStore;
