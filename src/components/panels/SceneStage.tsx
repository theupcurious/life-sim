import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { StoryNode } from '@/types/game';
import { getCityProfile } from '@/data/cityProfiles';
import { CITY_VISTA_FILES, getCityVisualSignature } from '@/data/cityArtwork';
import AtmosphericCanvas from '@/components/visuals/AtmosphericCanvas';
import ScenePixelArt from './ScenePixelArt';

interface SceneStageProps {
  node: StoryNode;
  birthplace: string;
  location: string;
  isCrisis?: boolean;
  hideCaption?: boolean;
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

const SCENE_LUT_CLASS: Record<SceneArtworkKey, string> = {
  childhood: 'contrast-[1.14] saturate-[1.26] brightness-[0.98]',
  education: 'contrast-[1.15] saturate-[1.28] brightness-[0.96]',
  career: 'contrast-[1.06] saturate-[1.12] brightness-[0.97]',
  creative: 'contrast-[1.06] saturate-[1.14] brightness-[0.97]',
  relationship: 'contrast-[1.14] saturate-[1.24] brightness-[0.96]',
  family: 'contrast-[1.06] saturate-[1.12] brightness-[0.97]',
  travel: 'contrast-[1.06] saturate-[1.12] brightness-[0.98]',
  reflection: 'contrast-[1.15] saturate-[1.26] brightness-[0.95]',
};

const SUNLIT_SCENES = new Set<SceneArtworkKey>(['childhood', 'education', 'travel', 'reflection']);

const SceneStage: React.FC<SceneStageProps> = ({
  node,
  birthplace,
  location,
  isCrisis = false,
  hideCaption = false,
}) => {
  const artKey = resolveSceneArtwork(node);
  const activeCity = location || birthplace || 'Tokyo';
  const cityProfile = getCityProfile(activeCity);
  const citySig = getCityVisualSignature(activeCity);
  const establishing = isCityEstablishingNode(node, artKey);

  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});
  const [tilt, setTilt] = useState({ x: 0, y: 0, spotX: 50, spotY: 50, active: false });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const customCitySrc =
    establishing && activeCity in CITY_VISTA_FILES
      ? CITY_VISTA_FILES[activeCity as keyof typeof CITY_VISTA_FILES]
      : undefined;

  const cityCacheKey = `city:${activeCity}`;
  const useCityVista = Boolean(customCitySrc && !failedKeys[cityCacheKey]);
  const src = useCityVista && customCitySrc ? customCitySrc : `/scenes/${artKey}.jpg`;
  const cacheKey = useCityVista ? cityCacheKey : artKey;
  const bothFailed = Boolean(failedKeys[artKey]) && (!customCitySrc || Boolean(failedKeys[cityCacheKey]));

  if (bothFailed) {
    return <ScenePixelArt node={node} birthplace={birthplace} />;
  }

  const relocated = Boolean(location && birthplace && location !== birthplace);
  const isNightScene = isCrisis || node.age >= 28 || artKey === 'career';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({
      x: nx,
      y: ny,
      spotX: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
      spotY: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt((prev) => ({ ...prev, x: 0, y: 0, active: false }));
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group relative h-full w-full overflow-hidden bg-zinc-950 select-none"
    >
      {/* Parallax Painted Artwork Layer */}
      <div
        className="absolute -inset-3 transition-transform duration-500 ease-out will-change-transform"
        style={{
          transform: `translate3d(${-tilt.x * 8}px, ${-tilt.y * 5}px, 0) scale(1.04)`,
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${cacheKey}-${node.id}-${activeCity}`}
            initial={{ opacity: 0, scale: 1.07, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1.0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(2px)' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <img
              src={src}
              alt={`${useCityVista ? activeCity : artKey} scene`}
              onError={() => setFailedKeys((prev) => ({ ...prev, [cacheKey]: true }))}
              className={`scene-ken-burns h-full w-full object-cover object-center transition-all duration-700 ${
                isCrisis
                  ? 'saturate-[0.42] contrast-125 brightness-[0.7]'
                  : useCityVista
                    ? 'contrast-[1.06] saturate-[1.12] brightness-[0.98]'
                    : SCENE_LUT_CLASS[artKey]
              }`}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* City-specific Atmospheric Color & Rim Light Grade */}
      <div
        className="pointer-events-none absolute inset-0 mix-blend-screen transition-all duration-700"
        style={{
          opacity: isCrisis ? 0.14 : establishing ? 0.36 : 0.22,
          background: `radial-gradient(ellipse at 50% 92%, ${citySig.primaryGlow} 0%, transparent 65%), linear-gradient(180deg, ${citySig.secondaryGlow} 0%, transparent 55%)`,
        }}
      />

      {/* Dynamic Volumetric Sunbeam Bloom for Golden/Sunlit Scenes */}
      {!isCrisis && SUNLIT_SCENES.has(artKey) && !useCityVista && (
        <div
          className="sunbeam-pulse pointer-events-none absolute inset-0 mix-blend-screen"
          style={{
            background:
              'linear-gradient(122deg, rgba(254, 240, 138, 0.24) 0%, rgba(251, 191, 36, 0.08) 28%, transparent 56%, rgba(251, 146, 60, 0.14) 82%, transparent 100%)',
          }}
        />
      )}

      {/* Cinematic Scrim for Rich Depth & Crisp Floating HUD */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
          isCrisis
            ? 'from-red-950/55 via-black/15 to-black/88'
            : 'from-black/15 via-transparent to-black/78'
        }`}
      />

      {/* Top Optical Specular Hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.32) 50%, transparent 95%)',
        }}
      />

      {/* Real-time Canvas Micro-Atmosphere (Rain, Petals, Bokeh, Light Shafts) */}
      <div className="pointer-events-none absolute inset-0">
        <AtmosphericCanvas
          city={activeCity}
          weather={isCrisis ? 'crisis' : 'clear'}
          isNight={isNightScene}
          mode="stage"
          pointerOffset={{ x: tilt.x, y: tilt.y }}
        />
      </div>

      {/* Interactive Optical Specular Sheen following cursor */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: tilt.active ? 0.35 : 0,
          background: `radial-gradient(circle 220px at ${tilt.spotX}% ${tilt.spotY}%, rgba(255,255,255,0.22) 0%, transparent 70%)`,
          mixBlendMode: 'overlay',
        }}
      />

      {/* Cinematic Inner Frame & Subtle Letterbox Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 42px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.18)',
        }}
      />

      {/* Subtle Filmic Grain */}
      <div className="film-grain-overlay pointer-events-none absolute inset-0 opacity-[0.04]" />

      {/* Cinematic Lower Location & Era Caption */}
      {!hideCaption && (
      <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono-meta inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-zinc-950/60 backdrop-blur-xl px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-amber-100 shadow-[0_6px_18px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)]">
            <span
              className="h-1.5 w-1.5 rounded-full shadow-[0_0_8px_currentColor]"
              style={{
                backgroundColor: cityProfile.palette.neon,
                color: cityProfile.palette.neon,
              }}
            />
            {activeCity}
            {cityProfile.country !== activeCity && (
              <span className="hidden sm:inline text-zinc-400 font-normal">
                · {cityProfile.country}
              </span>
            )}
          </span>
          {relocated && (
            <span className="font-mono-meta hidden sm:inline rounded-full border border-cyan-400/35 bg-cyan-950/65 backdrop-blur-xl px-2.5 py-0.5 text-[9px] uppercase tracking-[0.16em] text-cyan-200 shadow-[0_6px_18px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(103,232,249,0.22)]">
              Relocated
            </span>
          )}
          <span className="font-mono-meta hidden md:inline rounded-full border border-white/15 bg-zinc-950/50 backdrop-blur-xl px-2.5 py-0.5 text-[9px] uppercase tracking-[0.18em] text-zinc-200 shadow-[0_6px_18px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)]">
            {node.category}
          </span>
        </div>
        <span className="font-mono-meta rounded-full border border-white/20 bg-zinc-950/60 backdrop-blur-xl px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-100 shadow-[0_6px_18px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)]">
          {node.year} · Age {node.age}
        </span>
      </div>
      )}
    </div>
  );
};

export default SceneStage;
