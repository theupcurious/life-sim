import { useId, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Character } from '@/types/game';

interface AgingPortraitProps {
  character: Character;
  size?: 'sm' | 'md' | 'lg';
}

type LifeStage = 'infant' | 'child' | 'teen' | 'adult' | 'elder';
type Gender = Character['gender'];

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

const SIZE_CLASSES: Record<NonNullable<AgingPortraitProps['size']>, string> = {
  sm: 'h-12 w-12 rounded-2xl',
  md: 'h-[60px] w-[60px] rounded-2xl',
  lg: 'h-[88px] w-[88px] rounded-2xl',
};

const GENDER_PORTRAIT_FILES: Record<Gender, Record<LifeStage, string>> = {
  male: {
    infant: '/portraits/infant.jpg',
    child: '/portraits/child.jpg',
    teen: '/portraits/teen.jpg',
    adult: '/portraits/adult.jpg',
    elder: '/portraits/elder.jpg',
  },
  female: {
    infant: '/portraits/infant.jpg',
    child: '/portraits/female-child.jpg',
    teen: '/portraits/female-adult.jpg',
    adult: '/portraits/female-adult.jpg',
    elder: '/portraits/female-adult.jpg',
  },
  nonbinary: {
    infant: '/portraits/infant.jpg',
    child: '/portraits/child.jpg',
    teen: '/portraits/teen.jpg',
    adult: '/portraits/adult.jpg',
    elder: '/portraits/elder.jpg',
  },
};

function resolvePortraitSrc(stage: LifeStage, gender: Gender): string {
  if (stage === 'infant') return '/portraits/infant.jpg';
  return GENDER_PORTRAIT_FILES[gender][stage];
}

function getPortraitGrade(stage: LifeStage, gender: Gender, isCrisis: boolean): string {
  if (isCrisis) return 'saturate-[0.55] contrast-[1.18] brightness-[0.85]';
  if (gender === 'female' && stage === 'teen') {
    return 'contrast-[1.08] saturate-[1.16] brightness-[1.03] hue-rotate-[-6deg]';
  }
  if (gender === 'female' && stage === 'elder') {
    return 'contrast-[1.06] saturate-[0.76] sepia-[0.18] brightness-[0.98]';
  }
  if (gender === 'nonbinary') {
    return 'contrast-[1.1] saturate-[1.18] brightness-[1.02]';
  }
  return 'contrast-[1.08] saturate-[1.14] brightness-[1.01]';
}

const STAGE_PALETTE: Record<
  LifeStage,
  { skyTop: string; skyBottom: string; rim: string; bokeh: string }
> = {
  infant: {
    skyTop: '#fde68a',
    skyBottom: '#93c5fd',
    rim: '#fef3c7',
    bokeh: '#ffffff',
  },
  child: {
    skyTop: '#bae6fd',
    skyBottom: '#fde68a',
    rim: '#fef08a',
    bokeh: '#fef9c3',
  },
  teen: {
    skyTop: '#1e1b4b',
    skyBottom: '#f59e0b',
    rim: '#fbbf24',
    bokeh: '#fcd34d',
  },
  adult: {
    skyTop: '#4338ca',
    skyBottom: '#fbbf24',
    rim: '#fde047',
    bokeh: '#fef08a',
  },
  elder: {
    skyTop: '#312e81',
    skyBottom: '#fb923c',
    rim: '#fed7aa',
    bokeh: '#fde68a',
  },
};

const IllustratedPortraitSvg: React.FC<{
  stage: LifeStage;
  gender: Gender;
  analytical: boolean;
}> = ({ stage, gender, analytical }) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `${uid}-bg`;
  const haloGradId = `${uid}-halo`;
  const skinGradId = `${uid}-skin`;
  const hairGradId = `${uid}-hair`;
  const irisGradId = `${uid}-iris`;

  const scene = STAGE_PALETTE[stage];
  const isElder = stage === 'elder';
  const hairMain = isElder ? '#e5e7eb' : gender === 'female' ? '#2c1d18' : '#231c1a';
  const hairHighlight = isElder ? '#ffffff' : '#6b4735';
  const eyeY = stage === 'child' ? 58 : 55;
  const faceRx = stage === 'child' ? 19.5 : 17.5;
  const faceRy = stage === 'child' ? 20.5 : 22;

  if (stage === 'infant') {
    return (
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <defs>
          <linearGradient id={bgGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={scene.skyTop} />
            <stop offset="100%" stopColor={scene.skyBottom} />
          </linearGradient>
          <linearGradient id={skinGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde1c9" />
            <stop offset="100%" stopColor="#eab996" />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#${bgGradId})`} />
        <ellipse cx="60" cy="102" rx="44" ry="30" fill="#f8fafc" />
        <path d="M22,95 Q60,72 98,95" fill="none" stroke="#bae6fd" strokeWidth="4" />
        <circle cx="60" cy="54" r="24" fill={`url(#${skinGradId})`} />
        <path d="M46,33 Q60,25 74,33" fill="none" stroke="#4a3326" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="47" cy="60" rx="5" ry="2.8" fill="#fca5a5" opacity="0.45" />
        <ellipse cx="73" cy="60" rx="5" ry="2.8" fill="#fca5a5" opacity="0.45" />
        <path d="M47,54 Q51,57 55,54" fill="none" stroke="#292524" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M65,54 Q69,57 73,54" fill="none" stroke="#292524" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M55,66 Q60,69.5 65,66" fill="none" stroke="#a16247" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="h-full w-full">
      <defs>
        <linearGradient id={bgGradId} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor={scene.skyTop} />
          <stop offset="100%" stopColor={scene.skyBottom} />
        </linearGradient>
        <radialGradient id={haloGradId} cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor={scene.rim} stopOpacity="0.55" />
          <stop offset="100%" stopColor={scene.rim} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={skinGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde4cf" />
          <stop offset="100%" stopColor="#ebb895" />
        </linearGradient>
        <linearGradient id={hairGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={hairHighlight} />
          <stop offset="42%" stopColor={hairMain} />
          <stop offset="100%" stopColor={isElder ? '#cbd5e1' : '#140f0d'} />
        </linearGradient>
        <radialGradient id={irisGradId} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#5c4033" />
          <stop offset="100%" stopColor="#1f1612" />
        </radialGradient>
      </defs>

      {/* Atmospheric Twilight / Golden-Hour Sky */}
      <rect width="120" height="120" fill={`url(#${bgGradId})`} />
      <circle cx="60" cy="54" r="52" fill={`url(#${haloGradId})`} />

      {/* Distant cityscape / tree silhouettes */}
      {stage === 'child' ? (
        <g opacity="0.24" fill="#065f46">
          <circle cx="14" cy="96" r="24" />
          <circle cx="106" cy="94" r="26" />
        </g>
      ) : (
        <g opacity="0.26" fill="#0f172a">
          <rect x="4" y="68" width="16" height="52" />
          <rect x="24" y="78" width="14" height="42" />
          <rect x="86" y="74" width="15" height="46" />
          <rect x="103" y="64" width="17" height="56" />
        </g>
      )}

      {/* Soft cinematic bokeh lights */}
      <circle cx="20" cy="34" r="7" fill={scene.bokeh} opacity="0.22" />
      <circle cx="98" cy="40" r="9" fill={scene.bokeh} opacity="0.24" />
      <circle cx="88" cy="78" r="5" fill={scene.bokeh} opacity="0.3" />
      <circle cx="24" cy="74" r="4" fill={scene.bokeh} opacity="0.25" />

      {/* Back hair layer (behind head & shoulders) */}
      {gender === 'female' && (
        <path
          d={
            stage === 'elder'
              ? 'M32,58 Q28,32 60,26 Q92,32 88,58 Q92,80 78,86 L42,86 Q28,80 32,58 Z'
              : 'M32,54 Q28,24 60,22 Q92,24 88,54 Q94,88 86,112 L34,112 Q26,88 32,54 Z'
          }
          fill={`url(#${hairGradId})`}
        />
      )}
      {gender === 'nonbinary' && (
        <path
          d="M34,54 Q32,26 60,24 Q88,26 86,54 Q88,78 78,84 L42,84 Q32,78 34,54 Z"
          fill={`url(#${hairGradId})`}
        />
      )}

      {/* Stage-specific attire */}
      {stage === 'child' && (
        <g>
          <path d="M18,120 Q24,84 60,84 Q96,84 102,120 Z" fill="#f3ead8" />
          <path d="M44,86 Q60,96 76,86" fill="none" stroke="#d6c7ae" strokeWidth="3.5" />
          <path d="M36,96 L32,120 M84,96 L88,120" stroke="#e2d5be" strokeWidth="2" />
        </g>
      )}
      {stage === 'teen' && (
        <g>
          <path d="M16,120 Q22,82 60,82 Q98,82 104,120 Z" fill="#1e293b" />
          <path d="M46,84 L60,114 L74,84 Z" fill="#cbd5e1" opacity="0.88" />
          <path d="M42,84 L50,104 M78,84 L70,104" stroke="#475569" strokeWidth="2.5" />
        </g>
      )}
      {stage === 'adult' && (
        <g>
          <path d="M14,120 Q20,82 60,82 Q100,82 106,120 Z" fill="#27272a" />
          {gender === 'female' ? (
            <>
              <path d="M45,83 L60,118 L75,83 Z" fill="#fef3c7" opacity="0.92" />
              <path d="M48,88 Q60,96 72,88" fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.7" />
            </>
          ) : (
            <path d="M47,82 L60,112 L73,82 Z" fill="#18181b" />
          )}
          <path d="M42,83 L50,110 M78,83 L70,110" stroke="#52525b" strokeWidth="2" />
        </g>
      )}
      {stage === 'elder' && (
        <g>
          <path d="M14,120 Q20,82 60,82 Q100,82 106,120 Z" fill="#57534e" />
          <path d="M45,84 L60,118 L75,84 Z" fill="#f5f5f4" />
          <path d="M36,88 Q60,102 84,88 L79,105 Q60,115 41,105 Z" fill="#d97706" opacity="0.88" />
        </g>
      )}

      {/* Neck & soft chin shadow */}
      <rect x="52" y="69" width="16" height="19" rx="7" fill={`url(#${skinGradId})`} />
      <ellipse cx="60" cy="75" rx="8.5" ry="4" fill="#c28b69" opacity="0.45" />

      {/* Ears */}
      <ellipse cx="42" cy="57" rx="3.2" ry="5.5" fill="#eab591" />
      <ellipse cx="78" cy="57" rx="3.2" ry="5.5" fill="#eab591" />

      {/* Head / Face */}
      <ellipse cx="60" cy="54" rx={faceRx} ry={faceRy} fill={`url(#${skinGradId})`} />

      {/* Warm cheek blush */}
      <ellipse cx="47" cy="61" rx="4.5" ry="2.2" fill="#f87171" opacity="0.22" />
      <ellipse cx="73" cy="61" rx="4.5" ry="2.2" fill="#f87171" opacity="0.22" />

      {/* Subtle elder wisdom lines */}
      {isElder && (
        <g stroke="#b07b5a" strokeWidth="0.9" fill="none" opacity="0.5">
          <path d="M44,58 Q41,59 42,61" />
          <path d="M76,58 Q79,59 78,61" />
          <path d="M51,42 Q60,40.5 69,42" />
        </g>
      )}

      {/* Eyes */}
      <g>
        <ellipse cx="51.5" cy={eyeY} rx="3.6" ry="3.8" fill="#ffffff" />
        <ellipse cx="68.5" cy={eyeY} rx="3.6" ry="3.8" fill="#ffffff" />
        <circle cx="51.8" cy={eyeY + 0.3} r="2.6" fill={`url(#${irisGradId})`} />
        <circle cx="68.2" cy={eyeY + 0.3} r="2.6" fill={`url(#${irisGradId})`} />
        <circle cx="52.6" cy={eyeY - 0.8} r="1" fill="#ffffff" />
        <circle cx="69" cy={eyeY - 0.8} r="1" fill="#ffffff" />
        {/* Upper lash line */}
        <path
          d={`M47.2,${eyeY - 1.5} Q51.5,${eyeY - 4.5} 55.8,${eyeY - 1.5}`}
          fill="none"
          stroke="#1c1917"
          strokeWidth={gender === 'female' ? '1.9' : '1.4'}
          strokeLinecap="round"
        />
        <path
          d={`M64.2,${eyeY - 1.5} Q68.5,${eyeY - 4.5} 72.8,${eyeY - 1.5}`}
          fill="none"
          stroke="#1c1917"
          strokeWidth={gender === 'female' ? '1.9' : '1.4'}
          strokeLinecap="round"
        />
        {/* Eyebrows */}
        <path
          d={`M47.5,${eyeY - 6.8} Q51.5,${eyeY - 8.5} 56,${eyeY - 7}`}
          fill="none"
          stroke={isElder ? '#9ca3af' : hairMain}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d={`M64,${eyeY - 7} Q68.5,${eyeY - 8.5} 72.5,${eyeY - 6.8}`}
          fill="none"
          stroke={isElder ? '#9ca3af' : hairMain}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* Nose & gentle smile */}
      <path d="M60,57 L59,62.5 L61,63" fill="none" stroke="#b98362" strokeWidth="1.1" strokeLinecap="round" />
      <path
        d="M54.5,67.5 Q60,70.5 65.5,67.5"
        fill="none"
        stroke={gender === 'female' ? '#b4534e' : '#9a6049'}
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Analytical / Elder glasses */}
      {(analytical || isElder) && (
        <g
          stroke={isElder ? '#e5e7eb' : '#fbbf24'}
          strokeWidth="1.3"
          fill="none"
          opacity="0.88"
        >
          <rect x="45.5" y={eyeY - 4.5} width="12" height="9" rx="3.2" />
          <rect x="62.5" y={eyeY - 4.5} width="12" height="9" rx="3.2" />
          <line x1="57.5" y1={eyeY - 0.5} x2="62.5" y2={eyeY - 0.5} />
        </g>
      )}

      {/* Front hair bangs & side framing */}
      {gender === 'female' && (
        <g>
          <path
            d="M37,54 Q36,27 60,25 Q84,27 83,54 Q78,39 67,38 Q62,48 54,48 Q45,42 42,54 Z"
            fill={`url(#${hairGradId})`}
          />
          <path
            d="M41,38 Q48,32 58,31 Q69,31 77,37"
            fill="none"
            stroke={scene.rim}
            strokeWidth="1.3"
            opacity="0.45"
            strokeLinecap="round"
          />
        </g>
      )}
      {gender === 'nonbinary' && (
        <g>
          <path
            d="M38,52 Q38,26 60,25 Q82,26 82,52 Q76,37 64,41 Q59,49 52,43 Q43,39 38,52 Z"
            fill={`url(#${hairGradId})`}
          />
          <path
            d="M42,35 Q58,28 76,35"
            fill="none"
            stroke={scene.rim}
            strokeWidth="1.2"
            opacity="0.42"
            strokeLinecap="round"
          />
        </g>
      )}
      {gender === 'male' && (
        <path
          d="M40,51 Q40,26 60,25 Q80,26 80,51 Q73,37 60,39 Q47,37 40,51 Z"
          fill={`url(#${hairGradId})`}
        />
      )}
    </svg>
  );
};

const AgingPortrait: React.FC<AgingPortraitProps> = ({ character, size = 'sm' }) => {
  const stage = getLifeStage(character.age);
  const style = STAGE_RING[stage];
  const isCrisis = character.health === 0 || character.happiness === 0;
  const analytical = character.personality.includes('analytical');

  const portraitSrc = resolvePortraitSrc(stage, character.gender);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(portraitSrc && failedSrc !== portraitSrc);

  return (
    <div
      title={`${character.name} · Age ${character.age} (${style.label})`}
      className={`relative shrink-0 overflow-hidden border bg-gradient-to-b transition-all duration-500 ${
        SIZE_CLASSES[size]
      } ${style.bg} ${
        isCrisis
          ? 'border-red-400/80 shadow-[0_0_18px_rgba(248,113,113,0.45)]'
          : `${style.border} ${style.glow}`
      }`}
    >
      {showImage && portraitSrc ? (
        <AnimatePresence mode="wait">
          <motion.img
            key={`${portraitSrc}-${stage}-${character.gender}`}
            src={portraitSrc}
            alt={`${character.name} (${style.label})`}
            initial={{ opacity: 0, scale: 1.08, filter: 'blur(3px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onError={() => setFailedSrc(portraitSrc)}
            className={`portrait-breathe h-full w-full object-cover object-top transition-all duration-700 ${getPortraitGrade(
              stage,
              character.gender,
              isCrisis,
            )}`}
          />
        </AnimatePresence>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${character.gender}-${stage}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className={`h-full w-full ${isCrisis ? 'saturate-75 contrast-110' : ''}`}
          >
            <IllustratedPortraitSvg
              stage={stage}
              gender={character.gender}
              analytical={analytical}
            />
          </motion.div>
        </AnimatePresence>
      )}

      {/* 2027 Optical inner rim, top specular sheen + crisis vignette */}
      <div
        className={`pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ${
          isCrisis
            ? 'bg-red-500/20 ring-red-400/60'
            : 'ring-white/25'
        }`}
        style={{
          background: isCrisis
            ? undefined
            : 'linear-gradient(155deg, rgba(255,255,255,0.22) 0%, transparent 38%, rgba(0,0,0,0.22) 100%)',
        }}
      />
    </div>
  );
};

export default AgingPortrait;
