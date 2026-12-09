import { useEffect, useState } from 'react';
import type { GameView } from '@/types/game';
import { SUPPORTED_CITIES } from '@/data/cityProfiles';
import CitySkyline from '@/components/panels/CitySkyline';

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
};

const SKY_STOPS: SkyStop[] = [
  { age: 0,  top: '#1e3a5f', mid: '#38bdf8', horizon: '#fde68a', glow: 'rgba(253, 224, 71, 0.35)', isNight: false },
  { age: 10, top: '#0c4a6e', mid: '#0284c7', horizon: '#7dd3fc', glow: 'rgba(125, 211, 252, 0.3)', isNight: false },
  { age: 20, top: '#0f172a', mid: '#1d4ed8', horizon: '#38bdf8', glow: 'rgba(56, 189, 248, 0.25)', isNight: false },
  { age: 34, top: '#090d1f', mid: '#1e1b4b', horizon: '#4338ca', glow: 'rgba(129, 140, 248, 0.24)', isNight: true },
  { age: 48, top: '#060812', mid: '#171738', horizon: '#312e81', glow: 'rgba(99, 102, 241, 0.22)', isNight: true },
  { age: 62, top: '#1c1917', mid: '#9a3412', horizon: '#f59e0b', glow: 'rgba(251, 191, 36, 0.38)', isNight: false },
  { age: 74, top: '#0c0a09', mid: '#451a03', horizon: '#b45309', glow: 'rgba(217, 119, 6, 0.28)', isNight: true },
  { age: 85, top: '#020617', mid: '#0f172a', horizon: '#1e1b4b', glow: 'rgba(148, 163, 184, 0.2)', isNight: true },
];

// Deterministic seeded particle lists so renders stay 100% pure
function seeded(i: number, salt: number): number {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const STARS = Array.from({ length: 52 }, (_, i) => ({
  id: i,
  left: seeded(i, 1) * 100,
  top: seeded(i, 2) * 58,
  size: seeded(i, 3) > 0.8 ? 2.5 : seeded(i, 4) > 0.45 ? 1.8 : 1.2,
  delay: seeded(i, 5) * 5,
  duration: 2.5 + seeded(i, 6) * 3.5,
}));

const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  top: 7 + i * 9 + seeded(i, 10) * 5,
  width: 24 + seeded(i, 11) * 26,
  height: 5 + seeded(i, 12) * 4,
  duration: 55 + seeded(i, 13) * 55,
  delay: -seeded(i, 14) * 60,
  opacity: 0.08 + seeded(i, 15) * 0.1,
}));

const RAIN_DROPS = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  left: seeded(i, 20) * 110 - 5,
  height: 36 + seeded(i, 21) * 44,
  duration: 0.7 + seeded(i, 22) * 0.6,
  delay: -seeded(i, 23) * 1.5,
  opacity: 0.18 + seeded(i, 24) * 0.28,
}));

const GOLD_MOTES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: seeded(i, 30) * 100,
  size: 2 + seeded(i, 31) * 3.5,
  duration: 6 + seeded(i, 32) * 8,
  delay: -seeded(i, 33) * 10,
}));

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
  // Slowly cycle iconic skylines on the Title Screen for a living horizon
  const [titleCityIndex, setTitleCityIndex] = useState(0);

  useEffect(() => {
    if (currentView !== 'title') return;
    const timer = window.setInterval(() => {
      setTitleCityIndex((prev) => (prev + 1) % SUPPORTED_CITIES.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [currentView]);

  const activeCity =
    currentView === 'title'
      ? SUPPORTED_CITIES[titleCityIndex]
      : city || 'Tokyo';

  const effectiveAge =
    currentView === 'title'
      ? 62 // warm golden twilight on Title Screen
      : currentView === 'create'
        ? 12 // bright morning horizon during creation
        : currentView === 'summary'
          ? 78 // serene starlit dusk on Summary
          : age;

  let sky = sampleSky(effectiveAge);

  if (weather === 'crisis') {
    sky = {
      age: effectiveAge,
      top: '#09090b',
      mid: '#2a0f14',
      horizon: '#521b22',
      glow: 'rgba(239, 68, 68, 0.25)',
      isNight: true,
    };
  } else if (weather === 'breakthrough') {
    sky = {
      age: effectiveAge,
      top: '#1c1408',
      mid: '#78350f',
      horizon: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.45)',
      isNight: false,
    };
  } else if (weather === 'relive') {
    sky = {
      age: effectiveAge,
      top: '#060a18',
      mid: '#162447',
      horizon: '#0891b2',
      glow: 'rgba(34, 211, 238, 0.32)',
      isNight: true,
    };
  }

  // Sun/Moon arc position across the sky
  const progress = Math.max(0, Math.min(1, effectiveAge / 85));
  const orbX = 14 + progress * 72; // 14% -> 86%
  const orbY = 44 - Math.sin(progress * Math.PI) * 30; // rises in mid-arc

  const starOpacity =
    weather === 'crisis'
      ? 0.15
      : sky.isNight
        ? 0.9
        : effectiveAge > 55
          ? 0.35
          : 0.08;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Dynamic Sky Gradient */}
      <div
        className="absolute inset-0 transition-all duration-1000 ease-out"
        style={{
          background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 52%, ${sky.horizon} 100%)`,
        }}
      />

      {/* Atmospheric Celestial Glow + Sun/Moon Orb */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-1000 ease-out"
        style={{
          left: `${orbX}%`,
          top: `${orbY}%`,
          width: 'clamp(220px, 34vw, 480px)',
          height: 'clamp(220px, 34vw, 480px)',
          background: `radial-gradient(circle, ${sky.glow} 0%, transparent 70%)`,
        }}
      />
      {weather !== 'crisis' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-1000 ease-out"
          style={{
            left: `${orbX}%`,
            top: `${orbY}%`,
            width: sky.isNight ? '34px' : '46px',
            height: sky.isNight ? '34px' : '46px',
            background: sky.isNight
              ? 'radial-gradient(circle at 35% 35%, #f8fafc 0%, #cbd5e1 65%, rgba(203,213,225,0.2) 100%)'
              : 'radial-gradient(circle, #fef9c3 0%, #fde047 55%, rgba(251,191,36,0.15) 100%)',
            boxShadow: sky.isNight
              ? '0 0 32px rgba(226, 232, 240, 0.55)'
              : '0 0 48px rgba(253, 224, 71, 0.75)',
            opacity: weather === 'breakthrough' ? 0.95 : 0.75,
          }}
        />
      )}

      {/* Twinkling Starfield */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: starOpacity }}
      >
        {STARS.map((star) => (
          <div
            key={star.id}
            className="backdrop-twinkle absolute rounded-full bg-white"
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
            }}
          />
        ))}
      </div>

      {/* Drifting Atmospheric Clouds */}
      <div className="absolute inset-0 overflow-hidden">
        {CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            className="backdrop-cloud absolute rounded-full blur-2xl"
            style={{
              top: `${cloud.top}%`,
              width: `${cloud.width}vw`,
              height: `${cloud.height}vh`,
              opacity: weather === 'crisis' ? cloud.opacity * 1.9 : cloud.opacity,
              background:
                weather === 'crisis'
                  ? 'linear-gradient(90deg, transparent, rgba(24,24,27,0.85), transparent)'
                  : sky.isNight
                    ? 'linear-gradient(90deg, transparent, rgba(148,163,184,0.35), transparent)'
                    : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)',
              animationDuration: `${cloud.duration}s`,
              animationDelay: `${cloud.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Breakthrough Radiant Light Beams */}
      {weather === 'breakthrough' && (
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background:
              'conic-gradient(from 165deg at 50% 0%, transparent 0deg, rgba(253,224,71,0.35) 14deg, transparent 28deg, rgba(251,191,36,0.25) 44deg, transparent 60deg)',
          }}
        />
      )}

      {/* Crisis Diagonal Rain */}
      {weather === 'crisis' && (
        <div className="absolute inset-0 overflow-hidden">
          {RAIN_DROPS.map((drop) => (
            <div
              key={drop.id}
              className="backdrop-rain absolute w-px bg-gradient-to-b from-transparent via-red-200/60 to-transparent"
              style={{
                left: `${drop.left}%`,
                height: `${drop.height}px`,
                opacity: drop.opacity,
                animationDuration: `${drop.duration}s`,
                animationDelay: `${drop.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Floating Ambient / Breakthrough / Relive Motes */}
      {(weather === 'breakthrough' || weather === 'relive' || currentView === 'title') && (
        <div className="absolute inset-0 overflow-hidden">
          {GOLD_MOTES.map((mote) => (
            <div
              key={mote.id}
              className="backdrop-mote absolute bottom-0 rounded-full"
              style={{
                left: `${mote.left}%`,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                background:
                  weather === 'relive'
                    ? 'rgba(34, 211, 238, 0.7)'
                    : 'rgba(251, 191, 36, 0.75)',
                boxShadow:
                  weather === 'relive'
                    ? '0 0 8px rgba(34, 211, 238, 0.8)'
                    : '0 0 8px rgba(251, 191, 36, 0.8)',
                animationDuration: `${mote.duration}s`,
                animationDelay: `${mote.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Horizon Atmospheric Mist */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44vh] transition-all duration-1000"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${sky.glow} 55%, rgba(6, 6, 10, 0.92) 100%)`,
        }}
      />

      {/* Full-Bleed Panoramic City Skyline */}
      <div className="absolute inset-x-0 bottom-0 h-[36vh] min-h-[190px] max-h-[380px] opacity-90 transition-opacity duration-1000">
        <svg
          viewBox="0 0 96 54"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <pattern
              id="backdrop-night-windows"
              width="4"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <rect x="0.8" y="1" width="1.1" height="1.4" fill="#fde68a" opacity="0.65" />
              <rect x="2.4" y="2.8" width="1" height="1.2" fill="#fef3c7" opacity="0.4" />
            </pattern>
          </defs>
          <CitySkyline
            city={activeCity}
            foregroundColor={weather === 'crisis' ? '#12080a' : '#09090d'}
            backgroundColor={weather === 'crisis' ? '#241015' : '#181825'}
            isNight={sky.isNight || weather === 'crisis'}
            windowsPatternId="backdrop-night-windows"
            maskIdSuffix="living-backdrop"
          />
          <rect x="0" y="45.5" width="96" height="9" fill="#060609" />
        </svg>
      </div>

      {/* Subtle Readability Vignette so glass panels & typography always stay crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(5, 5, 10, 0.22) 0%, rgba(5, 5, 10, 0.62) 100%)',
        }}
      />
    </div>
  );
};

export default LivingBackdrop;
