import type { Character } from '@/types/game';

interface AgingPortraitProps {
  character: Character;
}

type LifeStage = 'infant' | 'child' | 'teen' | 'adult' | 'elder';

function getLifeStage(age: number): LifeStage {
  if (age < 4) return 'infant';
  if (age < 13) return 'child';
  if (age < 21) return 'teen';
  if (age < 60) return 'adult';
  return 'elder';
}

const STAGE_RING: Record<LifeStage, { border: string; glow: string; bg: string; label: string }> = {
  infant: {
    border: 'border-sky-300/60',
    glow: 'shadow-[0_0_16px_rgba(125,211,252,0.28)]',
    bg: 'from-sky-900/70 to-indigo-950/90',
    label: 'Dawn',
  },
  child: {
    border: 'border-cyan-300/60',
    glow: 'shadow-[0_0_16px_rgba(103,232,249,0.25)]',
    bg: 'from-cyan-900/65 to-slate-950/90',
    label: 'Youth',
  },
  teen: {
    border: 'border-indigo-300/60',
    glow: 'shadow-[0_0_16px_rgba(165,180,252,0.28)]',
    bg: 'from-indigo-900/70 to-zinc-950/90',
    label: 'Coming of Age',
  },
  adult: {
    border: 'border-amber-400/60',
    glow: 'shadow-[0_0_18px_rgba(251,191,36,0.28)]',
    bg: 'from-amber-900/50 to-zinc-950/90',
    label: 'Prime',
  },
  elder: {
    border: 'border-orange-300/60',
    glow: 'shadow-[0_0_18px_rgba(253,186,116,0.3)]',
    bg: 'from-orange-950/70 to-stone-950/95',
    label: 'Twilight',
  },
};

const AgingPortrait: React.FC<AgingPortraitProps> = ({ character }) => {
  const stage = getLifeStage(character.age);
  const style = STAGE_RING[stage];
  const isCrisis = character.health === 0 || character.happiness === 0;
  const hairColor = stage === 'elder' ? '#e5e7eb' : '#18181b';
  const skinTone = '#f3d5b5';
  const accent = isCrisis ? '#f87171' : '#fbbf24';

  return (
    <div
      title={`${character.name} · Age ${character.age} (${style.label})`}
      className={`relative h-11 w-11 shrink-0 overflow-hidden border bg-gradient-to-b ${style.bg} ${
        isCrisis ? 'border-red-400/80 shadow-[0_0_16px_rgba(248,113,113,0.4)]' : `${style.border} ${style.glow}`
      }`}
    >
      <svg viewBox="0 0 48 48" className="h-full w-full">
        {/* Soft backlight */}
        <circle cx="24" cy="20" r="14" fill={accent} opacity="0.16" />

        {stage === 'infant' && (
          <g>
            {/* Swaddle */}
            <ellipse cx="24" cy="39" rx="12" ry="10" fill="#bae6fd" />
            <path d="M14,38 Q24,31 34,38" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
            {/* Head */}
            <circle cx="24" cy="22" r="8.5" fill={skinTone} />
            {/* Soft tuft */}
            <path d="M21,14 Q24,10 27,14" fill="none" stroke={hairColor} strokeWidth="2" strokeLinecap="round" />
            {/* Eyes */}
            <circle cx="21" cy="22.5" r="1.1" fill="#18181b" />
            <circle cx="27" cy="22.5" r="1.1" fill="#18181b" />
            <path d="M22.5,25.5 Q24,27 25.5,25.5" fill="none" stroke="#92400e" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}

        {stage === 'child' && (
          <g>
            {/* Shoulders & hoodie */}
            <path d="M10,48 Q12,34 24,34 Q36,34 38,48 Z" fill="#0284c7" />
            <rect x="21" y="30" width="6" height="6" rx="2" fill={skinTone} />
            {/* Head */}
            <circle cx="24" cy="22" r="8.5" fill={skinTone} />
            {/* Hair */}
            <path d="M15,21 Q16,11 24,11 Q32,11 33,21 Q30,16 24,16 Q18,16 15,21 Z" fill={hairColor} />
            {/* Eyes */}
            <circle cx="21" cy="22.5" r="1.15" fill="#18181b" />
            <circle cx="27" cy="22.5" r="1.15" fill="#18181b" />
            <path d="M22,26 Q24,28 26,26" fill="none" stroke="#92400e" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        )}

        {stage === 'teen' && (
          <g>
            {/* Jacket & collar */}
            <path d="M8,48 Q11,33 24,33 Q37,33 40,48 Z" fill="#312e81" />
            <path d="M19,33 L24,41 L29,33" fill="#e0e7ff" opacity="0.85" />
            <rect x="21" y="28" width="6" height="7" rx="2" fill={skinTone} />
            {/* Head */}
            <ellipse cx="24" cy="21" rx="8" ry="9" fill={skinTone} />
            {/* Styled hair */}
            <path
              d={
                character.gender === 'female'
                  ? 'M14,26 Q14,10 24,10 Q34,10 34,26 L32,31 Q30,17 24,15 Q18,17 16,31 Z'
                  : 'M15,20 Q16,10 24,10 Q33,10 33,20 Q29,14 23,15 Q18,15 15,20 Z'
              }
              fill={hairColor}
            />
            <circle cx="21.2" cy="21.5" r="1.1" fill="#18181b" />
            <circle cx="26.8" cy="21.5" r="1.1" fill="#18181b" />
            <path d="M22,25.5 Q24,26.8 26,25.5" fill="none" stroke="#78350f" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}

        {stage === 'adult' && (
          <g>
            {/* Coat / blazer */}
            <path d="M7,48 Q10,33 24,33 Q38,33 41,48 Z" fill="#27272a" />
            <path d="M18,33 L24,43 L30,33" fill="#fbbf24" opacity="0.25" />
            <rect x="21" y="28" width="6" height="7" rx="2" fill={skinTone} />
            {/* Head */}
            <ellipse cx="24" cy="20.5" rx="8" ry="9.2" fill={skinTone} />
            {/* Hair */}
            <path
              d={
                character.gender === 'female'
                  ? 'M14,27 Q14,9 24,9 Q34,9 34,27 L32,33 Q30,16 24,15 Q18,16 16,33 Z'
                  : 'M15.5,19 Q16,10 24,10 Q32,10 32.5,19 Q28,14.5 24,14.5 Q20,14.5 15.5,19 Z'
              }
              fill={hairColor}
            />
            {/* Subtle glasses if analytical */}
            {character.personality.includes('analytical') && (
              <g stroke="#fbbf24" strokeWidth="0.9" fill="none" opacity="0.85">
                <rect x="18.5" y="19.5" width="4.8" height="3.4" rx="0.8" />
                <rect x="24.7" y="19.5" width="4.8" height="3.4" rx="0.8" />
                <line x1="23.3" y1="21.2" x2="24.7" y2="21.2" />
              </g>
            )}
            <circle cx="21" cy="21.2" r="1.05" fill="#18181b" />
            <circle cx="27" cy="21.2" r="1.05" fill="#18181b" />
            <path d="M22,25.4 Q24,26.4 26,25.4" fill="none" stroke="#78350f" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}

        {stage === 'elder' && (
          <g>
            {/* Warm cardigan & scarf */}
            <path d="M7,48 Q10,33 24,33 Q38,33 41,48 Z" fill="#44403c" />
            <path d="M16,35 Q24,39 32,35 L31,41 Q24,44 17,41 Z" fill="#d97706" opacity="0.7" />
            <rect x="21" y="28" width="6" height="7" rx="2" fill={skinTone} />
            {/* Head */}
            <ellipse cx="24" cy="20.5" rx="8" ry="9" fill={skinTone} />
            {/* Silver hair */}
            <path
              d={
                character.gender === 'female'
                  ? 'M14,25 Q14,9 24,9 Q34,9 34,25 Q30,15 24,14.5 Q18,15 14,25 Z'
                  : 'M15.5,19 Q16,10 24,10 Q32,10 32.5,19 Q28,15 24,15 Q20,15 15.5,19 Z'
              }
              fill={hairColor}
            />
            {/* Warm glasses */}
            <g stroke="#e5e7eb" strokeWidth="0.85" fill="none" opacity="0.85">
              <circle cx="21" cy="21.2" r="2.3" />
              <circle cx="27" cy="21.2" r="2.3" />
              <line x1="23.3" y1="21.2" x2="24.7" y2="21.2" />
            </g>
            <circle cx="21" cy="21.2" r="0.95" fill="#18181b" />
            <circle cx="27" cy="21.2" r="0.95" fill="#18181b" />
            <path d="M22,25.5 Q24,27 26,25.5" fill="none" stroke="#78350f" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

export default AgingPortrait;
