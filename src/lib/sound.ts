// Procedural Web Audio API sound effects — zero external audio assets required.

let audioCtx: AudioContext | null = null;
let enabled = true;

function getAudioContext(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.04,
  delay = 0,
  endFrequency?: number,
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors when blocked by autoplay policy
  }
}

export const sfx = {
  click() {
    playTone(520, 0.045, 'triangle', 0.03, 0, 380);
  },
  choice() {
    playTone(392, 0.09, 'sine', 0.04, 0, 523.25);
    playTone(523.25, 0.14, 'triangle', 0.025, 0.055);
  },
  continue() {
    playTone(330, 0.07, 'sine', 0.028, 0, 440);
  },
  milestone() {
    playTone(440, 0.18, 'sine', 0.035, 0);
    playTone(554.37, 0.2, 'sine', 0.035, 0.09);
    playTone(659.25, 0.35, 'triangle', 0.03, 0.18);
  },
  relive() {
    playTone(587.33, 0.12, 'sine', 0.035, 0, 440);
    playTone(440, 0.18, 'sine', 0.03, 0.08, 329.63);
  },
  lifeEnd() {
    playTone(261.63, 0.45, 'sine', 0.04, 0);
    playTone(329.63, 0.45, 'sine', 0.035, 0.18);
    playTone(392.0, 0.65, 'sine', 0.035, 0.36);
  },
  typeTick() {
    playTone(680 + Math.random() * 140, 0.015, 'square', 0.006);
  },
  rollTick(step = 0) {
    playTone(340 + step * 28, 0.032, 'triangle', 0.022);
  },
  rollSuccess() {
    playTone(523.25, 0.14, 'sine', 0.04, 0);
    playTone(659.25, 0.22, 'triangle', 0.035, 0.08);
  },
  rollCritical() {
    playTone(523.25, 0.14, 'sine', 0.045, 0);
    playTone(659.25, 0.16, 'sine', 0.045, 0.07);
    playTone(783.99, 0.2, 'triangle', 0.04, 0.14);
    playTone(1046.5, 0.38, 'sine', 0.04, 0.21);
  },
  rollFail() {
    playTone(220, 0.18, 'sawtooth', 0.025, 0, 165);
    playTone(155.56, 0.34, 'triangle', 0.035, 0.12, 110);
  },
  crisis() {
    playTone(146.83, 0.22, 'sawtooth', 0.03, 0, 130.81);
    playTone(138.59, 0.35, 'sawtooth', 0.028, 0.18, 98);
  },
  breakthrough() {
    playTone(392.0, 0.18, 'sine', 0.035, 0);
    playTone(493.88, 0.2, 'sine', 0.035, 0.09);
    playTone(587.33, 0.24, 'triangle', 0.035, 0.18);
    playTone(783.99, 0.42, 'sine', 0.04, 0.28);
  },
};
