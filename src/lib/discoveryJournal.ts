import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import { KEEPSAKE_CATALOG, type Keepsake } from '@/lib/keepsakes';
import type { ArchivedLife, FateStats } from '@/store/gameStore';

const JOURNAL_STORAGE_KEY = 'if-lifesim-journal-v1';

export type DiscoveryJournalData = {
  cities: Record<string, { runs: number; bestQuality: number }>;
  epithets: string[];
  keepsakeIds: string[];
  statEventIds: string[];
  totalLives: number;
  alternateLives: number;
  bestQuality: number;
  totalGamblesWon: number;
  totalCriticals: number;
};

export const KNOWN_EPITHETS: Array<{ name: string; hint: string }> = [
  { name: 'The Relentless Builder', hint: 'Found a venture & finish with 70%+ Quality' },
  { name: 'The High-Wire Gambler', hint: 'Walk the volatile founder road' },
  { name: 'The Singular Voice', hint: 'Sustain a creative career to 70%+ Quality' },
  { name: 'The Devoted Maker', hint: 'Commit to art through precarity' },
  { name: 'The Civic Steward', hint: 'Dedicate a life to public service' },
  { name: 'The Global Climber', hint: 'Climb institutions across borders' },
  { name: 'The Institutional Architect', hint: 'Rise through a steady corporate climb' },
  { name: 'The Family Anchor', hint: 'Center a life around caregiving or family' },
  { name: 'The Horizon Seeker', hint: 'Relocate or build a migrant trajectory' },
  { name: 'The Unbound Wanderer', hint: 'Live boldly as an adventurous spirit' },
  { name: 'A Quietly Luminous Life', hint: 'Reach 75%+ Quality on a balanced path' },
  { name: 'The Steady Witness', hint: 'Walk a grounded life to its close' },
];

export const KNOWN_STAT_EVENTS: Array<{ id: string; title: string; kind: 'crisis' | 'breakthrough'; hint: string }> = [
  { id: 'crisis-burnout', title: 'Body at the Breaking Point', kind: 'crisis', hint: 'Hit 0 Health and endure the reckoning' },
  { id: 'crisis-broke', title: 'Account at Zero', kind: 'crisis', hint: 'Hit 0 Wealth at age 16+' },
  { id: 'crisis-hollow', title: 'The Hollow Season', kind: 'crisis', hint: 'Hit 0 Happiness and climb out' },
  { id: 'breakthrough-windfall', title: 'Financial Freedom', kind: 'breakthrough', hint: 'Reach 5 Wealth during a run' },
  { id: 'breakthrough-radiance', title: 'A Golden Chapter', kind: 'breakthrough', hint: 'Reach 5 Happiness during a run' },
  { id: 'breakthrough-vitality', title: 'Peak Vitality', kind: 'breakthrough', hint: 'Reach 5 Health at age 16+' },
];

function emptyJournal(): DiscoveryJournalData {
  return {
    cities: {},
    epithets: [],
    keepsakeIds: [],
    statEventIds: [],
    totalLives: 0,
    alternateLives: 0,
    bestQuality: 0,
    totalGamblesWon: 0,
    totalCriticals: 0,
  };
}

export function loadDiscoveryJournal(archivedLives: ArchivedLife[] = []): DiscoveryJournalData {
  let base = emptyJournal();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(JOURNAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DiscoveryJournalData>;
        base = {
          cities: parsed.cities && typeof parsed.cities === 'object' ? parsed.cities : {},
          epithets: Array.isArray(parsed.epithets) ? parsed.epithets : [],
          keepsakeIds: Array.isArray(parsed.keepsakeIds) ? parsed.keepsakeIds : [],
          statEventIds: Array.isArray(parsed.statEventIds) ? parsed.statEventIds : [],
          totalLives: typeof parsed.totalLives === 'number' ? parsed.totalLives : 0,
          alternateLives: typeof parsed.alternateLives === 'number' ? parsed.alternateLives : 0,
          bestQuality: typeof parsed.bestQuality === 'number' ? parsed.bestQuality : 0,
          totalGamblesWon: typeof parsed.totalGamblesWon === 'number' ? parsed.totalGamblesWon : 0,
          totalCriticals: typeof parsed.totalCriticals === 'number' ? parsed.totalCriticals : 0,
        };
      }
    } catch {
      // Ignore storage read error
    }
  }

  // Hydrate missing stats from existing archivedLives if journal wasn't initialized yet
  const epithetSet = new Set(base.epithets);
  const cities = { ...base.cities };
  let bestQuality = base.bestQuality;

  for (const life of archivedLives) {
    if (life.epithet) epithetSet.add(life.epithet);
    if (life.birthplace) {
      const existing = cities[life.birthplace];
      cities[life.birthplace] = {
        runs: Math.max(existing?.runs ?? 0, 1),
        bestQuality: Math.max(existing?.bestQuality ?? 0, life.lifeQuality),
      };
    }
    if (life.location && life.location !== life.birthplace) {
      const existingLoc = cities[life.location];
      cities[life.location] = {
        runs: Math.max(existingLoc?.runs ?? 0, 1),
        bestQuality: Math.max(existingLoc?.bestQuality ?? 0, life.lifeQuality),
      };
    }
    bestQuality = Math.max(bestQuality, life.lifeQuality);
  }

  return {
    ...base,
    cities,
    epithets: [...epithetSet],
    totalLives: Math.max(base.totalLives, archivedLives.length),
    alternateLives: Math.max(base.alternateLives, archivedLives.filter((l) => l.isAlternateTimeline).length),
    bestQuality,
  };
}

export function saveDiscoveryJournal(journal: DiscoveryJournalData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(journal));
  } catch {
    // Ignore storage write error
  }
}

export function recordCompletedLifeInJournal(
  journal: DiscoveryJournalData,
  archived: ArchivedLife,
  keepsakes: Keepsake[],
  statEventIds: string[],
  fateStats: FateStats,
): DiscoveryJournalData {
  const cities = { ...journal.cities };
  const touchCity = (cityName: string) => {
    if (!cityName) return;
    const prev = cities[cityName] ?? { runs: 0, bestQuality: 0 };
    cities[cityName] = {
      runs: prev.runs + 1,
      bestQuality: Math.max(prev.bestQuality, archived.lifeQuality),
    };
  };

  touchCity(archived.birthplace);
  if (archived.location && archived.location !== archived.birthplace) {
    touchCity(archived.location);
  }

  const next: DiscoveryJournalData = {
    cities,
    epithets: [...new Set([...journal.epithets, archived.epithet])],
    keepsakeIds: [...new Set([...journal.keepsakeIds, ...keepsakes.map((k) => k.id)])],
    statEventIds: [...new Set([...journal.statEventIds, ...statEventIds])],
    totalLives: journal.totalLives + 1,
    alternateLives: journal.alternateLives + (archived.isAlternateTimeline ? 1 : 0),
    bestQuality: Math.max(journal.bestQuality, archived.lifeQuality),
    totalGamblesWon: journal.totalGamblesWon + fateStats.gamblesWon,
    totalCriticals: journal.totalCriticals + fateStats.criticals,
  };

  saveDiscoveryJournal(next);
  return next;
}

export function getJournalCompletion(journal: DiscoveryJournalData): {
  unlocked: number;
  total: number;
  percent: number;
} {
  const citiesUnlocked = SUPPORTED_CITIES.filter((c) => Boolean(journal.cities[c])).length;
  const epithetsUnlocked = KNOWN_EPITHETS.filter((e) => journal.epithets.includes(e.name)).length;
  const keepsakesUnlocked = KEEPSAKE_CATALOG.filter((k) => journal.keepsakeIds.includes(k.id)).length;
  const eventsUnlocked = KNOWN_STAT_EVENTS.filter((e) => journal.statEventIds.includes(e.id)).length;

  const unlocked = citiesUnlocked + epithetsUnlocked + keepsakesUnlocked + eventsUnlocked;
  const total =
    SUPPORTED_CITIES.length +
    KNOWN_EPITHETS.length +
    KEEPSAKE_CATALOG.length +
    KNOWN_STAT_EVENTS.length;

  return {
    unlocked,
    total,
    percent: total > 0 ? Math.round((unlocked / total) * 100) : 0,
  };
}
