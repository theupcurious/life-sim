import { useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, Plane, Shuffle, ArrowLeft } from 'lucide-react';
import { CITY_PROFILES, SUPPORTED_CITIES, type SupportedCity } from '@/data/cityProfiles';
import { CITY_VISTA_FILES } from '@/data/cityArtwork';
import {
  CAREER_TRACKS,
  CITY_LIVING_CONFIGS,
  YEAR_GOALS,
  type CareerTrackId,
  type YearGoalId,
} from '@/data/oneYearEngine';
import useOneYearStore from '@/store/oneYearStore';
import AgingPortrait from '@/components/visuals/AgingPortrait';
import { sfx } from '@/lib/sound';

const SAMPLE_NAMES: Record<'female' | 'male' | 'nonbinary', string[]> = {
  female: ['Hana', 'Maya', 'Clara', 'Seoyeon', 'Elena', 'Priya', 'Sora', 'Mei'],
  male: ['Kenji', 'Minjun', 'Callum', 'Marcus', 'Theo', 'Ren', 'Julian', 'Kai'],
  nonbinary: ['Sora', 'Rowan', 'Quinn', 'Haneul', 'Ellis', 'Sage', 'River', 'Mika'],
};

const TRAIT_OPTIONS = [
  { id: 'ambitious', label: 'Ambitious', icon: '🎯' },
  { id: 'creative', label: 'Creative', icon: '🎨' },
  { id: 'outgoing', label: 'Outgoing', icon: '🌟' },
  { id: 'analytical', label: 'Analytical', icon: '🔍' },
  { id: 'empathetic', label: 'Empathetic', icon: '💝' },
  { id: 'adventurous', label: 'Adventurous', icon: '🏔️' },
  { id: 'cautious', label: 'Cautious', icon: '🛡️' },
];

const YearCreateScreen: React.FC = () => {
  const { startYear, startRandomYear, returnToTitle } = useOneYearStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('Maya');
  const [gender, setGender] = useState<'female' | 'male' | 'nonbinary'>('female');
  const [city, setCity] = useState<SupportedCity>('Tokyo');
  const [track, setTrack] = useState<CareerTrackId>('tech');
  const [goal, setGoal] = useState<YearGoalId>('breakthrough');
  const [traits, setTraits] = useState<string[]>(['ambitious', 'creative']);

  const cityCfg = CITY_LIVING_CONFIGS[city];
  const cityProfile = CITY_PROFILES[city];
  const trackDef = CAREER_TRACKS.find((t) => t.id === track) ?? CAREER_TRACKS[0];

  const handleRollName = () => {
    sfx.click();
    const pool = SAMPLE_NAMES[gender];
    const next = pool.filter((n) => n !== name);
    setName(next[Math.floor(Math.random() * next.length)] ?? pool[0]);
  };

  const toggleTrait = (id: string) => {
    sfx.click();
    setTraits((prev) => {
      if (prev.includes(id)) return prev.filter((t) => t !== id);
      return [...prev, id].slice(-2);
    });
  };

  const handleLaunch = () => {
    sfx.milestone();
    startYear({
      name: name.trim() || 'Alex',
      gender,
      city,
      track,
      goal,
      traits: traits.length ? traits : ['ambitious'],
    });
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-transparent px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:p-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 mx-auto flex h-full w-full max-w-3xl flex-col"
      >
        {/* Header */}
        <div className="shrink-0 mb-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              sfx.click();
              if (step === 2) setStep(1);
              else returnToTitle();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-zinc-300 backdrop-blur-xl hover:border-amber-400/60 hover:text-amber-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {step === 2 ? 'Back' : 'Title'}
          </button>

          <div className="text-center">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white">
              One Year in <span className="text-amber-300">{city}</span>
            </h1>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.24em] text-zinc-400">
              Step {step} of 2 · {step === 1 ? 'Pick Your Destination' : 'Your Role & Ambition'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.milestone();
              startRandomYear();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] text-zinc-300 backdrop-blur-xl hover:border-cyan-400/60 hover:text-cyan-200"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Random</span>
          </button>
        </div>

        {/* Main Glass Container */}
        <div className="min-h-0 flex-1 overflow-y-auto glass-panel p-5 sm:p-6">
          {step === 1 ? (
            <div className="space-y-5">
              {/* Identity + Live Painted Portrait */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <AgingPortrait
                  character={{
                    name: name || 'Traveler',
                    gender,
                    birthplace: city,
                    location: city,
                    birthYear: 1999,
                    age: 26,
                    health: 5,
                    money: 3,
                    happiness: 4,
                    occupation: trackDef.roleTitle,
                    personality: traits,
                    skills: [],
                  }}
                  size="lg"
                />
                <div className="flex-1 space-y-3">
                  <div>
                    <label className="font-mono-meta block text-[10px] uppercase tracking-[0.2em] text-zinc-400 mb-1.5">
                      Your Name
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter name..."
                        className="flex-1 rounded-xl border border-white/20 bg-black/45 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleRollName}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs uppercase tracking-wider text-zinc-200 hover:border-amber-400/70"
                      >
                        <Dices className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {(['female', 'male', 'nonbinary'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setGender(g);
                        }}
                        className={`flex-1 rounded-xl border py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-all ${
                          gender === g
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/15 bg-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 9 Global Cities Grid */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                    Choose Your City (12-Month Lease)
                  </span>
                  <span className="font-mono-meta text-[10px] text-amber-300">
                    {cityCfg.neighborhood} · Rent ${cityCfg.monthlyRent.toLocaleString()}/mo
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SUPPORTED_CITIES.map((cityName) => {
                    const cfg = CITY_LIVING_CONFIGS[cityName];
                    const prof = CITY_PROFILES[cityName];
                    const selected = city === cityName;

                    return (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setCity(cityName);
                        }}
                        className={`group relative overflow-hidden rounded-xl border text-left transition-all duration-300 ${
                          selected
                            ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.34)] scale-[1.01]'
                            : 'border-white/15 hover:border-white/45'
                        }`}
                      >
                        <div className="relative h-[74px] w-full overflow-hidden bg-zinc-950">
                          <img
                            src={CITY_VISTA_FILES[cityName]}
                            alt={cityName}
                            className={`h-full w-full object-cover object-center transition-transform duration-700 ${
                              selected ? 'scale-105 brightness-100' : 'brightness-[0.8] group-hover:scale-110'
                            }`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                          <div className="absolute bottom-1.5 left-2.5 right-2 flex items-center justify-between">
                            <span className={`text-xs font-bold ${selected ? 'text-amber-300' : 'text-white'}`}>
                              {cityName}
                            </span>
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: prof.palette.neon }}
                            />
                          </div>
                        </div>
                        <div className={`font-mono-meta flex items-center justify-between px-2.5 py-1.5 text-[9px] uppercase tracking-[0.1em] ${
                          selected ? 'bg-amber-400/18 text-amber-200' : 'bg-black/70 text-zinc-400'
                        }`}>
                          <span>${cfg.monthlyRent.toLocaleString()}/mo</span>
                          <span className="truncate ml-1 opacity-80">{cfg.neighborhood}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="font-prose mt-2.5 text-xs italic text-zinc-300/90">
                  {city} ({cityCfg.vibeTag}): {cityProfile.regionLine}. Starting savings: ${cityCfg.startingCash.toLocaleString()}.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Career Track */}
              <div>
                <label className="font-mono-meta block text-[10px] uppercase tracking-[0.22em] text-zinc-400 mb-2">
                  Your Role in {city}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAREER_TRACKS.map((t) => {
                    const selected = track === t.id;
                    const net = t.baseSalary - cityCfg.monthlyRent;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setTrack(t.id);
                        }}
                        className={`rounded-xl border p-3.5 text-left transition-all ${
                          selected
                            ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                            : 'border-white/15 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm font-bold ${selected ? 'text-amber-200' : 'text-white'}`}>
                            {t.label}
                          </span>
                          <span className={`font-mono-meta text-[10px] font-bold ${net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                            ${t.baseSalary.toLocaleString()}/mo
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{t.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2 Personality Traits */}
              <div>
                <label className="font-mono-meta block text-[10px] uppercase tracking-[0.22em] text-zinc-400 mb-2">
                  Pick 2 Strengths ({traits.length}/2)
                </label>
                <div className="flex flex-wrap gap-2">
                  {TRAIT_OPTIONS.map((tr) => {
                    const selected = traits.includes(tr.id);
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => toggleTrait(tr.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                          selected
                            ? 'border-fuchsia-400 bg-fuchsia-400/20 text-fuchsia-100'
                            : 'border-white/15 bg-black/40 text-zinc-300 hover:border-white/40'
                        }`}
                      >
                        <span>{tr.icon}</span>
                        <span>{tr.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Year Goal */}
              <div>
                <label className="font-mono-meta block text-[10px] uppercase tracking-[0.22em] text-zinc-400 mb-2">
                  What Would Make This Year Worth It?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {YEAR_GOALS.map((g) => {
                    const selected = goal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setGoal(g.id);
                        }}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? 'border-cyan-400 bg-cyan-400/15 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'border-white/15 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className={`text-sm font-bold ${selected ? 'text-cyan-200' : 'text-white'}`}>
                          {g.label}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-400">{g.tagline}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 pt-3">
          {step === 1 ? (
            <button
              type="button"
              disabled={!name.trim()}
              onClick={() => {
                sfx.click();
                setStep(2);
              }}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 py-3.5 text-xs font-black uppercase tracking-[0.26em] text-black shadow-[0_0_28px_rgba(251,191,36,0.3)] disabled:opacity-40"
            >
              Continue · Choose Role &amp; Goal →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLaunch}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 py-3.5 text-xs font-black uppercase tracking-[0.26em] text-black shadow-[0_0_32px_rgba(251,191,36,0.4)] flex items-center justify-center gap-2"
            >
              <Plane className="h-4 w-4" />
              Board the Flight to {city}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default YearCreateScreen;
