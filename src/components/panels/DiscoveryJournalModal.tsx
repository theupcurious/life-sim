import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Compass, Award, Sparkles, Flame, Check, Lock } from 'lucide-react';
import { CITY_PROFILES, SUPPORTED_CITIES } from '@/data/cityProfiles';
import { KEEPSAKE_CATALOG } from '@/lib/keepsakes';
import {
  KNOWN_EPITHETS,
  KNOWN_STAT_EVENTS,
  getJournalCompletion,
  type DiscoveryJournalData,
} from '@/lib/discoveryJournal';

interface DiscoveryJournalModalProps {
  journal: DiscoveryJournalData;
  onClose: () => void;
}

type JournalTab = 'cities' | 'epithets' | 'keepsakes' | 'events';

const DiscoveryJournalModal: React.FC<DiscoveryJournalModalProps> = ({ journal, onClose }) => {
  const [tab, setTab] = useState<JournalTab>('cities');
  const completion = getJournalCompletion(journal);

  const tabs: Array<{ id: JournalTab; label: string; icon: React.ComponentType<{ className?: string }>; count: string }> = [
    {
      id: 'cities',
      label: 'Cities',
      icon: Compass,
      count: `${SUPPORTED_CITIES.filter((c) => Boolean(journal.cities[c])).length}/${SUPPORTED_CITIES.length}`,
    },
    {
      id: 'epithets',
      label: 'Epithets',
      icon: Award,
      count: `${KNOWN_EPITHETS.filter((e) => journal.epithets.includes(e.name)).length}/${KNOWN_EPITHETS.length}`,
    },
    {
      id: 'keepsakes',
      label: 'Keepsakes',
      icon: Sparkles,
      count: `${KEEPSAKE_CATALOG.filter((k) => journal.keepsakeIds.includes(k.id)).length}/${KEEPSAKE_CATALOG.length}`,
    },
    {
      id: 'events',
      label: 'Milestones',
      icon: Flame,
      count: `${KNOWN_STAT_EVENTS.filter((e) => journal.statEventIds.includes(e.id)).length}/${KNOWN_STAT_EVENTS.length}`,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.22 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="border-b border-white/10 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-amber-400">
                World &amp; Life Journal
              </h2>
              <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-zinc-400 mt-0.5">
                {completion.unlocked} of {completion.total} discoveries unlocked ({completion.percent}%)
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Close discovery journal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-400 to-amber-300 transition-all duration-700"
              style={{ width: `${completion.percent}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg border border-white/10 bg-black/35 py-1.5 px-2">
              <div className="font-mono-meta text-sm font-bold text-white">{journal.totalLives}</div>
              <div className="text-[9px] uppercase tracking-[0.16em] text-zinc-500">Lives</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/35 py-1.5 px-2">
              <div className="font-mono-meta text-sm font-bold text-cyan-300">{journal.alternateLives}</div>
              <div className="text-[9px] uppercase tracking-[0.16em] text-zinc-500">Relived</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/35 py-1.5 px-2">
              <div className="font-mono-meta text-sm font-bold text-amber-400">{journal.bestQuality}%</div>
              <div className="text-[9px] uppercase tracking-[0.16em] text-zinc-500">Best Score</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/35 py-1.5 px-2">
              <div className="font-mono-meta text-sm font-bold text-emerald-300">{journal.totalCriticals}</div>
              <div className="text-[9px] uppercase tracking-[0.16em] text-zinc-500">Criticals</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {tabs.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[10px] uppercase tracking-[0.14em] transition-all ${
                  tab === id
                    ? 'border-amber-400/70 bg-amber-400/15 text-amber-300 font-semibold'
                    : 'border-white/10 bg-black/30 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
                <span className="font-mono-meta text-[9px] opacity-75">{count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {tab === 'cities' &&
            SUPPORTED_CITIES.map((city) => {
              const profile = CITY_PROFILES[city];
              const stat = journal.cities[city];
              const unlocked = Boolean(stat);
              return (
                <div
                  key={city}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    unlocked
                      ? 'border-amber-400/35 bg-amber-400/[0.06]'
                      : 'border-white/10 bg-black/35 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: unlocked ? profile.palette.neon : '#52525b' }}
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">
                          {city} <span className="text-xs font-normal text-zinc-500">· {profile.country}</span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">{profile.regionLine}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {unlocked && stat ? (
                        <>
                          <div className="font-mono-meta text-xs font-bold text-amber-300">Best {stat.bestQuality}%</div>
                          <div className="text-[10px] text-zinc-500">{stat.runs} {stat.runs === 1 ? 'life' : 'lives'}</div>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                          <Lock className="h-3 w-3" /> Unvisited
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

          {tab === 'epithets' &&
            KNOWN_EPITHETS.map((entry) => {
              const unlocked = journal.epithets.includes(entry.name);
              return (
                <div
                  key={entry.name}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    unlocked
                      ? 'border-amber-400/35 bg-amber-400/[0.06]'
                      : 'border-white/10 bg-black/35 opacity-60'
                  }`}
                >
                  <div>
                    <div className={`text-sm font-semibold ${unlocked ? 'text-amber-300' : 'text-zinc-400'}`}>
                      {unlocked ? entry.name : 'Undiscovered Epithet'}
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{entry.hint}</p>
                  </div>
                  {unlocked ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                  )}
                </div>
              );
            })}

          {tab === 'keepsakes' &&
            KEEPSAKE_CATALOG.map((ks) => {
              const unlocked = journal.keepsakeIds.includes(ks.id);
              return (
                <div
                  key={ks.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                    unlocked
                      ? 'border-cyan-400/35 bg-cyan-400/[0.06]'
                      : 'border-white/10 bg-black/35 opacity-60'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-semibold ${unlocked ? 'text-white' : 'text-zinc-400'}`}>
                        {unlocked ? ks.name : 'Locked Keepsake'}
                      </span>
                      {unlocked && (
                        <span className="font-mono-meta rounded border border-cyan-400/35 bg-cyan-400/10 px-1.5 py-0.5 text-[9px] text-cyan-300">
                          +{ks.bonusChance}% odds
                        </span>
                      )}
                    </div>
                    <p className="font-prose text-xs italic text-zinc-400 mt-0.5">
                      {unlocked ? ks.story : ks.unlockHint}
                    </p>
                  </div>
                  {unlocked ? (
                    <Check className="h-4 w-4 shrink-0 text-cyan-300 mt-0.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-600 mt-0.5" />
                  )}
                </div>
              );
            })}

          {tab === 'events' &&
            KNOWN_STAT_EVENTS.map((ev) => {
              const unlocked = journal.statEventIds.includes(ev.id);
              return (
                <div
                  key={ev.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    unlocked
                      ? ev.kind === 'crisis'
                        ? 'border-red-400/35 bg-red-500/[0.07]'
                        : 'border-amber-400/35 bg-amber-400/[0.07]'
                      : 'border-white/10 bg-black/35 opacity-60'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-meta text-[9px] uppercase tracking-[0.16em] ${
                          ev.kind === 'crisis' ? 'text-red-400' : 'text-amber-300'
                        }`}
                      >
                        {ev.kind}
                      </span>
                      <span className={`text-sm font-semibold ${unlocked ? 'text-white' : 'text-zinc-400'}`}>
                        {unlocked ? ev.title : 'Unseen Turning Point'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{ev.hint}</p>
                  </div>
                  {unlocked ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                  )}
                </div>
              );
            })}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default DiscoveryJournalModal;
