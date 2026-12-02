import { musicEngine } from './musicEngine';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public sfxVolume = 0.85;

  private getContext(): AudioContext | null {
    if (this.muted || this.sfxVolume <= 0.005 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    musicEngine.unlockAndStart();
    return this.ctx;
  }

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // Ignore
      }
    }
    musicEngine.unlockAndStart();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    volume = 0.14,
    slideToFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const scaledVol = Math.max(0.001, volume * this.sfxVolume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(scaledVol, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft, quiet, pleasant tactile click for UI buttons */
  playUiClick() {
    this.playTone(540, 0.045, 'sine', 0, 0.042, 430);
  }

  /** Gentle light pop for cards, toggles, and interactive tiles */
  playPop() {
    this.playTone(460, 0.06, 'sine', 0, 0.062, 620);
  }

  /** Encouraging chime every time an exercise or step is completed correctly */
  playExerciseSuccess() {
    this.playTone(523.25, 0.13, 'triangle', 0, 0.14);
    this.playTone(659.25, 0.13, 'triangle', 0.075, 0.14);
    this.playTone(783.99, 0.2, 'triangle', 0.15, 0.16);
    this.playTone(1046.5, 0.28, 'sine', 0.22, 0.13);
  }

  playSuccess() {
    this.playExerciseSuccess();
  }

  /** Distinct celebratory fanfare when finishing all exercises in a round or winning Minesweeper */
  playRoundComplete() {
    musicEngine.duck(1400);
    const melody = [
      { f: 523.25, d: 0, dur: 0.14, t: 'triangle' as OscillatorType, v: 0.14 },
      { f: 659.25, d: 0.09, dur: 0.14, t: 'triangle' as OscillatorType, v: 0.14 },
      { f: 783.99, d: 0.18, dur: 0.14, t: 'triangle' as OscillatorType, v: 0.15 },
      { f: 1046.5, d: 0.28, dur: 0.36, t: 'triangle' as OscillatorType, v: 0.17 },
      { f: 783.99, d: 0.44, dur: 0.14, t: 'sine' as OscillatorType, v: 0.12 },
      { f: 1046.5, d: 0.54, dur: 0.44, t: 'sine' as OscillatorType, v: 0.17 },
      { f: 1318.51, d: 0.54, dur: 0.44, t: 'sine' as OscillatorType, v: 0.12 },
    ];
    melody.forEach((n) => this.playTone(n.f, n.dur, n.t, n.d, n.v));
  }

  /** Distinct crystalline magic shimmer for unlocking levels, cosmetics, or claiming treasure */
  playUnlock() {
    musicEngine.duck(1500);
    const sparkle = [
      { f: 587.33, d: 0, dur: 0.12 },
      { f: 739.99, d: 0.07, dur: 0.12 },
      { f: 880.0, d: 0.14, dur: 0.14 },
      { f: 1174.66, d: 0.21, dur: 0.2 },
      { f: 1479.98, d: 0.28, dur: 0.34 },
      { f: 1760.0, d: 0.35, dur: 0.42 },
    ];
    sparkle.forEach((n, idx) => {
      this.playTone(n.f, n.dur, idx < 3 ? 'triangle' : 'sine', n.d, 0.14);
    });
  }

  playLevelUp() {
    this.playRoundComplete();
  }

  playGentleOops() {
    this.playTone(330, 0.15, 'sine', 0, 0.09, 260);
    this.playTone(260, 0.19, 'sine', 0.11, 0.08, 220);
  }

  playJump() {
    this.playTone(280, 0.16, 'sine', 0, 0.11, 560);
  }

  playPetGiggle() {
    this.playTone(587.33, 0.09, 'sine', 0, 0.12, 740);
    this.playTone(740, 0.09, 'sine', 0.09, 0.12, 880);
    this.playTone(880, 0.16, 'triangle', 0.18, 0.13, 1046.5);
  }

  playCoin() {
    this.playTone(987.77, 0.08, 'sine', 0, 0.11);
    this.playTone(1318.51, 0.2, 'triangle', 0.07, 0.13);
  }

  playEat() {
    this.playTone(420, 0.08, 'triangle', 0, 0.11, 520);
    this.playTone(480, 0.08, 'triangle', 0.1, 0.11, 600);
    this.playTone(560, 0.14, 'sine', 0.2, 0.12, 720);
  }

  playNote(freq: number) {
    this.playTone(freq, 0.24, 'triangle', 0, 0.14);
  }

  playSixSevenGroove() {
    const beats = [
      { f: 392.0, d: 0 },
      { f: 523.25, d: 0.24 },
      { f: 392.0, d: 0.48 },
      { f: 523.25, d: 0.72 },
      { f: 392.0, d: 0.96 },
      { f: 587.33, d: 1.2 },
      { f: 659.25, d: 1.44 },
    ];
    beats.forEach((b) => {
      this.playTone(b.f, 0.16, 'triangle', b.d, 0.14);
    });
  }

  playExplosion() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playTone(150, 0.48, 'sawtooth', 0, 0.22, 34);
    this.playTone(95, 0.55, 'triangle', 0.02, 0.2, 28);

    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.14));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.42);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24 * this.sfxVolume, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    this.playTone(520, 0.42, 'sine', 0.09, 0.13, 1280);
    this.playTone(1240, 0.48, 'sine', 0.52, 0.1, 310);
  }

  /** Crystalline glass shatter SFX when Minesweeper blasts the screen */
  playGlassShatter() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Initial brittle high-frequency crack burst
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    // Scattered high-pitched glass shard tinkles
    const shardFreqs = [2450, 3120, 3890, 2780, 4240, 3560, 2940, 4620];
    shardFreqs.forEach((f, idx) => {
      const delay = 0.015 + idx * 0.042 + Math.random() * 0.025;
      this.playTone(f, 0.09 + (idx % 3) * 0.03, 'triangle', delay, 0.065 * (1 - idx * 0.06), f * 0.94);
    });
  }

  /** Crisp countdown tick for Quiz Stadium */
  playQuizTick(urgent = false) {
    this.playTone(urgent ? 880 : 660, 0.075, 'triangle', 0, urgent ? 0.11 : 0.075, urgent ? 980 : 620);
  }

  /** Playful cartoon drop sound when wrong tiles vanish */
  playTileDrop() {
    this.playTone(520, 0.24, 'triangle', 0, 0.12, 160);
    this.playTone(340, 0.28, 'sine', 0.06, 0.1, 110);
  }

  /** Realistic stretchy canvas thump + metallic coil-spring boing for the park trampoline */
  playTrampolineBounce() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume;

    // 1. Stretchy trampoline canvas thump ("thwump")
    const canvasOsc = ctx.createOscillator();
    const canvasGain = ctx.createGain();
    canvasOsc.type = 'triangle';
    canvasOsc.frequency.setValueAtTime(76, now);
    canvasOsc.frequency.exponentialRampToValueAtTime(168, now + 0.085);
    canvasOsc.frequency.exponentialRampToValueAtTime(92, now + 0.19);
    canvasGain.gain.setValueAtTime(0.001, now);
    canvasGain.gain.linearRampToValueAtTime(0.24 * vol, now + 0.014);
    canvasGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    canvasOsc.connect(canvasGain);
    canvasGain.connect(ctx.destination);
    canvasOsc.start(now);
    canvasOsc.stop(now + 0.22);

    // 2. Metallic coil-spring twang with rapid tension vibrato ("B-WOOOIIING!")
    const springOsc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const springFilter = ctx.createBiquadFilter();
    const springGain = ctx.createGain();

    springOsc.type = 'sawtooth';
    springOsc.frequency.setValueAtTime(145, now + 0.02);
    springOsc.frequency.exponentialRampToValueAtTime(410, now + 0.16);
    springOsc.frequency.exponentialRampToValueAtTime(265, now + 0.48);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(28, now + 0.02);
    lfo.frequency.linearRampToValueAtTime(18, now + 0.48);
    lfoGain.gain.setValueAtTime(52, now + 0.02);
    lfoGain.gain.exponentialRampToValueAtTime(8, now + 0.48);

    springFilter.type = 'bandpass';
    springFilter.frequency.setValueAtTime(640, now + 0.02);
    springFilter.frequency.exponentialRampToValueAtTime(1150, now + 0.18);
    springFilter.frequency.exponentialRampToValueAtTime(480, now + 0.48);
    springFilter.Q.value = 2.2;

    springGain.gain.setValueAtTime(0.001, now + 0.02);
    springGain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.055);
    springGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    lfo.connect(lfoGain);
    lfoGain.connect(springOsc.frequency);
    springOsc.connect(springFilter);
    springFilter.connect(springGain);
    springGain.connect(ctx.destination);

    lfo.start(now + 0.02);
    springOsc.start(now + 0.02);
    lfo.stop(now + 0.52);
    springOsc.stop(now + 0.52);

    // 3. Bright airy launch shimmer at the top of the bounce
    this.playTone(392, 0.18, 'sine', 0.09, 0.09, 784);
  }

  /** Big frothy water splash when falling into the Quiz Stadium pool */
  playWaterSplash() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 0.62);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (sampleRate * 0.18));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(380, now + 0.55);
    bp.Q.value = 0.85;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Cartoon water bloops
    this.playTone(360, 0.14, 'sine', 0.02, 0.15, 760);
    this.playTone(460, 0.16, 'sine', 0.11, 0.13, 920);
    this.playTone(260, 0.22, 'sine', 0.05, 0.12, 140);
  }

  /** Realistic surface-dependent footstep sound (grass, stone, wood, water, tile) */
  playFootstep(surface: 'grass' | 'stone' | 'wood' | 'water' | 'tile', isRunning = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const volScale = (isRunning ? 1.15 : 0.85) * this.sfxVolume;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    const emitNoiseBurst = (
      durSec: number,
      filterType: BiquadFilterType,
      freqHz: number,
      q: number,
      amp: number
    ) => {
      const len = Math.max(64, Math.floor(ctx.sampleRate * durSec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqHz * pitchJitter, now);
      filter.Q.value = q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(amp * volScale, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + durSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    };

    if (surface === 'stone') {
      // Crisp, solid mineral tap + tiny grit crunch
      this.playTone(680 * pitchJitter, 0.036, 'triangle', 0, 0.075 * (isRunning ? 1.15 : 0.9), 340 * pitchJitter);
      this.playTone(1380 * pitchJitter, 0.024, 'sine', 0.003, 0.042 * (isRunning ? 1.15 : 0.9), 720);
      emitNoiseBurst(0.038, 'bandpass', 1850, 1.4, 0.055);
    } else if (surface === 'wood') {
      // Hollow resonant wooden deck/bench knock
      this.playTone(255 * pitchJitter, 0.055, 'triangle', 0, 0.095 * (isRunning ? 1.15 : 0.9), 155 * pitchJitter);
      this.playTone(430 * pitchJitter, 0.035, 'sine', 0, 0.048, 280);
      emitNoiseBurst(0.032, 'lowpass', 950, 0.8, 0.035);
    } else if (surface === 'water') {
      // Wet shallow splish/ripple
      emitNoiseBurst(0.11, 'bandpass', 1250, 1.1, 0.11);
      this.playTone(420 * pitchJitter, 0.08, 'sine', 0.01, 0.055, 680 * pitchJitter);
    } else if (surface === 'tile') {
      // Soft bouncy cushioned studio platform step
      this.playTone(340 * pitchJitter, 0.048, 'sine', 0, 0.072 * (isRunning ? 1.15 : 0.9), 210);
      emitNoiseBurst(0.035, 'lowpass', 1100, 0.7, 0.038);
    } else {
      // Grass: crisp blade rustle + organic turf crunch + soft cushioned heel step
      emitNoiseBurst(0.1, 'bandpass', 1850, 0.85, 0.16);
      emitNoiseBurst(0.065, 'lowpass', 640, 0.7, 0.12);
      this.playTone(125 * pitchJitter, 0.055, 'sine', 0, 0.06, 78);
    }
  }

  /** Airy whoosh + sparkly spin for mid-air double-jump 360° somersault */
  playDoubleJumpFlip() {
    this.playTone(420, 0.14, 'sine', 0, 0.12, 860);
    this.playTone(680, 0.18, 'triangle', 0.05, 0.11, 1180);
    this.playTone(960, 0.12, 'sine', 0.14, 0.09, 1320);
  }

  /** Wooden/metallic rung step sound while climbing Parkour ladders */
  playLadderClimbStep() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(320 * jitter, 0.055, 'triangle', 0, 0.095, 420 * jitter);
    this.playTone(610 * jitter, 0.035, 'sine', 0.01, 0.05, 740);
  }

  /** Crisp celebratory chime when passing through the correct choice door */
  playDoorOpen() {
    this.playTone(587.33, 0.1, 'triangle', 0, 0.13, 880);
    this.playTone(880, 0.18, 'sine', 0.07, 0.14, 1174.66);
  }

  /** Cartoon bounce-back warning sound when pushed back on Parkour */
  playParkourPenalty() {
    this.playTone(310, 0.16, 'sawtooth', 0, 0.09, 175);
    this.playTone(230, 0.22, 'triangle', 0.09, 0.11, 130);
  }

  /** Grand soaring sky-launch fanfare on completing Obstacle #35 */
  playParkourVictory() {
    musicEngine.duck(2000);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.18 + idx * 0.04, idx < 3 ? 'triangle' : 'sine', idx * 0.08, 0.15, f * 1.03);
    });
  }

  /** Door latch click, creak, and radiant white portal chime */
  playDoorHandleOpen() {
    this.playTone(920, 0.045, 'triangle', 0, 0.11, 620);
    this.playTone(260, 0.24, 'sine', 0.06, 0.09, 390);
    this.playTone(587.33, 0.22, 'sine', 0.12, 0.12, 880);
    this.playTone(880, 0.3, 'triangle', 0.2, 0.13, 1318.5);
  }

  /** Bubbly splat sound for Paint Blaster & paint splashes */
  playPaintSplash() {
    const jitter = 0.88 + Math.random() * 0.24;
    this.playTone(320 * jitter, 0.09, 'sine', 0, 0.1, 680 * jitter);
    this.playTone(540 * jitter, 0.07, 'triangle', 0.03, 0.075, 290 * jitter);
  }

  /** Soft rolling paint brush swish */
  playRollerStroke() {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(210 * jitter, 0.06, 'sine', 0, 0.045, 290 * jitter);
  }

  /** Playful tool-swing whoosh & bonk impact when pushing an opponent */
  playBonkPush(hit = false) {
    this.playTone(280, 0.11, 'triangle', 0, 0.12, 520);
    if (hit) {
      this.playTone(460, 0.09, 'sawtooth', 0.04, 0.14, 180);
      this.playTone(620, 0.16, 'sine', 0.07, 0.13, 280);
    }
  }

  /** Magical power-up chime when collecting a giant-paint Mushroom */
  playMushroomPickup() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.11, 'triangle', idx * 0.045, 0.14, f * 1.05);
    });
  }

  /** Crisp mechanical roulette wheel tick for Spliptoon map & weapon draw */
  playRouletteTick(final = false) {
    if (final) {
      this.playTone(659.25, 0.12, 'triangle', 0, 0.15, 987.77);
      this.playTone(987.77, 0.22, 'sine', 0.08, 0.14, 1318.51);
    } else {
      this.playTone(760, 0.045, 'triangle', 0, 0.085, 580);
    }
  }

  /** Lobbing whoosh when tossing the golden dog-head paint bomb */
  playBombThrow() {
    this.playTone(280, 0.16, 'sine', 0, 0.12, 640);
    this.playTone(540, 0.12, 'triangle', 0.04, 0.08, 860);
  }
}

export type FootstepSurface = 'grass' | 'stone' | 'wood' | 'water' | 'tile';

export const soundEngine = new SoundEngine();

const TTS_CACHE_LIMIT = 80;
const ttsBlobUrlCache = new Map<string, string>();
let activeTtsAudio: HTMLAudioElement | null = null;
let activeTtsAbort: AbortController | null = null;
let speechRequestSeq = 0;

function stopCurrentSpeech() {
  if (activeTtsAbort) {
    activeTtsAbort.abort();
    activeTtsAbort = null;
  }
  if (activeTtsAudio) {
    activeTtsAudio.pause();
    activeTtsAudio.currentTime = 0;
    activeTtsAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

function pickNaturalBrowserVoice(lang: 'es-ES' | 'en-US'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const langPrefix = lang === 'en-US' ? 'en' : 'es';
  const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  if (!candidates.length) return null;

  const preferredKeywords =
    lang === 'en-US'
      ? ['natural', 'google us english', 'samantha', 'ava', 'allison', 'aria', 'jenny', 'zira', 'karen']
      : ['natural', 'google español', 'paulina', 'mónica', 'monica', 'luciana', 'dalia', 'paloma', 'elena', 'marisol'];
  const avoidKeywords = ['espeak', 'albert', 'fred', 'whisper', 'bubbles', 'bad news', 'trinoids', 'zarvox'];

  let bestVoice = candidates[0];
  let bestScore = -999;

  for (const v of candidates) {
    const name = v.name.toLowerCase();
    let score = 0;
    if (v.lang.toLowerCase() === lang.toLowerCase()) score += 4;
    if (!v.localService) score += 3;
    preferredKeywords.forEach((kw, idx) => {
      if (name.includes(kw)) score += 20 - idx;
    });
    if (avoidKeywords.some((kw) => name.includes(kw))) score -= 40;
    if (score > bestScore) {
      bestScore = score;
      bestVoice = v;
    }
  }

  return bestVoice;
}

function speakWithBrowserFallback(text: string, lang: 'es-ES' | 'en-US') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    const chosenVoice = pickNaturalBrowserVoice(lang);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
    utterance.rate = lang === 'en-US' ? 0.96 : 1.02;
    utterance.pitch = 1.12;
    utterance.volume = Math.max(0.2, Math.min(1, soundEngine.sfxVolume));
    musicEngine.duck(Math.min(4800, Math.max(1200, text.length * 68)));
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted environments
  }
}

export function speakText(text: string, lang: 'es-ES' | 'en-US' = 'es-ES', muted = false) {
  const cleanText = text.trim();
  if (!cleanText || muted || soundEngine.muted || soundEngine.sfxVolume <= 0.01) return;
  if (typeof window === 'undefined') return;

  speechRequestSeq++;
  stopCurrentSpeech();

  const cacheKey = `${lang}:${cleanText}`;
  const cachedUrl = ttsBlobUrlCache.get(cacheKey);
  if (cachedUrl) {
    const audio = new Audio(cachedUrl);
    audio.volume = Math.max(0.2, Math.min(1, soundEngine.sfxVolume));
    activeTtsAudio = audio;
    musicEngine.duck(2800);
    audio.play().catch(() => {
      speakWithBrowserFallback(cleanText, lang);
    });
    return;
  }

  // Speak instantaneously on button press with zero network wait
  speakWithBrowserFallback(cleanText, lang);
}
