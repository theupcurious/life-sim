import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, BookMarked, Volume2, VolumeX, Music, Trash2, X, Sparkles } from 'lucide-react';
import useGameStore from '@/store/gameStore';
import { prettifyTraceToken } from '@/lib/lifeSummary';
import { sfx } from '@/lib/sound';

interface TitleScreenProps {
  onStart: () => void;
}

const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  const [showArchive, setShowArchive] = useState(false);
  const {
    hasSavedRun,
    resumeSavedGame,
    archivedLives,
    deleteArchivedLife,
    soundEnabled,
    toggleSound,
    musicEnabled,
    toggleMusic,
  } = useGameStore();

  const handleStart = () => {
    sfx.choice();
    onStart();
  };

  const handleResume = () => {
    sfx.choice();
    resumeSavedGame();
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-transparent">
      {/* Top utility bar */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        {archivedLives.length > 0 && (
          <button
            onClick={() => {
              sfx.click();
              setShowArchive(true);
            }}
            className="inline-flex items-center gap-2 border border-white/15 bg-black/60 backdrop-blur-md px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-zinc-300 hover:border-amber-400/60 hover:text-amber-300 transition-all"
          >
            <BookMarked className="h-3.5 w-3.5 text-amber-400" />
            <span>Lives ({archivedLives.length})</span>
          </button>
        )}
        <button
          onClick={toggleMusic}
          aria-label={musicEnabled ? 'Mute background music' : 'Enable background music'}
          title={musicEnabled ? 'Music On (Horizon)' : 'Music Off'}
          className={`inline-flex items-center gap-1.5 border bg-black/60 backdrop-blur-md px-2.5 py-2 text-[11px] uppercase tracking-[0.18em] transition-all ${
            musicEnabled
              ? 'border-amber-400/40 text-amber-300 hover:border-amber-400'
              : 'border-white/15 text-zinc-500 hover:border-amber-400/60 hover:text-amber-300'
          }`}
        >
          <Music className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{musicEnabled ? 'Music' : 'Muted'}</span>
        </button>
        <button
          onClick={() => {
            toggleSound();
          }}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          title={soundEnabled ? 'SFX On' : 'SFX Muted'}
          className="inline-flex items-center justify-center border border-white/15 bg-black/60 backdrop-blur-md p-2 text-zinc-400 hover:border-amber-400/60 hover:text-amber-300 transition-all"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Centering wrapper */}
      <div className="relative z-10 flex min-h-full flex-col items-center justify-center px-6 py-8 sm:py-12 [padding-top:calc(env(safe-area-inset-top,0px)+2rem)] [padding-bottom:calc(env(safe-area-inset-bottom,0px)+2rem)]">
        {/* Main content card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-lg mx-auto"
        >
          {/* Upcurious eyebrow */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="text-center text-xs uppercase tracking-[0.35em] text-zinc-500 mb-8"
          >
            Upcurious Presents
          </motion.p>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="text-center mb-3"
          >
            <h1
              className="leading-none tracking-tight select-none"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(72px, 14vw, 120px)',
                fontWeight: 900,
              }}
            >
              <span style={{ color: '#fbbf24' }}>IF</span>
            </h1>
          </motion.div>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-center text-zinc-400 text-xs uppercase tracking-[0.3em] mb-10"
          >
            A Life Simulation
          </motion.p>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.6 }}
            className="glass-panel mb-8"
          >
            <div className="px-6 py-5 border-b border-white/10">
              <p className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 mb-3">
                How to Play
              </p>
              <ol className="space-y-2.5">
                {[
                  'Create a character and choose one of 7 global cities',
                  'Make pivotal decisions whose consequences ripple across decades',
                  'When life ends, rewind to any visited node to explore alternate timelines',
                ].map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-zinc-300">
                    <span style={{ color: '#fbbf24' }} className="shrink-0 font-mono text-xs mt-0.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-between px-6 py-3 text-[10px] uppercase tracking-[0.22em] text-zinc-500">
              <span>Keys: 1–4 Choose · Space / Enter Advance</span>
              <span>{archivedLives.length} Archived</span>
            </div>
          </motion.div>

          {/* CTAs */}
          <div className="space-y-3">
            {hasSavedRun && (
              <motion.button
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.68, duration: 0.6 }}
                onClick={handleResume}
                whileHover={{ scale: 1.02, boxShadow: '0 0 25px rgba(251,191,36,0.5)' }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-4 font-semibold text-sm uppercase tracking-[0.25em] transition-all bg-amber-400 text-black shadow-[0_0_15px_rgba(251,191,36,0.2)] flex items-center justify-center gap-2"
                style={{ fontFamily: "'Share Tech Mono', monospace" }}
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Saved Life
              </motion.button>
            )}

            <motion.button
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.6 }}
              onClick={handleStart}
              whileHover={{ scale: 1.02, boxShadow: hasSavedRun ? '0 0 20px rgba(251,191,36,0.2)' : '0 0 25px rgba(251,191,36,0.5)' }}
              whileTap={{ scale: 0.98 }}
              className={`w-full py-4 font-semibold text-sm uppercase tracking-[0.25em] transition-all ${
                hasSavedRun
                  ? 'border border-amber-400/50 bg-black/60 text-amber-300 hover:bg-amber-400/10'
                  : 'bg-amber-400 text-black shadow-[0_0_15px_rgba(251,191,36,0.2)]'
              }`}
              style={{ fontFamily: "'Share Tech Mono', monospace" }}
            >
              {hasSavedRun ? 'Begin New Life' : 'Begin'}
            </motion.button>
          </div>
        </motion.div>

        {/* Footer */}
        <motion.a
          href="https://theupcurious.com"
          target="_blank"
          rel="noreferrer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.6 }}
          className="mt-8 text-xs tracking-[0.2em] text-zinc-700 hover:text-zinc-400 transition-colors"
        >
          by Upcurious
        </motion.a>
      </div>

      {/* Life Archive Modal */}
      <AnimatePresence>
        {showArchive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            onClick={() => setShowArchive(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
                    Life Archive
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {archivedLives.length} completed {archivedLives.length === 1 ? 'timeline' : 'timelines'}
                  </p>
                </div>
                <button
                  onClick={() => setShowArchive(false)}
                  className="p-1.5 text-zinc-400 hover:text-white transition-colors"
                  aria-label="Close archive"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {archivedLives.map((life) => (
                  <div
                    key={life.id}
                    className="border border-white/10 bg-black/50 p-4 transition-colors hover:border-amber-400/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-white">{life.name}</h3>
                          <span className="text-[10px] uppercase tracking-[0.18em] text-amber-400">
                            {life.epithet}
                          </span>
                          {life.isAlternateTimeline && (
                            <span className="inline-flex items-center gap-1 border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.18em] text-cyan-300">
                              <Sparkles className="h-2.5 w-2.5" />
                              Relived
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {life.birthplace} ({life.birthYear}) · Age {life.age} · {life.occupation}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-lg font-bold text-amber-400">{life.lifeQuality}%</div>
                          <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-600">Quality</div>
                        </div>
                        <button
                          onClick={() => {
                            sfx.click();
                            deleteArchivedLife(life.id);
                          }}
                          className="p-1.5 text-zinc-600 hover:text-red-400 transition-colors"
                          aria-label={`Delete ${life.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-zinc-400 italic border-l border-amber-400/30 pl-3">
                      {life.summary}
                    </p>

                    {life.arcs.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {life.arcs.map((arc) => (
                          <span
                            key={arc}
                            className="border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] text-zinc-400"
                          >
                            {prettifyTraceToken(arc)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TitleScreen;
