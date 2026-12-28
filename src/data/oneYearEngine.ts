import type { SupportedCity } from '@/data/cityProfiles';
import { CITY_PROFILES } from '@/data/cityProfiles';

export type CareerTrackId = 'tech' | 'creative' | 'finance' | 'founder';
export type YearGoalId = 'breakthrough' | 'belonging' | 'runway' | 'no-regrets';
export type SeasonId = 'winter' | 'spring' | 'summer' | 'autumn' | 'holiday';

export interface CityLivingConfig {
  city: SupportedCity;
  neighborhood: string;
  altNeighborhood: string;
  monthlyRent: number;
  startingCash: number;
  vibeTag: string;
  localSpot: string;
  transitLine: string;
}

export const CITY_LIVING_CONFIGS: Record<SupportedCity, CityLivingConfig> = {
  Tokyo: {
    city: 'Tokyo',
    neighborhood: 'Shimokitazawa',
    altNeighborhood: 'Shibuya',
    monthlyRent: 1650,
    startingCash: 6500,
    vibeTag: 'Craft & Neon Quiet',
    localSpot: 'a 6-seat vinyl listening bar',
    transitLine: 'the Yamanote Line',
  },
  Seoul: {
    city: 'Seoul',
    neighborhood: 'Seongsu-dong',
    altNeighborhood: 'Hongdae',
    monthlyRent: 1450,
    startingCash: 6200,
    vibeTag: 'Hyper-Speed & Creative',
    localSpot: 'a midnight Han River convenience patio',
    transitLine: 'Line 2',
  },
  London: {
    city: 'London',
    neighborhood: 'Shoreditch',
    altNeighborhood: 'Soho',
    monthlyRent: 2350,
    startingCash: 7600,
    vibeTag: 'Rain, Pubs & Global Pull',
    localSpot: 'a tucked-away canal-side pub',
    transitLine: 'the Elizabeth Line',
  },
  'New York': {
    city: 'New York',
    neighborhood: 'Lower East Side',
    altNeighborhood: 'Williamsburg',
    monthlyRent: 2650,
    startingCash: 8200,
    vibeTag: 'High Rent, Higher Stakes',
    localSpot: 'a 2 a.m. corner diner',
    transitLine: 'the L train',
  },
  'San Francisco': {
    city: 'San Francisco',
    neighborhood: 'Hayes Valley',
    altNeighborhood: 'The Mission',
    monthlyRent: 2500,
    startingCash: 8400,
    vibeTag: 'Fog & Moonshots',
    localSpot: 'a sunlit Mission rooftop',
    transitLine: 'Muni',
  },
  Singapore: {
    city: 'Singapore',
    neighborhood: 'Tiong Bahru',
    altNeighborhood: 'Marina Bay',
    monthlyRent: 2150,
    startingCash: 7400,
    vibeTag: 'Garden Towers & Hustle',
    localSpot: 'a glowing late-night hawker center',
    transitLine: 'the MRT',
  },
  Shanghai: {
    city: 'Shanghai',
    neighborhood: 'French Concession',
    altNeighborhood: 'Pudong',
    monthlyRent: 1550,
    startingCash: 6400,
    vibeTag: 'Sycamore Lanes & Skyline',
    localSpot: 'a hidden courtyard cocktail bar',
    transitLine: 'Metro Line 10',
  },
  Beijing: {
    city: 'Beijing',
    neighborhood: 'Gulou',
    altNeighborhood: 'Sanlitun',
    monthlyRent: 1350,
    startingCash: 6000,
    vibeTag: 'Hutongs & Ambition',
    localSpot: 'a lantern-lit hutong tea house',
    transitLine: 'Subway Line 1',
  },
  Toronto: {
    city: 'Toronto',
    neighborhood: 'Queen West',
    altNeighborhood: 'Kensington Market',
    monthlyRent: 1900,
    startingCash: 7000,
    vibeTag: 'Lake Winds & Community',
    localSpot: 'a warm indie espresso bar on Ossington',
    transitLine: 'the Queen streetcar',
  },
};

export interface CareerTrackDef {
  id: CareerTrackId;
  label: string;
  roleTitle: string;
  baseSalary: number;
  description: string;
  startingCareer: number;
}

export const CAREER_TRACKS: CareerTrackDef[] = [
  {
    id: 'tech',
    label: 'Tech & Product',
    roleTitle: 'Product Builder',
    baseSalary: 3200,
    description: 'Strong salary and fast career upside, with late-night sprints.',
    startingCareer: 30,
  },
  {
    id: 'creative',
    label: 'Creative & Media',
    roleTitle: 'Creative Director-in-Making',
    baseSalary: 2450,
    description: 'Tighter rent margins, high belonging, and breakout cultural swings.',
    startingCareer: 26,
  },
  {
    id: 'finance',
    label: 'Finance & Strategy',
    roleTitle: 'Associate Strategist',
    baseSalary: 3650,
    description: 'High cashflow and prestige, demanding intense stamina.',
    startingCareer: 34,
  },
  {
    id: 'founder',
    label: 'Independent / Founder',
    roleTitle: 'Solo Founder',
    baseSalary: 1950,
    description: 'Lean runway, maximum freedom, and massive moonshot upside.',
    startingCareer: 24,
  },
];

export interface YearGoalDef {
  id: YearGoalId;
  label: string;
  tagline: string;
}

export const YEAR_GOALS: YearGoalDef[] = [
  {
    id: 'breakthrough',
    label: 'Career Breakthrough',
    tagline: 'Arrive unknown, leave with real leverage.',
  },
  {
    id: 'belonging',
    label: 'Find Your People',
    tagline: 'Turn a foreign skyline into a real home.',
  },
  {
    id: 'runway',
    label: 'Build Your Runway',
    tagline: 'Master the city financially without burning out.',
  },
  {
    id: 'no-regrets',
    label: 'Live Without Regret',
    tagline: 'Say yes to the wild swings and unforgettable nights.',
  },
];

export const MONTH_META: Array<{
  month: number;
  name: string;
  short: string;
  season: SeasonId;
  seasonLabel: string;
}> = [
  { month: 1, name: 'January', short: 'JAN', season: 'winter', seasonLabel: 'Winter Arrival' },
  { month: 2, name: 'February', short: 'FEB', season: 'winter', seasonLabel: 'Deep Winter' },
  { month: 3, name: 'March', short: 'MAR', season: 'spring', seasonLabel: 'Early Spring' },
  { month: 4, name: 'April', short: 'APR', season: 'spring', seasonLabel: 'Blossom Season' },
  { month: 5, name: 'May', short: 'MAY', season: 'spring', seasonLabel: 'Late Spring' },
  { month: 6, name: 'June', short: 'JUN', season: 'summer', seasonLabel: 'Early Summer' },
  { month: 7, name: 'July', short: 'JUL', season: 'summer', seasonLabel: 'Peak Summer' },
  { month: 8, name: 'August', short: 'AUG', season: 'summer', seasonLabel: 'Late Summer' },
  { month: 9, name: 'September', short: 'SEP', season: 'autumn', seasonLabel: 'Early Autumn' },
  { month: 10, name: 'October', short: 'OCT', season: 'autumn', seasonLabel: 'Golden Autumn' },
  { month: 11, name: 'November', short: 'NOV', season: 'autumn', seasonLabel: 'Late Autumn' },
  { month: 12, name: 'December', short: 'DEC', season: 'holiday', seasonLabel: 'Year’s End' },
];

export interface LocalCastMember {
  id: string;
  name: string;
  role: 'roommate' | 'lead' | 'spark' | 'rival';
  roleLabel: string;
  bond: number; // 0..5
  avatarHue: string;
  lastLine: string;
}

export interface MonthlyEffects {
  cash?: number;
  energy?: number;
  career?: number;
  belonging?: number;
  salaryDelta?: number;
  rentDelta?: number;
  bondRole?: LocalCastMember['role'];
  bondDelta?: number;
}

export interface MonthlyChoice {
  id: string;
  title: string;
  description: string;
  effects: MonthlyEffects;
  riskChance?: number; // If set, triggers interactive Lock-Fate Timing Bar!
  riskTier?: 'Calculated Bet' | 'Bold Leap' | 'Long Shot';
  successEffects?: MonthlyEffects;
  failEffects?: MonthlyEffects;
  synergyTrait?: string;
  synergyTrack?: CareerTrackId;
  isWildcard?: boolean;
  requiresCash?: number;
  requiresEnergy?: number;
}

export interface MonthlyChapter {
  month: number;
  title: string;
  subtitle: string;
  sceneKey: 'city' | 'career' | 'creative' | 'relationship' | 'family' | 'travel' | 'reflection' | 'education';
  description: string;
  castRole?: LocalCastMember['role'];
  castLine?: string;
  choices: MonthlyChoice[];
}

export interface OneYearPlayer {
  name: string;
  gender: 'male' | 'female' | 'nonbinary';
  city: SupportedCity;
  track: CareerTrackId;
  goal: YearGoalId;
  traits: string[];
  cash: number;
  salary: number;
  rent: number;
  energy: number; // 0..100
  career: number; // 0..100
  belonging: number; // 0..100
}

const CITY_CAST_POOLS: Record<SupportedCity, { roommate: string; lead: string; spark: string; rival: string }> = {
  Tokyo: { roommate: 'Ren Sato', lead: 'Kenjiro Ito', spark: 'Aoi Nishimura', rival: 'Daichi Kuroda' },
  Seoul: { roommate: 'Minho Park', lead: 'Eunji Kang', spark: 'Seoyeon Lim', rival: 'Hyunjin Baek' },
  London: { roommate: 'Callum Wright', lead: 'Harriet Brooks', spark: 'Clara Vance', rival: 'Sebastian Cross' },
  'New York': { roommate: 'Samir Patel', lead: 'Miriam Adler', spark: 'Elena Morales', rival: 'Victor Sterling' },
  'San Francisco': { roommate: 'Theo Ramirez', lead: 'Evelyn Cho', spark: 'Iris Park', rival: 'Kieran Voss' },
  Singapore: { roommate: 'Wei Jie Tan', lead: 'Desmond Koh', spark: 'Jia Hui Ong', rival: 'Kenneth Chua' },
  Shanghai: { roommate: 'Jiaqi Wu', lead: 'Cheng Ye', spark: 'Clara Song', rival: 'Raymond Gao' },
  Beijing: { roommate: 'Lin Hao', lead: 'Wenbo Shen', spark: 'Yating Zhou', rival: 'Zhehan Ma' },
  Toronto: { roommate: 'Liam O’Connor', lead: 'Nadia Mansour', spark: 'Hannah Kwon', rival: 'Gavin Mercer' },
};

export function createCityCast(city: SupportedCity): LocalCastMember[] {
  const names = CITY_CAST_POOLS[city];
  return [
    {
      id: 'roommate',
      name: names.roommate,
      role: 'roommate',
      roleLabel: 'Local Flatmate',
      bond: 2,
      avatarHue: 'from-cyan-500/35 to-blue-700/35 border-cyan-400/50 text-cyan-200',
      lastLine: `Helped you haul your suitcase up the stairs in ${CITY_LIVING_CONFIGS[city].neighborhood}.`,
    },
    {
      id: 'lead',
      name: names.lead,
      role: 'lead',
      roleLabel: 'Team Lead',
      bond: 1,
      avatarHue: 'from-amber-500/35 to-orange-700/35 border-amber-400/50 text-amber-200',
      lastLine: 'Sharp, demanding, and quietly watching how fast you adapt.',
    },
    {
      id: 'spark',
      name: names.spark,
      role: 'spark',
      roleLabel: 'Neighborhood Regular',
      bond: 1,
      avatarHue: 'from-rose-500/35 to-fuchsia-700/35 border-rose-400/50 text-rose-200',
      lastLine: `Always at ${CITY_LIVING_CONFIGS[city].localSpot} right before closing.`,
    },
    {
      id: 'rival',
      name: names.rival,
      role: 'rival',
      roleLabel: 'Ambitious Peer',
      bond: 1,
      avatarHue: 'from-violet-500/35 to-indigo-700/35 border-violet-400/50 text-violet-200',
      lastLine: 'Moves fast, talks big, and knows every gatekeeper in town.',
    },
  ];
}

export function getMonthChapter(
  month: number,
  player: OneYearPlayer,
  cast: LocalCastMember[],
): MonthlyChapter {
  const cfg = CITY_LIVING_CONFIGS[player.city];
  const profile = CITY_PROFILES[player.city];
  const roommate = cast.find((c) => c.role === 'roommate');
  const lead = cast.find((c) => c.role === 'lead');
  const spark = cast.find((c) => c.role === 'spark');
  const rival = cast.find((c) => c.role === 'rival');

  switch (month) {
    case 1:
      return {
        month: 1,
        title: `Touchdown in ${player.city}`,
        subtitle: 'One suitcase, twelve months, zero safety net',
        sceneKey: 'city',
        description: `Your first night in ${cfg.neighborhood}. Outside the window, ${profile.regionLine}. You have \$${player.cash.toLocaleString()} in savings and rent of \$${player.rent.toLocaleString()}/mo starts next month. How do you set the tone for Week One?`,
        castRole: 'roommate',
        castLine: `"Welcome to ${player.city}, ${player.name}. Don't spend your first night unpacking — come grab ${profile.streetFood} with me."`,
        choices: [
          {
            id: 'm1-settle',
            title: `Explore ${cfg.neighborhood} with ${roommate?.name ?? 'your flatmate'}`,
            description: `Grab ${profile.streetFood}, learn the shortcuts to ${cfg.transitLine}, and start feeling local.`,
            effects: { cash: -140, belonging: 14, energy: 6, bondRole: 'roommate', bondDelta: 1 },
            synergyTrait: 'outgoing',
          },
          {
            id: 'm1-prep',
            title: 'Hit the Ground Running at Work',
            description: 'Stay in, sharpen your portfolio, and show up Day One like you’ve lived here for years.',
            effects: { career: 12, energy: -10, bondRole: 'lead', bondDelta: 1 },
            synergyTrait: 'ambitious',
          },
          {
            id: 'm1-upgrade-flat',
            title: `Snag a Sunlit Studio Closer to ${cfg.altNeighborhood}`,
            description: 'Pay a hefty deposit & +$250/mo rent for a dream apartment that energizes you every morning.',
            effects: { cash: -900, rentDelta: 250, energy: 16, belonging: 10 },
            requiresCash: 900,
            synergyTrait: 'creative',
          },
        ],
      };

    case 2:
      return {
        month: 2,
        title: 'The First Real Test',
        subtitle: 'Proving you weren’t a lucky hire',
        sceneKey: 'career',
        description: `February rain streaks the glass. A high-visibility project lands on the table and ${lead?.name ?? 'your lead'} looks straight at you. Meanwhile, ${rival?.name ?? 'your peer'} is already pitching a flashier angle.`,
        castRole: 'lead',
        castLine: `"${player.city} doesn't wait for anyone to warm up. Show me what you can ship by Friday."`,
        choices: [
          {
            id: 'm2-own-it',
            title: 'Take the Lead & Ship Something Bold',
            description: 'Pull late nights to deliver an unforgettable prototype. Big career jump if it lands.',
            effects: { energy: -16 },
            riskChance: 64,
            riskTier: 'Bold Leap',
            successEffects: { career: 18, salaryDelta: 300, bondRole: 'lead', bondDelta: 1 },
            failEffects: { career: 4, energy: -8 },
            synergyTrack: 'tech',
            synergyTrait: 'ambitious',
          },
          {
            id: 'm2-ally-rival',
            title: `Co-Pitch with ${rival?.name ?? 'your peer'}`,
            description: 'Split the credit, combine strengths, and turn a potential rival into a fierce ally.',
            effects: { career: 10, belonging: 8, energy: -8, bondRole: 'rival', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm2-steady',
            title: 'Deliver Clean, Reliable Craft',
            description: 'Avoid the drama, protect your sleep, and build quiet trust.',
            effects: { career: 8, energy: 6 },
            synergyTrait: 'cautious',
          },
        ],
      };

    case 3:
      return {
        month: 3,
        title: 'After-Hours Spark',
        subtitle: 'The city opens up after 9 p.m.',
        sceneKey: 'relationship',
        description: `Spring air softens the commute. At ${cfg.localSpot}, you end up talking past midnight with ${spark?.name ?? 'a regular'} about why people move to ${player.city} — and what they leave behind.`,
        castRole: 'spark',
        castLine: `"Everyone arrives in ${player.city} chasing something. Most people don't figure out what it actually is until month six."`,
        choices: [
          {
            id: 'm3-follow-spark',
            title: `Spend the Weekend Exploring with ${spark?.name ?? 'them'}`,
            description: 'Skip the inbox, wander hidden alleys, and let a real connection take root.',
            effects: { cash: -220, belonging: 16, energy: 10, bondRole: 'spark', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm3-creative-night',
            title: 'Join an Underground Creative Meetup',
            description: 'Meet indie builders, designers, and musicians shaping the city’s next wave.',
            effects: { cash: -120, belonging: 12, career: 8, energy: -6 },
            synergyTrack: 'creative',
            synergyTrait: 'creative',
          },
          {
            id: 'm3-wildcard-pitch',
            title: 'Pitch a Midnight Side Project Together',
            description: 'Turn bar-napkin ideas into a real weekend launch with high upside.',
            effects: { cash: -300, energy: -14 },
            riskChance: 58,
            riskTier: 'Long Shot',
            successEffects: { cash: 1800, career: 14, belonging: 10, bondRole: 'spark', bondDelta: 1 },
            failEffects: { belonging: 6, energy: -6 },
            isWildcard: true,
          },
        ],
      };

    case 4:
      return {
        month: 4,
        title: 'Blossom & Burnout',
        subtitle: 'The novelty fades — real life begins',
        sceneKey: 'creative',
        description: `April brings golden light across ${cfg.neighborhood}, but the pace of ${player.city} is catching up. Rent cleared, messages from home are piling up, and a freelance client just offered a lucrative rush job.`,
        castRole: 'roommate',
        castLine: `"You've got that 'month four' look. Either take a breath or cash in — just don't sleepwalk through spring."`,
        choices: [
          {
            id: 'm4-rush-contract',
            title: 'Take the Rush Freelance Contract',
            description: 'Give up two weekends for a serious cash injection.',
            effects: { cash: 1650, career: 8, energy: -18 },
            synergyTrack: 'founder',
          },
          {
            id: 'm4-spring-reset',
            title: 'Host a Dinner & Call Home',
            description: 'Cook for your new circle, recharge deeply, and anchor yourself.',
            effects: { cash: -180, energy: 22, belonging: 12, bondRole: 'roommate', bondDelta: 1 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm4-skill-sprint',
            title: 'Enroll in an Intensive Evening Workshop',
            description: 'Invest cash now to level up your craft and unlock higher-tier roles.',
            effects: { cash: -650, career: 15, salaryDelta: 250, energy: -8 },
            requiresCash: 650,
            synergyTrait: 'analytical',
          },
        ],
      };

    case 5:
      return {
        month: 5,
        title: 'The Gatekeeper’s Invitation',
        subtitle: 'One room can change your entire year',
        sceneKey: 'education',
        description: `A private rooftop salon in ${cfg.altNeighborhood} is gathering the city's sharpest founders, editors, and directors. ${rival?.name ?? 'Your peer'} has a spare invite — with strings attached.`,
        castRole: 'rival',
        castLine: `"I can get you through the door tonight. Just don't embarrass either of us when the big names walk over."`,
        choices: [
          {
            id: 'm5-work-room',
            title: 'Work the Room & Pitch Your Vision',
            description: 'Step into the spotlight and aim for a career-defining introduction.',
            effects: { cash: -150, energy: -10 },
            riskChance: 62,
            riskTier: 'Bold Leap',
            successEffects: { career: 20, salaryDelta: 400, belonging: 8 },
            failEffects: { belonging: -4, energy: -8 },
            synergyTrait: 'outgoing',
          },
          {
            id: 'm5-deep-convo',
            title: 'Have One Genuine Conversation',
            description: 'Skip the status games and connect deeply with one mentor figure.',
            effects: { career: 10, belonging: 10, bondRole: 'lead', bondDelta: 1 },
            synergyTrait: 'analytical',
          },
          {
            id: 'm5-skip-salon',
            title: `Skip It — Take a Night Train with ${spark?.name ?? 'a friend'}`,
            description: 'Trade networking for an unforgettable spontaneous night out.',
            effects: { cash: -200, belonging: 16, energy: 12, bondRole: 'spark', bondDelta: 1 },
            isWildcard: true,
          },
        ],
      };

    case 6:
      return {
        month: 6,
        title: 'Halfway Across the Year',
        subtitle: 'Six months in — who are you becoming?',
        sceneKey: 'city',
        description: `Summer humidity settles over ${player.city}. You’re halfway through your 12-month visa/lease. A recruiter just DM’d you about a jump to a hotter team, while your current role hints at a mid-year review.`,
        castRole: 'lead',
        castLine: `"Six months ago you were still reading subway maps. Now people ask you for direction. What do you want the second half to look like?"`,
        choices: [
          {
            id: 'm6-negotiate',
            title: 'Negotiate a Mid-Year Raise & Promotion',
            description: 'Put your results on the table and push for a serious salary bump.',
            effects: { energy: -8 },
            riskChance: 65,
            riskTier: 'Calculated Bet',
            successEffects: { salaryDelta: 550, career: 14, cash: 600 },
            failEffects: { energy: -8, career: 3 },
            synergyTrack: 'finance',
            synergyTrait: 'ambitious',
          },
          {
            id: 'm6-jump-ship',
            title: 'Jump to the High-Growth Startup Offer',
            description: 'Risky leap into faster waters — huge upside if the team clicks.',
            effects: { energy: -14 },
            riskChance: 55,
            riskTier: 'Long Shot',
            successEffects: { career: 22, salaryDelta: 650, cash: 1000 },
            failEffects: { cash: -500, energy: -12, career: 6 },
            isWildcard: true,
          },
          {
            id: 'm6-summer-balance',
            title: 'Protect Your Summer & Build Local Roots',
            description: 'Lock in a sustainable rhythm and enjoy the best season in the city.',
            effects: { energy: 18, belonging: 14, career: 6 },
            synergyTrait: 'cautious',
          },
        ],
      };

    case 7:
      return {
        month: 7,
        title: 'Midsummer Escape',
        subtitle: 'Long nights, coastal trains, and clarity',
        sceneKey: 'travel',
        description: `July heat shimmers off the asphalt. A 4-day holiday weekend opens up. Everyone in ${cfg.neighborhood} is either heading for the coast, chasing a festival, or seizing the quiet office to get ahead.`,
        castRole: 'spark',
        castLine: `"Two seats left on the morning express out of the city. Say yes before they're gone."`,
        choices: [
          {
            id: 'm7-coastal-trip',
            title: `Take the Coastal Express with ${spark?.name ?? 'your circle'}`,
            description: 'Ocean breeze, late-night talks, and memories that define a year abroad.',
            effects: { cash: -550, energy: 22, belonging: 16, bondRole: 'spark', bondDelta: 2 },
            requiresCash: 550,
            synergyTrait: 'adventurous',
          },
          {
            id: 'm7-quiet-sprint',
            title: 'Use the Empty City to Ship a Passion Project',
            description: 'While everyone is away, build something purely yours in quiet cafés.',
            effects: { career: 14, belonging: 6, energy: -6 },
            synergyTrait: 'creative',
          },
          {
            id: 'm7-consult-gig',
            title: 'Pick Up Holiday Consulting Shifts',
            description: 'Stack extra runway while the city slows down.',
            effects: { cash: 1300, energy: -12, career: 5 },
            synergyTrack: 'finance',
          },
        ],
      };

    case 8:
      return {
        month: 8,
        title: 'The Sudden Storm',
        subtitle: 'Every city tests whether you really want to stay',
        sceneKey: 'career',
        description: `Early August hits hard: an unexpected expense (a landlord dispute, emergency flight, or sudden restructuring) rattles your plans. Everything you've saved and built is put under pressure at once.`,
        castRole: 'roommate',
        castLine: `"Rough week, huh? Look — you don't have to carry this solo. Tell me what you need."`,
        choices: [
          {
            id: 'm8-pay-through',
            title: 'Absorb the Hit with Your Savings',
            description: 'Pay \$1,200 out of pocket to resolve it cleanly and keep your peace of mind.',
            effects: { cash: -1200, energy: 8, career: 4 },
            requiresCash: 1200,
          },
          {
            id: 'm8-lean-on-circle',
            title: `Ask ${roommate?.name ?? 'Your Circle'} for Backup`,
            description: 'Swallow your pride and let your new community catch you.',
            effects: { cash: -350, belonging: 14, energy: 6, bondRole: 'roommate', bondDelta: 1 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm8-bold-counter',
            title: 'Fight Back & Negotiate a Better Deal',
            description: 'Push back hard on the terms — high risk, huge payoff if you win.',
            effects: { energy: -12 },
            riskChance: 58,
            riskTier: 'Bold Leap',
            successEffects: { cash: 400, rentDelta: -200, career: 10 },
            failEffects: { cash: -1100, energy: -14 },
            isWildcard: true,
          },
        ],
      };

    case 9:
      return {
        month: 9,
        title: 'Autumn Momentum',
        subtitle: 'The city shifts into its sharpest gear',
        sceneKey: 'creative',
        description: `Crisp September air arrives. Your name is starting to circulate in ${player.city}’s ${profile.gameplay.dominantIndustries[0]} scene. An opportunity to present, exhibit, or ship on a major stage lands in your inbox.`,
        castRole: 'lead',
        castLine: `"This is the moment people spend three years waiting for. Are you ready to step onto that stage?"`,
        choices: [
          {
            id: 'm9-center-stage',
            title: 'Take Center Stage & Go All-In',
            description: 'Pour everything into a career-defining showcase.',
            effects: { energy: -16, cash: -250 },
            riskChance: 64,
            riskTier: 'Bold Leap',
            successEffects: { career: 22, cash: 2200, salaryDelta: 450, belonging: 10 },
            failEffects: { career: 6, energy: -10 },
            synergyTrack: 'creative',
            synergyTrait: 'ambitious',
          },
          {
            id: 'm9-quiet-leverage',
            title: 'Build Behind the Scenes & Bank Equity',
            description: 'Less spotlight, smarter long-term financial positioning.',
            effects: { cash: 1400, career: 12, energy: -6 },
            synergyTrait: 'analytical',
          },
          {
            id: 'm9-bring-circle',
            title: `Co-Create with ${spark?.name ?? 'Your Circle'}`,
            description: 'Turn the spotlight into a shared triumph that bonds you deeply.',
            effects: { career: 12, belonging: 16, energy: -8, bondRole: 'spark', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
        ],
      };

    case 10:
      return {
        month: 10,
        title: 'Golden October',
        subtitle: 'When a city stops feeling temporary',
        sceneKey: 'family',
        description: `Autumn leaves drift across ${cfg.neighborhood}. You realize you didn’t need a map all week — the barista knows your order, and ${spark?.name ?? 'someone close'} asks a question you’ve been avoiding: *"Are you actually leaving in December?"*`,
        castRole: 'spark',
        castLine: `"Be honest with me. Is ${player.city} just a chapter for you — or could it be home?"`,
        choices: [
          {
            id: 'm10-open-heart',
            title: 'Be Completely Honest & Lean In',
            description: 'Stop holding yourself at arm’s length. Deepen the bond and claim this city.',
            effects: { belonging: 18, energy: 10, bondRole: 'spark', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm10-keep-options',
            title: 'Keep Your Horizon Wide Open',
            description: 'Stay warm, stay honest, and keep your bags mentally ready for whatever comes next.',
            effects: { career: 10, energy: 8, belonging: 4 },
            synergyTrait: 'adventurous',
          },
          {
            id: 'm10-big-dinner',
            title: 'Throw a Rooftop Autumn Feast for Everyone',
            description: 'Bring your flatmate, mentor, rival, and closest spark to the same table.',
            effects: { cash: -480, belonging: 20, energy: 8, bondRole: 'roommate', bondDelta: 1 },
            requiresCash: 480,
            synergyTrait: 'outgoing',
          },
        ],
      };

    case 11:
      return {
        month: 11,
        title: 'The November Offer',
        subtitle: 'Everything you built comes due',
        sceneKey: 'reflection',
        description: `Cold twilight lights up ${player.city}'s skyline early. Three paths materialize before your lease expires: a permanent local contract, a wild founder/creative swing, or a lucrative offer waiting back home.`,
        castRole: 'rival',
        castLine: `"Hate to admit it, ${player.name} — you actually survived ${player.city}. Now comes the only decision that matters."`,
        choices: [
          {
            id: 'm11-push-peak',
            title: 'Make One Final Moonshot Before December',
            description: 'Swing for the fences — a huge financial and career windfall if you stick the landing.',
            effects: { energy: -14 },
            riskChance: 60,
            riskTier: 'Long Shot',
            successEffects: { cash: 3200, career: 18, belonging: 8 },
            failEffects: { cash: -600, energy: -10 },
            isWildcard: true,
          },
          {
            id: 'm11-lock-security',
            title: 'Negotiate a Permanent Visa & Relocation Bonus',
            description: 'Lock down serious financial security and long-term footing.',
            effects: { cash: 1800, career: 12, energy: -6 },
            synergyTrait: 'cautious',
          },
          {
            id: 'm11-savor-month',
            title: 'Slow Down & Savor Your Favorite Corners',
            description: 'Revisit the spots that made you fall in love with this place and restore your spirit.',
            effects: { energy: 22, belonging: 14, cash: -150 },
            synergyTrait: 'creative',
          },
        ],
      };

    case 12:
    default:
      return {
        month: 12,
        title: `December in ${player.city}`,
        subtitle: 'Month 12 · Stay, Leap Again, or Fly Home',
        sceneKey: 'city',
        description: `Winter lights reflect off every window in ${cfg.neighborhood}. Your 12-month lease ends next week. You arrived in January with a suitcase and a question. Now, standing over the skyline of ${player.city}, you write the final line of your year.`,
        castRole: 'spark',
        castLine: `"Whatever you pick tonight — this year in ${player.city} changed you forever."`,
        choices: [
          {
            id: 'm12-stay',
            title: `Renew the Lease — Make ${player.city} Home`,
            description: 'Commit to Year Two. This skyline is yours now.',
            effects: { belonging: 15, career: 10, energy: 10 },
          },
          {
            id: 'm12-next-city',
            title: 'Pack One Suitcase — Chase the Next Global City',
            description: 'Take everything you learned and board a flight to a brand-new horizon.',
            effects: { career: 14, energy: 8, cash: 500 },
          },
          {
            id: 'm12-return-home',
            title: 'Fly Home Transformed',
            description: 'Bring your new confidence, savings, and stories back to where you started.',
            effects: { energy: 18, belonging: 10, cash: 800 },
          },
        ],
      };
  }
}

export function getLateMonthChapter(
  month: number,
  player: OneYearPlayer,
  cast: LocalCastMember[],
): MonthlyChapter {
  const cfg = CITY_LIVING_CONFIGS[player.city];
  const profile = CITY_PROFILES[player.city];
  const roommate = cast.find((c) => c.role === 'roommate');
  const lead = cast.find((c) => c.role === 'lead');
  const spark = cast.find((c) => c.role === 'spark');
  const rival = cast.find((c) => c.role === 'rival');

  switch (month) {
    case 1:
      return {
        month: 1,
        title: `Late Nights in ${cfg.neighborhood}`,
        subtitle: 'Late January · Finding your rhythm',
        sceneKey: 'relationship',
        description: `Two weeks in, your apartment finally smells like coffee instead of cardboard. At ${cfg.localSpot}, you cross paths with ${spark?.name ?? 'a regular'} while rain taps against the awning.`,
        castRole: 'spark',
        castLine: `"New to ${cfg.neighborhood}? You've got that 'still converting prices in your head' look. Pull up a stool."`,
        choices: [
          {
            id: 'm1b-stay-late',
            title: `Stay for Another Round with ${spark?.name ?? 'them'}`,
            description: 'Trade stories until the last train and make your first real local friend.',
            effects: { cash: -90, belonging: 12, energy: -6, bondRole: 'spark', bondDelta: 1 },
            synergyTrait: 'outgoing',
          },
          {
            id: 'm1b-budget',
            title: 'Head Home Early & Map Out Your Budget',
            description: 'Cook something simple, protect your sleep, and get disciplined before rent hits.',
            effects: { energy: 14, cash: 180 },
            synergyTrait: 'cautious',
          },
          {
            id: 'm1b-wander',
            title: `Walk Home Alone Along ${cfg.transitLine}`,
            description: 'Put on headphones and memorize the backstreets at midnight.',
            effects: { belonging: 8, energy: 6, career: 4 },
            synergyTrait: 'creative',
          },
        ],
      };

    case 2:
      return {
        month: 2,
        title: 'Flatmate Confessions',
        subtitle: 'Late February · Apartment politics & winter warmth',
        sceneKey: 'family',
        description: `The heater hums in your ${cfg.neighborhood} flat. ${roommate?.name ?? 'Your flatmate'} brings home ${profile.streetFood} and asks if you want to split a bigger creative workspace or throw a tiny winter housewarming.`,
        castRole: 'roommate',
        castLine: `"Winter in ${player.city} eats people who stay isolated. Let's fill this room with good people before March."`,
        choices: [
          {
            id: 'm2b-housewarming',
            title: 'Host a Cozy Apartment Gathering',
            description: 'Invite coworkers and neighbors over — instant warmth and local roots.',
            effects: { cash: -180, belonging: 14, energy: -4, bondRole: 'roommate', bondDelta: 1 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm2b-workspace',
            title: 'Co-Rent a Desk at a Boutique Co-Working Loft',
            description: 'Meet founders and builders right in your neighborhood.',
            effects: { cash: -280, career: 10, belonging: 6 },
            requiresCash: 280,
            synergyTrack: 'founder',
          },
          {
            id: 'm2b-quiet-night',
            title: 'Keep It Just the Two of You',
            description: 'Share food, catch up on sleep, and save cash for spring.',
            effects: { energy: 16, belonging: 6, bondRole: 'roommate', bondDelta: 1 },
          },
        ],
      };

    case 3:
      return {
        month: 3,
        title: 'The Rival’s Challenge',
        subtitle: 'Late March · Friendly fire or real friction',
        sceneKey: 'career',
        description: `Word gets back that ${rival?.name ?? 'your peer'} is pitching a rival initiative to ${lead?.name ?? 'your lead'}. You have 48 hours before the quarterly review.`,
        castRole: 'rival',
        castLine: `"Nothing personal, ${player.name}. In ${player.city}, if you don't claim the lane, someone else will."`,
        choices: [
          {
            id: 'm3b-outship',
            title: 'Build a Live Demo Overnight & Out-Ship Them',
            description: 'Let the work speak louder than the politics.',
            effects: { energy: -14 },
            riskChance: 64,
            riskTier: 'Bold Leap',
            successEffects: { career: 14, salaryDelta: 200, bondRole: 'lead', bondDelta: 1 },
            failEffects: { energy: -8, career: 3 },
            synergyTrait: 'ambitious',
          },
          {
            id: 'm3b-coffee-truce',
            title: `Grab Coffee with ${rival?.name ?? 'Them'} & Find Common Ground`,
            description: 'Disarm the rivalry with honesty and turn tension into respect.',
            effects: { cash: -40, belonging: 8, career: 6, bondRole: 'rival', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm3b-ignore-drama',
            title: 'Stay Above the Politics & Focus on Craft',
            description: 'Keep your energy intact and let results compound.',
            effects: { energy: 10, career: 6 },
          },
        ],
      };

    case 4:
      return {
        month: 4,
        title: 'Sunday Park Afternoon',
        subtitle: 'Late April · The city in full bloom',
        sceneKey: 'travel',
        description: `Warm sunlight spills across ${player.city}. Everyone is outside on picnic blankets, street musicians are playing, and for the first time all year you feel zero rush.`,
        castRole: 'spark',
        castLine: `"Promise me you'll remember how today felt when autumn gets crazy."`,
        choices: [
          {
            id: 'm4b-golden-afternoon',
            title: `Spend the Whole Day with ${spark?.name ?? 'Your Circle'}`,
            description: 'Turn off notifications, wander galleries, and soak in the season.',
            effects: { cash: -140, energy: 18, belonging: 14, bondRole: 'spark', bondDelta: 1 },
            synergyTrait: 'creative',
          },
          {
            id: 'm4b-side-hustle',
            title: 'Take Your Laptop to a Park Café & Ship',
            description: 'Blend sunlight with a quick freelance sprint.',
            effects: { cash: 650, career: 8, energy: -6 },
            synergyTrack: 'tech',
          },
          {
            id: 'm4b-solo-explore',
            title: `Ride ${cfg.transitLine} to an Unexplored District`,
            description: 'Get wonderfully lost and discover a new favorite corner of town.',
            effects: { belonging: 12, energy: 10, cash: -60 },
            synergyTrait: 'adventurous',
          },
        ],
      };

    case 5:
      return {
        month: 5,
        title: 'Midnight Doubt',
        subtitle: 'Late May · Homesickness hits out of nowhere',
        sceneKey: 'reflection',
        description: `A photo of friends back home celebrating a birthday hits harder than expected. Even in a city as dazzling as ${player.city}, living abroad has quiet, heavy evenings.`,
        castRole: 'roommate',
        castLine: `"Month five always hits like that. Come sit on the balcony — I made tea."`,
        choices: [
          {
            id: 'm5b-call-family',
            title: 'Long Video Call Home & Early Sleep',
            description: 'Reconnect with your roots and wake up lighter.',
            effects: { energy: 18, belonging: 6 },
          },
          {
            id: 'm5b-pour-into-work',
            title: 'Channel the Restlessness Into Your Craft',
            description: 'Turn a lonely night into your sharpest piece of work yet.',
            effects: { career: 12, energy: -10 },
            synergyTrait: 'ambitious',
          },
          {
            id: 'm5b-late-noodles',
            title: `Late-Night Walk for ${profile.streetFood}`,
            description: 'Let the neon hum of the street remind you why you came here.',
            effects: { cash: -60, belonging: 12, energy: 8, bondRole: 'roommate', bondDelta: 1 },
          },
        ],
      };

    case 6:
      return {
        month: 6,
        title: 'Solstice Night Market',
        subtitle: 'Late June · Electric summer nights',
        sceneKey: 'creative',
        description: `The longest day of the year fades late and turns ${cfg.altNeighborhood} into a glowing street party. Designers, founders, and locals spill out onto the pavement.`,
        castRole: 'spark',
        castLine: `"Six months down, six to go. Make a reckless wish for the second half."`,
        choices: [
          {
            id: 'm6b-dance-late',
            title: 'Stay Out Until Dawn',
            description: 'Live the movie version of your twenties — zero regrets.',
            effects: { cash: -220, belonging: 16, energy: -10, bondRole: 'spark', bondDelta: 1 },
            synergyTrait: 'adventurous',
          },
          {
            id: 'm6b-popup-booth',
            title: 'Help a Local Friend Run a Pop-Up Booth',
            description: 'Meet half the neighborhood and pocket a share of the sales.',
            effects: { cash: 480, belonging: 12, energy: -8 },
            synergyTrait: 'outgoing',
          },
          {
            id: 'm6b-quiet-rooftop',
            title: 'Watch the Skyline from a Quiet Rooftop',
            description: 'Take stock of how far you’ve come since January.',
            effects: { energy: 14, belonging: 8, career: 4 },
          },
        ],
      };

    case 7:
      return {
        month: 7,
        title: 'Summer Opportunity',
        subtitle: 'Late July · Momentum while others coast',
        sceneKey: 'education',
        description: `With half the city on summer holiday, ${lead?.name ?? 'your lead'} asks if you want to represent the team at a regional summit next week.`,
        castRole: 'lead',
        castLine: `"It's short notice, ${player.name}, but the right people will be in that room."`,
        choices: [
          {
            id: 'm7b-speak-summit',
            title: 'Take the Mic & Speak at the Summit',
            description: 'High pressure, huge visibility across the city.',
            effects: { energy: -12 },
            riskChance: 66,
            riskTier: 'Bold Leap',
            successEffects: { career: 16, cash: 900, bondRole: 'lead', bondDelta: 1 },
            failEffects: { energy: -8, career: 4 },
            synergyTrait: 'outgoing',
          },
          {
            id: 'm7b-attend-quietly',
            title: 'Attend, Take Sharp Notes & Make 3 Key Allies',
            description: 'Steady growth without the stage-fright risk.',
            effects: { career: 9, belonging: 6, energy: -4 },
            synergyTrait: 'analytical',
          },
          {
            id: 'm7b-decline-rest',
            title: 'Pass Politely & Protect Your Summer',
            description: 'Keep your stamina high for the autumn sprint.',
            effects: { energy: 18, belonging: 6 },
          },
        ],
      };

    case 8:
      return {
        month: 8,
        title: 'After the Storm',
        subtitle: 'Late August · Picking up the pieces',
        sceneKey: 'family',
        description: `August heat breaks into a warm evening breeze. After the month's sudden curveball, you sit down with a clean notebook to reset your plan for autumn.`,
        castRole: 'roommate',
        castLine: `"You handled that way better than I did my first year here. Seriously."`,
        choices: [
          {
            id: 'm8b-tighten-belt',
            title: 'Trim Expenses & Rebuild Your Cash Buffer',
            description: 'Cook at home for two weeks and steady your runway.',
            effects: { cash: 600, energy: 8 },
            synergyTrait: 'cautious',
          },
          {
            id: 'm8b-grateful-dinner',
            title: `Treat ${roommate?.name ?? 'Your Circle'} to Thank Them`,
            description: 'Celebrate the people who showed up when it counted.',
            effects: { cash: -200, belonging: 14, energy: 10, bondRole: 'roommate', bondDelta: 1 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm8b-double-down',
            title: 'Use the Fire to Pitch a Bigger Autumn Role',
            description: 'Turn adversity into sharp focus.',
            effects: { career: 12, energy: -8 },
            synergyTrait: 'ambitious',
          },
        ],
      };

    case 9:
      return {
        month: 9,
        title: 'Word Travels Fast',
        subtitle: 'Late September · Doors start opening on their own',
        sceneKey: 'relationship',
        description: `After your autumn push, two invitations hit your phone on the same Friday night: a mentor dinner with ${lead?.name ?? 'your lead'} and a quiet riverside walk with ${spark?.name ?? 'someone close'}.`,
        castRole: 'spark',
        castLine: `"No pressure if work wins tonight — just know I'll be by the water until ten."`,
        choices: [
          {
            id: 'm9b-riverside',
            title: `Meet ${spark?.name ?? 'Them'} by the Water`,
            description: 'Choose the human moment over another work dinner.',
            effects: { belonging: 16, energy: 12, bondRole: 'spark', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm9b-mentor-dinner',
            title: `Join ${lead?.name ?? 'Your Lead'}’s Inner-Circle Dinner`,
            description: 'Hear the real insider plans for next year’s leadership.',
            effects: { cash: -120, career: 14, salaryDelta: 250, bondRole: 'lead', bondDelta: 1 },
            synergyTrait: 'ambitious',
          },
          {
            id: 'm9b-both',
            title: 'Pull Off Both in One Wild Night',
            description: 'Drop in for appetizers, then sprint across town before ten.',
            effects: { cash: -140, energy: -14, career: 8, belonging: 10, bondRole: 'spark', bondDelta: 1 },
            isWildcard: true,
          },
        ],
      };

    case 10:
      return {
        month: 10,
        title: 'Autumn Weekend Away',
        subtitle: 'Late October · Crisp air & long perspective',
        sceneKey: 'travel',
        description: `October foliage glows red and gold outside the city. With only two months left on your lease, every weekend feels precious.`,
        castRole: 'rival',
        castLine: `"Funny how we started as rivals in February. Grab a seat on the train — let's talk about what's next."`,
        choices: [
          {
            id: 'm10b-co-found-talk',
            title: `Brainstorm a 2028 Venture with ${rival?.name ?? 'Your Peer'}`,
            description: 'Two sharp operators comparing notes on what to build next.',
            effects: { career: 12, belonging: 8, bondRole: 'rival', bondDelta: 2 },
            synergyTrack: 'founder',
          },
          {
            id: 'm10b-solo-retreat',
            title: 'Take a Quiet Solo Day Trip to Clear Your Head',
            description: 'Step back from the noise and ask what you truly want in December.',
            effects: { cash: -160, energy: 22, belonging: 6 },
          },
          {
            id: 'm10b-save-sprint',
            title: 'Stay in Town & Stack One More Freelance Check',
            description: 'Build maximum financial freedom for December’s choice.',
            effects: { cash: 950, energy: -10, career: 6 },
          },
        ],
      };

    case 11:
      return {
        month: 11,
        title: 'The Quiet Before December',
        subtitle: 'Late November · Packing lists & unfinished conversations',
        sceneKey: 'reflection',
        description: `Fairy lights flicker on along ${cfg.neighborhood}. Whether you renew your lease or board a plane next month, there’s one conversation you don’t want to leave unsaid.`,
        castRole: 'spark',
        castLine: `"Whatever happens next month, I'm really glad you landed in ${player.city} this year."`,
        choices: [
          {
            id: 'm11b-say-everything',
            title: 'Say Everything You’ve Been Holding Back',
            description: 'Leave zero words unsaid before December arrives.',
            effects: { belonging: 16, energy: 10, bondRole: 'spark', bondDelta: 2 },
            synergyTrait: 'empathetic',
          },
          {
            id: 'm11b-farewell-tour',
            title: 'Hit Every Favorite Spot in One Epic Night',
            description: `From ${cfg.localSpot} to ${profile.streetFood} at 2 a.m.`,
            effects: { cash: -240, belonging: 14, energy: 6, bondRole: 'roommate', bondDelta: 1 },
            synergyTrait: 'adventurous',
          },
          {
            id: 'm11b-final-polish',
            title: 'Finish Your Year’s Portfolio & Financials',
            description: 'Walk into December with leverage and total clarity.',
            effects: { career: 12, cash: 500, energy: -4 },
            synergyTrait: 'analytical',
          },
        ],
      };

    case 12:
    default:
      return getMonthChapter(12, player, cast);
  }
}

/** What one matching strength or track is worth: better odds on a roll, or less effort on a sure thing. */
export const SYNERGY_ODDS_BONUS = 8;
export const SYNERGY_ENERGY_BONUS = 4;

export interface ChoiceSynergy {
  matches: number;
  oddsBonus: number;
  energyBonus: number;
}

export function getChoiceSynergy(
  choice: MonthlyChoice,
  player: Pick<OneYearPlayer, 'track' | 'traits'>,
): ChoiceSynergy {
  const matches =
    (choice.synergyTrack === player.track ? 1 : 0) +
    (choice.synergyTrait && player.traits.includes(choice.synergyTrait) ? 1 : 0);
  const isRoll = choice.riskChance !== undefined;
  return {
    matches,
    oddsBonus: isRoll ? matches * SYNERGY_ODDS_BONUS : 0,
    energyBonus: isRoll ? 0 : matches * SYNERGY_ENERGY_BONUS,
  };
}

export interface YearGoalProgress {
  goalLabel: string;
  stages: Array<{ title: string; hint: string; completed: boolean }>;
  completedCount: number;
  isComplete: boolean;
  nextHint: string;
}

export function evaluateYearGoal(
  player: OneYearPlayer,
  cast: LocalCastMember[],
  leapsWon: number,
): YearGoalProgress {
  const def = YEAR_GOALS.find((g) => g.id === player.goal) ?? YEAR_GOALS[0];
  const highBonds = cast.filter((c) => c.bond >= 4).length;
  const maxBond = cast.reduce((m, c) => Math.max(m, c.bond), 0);

  let stages: Array<{ title: string; hint: string; completed: boolean }>;

  switch (player.goal) {
    case 'breakthrough':
      stages = [
        { title: 'First Footing', hint: 'Reach Career 45+', completed: player.career >= 45 },
        { title: 'Real Leverage', hint: 'Reach Career 65+', completed: player.career >= 65 },
        { title: 'City Standout', hint: 'Reach Career 82+', completed: player.career >= 82 },
      ];
      break;
    case 'belonging':
      stages = [
        { title: 'Local Regular', hint: 'Reach Belonging 45+', completed: player.belonging >= 45 },
        { title: 'Close Circle', hint: 'Reach Bond 4+ with a local', completed: maxBond >= 4 },
        { title: 'True Home', hint: 'Belonging 75+ & 2 close bonds', completed: player.belonging >= 75 && highBonds >= 2 },
      ];
      break;
    case 'runway':
      stages = [
        { title: 'Positive Flow', hint: 'Hold $8,000+ cash', completed: player.cash >= 8000 },
        { title: 'Strong Cushion', hint: 'Hold $10,500+ cash', completed: player.cash >= 10500 },
        { title: 'Freedom Fund', hint: '$13,000+ cash & Energy 50+', completed: player.cash >= 13000 && player.energy >= 50 },
      ];
      break;
    case 'no-regrets':
    default:
      stages = [
        { title: 'First Swing', hint: 'Win 1 Timing Roll', completed: leapsWon >= 1 },
        { title: 'Bold Streak', hint: 'Win 2 Timing Rolls', completed: leapsWon >= 2 },
        { title: 'Unforgettable Year', hint: 'Win 3 Rolls & Belonging 65+', completed: leapsWon >= 3 && player.belonging >= 65 },
      ];
      break;
  }

  const completedCount = stages.filter((s) => s.completed).length;
  const next = stages.find((s) => !s.completed);

  return {
    goalLabel: def.label,
    stages,
    completedCount,
    isComplete: completedCount === stages.length,
    nextHint: next ? next.hint : 'Goal Fulfilled ✦',
  };
}

export function computeYearScore(player: OneYearPlayer, cast: LocalCastMember[]): number {
  const cashScore = Math.min(100, Math.max(0, Math.round((player.cash / 14000) * 100)));
  const bondAvg = (cast.reduce((s, c) => s + c.bond, 0) / (cast.length * 5)) * 100;
  return Math.round(
    player.career * 0.3 +
      player.belonging * 0.3 +
      player.energy * 0.15 +
      cashScore * 0.15 +
      bondAvg * 0.1,
  );
}

export function getYearEpithet(player: OneYearPlayer, endingChoiceId: string, score: number): string {
  if (endingChoiceId === 'm12-stay' && player.belonging >= 75) return `New Local of ${player.city}`;
  if (player.career >= 82) return `${player.city} Breakout`;
  if (player.cash >= 13000) return 'Self-Made Strategist';
  if (endingChoiceId === 'm12-next-city') return 'Global Horizon Chaser';
  if (score >= 78) return 'A Year Worth Remembering';
  if (score >= 58) return 'Seasoned by the City';
  return 'Survived the Storm';
}
