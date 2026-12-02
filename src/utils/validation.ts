import {
  ALL_ACCESSORIES,
  ALL_GLASSES,
  ALL_HATS,
  ALL_SKINS,
  SHOP_SPECIES,
  WORLD_THEMES,
} from '../data/gameContent';
import {
  AccessibilitySettings,
  ControlColorTheme,
  ControlSettings,
  Difficulty,
  PaintArenaMode,
  PaintMapId,
  PaintWeaponId,
  PetAccessoryId,
  PetCustomization,
  PetGlassesId,
  PetHatId,
  PetSkinId,
  PetSpeciesId,
  PlayerProgress,
  SavedArtwork,
  SubjectKey,
  WorldThemeId,
} from '../types/game';

const VALID_SPECIES = new Set<string>(SHOP_SPECIES.map((s) => s.id));
const VALID_SKINS = new Set<string>(ALL_SKINS.map((s) => s.id));
const VALID_HATS = new Set<string>(ALL_HATS.map((h) => h.id));
const VALID_GLASSES = new Set<string>(ALL_GLASSES.map((g) => g.id));
const VALID_ACCESSORIES = new Set<string>(ALL_ACCESSORIES.map((a) => a.id));
const VALID_THEMES = new Set<string>(WORLD_THEMES.map((t) => t.id));
const VALID_DIFFICULTIES = new Set<Difficulty>(['easy', 'medium', 'hard']);
const SUBJECT_KEYS: SubjectKey[] = ['math', 'english', 'planets', 'body', 'minesweeper'];

export const DEFAULT_PROGRESS: PlayerProgress = {
  stars: 45,
  gems: 25,
  xp: 20,
  level: 1,
  streakDays: 0,
  lastClaimDate: null,
  claimedDayIndexes: [],
  lessonsCompletedToday: 0,
  totalLessonsCompleted: 0,
  unlockedItems: [
    'species:lumi',
    'species:dog',
    'species:sheep',
    'skin:parrot',
    'skin:fox',
    'skin:sky',
    'skin:pilot_cat',
    'hat:none',
    'glasses:none',
    'accessory:none',
    'worldTheme:meadow',
    'worldTheme:night',
  ],
  unlockedDifficulties: {
    math: ['easy'],
    english: ['easy'],
    planets: ['easy'],
    body: ['easy'],
    minesweeper: ['easy'],
  },
  customization: {
    name: 'Lumi',
    species: 'lumi',
    skin: 'parrot',
    hat: 'none',
    glasses: 'none',
    accessory: 'none',
    worldTheme: 'meadow',
  },
  petNeeds: {
    happiness: 85,
    energy: 90,
    hunger: 75,
  },
  accessibility: {
    dyslexiaMode: false,
    autoVoice: false,
    calmMotion: false,
    highContrast: false,
    bilingualHints: true,
  },
  artworks: [],
  muted: false,
  musicVolume: 0.62,
  sfxVolume: 0.85,
  cameraSensitivity: 1.0,
  controlSettings: {
    scale: 1.0,
    handedness: 'left-stick',
    colorTheme: 'sky',
  },
  devMode: false,
};

export interface ValidationResult<T> {
  valid: boolean;
  sanitized: T;
  error?: string;
}

export function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function clampFloat(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function validateGridCoords(
  row: number,
  col: number,
  rows: number,
  cols: number
): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    Number.isInteger(rows) &&
    Number.isInteger(cols) &&
    row >= 0 &&
    row < rows &&
    col >= 0 &&
    col < cols
  );
}

export function sanitizeText(input: string): string {
  return input.replace(/[<>{}[\]\\]/g, '').replace(/\s+/g, ' ').trim();
}

export function validatePetName(input: string): ValidationResult<string> {
  const cleaned = sanitizeText(input);
  if (cleaned.length < 2) {
    return {
      valid: false,
      sanitized: cleaned,
      error: 'El nombre debe tener al menos 2 letras.',
    };
  }
  if (cleaned.length > 14) {
    return {
      valid: false,
      sanitized: cleaned.slice(0, 14),
      error: 'El nombre no puede pasar de 14 letras.',
    };
  }
  if (!/^[\p{L}\p{N} ._-]+$/u.test(cleaned)) {
    return {
      valid: false,
      sanitized: cleaned.replace(/[^\p{L}\p{N} ._-]/gu, ''),
      error: 'Usa solo letras, números o espacios.',
    };
  }
  if (!/\p{L}/u.test(cleaned)) {
    return {
      valid: false,
      sanitized: cleaned,
      error: 'El nombre debe incluir al menos una letra.',
    };
  }
  return { valid: true, sanitized: cleaned };
}

export function validateArtworkTitle(input: string): ValidationResult<string> {
  const cleaned = sanitizeText(input);
  if (cleaned.length < 2) {
    return {
      valid: false,
      sanitized: cleaned,
      error: 'Escribe un título de al menos 2 letras para tu obra.',
    };
  }
  if (cleaned.length > 28) {
    return {
      valid: false,
      sanitized: cleaned.slice(0, 28),
      error: 'El título debe tener máximo 28 caracteres.',
    };
  }
  return { valid: true, sanitized: cleaned };
}

export function isCanvasBlank(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const baseR = data[0];
  const baseG = data[1];
  const baseB = data[2];
  let diffPixels = 0;
  // Compare against top-left background color so custom backgrounds also detect strokes
  for (let i = 0; i < data.length; i += 4 * 16) {
    const dr = Math.abs(data[i] - baseR);
    const dg = Math.abs(data[i + 1] - baseG);
    const db = Math.abs(data[i + 2] - baseB);
    if (dr + dg + db > 36) {
      diffPixels++;
      if (diffPixels >= 10) return false;
    }
  }
  return true;
}

function isSafeImageDataUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  if (url.length > 2_500_000) return false;
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
}

export function validateAndSanitizeProgress(
  raw: unknown
): { ok: true; data: PlayerProgress } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'El archivo no contiene datos válidos de partida.' };
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.stars !== 'number' && typeof obj.customization !== 'object') {
    return { ok: false, error: 'Faltan los campos principales de KiboWorld.' };
  }

  const unlockedSet = new Set<string>(DEFAULT_PROGRESS.unlockedItems);
  if (Array.isArray(obj.unlockedItems)) {
    for (const item of obj.unlockedItems) {
      if (typeof item === 'string' && /^[a-zA-Z]+:[a-zA-Z0-9_-]+$/.test(item)) {
        unlockedSet.add(item);
      }
    }
  }

  const rawCustom =
    obj.customization && typeof obj.customization === 'object'
      ? (obj.customization as Record<string, unknown>)
      : {};

  const rawName = typeof rawCustom.name === 'string' ? rawCustom.name : 'Lumi';
  const upgradedName = rawName === 'Kibo' ? 'Lumi' : rawName;
  const nameCheck = validatePetName(upgradedName);
  const safeName = nameCheck.valid ? nameCheck.sanitized : 'Lumi';

  const hadParrotBefore =
    Array.isArray(obj.unlockedItems) && obj.unlockedItems.includes('skin:parrot');

  const speciesCandidate = typeof rawCustom.species === 'string' ? rawCustom.species : 'lumi';
  const skinCandidateRaw = typeof rawCustom.skin === 'string' ? rawCustom.skin : 'parrot';
  const skinCandidate =
    !hadParrotBefore && (skinCandidateRaw === 'fox' || skinCandidateRaw === 'sky')
      ? 'parrot'
      : skinCandidateRaw;
  const hatCandidate = typeof rawCustom.hat === 'string' ? rawCustom.hat : 'none';
  const glassesCandidate = typeof rawCustom.glasses === 'string' ? rawCustom.glasses : 'none';
  const accCandidate = typeof rawCustom.accessory === 'string' ? rawCustom.accessory : 'none';
  const themeCandidate = typeof rawCustom.worldTheme === 'string' ? rawCustom.worldTheme : 'meadow';

  const species: PetSpeciesId =
    VALID_SPECIES.has(speciesCandidate) &&
    (speciesCandidate === 'lumi' ||
      speciesCandidate === 'dog' ||
      speciesCandidate === 'sheep' ||
      unlockedSet.has(`species:${speciesCandidate}`))
      ? (speciesCandidate as PetSpeciesId)
      : 'lumi';

  const skin: PetSkinId =
    VALID_SKINS.has(skinCandidate) &&
    (skinCandidate === 'parrot' ||
      skinCandidate === 'fox' ||
      skinCandidate === 'sky' ||
      skinCandidate === 'pilot_cat' ||
      unlockedSet.has(`skin:${skinCandidate}`))
      ? (skinCandidate as PetSkinId)
      : 'parrot';

  const hat: PetHatId =
    VALID_HATS.has(hatCandidate) && (hatCandidate === 'none' || unlockedSet.has(`hat:${hatCandidate}`))
      ? (hatCandidate as PetHatId)
      : 'none';

  const glasses: PetGlassesId =
    VALID_GLASSES.has(glassesCandidate) &&
    (glassesCandidate === 'none' || unlockedSet.has(`glasses:${glassesCandidate}`))
      ? (glassesCandidate as PetGlassesId)
      : 'none';

  const accessory: PetAccessoryId =
    VALID_ACCESSORIES.has(accCandidate) &&
    (accCandidate === 'none' || unlockedSet.has(`accessory:${accCandidate}`))
      ? (accCandidate as PetAccessoryId)
      : 'none';

  const worldTheme: WorldThemeId =
    VALID_THEMES.has(themeCandidate) &&
    (themeCandidate === 'meadow' ||
      themeCandidate === 'night' ||
      unlockedSet.has(`worldTheme:${themeCandidate}`))
      ? (themeCandidate as WorldThemeId)
      : 'meadow';

  const customization: PetCustomization = {
    name: safeName,
    species,
    skin,
    hat,
    glasses,
    accessory,
    worldTheme,
  };

  const rawDiffs =
    obj.unlockedDifficulties && typeof obj.unlockedDifficulties === 'object'
      ? (obj.unlockedDifficulties as Record<string, unknown>)
      : {};

  const unlockedDifficulties = {} as Record<SubjectKey, Difficulty[]>;
  for (const subj of SUBJECT_KEYS) {
    const arr = Array.isArray(rawDiffs[subj]) ? (rawDiffs[subj] as unknown[]) : [];
    const set = new Set<Difficulty>(['easy']);
    for (const d of arr) {
      if (typeof d === 'string' && VALID_DIFFICULTIES.has(d as Difficulty)) {
        set.add(d as Difficulty);
      }
    }
    unlockedDifficulties[subj] = Array.from(set);
  }

  const rawNeeds =
    obj.petNeeds && typeof obj.petNeeds === 'object'
      ? (obj.petNeeds as Record<string, unknown>)
      : {};

  const rawAccess =
    obj.accessibility && typeof obj.accessibility === 'object'
      ? (obj.accessibility as Record<string, unknown>)
      : {};

  const accessibility: AccessibilitySettings = {
    dyslexiaMode: Boolean(rawAccess.dyslexiaMode),
    autoVoice: Boolean(rawAccess.autoVoice),
    calmMotion: Boolean(rawAccess.calmMotion),
    highContrast: Boolean(rawAccess.highContrast),
    bilingualHints:
      typeof rawAccess.bilingualHints === 'boolean' ? rawAccess.bilingualHints : true,
  };

  const artworks: SavedArtwork[] = [];
  if (Array.isArray(obj.artworks)) {
    for (const art of obj.artworks.slice(0, 12)) {
      if (!art || typeof art !== 'object') continue;
      const a = art as Record<string, unknown>;
      if (
        typeof a.id === 'string' &&
        typeof a.title === 'string' &&
        isSafeImageDataUrl(a.dataUrl)
      ) {
        const titleRes = validateArtworkTitle(a.title);
        artworks.push({
          id: sanitizeText(a.id).slice(0, 32) || `${Date.now()}`,
          title: titleRes.sanitized || 'Obra de Arte',
          dataUrl: a.dataUrl,
          createdAt: typeof a.createdAt === 'string' ? a.createdAt : new Date().toISOString(),
        });
      }
    }
  }

  const lastClaimDate =
    typeof obj.lastClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastClaimDate)
      ? obj.lastClaimDate
      : null;

  const claimedDayIndexes = Array.isArray(obj.claimedDayIndexes)
    ? obj.claimedDayIndexes
        .filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 365)
        .slice(0, 60)
    : [];

  const rawControls =
    obj.controlSettings && typeof obj.controlSettings === 'object'
      ? (obj.controlSettings as Record<string, unknown>)
      : {};
  const validControlThemes = new Set<ControlColorTheme>(['sky', 'emerald', 'purple', 'amber', 'rose']);
  const controlColorTheme: ControlColorTheme =
    typeof rawControls.colorTheme === 'string' && validControlThemes.has(rawControls.colorTheme as ControlColorTheme)
      ? (rawControls.colorTheme as ControlColorTheme)
      : 'sky';
  const controlSettings: ControlSettings = {
    scale: clampFloat(rawControls.scale, 0.75, 1.35, DEFAULT_PROGRESS.controlSettings.scale),
    handedness: rawControls.handedness === 'right-stick' ? 'right-stick' : 'left-stick',
    colorTheme: controlColorTheme,
  };

  return {
    ok: true,
    data: {
      stars: clampInt(obj.stars, 0, 999999, DEFAULT_PROGRESS.stars),
      gems: clampInt(obj.gems, 0, 999999, DEFAULT_PROGRESS.gems),
      xp: clampInt(obj.xp, 0, 99, DEFAULT_PROGRESS.xp),
      level: clampInt(obj.level, 1, 999, DEFAULT_PROGRESS.level),
      streakDays: clampInt(obj.streakDays, 0, 9999, DEFAULT_PROGRESS.streakDays),
      lastClaimDate,
      claimedDayIndexes,
      lessonsCompletedToday: clampInt(obj.lessonsCompletedToday, 0, 999, 0),
      totalLessonsCompleted: clampInt(obj.totalLessonsCompleted, 0, 99999, 0),
      unlockedItems: Array.from(unlockedSet),
      unlockedDifficulties,
      customization,
      petNeeds: {
        happiness: clampInt(rawNeeds.happiness, 0, 100, DEFAULT_PROGRESS.petNeeds.happiness),
        energy: clampInt(rawNeeds.energy, 0, 100, DEFAULT_PROGRESS.petNeeds.energy),
        hunger: clampInt(rawNeeds.hunger, 0, 100, DEFAULT_PROGRESS.petNeeds.hunger),
      },
      accessibility,
      artworks,
      muted: Boolean(obj.muted),
      musicVolume: clampFloat(obj.musicVolume, 0, 1, DEFAULT_PROGRESS.musicVolume),
      sfxVolume: clampFloat(obj.sfxVolume, 0, 1, DEFAULT_PROGRESS.sfxVolume),
      cameraSensitivity: clampFloat(obj.cameraSensitivity, 0.4, 2.4, DEFAULT_PROGRESS.cameraSensitivity),
      controlSettings,
      devMode: Boolean(obj.devMode),
    },
  };
}

export function validatePaintArenaMode(mode: unknown): PaintArenaMode {
  if (mode === '1v1') return '1v1';
  if (mode === '3v3') return '3v3';
  return '2v2';
}

export function validatePaintWeaponId(weapon: unknown): PaintWeaponId {
  if (weapon === 'blaster') return 'blaster';
  if (weapon === 'aerospray') return 'aerospray';
  return 'roller';
}

export function validatePaintMapId(mapId: unknown): PaintMapId {
  return mapId === 'salmon_run' ? 'salmon_run' : 'skate_peak';
}

export function sanitizePaintMatchRewards(stars: number, gems: number): { stars: number; gems: number } {
  return {
    stars: clampInt(stars, 0, 250, 15),
    gems: clampInt(gems, 0, 120, 5),
  };
}

