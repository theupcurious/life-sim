import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { StoryNode } from '@/types/game';
import { getCityProfile } from '@/data/cityProfiles';
import CitySkyline from './CitySkyline';
import ScenePixelArt from './ScenePixelArt';

interface SceneStageProps {
  node: StoryNode;
  birthplace: string;
  location: string;
  isCrisis?: boolean;
}

type SceneArtworkKey =
  | 'childhood'
  | 'education'
  | 'career'
  | 'creative'
  | 'relationship'
  | 'family'
  | 'travel'
  | 'reflection';

// Populate with '/scenes/city-<slug>.jpg' once custom painted city vistas exist on disk.
const CITY_SCENE_FILES: Partial<Record<string, string>> = {};

function resolveSceneArtwork(node: StoryNode): SceneArtworkKey {
  const id = node.id.toLowerCase();
  const cat = node.category;
  const age = node.age ?? 0;

  if (node.type === 'end' || id.includes('death') || id.includes('retire') || id.includes('legacy') || id.includes('second-act') || age >= 65) {
    return 'reflection';
  }
  if (node.type === 'start' || id.includes('childhood') || cat === 'childhood' || age < 14) {
    return 'childhood';
  }
  if (id.includes('travel') || id.includes('global') || id.includes('abroad') || id.includes('move') || id.includes('relocat')) {
    return 'travel';
  }
  if (id.includes('creative') || id.includes('art') || id.includes('music') || id.includes('studio') || id.includes('write')) {
    return 'creative';
  }
  if (id.includes('family') || id.includes('parent') || id.includes('home') || cat === 'health') {
    return 'family';
  }
  if (cat === 'relationship' || id.includes('relationship') || id.includes('love') || id.includes('partner')) {
    return 'relationship';
  }
  if (cat === 'education' || id.includes('education') || id.includes('university') || id.includes('school')) {
    return 'education';
  }
  if (cat === 'career' || id.includes('career') || id.includes('corporate') || id.includes('entrepreneur') || id.includes('work')) {
    return 'career';
  }
  if (age >= 50) return 'reflection';
  if (age >= 24) return 'career';
  return 'education';
}

function isCityEstablishingNode(node: StoryNode, artKey: SceneArtworkKey): boolean {
  return (
    node.type === 'start' ||
    node.type === 'milestone' ||
    node.type === 'end' ||
    artKey === 'travel'
  );
}

const SCENE_ATMOSPHERE: Record<SceneArtworkKey, string> = {
  childhood: 'from-amber-300/10 via-transparent to-black/75',
  education: 'from-amber-400/10 via-transparent to-black/75',
  career: 'from-indigo-400/10 via-transparent to-black/80',
  creative: 'from-fuchsia-400/10 via-transparent to-black/75',
  relationship: 'from-rose-400/15 via-transparent to-black/75',
  family: 'from-orange-300/15 via-transparent to-black/75',
  travel: 'from-cyan-400/15 via-transparent to-black/75',
  reflection: 'from-amber-400/15 via-transparent to-black/80',
};

const SceneStage: React.FC<SceneStageProps> = ({
  node,
  birthplace,
  location,
  isCrisis = false,
}) => {
  const artKey = resolveSceneArtwork(node);
  const activeCity = location || birthplace || 'Tokyo';
  const cityProfile = getCityProfile(activeCity);
  const establishing = isCityEstablishingNode(node, artKey);
  const customCitySrc = establishing ? CITY_SCENE_FILES[activeCity] : undefined;
  const src = customCitySrc ?? `/scenes/${artKey}.jpg`;

  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});
  const cacheKey = customCitySrc ? `city:${activeCity}` : artKey;
  const hasFailed = Boolean(failedKeys[cacheKey]);

  if (hasFailed) {
    return <ScenePixelArt node={node} birthplace={birthplace} />;
  }

  const relocated = Boolean(location && birthplace && location !== birthplace);
  const citySlug = activeCity.toLowerCase().replace(/\s+/g, '-');
  const showNightWindows = !isCrisis && (node.age >= 18 || establishing);

  return (
    <div className="relative h-full w-full overflow-hidden bg-zinc-950 select-none">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${cacheKey}-${node.id}-${activeCity}`}
          initial={{ opacity: 0, scale: 1.07 }}
          animate={{ opacity: 1, scale: 1.0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <img
            src={src}
            alt={`${establishing ? activeCity : artKey} scene`}
            onError={() => setFailedKeys((prev) => ({ ...prev, [cacheKey]: true }))}
            className={`scene-ken-burns h-full w-full object-cover object-center ${
              isCrisis ? 'saturate-50 contrast-110 brightness-75' : 'brightness-95'
            }`}
          />
        </motion.div>
      </AnimatePresence>

      {/* City-specific atmospheric sky & neon rim grading */}
      <div
        className="pointer-events-none absolute inset-0 mix-blend-screen transition-all duration-700"
        style={{
          opacity: isCrisis ? 0.12 : establishing ? 0.34 : 0.18,
          background: `radial-gradient(ellipse at 50% 88%, ${cityProfile.palette.neon}44 0%, transparent 65%), linear-gradient(180deg, ${cityProfile.palette.skyTop}66 0%, transparent 55%)`,
        }}
      />

      {/* Base category color grade */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
          isCrisis ? 'from-red-950/45 via-transparent to-black/85' : SCENE_ATMOSPHERE[artKey]
        }`}
      />

      {/* City-specific architectural skyline layer */}
      {!customCitySrc && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-700"
          style={{
            height: establishing ? '68%' : '38%',
            opacity: establishing ? (isCrisis ? 0.45 : 0.72) : 0.24,
          }}
        >
          <svg
            viewBox="0 0 96 54"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
          >
            <defs>
              <pattern
                id="stage-night-windows"
                width="4"
                height="5"
                patternUnits="userSpaceOnUse"
              >
                <rect x="0.8" y="1" width="1.1" height="1.3" fill="#fde68a" opacity="0.6" />
                <rect x="2.4" y="2.8" width="0.9" height="1.1" fill={cityProfile.palette.neon} opacity="0.45" />
              </pattern>
            </defs>
            <CitySkyline
              city={activeCity}
              foregroundColor={cityProfile.palette.skylineDark}
              backgroundColor={cityProfile.palette.skylineLight}
              isNight={showNightWindows}
              windowsPatternId="stage-night-windows"
              maskIdSuffix={`stage-${citySlug}`}
            />
            <rect x="0" y="45.8" width="96" height="9" fill="#060609" />
          </svg>
        </div>
      )}

      {/* Cinematic inner vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 38px rgba(0,0,0,0.68)',
        }}
      />

      {/* Cinematic lower location & era caption */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono-meta inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/60 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: cityProfile.palette.neon }}
            />
            {activeCity}
            <span className="hidden sm:inline text-zinc-400 font-normal">
              · {cityProfile.country}
            </span>
          </span>
          {relocated && (
            <span className="font-mono-meta hidden sm:inline rounded-lg border border-cyan-400/35 bg-cyan-950/65 backdrop-blur-md px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] text-cyan-300">
              Relocated
            </span>
          )}
          <span className="font-mono-meta hidden md:inline rounded-lg border border-white/15 bg-black/50 backdrop-blur-md px-2 py-0.5 text-[9px] uppercase tracking-[0.18em] text-zinc-300">
            {node.category}
          </span>
        </div>
        <span className="font-mono-meta rounded-lg border border-white/15 bg-black/60 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-200">
          {node.year} · Age {node.age}
        </span>
      </div>
    </div>
  );
};

export default SceneStage;
