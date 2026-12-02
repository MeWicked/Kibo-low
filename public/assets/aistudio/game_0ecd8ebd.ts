export type GameArea = 'world' | 'math' | 'english' | 'planets' | 'body' | 'studio' | 'minesweeper';

export type ParkStationId =
  | GameArea
  | 'quizcave'
  | 'parkour'
  | 'customize'
  | 'shop'
  | 'daily'
  | 'accessibility'
  | 'share'
  | 'cafe'
  | 'dancefloor';

export type QuizArenaPhase = 'idle' | 'countdown' | 'reveal' | 'lost_water' | 'victory';

export interface QuizArenaHudState {
  inArena: boolean;
  phase: QuizArenaPhase;
  round: number;
  totalRounds: number;
  score: number;
  timeLeft: number;
  category: string;
  prompt: string;
  icon: string;
  options: { label: string; emoji?: string }[];
  correctIndex: number;
  wasCorrect: boolean | null;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export type PetSpeciesId = 'lumi' | 'neko' | 'dog' | 'sheep';
export type PetSkinId =
  | 'parrot'
  | 'fox'
  | 'sky'
  | 'coral'
  | 'mango'
  | 'mint'
  | 'lavender'
  | 'cosmic'
  | 'tiger'
  | 'galaxy'
  | 'obsidian'
  | 'cherry'
  | 'pilot_cat'
  | 'cyber_ninja'
  | 'solar_knight'
  | 'aurora_fox'
  | 'golden_dog';

export type PetHatId =
  | 'none'
  | 'cap'
  | 'wizard'
  | 'astronaut'
  | 'crown'
  | 'sprout'
  | 'headphones'
  | 'viking'
  | 'halo'
  | 'beret'
  | 'party';

export type PetGlassesId =
  | 'none'
  | 'round'
  | 'star'
  | 'visor'
  | 'heart'
  | 'monocle'
  | 'goggles';

export type PetAccessoryId =
  | 'none'
  | 'jetpack'
  | 'wings'
  | 'cape'
  | 'aura'
  | 'scarf'
  | 'guitar'
  | 'dragonwings';

export type WorldThemeId = 'meadow' | 'space' | 'toybox';

export type PetReaction =
  | 'idle'
  | 'happy'
  | 'excited'
  | 'thinking'
  | 'eat'
  | 'dance'
  | 'oops'
  | 'sad'
  | 'worried'
  | 'angry'
  | 'admire'
  | 'emote'
  | 'emote67'
  | 'arm_cheer'
  | 'exploded';

export type ParkourObstacleKind = 'platform' | 'moving' | 'bounce' | 'ladder' | 'doors' | 'finish';

export interface ParkourQuestion {
  id: string;
  category: string;
  icon: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface ParkourHudState {
  inParkour: boolean;
  active: boolean;
  completed: boolean;
  currentObstacle: number;
  totalObstacles: number;
  obstacleKind: ParkourObstacleKind;
  activeQuestion: ParkourQuestion | null;
  doorPrompt: string | null;
  feedback: string | null;
  wrongCount: number;
}

export interface PetCustomization {
  name: string;
  species: PetSpeciesId;
  skin: PetSkinId;
  hat: PetHatId;
  glasses: PetGlassesId;
  accessory: PetAccessoryId;
  worldTheme: WorldThemeId;
}

export interface PetNeeds {
  happiness: number;
  energy: number;
  hunger: number;
}

export interface AccessibilitySettings {
  dyslexiaMode: boolean;
  autoVoice: boolean;
  calmMotion: boolean;
  highContrast: boolean;
  bilingualHints: boolean;
}

export interface SavedArtwork {
  id: string;
  title: string;
  dataUrl: string;
  createdAt: string;
}

export type SubjectKey = 'math' | 'english' | 'planets' | 'body' | 'minesweeper';

export type ControlColorTheme = 'sky' | 'emerald' | 'purple' | 'amber' | 'rose';

export interface ControlSettings {
  scale: number;
  handedness: 'left-stick' | 'right-stick';
  colorTheme: ControlColorTheme;
}

export interface PlayerProgress {
  stars: number;
  gems: number;
  xp: number;
  level: number;
  streakDays: number;
  lastClaimDate: string | null;
  claimedDayIndexes: number[];
  lessonsCompletedToday: number;
  totalLessonsCompleted: number;
  unlockedItems: string[];
  unlockedDifficulties: Record<SubjectKey, Difficulty[]>;
  customization: PetCustomization;
  petNeeds: PetNeeds;
  accessibility: AccessibilitySettings;
  artworks: SavedArtwork[];
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  cameraSensitivity: number;
  controlSettings: ControlSettings;
  devMode: boolean;
}
