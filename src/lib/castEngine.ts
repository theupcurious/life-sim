import type { Character, Choice, StoryNode } from '@/types/game';

export type CastRole = 'friend' | 'mentor' | 'partner' | 'rival';
export type CastStatus = 'unmet' | 'close' | 'strained' | 'estranged' | 'passed';

export type CastMember = {
  id: string;
  name: string;
  role: CastRole;
  roleLabel: string;
  city: string;
  metAge: number;
  bond: number; // 0..5
  status: CastStatus;
  bio: string;
  lastMoment?: string;
  avatarHue: string;
};

type CityCastPool = {
  friend: string[];
  mentor: string[];
  partner: string[];
  rival: string[];
};

const CITY_CAST_NAMES: Record<string, CityCastPool> = {
  Tokyo: {
    friend: ['Ren Sato', 'Yuna Takahashi', 'Haruki Mori'],
    mentor: ['Prof. Kenjiro Ito', 'Master Fumiko Aoki'],
    partner: ['Aoi Nishimura', 'Takumi Hoshino', 'Kana Fujita'],
    rival: ['Daichi Kuroda', 'Rei Taniguchi'],
  },
  Seoul: {
    friend: ['Minho Park', 'Jisoo Han', 'Taeyang Cho'],
    mentor: ['Prof. Eunji Kang', 'Director Sanghoon Yoon'],
    partner: ['Seoyeon Lim', 'Dojun Shin', 'Nari Jung'],
    rival: ['Hyunjin Baek', 'Sora Kwon'],
  },
  London: {
    friend: ['Callum Wright', 'Priya Shah', 'Imogen Clarke'],
    mentor: ['Prof. Alistair Finch', 'Dame Harriet Brooks'],
    partner: ['Theo Bennett', 'Eleanor Vance', 'Zara Mensah'],
    rival: ['Sebastian Cross', 'Freya Aldridge'],
  },
  Beijing: {
    friend: ['Lin Hao', 'Zhiyu Chen', 'Mingxuan Zhao'],
    mentor: ['Prof. Wenbo Shen', 'Teacher Xiulan Gu'],
    partner: ['Yating Zhou', 'Jingyi Xu', 'Haoran Sun'],
    rival: ['Zhehan Ma', 'Qianwen Liu'],
  },
  Shanghai: {
    friend: ['Jiaqi Wu', 'Siyuan Lu', 'Keira Tang'],
    mentor: ['Director Cheng Ye', 'Editor Meiling He'],
    partner: ['Zihan Pan', 'Clara Song', 'Yichen Ding'],
    rival: ['Vesper Jin', 'Raymond Gao'],
  },
  'New York': {
    friend: ['Samir Patel', 'Nora Callahan', 'Devon Brooks'],
    mentor: ['Prof. Miriam Adler', 'Arthur Vance'],
    partner: ['Elena Morales', 'Julian Mercer', 'Maya Lin'],
    rival: ['Victor Sterling', 'Sloane Becker'],
  },
  'San Francisco': {
    friend: ['Theo Ramirez', 'Priya Nair', 'Miles Chen'],
    mentor: ['Dr. Evelyn Cho', 'Marcus Hale'],
    partner: ['Clara Reyes', 'Noah Sato', 'Iris Park'],
    rival: ['Kieran Voss', 'Tessa Lindqvist'],
  },
  Toronto: {
    friend: ['Liam O’Connor', 'Amara Okafor', 'Chloe Gagnon'],
    mentor: ['Prof. Nadia Mansour', 'Dr. Thomas Reid'],
    partner: ['Hannah Kwon', 'Lucas Tremblay', 'Sadia Ahmed'],
    rival: ['Gavin Mercer', 'Camille Laurent'],
  },
  Singapore: {
    friend: ['Wei Jie Tan', 'Ananya Nair', 'Zack Lim'],
    mentor: ['Dr. Desmond Koh', 'Madam Mei Fong'],
    partner: ['Jia Hui Ong', 'Rohan Pillai', 'Tricia Teo'],
    rival: ['Kenneth Chua', 'Natalie Goh'],
  },
};

const DEFAULT_POOL: CityCastPool = {
  friend: ['Rowan Ellis', 'Mina Park', 'Theo Cruz'],
  mentor: ['Prof. Claire Reed', 'Master Julian Ward'],
  partner: ['Sora Bennett', 'Lucas Hayes', 'Nadia Kim'],
  rival: ['Devon Cross', 'Elena Vance'],
};

const clampBond = (value: number) => Math.max(0, Math.min(5, value));

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickName(pool: string[], seed: number, excludedFirstNames: Set<string>): string {
  if (pool.length === 0) return 'Alex';
  const unsignedSeed = seed >>> 0;
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(unsignedSeed + i) % pool.length];
    if (!candidate) continue;
    const first = candidate.split(' ')[0].toLowerCase();
    if (!excludedFirstNames.has(first)) {
      excludedFirstNames.add(first);
      return candidate;
    }
  }
  return pool[0];
}

export function generateInitialCast(character: Character): CastMember[] {
  const pool = CITY_CAST_NAMES[character.birthplace] ?? DEFAULT_POOL;
  const seed = hashString(`${character.name}:${character.birthplace}:${character.birthYear}`);
  const excluded = new Set<string>([
    (character.name || '').trim().split(' ')[0]?.toLowerCase() ?? '',
  ]);

  const friendName = pickName(pool.friend, seed, excluded);
  const mentorName = pickName(pool.mentor, seed >>> 3, excluded);
  const partnerName = pickName(pool.partner, seed >>> 6, excluded);
  const rivalName = pickName(pool.rival, seed >>> 9, excluded);

  const city = character.birthplace || 'Home';

  return [
    {
      id: 'cast-friend',
      name: friendName,
      role: 'friend',
      roleLabel: 'Childhood Friend',
      city,
      metAge: 6,
      bond: 3,
      status: character.age >= 6 ? 'close' : 'unmet',
      bio: `Grew up just two streets away in ${city}, forever trading secrets on dusk walks home.`,
      lastMoment: character.age >= 6 ? `Shared a summer afternoon wandering ${city}.` : undefined,
      avatarHue: 'from-cyan-500/35 to-sky-700/40 border-cyan-400/50 text-cyan-200',
    },
    {
      id: 'cast-mentor',
      name: mentorName,
      role: 'mentor',
      roleLabel: 'Early Mentor',
      city,
      metAge: 16,
      bond: 2,
      status: character.age >= 16 ? 'close' : 'unmet',
      bio: `An exacting teacher in ${city} who notices sparks most people overlook.`,
      lastMoment: character.age >= 16 ? 'Left an annotated book on your desk.' : undefined,
      avatarHue: 'from-amber-500/35 to-orange-700/40 border-amber-400/50 text-amber-200',
    },
    {
      id: 'cast-partner',
      name: partnerName,
      role: 'partner',
      roleLabel: 'Kindred Spirit',
      city,
      metAge: 23,
      bond: 2,
      status: character.age >= 23 ? 'close' : 'unmet',
      bio: 'Someone whose rhythm challenges yours — steady, perceptive, and impossible to ignore.',
      lastMoment: character.age >= 23 ? 'Talked until the streetlamps flickered off.' : undefined,
      avatarHue: 'from-rose-500/35 to-pink-700/40 border-rose-400/50 text-rose-200',
    },
    {
      id: 'cast-rival',
      name: rivalName,
      role: 'rival',
      roleLabel: 'Sharp Rival',
      city,
      metAge: 25,
      bond: 1,
      status: character.age >= 25 ? 'strained' : 'unmet',
      bio: 'Always one step ahead on the same ladder — equal parts irritation and fuel.',
      lastMoment: character.age >= 25 ? 'Traded pointed smiles across a crowded room.' : undefined,
      avatarHue: 'from-indigo-500/35 to-violet-700/40 border-indigo-400/50 text-indigo-200',
    },
  ];
}

function statusFromBond(bond: number, prev: CastStatus): CastStatus {
  if (prev === 'passed') return 'passed';
  if (bond >= 3) return 'close';
  if (bond >= 1) return 'strained';
  return 'estranged';
}

export function updateCastForStep(
  cast: CastMember[],
  node: StoryNode,
  choice: Choice | null,
  nextAge: number,
  newCharacter: Character,
): CastMember[] {
  const blob = choice
    ? `${choice.id} ${choice.text} ${choice.description ?? ''}`.toLowerCase()
    : `${node.id} ${node.title ?? ''} ${node.category}`.toLowerCase();

  const relocated = Boolean(choice?.effects.location && choice.effects.location !== node.category);
  const newCity = choice?.effects.location || newCharacter.location;

  return cast.map((member) => {
    const updated = { ...member };

    // Activate newly met characters when age reaches metAge
    if (updated.status === 'unmet' && nextAge >= updated.metAge) {
      updated.status = updated.role === 'rival' ? 'strained' : 'close';
      updated.city = newCharacter.location || updated.city;
      if (updated.role === 'friend') {
        updated.lastMoment = `Became inseparable companions in ${updated.city} at age ${updated.metAge}.`;
      } else if (updated.role === 'mentor') {
        updated.lastMoment = `Pulled you aside after class with a challenge that lingered for years.`;
      } else if (updated.role === 'partner') {
        updated.lastMoment = `A chance conversation in ${updated.city} stretched effortlessly past midnight.`;
      } else {
        updated.lastMoment = `Crossed paths on the same ambitious track — neither of you blinked.`;
      }
      return updated;
    }

    if (updated.status === 'unmet') {
      return updated;
    }

    // Mentor passes away in twilight years
    if (updated.role === 'mentor' && nextAge >= 74 && updated.status !== 'passed') {
      updated.status = 'passed';
      updated.lastMoment = `Passed quietly at ${nextAge - 1}. You still keep their advice close.`;
      return updated;
    }

    if (updated.status === 'passed') {
      return updated;
    }

    if (!choice) {
      return updated;
    }

    // Choice-based bond shifts
    if (updated.role === 'friend') {
      if (/travel|abroad|relocate|global|move/.test(blob) || (relocated && newCity !== updated.city)) {
        updated.bond = clampBond(updated.bond - 1);
        updated.lastMoment = `Postcards and late calls across time zones replaced easy coffee mornings.`;
      } else if (/art|creative|community|home|stay|quiet|friend|social/.test(blob) || node.category === 'childhood') {
        updated.bond = clampBond(updated.bond + 1);
        updated.lastMoment = `Showed up without being asked when the season turned hectic.`;
      }
    }

    if (updated.role === 'mentor') {
      if (/university|study|research|mentor|craft|stable|public|art/.test(blob) || node.category === 'education') {
        updated.bond = clampBond(updated.bond + 1);
        updated.lastMoment = `Opened a quiet door when your name came up in the right room.`;
      } else if (/quit|rebel|burnout/.test(blob)) {
        updated.bond = clampBond(updated.bond - 1);
        updated.lastMoment = `Questioned your sudden detour, though a quiet respect remained.`;
      }
    }

    if (updated.role === 'partner') {
      if (node.category === 'relationship' || /love|family|marry|parent|adopt|home|together|partner/.test(blob)) {
        updated.bond = clampBond(updated.bond + 1);
        updated.lastMoment = `Chose the same horizon — building a life out of ordinary evenings.`;
      } else if (/corporate|founder|startup|climb|solo|work|overtime/.test(blob) && (choice.effects.happiness ?? 0) < 0) {
        updated.bond = clampBond(updated.bond - 1);
        updated.lastMoment = `Another dinner went cold while work claimed the evening.`;
      }
    }

    if (updated.role === 'rival') {
      if (/corporate|founder|startup|climb|compete|venture|ambitious/.test(blob) || node.category === 'career') {
        updated.bond = clampBond(updated.bond + 1);
        updated.lastMoment = `Pushed your standards higher — unspoken respect beneath the rivalry.`;
      } else if (/retire|rest|quiet|peace/.test(blob)) {
        updated.lastMoment = `Faded into old industry gossip while you stepped off the race.`;
      }
    }

    updated.status = statusFromBond(updated.bond, updated.status);
    return updated;
  });
}

export function getCastRiskModifier(
  cast: CastMember[],
  choice: Choice,
  node: StoryNode,
): { label: string; delta: number } | null {
  const blob = `${choice.id} ${choice.text} ${choice.description ?? ''}`.toLowerCase();
  const active = cast.filter((m) => m.status !== 'unmet' && m.status !== 'passed' && m.status !== 'estranged');

  const mentor = active.find((m) => m.role === 'mentor' && m.bond >= 3);
  if (mentor && (node.category === 'education' || node.category === 'career' || /university|study|career|craft|venture|research/.test(blob))) {
    return { label: `Mentor ${mentor.name.split(' ').slice(-1)[0]}`, delta: 8 };
  }

  const partner = active.find((m) => m.role === 'partner' && m.bond >= 3);
  if (partner && (node.category === 'relationship' || /family|home|love|relocate|startup|leap/.test(blob))) {
    return { label: `${partner.name.split(' ')[0]}'s backing`, delta: 8 };
  }

  const friend = active.find((m) => m.role === 'friend' && m.bond >= 4);
  if (friend && (/creative|art|travel|solo|freedom/.test(blob) || node.category === 'random')) {
    return { label: `Friend ${friend.name.split(' ')[0]}`, delta: 7 };
  }

  const rival = active.find((m) => m.role === 'rival' && m.bond >= 3);
  if (rival && /climb|founder|startup|compete|pitch|corporate/.test(blob)) {
    return { label: `Sharp edge vs. ${rival.name.split(' ')[0]}`, delta: 6 };
  }

  return null;
}

export function getCastNarrativeNote(cast: CastMember[], node: StoryNode): string | null {
  const active = cast.filter((m) => m.status !== 'unmet');
  if (active.length === 0) return null;

  let priority: CastMember | undefined;
  if (node.category === 'education') {
    priority = active.find((m) => m.role === 'mentor') ?? active.find((m) => m.role === 'friend');
  } else if (node.category === 'career') {
    priority = active.find((m) => m.role === 'rival') ?? active.find((m) => m.role === 'mentor');
  } else if (node.category === 'relationship') {
    priority = active.find((m) => m.role === 'partner') ?? active.find((m) => m.role === 'friend');
  } else {
    priority = [...active].sort((a, b) => b.bond - a.bond)[0];
  }

  if (!priority || !priority.lastMoment) return null;
  return `${priority.name} (${priority.roleLabel}): ${priority.lastMoment}`;
}

export function getClosestCastMember(cast: CastMember[]): CastMember | null {
  const met = cast.filter((m) => m.status !== 'unmet');
  if (met.length === 0) return null;
  return [...met].sort((a, b) => b.bond - a.bond)[0];
}
