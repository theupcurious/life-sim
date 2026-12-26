import { useEffect, useRef } from 'react';
import { getCityVisualSignature, type CityAmbientTheme } from '@/data/cityArtwork';

export type AtmosphericWeather = 'clear' | 'crisis' | 'breakthrough' | 'relive';

interface AtmosphericCanvasProps {
  city: string;
  weather: AtmosphericWeather;
  isNight: boolean;
  mode?: 'backdrop' | 'stage';
  pointerOffset?: { x: number; y: number };
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  depth: number;
  alpha: number;
  phase: number;
  phaseSpeed: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  kind: 'mote' | 'petal' | 'rain' | 'snow' | 'spark';
}

interface BokehOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  depth: number;
  color: string;
  phase: number;
}

function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickParticleKind(theme: CityAmbientTheme, weather: AtmosphericWeather): Particle['kind'] {
  if (weather === 'crisis') return 'rain';
  if (weather === 'breakthrough') return 'spark';
  if (weather === 'relive') return 'mote';
  switch (theme) {
    case 'sakura':
      return 'petal';
    case 'frost-glint':
      return 'snow';
    case 'lanterns':
    case 'dusk-embers':
    case 'fireflies':
      return 'spark';
    default:
      return 'mote';
  }
}

const AtmosphericCanvas: React.FC<AtmosphericCanvasProps> = ({
  city,
  weather,
  isNight,
  mode = 'backdrop',
  pointerOffset,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (pointerOffset) {
      pointerRef.current = pointerOffset;
    }
  }, [pointerOffset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sig = getCityVisualSignature(city);
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rng = createSeededRandom(hashSeed(`${city}-${weather}-${mode}`));
    const kind = pickParticleKind(sig.ambientTheme, weather);
    const particleCount =
      mode === 'backdrop'
        ? weather === 'crisis'
          ? 78
          : 44
        : weather === 'crisis'
          ? 42
          : 22;

    const colors =
      weather === 'crisis'
        ? ['rgba(248, 113, 113, 0.5)', 'rgba(226, 232, 240, 0.42)']
        : weather === 'relive'
          ? ['#67e8f9', '#38bdf8', '#a5f3fc', '#c4b5fd']
          : weather === 'breakthrough'
            ? ['#fef08a', '#fbbf24', '#fde68a', '#ffffff']
            : sig.particleColors;

    const particles: Particle[] = Array.from({ length: particleCount }, () => {
      const depth = 0.35 + rng() * 0.95;
      const baseSize =
        kind === 'rain'
          ? 16 + rng() * 28
          : kind === 'petal'
            ? 3.2 + rng() * 4.2
            : kind === 'snow'
              ? 1.5 + rng() * 2.6
              : 1.4 + rng() * 2.8;

      let vx = (rng() - 0.5) * 14 * depth;
      let vy = (rng() - 0.5) * 10 * depth;

      if (kind === 'rain') {
        vx = -65 * depth;
        vy = (320 + rng() * 220) * depth;
      } else if (kind === 'petal') {
        vx = (14 + rng() * 18) * depth;
        vy = (12 + rng() * 18) * depth;
      } else if (kind === 'snow') {
        vx = (rng() - 0.35) * 12 * depth;
        vy = (14 + rng() * 18) * depth;
      } else if (kind === 'spark') {
        vx = (rng() - 0.5) * 12 * depth;
        vy = -(12 + rng() * 24) * depth;
      } else {
        vx = (rng() - 0.5) * 10 * depth;
        vy = -(6 + rng() * 14) * depth;
      }

      return {
        x: rng() * (width || 1200),
        y: rng() * (height || 800),
        vx,
        vy,
        size: baseSize * (mode === 'stage' ? 0.85 : 1),
        depth,
        alpha: 0.25 + rng() * 0.58,
        phase: rng() * Math.PI * 2,
        phaseSpeed: 0.8 + rng() * 2.0,
        rotation: rng() * Math.PI * 2,
        rotationSpeed: (rng() - 0.5) * 1.8,
        color: colors[Math.floor(rng() * colors.length)],
        kind,
      };
    });

    const bokehCount = mode === 'backdrop' ? 14 : 7;
    const bokehColors =
      weather === 'crisis'
        ? ['rgba(239, 68, 68, 0.12)', 'rgba(148, 163, 184, 0.1)']
        : weather === 'relive'
          ? ['rgba(34, 211, 238, 0.18)', 'rgba(129, 140, 248, 0.16)']
          : weather === 'breakthrough'
            ? ['rgba(251, 191, 36, 0.24)', 'rgba(254, 240, 138, 0.18)']
            : sig.bokehColors;

    const bokehOrbs: BokehOrb[] = Array.from({ length: bokehCount }, () => ({
      x: rng() * (width || 1200),
      y: rng() * (height || 800),
      vx: (rng() - 0.5) * 6,
      vy: (rng() - 0.5) * 4,
      radius: (mode === 'backdrop' ? 32 + rng() * 95 : 16 + rng() * 44),
      depth: 0.25 + rng() * 0.65,
      color: bokehColors[Math.floor(rng() * bokehColors.length)],
      phase: rng() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      // 1. Volumetric light shafts (clear golden / breakthrough / relive)
      if (weather !== 'crisis') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const rayCount = mode === 'backdrop' ? 3 : 2;
        for (let i = 0; i < rayCount; i++) {
          const sway = Math.sin(elapsed * 0.22 + i * 2.1) * width * 0.04;
          const originX = width * (0.24 + i * 0.28) + sway - px * 24;
          const spread = width * (mode === 'backdrop' ? 0.18 : 0.24);
          const rayGrad = ctx.createLinearGradient(originX, 0, originX + spread * 0.4, height);
          const rayColor =
            weather === 'relive'
              ? 'rgba(34, 211, 238, 0.055)'
              : weather === 'breakthrough'
                ? 'rgba(253, 224, 71, 0.095)'
                : isNight
                  ? 'rgba(125, 211, 252, 0.032)'
                  : 'rgba(254, 243, 199, 0.055)';
          rayGrad.addColorStop(0, rayColor);
          rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(originX - spread * 0.25, 0);
          ctx.lineTo(originX + spread * 0.25, 0);
          ctx.lineTo(originX + spread * 1.15, height);
          ctx.lineTo(originX - spread * 0.55, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Depth-of-field bokeh orbs
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const orb of bokehOrbs) {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        if (orb.x < -orb.radius) orb.x = width + orb.radius;
        if (orb.x > width + orb.radius) orb.x = -orb.radius;
        if (orb.y < -orb.radius) orb.y = height + orb.radius;
        if (orb.y > height + orb.radius) orb.y = -orb.radius;

        const pulse = 0.72 + 0.28 * Math.sin(elapsed * 0.7 + orb.phase);
        const drawX = orb.x - px * 28 * orb.depth;
        const drawY = orb.y - py * 18 * orb.depth;

        const g = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, orb.radius);
        g.addColorStop(0, orb.color);
        g.addColorStop(0.55, orb.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.globalAlpha = pulse * (isNight ? 0.95 : 0.7);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(drawX, drawY, orb.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Foreground & midground atmospheric particles
      for (const p of particles) {
        p.phase += p.phaseSpeed * dt;
        p.rotation += p.rotationSpeed * dt;

        const driftX = p.kind === 'rain' ? 0 : Math.sin(p.phase) * 10 * p.depth;
        p.x += (p.vx + driftX) * dt;
        p.y += p.vy * dt;

        if (p.x < -40) p.x = width + 30;
        if (p.x > width + 40) p.x = -30;
        if (p.y < -40) p.y = height + 30;
        if (p.y > height + 40) p.y = -30;

        const drawX = p.x - px * 40 * p.depth;
        const drawY = p.y - py * 26 * p.depth;
        const twinkle = 0.55 + 0.45 * Math.sin(p.phase * 1.4);

        ctx.save();
        if (p.kind === 'rain') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(0.7, p.depth * 1.15);
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX - p.size * 0.22, drawY + p.size);
          ctx.stroke();
        } else if (p.kind === 'petal') {
          ctx.translate(drawX, drawY);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = p.alpha * twinkle;
          const r = p.size * (p.kind === 'spark' ? 1.5 : 1.2);
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, r * 2.2);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.35, p.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [city, weather, isNight, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
};

export default AtmosphericCanvas;
