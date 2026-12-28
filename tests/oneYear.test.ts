import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import useOneYearStore, { computeChoiceOdds } from '@/store/oneYearStore';
import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import {
  CAREER_TRACKS,
  CITY_LIVING_CONFIGS,
  computeYearScore,
  evaluateYearGoal,
  getChoiceSynergy,
  getLateMonthChapter,
  getMonthChapter,
  type MonthlyChapter,
} from '@/data/oneYearEngine';

const game = useOneYearStore.getState;

const start = (over: Partial<Parameters<ReturnType<typeof game>['startYear']>[0]> = {}) =>
  game().startYear({
    name: 'Maya',
    gender: 'female',
    city: 'Singapore',
    track: 'tech',
    goal: 'breakthrough',
    traits: ['ambitious', 'creative'],
    ...over,
  });

function playChapter(pick = 0) {
  const { player, getCurrentChapter, selectMonthlyChoice } = game();
  const open = getCurrentChapter().choices.filter((c) => !c.requiresCash || player.cash >= c.requiresCash);
  selectMonthlyChoice(open[pick % open.length].id);
  if (game().pendingRoll) game().dismissRollAndAdvance();
}

function allChapters(city = game().player.city): MonthlyChapter[] {
  start({ city });
  const { player, cast } = game();
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  return months.flatMap((m) =>
    m < 12
      ? [getMonthChapter(m, player, cast), getLateMonthChapter(m, player, cast)]
      : [getMonthChapter(m, player, cast)],
  );
}

const savedParts = () => {
  const { month, half, player, cast, history, focusPoints, prepBonus, fateSparks, rewindCharges } = game();
  // Through JSON, as the save does
  return JSON.parse(JSON.stringify({ month, half, player, cast, history, focusPoints, prepBonus, fateSparks, rewindCharges }));
};

function refresh() {
  game().returnToTitle();
  game().resumeSavedYear();
}

beforeEach(() => {
  localStorage.clear();
  start();
});

test('every city and role can be played from January to an ending', () => {
  for (const city of SUPPORTED_CITIES) {
    for (const { id: track } of CAREER_TRACKS) {
      start({ city, track });
      let chapters = 0;
      while (game().view === 'game' && chapters < 40) playChapter(chapters++);
      assert.equal(game().view, 'summary', `${city} / ${track}`);
      assert.equal(chapters, 23);
      assert.equal(game().history.length, 23);
      assert.equal(game().hasSavedRun, false);
      const { player, cast } = game();
      for (const value of [player.energy, player.career, player.belonging, computeYearScore(player, cast)]) {
        assert.ok(value >= 0 && value <= 100);
      }
    }
  }
});

test('chapters have unique choices and always one that needs no savings', () => {
  for (const city of SUPPORTED_CITIES) {
    const chapters = allChapters(city);
    const ids = chapters.flatMap((c) => c.choices.map((choice) => choice.id));
    assert.equal(new Set(ids).size, ids.length);
    for (const chapter of chapters) {
      assert.ok(chapter.choices.some((c) => !c.requiresCash), chapter.title);
      assert.doesNotMatch(chapter.description, /undefined|NaN/);
    }
  }
});

test('early chapters are not described as late in the month', () => {
  const { player, cast } = game();
  for (let month = 1; month <= 11; month++) {
    assert.doesNotMatch(getMonthChapter(month, player, cast).description, /\blate (january|february|march|april|may|june|july|august|september|october|november)\b/i);
  }
  assert.match(getLateMonthChapter(6, player, cast).description, /longest day/);
});

test('salary and rent are settled once, at the end of the month', () => {
  const { player } = game();
  const find = (id: string) => game().getCurrentChapter().choices.find((c) => c.id === id)!;
  const early = find('m1-prep').effects.cash ?? 0;
  game().selectMonthlyChoice('m1-prep');
  assert.equal(game().player.cash, player.cash + early);
  const late = find('m1b-budget').effects.cash ?? 0;
  game().selectMonthlyChoice('m1b-budget');
  assert.equal(game().player.cash, player.cash + early + late + player.salary - player.rent);
  assert.equal(player.rent, CITY_LIVING_CONFIGS.Singapore.monthlyRent);
});

for (const action of ['prep', 'freelance', 'hangout', 'rest'] as const) {
  test(`a refresh keeps the "${action}" weekend action`, () => {
    game().performWeekendAction(action);
    const before = savedParts();
    assert.equal(before.focusPoints, 1);
    refresh();
    assert.deepEqual(savedParts(), before);
  });
}

test('a refresh keeps a rewind and its cost', () => {
  for (let i = 0; i < 9; i++) playChapter(i);
  game().rewindToMonth(3);
  const before = savedParts();
  refresh();
  assert.deepEqual(savedParts(), before);
  assert.equal(game().month, 3);
  assert.equal(game().rewindCharges, 1);
});

test('a rewind from the ending can be resumed', () => {
  while (game().view === 'game') playChapter();
  game().rewindToMonth(6);
  assert.equal(game().hasSavedRun, true);
  refresh();
  assert.equal(game().month, 6);
  assert.equal(game().view, 'game');
});

test('every matching synergy changes the result, on roll cards and on sure things', () => {
  let rollCards = 0;
  let sureCards = 0;
  for (const choice of allChapters().flatMap((c) => c.choices)) {
    if (!choice.synergyTrack && !choice.synergyTrait) continue;
    const { player } = game();
    const matched = {
      ...player,
      track: choice.synergyTrack ?? player.track,
      traits: choice.synergyTrait ? [choice.synergyTrait] : [],
    };
    const unmatched = { ...player, track: CAREER_TRACKS.find((t) => t.id !== choice.synergyTrack)!.id, traits: [] };
    const synergy = getChoiceSynergy(choice, matched);
    assert.ok(synergy.matches > 0);
    assert.equal(getChoiceSynergy(choice, unmatched).matches, 0);
    if (choice.riskChance === undefined) {
      sureCards++;
      assert.ok(synergy.energyBonus > 0);
    } else {
      rollCards++;
      assert.equal(computeChoiceOdds(choice, matched, 0)! - computeChoiceOdds(choice, unmatched, 0)!, synergy.oddsBonus);
      assert.ok(synergy.oddsBonus > 0);
    }
  }
  assert.ok(rollCards > 0 && sureCards > 0);
});

test('the synergy energy bonus reaches the player', () => {
  useOneYearStore.setState({ player: { ...game().player, energy: 50 } });
  game().selectMonthlyChoice('m1-prep'); // -10 energy, suits an ambitious player
  assert.equal(game().player.energy, 44);
});

test('goals complete at their final stage', () => {
  const { player, cast } = game();
  assert.equal(evaluateYearGoal({ ...player, career: 82 }, cast, 0).isComplete, true);
  assert.equal(evaluateYearGoal({ ...player, career: 81 }, cast, 0).isComplete, false);
  assert.equal(evaluateYearGoal({ ...player, goal: 'runway', cash: 13000, energy: 50 }, cast, 0).isComplete, true);
  assert.equal(evaluateYearGoal({ ...player, goal: 'no-regrets', belonging: 65 }, cast, 3).isComplete, true);
});
