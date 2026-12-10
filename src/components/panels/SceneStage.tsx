import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { StoryNode } from '@/types/game';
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
  const [failedKeys, setFailedKeys] = useState<Record<string, boolean>>({});
  const src = `/scenes/${artKey}.jpg`;
  const hasFailed = Boolean(failedKeys[artKey]);

  if (hasFailed) {
    return <ScenePixelArt node={node} birthplace={birthplace} />;
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-zinc-950 select-none">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${artKey}-${node.id}`}
          initial={{ opacity: 0, scale: 1.07 }}
          animate={{ opacity: 1, scale: 1.0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <img
            src={src}
            alt={`${artKey} scene in ${location || birthplace}`}
            onError={() => setFailedKeys((prev) => ({ ...prev, [artKey]: true }))}
            className={`scene-ken-burns h-full w-full object-cover object-center ${
              isCrisis ? 'saturate-50 contrast-110 brightness-75' : 'brightness-95'
            }`}
          />
        </motion.div>
      </AnimatePresence>

      {/* Atmospheric color grade + cinematic vignette */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${
          isCrisis ? 'from-red-950/45 via-transparent to-black/85' : SCENE_ATMOSPHERE[artKey]
        }`}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 36px rgba(0,0,0,0.65)',
        }}
      />

      {/* Cinematic lower-left location & era caption */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="border border-white/20 bg-black/55 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.22em] text-amber-300">
            {location || birthplace}
          </span>
          <span className="hidden sm:inline border border-white/15 bg-black/45 backdrop-blur-md px-2 py-0.5 text-[9px] uppercase tracking-[0.2em] text-zinc-300">
            {node.category}
          </span>
        </div>
        <span className="border border-white/15 bg-black/55 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.22em] text-zinc-200">
          {node.year} · Age {node.age}
        </span>
      </div>
    </div>
  );
};

export default SceneStage;
