import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, BookMarked, Volume2, VolumeX, Music, Trash2, X, Sparkles, Compass, Trophy } from 'lucide-react';
import useGameStore from '@/store/gameStore';
import { prettifyTraceToken } from '@/lib/lifeSummary';
import { getJournalCompletion } from '@/lib/discoveryJournal';
import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import { RUN_CHALLENGES } from '@/lib/dreamQuest';
import DiscoveryJournalModal from '@/components/panels/DiscoveryJournalModal';
import { sfx } from '@/lib/sound';

interface TitleScreenProps {
  onStart: () => void;
}

const WHAT_IF_PROMPTS = [
  'What if you caught the midnight train instead of playing it safe?',
  'What if one unspoken conversation rewrote the next forty years?',
  'What if failure at twenty-seven opened the door you actually needed?',
  'What if you stayed in the city that raised you — or left it behind at dusk?',
  'What if you could rewind one crossroad and live the untaken branch?',
  'What if a single keepsake outlasted a lifetime of ambition?',
];

const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  const [showArchive, setShowArchive] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showChallenges, setShowChallenges] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);

  const {
    hasSavedRun,
    resumeSavedGame,
    archivedLives,
    deleteArchivedLife,
    discoveryJournal,
    soundEnabled,
    toggleSound,
    musicEnabled,
    toggleMusic,
  } = useGameStore();

  useEffect(() => {
    const timer = setInterval(() => {
      setPromptIndex((prev) => (prev + 1) % WHAT_IF_PROMPTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const journalProgress = getJournalCompletion(discoveryJournal);
  const mostRecentLife = archivedLives[0] ?? null;
  const completedChallengeIds = new Set(
    RUN_CHALLENGES.filter((ch) =>
      archivedLives.some((life) =>
        ch.check({
          character: {
            name: life.name,
            gender: life.gender,
            birthplace: life.birthplace,
            location: life.location,
            birthYear: life.birthYear,
            age: life.age,
            occupation: life.occupation,
            health: life.health,
            money: life.money,
            happiness: life.happiness,
            personality: [],
            skills: [],
          },
          lifeQuality: life.lifeQuality,
          citiesLived: Array.from(new Set([life.birthplace, life.location].filter(Boolean))),
          cast: life.closestBond
            ? [{ bond: life.closestBond.bond, status: 'close' }]
            : [],
          keepsakes: (life.keepsakeNames ?? []).map((name) => ({ name })),
          fateStats: { gamblesWon: 0, gamblesLost: 0, criticals: 0, crisesSurvived: 0, breakthroughs: 0 },
          arcs: life.arcs,
        }),
      ),
    ).map((c) => c.id),
  );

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
        <button
          onClick={() => {
            sfx.click();
            setShowChallenges(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/60 backdrop-blur-md px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-zinc-300 hover:border-amber-400/60 hover:text-amber-300 transition-all"
        >
          <Trophy className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Challenges</span>
          <span className="font-mono-meta text-amber-300">
            {completedChallengeIds.size}/{RUN_CHALLENGES.length}
          </span>
        </button>

        <button
          onClick={() => {
            sfx.click();
            setShowJournal(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/60 backdrop-blur-md px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-zinc-300 hover:border-cyan-400/60 hover:text-cyan-300 transition-all"
        >
          <Compass className="h-3.5 w-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Journal</span>
          <span className="font-mono-meta text-cyan-300">{journalProgress.percent}%</span>
        </button>

        {archivedLives.length > 0 && (
          <button
            onClick={() => {
              sfx.click();
              setShowArchive(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/60 backdrop-blur-md px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-zinc-300 hover:border-amber-400/60 hover:text-amber-300 transition-all"
          >
            <BookMarked className="h-3.5 w-3.5 text-amber-400" />
            <span>Lives ({archivedLives.length})</span>
          </button>
        )}

        <button
          onClick={toggleMusic}
          aria-label={musicEnabled ? 'Mute background music' : 'Enable background music'}
          title={musicEnabled ? 'Music On (Horizon)' : 'Music Off'}
          className={`inline-flex items-center gap-1.5 rounded-xl border bg-black/60 backdrop-blur-md px-2.5 py-2 text-[11px] uppercase tracking-[0.16em] transition-all ${
            musicEnabled
              ? 'border-amber-400/40 text-amber-300 hover:border-amber-400'
              : 'border-white/15 text-zinc-500 hover:border-amber-400/60 hover:text-amber-300'
          }`}
        >
          <Music className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{musicEnabled ? 'Music' : 'Muted'}</span>
        </button>

        <button
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          title={soundEnabled ? 'SFX On' : 'SFX Muted'}
          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-black/60 backdrop-blur-md p-2 text-zinc-400 hover:border-amber-400/60 hover:text-amber-300 transition-all"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Centering wrapper — airy so the living horizon backdrop breathes */}
      <div className="relative z-10 flex min-h-full flex-col items-center justify-center px-6 py-10 [padding-top:calc(env(safe-area-inset-top,0px)+3rem)] [padding-bottom:calc(env(safe-area-inset-bottom,0px)+2rem)]">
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
            className="font-mono-meta text-center text-[11px] uppercase tracking-[0.35em] text-zinc-400/80 mb-5"
          >
            Upcurious Presents
          </motion.p>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="text-center mb-3 relative"
          >
            <h1
              className="font-display leading-none tracking-tight select-none drop-shadow-[0_0_48px_rgba(251,191,36,0.42)]"
              style={{
                fontSize: 'clamp(88px, 16vw, 144px)',
                fontWeight: 900,
              }}
            >
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, #fef9c3 0%, #fbbf24 48%, #d97706 100%)',
                }}
              >
                IF
              </span>
            </h1>
          </motion.div>

          {/* Rotating "What if..." whisper */}
          <div className="mb-9 min-h-[3.25rem] flex items-center justify-center px-2">
            <AnimatePresence mode="wait">
              <motion.p
                key={promptIndex}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.55 }}
                className="font-prose text-center text-base sm:text-lg italic text-zinc-200/90 leading-relaxed"
              >
                {WHAT_IF_PROMPTS[promptIndex]}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Optional Compact Most Recent Archived Life Preview */}
          {mostRecentLife && (
            <motion.button
              type="button"
              onClick={() => {
                sfx.click();
                setShowArchive(true);
              }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.6 }}
              className="glass-panel mb-6 w-full px-5 py-3.5 text-left hover:border-amber-400/50 transition-all group"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.22em] text-zinc-500">
                    Latest Timeline · Tap to inspect Archive
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-semibold text-white truncate">{mostRecentLife.name}</span>
                    <span className="text-xs text-amber-300/90 truncate">{mostRecentLife.epithet}</span>
                  </div>
                  <div className="text-xs text-zinc-400 truncate">
                    {mostRecentLife.birthplace} · Age {mostRecentLife.age} · {mostRecentLife.occupation}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-meta text-xl font-bold text-amber-400 group-hover:scale-105 transition-transform">
                    {mostRecentLife.lifeQuality}%
                  </div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-500">
                    Quality
                  </div>
                </div>
              </div>
            </motion.button>
          )}

          {/* CTAs */}
          <div className="space-y-3">
            {hasSavedRun && (
              <motion.button
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.6 }}
                onClick={handleResume}
                whileHover={{ scale: 1.015, boxShadow: '0 0 28px rgba(251,191,36,0.45)' }}
                whileTap={{ scale: 0.985 }}
                className="w-full rounded-xl py-4 font-semibold text-sm uppercase tracking-[0.22em] transition-all bg-amber-400 text-black shadow-[0_0_20px_rgba(251,191,36,0.22)] flex items-center justify-center gap-2"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Saved Life
              </motion.button>
            )}

            <motion.button
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.6 }}
              onClick={handleStart}
              whileHover={{ scale: 1.015, boxShadow: hasSavedRun ? '0 0 20px rgba(251,191,36,0.2)' : '0 0 28px rgba(251,191,36,0.45)' }}
              whileTap={{ scale: 0.985 }}
              className={`w-full rounded-xl py-4 font-semibold text-sm uppercase tracking-[0.24em] transition-all ${
                hasSavedRun
                  ? 'border border-amber-400/50 bg-black/55 backdrop-blur-md text-amber-300 hover:bg-amber-400/10'
                  : 'bg-amber-400 text-black shadow-[0_0_20px_rgba(251,191,36,0.25)]'
              }`}
            >
              {hasSavedRun ? 'Begin New Life' : 'Begin a Life'}
            </motion.button>
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.85, duration: 0.6 }}
            className="font-mono-meta mt-5 text-center text-[10px] uppercase tracking-[0.2em] text-zinc-500"
          >
            {SUPPORTED_CITIES.length} Global Cities · Risky Crossroads · Infinite Rewinds
          </motion.p>
        </motion.div>

        {/* Footer */}
        <motion.a
          href="https://theupcurious.com"
          target="_blank"
          rel="noreferrer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.6 }}
          className="mt-8 text-xs tracking-[0.2em] text-zinc-600 hover:text-zinc-300 transition-colors"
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
                  <h2 className="font-display text-lg font-bold text-amber-400">
                    Life Archive
                  </h2>
                  <p className="font-mono-meta text-xs text-zinc-500 mt-0.5">
                    {archivedLives.length} completed {archivedLives.length === 1 ? 'timeline' : 'timelines'}
                  </p>
                </div>
                <button
                  onClick={() => setShowArchive(false)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
                  aria-label="Close archive"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {archivedLives.map((life) => (
                  <div
                    key={life.id}
                    className="rounded-xl border border-white/10 bg-black/50 p-4 transition-colors hover:border-amber-400/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-white">{life.name}</h3>
                          <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-amber-400">
                            {life.epithet}
                          </span>
                          {life.isAlternateTimeline && (
                            <span className="font-mono-meta inline-flex items-center gap-1 rounded-md border border-cyan-400/30 bg-cyan-400/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.16em] text-cyan-300">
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
                          <div className="font-mono-meta text-lg font-bold text-amber-400">{life.lifeQuality}%</div>
                          <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-600">Quality</div>
                        </div>
                        <button
                          onClick={() => {
                            sfx.click();
                            deleteArchivedLife(life.id);
                          }}
                          className="rounded-lg p-1.5 text-zinc-600 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                          aria-label={`Delete ${life.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="font-prose mt-2.5 text-sm leading-relaxed text-zinc-300 italic border-l-2 border-amber-400/35 pl-3">
                      {life.summary}
                    </p>

                    {life.arcs.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {life.arcs.map((arc) => (
                          <span
                            key={arc}
                            className="font-mono-meta rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] text-zinc-400"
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

      {/* Discovery Journal Modal */}
      <AnimatePresence>
        {showJournal && (
          <DiscoveryJournalModal
            journal={discoveryJournal}
            onClose={() => setShowJournal(false)}
          />
        )}
      </AnimatePresence>

      {/* Run Challenges Modal */}
      <AnimatePresence>
        {showChallenges && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            onClick={() => setShowChallenges(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-amber-400">
                    Multiverse Challenges
                  </h2>
                  <p className="font-mono-meta text-xs text-zinc-400 mt-0.5">
                    {completedChallengeIds.size} of {RUN_CHALLENGES.length} completed across archived lives
                  </p>
                </div>
                <button
                  onClick={() => setShowChallenges(false)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
                  aria-label="Close challenges"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RUN_CHALLENGES.map((ch) => {
                  const done = completedChallengeIds.has(ch.id);
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-xl border p-3.5 transition-all ${
                        done
                          ? 'border-amber-400/55 bg-amber-400/12 shadow-[0_0_20px_rgba(251,191,36,0.16)]'
                          : 'border-white/10 bg-black/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-bold ${done ? 'text-amber-200' : 'text-white'}`}>
                          {ch.title}
                        </span>
                        <span
                          className={`font-mono-meta rounded-md border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] ${
                            done
                              ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                              : 'border-white/15 bg-white/5 text-zinc-400'
                          }`}
                        >
                          {done ? '✓ Done' : ch.badge}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        {ch.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TitleScreen;
