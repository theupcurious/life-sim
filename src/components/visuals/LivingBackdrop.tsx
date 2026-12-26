import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { GameView } from '@/types/game';
import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import { getCityVisualSignature } from '@/data/cityArtwork';
import AtmosphericCanvas from './AtmosphericCanvas';

export type AtmosphereWeather = 'clear' | 'crisis' | 'breakthrough' | 'relive';

interface LivingBackdropProps {
  currentView: GameView;
  age: number;
  city: string;
  weather: AtmosphereWeather;
}

type SkyStop = {
  age: number;
  top: string;
  mid: string;
  horizon: string;
  glow: string;
  isNight: boolean;
  tintOpacity: number;
};

const SKY_STOPS: SkyStop[] = [
  { age: 0,  top: '#0c2340', mid: '#1d6fa5', horizon: '#f59e0b', glow: 'rgba(253, 224, 71, 0.32)', isNight: false, tintOpacity: 0.42 },
  { age: 12, top: '#082f49', mid: '#0369a1', horizon: '#38bdf8', glow: 'rgba(125, 211, 252, 0.28)', isNight: false, tintOpacity: 0.38 },
  { age: 24, top: '#090d1f', mid: '#1e3a8a', horizon: '#38bdf8', glow: 'rgba(56, 189, 248, 0.26)', isNight: false, tintOpacity: 0.48 },
  { age: 38, top: '#050816', mid: '#1e1b4b', horizon: '#4338ca', glow: 'rgba(129, 140, 248, 0.24)', isNight: true, tintOpacity: 0.56 },
  { age: 52, top: '#070712', mid: '#1c1938', horizon: '#4c1d95', glow: 'rgba(168, 85, 247, 0.22)', isNight: true, tintOpacity: 0.56 },
  { age: 64, top: '#1c120c', mid: '#7c2d12', horizon: '#f59e0b', glow: 'rgba(251, 191, 36, 0.36)', isNight: false, tintOpacity: 0.44 },
  { age: 76, top: '#0c0807', mid: '#451a03', horizon: '#b45309', glow: 'rgba(217, 119, 6, 0.28)', isNight: true, tintOpacity: 0.54 },
  { age: 88, top: '#020617', mid: '#0f172a', horizon: '#1e1b4b', glow: 'rgba(148, 163, 184, 0.2)', isNight: true, tintOpacity: 0.62 },
];

const FALLBACK_CITY_SCENES: Record<string, string> = {
  Tokyo: '/scenes/career.jpg',
  Seoul: '/scenes/career.jpg',
  Beijing: '/scenes/reflection.jpg',
  Shanghai: '/scenes/travel.jpg',
  London: '/scenes/creative.jpg',
  'New York': '/scenes/career.jpg',
  'San Francisco': '/scenes/creative.jpg',
  Toronto: '/scenes/education.jpg',
  Singapore: '/scenes/travel.jpg',
};

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}

function sampleSky(age: number): SkyStop {
  if (age <= SKY_STOPS[0].age) return SKY_STOPS[0];
  const last = SKY_STOPS[SKY_STOPS.length - 1];
  if (age >= last.age) return last;

  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const a = SKY_STOPS[i];
    const b = SKY_STOPS[i + 1];
    if (age >= a.age && age < b.age) {
      const t = (age - a.age) / (b.age - a.age);
      return {
        age,
        top: lerpHex(a.top, b.top, t),
        mid: lerpHex(a.mid, b.mid, t),
        horizon: lerpHex(a.horizon, b.horizon, t),
        glow: t < 0.5 ? a.glow : b.glow,
        isNight: t < 0.5 ? a.isNight : b.isNight,
        tintOpacity: a.tintOpacity + (b.tintOpacity - a.tintOpacity) * t,
      };
    }
  }
  return last;
}

const LivingBackdrop: React.FC<LivingBackdropProps> = ({
  currentView,
  age,
  city,
  weather,
}) => {
  const [titleCityIndex, setTitleCityIndex] = useState(0);
  const [failedVistas, setFailedVistas] = useState<Record<string, boolean>>({});
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (currentView !== 'title') return;
    const timer = window.setInterval(() => {
      setTitleCityIndex((prev) => (prev + 1) % SUPPORTED_CITIES.length);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [currentView]);

  // Subtle pointer parallax across the full viewport
  useEffect(() => {
    let raf = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setPointerOffset({ x: nx, y: ny });
      });
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const activeCity =
    currentView === 'title'
      ? SUPPORTED_CITIES[titleCityIndex]
      : city || 'Tokyo';

  const sig = getCityVisualSignature(activeCity);
  const effectiveAge =
    currentView === 'title'
      ? 62
      : currentView === 'create'
        ? 14
        : currentView === 'summary'
          ? 76
          : age;

  let sky = sampleSky(effectiveAge);

  if (weather === 'crisis') {
    sky = {
      age: effectiveAge,
      top: '#09070a',
      mid: '#2a0d14',
      horizon: '#521822',
      glow: 'rgba(239, 68, 68, 0.28)',
      isNight: true,
      tintOpacity: 0.72,
    };
  } else if (weather === 'breakthrough') {
    sky = {
      age: effectiveAge,
      top: '#181006',
      mid: '#78350f',
      horizon: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.45)',
      isNight: false,
      tintOpacity: 0.42,
    };
  } else if (weather === 'relive') {
    sky = {
      age: effectiveAge,
      top: '#04091a',
      mid: '#102447',
      horizon: '#0891b2',
      glow: 'rgba(34, 211, 238, 0.34)',
      isNight: true,
      tintOpacity: 0.58,
    };
  }

  const vistaSrc = failedVistas[activeCity]
    ? FALLBACK_CITY_SCENES[activeCity] ?? '/scenes/career.jpg'
    : sig.vistaSrc;

  // Parallax transform for the panoramic painted backdrop
  const bgTx = -pointerOffset.x * 14;
  const bgTy = -pointerOffset.y * 9;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-zinc-950"
    >
      {/* Full-bleed Painted Panoramic Vista with Smooth Crossfade & Ken Burns + Parallax */}
      <div
        className="absolute -inset-6 transition-transform duration-700 ease-out will-change-transform"
        style={{
          transform: `translate3d(${bgTx}px, ${bgTy}px, 0) scale(1.06)`,
        }}
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={`${activeCity}-${vistaSrc}`}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <img
              src={vistaSrc}
              alt=""
              onError={() => {
                if (!failedVistas[activeCity]) {
                  setFailedVistas((prev) => ({ ...prev, [activeCity]: true }));
                }
              }}
              className={`scene-ken-burns h-full w-full object-cover object-center transition-all duration-1000 ${
                weather === 'crisis'
                  ? 'saturate-[0.35] contrast-125 brightness-[0.42]'
                  : weather === 'relive'
                    ? 'hue-rotate-[165deg] saturate-110 brightness-[0.58]'
                    : currentView === 'title'
                      ? 'brightness-[0.68] saturate-[1.15]'
                      : 'brightness-[0.48] saturate-[1.08]'
              }`}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Dynamic Time-of-Day & Weather Color Grading Wash */}
      <div
        className="absolute inset-0 transition-all duration-1000 ease-out"
        style={{
          opacity: sky.tintOpacity,
          background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 55%, ${sky.horizon} 100%)`,
          mixBlendMode: 'multiply',
        }}
      />

      {/* City Atmospheric Dual-Tone Ambient Bloom */}
      <div
        className="absolute inset-0 transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse 70% 55% at 22% 18%, ${sig.primaryGlow} 0%, transparent 70%), radial-gradient(ellipse 65% 55% at 82% 82%, ${sig.secondaryGlow} 0%, transparent 72%)`,
          mixBlendMode: 'screen',
          opacity: weather === 'crisis' ? 0.25 : 0.72,
        }}
      />

      {/* Real-time 60fps Canvas Atmospheric Particle & Volumetric Lighting Engine */}
      <div className="absolute inset-0">
        <AtmosphericCanvas
          city={activeCity}
          weather={weather}
          isNight={sky.isNight || weather === 'crisis'}
          mode="backdrop"
          pointerOffset={pointerOffset}
        />
      </div>

      {/* Anamorphic Horizon Bloom Line */}
      <div
        className="absolute inset-x-0 bottom-0 h-[38vh] transition-all duration-1000"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${sky.glow} 52%, rgba(4, 4, 8, 0.92) 100%)`,
        }}
      />

      {/* Cinematic Vignette for crisp typography & liquid-glass depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(5, 6, 12, 0.14) 0%, rgba(4, 5, 10, 0.68) 100%)',
        }}
      />

      {/* Subtle 2027 Filmic Grain Overlay */}
      <div className="film-grain-overlay absolute inset-0 opacity-[0.045]" />

      {/* Title Screen Live Horizon Badge */}
      {currentView === 'title' && (
        <div className="fixed bottom-4 left-4 z-10 hidden sm:flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 backdrop-blur-md">
          <span
            className="h-1.5 w-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: sig.particleColors[0] }}
          />
          <span className="font-mono-meta text-[10px] uppercase tracking-[0.22em] text-zinc-300">
            Horizon · {activeCity}
          </span>
        </div>
      )}
    </div>
  );
};

export default LivingBackdrop;
