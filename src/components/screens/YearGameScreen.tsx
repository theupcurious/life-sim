import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  Zap,
  Briefcase,
  HeartHandshake,
  Sparkles,
  RotateCcw,
  Users,
  Music,
  Volume2,
  VolumeX,
  Home,
  Target,
  Dices,
  Flame,
  Lock,
  X,
  Battery,
} from 'lucide-react';
import useOneYearStore, { computeChoiceOdds, type WeekendActionId } from '@/store/oneYearStore';
import {
  CAREER_TRACKS,
  CITY_LIVING_CONFIGS,
  MONTH_META,
  evaluateYearGoal,
  getChoiceSynergy,
  type MonthlyChoice,
} from '@/data/oneYearEngine';
import { CITY_PROFILES } from '@/data/cityProfiles';
import { CITY_VISTA_FILES, getCityVisualSignature } from '@/data/cityArtwork';
import AtmosphericCanvas from '@/components/visuals/AtmosphericCanvas';
import AgingPortrait from '@/components/visuals/AgingPortrait';
import ActTitleCard, { type ActCardPayload } from '@/components/visuals/ActTitleCard';
import RiskRollModal from '@/components/panels/RiskRollModal';
import { sfx } from '@/lib/sound';

const WEEKEND_ACTIONS: Array<{ id: WeekendActionId; label: string; effect: string }> = [
  { id: 'prep', label: 'Prep', effect: '+14% Roll' },
  { id: 'freelance', label: 'Freelance', effect: '+$750 · -10 Energy' },
  { id: 'hangout', label: 'Hang Out', effect: '+10 Belonging · +1 Bond' },
  { id: 'rest', label: 'Slow Sunday', effect: '+18 Energy' },
];

const TypewriterLine: React.FC<{ text: string; speed: number; skipped: boolean }> = ({
  text,
  speed,
  skipped,
}) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (skipped || speed <= 0) return;
    let i = 0;
    const t = window.setInterval(() => {
      i++;
      if (i >= text.length) {
        setCount(text.length);
        window.clearInterval(t);
      } else {
        setCount(i);
      }
    }, speed);
    return () => window.clearInterval(t);
  }, [text, speed, skipped]);

  const done = skipped || speed <= 0 || count >= text.length;
  if (done) return <span>{text}</span>;

  // The untyped remainder is laid out invisibly so the cards below don't move while text types in.
  return (
    <span>
      {text.slice(0, count)}
      <span className="relative">
        <span className="absolute left-0 top-0 animate-pulse leading-none text-amber-300">|</span>
      </span>
      <span className="invisible">{text.slice(count)}</span>
    </span>
  );
};

const YearGameScreen: React.FC = () => {
  const {
    month,
    half,
    player,
    cast,
    focusPoints,
    prepBonus,
    fateSparks,
    rewindCharges,
    leapsWon,
    pendingRoll,
    toast,
    ledgerToast,
    rewindFlashAt,
    textSpeed,
    soundEnabled,
    musicEnabled,
    snapshots,
    getCurrentChapter,
    performWeekendAction,
    selectMonthlyChoice,
    useSparkOnRoll,
    dismissRollAndAdvance,
    rewindToMonth,
    dismissToast,
    dismissLedgerToast,
    cycleTextSpeed,
    toggleSound,
    toggleMusic,
    returnToTitle,
  } = useOneYearStore();

  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [showCircle, setShowCircle] = useState(false);
  const [skippedMonth, setSkippedMonth] = useState<number | null>(null);
  const [showRewindFlash, setShowRewindFlash] = useState(false);
  const [actCard, setActCard] = useState<ActCardPayload | null>(null);
  const lastSeasonRef = useRef<string | null>(null);
  const storyScrollRef = useRef<HTMLElement | null>(null);

  const chapter = getCurrentChapter();
  const meta = MONTH_META[month - 1];
  const cityCfg = CITY_LIVING_CONFIGS[player.city];
  const cityProfile = CITY_PROFILES[player.city];
  const citySig = getCityVisualSignature(player.city);
  const trackDef = CAREER_TRACKS.find((t) => t.id === player.track) ?? CAREER_TRACKS[0];
  const goalProgress = evaluateYearGoal(player, cast, leapsWon);

  // Trigger seasonal cinema title cards when crossing into Spring, Summer, Autumn, or December
  useEffect(() => {
    if (lastSeasonRef.current === null) {
      lastSeasonRef.current = meta.season;
      return;
    }
    if (meta.season !== lastSeasonRef.current) {
      lastSeasonRef.current = meta.season;
      setActCard({
        id: `season-${meta.season}-${month}`,
        actNumber: `MONTH ${month} OF 12 · ${meta.name.toUpperCase()}`,
        title: meta.seasonLabel,
        subtitle: `${cityCfg.neighborhood}, ${player.city}`,
        city: player.city,
        year: 2027,
        age: 26,
      });
    }
  }, [meta.season, meta.name, meta.seasonLabel, month, cityCfg.neighborhood, player.city]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(dismissToast, 3400);
    return () => window.clearTimeout(t);
  }, [toast, dismissToast]);

  useEffect(() => {
    if (!ledgerToast) return;
    const t = window.setTimeout(dismissLedgerToast, 4000);
    return () => window.clearTimeout(t);
  }, [ledgerToast, dismissLedgerToast]);

  useEffect(() => {
    if (!rewindFlashAt) return;
    setShowRewindFlash(true);
    const t = window.setTimeout(() => setShowRewindFlash(false), 650);
    return () => window.clearTimeout(t);
  }, [rewindFlashAt]);

  // Each new chapter starts at the top of its story, even if the last card was tapped after scrolling down
  useEffect(() => {
    storyScrollRef.current?.scrollTo({ top: 0 });
  }, [month, half, rewindFlashAt]);

  // Keyboard shortcuts A-C / 1-3 for quick choice selection
  useEffect(() => {
    if (pendingRoll || actCard) return;
    const onKey = (e: KeyboardEvent) => {
      // Leave browser shortcuts (Ctrl/Cmd/Alt + key) alone, and don't let a held key pick again
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      const idx = ['a', 'b', 'c', 'd'].indexOf(k);
      const num = ['1', '2', '3', '4'].indexOf(k);
      const pickedIdx = idx >= 0 ? idx : num;
      if (pickedIdx >= 0 && pickedIdx < chapter.choices.length) {
        const ch = chapter.choices[pickedIdx];
        if (!ch.requiresCash || player.cash >= ch.requiresCash) {
          e.preventDefault();
          selectMonthlyChoice(ch.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingRoll, actCard, chapter.choices, player.cash, selectMonthlyChoice]);

  const bgSrc =
    chapter.sceneKey === 'city'
      ? CITY_VISTA_FILES[player.city]
      : `/scenes/${chapter.sceneKey}.jpg`;

  const isLowCash = player.cash < player.rent;
  const isLowEnergy = player.energy < 25;
  const netFlow = player.salary - player.rent;
  const activeCast = chapter.castRole ? cast.find((c) => c.role === chapter.castRole) : null;
  const typeSpeedMs = textSpeed === 'instant' ? 0 : textSpeed === 'fast' ? 8 : 20;

  const getFanAngle = (index: number, total: number) => {
    const mid = (total - 1) / 2;
    return (index - mid) * 2.2;
  };

  const renderEffectsChips = (c: MonthlyChoice) => {
    const chips: Array<{ label: string; tone: 'good' | 'bad' | 'neutral' }> = [];
    const e = c.effects;
    if (e.cash) chips.push({ label: `${e.cash > 0 ? '+' : '-'}$${Math.abs(e.cash).toLocaleString()}`, tone: e.cash > 0 ? 'good' : 'bad' });
    if (e.career) chips.push({ label: `Career ${e.career > 0 ? `+${e.career}` : e.career}`, tone: e.career > 0 ? 'good' : 'bad' });
    if (e.belonging) chips.push({ label: `Belonging ${e.belonging > 0 ? `+${e.belonging}` : e.belonging}`, tone: e.belonging > 0 ? 'good' : 'bad' });
    if (e.energy) chips.push({ label: `Energy ${e.energy > 0 ? `+${e.energy}` : e.energy}`, tone: e.energy > 0 ? 'good' : 'bad' });
    if (e.salaryDelta) chips.push({ label: `Salary +$${e.salaryDelta}/mo`, tone: 'good' });
    if (e.rentDelta) chips.push({ label: `Rent ${e.rentDelta > 0 ? `+$${e.rentDelta}` : `-$${Math.abs(e.rentDelta)}`}/mo`, tone: e.rentDelta < 0 ? 'good' : 'bad' });
    if (c.successEffects?.salaryDelta) chips.push({ label: `Win: +$${c.successEffects.salaryDelta}/mo`, tone: 'good' });
    if (c.successEffects?.cash) chips.push({ label: `Win: +$${c.successEffects.cash.toLocaleString()}`, tone: 'good' });
    return chips.slice(0, 4);
  };

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-zinc-950 select-none">
      {/* LAYER 0: FULL-BLEED 2027 PAINTED WORLD + SEASONAL ATMOSPHERE */}
      <div className="fixed inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${player.city}-${chapter.sceneKey}-${month}-${half}`}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <img
              src={bgSrc}
              alt={`${player.city} — ${meta.name}`}
              className="scene-ken-burns h-full w-full object-cover object-center contrast-[1.1] saturate-[1.18] brightness-[0.92]"
            />
          </motion.div>
        </AnimatePresence>

        {/* Seasonal & City Ambient Tint */}
        <div
          className="pointer-events-none absolute inset-0 mix-blend-screen opacity-30 transition-all duration-1000"
          style={{
            background: `radial-gradient(ellipse at 50% 85%, ${citySig.primaryGlow} 0%, transparent 65%), linear-gradient(180deg, ${citySig.secondaryGlow} 0%, transparent 55%)`,
          }}
        />

        {/* Real-Time 60fps Canvas Particles */}
        <div className="pointer-events-none absolute inset-0">
          <AtmosphericCanvas
            city={player.city}
            weather={isLowCash || isLowEnergy ? 'crisis' : meta.season === 'holiday' ? 'breakthrough' : 'clear'}
            isNight={meta.season === 'winter' || meta.season === 'holiday' || chapter.sceneKey === 'career'}
            mode="backdrop"
          />
        </div>

        {/* Cinema Editorial Gradient */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,6,12,0.78) 0%, rgba(4,6,12,0.16) 24%, rgba(4,6,12,0.24) 48%, rgba(4,6,12,0.88) 76%, rgba(4,6,12,0.97) 100%)',
          }}
        />
        <div className="film-grain-overlay pointer-events-none absolute inset-0 opacity-[0.04]" />
      </div>

      {/* LAYER 1: FLOATING SPATIAL TOP HUD */}
      <header className="relative z-20 mx-auto flex w-full shrink-0 max-w-[1360px] flex-wrap items-center justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top,0px)+0.7rem)] sm:px-5">
        {/* Identity */}
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-zinc-950/65 px-3 py-2 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
          <AgingPortrait
            character={{
              name: player.name,
              gender: player.gender,
              birthplace: player.city,
              location: player.city,
              birthYear: 2001,
              age: 26,
              health: Math.ceil(player.energy / 20),
              money: Math.min(5, Math.max(0, Math.floor(player.cash / 2500))),
              happiness: Math.ceil(player.belonging / 20),
              occupation: trackDef.roleTitle,
              personality: player.traits,
              skills: [],
            }}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold uppercase tracking-[0.14em] text-white">
                {player.name}
              </span>
              <span className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-amber-200">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cityProfile.palette.neon }} />
                {player.city}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-300/90">
              <span>{cityCfg.neighborhood}</span>
              <span className="text-zinc-600">·</span>
              <span className="font-mono-meta text-amber-300 font-bold">
                {half === 1 ? 'Early' : 'Late'} {meta.name} ({month}/12)
              </span>
            </div>
          </div>
        </div>

        {/* Real Crunchy City Stats */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <div
            title={`Salary $${player.salary.toLocaleString()}/mo − Rent $${player.rent.toLocaleString()}/mo (${netFlow >= 0 ? '+' : ''}$${netFlow.toLocaleString()}/mo)`}
            className={`flex items-center gap-1 rounded-full border px-2 py-1 backdrop-blur-xl sm:gap-1.5 sm:px-3 ${
              isLowCash
                ? 'animate-pulse border-rose-400/65 bg-rose-950/70 text-rose-200'
                : 'border-emerald-400/35 bg-zinc-950/65 text-emerald-200'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5 text-emerald-300" />
            <span className="font-mono-meta text-xs font-bold tabular-nums text-white">
              ${player.cash.toLocaleString()}
            </span>
            <span className={`font-mono-meta hidden md:inline text-[9px] ${netFlow >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              ({netFlow >= 0 ? '+' : ''}${netFlow.toLocaleString()}/mo)
            </span>
          </div>

          <div
            title="Energy & Stamina (0-100)"
            className={`flex items-center gap-1 rounded-full border px-2 py-1 backdrop-blur-xl sm:gap-1.5 sm:px-2.5 ${
              isLowEnergy
                ? 'animate-pulse border-rose-400/65 bg-rose-950/70'
                : 'border-white/15 bg-zinc-950/65'
            }`}
          >
            <Battery className={`h-3.5 w-3.5 ${isLowEnergy ? 'text-rose-400' : 'text-sky-300'}`} />
            <span className="font-mono-meta text-xs font-bold text-white tabular-nums">{player.energy}</span>
            <span className="font-mono-meta hidden xl:inline text-[9px] uppercase text-zinc-400">Energy</span>
          </div>

          <div
            title="Career Momentum (0-100)"
            className="flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/65 px-2 py-1 backdrop-blur-xl sm:gap-1.5 sm:px-2.5"
          >
            <Briefcase className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-meta text-xs font-bold text-white tabular-nums">{player.career}</span>
            <span className="font-mono-meta hidden xl:inline text-[9px] uppercase text-zinc-400">Career</span>
          </div>

          <div
            title="Local Belonging & Roots (0-100)"
            className="flex items-center gap-1 rounded-full border border-white/15 bg-zinc-950/65 px-2 py-1 backdrop-blur-xl sm:gap-1.5 sm:px-2.5"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-fuchsia-300" />
            <span className="font-mono-meta text-xs font-bold text-white tabular-nums">{player.belonging}</span>
            <span className="font-mono-meta hidden xl:inline text-[9px] uppercase text-zinc-400">Roots</span>
          </div>

          <div
            title="Fate Sparks: spend on a failed Timing Roll to Force Fate (+18%) or Re-Roll"
            className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-950/55 px-2 py-1 sm:px-2.5 text-[10px] font-bold text-amber-200 backdrop-blur-xl"
          >
            <Sparkles className="h-3 w-3 text-amber-300" />
            {fateSparks}/3
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {month > 1 && rewindCharges > 0 && (
            <button
              type="button"
              onClick={() => rewindToMonth(month - 1)}
              title={`What If? Rewind to ${MONTH_META[month - 2].name} (${rewindCharges} left)`}
              className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-950/70 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-xl hover:bg-cyan-400 hover:text-black transition-all"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">What If?</span>
              <span>· {rewindCharges}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              sfx.click();
              setShowCircle((v) => !v);
            }}
            className={`font-mono-meta inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] font-bold uppercase backdrop-blur-xl transition-all ${
              showCircle
                ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100'
                : 'border-white/15 bg-zinc-950/65 text-zinc-200 hover:border-cyan-400/50'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Circle</span>
          </button>

          <button
            type="button"
            onClick={cycleTextSpeed}
            className="font-mono-meta hidden md:inline-flex items-center rounded-full border border-white/15 bg-zinc-950/65 px-2.5 py-1.5 text-[9px] uppercase tracking-[0.14em] text-zinc-300 backdrop-blur-xl hover:border-amber-400/60"
          >
            {textSpeed}
          </button>

          <button
            type="button"
            onClick={toggleMusic}
            className={`rounded-full border p-2 backdrop-blur-xl ${
              musicEnabled ? 'border-amber-400/40 bg-amber-400/15 text-amber-300' : 'border-white/15 bg-zinc-950/65 text-zinc-400'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="rounded-full border border-white/15 bg-zinc-950/65 p-2 text-zinc-300 backdrop-blur-xl hover:text-amber-200"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              returnToTitle();
            }}
            className="rounded-full border border-white/15 bg-zinc-950/65 p-2 text-zinc-300 backdrop-blur-xl hover:text-amber-200"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* 12-MONTH INTERACTIVE CALENDAR SCRUBBER + GOAL RIBBON */}
      <div className="relative z-20 mx-auto mt-2 flex w-full shrink-0 max-w-[1360px] flex-col gap-1.5 px-3 sm:px-5">
        <div className="grid grid-cols-12 gap-1">
          {MONTH_META.map((m) => {
            const isCurrent = m.month === month;
            const isPast = m.month < month;
            const canClick = isPast && rewindCharges > 0 && Boolean(snapshots[m.month]);
            return (
              <button
                key={m.month}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && rewindToMonth(m.month)}
                title={canClick ? `Rewind to ${m.name} (costs 1 What If? charge)` : `${m.name} · ${m.seasonLabel}`}
                className={`font-mono-meta rounded-full py-0.5 text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.12em] transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-r from-amber-300 to-orange-400 text-black shadow-[0_0_14px_rgba(251,191,36,0.65)]'
                    : isPast
                      ? canClick
                        ? 'bg-cyan-400/25 text-cyan-200 hover:bg-cyan-400 hover:text-black cursor-pointer'
                        : 'bg-white/20 text-zinc-300'
                      : 'bg-white/[0.07] text-zinc-500'
                }`}
              >
                {m.short}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-zinc-950/60 px-3 py-1 backdrop-blur-xl">
            <Target className={`h-3 w-3 ${goalProgress.isComplete ? 'text-amber-300' : 'text-cyan-300'}`} />
            <span className="font-mono-meta font-bold uppercase tracking-[0.16em] text-amber-200">
              {goalProgress.goalLabel}
            </span>
            <span className="hidden sm:inline text-zinc-300/85">· {goalProgress.nextHint}</span>
            <div className="flex gap-1 ml-1">
              {goalProgress.stages.map((s) => (
                <span
                  key={s.title}
                  className={`h-1.5 w-3.5 rounded-full ${
                    s.completed ? 'bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.85)]' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {prepBonus > 0 && (
            <span className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200 backdrop-blur-xl">
              <Zap className="h-3 w-3" />+{prepBonus}% Weekend Prep Active
            </span>
          )}
        </div>
      </div>

      {/* FLOATING TOASTS (Ledger / Focus / Goal) */}
      <div className="pointer-events-none fixed inset-x-0 top-36 z-30 flex flex-col items-center gap-1.5 px-4 text-center">
        <AnimatePresence>
          {ledgerToast && (
            <motion.div
              key="ledger"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="font-mono-meta rounded-2xl border border-emerald-400/45 bg-zinc-950/90 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
            >
              {ledgerToast}
            </motion.div>
          )}
          {toast && (
            <motion.div
              key="toast"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-2xl border border-cyan-400/50 bg-cyan-950/90 px-4 py-1.5 text-xs font-semibold text-cyan-100 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
            >
              ⚡ {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* LAYER 2: EDITORIAL STORY CARD + WEEKEND FOCUS + 3D FANNED MONTHLY CARDS */}
      {/* Scrolls when the chapter is taller than the space under the header; mt-auto keeps short chapters
          resting at the bottom without pushing the start of tall ones out of reach (justify-end did). */}
      <main
        ref={storyScrollRef}
        className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1220px] flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-4 sm:px-6"
      >
        <div className="mx-auto mt-auto w-full max-w-4xl">
          {/* Story Card */}
          <motion.div
            key={`month-${month}-${half}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            onClick={() => setSkippedMonth(month * 10 + half)}
            className="cursor-pointer rounded-3xl border border-white/16 bg-zinc-950/70 px-5 py-4 backdrop-blur-2xl shadow-[0_20px_60px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.16)] sm:px-7 sm:py-5"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-amber-300/90">
                {half === 1 ? 'Early' : 'Late'} {meta.name} · {meta.seasonLabel} · {player.city}
              </span>
              <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                {trackDef.label}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {chapter.title}
            </h1>

            <p className="font-prose mt-2 text-[16px] sm:text-[18px] leading-[1.7] text-zinc-100">
              <TypewriterLine
                key={`txt-${month}-${half}`}
                text={chapter.description}
                speed={typeSpeedMs}
                skipped={textSpeed === 'instant' || skippedMonth === month * 10 + half}
              />
            </p>

            {/* On-Stage Local Cast Dialogue */}
            {activeCast && chapter.castLine && (
              <div className="mt-3 flex items-start gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-950/35 px-3.5 py-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-gradient-to-br text-xs font-bold ${activeCast.avatarHue}`}
                >
                  {activeCast.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-cyan-100">
                      {activeCast.name}
                      <span className="font-mono-meta ml-1.5 text-[9px] uppercase tracking-[0.14em] text-cyan-300/75">
                        {activeCast.roleLabel}
                      </span>
                    </span>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 w-1.5 rounded-full ${
                            i < activeCast.bond ? 'bg-amber-400' : 'bg-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="font-prose mt-0.5 text-sm italic text-zinc-200/95">
                    {chapter.castLine}
                  </p>
                </div>
              </div>
            )}
          </motion.div>

          {/* Weekend Focus Actions Bar */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/12 bg-zinc-950/65 px-3.5 py-2 backdrop-blur-xl">
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">
                Weekend Focus ({focusPoints}/2)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WEEKEND_ACTIONS.map((wa) => {
                const disabled = focusPoints <= 0;
                return (
                  <button
                    key={wa.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => performWeekendAction(wa.id)}
                    className={`font-mono-meta inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] transition-all ${
                      disabled
                        ? 'cursor-not-allowed border-white/10 bg-white/[0.03] text-zinc-600'
                        : 'border-white/20 bg-white/[0.07] text-zinc-100 hover:border-cyan-300 hover:bg-cyan-400/20 hover:text-white active:scale-95'
                    }`}
                  >
                    <span>{wa.label}</span>
                    <span className="text-[9px] font-normal text-zinc-400">{wa.effect}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3D FANNED MONTHLY DECISION CARDS */}
        <div className="w-full pt-1">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.26em] text-amber-300/90">
              {month === 12 ? 'Your Final Decision' : `${half === 1 ? 'Early' : 'Late'} ${meta.name} Crossroads`}
            </span>
            <span className="font-mono-meta hidden sm:inline text-[10px] uppercase tracking-[0.18em] text-zinc-400">
              Keys A–{String.fromCharCode(64 + chapter.choices.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {chapter.choices.map((choice, idx) => {
              const locked = Boolean(choice.requiresCash && player.cash < choice.requiresCash);
              const odds = !locked ? computeChoiceOdds(choice, player, prepBonus) : null;
              const synergy = getChoiceSynergy(choice, player);
              const isHovered = hoveredCardId === choice.id;
              const angle = getFanAngle(idx, chapter.choices.length);
              const chips = renderEffectsChips(choice);

              return (
                <motion.button
                  key={choice.id}
                  type="button"
                  disabled={locked}
                  onClick={() => !locked && selectMonthlyChoice(choice.id)}
                  onMouseEnter={() => setHoveredCardId(choice.id)}
                  onMouseLeave={() => setHoveredCardId(null)}
                  initial={{ opacity: 0, y: 24, rotate: angle }}
                  animate={{
                    opacity: locked ? 0.45 : 1,
                    y: isHovered && !locked ? -10 : 0,
                    rotate: isHovered && !locked ? 0 : angle,
                    scale: isHovered && !locked ? 1.025 : 1,
                  }}
                  transition={{ delay: idx * 0.05, type: 'spring', stiffness: 340, damping: 26 }}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left backdrop-blur-2xl transition-shadow ${
                    locked
                      ? 'cursor-not-allowed border-white/10 bg-zinc-950/75'
                      : choice.isWildcard
                        ? isHovered
                          ? 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-950/85 to-zinc-950/92 shadow-[0_22px_55px_rgba(232,121,249,0.34)]'
                          : 'border-fuchsia-400/45 bg-gradient-to-b from-fuchsia-950/70 to-zinc-950/85 shadow-[0_14px_34px_rgba(0,0,0,0.68)]'
                        : isHovered
                          ? 'border-amber-300/85 bg-zinc-950/90 shadow-[0_20px_50px_rgba(251,191,36,0.24)]'
                          : 'border-white/18 bg-zinc-950/78 shadow-[0_14px_34px_rgba(0,0,0,0.65)]'
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      {choice.isWildcard ? (
                        <span className="font-mono-meta inline-flex items-center gap-1 rounded-lg border border-fuchsia-400/50 bg-fuchsia-400/20 px-2 py-0.5 text-[10px] font-bold uppercase text-fuchsia-200">
                          <Flame className="h-3 w-3" />
                          Wildcard
                        </span>
                      ) : (
                        <span className="font-mono-meta inline-flex h-6 w-6 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-400/12 text-[11px] font-bold text-amber-300">
                          {String.fromCharCode(65 + idx)}
                        </span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {odds !== null && (
                          <span
                            className={`font-mono-meta inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              odds >= 70
                                ? 'border-emerald-400/55 bg-emerald-400/18 text-emerald-200'
                                : odds >= 55
                                  ? 'border-amber-400/55 bg-amber-400/18 text-amber-200'
                                  : 'border-rose-400/55 bg-rose-500/18 text-rose-200'
                            }`}
                          >
                            <Dices className="h-3 w-3" />
                            {odds}%
                          </span>
                        )}
                        {locked && <Lock className="h-3.5 w-3.5 text-zinc-500" />}
                      </div>
                    </div>

                    <h4 className="text-[15px] font-bold leading-snug text-white group-hover:text-amber-100">
                      {choice.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-300/85">
                      {choice.description}
                    </p>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
                    {!locked && synergy.matches > 0 && (
                      <span
                        title="This card suits your role or strengths"
                        className="font-mono-meta rounded-md border border-fuchsia-400/45 bg-fuchsia-400/18 px-1.5 py-0.5 text-[9px] font-bold uppercase text-fuchsia-200"
                      >
                        ✦ Synergy {synergy.oddsBonus > 0 ? `+${synergy.oddsBonus}%` : `+${synergy.energyBonus} Energy`}
                      </span>
                    )}
                    {locked && choice.requiresCash && (
                      <span className="font-mono-meta rounded-md border border-white/15 bg-black/40 px-1.5 py-0.5 text-[9px] uppercase text-zinc-400">
                        Needs ${choice.requiresCash.toLocaleString()}
                      </span>
                    )}
                    {!locked &&
                      chips.map((ch) => (
                        <span
                          key={ch.label}
                          className={`font-mono-meta rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            ch.tone === 'good'
                              ? 'border-emerald-400/35 bg-emerald-400/12 text-emerald-200'
                              : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                          }`}
                        >
                          {ch.label}
                        </span>
                      ))}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Local Circle Drawer */}
      <AnimatePresence>
        {showCircle && (
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            className="fixed top-20 right-4 z-40 max-h-[calc(100dvh-6rem)] w-[320px] max-w-[90vw] overflow-y-auto rounded-2xl border border-cyan-400/35 bg-zinc-950/92 p-4 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-mono-meta text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
                Your {player.city} Circle
              </span>
              <button onClick={() => setShowCircle(false)} className="rounded-lg p-1 text-zinc-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {cast.map((m) => (
                <div key={m.id} className="rounded-xl border border-white/10 bg-black/50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{m.name}</span>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i < m.bond ? 'bg-amber-400' : 'bg-zinc-700'}`} />
                      ))}
                    </div>
                  </div>
                  <div className="font-mono-meta text-[9px] uppercase tracking-[0.14em] text-zinc-400 mt-0.5">
                    {m.roleLabel}
                  </div>
                  <p className="font-prose mt-1 text-xs italic text-zinc-400">{m.lastLine}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LAYER 3: OVERLAYS */}
      <AnimatePresence>
        {showRewindFlash && (
          <motion.div
            key="rewind-flash"
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none fixed inset-0 z-50"
            style={{
              background: 'radial-gradient(circle at center, rgba(34,211,238,0.4) 0%, transparent 70%)',
            }}
          />
        )}
        {actCard && <ActTitleCard key={actCard.id} card={actCard} onComplete={() => setActCard(null)} />}
        {!actCard && pendingRoll && (
          <RiskRollModal
            key={pendingRoll.roll.id}
            roll={pendingRoll.roll}
            fateSparks={fateSparks}
            onUseSpark={useSparkOnRoll}
            onDismiss={dismissRollAndAdvance}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default YearGameScreen;
