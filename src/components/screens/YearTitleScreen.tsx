import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, BookMarked, Volume2, VolumeX, Music, Trash2, X, Shuffle, Plane } from 'lucide-react';
import useOneYearStore from '@/store/oneYearStore';
import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import { sfx } from '@/lib/sound';

const PROMPTS = [
  'One suitcase. Twelve months. Nine global cities. What if you actually went?',
  'What if a single year in Tokyo, Seoul, or London rewrote who you are?',
  'Can you pay rent, build momentum, and still make a foreign skyline feel like home?',
  'Twelve months go fast — who will you meet, and will you renew the lease in December?',
];

const YearTitleScreen: React.FC = () => {
  const [promptIdx, setPromptIdx] = useState(0);
  const [showArchive, setShowArchive] = useState(false);

  const {
    hasSavedRun,
    archivedYears,
    soundEnabled,
    musicEnabled,
    goToCreate,
    startRandomYear,
    resumeSavedYear,
    toggleSound,
    toggleMusic,
    deleteArchivedYear,
  } = useOneYearStore();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPromptIdx((p) => (p + 1) % PROMPTS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const latest = archivedYears[0] ?? null;

  return (
    <div className="fixed inset-0 overflow-y-auto bg-transparent">
      {/* Top Utility Bar */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        {archivedYears.length > 0 && (
          <button
            onClick={() => {
              sfx.click();
              setShowArchive(true);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 backdrop-blur-xl px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-zinc-200 hover:border-amber-400/60 hover:text-amber-200 transition-all"
          >
            <BookMarked className="h-3.5 w-3.5 text-amber-400" />
            <span>Years ({archivedYears.length})</span>
          </button>
        )}

        <button
          onClick={toggleMusic}
          className={`inline-flex items-center gap-1.5 rounded-full border bg-black/55 backdrop-blur-xl px-3 py-2 text-[11px] uppercase tracking-[0.16em] transition-all ${
            musicEnabled
              ? 'border-amber-400/40 text-amber-300'
              : 'border-white/15 text-zinc-500 hover:text-amber-300'
          }`}
        >
          <Music className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{musicEnabled ? 'Music' : 'Muted'}</span>
        </button>

        <button
          onClick={toggleSound}
          className="inline-flex items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-xl p-2 text-zinc-300 hover:border-amber-400/60 hover:text-amber-200 transition-all"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Center Hero */}
      <div className="relative z-10 flex min-h-full flex-col items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-lg mx-auto text-center"
        >
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.34em] text-amber-200/80 mb-4">
            One Year Abroad · Interactive City Sim
          </p>

          <h1
            className="font-display leading-none tracking-tight select-none drop-shadow-[0_0_52px_rgba(251,191,36,0.44)]"
            style={{ fontSize: 'clamp(88px, 16vw, 146px)', fontWeight: 900 }}
          >
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: 'linear-gradient(180deg, #fef9c3 0%, #fbbf24 48%, #d97706 100%)',
              }}
            >
              IF
            </span>
          </h1>

          <div className="mt-4 mb-9 min-h-[3.25rem] flex items-center justify-center px-2">
            <AnimatePresence mode="wait">
              <motion.p
                key={promptIdx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.5 }}
                className="font-prose text-base sm:text-lg italic text-zinc-100/90 leading-relaxed"
              >
                {PROMPTS[promptIdx]}
              </motion.p>
            </AnimatePresence>
          </div>

          {latest && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setShowArchive(true);
              }}
              className="glass-panel mb-6 w-full px-5 py-3.5 text-left hover:border-amber-400/50 transition-all"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.22em] text-zinc-400">
                    Last Year Completed
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-bold text-white truncate">{latest.name}</span>
                    <span className="text-xs text-amber-300 truncate">{latest.epithet}</span>
                  </div>
                  <div className="text-xs text-zinc-400 truncate">
                    {latest.city} · Cash ${latest.cash.toLocaleString()} · Career {latest.career} · Belonging {latest.belonging}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-meta text-xl font-bold text-amber-300">{latest.score}%</div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-zinc-500">Score</div>
                </div>
              </div>
            </button>
          )}

          <div className="space-y-3">
            {hasSavedRun && (
              <motion.button
                onClick={() => {
                  sfx.choice();
                  resumeSavedYear();
                }}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                className="w-full rounded-2xl py-4 font-bold text-sm uppercase tracking-[0.22em] bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 text-black shadow-[0_0_28px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Your Year
              </motion.button>
            )}

            <motion.button
              onClick={() => {
                sfx.choice();
                goToCreate();
              }}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              className={`w-full rounded-2xl py-4 font-bold text-sm uppercase tracking-[0.24em] transition-all flex items-center justify-center gap-2 ${
                hasSavedRun
                  ? 'border border-amber-400/50 bg-black/55 backdrop-blur-xl text-amber-200 hover:bg-amber-400/15'
                  : 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 text-black shadow-[0_0_28px_rgba(251,191,36,0.35)]'
              }`}
            >
              <Plane className="h-4 w-4" />
              {hasSavedRun ? 'Start a New Year Abroad' : 'Choose Your City'}
            </motion.button>

            <button
              type="button"
              onClick={() => {
                sfx.milestone();
                startRandomYear();
              }}
              className="w-full rounded-2xl border border-white/15 bg-black/45 backdrop-blur-xl py-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300 hover:border-cyan-400/60 hover:text-cyan-200 transition-all flex items-center justify-center gap-2"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Surprise Me — Instant Flight
            </button>
          </div>

          <p className="font-mono-meta mt-6 text-[10px] uppercase tracking-[0.22em] text-zinc-400">
            12 Months · {SUPPORTED_CITIES.length} Global Cities · Real Rent &amp; Seasons · Instant Rewinds
          </p>
        </motion.div>
      </div>

      {/* Past Years Archive Modal */}
      <AnimatePresence>
        {showArchive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowArchive(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-amber-300">Past Years Abroad</h2>
                  <p className="font-mono-meta text-xs text-zinc-400 mt-0.5">
                    {archivedYears.length} completed {archivedYears.length === 1 ? 'year' : 'years'}
                  </p>
                </div>
                <button
                  onClick={() => setShowArchive(false)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {archivedYears.map((yr) => (
                  <div
                    key={yr.id}
                    className="rounded-xl border border-white/10 bg-black/50 p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{yr.name}</span>
                        <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-amber-300">
                          {yr.epithet}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        {yr.city} · Cash ${yr.cash.toLocaleString()} · Career {yr.career} · Belonging {yr.belonging}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-meta text-lg font-bold text-amber-300">{yr.score}%</span>
                      <button
                        onClick={() => {
                          sfx.click();
                          deleteArchivedYear(yr.id);
                        }}
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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

export default YearTitleScreen;
