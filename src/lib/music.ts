// Adaptive procedural ambient soundtrack powered by Web Audio API.
// Uses a stereo convolution reverb, warm detuned pads, sub-bass, and felt-piano arpeggios
// that evolve smoothly with the player's screen, life stage, and city.

export type MusicMood =
  | 'title'
  | 'childhood'
  | 'youngAdult'
  | 'midlife'
  | 'elder'
  | 'relive'
  | 'summary';

export const MOOD_LABELS: Record<MusicMood, string> = {
  title: 'Horizon',
  childhood: 'Sunlight & Wonder',
  youngAdult: 'City Pulse',
  midlife: 'Weight & Depth',
  elder: 'Golden Dusk',
  relive: 'Time Rewind',
  summary: 'Elegy',
};

interface MoodConfig {
  bpm: number;
  // MIDI note numbers for a 4-chord progression (each chord is [bass, ...voicing])
  chords: number[][];
  // Scale notes (MIDI) for gentle felt-piano melodic motifs
  melodyScale: number[];
  padCutoff: number;
  padGain: number;
  pianoGain: number;
  arpeggioDensity: number; // 0..1 probability of playing a note on each 8th step
}

const MOOD_CONFIGS: Record<MusicMood, MoodConfig> = {
  title: {
    bpm: 64,
    chords: [
      [50, 62, 66, 69, 73], // Dmaj7
      [47, 59, 62, 66, 69], // Bm7
      [43, 59, 62, 66, 71], // Gmaj9
      [45, 57, 61, 64, 69], // Aadd9
    ],
    melodyScale: [62, 64, 66, 69, 71, 73, 74, 78, 81],
    padCutoff: 950,
    padGain: 0.13,
    pianoGain: 0.11,
    arpeggioDensity: 0.55,
  },
  childhood: {
    bpm: 78,
    chords: [
      [48, 60, 64, 67, 74], // Cmaj9
      [41, 57, 60, 64, 69], // Fmaj7
      [45, 60, 64, 67, 71], // Am9
      [43, 59, 62, 67, 71], // G6
    ],
    melodyScale: [67, 69, 72, 74, 76, 79, 81, 84],
    padCutoff: 1350,
    padGain: 0.11,
    pianoGain: 0.12,
    arpeggioDensity: 0.68,
  },
  youngAdult: {
    bpm: 88,
    chords: [
      [51, 63, 67, 70, 74], // Ebmaj7
      [48, 60, 63, 67, 74], // Cm9
      [44, 60, 63, 67, 70], // Abmaj7
      [46, 58, 62, 65, 70], // Bb6
    ],
    melodyScale: [63, 65, 67, 70, 72, 74, 75, 79],
    padCutoff: 1500,
    padGain: 0.12,
    pianoGain: 0.125,
    arpeggioDensity: 0.78,
  },
  midlife: {
    bpm: 72,
    chords: [
      [45, 57, 60, 64, 71], // Am9
      [41, 57, 60, 64, 67], // Fmaj9
      [48, 60, 64, 67, 74], // Cmaj9
      [40, 55, 59, 62, 67], // Em7
    ],
    melodyScale: [60, 62, 64, 67, 69, 71, 72, 76],
    padCutoff: 1050,
    padGain: 0.14,
    pianoGain: 0.11,
    arpeggioDensity: 0.58,
  },
  elder: {
    bpm: 58,
    chords: [
      [43, 59, 62, 66, 69], // Gmaj9
      [40, 55, 59, 62, 66], // Em9
      [48, 60, 64, 67, 71], // Cmaj7
      [50, 57, 62, 66, 69], // D6
    ],
    melodyScale: [62, 64, 66, 67, 71, 74, 76, 78],
    padCutoff: 850,
    padGain: 0.135,
    pianoGain: 0.1,
    arpeggioDensity: 0.42,
  },
  relive: {
    bpm: 68,
    chords: [
      [50, 62, 64, 69, 73], // Dsus2(maj7)
      [45, 57, 61, 64, 71], // Aadd9
      [47, 59, 62, 66, 73], // Bm9
      [43, 59, 62, 66, 74], // Gmaj9
    ],
    melodyScale: [69, 71, 73, 74, 76, 78, 81, 85],
    padCutoff: 1250,
    padGain: 0.125,
    pianoGain: 0.115,
    arpeggioDensity: 0.65,
  },
  summary: {
    bpm: 54,
    chords: [
      [41, 57, 60, 64, 69], // Fmaj7
      [48, 60, 64, 67, 74], // Cmaj9
      [45, 57, 60, 64, 67], // Am7
      [43, 59, 62, 67, 74], // Gadd9
    ],
    melodyScale: [60, 62, 64, 67, 69, 72, 74, 76],
    padCutoff: 820,
    padGain: 0.145,
    pianoGain: 0.1,
    arpeggioDensity: 0.38,
  },
};

// Subtle city tonal transposition (in semitones) so each city feels distinct
const CITY_TRANSPOSE: Record<string, number> = {
  Tokyo: 0,
  Seoul: 4,
  Beijing: -2,
  Shanghai: 2,
  London: -4,
  'New York': -3,
  'San Francisco': 1,
  Toronto: -1,
  Singapore: 3,
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createReverbImpulse(ctx: AudioContext, duration = 3.2, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const channelData = buffer.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      // Warm low-passed noise tail
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      channelData[i] = last * env * 0.6;
    }
  }

  return buffer;
}

class AdaptiveMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private schedulerTimer: number | null = null;

  private enabled = true;
  private volume = 0.7;
  private isPlaying = false;
  private mood: MusicMood = 'title';
  private transpose = 0;

  private stepIndex = 0;
  private chordIndex = 0;
  private lastMelodyIndex = 2;
  private unlockListenersBound = false;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.fadeOutAndStop();
    } else {
      this.ensureStarted();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain && this.isPlaying && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.55, this.ctx.currentTime, 0.2);
    }
  }

  public setContext(mood: MusicMood, city?: string) {
    const nextTranspose = city && city in CITY_TRANSPOSE ? CITY_TRANSPOSE[city] : 0;
    const moodChanged = this.mood !== mood;
    this.mood = mood;
    this.transpose = nextTranspose;

    if (moodChanged && this.isPlaying) {
      // Trigger a fresh gentle pad swell on the next beat
      this.stepIndex = 0;
      this.chordIndex = 0;
    }
  }

  public getMood(): MusicMood {
    return this.mood;
  }

  public bindAutoUnlock() {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;

    const unlock = () => {
      if (this.enabled) {
        this.ensureStarted();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  public ensureStarted() {
    if (!this.enabled || typeof window === 'undefined') return;

    if (!this.ctx) {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(24, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.65, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = createReverbImpulse(ctx, 3.4, 2.8);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.55, ctx.currentTime);

      dryGain.connect(compressor);
      convolver.connect(wetGain);
      wetGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Connect dry bus also into convolver for lush send
      dryGain.connect(convolver);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.dryGain = dryGain;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.stepIndex = 0;
      this.chordIndex = 0;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), this.ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(this.volume * 0.55, this.ctx.currentTime + 1.8);
      }
      this.scheduleStep();
    }
  }

  private fadeOutAndStop() {
    if (this.schedulerTimer !== null) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.isPlaying = false;

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    }
  }

  private scheduleStep() {
    if (!this.isPlaying || !this.enabled || !this.ctx || !this.dryGain) return;

    const cfg = MOOD_CONFIGS[this.mood];
    const eighthMs = (60 / cfg.bpm / 2) * 1000;
    const now = this.ctx.currentTime;

    const currentChord = cfg.chords[this.chordIndex % cfg.chords.length];
    const barStep = this.stepIndex % 16; // 2 bars (16 eighth notes) per chord

    // Trigger lush pad + sub-bass at the start of every 2-bar chord
    if (barStep === 0) {
      const chordDuration = (eighthMs * 16) / 1000;
      this.playPadChord(currentChord, now, chordDuration, cfg.padCutoff, cfg.padGain);
    }

    // Gentle felt-piano arpeggio / motif notes
    const isStrongBeat = barStep % 4 === 0;
    const shouldPlay =
      barStep === 2 ||
      barStep === 6 ||
      barStep === 10 ||
      (isStrongBeat && Math.random() < cfg.arpeggioDensity) ||
      (!isStrongBeat && Math.random() < cfg.arpeggioDensity * 0.45);

    if (shouldPlay) {
      let midi: number;
      if (barStep === 2 || barStep === 10) {
        // Chord tone shimmer
        const chordTone = currentChord[1 + (Math.floor(Math.random() * (currentChord.length - 1)))];
        midi = chordTone + (Math.random() < 0.35 ? 12 : 0);
      } else {
        // Stepwise melodic walk so melodies feel lyrical and human, never random
        const stepDelta = [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
        this.lastMelodyIndex = Math.max(
          0,
          Math.min(cfg.melodyScale.length - 1, this.lastMelodyIndex + stepDelta),
        );
        midi = cfg.melodyScale[this.lastMelodyIndex];
      }

      const velocity = isStrongBeat ? 0.9 + Math.random() * 0.15 : 0.55 + Math.random() * 0.3;
      this.playFeltPianoNote(midi + this.transpose, now + 0.02, cfg.pianoGain * velocity);
    }

    // Advance step & chord
    this.stepIndex++;
    if (this.stepIndex % 16 === 0) {
      this.chordIndex = (this.chordIndex + 1) % cfg.chords.length;
    }

    this.schedulerTimer = window.setTimeout(() => {
      this.scheduleStep();
    }, eighthMs);
  }

  private playPadChord(
    chord: number[],
    startTime: number,
    duration: number,
    cutoff: number,
    gainLevel: number,
  ) {
    if (!this.ctx || !this.dryGain) return;
    const ctx = this.ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.7, startTime);
    filter.frequency.linearRampToValueAtTime(cutoff, startTime + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(cutoff * 0.65, startTime + duration);
    filter.Q.setValueAtTime(0.7, startTime);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, startTime);
    chordGain.gain.linearRampToValueAtTime(gainLevel, startTime + Math.min(2.2, duration * 0.35));
    chordGain.gain.setValueAtTime(gainLevel * 0.92, startTime + duration * 0.72);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 1.8);

    filter.connect(chordGain);
    chordGain.connect(this.dryGain);

    chord.forEach((note, idx) => {
      const freq = midiToFreq(note + this.transpose);

      // Primary warm voice
      const oscA = ctx.createOscillator();
      oscA.type = idx === 0 ? 'sine' : 'triangle';
      oscA.frequency.setValueAtTime(freq, startTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(idx === 0 ? 0.42 : 0.22, startTime);

      oscA.connect(voiceGain);
      voiceGain.connect(filter);
      oscA.start(startTime);
      oscA.stop(startTime + duration + 2.0);

      // Subtle detuned chorus voice for upper pad notes
      if (idx > 0) {
        const oscB = ctx.createOscillator();
        oscB.type = 'sine';
        oscB.frequency.setValueAtTime(freq, startTime);
        oscB.detune.setValueAtTime(idx % 2 === 0 ? 6 : -6, startTime);

        const detuneGain = ctx.createGain();
        detuneGain.gain.setValueAtTime(0.14, startTime);

        oscB.connect(detuneGain);
        detuneGain.connect(filter);
        oscB.start(startTime);
        oscB.stop(startTime + duration + 2.0);
      }
    });
  }

  private playFeltPianoNote(midi: number, startTime: number, gainLevel: number) {
    if (!this.ctx || !this.dryGain) return;
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2800, freq * 3.8), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.4), startTime + 1.4);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainLevel, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.28, startTime + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.4);

    // Fundamental + soft 2nd harmonic for warm felt-piano/Rhodes timbre
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.16, startTime);

    osc1.connect(filter);
    osc2.connect(harmGain);
    harmGain.connect(filter);

    filter.connect(env);
    env.connect(this.dryGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + 2.5);
    osc2.stop(startTime + 2.5);
  }
}

export const musicEngine = new AdaptiveMusicEngine();

export function resolveMusicMood(params: {
  currentView: 'title' | 'create' | 'game' | 'summary';
  isReliveMode: boolean;
  age: number;
}): MusicMood {
  const { currentView, isReliveMode, age } = params;
  if (currentView === 'title' || currentView === 'create') return 'title';
  if (currentView === 'summary') return 'summary';
  if (isReliveMode) return 'relive';
  if (age < 18) return 'childhood';
  if (age < 35) return 'youngAdult';
  if (age < 60) return 'midlife';
  return 'elder';
}
