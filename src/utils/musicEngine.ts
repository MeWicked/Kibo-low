export type MusicSceneId =
  | 'world'
  | 'math'
  | 'english'
  | 'planets'
  | 'body'
  | 'studio'
  | 'minesweeper'
  | 'shop'
  | 'customize'
  | 'daily'
  | 'cafe'
  | 'accessibility'
  | 'share'
  | 'quizarena'
  | 'parkour'
  | 'paintarena';

interface TrackSpec {
  bpm: number;
  melodyWave: OscillatorType;
  bassWave: OscillatorType;
  padWave: OscillatorType;
  filterHz: number;
  melodyGain: number;
  bassGain: number;
  padGain: number;
  arpWave?: OscillatorType;
  arpGain?: number;
  pulseStyle?: 'study' | 'pop' | 'space' | 'heartbeat' | 'lofi' | 'tactical' | 'gameshow' | 'funk' | 'none';
  melody: number[];
  bass: number[];
  arp?: number[];
  chords: number[][];
}

interface AmbientSection {
  chords: number[][]; // 4 bars (1 chord per bar = every 8 eighth-notes)
  lead: number[]; // 32 eighth-note steps (0 = rest)
  bass: number[]; // 32 eighth-note steps (0 = rest)
  ornament?: number[]; // 32 optional gentle high chime/harp steps
}

interface ParkAmbientTrack {
  id: string;
  name: string;
  bpm: number;
  filterHz: number;
  padGain: number;
  leadGain: number;
  bassGain: number;
  ornamentGain: number;
  leadAttack: number;
  leadReleaseMult: number;
  sections: AmbientSection[]; // 4 distinct sections x 32 steps = 128 steps (~50-62s)
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ============================================================================
// 6 ORIGINAL CALM AMBIENT PARK SOUNDTRACKS (Multi-section, 50-65s each)
// Each finishes gracefully with a quiet natural breath, then transitions to the next.
// ============================================================================
const PARK_AMBIENT_SOUNDTRACKS: ParkAmbientTrack[] = [
  // 1. "Brisa de la Mañana" — Warm C Lydian Morning Mist & Soft Harp
  {
    id: 'morning-breeze',
    name: 'Brisa de la Mañana',
    bpm: 98,
    filterHz: 1580,
    padGain: 0.14,
    leadGain: 0.17,
    bassGain: 0.14,
    ornamentGain: 0.06,
    leadAttack: 0.065,
    leadReleaseMult: 2.8,
    sections: [
      {
        // Section A: Gentle dawn awakening
        chords: [
          [60, 64, 67, 71], // Cmaj7
          [62, 66, 69, 74], // D/F# color
          [57, 60, 64, 67], // Am7
          [55, 59, 62, 67], // G6
        ],
        lead: [
          72, 0, 0, 76, 79, 0, 0, 0,
          78, 0, 0, 74, 71, 0, 0, 0,
          72, 0, 74, 76, 0, 0, 79, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          48, 0, 0, 0, 0, 0, 0, 0,
          50, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 84, 0, 0, 0, 88, 0,
          0, 0, 86, 0, 0, 0, 0, 0,
          0, 0, 84, 0, 0, 0, 83, 0,
          0, 0, 0, 0, 79, 0, 0, 0,
        ],
      },
      {
        // Section B: Sunlight drifting through leaves
        chords: [
          [53, 57, 60, 64], // Fmaj7
          [55, 59, 62, 69], // G6sus
          [64, 67, 71, 74], // Em7
          [57, 60, 64, 71], // Am9
        ],
        lead: [
          76, 0, 0, 79, 81, 0, 0, 0,
          79, 0, 0, 74, 72, 0, 0, 0,
          71, 0, 74, 76, 0, 0, 74, 0,
          72, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          41, 0, 0, 0, 0, 0, 48, 0,
          43, 0, 0, 0, 0, 0, 50, 0,
          40, 0, 0, 0, 0, 0, 47, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 0, 0, 88, 0, 0, 0,
          0, 0, 0, 0, 86, 0, 0, 0,
          0, 0, 83, 0, 0, 0, 86, 0,
          0, 0, 84, 0, 0, 0, 0, 0,
        ],
      },
      {
        // Section C: Expansive Lydian horizon
        chords: [
          [62, 66, 69, 72], // D7sus/F# feel
          [55, 59, 62, 66], // Gmaj7
          [53, 57, 60, 67], // Fmaj9
          [60, 64, 67, 71], // Cmaj7
        ],
        lead: [
          78, 0, 79, 81, 0, 0, 83, 0,
          81, 0, 79, 0, 74, 0, 0, 0,
          76, 0, 72, 0, 74, 0, 76, 0,
          79, 0, 0, 0, 76, 0, 0, 0,
        ],
        bass: [
          50, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 0, 0, 86, 0, 0, 0,
          0, 0, 83, 0, 0, 0, 86, 0,
          0, 0, 84, 0, 0, 0, 0, 0,
          0, 0, 88, 0, 0, 0, 0, 0,
        ],
      },
      {
        // Section D: Gentle cadence & open sky tail
        chords: [
          [57, 60, 64, 67], // Am7
          [53, 57, 60, 64], // Fmaj7
          [55, 60, 62, 67], // Gsus4
          [60, 64, 67, 74], // Cadd9
        ],
        lead: [
          76, 0, 0, 74, 72, 0, 0, 0,
          71, 0, 0, 69, 67, 0, 0, 0,
          72, 0, 0, 74, 0, 0, 76, 0,
          72, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          45, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
    ],
  },

  // 2. "Sendero del Bosque" — Peaceful G Major / Dorian Woodland Flute & Kalimba
  {
    id: 'forest-path',
    name: 'Sendero del Bosque',
    bpm: 102,
    filterHz: 1520,
    padGain: 0.13,
    leadGain: 0.16,
    bassGain: 0.14,
    ornamentGain: 0.055,
    leadAttack: 0.055,
    leadReleaseMult: 2.5,
    sections: [
      {
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [52, 55, 59, 62], // Em7
          [60, 64, 67, 71], // Cmaj7
          [57, 60, 64, 69], // Am7
        ],
        lead: [
          74, 0, 79, 0, 78, 0, 74, 0,
          71, 0, 0, 74, 0, 0, 0, 0,
          76, 0, 74, 0, 72, 0, 71, 0,
          69, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          43, 0, 0, 0, 50, 0, 0, 0,
          40, 0, 0, 0, 47, 0, 0, 0,
          48, 0, 0, 0, 55, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 86, 0, 0, 0, 83, 0, 0,
          0, 0, 0, 83, 0, 0, 0, 0,
          0, 84, 0, 0, 0, 79, 0, 0,
          0, 0, 0, 0, 81, 0, 0, 0,
        ],
      },
      {
        chords: [
          [59, 62, 66, 69], // Bm7
          [60, 64, 67, 74], // Cadd9
          [57, 60, 64, 67], // Am7
          [50, 55, 57, 62], // Dsus4
        ],
        lead: [
          78, 0, 79, 83, 0, 0, 81, 0,
          79, 0, 0, 76, 74, 0, 0, 0,
          72, 0, 74, 76, 0, 0, 72, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          47, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          50, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [52, 55, 59, 66], // Em9
          [60, 64, 67, 71], // Cmaj7
          [55, 59, 62, 69], // G6
          [50, 54, 57, 60], // D7
        ],
        lead: [
          83, 0, 0, 81, 79, 0, 0, 0,
          76, 0, 79, 0, 83, 0, 0, 0,
          81, 0, 79, 0, 74, 0, 71, 0,
          72, 0, 0, 0, 69, 0, 0, 0,
        ],
        bass: [
          40, 0, 0, 0, 0, 0, 47, 0,
          48, 0, 0, 0, 0, 0, 55, 0,
          43, 0, 0, 0, 0, 0, 50, 0,
          50, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 91, 0, 0, 0, 0, 0,
          0, 0, 88, 0, 0, 0, 0, 0,
          0, 0, 86, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 81, 0, 0, 0,
        ],
      },
      {
        chords: [
          [60, 64, 67, 71], // Cmaj7
          [57, 60, 64, 67], // Am7
          [50, 55, 59, 62], // G/D
          [55, 59, 62, 67], // G
        ],
        lead: [
          76, 0, 74, 0, 71, 0, 0, 0,
          72, 0, 71, 0, 69, 0, 0, 0,
          71, 0, 74, 0, 79, 0, 0, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          48, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          50, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
    ],
  },

  // 3. "Nubes de Algodón" — Floating Eb Major Dreamy Sky Pad & Wind Chimes
  {
    id: 'cotton-clouds',
    name: 'Nubes de Algodón',
    bpm: 94,
    filterHz: 1460,
    padGain: 0.16,
    leadGain: 0.15,
    bassGain: 0.13,
    ornamentGain: 0.06,
    leadAttack: 0.11,
    leadReleaseMult: 3.4,
    sections: [
      {
        chords: [
          [51, 55, 58, 62], // Ebmaj7
          [56, 60, 63, 67], // Abmaj7
          [53, 56, 60, 63], // Fm7
          [58, 62, 65, 68], // Bb9sus
        ],
        lead: [
          75, 0, 0, 0, 79, 0, 0, 0,
          77, 0, 0, 75, 72, 0, 0, 0,
          70, 0, 0, 72, 75, 0, 0, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          39, 0, 0, 0, 0, 0, 0, 0,
          44, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
          46, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 87, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 84, 0, 0, 0,
          0, 0, 82, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 86, 0, 0, 0,
        ],
      },
      {
        chords: [
          [60, 63, 67, 70], // Cm7
          [55, 58, 62, 65], // Gm7
          [56, 60, 63, 70], // Abadd9
          [51, 55, 58, 65], // Ebadd9
        ],
        lead: [
          79, 0, 0, 77, 75, 0, 0, 0,
          74, 0, 0, 70, 74, 0, 0, 0,
          75, 0, 77, 0, 79, 0, 0, 0,
          75, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          48, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          44, 0, 0, 0, 0, 0, 0, 0,
          39, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [56, 60, 63, 67], // Abmaj7
          [58, 62, 65, 70], // Bb6
          [60, 63, 67, 74], // Cm9
          [55, 58, 62, 67], // Gm7
        ],
        lead: [
          80, 0, 0, 79, 77, 0, 75, 0,
          74, 0, 0, 77, 79, 0, 0, 0,
          82, 0, 0, 79, 75, 0, 0, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          44, 0, 0, 0, 0, 0, 0, 0,
          46, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 0, 0, 89, 0, 0, 0,
          0, 0, 0, 0, 86, 0, 0, 0,
          0, 0, 87, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [53, 56, 60, 63], // Fm7
          [58, 63, 65, 70], // Bb7sus4
          [51, 55, 58, 62], // Ebmaj7
          [51, 55, 58, 67], // Ebmaj7
        ],
        lead: [
          72, 0, 0, 75, 77, 0, 0, 0,
          75, 0, 0, 74, 70, 0, 0, 0,
          75, 0, 0, 0, 79, 0, 0, 0,
          75, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          41, 0, 0, 0, 0, 0, 0, 0,
          46, 0, 0, 0, 0, 0, 0, 0,
          39, 0, 0, 0, 0, 0, 0, 0,
          39, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
    ],
  },

  // 4. "Estanque de Loto" — Serene D Major Acoustic Harp & Water Fifths
  {
    id: 'lotus-pond',
    name: 'Estanque de Loto',
    bpm: 96,
    filterHz: 1620,
    padGain: 0.14,
    leadGain: 0.16,
    bassGain: 0.13,
    ornamentGain: 0.065,
    leadAttack: 0.045,
    leadReleaseMult: 2.9,
    sections: [
      {
        chords: [
          [50, 54, 57, 61], // Dmaj7
          [59, 62, 66, 69], // Bm7
          [55, 59, 62, 66], // Gmaj7
          [57, 62, 64, 69], // Asus4
        ],
        lead: [
          74, 0, 78, 81, 0, 0, 0, 0,
          78, 0, 74, 0, 71, 0, 0, 0,
          74, 0, 76, 78, 0, 0, 81, 0,
          76, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          38, 0, 0, 0, 45, 0, 0, 0,
          47, 0, 0, 0, 54, 0, 0, 0,
          43, 0, 0, 0, 50, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 0, 0, 86, 0, 85, 0,
          0, 0, 0, 0, 83, 0, 0, 0,
          0, 0, 0, 0, 86, 0, 0, 0,
          0, 0, 88, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [54, 57, 61, 64], // F#m7
          [55, 59, 62, 69], // G6
          [52, 55, 59, 62], // Em7
          [57, 61, 64, 67], // A7
        ],
        lead: [
          81, 0, 78, 0, 76, 0, 73, 0,
          74, 0, 0, 78, 79, 0, 0, 0,
          76, 0, 74, 0, 71, 0, 0, 0,
          73, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          42, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          40, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [57, 61, 64, 69], // A6
          [59, 62, 66, 73], // Bm9
          [54, 57, 61, 66], // F#m7
        ],
        lead: [
          83, 0, 0, 81, 78, 0, 0, 0,
          76, 0, 78, 0, 81, 0, 0, 0,
          85, 0, 0, 83, 81, 0, 78, 0,
          76, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          43, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          47, 0, 0, 0, 0, 0, 0, 0,
          42, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 90, 0, 0, 0, 0, 0,
          0, 0, 88, 0, 0, 0, 0, 0,
          0, 0, 90, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 85, 0, 0, 0,
        ],
      },
      {
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [52, 55, 59, 64], // Em7
          [57, 62, 64, 69], // Asus4
          [50, 54, 57, 66], // Dadd9
        ],
        lead: [
          79, 0, 78, 0, 74, 0, 0, 0,
          76, 0, 74, 0, 71, 0, 0, 0,
          73, 0, 0, 76, 74, 0, 0, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          43, 0, 0, 0, 0, 0, 0, 0,
          40, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          38, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
    ],
  },

  // 5. "Atardecer Dorado" — Cozy F Major Golden Hour Warmth
  {
    id: 'golden-sunset',
    name: 'Atardecer Dorado',
    bpm: 100,
    filterHz: 1500,
    padGain: 0.15,
    leadGain: 0.16,
    bassGain: 0.15,
    ornamentGain: 0.05,
    leadAttack: 0.08,
    leadReleaseMult: 2.8,
    sections: [
      {
        chords: [
          [53, 57, 60, 64], // Fmaj7
          [50, 53, 57, 60], // Dm7
          [58, 62, 65, 69], // Bbmaj7
          [60, 65, 67, 72], // Csus4
        ],
        lead: [
          77, 0, 0, 81, 79, 0, 0, 0,
          77, 0, 0, 74, 72, 0, 0, 0,
          70, 0, 72, 74, 0, 0, 77, 0,
          72, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          41, 0, 0, 0, 0, 0, 48, 0,
          38, 0, 0, 0, 0, 0, 45, 0,
          46, 0, 0, 0, 0, 0, 53, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [57, 60, 64, 67], // Am7
          [50, 53, 57, 64], // Dm9
          [55, 58, 62, 65], // Gm7
          [60, 64, 67, 70], // C7
        ],
        lead: [
          76, 0, 77, 79, 0, 0, 81, 0,
          79, 0, 77, 0, 74, 0, 0, 0,
          74, 0, 72, 0, 70, 0, 69, 0,
          72, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          45, 0, 0, 0, 0, 0, 0, 0,
          38, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 88, 0, 0, 0, 0, 0,
          0, 0, 86, 0, 0, 0, 0, 0,
          0, 0, 82, 0, 0, 0, 0, 0,
          0, 0, 84, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [58, 62, 65, 69], // Bbmaj7
          [60, 64, 67, 72], // C
          [57, 60, 64, 69], // Am7
          [50, 53, 57, 60], // Dm7
        ],
        lead: [
          82, 0, 0, 81, 79, 0, 0, 0,
          77, 0, 79, 0, 81, 0, 0, 0,
          84, 0, 0, 81, 79, 0, 77, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          46, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          38, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [55, 58, 62, 65], // Gm7
          [60, 65, 67, 70], // C9sus
          [53, 57, 60, 69], // F6
          [53, 57, 60, 64], // Fmaj7
        ],
        lead: [
          74, 0, 0, 72, 70, 0, 0, 0,
          72, 0, 0, 74, 76, 0, 0, 0,
          77, 0, 0, 0, 81, 0, 0, 0,
          77, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          43, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
    ],
  },

  // 6. "Estrellas en el Parque" — Tranquil A Minor 9 / C Major Twilight Lullaby
  {
    id: 'park-stars',
    name: 'Estrellas en el Parque',
    bpm: 94,
    filterHz: 1440,
    padGain: 0.15,
    leadGain: 0.15,
    bassGain: 0.13,
    ornamentGain: 0.06,
    leadAttack: 0.09,
    leadReleaseMult: 3.1,
    sections: [
      {
        chords: [
          [57, 60, 64, 71], // Am9
          [53, 57, 60, 64], // Fmaj7
          [60, 64, 67, 71], // Cmaj7
          [55, 59, 62, 69], // G6
        ],
        lead: [
          76, 0, 0, 79, 83, 0, 0, 0,
          81, 0, 0, 76, 72, 0, 0, 0,
          74, 0, 76, 0, 79, 0, 0, 0,
          74, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          45, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 88, 0, 0, 0, 0, 0,
          0, 0, 84, 0, 0, 0, 0, 0,
          0, 0, 86, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 83, 0, 0, 0,
        ],
      },
      {
        chords: [
          [62, 65, 69, 72], // Dm7
          [55, 59, 62, 65], // G7
          [64, 67, 71, 74], // Em7
          [57, 60, 64, 67], // Am7
        ],
        lead: [
          77, 0, 0, 76, 74, 0, 0, 0,
          71, 0, 0, 74, 76, 0, 0, 0,
          79, 0, 76, 0, 74, 0, 0, 0,
          72, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          50, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          40, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [53, 57, 60, 67], // Fmaj9
          [55, 59, 62, 67], // G6
          [57, 60, 64, 71], // Am9
          [60, 64, 67, 74], // Cadd9
        ],
        lead: [
          81, 0, 0, 79, 76, 0, 0, 0,
          74, 0, 76, 0, 79, 0, 0, 0,
          83, 0, 0, 79, 76, 0, 0, 0,
          79, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          41, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          45, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
        ],
        ornament: [
          0, 0, 88, 0, 0, 0, 0, 0,
          0, 0, 86, 0, 0, 0, 0, 0,
          0, 0, 91, 0, 0, 0, 0, 0,
          0, 0, 88, 0, 0, 0, 0, 0,
        ],
      },
      {
        chords: [
          [62, 65, 69, 72], // Dm7
          [53, 57, 60, 64], // Fmaj7
          [55, 60, 62, 67], // Gsus4
          [60, 64, 67, 71], // Cmaj7
        ],
        lead: [
          74, 0, 0, 76, 77, 0, 0, 0,
          76, 0, 0, 74, 72, 0, 0, 0,
          74, 0, 0, 71, 72, 0, 0, 0,
          72, 0, 0, 0, 0, 0, 0, 0,
        ],
        bass: [
          50, 0, 0, 0, 0, 0, 0, 0,
          41, 0, 0, 0, 0, 0, 0, 0,
          43, 0, 0, 0, 0, 0, 0, 0,
          48, 0, 0, 0, 0, 0, 0, 0,
        ],
      },
    ],
  },
];

// Rich, distinct multi-section (64-step) exercise soundtracks per subject & minigame
const TRACKS: Record<Exclude<MusicSceneId, 'world'>, TrackSpec> = {
  // 1. MATEMÁTICAS: Focused marimba-puzzle flow & crisp logical groove (64 steps)
  math: {
    bpm: 108,
    melodyWave: 'triangle',
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 2650,
    melodyGain: 0.29,
    bassGain: 0.22,
    padGain: 0.13,
    arpGain: 0.1,
    pulseStyle: 'study',
    melody: [
      // Section A: Bright logical curiosity (G major)
      79, 0, 74, 79, 83, 0, 81, 0, 79, 0, 76, 74, 71, 0, 0, 0,
      72, 0, 76, 79, 84, 0, 83, 0, 81, 0, 79, 76, 74, 0, 0, 0,
      // Section B: Uplifting climb & solve!
      79, 83, 86, 0, 84, 83, 81, 0, 78, 81, 84, 0, 83, 81, 79, 0,
      76, 79, 83, 86, 84, 0, 81, 0, 79, 0, 74, 0, 79, 0, 0, 0,
    ],
    bass: [
      43, 0, 50, 0, 43, 0, 50, 0, 40, 0, 47, 0, 40, 0, 47, 0,
      48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 50, 0, 43, 0,
      47, 0, 54, 0, 48, 0, 55, 0, 50, 0, 57, 0, 43, 0, 50, 0,
      40, 0, 47, 0, 48, 0, 50, 0, 43, 0, 50, 0, 43, 0, 0, 0,
    ],
    arp: [
      67, 71, 74, 71, 67, 71, 74, 71, 64, 67, 71, 67, 64, 67, 71, 67,
      60, 64, 67, 64, 60, 64, 67, 64, 62, 66, 69, 66, 62, 66, 69, 66,
      67, 71, 74, 71, 60, 64, 67, 64, 62, 66, 69, 66, 67, 71, 74, 71,
      64, 67, 71, 67, 62, 66, 69, 66, 67, 71, 74, 79, 74, 71, 67, 0,
    ],
    chords: [
      [55, 59, 62], [55, 59, 62], [52, 55, 59], [52, 55, 59],
      [60, 64, 67], [60, 64, 67], [57, 60, 64], [50, 54, 57],
      [59, 62, 66], [60, 64, 67], [62, 66, 69], [55, 59, 62],
      [52, 55, 59], [60, 64, 67], [55, 59, 62], [55, 59, 62],
    ],
  },

  // 2. INGLÉS: Cheerful pop-adventure groove with upbeat conversational bounce (64 steps)
  english: {
    bpm: 114,
    melodyWave: 'triangle',
    bassWave: 'triangle',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 2850,
    melodyGain: 0.29,
    bassGain: 0.21,
    padGain: 0.13,
    arpGain: 0.095,
    pulseStyle: 'pop',
    melody: [
      72, 76, 79, 0, 81, 79, 76, 0, 74, 79, 77, 74, 72, 0, 0, 0,
      76, 79, 84, 0, 83, 81, 79, 0, 77, 76, 74, 72, 74, 0, 0, 0,
      81, 0, 84, 83, 81, 0, 79, 0, 77, 0, 81, 79, 76, 0, 0, 0,
      74, 76, 79, 83, 84, 0, 81, 79, 76, 0, 74, 0, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 48, 55, 43, 0, 43, 50, 45, 0, 45, 52, 41, 0, 43, 0,
      48, 0, 48, 55, 47, 0, 47, 55, 45, 0, 45, 52, 43, 0, 50, 0,
      41, 0, 48, 0, 48, 0, 55, 0, 45, 0, 52, 0, 48, 0, 55, 0,
      43, 0, 50, 0, 48, 0, 41, 0, 43, 0, 55, 0, 48, 0, 0, 0,
    ],
    arp: [
      60, 0, 64, 67, 55, 0, 59, 62, 57, 0, 60, 64, 53, 0, 55, 0,
      60, 0, 64, 67, 59, 0, 62, 67, 57, 0, 60, 64, 55, 0, 59, 0,
      65, 0, 69, 72, 60, 0, 64, 67, 62, 0, 65, 69, 60, 0, 64, 67,
      59, 0, 62, 67, 60, 0, 65, 0, 55, 0, 59, 62, 60, 0, 0, 0,
    ],
    chords: [
      [60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60],
      [60, 64, 67], [59, 62, 67], [57, 60, 64], [55, 59, 62],
      [65, 69, 72], [60, 64, 67], [62, 65, 69], [60, 64, 67],
      [55, 59, 62], [60, 64, 67], [55, 59, 62], [60, 64, 67],
    ],
  },

  // 3. PLANETAS 3D: Cosmic observatory synth atmosphere, twinkling stars & astronaut wonder (64 steps)
  planets: {
    bpm: 88,
    melodyWave: 'sine',
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 2300,
    melodyGain: 0.3,
    bassGain: 0.23,
    padGain: 0.19,
    arpGain: 0.115,
    pulseStyle: 'space',
    melody: [
      77, 0, 0, 81, 84, 0, 0, 0, 83, 0, 0, 79, 76, 0, 0, 0,
      74, 0, 77, 81, 0, 0, 84, 0, 81, 0, 0, 79, 77, 0, 0, 0,
      86, 0, 0, 84, 81, 0, 0, 0, 79, 0, 81, 83, 84, 0, 0, 0,
      88, 0, 86, 84, 81, 0, 79, 0, 77, 0, 0, 0, 72, 0, 0, 0,
    ],
    bass: [
      41, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0,
      38, 0, 0, 0, 45, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0,
      45, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0,
      46, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0, 36, 0, 0, 0,
    ],
    arp: [
      72, 77, 81, 84, 72, 77, 81, 84, 71, 76, 79, 83, 71, 76, 79, 83,
      69, 74, 77, 81, 69, 74, 77, 81, 72, 77, 81, 84, 71, 74, 79, 83,
      69, 72, 76, 81, 69, 72, 76, 81, 71, 74, 79, 83, 72, 76, 79, 84,
      70, 74, 77, 82, 71, 74, 79, 83, 69, 72, 77, 81, 77, 72, 69, 0,
    ],
    chords: [
      [65, 69, 72, 76], [65, 69, 72, 76], [67, 71, 74, 79], [64, 67, 71, 74],
      [62, 65, 69, 72], [69, 72, 76, 79], [65, 69, 72, 76], [67, 71, 74, 79],
      [69, 72, 76, 81], [69, 72, 76, 81], [67, 71, 74, 79], [64, 67, 72, 76],
      [62, 65, 70, 74], [67, 71, 74, 79], [65, 69, 72, 76], [65, 69, 72, 76],
    ],
  },

  // 4. CUERPO HUMANO: Vital science-discovery groove with gentle lub-dub heartbeat rhythm (64 steps)
  body: {
    bpm: 98,
    melodyWave: 'triangle',
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 2550,
    melodyGain: 0.29,
    bassGain: 0.22,
    padGain: 0.15,
    arpGain: 0.095,
    pulseStyle: 'heartbeat',
    melody: [
      74, 0, 78, 81, 78, 0, 74, 0, 71, 74, 78, 0, 76, 74, 73, 0,
      74, 0, 78, 81, 86, 0, 85, 0, 81, 0, 79, 78, 76, 0, 0, 0,
      78, 81, 83, 0, 81, 78, 76, 0, 74, 78, 81, 0, 79, 76, 74, 0,
      71, 74, 78, 81, 79, 0, 76, 0, 74, 0, 73, 0, 74, 0, 0, 0,
    ],
    bass: [
      50, 50, 0, 0, 45, 45, 0, 0, 47, 47, 0, 0, 43, 43, 0, 0,
      50, 50, 0, 0, 49, 49, 0, 0, 47, 47, 0, 0, 45, 45, 0, 0,
      43, 43, 0, 0, 50, 50, 0, 0, 47, 47, 0, 0, 45, 45, 0, 0,
      43, 43, 0, 0, 45, 45, 0, 0, 50, 50, 0, 0, 50, 0, 0, 0,
    ],
    arp: [
      62, 0, 66, 69, 61, 0, 64, 69, 59, 0, 62, 66, 55, 0, 59, 62,
      62, 0, 66, 69, 61, 0, 66, 69, 59, 0, 62, 66, 57, 0, 61, 64,
      67, 0, 71, 74, 66, 0, 69, 74, 62, 0, 66, 71, 64, 0, 69, 73,
      67, 0, 71, 74, 64, 0, 69, 73, 62, 0, 66, 69, 62, 0, 0, 0,
    ],
    chords: [
      [62, 66, 69], [57, 61, 64], [59, 62, 66], [55, 59, 62],
      [62, 66, 69], [61, 64, 69], [59, 62, 66], [57, 61, 64],
      [55, 59, 62], [62, 66, 69], [59, 62, 66], [57, 61, 64],
      [55, 59, 62], [57, 61, 64], [62, 66, 69], [62, 66, 69],
    ],
  },

  // 5. ESTUDIO DE ARTE: Cozy, inspiring creative atelier groove (64 steps)
  studio: {
    bpm: 84,
    melodyWave: 'sine',
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 2350,
    melodyGain: 0.28,
    bassGain: 0.2,
    padGain: 0.16,
    arpGain: 0.1,
    pulseStyle: 'lofi',
    melody: [
      77, 81, 84, 0, 82, 81, 79, 0, 77, 79, 81, 0, 76, 77, 72, 0,
      74, 77, 81, 0, 84, 82, 81, 0, 79, 0, 77, 76, 74, 0, 0, 0,
      81, 84, 86, 0, 84, 81, 79, 0, 77, 81, 84, 0, 82, 81, 79, 0,
      77, 0, 79, 81, 84, 0, 79, 0, 77, 0, 0, 0, 72, 0, 0, 0,
    ],
    bass: [
      53, 0, 60, 0, 48, 0, 55, 0, 50, 0, 57, 0, 46, 0, 53, 0,
      50, 0, 57, 0, 45, 0, 52, 0, 46, 0, 53, 0, 48, 0, 55, 0,
      53, 0, 60, 0, 50, 0, 57, 0, 46, 0, 53, 0, 48, 0, 55, 0,
      50, 0, 57, 0, 48, 0, 55, 0, 53, 0, 0, 0, 48, 0, 0, 0,
    ],
    arp: [
      65, 69, 72, 76, 60, 64, 67, 71, 62, 65, 69, 72, 58, 62, 65, 69,
      62, 65, 69, 72, 60, 64, 69, 72, 58, 62, 65, 69, 60, 64, 67, 71,
      65, 69, 72, 76, 62, 65, 69, 72, 58, 62, 65, 69, 60, 64, 67, 71,
      62, 65, 69, 72, 60, 64, 67, 71, 65, 69, 72, 77, 72, 69, 65, 0,
    ],
    chords: [
      [65, 69, 72, 76], [60, 64, 67, 71], [62, 65, 69, 72], [58, 62, 65, 69],
      [62, 65, 69, 72], [57, 60, 64, 69], [58, 62, 65, 69], [60, 64, 67, 71],
      [65, 69, 72, 76], [62, 65, 69, 72], [58, 62, 65, 69], [60, 64, 67, 71],
      [62, 65, 69, 72], [60, 64, 67, 71], [65, 69, 72, 76], [65, 69, 72, 76],
    ],
  },

  // 6. BUSCAMINAS: Tactical puzzle suspense + fun spy bounce (64 steps)
  minesweeper: {
    bpm: 106,
    melodyWave: 'triangle',
    bassWave: 'triangle',
    padWave: 'sine',
    arpWave: 'triangle',
    filterHz: 2600,
    melodyGain: 0.28,
    bassGain: 0.22,
    padGain: 0.12,
    arpGain: 0.085,
    pulseStyle: 'tactical',
    melody: [
      69, 0, 72, 76, 74, 0, 72, 0, 77, 0, 76, 74, 72, 71, 69, 0,
      69, 0, 72, 76, 79, 0, 77, 0, 76, 74, 72, 71, 68, 0, 0, 0,
      72, 0, 76, 79, 81, 0, 79, 0, 77, 0, 74, 77, 76, 0, 0, 0,
      74, 72, 71, 69, 72, 0, 76, 0, 79, 0, 76, 74, 69, 0, 0, 0,
    ],
    bass: [
      45, 0, 52, 0, 50, 0, 45, 0, 41, 0, 48, 0, 40, 0, 45, 0,
      45, 0, 52, 0, 48, 0, 55, 0, 43, 0, 50, 0, 40, 0, 47, 0,
      48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 48, 0, 40, 0, 47, 0,
      43, 0, 50, 0, 45, 0, 52, 0, 40, 0, 47, 0, 45, 0, 0, 0,
    ],
    arp: [
      57, 60, 64, 60, 57, 60, 64, 60, 53, 57, 60, 57, 52, 56, 59, 56,
      57, 60, 64, 60, 60, 64, 67, 64, 55, 59, 62, 59, 52, 56, 59, 56,
      60, 64, 67, 64, 57, 60, 64, 60, 53, 57, 60, 57, 52, 56, 59, 56,
      55, 59, 62, 59, 57, 60, 64, 60, 52, 56, 59, 56, 57, 60, 64, 0,
    ],
    chords: [
      [57, 60, 64], [57, 60, 64], [65, 69, 72], [64, 68, 71],
      [57, 60, 64], [60, 64, 67], [55, 59, 62], [64, 68, 71],
      [60, 64, 67], [57, 60, 64], [65, 69, 72], [64, 68, 71],
      [55, 59, 62], [57, 60, 64], [64, 68, 71], [57, 60, 64],
    ],
  },

  shop: {
    bpm: 100,
    melodyWave: 'triangle',
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 2500,
    melodyGain: 0.24,
    bassGain: 0.17,
    padGain: 0.11,
    arpGain: 0.06,
    pulseStyle: 'pop',
    melody: [
      79, 83, 86, 0, 83, 81, 79, 0, 76, 79, 83, 0, 81, 79, 78, 0,
      79, 83, 86, 88, 86, 83, 81, 0, 78, 81, 84, 0, 79, 0, 0, 0,
    ],
    bass: [
      43, 0, 50, 0, 52, 0, 47, 0, 48, 0, 55, 0, 50, 0, 43, 0,
      43, 0, 50, 0, 48, 0, 55, 0, 45, 0, 50, 0, 43, 0, 0, 0,
    ],
    chords: [
      [67, 71, 74], [64, 67, 71], [60, 64, 67], [62, 66, 69],
      [67, 71, 74], [60, 64, 67], [62, 66, 69], [67, 71, 74],
    ],
  },
  customize: {
    bpm: 102,
    melodyWave: 'triangle',
    bassWave: 'sine',
    padWave: 'sine',
    filterHz: 2450,
    melodyGain: 0.24,
    bassGain: 0.17,
    padGain: 0.11,
    pulseStyle: 'pop',
    melody: [
      76, 79, 84, 0, 83, 79, 76, 0, 74, 77, 81, 0, 79, 76, 74, 0,
      76, 81, 84, 0, 86, 84, 83, 0, 79, 76, 74, 72, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 55, 0, 47, 0, 55, 0, 45, 0, 52, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 41, 0, 48, 0, 43, 0, 50, 0, 48, 0, 0, 0,
    ],
    chords: [
      [60, 64, 67], [59, 62, 67], [57, 60, 65], [55, 59, 62],
      [60, 64, 67], [65, 69, 72], [55, 59, 62], [60, 64, 67],
    ],
  },
  daily: {
    bpm: 108,
    melodyWave: 'triangle',
    bassWave: 'sine',
    padWave: 'sine',
    filterHz: 2550,
    melodyGain: 0.25,
    bassGain: 0.18,
    padGain: 0.11,
    pulseStyle: 'pop',
    melody: [
      72, 76, 79, 84, 0, 83, 81, 79, 77, 81, 84, 0, 86, 84, 79, 0,
      84, 83, 81, 79, 77, 79, 81, 0, 79, 76, 74, 72, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 55, 0,
      48, 0, 55, 0, 41, 0, 48, 0, 43, 0, 55, 0, 48, 0, 0, 0,
    ],
    chords: [
      [60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74],
      [60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67],
    ],
  },
  cafe: {
    bpm: 92,
    melodyWave: 'sine',
    bassWave: 'sine',
    padWave: 'sine',
    filterHz: 2200,
    melodyGain: 0.24,
    bassGain: 0.17,
    padGain: 0.12,
    pulseStyle: 'lofi',
    melody: [
      74, 0, 79, 83, 81, 0, 79, 76, 74, 0, 78, 81, 79, 0, 74, 0,
      79, 0, 83, 86, 84, 0, 81, 79, 76, 0, 78, 79, 74, 0, 0, 0,
    ],
    bass: [
      43, 0, 50, 0, 48, 0, 55, 0, 45, 0, 50, 0, 43, 0, 50, 0,
      43, 0, 50, 0, 48, 0, 55, 0, 45, 0, 50, 0, 43, 0, 0, 0,
    ],
    chords: [
      [67, 71, 74], [60, 64, 69], [62, 66, 69], [67, 71, 74],
      [67, 71, 74], [60, 64, 69], [62, 66, 69], [67, 71, 74],
    ],
  },
  accessibility: {
    bpm: 86,
    melodyWave: 'sine',
    bassWave: 'sine',
    padWave: 'sine',
    filterHz: 2100,
    melodyGain: 0.22,
    bassGain: 0.15,
    padGain: 0.11,
    pulseStyle: 'none',
    melody: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 76, 0, 72, 0],
    bass: [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 57, 0, 48, 0, 55, 0],
    chords: [[60, 64, 67], [60, 64, 67], [62, 65, 69], [60, 64, 67]],
  },
  share: {
    bpm: 88,
    melodyWave: 'sine',
    bassWave: 'sine',
    padWave: 'sine',
    filterHz: 2100,
    melodyGain: 0.22,
    bassGain: 0.15,
    padGain: 0.11,
    pulseStyle: 'none',
    melody: [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 74, 76, 72, 0, 0, 0],
    bass: [48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 48, 0],
    chords: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [60, 64, 67]],
  },

  // 7. ESTADIO CUEVA QUIZ: Energetic Fall-Guys game-show stadium groove (64 steps)
  quizarena: {
    bpm: 120,
    melodyWave: 'triangle',
    bassWave: 'triangle',
    padWave: 'sine',
    arpWave: 'sine',
    filterHz: 3000,
    melodyGain: 0.26,
    bassGain: 0.21,
    padGain: 0.12,
    arpGain: 0.08,
    pulseStyle: 'gameshow',
    melody: [
      72, 76, 79, 0, 84, 0, 81, 79, 77, 81, 84, 0, 79, 76, 74, 0,
      72, 76, 79, 84, 86, 0, 84, 83, 81, 79, 76, 74, 72, 0, 0, 0,
      77, 81, 84, 0, 86, 0, 84, 81, 79, 83, 86, 0, 84, 81, 79, 0,
      84, 0, 81, 84, 86, 0, 83, 79, 84, 0, 79, 0, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 60, 0, 55, 0, 48, 0, 53, 0, 65, 0, 55, 0, 50, 0,
      48, 0, 60, 0, 55, 0, 47, 0, 45, 0, 52, 0, 48, 0, 55, 0,
      53, 0, 65, 0, 50, 0, 62, 0, 55, 0, 67, 0, 52, 0, 64, 0,
      48, 0, 60, 0, 55, 0, 67, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 72, 67, 64, 60, 67, 65, 69, 72, 77, 67, 71, 74, 79,
      60, 64, 67, 72, 67, 71, 74, 79, 69, 72, 76, 81, 60, 64, 67, 72,
      65, 69, 72, 77, 62, 65, 69, 74, 67, 71, 74, 79, 64, 67, 71, 76,
      60, 64, 67, 72, 67, 71, 74, 79, 60, 64, 67, 72, 72, 0, 0, 0,
    ],
    chords: [
      [60, 64, 67], [67, 71, 74], [65, 69, 72], [67, 71, 74],
      [60, 64, 67], [67, 71, 74], [57, 60, 64], [60, 64, 67],
      [65, 69, 72], [62, 65, 69], [67, 71, 74], [64, 67, 71],
      [60, 64, 67], [67, 71, 74], [60, 64, 67], [60, 64, 67],
    ],
  },

  // 8. PORTAL PARKOUR 35: High-energy heroic sky-obstacle adventure synthwave! (64 steps)
  parkour: {
    bpm: 126,
    melodyWave: 'triangle',
    bassWave: 'triangle',
    padWave: 'sine',
    arpWave: 'triangle',
    filterHz: 3200,
    melodyGain: 0.28,
    bassGain: 0.22,
    padGain: 0.12,
    arpGain: 0.085,
    pulseStyle: 'pop',
    melody: [
      76, 0, 79, 83, 84, 0, 83, 79, 81, 0, 79, 76, 74, 0, 76, 0,
      79, 0, 83, 86, 88, 0, 86, 83, 84, 0, 81, 79, 79, 0, 0, 0,
      84, 88, 86, 0, 83, 86, 84, 0, 81, 84, 83, 0, 79, 81, 83, 0,
      84, 0, 86, 88, 91, 0, 88, 86, 84, 0, 83, 0, 84, 0, 0, 0,
    ],
    bass: [
      48, 48, 55, 48, 45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43,
      48, 48, 55, 48, 47, 47, 55, 47, 45, 45, 52, 45, 43, 50, 55, 43,
      41, 41, 48, 41, 43, 43, 50, 43, 45, 45, 52, 45, 40, 40, 47, 40,
      41, 41, 48, 41, 43, 43, 55, 43, 48, 48, 55, 48, 48, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 72, 57, 60, 64, 69, 65, 69, 72, 77, 67, 71, 74, 79,
      60, 64, 67, 72, 59, 62, 67, 74, 57, 60, 64, 69, 55, 59, 62, 67,
      65, 69, 72, 77, 67, 71, 74, 79, 69, 72, 76, 81, 64, 67, 71, 76,
      65, 69, 72, 77, 67, 71, 74, 79, 60, 64, 67, 72, 72, 0, 0, 0,
    ],
    chords: [
      [60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74],
      [60, 64, 67], [59, 62, 67], [57, 60, 64], [55, 59, 62],
      [65, 69, 72], [67, 71, 74], [69, 72, 76], [64, 67, 71],
      [65, 69, 72], [67, 71, 74], [60, 64, 67], [60, 64, 67],
    ],
  },

  // 9. GUERRA DE PINTURA 3D: Energetic funky Turf War Splatoon-inspired synth & slap bass! (64 steps)
  paintarena: {
    bpm: 132,
    melodyWave: 'triangle',
    bassWave: 'sawtooth',
    padWave: 'sine',
    arpWave: 'triangle',
    filterHz: 3400,
    melodyGain: 0.28,
    bassGain: 0.2,
    padGain: 0.11,
    arpGain: 0.085,
    pulseStyle: 'funk',
    melody: [
      76, 79, 83, 0, 81, 79, 76, 74, 76, 0, 79, 83, 86, 0, 83, 0,
      81, 83, 86, 0, 84, 83, 81, 79, 76, 79, 74, 76, 72, 0, 0, 0,
      79, 83, 86, 0, 88, 86, 83, 79, 81, 0, 84, 83, 81, 79, 76, 0,
      74, 76, 79, 83, 86, 0, 84, 81, 83, 0, 79, 0, 76, 0, 0, 0,
    ],
    bass: [
      40, 0, 52, 40, 43, 0, 55, 43, 45, 0, 57, 45, 47, 0, 59, 47,
      48, 0, 60, 48, 47, 0, 59, 47, 45, 0, 57, 45, 43, 50, 55, 43,
      40, 0, 52, 40, 43, 0, 55, 43, 45, 0, 57, 45, 48, 0, 60, 48,
      50, 0, 62, 50, 47, 0, 59, 47, 40, 52, 47, 52, 40, 0, 0, 0,
    ],
    arp: [
      64, 67, 71, 76, 67, 71, 74, 79, 69, 72, 76, 81, 71, 74, 78, 83,
      60, 64, 67, 72, 59, 62, 67, 74, 57, 60, 64, 69, 55, 59, 62, 67,
      64, 67, 71, 76, 67, 71, 74, 79, 69, 72, 76, 81, 60, 64, 67, 72,
      62, 66, 69, 74, 59, 62, 66, 71, 64, 67, 71, 76, 76, 0, 0, 0,
    ],
    chords: [
      [64, 67, 71], [67, 71, 74], [69, 72, 76], [71, 74, 78],
      [60, 64, 67], [59, 62, 67], [57, 60, 64], [55, 59, 62],
      [64, 67, 71], [67, 71, 74], [69, 72, 76], [60, 64, 67],
      [62, 66, 69], [59, 62, 66], [64, 67, 71], [64, 67, 71],
    ],
  },
};

class BackgroundMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientRunning = false;

  private currentScene: MusicSceneId = 'world';
  private muted = false;
  private musicVolume = 0.62;
  private duckUntilMs = 0;

  private timerId: number | null = null;
  private nextStepTime = 0;
  private stepIdx = 0;
  private parkTrackIdx = 0;
  private parkStepIdx = 0;
  private nextBirdTime = 0;
  private userUnlocked = false;

  private ensureAudioGraph(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value =
        this.currentScene === 'world'
          ? PARK_AMBIENT_SOUNDTRACKS[this.parkTrackIdx].filterHz
          : TRACKS[this.currentScene].filterHz;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.compressorNode = this.ctx.createDynamicsCompressor();
      this.compressorNode.threshold.value = -16;
      this.compressorNode.knee.value = 20;
      this.compressorNode.ratio.value = 4;
      this.compressorNode.attack.value = 0.005;
      this.compressorNode.release.value = 0.18;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.0001;

      this.filterNode.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(this.compressorNode);
      this.compressorNode.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended' && this.userUnlocked) {
      this.ctx
        .resume()
        .then(() => {
          this.updateGainEnvelope();
          this.startParkBreeze();
        })
        .catch(() => {});
    }
    return Boolean(this.ctx && this.masterGain && this.filterNode);
  }

  private startParkBreeze() {
    if (this.ambientRunning || !this.ctx || !this.ambientGain) return;
    this.ambientRunning = true;

    // Gentle seamless warm pink-noise breeze loop for sunny park atmosphere
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const fadeEdge = Math.min(1, i / 1200, (len - 1 - i) / 1200);
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.052 * fadeEdge;
    }

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;

    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 440;
    breezeFilter.Q.value = 0.65;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(breezeFilter.frequency);

    noiseSrc.connect(breezeFilter);
    breezeFilter.connect(this.ambientGain);

    noiseSrc.start();
    lfo.start();
  }

  public unlockAndStart() {
    const alreadyUnlocked = this.userUnlocked;
    this.userUnlocked = true;
    if (!this.ensureAudioGraph()) return;

    const kickOff = () => {
      if (!this.ctx) return;
      this.startParkBreeze();
      this.updateGainEnvelope();
      if (this.nextStepTime < this.ctx.currentTime) {
        this.nextStepTime = this.ctx.currentTime + 0.03;
      }
      if (this.nextBirdTime < this.ctx.currentTime) {
        this.nextBirdTime = this.ctx.currentTime + 1.4;
      }
      this.startLoop();
      if (!alreadyUnlocked) {
        this.schedulerTick();
      }
    };

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(kickOff)
        .catch(() => {});
    } else {
      kickOff();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (!muted && this.ctx) {
      this.unlockAndStart();
    } else {
      this.updateGainEnvelope();
    }
  }

  public setVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicVolume > 0.01 && !this.muted && this.userUnlocked) {
      this.unlockAndStart();
    } else {
      this.updateGainEnvelope();
    }
  }

  public getVolume(): number {
    return this.musicVolume;
  }

  public getCurrentParkTrackName(): string {
    return PARK_AMBIENT_SOUNDTRACKS[this.parkTrackIdx]?.name ?? 'Brisa de la Mañana';
  }

  public setScene(scene: MusicSceneId) {
    if (this.currentScene === scene) return;
    this.currentScene = scene;
    this.stepIdx = 0;

    if (this.ctx && this.filterNode && this.masterGain) {
      const now = this.ctx.currentTime;
      const targetHz =
        scene === 'world'
          ? PARK_AMBIENT_SOUNDTRACKS[this.parkTrackIdx].filterHz
          : TRACKS[scene].filterHz;
      this.filterNode.frequency.setTargetAtTime(targetHz, now, 0.18);
      this.nextStepTime = Math.max(this.ctx.currentTime + 0.05, now + 0.05);
      this.updateGainEnvelope();
      if (this.ctx.state === 'running' && this.userUnlocked) {
        this.schedulerTick();
      }
    }
  }

  public duck(durationMs = 1700) {
    this.duckUntilMs = Math.max(this.duckUntilMs, Date.now() + durationMs);
    this.updateGainEnvelope();
    window.setTimeout(() => {
      if (Date.now() >= this.duckUntilMs - 40) {
        this.updateGainEnvelope();
      }
    }, durationMs + 60);
  }

  private getEffectiveGain(): number {
    if (this.muted || this.musicVolume <= 0.005 || !this.userUnlocked) {
      return 0.0001;
    }
    const base = Math.pow(this.musicVolume, 0.78) * 0.85;
    const isDucked = Date.now() < this.duckUntilMs;
    return isDucked ? base * 0.52 : base;
  }

  private updateGainEnvelope() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.getEffectiveGain();
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.09);

    if (this.ambientGain) {
      const breezeTarget =
        this.currentScene === 'world' && !this.muted && this.musicVolume > 0.005 && this.userUnlocked
          ? 0.25
          : 0.0001;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(breezeTarget, now, 0.18);
    }
  }

  private startLoop() {
    if (this.timerId !== null || !this.ctx) return;
    this.nextStepTime = this.ctx.currentTime + 0.03;
    this.nextBirdTime = this.ctx.currentTime + 1.4;
    this.timerId = window.setInterval(() => {
      this.schedulerTick();
    }, 85);
  }

  private schedulerTick() {
    if (!this.ctx || !this.filterNode || !this.userUnlocked) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
      return;
    }
    if (this.ctx.state !== 'running') return;
    if (this.muted || this.musicVolume <= 0.005) {
      this.nextStepTime = this.ctx.currentTime + 0.1;
      return;
    }

    if (this.nextStepTime < this.ctx.currentTime - 0.35) {
      this.nextStepTime = this.ctx.currentTime + 0.02;
    }

    if (this.currentScene === 'world') {
      while (this.nextStepTime < this.ctx.currentTime + 0.28) {
        const track = PARK_AMBIENT_SOUNDTRACKS[this.parkTrackIdx];
        const eighthSec = 60 / track.bpm / 2;
        const totalSteps = track.sections.length * 32; // 128 steps per soundtrack

        this.scheduleParkStep(this.parkStepIdx, this.nextStepTime, eighthSec, track);
        this.nextStepTime += eighthSec;
        this.parkStepIdx++;

        // When one complete 4-section ambient piece finishes, pause 2.2s with just park breeze & birds,
        // then smoothly begin the next original soundtrack in the 6-track cycle!
        if (this.parkStepIdx >= totalSteps) {
          this.parkStepIdx = 0;
          this.parkTrackIdx = (this.parkTrackIdx + 1) % PARK_AMBIENT_SOUNDTRACKS.length;
          const nextTrack = PARK_AMBIENT_SOUNDTRACKS[this.parkTrackIdx];
          this.filterNode.frequency.setTargetAtTime(nextTrack.filterHz, this.nextStepTime + 1.4, 0.4);
          this.nextStepTime += 2.3;
          break;
        }
      }

      // Gentle sunny songbird chirps in the park environment
      if (this.ctx.currentTime >= this.nextBirdTime) {
        this.scheduleParkBirdChirp(this.ctx.currentTime + 0.08);
        this.nextBirdTime = this.ctx.currentTime + 3.6 + Math.random() * 3.4;
      }
      return;
    }

    const spec = TRACKS[this.currentScene];
    const eighthSec = 60 / spec.bpm / 2;
    const loopLen = Math.max(spec.melody.length, spec.bass.length);

    while (this.nextStepTime < this.ctx.currentTime + 0.24) {
      this.scheduleStep(this.stepIdx, this.nextStepTime, eighthSec, spec);
      this.nextStepTime += eighthSec;
      this.stepIdx = (this.stepIdx + 1) % loopLen;
    }
  }

  private scheduleParkBirdChirp(when: number) {
    if (!this.ctx || !this.masterGain) return;
    const baseFreqs = [1760, 1975, 2217, 2349];
    const startF = baseFreqs[Math.floor(Math.random() * baseFreqs.length)];
    const chirpCount = Math.random() < 0.55 ? 2 : 3;

    for (let i = 0; i < chirpCount; i++) {
      const t = when + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f0 = startF * (1 + i * 0.08);
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.24, t + 0.045);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.94, t + 0.095);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.052, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  private scheduleParkStep(
    globalStep: number,
    when: number,
    eighthSec: number,
    track: ParkAmbientTrack
  ) {
    if (!this.ctx || !this.filterNode) return;
    const sectionIdx = Math.floor(globalStep / 32) % track.sections.length;
    const localStep = globalStep % 32;
    const section = track.sections[sectionIdx];

    // Gentle fade in on first 4 steps and soft fade out on final 4 steps of the piece
    const fadeFactor =
      globalStep < 4
        ? 0.45 + globalStep * 0.14
        : globalStep >= track.sections.length * 32 - 4
        ? 0.55
        : 1.0;

    // Warm atmospheric pad chord once per bar (every 8 eighth-notes) with slow attack & long tail
    if (localStep % 8 === 0 && section.chords.length > 0) {
      const barIdx = Math.floor(localStep / 8) % section.chords.length;
      const chord = section.chords[barIdx];
      chord.forEach((m) => {
        this.playVoiceNote(
          midiToFreq(m),
          when,
          eighthSec * 7.8,
          'sine',
          (track.padGain * fadeFactor) / chord.length,
          0.32
        );
      });
    }

    // Soft lyrical flute/harp ambient melody (warm sine fundamental + delicate airy octave)
    const leadNote = section.lead[localStep];
    if (leadNote > 0) {
      const freq = midiToFreq(leadNote);
      this.playVoiceNote(
        freq,
        when,
        eighthSec * track.leadReleaseMult,
        'sine',
        track.leadGain * fadeFactor,
        track.leadAttack
      );
      this.playVoiceNote(
        freq * 2,
        when + 0.012,
        eighthSec * (track.leadReleaseMult * 0.62),
        'sine',
        track.leadGain * 0.18 * fadeFactor,
        track.leadAttack + 0.015
      );
    }

    // Gentle deep warm bass anchor
    const bassNote = section.bass[localStep];
    if (bassNote > 0) {
      this.playVoiceNote(
        midiToFreq(bassNote),
        when,
        eighthSec * 6.2,
        'sine',
        track.bassGain * fadeFactor,
        0.11
      );
    }

    // Optional soft wind-chime / harp shimmer
    if (section.ornament) {
      const orn = section.ornament[localStep];
      if (orn > 0) {
        this.playVoiceNote(
          midiToFreq(orn),
          when,
          eighthSec * 3.1,
          'sine',
          track.ornamentGain * fadeFactor,
          0.035
        );
      }
    }

    // Upbeat friendly rhythmic groove for the Park!
    if (localStep % 4 === 0) {
      this.playSoftKick(when, 0.08 * fadeFactor);
    }
    if (localStep % 8 === 4) {
      this.playDrumNoise('snare', when, 0.036 * fadeFactor);
    } else if (localStep % 2 === 1) {
      this.playDrumNoise('hat', when, 0.022 * fadeFactor);
    }
  }

  private scheduleStep(step: number, when: number, eighthSec: number, spec: TrackSpec) {
    if (!this.ctx || !this.filterNode) return;

    const melodyNote = spec.melody[step % spec.melody.length];
    if (melodyNote > 0) {
      const freq = midiToFreq(melodyNote);
      this.playVoiceNote(
        freq,
        when,
        eighthSec * 1.75,
        spec.melodyWave,
        spec.melodyGain,
        0.014
      );
      if (step % 2 === 0) {
        this.playVoiceNote(
          freq * 2,
          when,
          eighthSec * 1.05,
          'sine',
          spec.melodyGain * 0.18,
          0.01
        );
      }
    }

    const bassNote = spec.bass[step % spec.bass.length];
    if (bassNote > 0) {
      this.playVoiceNote(
        midiToFreq(bassNote),
        when,
        eighthSec * 1.55,
        spec.bassWave,
        spec.bassGain,
        0.016
      );
    }

    if (spec.arp && spec.arpGain) {
      const arpNote = spec.arp[step % spec.arp.length];
      if (arpNote > 0) {
        this.playVoiceNote(
          midiToFreq(arpNote),
          when,
          eighthSec * 0.85,
          spec.arpWave ?? 'sine',
          spec.arpGain,
          0.01
        );
      }
    }

    if (step % 4 === 0 && spec.chords.length > 0) {
      const chord = spec.chords[Math.floor(step / 4) % spec.chords.length];
      chord.forEach((m) => {
        this.playVoiceNote(
          midiToFreq(m),
          when,
          eighthSec * 3.85,
          spec.padWave,
          spec.padGain / chord.length,
          0.065
        );
      });
    }

    // Punchy rhythmic percussion tailored to each game mode
    const pStyle = spec.pulseStyle ?? 'none';
    if (pStyle === 'funk') {
      if (step % 4 === 0 || step % 8 === 3) this.playSoftKick(when, 0.135);
      if (step % 4 === 2) this.playDrumNoise('snare', when, 0.088);
      this.playDrumNoise('hat', when, step % 2 === 1 ? 0.044 : 0.024);
    } else if (pStyle === 'study' || pStyle === 'tactical') {
      if (step % 4 === 0) this.playSoftKick(when, 0.095);
      if (step % 4 === 2) this.playDrumNoise('snare', when, 0.042);
      if (step % 2 === 1) this.playDrumNoise('hat', when, 0.028);
    } else if (pStyle === 'pop' || pStyle === 'gameshow') {
      if (step % 4 === 0 || step % 8 === 6) this.playSoftKick(when, pStyle === 'gameshow' ? 0.125 : 0.11);
      if (step % 4 === 2) this.playDrumNoise('snare', when, 0.072);
      if (step % 2 === 1) this.playDrumNoise('hat', when, 0.036);
    } else if (pStyle === 'heartbeat') {
      if (step % 8 === 0) this.playSoftKick(when, 0.115);
      if (step % 8 === 1) this.playSoftKick(when, 0.078);
      if (step % 4 === 2) this.playDrumNoise('hat', when, 0.025);
    } else if (pStyle === 'space') {
      if (step % 8 === 0 || step % 8 === 4) this.playSoftKick(when, 0.075);
      if (step % 4 === 2) this.playDrumNoise('hat', when, 0.024);
    } else if (pStyle === 'lofi') {
      if (step % 4 === 0) this.playSoftKick(when, 0.075);
      if (step % 4 === 2) this.playDrumNoise('snare', when, 0.036);
      if (step % 2 === 1) this.playDrumNoise('hat', when, 0.018);
    }
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === this.ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(this.ctx.sampleRate * 0.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playDrumNoise(kind: 'snare' | 'hat', when: number, peakGain: number) {
    if (!this.ctx || !this.masterGain) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = kind === 'snare' ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(kind === 'snare' ? 1950 : 6200, when);
    filter.Q.value = kind === 'snare' ? 0.9 : 0.7;

    const dur = kind === 'snare' ? 0.11 : 0.042;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peakGain), when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(when);
    src.stop(when + dur + 0.01);

    if (kind === 'snare') {
      const body = this.ctx.createOscillator();
      const bodyGain = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(195, when);
      body.frequency.exponentialRampToValueAtTime(95, when + 0.065);
      bodyGain.gain.setValueAtTime(0.0005, when);
      bodyGain.gain.linearRampToValueAtTime(peakGain * 0.75, when + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.0005, when + 0.075);
      body.connect(bodyGain);
      bodyGain.connect(this.masterGain);
      body.start(when);
      body.stop(when + 0.085);
    }
  }

  private playSoftKick(when: number, peakGain: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.095);

    gain.gain.setValueAtTime(0.0005, when);
    gain.gain.linearRampToValueAtTime(peakGain, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, when + 0.115);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.13);
  }

  private playVoiceNote(
    freq: number,
    when: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    attack: number
  ) {
    if (!this.ctx || !this.filterNode) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);

    const safePeak = Math.max(0.0005, peakGain);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(safePeak, when + Math.min(attack, duration * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(gain);
    gain.connect(this.filterNode);
    osc.start(when);
    osc.stop(when + duration + 0.04);
  }
}

export const musicEngine = new BackgroundMusicEngine();
