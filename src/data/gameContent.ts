import {
  Difficulty,
  PetAccessoryId,
  PetGlassesId,
  PetHatId,
  PetSkinId,
  PetSpeciesId,
  WorldThemeId,
} from '../types/game';

export interface CatalogItem<T extends string = string> {
  id: T;
  label: string;
  labelEn: string;
  cost: number;
  currency?: 'stars' | 'gems';
  color?: string;
  accent?: string;
  badge?: string;
  description: string;
}

// ==========================================
// ARMARIO PRINCIPAL (ESTRELLAS ⭐ - INTACTO)
// ==========================================
export const PET_SKINS: CatalogItem<PetSkinId>[] = [
  { id: 'parrot', label: 'Guacamayo Tropical', labelEn: 'Tropical Macaw', cost: 0, color: '#10B981', accent: '#FEF08A', description: 'Plumaje esmeralda vibrante, pecho dorado y alas turquesa' },
  { id: 'fox', label: 'Loro Sol Ámbar', labelEn: 'Amber Sun', cost: 0, color: '#F97316', accent: '#FFFDF7', description: 'Plumaje naranja brillante con pecho blanco cremoso' },
  { id: 'sky', label: 'Guacamayo Azul', labelEn: 'Blue Macaw', cost: 0, color: '#0EA5E9', accent: '#FEF08A', description: 'Plumas azul cielo brillante con detalles dorados' },
  { id: 'coral', label: 'Loro Coral Rojo', labelEn: 'Scarlet Coral', cost: 20, color: '#F43F5E', accent: '#FFE4E6', description: 'Plumas rojo coral llenas de energía' },
  { id: 'mango', label: 'Periquito Sol', labelEn: 'Sunny Mango', cost: 25, color: '#FBBF24', accent: '#FEF3C7', description: 'Dorado brillante como el sol de verano' },
  { id: 'mint', label: 'Cacatúa Menta', labelEn: 'Forest Mint', cost: 30, color: '#34D399', accent: '#D1FAE5', description: 'Verde fresco y plumaje aventurero' },
  { id: 'lavender', label: 'Ave Lavanda', labelEn: 'Magic Lavender', cost: 35, color: '#A78BFA', accent: '#EDE9FE', description: 'Tonos mágicos de plumaje violeta' },
  { id: 'cosmic', label: 'Fénix Cósmico', labelEn: 'Cosmic Star', cost: 50, color: '#6366F1', accent: '#FBCFE8', description: 'Plumas estelares que brillan como galaxia' },
  {
    id: 'pilot_cat',
    label: 'Gato Piloto Naranja',
    labelEn: 'Orange Pilot Cat',
    cost: 0,
    color: '#EA580C',
    accent: '#FFFDF7',
    badge: '⭐ Especial',
    description: 'Chaqueta azul, bufanda con cascabel dorado, gafas en la frente y ojos verde neón',
  },
  {
    id: 'cyber_ninja',
    label: 'Ninja Neón Sombra',
    labelEn: 'Neon Shadow Ninja',
    cost: 35,
    color: '#1E293B',
    accent: '#38BDF8',
    badge: '⭐ Especial',
    description: 'Traje nocturno ninja, cinta neón cian y ojos luminosos',
  },
  {
    id: 'solar_knight',
    label: 'Caballero Solar',
    labelEn: 'Solar Knight',
    cost: 45,
    color: '#DC2626',
    accent: '#FBBF24',
    badge: '⭐ Especial',
    description: 'Armadura dorada real, emblema solar y capa carmesí',
  },
];

export const PET_HATS: CatalogItem<PetHatId>[] = [
  { id: 'none', label: 'Sin Sombrero', labelEn: 'No Hat', cost: 0, description: 'Penacho de plumas al viento' },
  { id: 'cap', label: 'Gorra Explorador', labelEn: 'Explorer Cap', cost: 15, color: '#EF4444', description: 'Lista para aventuras' },
  { id: 'sprout', label: 'Brote Feliz', labelEn: 'Happy Sprout', cost: 20, color: '#22C55E', description: 'Una hojita que crece contigo' },
  { id: 'headphones', label: 'Audífonos Pop', labelEn: 'Pop Headphones', cost: 30, color: '#EC4899', description: 'Para escuchar música e inglés' },
  { id: 'wizard', label: 'Sombrero Mago', labelEn: 'Wizard Hat', cost: 40, color: '#7C3AED', description: 'Magia matemática de estrellas' },
  { id: 'astronaut', label: 'Casco Espacial', labelEn: 'Space Helmet', cost: 45, color: '#38BDF8', description: 'Perfecto para viajar a Marte' },
  { id: 'crown', label: 'Corona Real', labelEn: 'Royal Crown', cost: 60, color: '#F59E0B', description: 'Para campeones de misiones' },
];

export const PET_GLASSES: CatalogItem<PetGlassesId>[] = [
  { id: 'none', label: 'Sin Lentes', labelEn: 'None', cost: 0, description: 'Mirada brillante y curiosa' },
  { id: 'round', label: 'Lentes Sabio', labelEn: 'Smart Glasses', cost: 15, color: '#1E293B', description: 'Estilo científico genial' },
  { id: 'star', label: 'Gafas Estrella', labelEn: 'Star Shades', cost: 30, color: '#F59E0B', description: '¡Súper estrella del parque!' },
  { id: 'visor', label: 'Visor Futurista', labelEn: 'Cyber Visor', cost: 40, color: '#06B6D4', description: 'Visión holográfica curva' },
];

export const PET_ACCESSORIES: CatalogItem<PetAccessoryId>[] = [
  { id: 'none', label: 'Equipo Aventurero', labelEn: 'Adventurer Pack', cost: 0, description: 'Mochila de cuero con hebillas y bufanda tejida' },
  { id: 'cape', label: 'Capa Héroe', labelEn: 'Hero Cape', cost: 25, color: '#EF4444', description: 'Capa roja que vuela al correr' },
  { id: 'wings', label: 'Alas Mariposa', labelEn: 'Butterfly Wings', cost: 35, color: '#F472B6', description: 'Alas coloridas que aletean' },
  { id: 'jetpack', label: 'Jetpack Cohete', labelEn: 'Rocket Jetpack', cost: 50, color: '#3B82F6', description: '¡Propulsores de juguete!' },
  { id: 'aura', label: 'Aura Estelar', labelEn: 'Starry Orbit', cost: 55, color: '#FBBF24', description: 'Estrellitas orbitando tu cuerpo' },
];

export const WORLD_THEMES: CatalogItem<WorldThemeId>[] = [
  { id: 'meadow', label: 'Pradera Soleada', labelEn: 'Sunny Meadow', cost: 0, color: '#4ADE80', description: 'Pasto verde, flores y cielo azul' },
  { id: 'night', label: 'Noche Estrellada', labelEn: 'Starry Night', cost: 0, color: '#1E1B4B', badge: '🌙 Nuevo', description: 'Luna brillante, estrellas y faroles encendidos en el parque' },
  { id: 'toybox', label: 'Ciudad Juguete', labelEn: 'Toy Block City', cost: 35, color: '#FBBF24', description: 'Bloques gigantes y arcoíris' },
  { id: 'space', label: 'Base Espacial', labelEn: 'Space Station', cost: 45, color: '#6366F1', description: 'Cráteres brillantes y cristales' },
];

// ==========================================
// TIENDA EXCLUSIVA DE GEMAS 💎 (SEPARADA)
// ==========================================
export const SHOP_SPECIES: CatalogItem<PetSpeciesId>[] = [
  {
    id: 'lumi',
    label: 'Lumi Loro Tropical',
    labelEn: 'Lumi Tropical Parrot',
    cost: 0,
    currency: 'gems',
    color: '#10B981',
    accent: '#FEF08A',
    badge: '🦜 Original',
    description: 'Tu tierno loro aventurero con penacho suave, pico dulce y plumaje colorido',
  },
  {
    id: 'dog',
    label: 'Perrito Aventurero',
    labelEn: 'Adventure Puppy',
    cost: 0,
    currency: 'gems',
    color: '#F59E0B',
    accent: '#FEF3C7',
    badge: '🐶 Gratis',
    description: 'Perrito juguetón con orejitas caídas, collar con plaquita dorada y cola feliz',
  },
  {
    id: 'sheep',
    label: 'Oveja Esponjosa',
    labelEn: 'Fluffy Sheep',
    cost: 0,
    currency: 'gems',
    color: '#FFFBEB',
    accent: '#FBCFE8',
    badge: '🐑 Gratis',
    description: 'Ovejita tierna con lana rizada esponjosa, orejitas suaves, nariz rosada y pezuñas oscuras',
  },
  {
    id: 'neko',
    label: 'Gato Neko Rayado',
    labelEn: 'Striped Neko Cat',
    cost: 35,
    currency: 'gems',
    color: '#F59E0B',
    accent: '#FEF3C7',
    badge: '🐱 Nuevo Gato',
    description: 'Gato felino con bigotes, rayitas de tigre, cascabel dorado y cola luna',
  },
];

export const SHOP_SKINS: CatalogItem<PetSkinId>[] = [
  { id: 'tiger', label: 'Tigre Dorado', labelEn: 'Golden Tiger', cost: 18, currency: 'gems', color: '#F97316', accent: '#FEF3C7', badge: '💎 Tienda', description: 'Pelaje cálido naranja solar y crema' },
  { id: 'galaxy', label: 'Nebulosa Violeta', labelEn: 'Violet Nebula', cost: 24, currency: 'gems', color: '#8B5CF6', accent: '#FCE7F3', badge: '💎 Tienda', description: 'Tonos mágicos de galaxia brillante' },
  { id: 'obsidian', label: 'Pantera Neón', labelEn: 'Neon Panther', cost: 28, currency: 'gems', color: '#334155', accent: '#38BDF8', badge: '💎 Tienda', description: 'Pelaje oscuro elegante con brillo cian' },
  { id: 'cherry', label: 'Cerezo Pastel', labelEn: 'Cherry Pastel', cost: 20, currency: 'gems', color: '#F472B6', accent: '#FFF1F2', badge: '💎 Tienda', description: 'Rosa suave como flor de cerezo' },
  { id: 'aurora_fox', label: 'Guardián Aurora', labelEn: 'Aurora Guardian', cost: 22, currency: 'gems', color: '#0D9488', accent: '#E9D5FF', badge: '⭐ Especial', description: 'Manto boreal turquesa con joyas violeta y brillo mágico' },
  {
    id: 'golden_dog',
    label: 'Perro Dorado Supremo',
    labelEn: 'Supreme Golden Dog',
    cost: 150,
    currency: 'gems',
    color: '#FACC15',
    accent: '#FEF08A',
    badge: '👑 Solo Perrito 24K',
    description: 'Skin exclusiva del Perrito en oro puro 24K brillante que deslumbra por todo el parque',
  },
];

export const SHOP_HATS: CatalogItem<PetHatId>[] = [
  { id: 'beret', label: 'Boina de Artista', labelEn: 'Artist Beret', cost: 15, currency: 'gems', color: '#E11D48', badge: '🎨 Tienda', description: 'Estilo pintor con insignia dorada' },
  { id: 'party', label: 'Gorro Cósmico', labelEn: 'Cosmic Party Hat', cost: 18, currency: 'gems', color: '#06B6D4', badge: '🎉 Tienda', description: 'Cono festivo con pompón estelar' },
  { id: 'viking', label: 'Casco Vikingo', labelEn: 'Viking Helm', cost: 26, currency: 'gems', color: '#94A3B8', badge: '🛡️ Tienda', description: 'Yelmo metálico con cuernos curvos y rubí' },
  { id: 'halo', label: 'Aro Celestial', labelEn: 'Star Halo', cost: 32, currency: 'gems', color: '#FDE047', badge: '✨ Tienda', description: 'Aro dorado flotante con alitas luminosas' },
];

export const SHOP_GLASSES: CatalogItem<PetGlassesId>[] = [
  { id: 'heart', label: 'Lentes Corazón', labelEn: 'Heart Shades', cost: 16, currency: 'gems', color: '#EC4899', badge: '💖 Tienda', description: 'Marcos en forma de corazón brillante' },
  { id: 'monocle', label: 'Monóculo Detective', labelEn: 'Gold Monocle', cost: 22, currency: 'gems', color: '#F59E0B', badge: '🔍 Tienda', description: 'Monóculo dorado con lente esmeralda y cadena' },
  { id: 'goggles', label: 'Gafas Aviador', labelEn: 'Pilot Goggles', cost: 25, currency: 'gems', color: '#0EA5E9', badge: '✈️ Tienda', description: 'Gafas de piloto con aros de bronce y correa' },
];

export const SHOP_ACCESSORIES: CatalogItem<PetAccessoryId>[] = [
  { id: 'scarf', label: 'Bufanda Cósmica', labelEn: 'Cosmic Scarf', cost: 18, currency: 'gems', color: '#EF4444', badge: '🧣 Tienda', description: 'Bufanda tejida a rayas con colas al viento' },
  { id: 'guitar', label: 'Guitarra Estelar', labelEn: 'Star Guitar', cost: 30, currency: 'gems', color: '#EC4899', badge: '🎸 Tienda', description: 'Guitarra eléctrica colgada en la espalda' },
  { id: 'dragonwings', label: 'Alas Dragón Cristal', labelEn: 'Crystal Wings', cost: 36, currency: 'gems', color: '#14B8A6', badge: '🐉 Tienda', description: 'Alas cristalinas turquesa con aristas de oro' },
];

export const ALL_SKINS: CatalogItem<PetSkinId>[] = [...PET_SKINS, ...SHOP_SKINS];
export const ALL_HATS: CatalogItem<PetHatId>[] = [...PET_HATS, ...SHOP_HATS];
export const ALL_GLASSES: CatalogItem<PetGlassesId>[] = [...PET_GLASSES, ...SHOP_GLASSES];
export const ALL_ACCESSORIES: CatalogItem<PetAccessoryId>[] = [...PET_ACCESSORIES, ...SHOP_ACCESSORIES];

export interface DailyRewardTier {
  day: number;
  title: string;
  stars: number;
  gems: number;
  bonusLabel: string;
}

export const DAILY_REWARDS: DailyRewardTier[] = [
  { day: 1, title: 'Día 1 · Bienvenida', stars: 15, gems: 10, bonusLabel: '+15 ⭐ +10 💎' },
  { day: 2, title: 'Día 2 · Curioso', stars: 20, gems: 14, bonusLabel: '+20 ⭐ +14 💎' },
  { day: 3, title: 'Día 3 · Explorador', stars: 30, gems: 18, bonusLabel: '+30 ⭐ +18 💎' },
  { day: 4, title: 'Día 4 · Creativo', stars: 35, gems: 22, bonusLabel: '+35 ⭐ +22 💎' },
  { day: 5, title: 'Día 5 · Genio', stars: 45, gems: 28, bonusLabel: '+45 ⭐ +28 💎' },
  { day: 6, title: 'Día 6 · Súper Amigo', stars: 55, gems: 35, bonusLabel: '+55 ⭐ +35 💎' },
  { day: 7, title: 'Día 7 · Cofre Maestro', stars: 100, gems: 55, bonusLabel: '+100 ⭐ +55 💎' },
];

// ========================
// 1. MATEMÁTICAS
// ========================
export interface InequalityQuestion {
  id: string;
  difficulty: Difficulty;
  storyEs: string;
  storyEn: string;
  expression: string;
  leftVisualCount: number;
  rightVisualCount: number;
  operator: '<' | '>' | '<=' | '>=';
  unknownMultiplier: number;
  constantOffset: number;
  targetRight: number;
  options: number[];
  hintEs: string;
  visualItem: 'apple' | 'gem' | 'star';
}

export interface EquationQuestion {
  id: string;
  difficulty: Difficulty;
  storyEs: string;
  equation: string;
  answer: number;
  options: number[];
  hintEs: string;
}

export interface FractionQuestion {
  id: string;
  difficulty: Difficulty;
  promptEs: string;
  numerator: number;
  denominator: number;
  itemName: string;
}

export interface ArithmeticQuestion {
  id: string;
  difficulty: Difficulty;
  promptEs: string;
  expression: string;
  answer: number;
  options: number[];
  visualA?: number;
  visualOp?: '+' | '-';
  visualB?: number;
}

// ========================
// 2. ENGLISH ADVENTURE (VOCAB + SENTENCES + LISTENING + MEMORY)
// ========================
export interface EnglishChallenge {
  id: string;
  difficulty: Difficulty;
  type: 'vocab' | 'sentence';
  promptEs: string;
  englishTarget: string;
  phoneticHint: string;
  options: {
    id: string;
    label: string;
    emoji: string;
    color: string;
  }[];
  correctId: string;
  sentenceWords?: string[];
  correctSentence?: string;
}

export interface EnglishListeningItem {
  id: string;
  difficulty: Difficulty;
  word: string;
  spanish: string;
  emoji: string;
  phonetic: string;
  missingIndex: number;
  letterChoices: string[];
}

export interface EnglishVocabSeed {
  id: string;
  difficulty: Difficulty;
  word: string;
  spanish: string;
  emoji: string;
  phonetic: string;
  color: string;
}

export const ENGLISH_VOCAB_SEEDS: EnglishVocabSeed[] = [
  // Easy (14)
  { id: 'apple', difficulty: 'easy', word: 'Apple', spanish: 'Manzana', emoji: '🍎', phonetic: 'Á-pol', color: '#FECACA' },
  { id: 'cat', difficulty: 'easy', word: 'Cat', spanish: 'Gato', emoji: '🐱', phonetic: 'Kat', color: '#FEF08A' },
  { id: 'rocket', difficulty: 'easy', word: 'Rocket', spanish: 'Cohete', emoji: '🚀', phonetic: 'Ró-ket', color: '#DBEAFE' },
  { id: 'rainbow', difficulty: 'easy', word: 'Rainbow', spanish: 'Arcoíris', emoji: '🌈', phonetic: 'Réin-bou', color: '#FCE7F3' },
  { id: 'sun', difficulty: 'easy', word: 'Sun', spanish: 'Sol', emoji: '☀️', phonetic: 'San', color: '#FEF3C7' },
  { id: 'moon', difficulty: 'easy', word: 'Moon', spanish: 'Luna', emoji: '🌙', phonetic: 'Mun', color: '#E0E7FF' },
  { id: 'tree', difficulty: 'easy', word: 'Tree', spanish: 'Árbol', emoji: '🌳', phonetic: 'Tri', color: '#DCFCE7' },
  { id: 'book', difficulty: 'easy', word: 'Book', spanish: 'Libro', emoji: '📚', phonetic: 'Buk', color: '#FED7AA' },
  { id: 'bicycle', difficulty: 'easy', word: 'Bicycle', spanish: 'Bicicleta', emoji: '🚲', phonetic: 'Bái-si-kol', color: '#BAE6FD' },
  { id: 'dolphin', difficulty: 'easy', word: 'Dolphin', spanish: 'Delfín', emoji: '🐬', phonetic: 'Dól-fin', color: '#CFFAFE' },
  { id: 'castle', difficulty: 'easy', word: 'Castle', spanish: 'Castillo', emoji: '🏰', phonetic: 'Ká-sol', color: '#E9D5FF' },
  { id: 'butterfly', difficulty: 'easy', word: 'Butterfly', spanish: 'Mariposa', emoji: '🦋', phonetic: 'Bá-ter-flai', color: '#FBCFE8' },
  { id: 'dragon', difficulty: 'easy', word: 'Dragon', spanish: 'Dragón', emoji: '🐉', phonetic: 'Drá-gon', color: '#BBF7D0' },
  { id: 'guitar', difficulty: 'easy', word: 'Guitar', spanish: 'Guitarra', emoji: '🎸', phonetic: 'Gui-tár', color: '#FDE68A' },
  // Medium (14)
  { id: 'microscope', difficulty: 'medium', word: 'Microscope', spanish: 'Microscopio', emoji: '🔬', phonetic: 'Mái-kros-koup', color: '#DBEAFE' },
  { id: 'compass', difficulty: 'medium', word: 'Compass', spanish: 'Brújula', emoji: '🧭', phonetic: 'Kóm-pas', color: '#FEF08A' },
  { id: 'library', difficulty: 'medium', word: 'Library', spanish: 'Biblioteca', emoji: '🏛️', phonetic: 'Lái-bre-ri', color: '#FED7AA' },
  { id: 'telescope', difficulty: 'medium', word: 'Telescope', spanish: 'Telescopio', emoji: '🔭', phonetic: 'Té-les-koup', color: '#E0E7FF' },
  { id: 'volcano', difficulty: 'medium', word: 'Volcano', spanish: 'Volcán', emoji: '🌋', phonetic: 'Vol-kéi-nou', color: '#FECACA' },
  { id: 'glacier', difficulty: 'medium', word: 'Glacier', spanish: 'Glaciar', emoji: '🧊', phonetic: 'Gléi-sher', color: '#BAE6FD' },
  { id: 'desert', difficulty: 'medium', word: 'Desert', spanish: 'Desierto', emoji: '🏜️', phonetic: 'Dé-zert', color: '#FDE68A' },
  { id: 'backpack', difficulty: 'medium', word: 'Backpack', spanish: 'Mochila', emoji: '🎒', phonetic: 'Bák-pak', color: '#E9D5FF' },
  { id: 'magnet', difficulty: 'medium', word: 'Magnet', spanish: 'Imán', emoji: '🧲', phonetic: 'Mág-net', color: '#FECACA' },
  { id: 'lightning', difficulty: 'medium', word: 'Lightning', spanish: 'Relámpago', emoji: '⚡', phonetic: 'Láit-ning', color: '#FEF08A' },
  { id: 'galaxy', difficulty: 'medium', word: 'Galaxy', spanish: 'Galaxia', emoji: '🌌', phonetic: 'Gá-lak-si', color: '#E0E7FF' },
  { id: 'planet', difficulty: 'medium', word: 'Planet', spanish: 'Planeta', emoji: '🪐', phonetic: 'Plá-net', color: '#FAE8FF' },
  { id: 'forest', difficulty: 'medium', word: 'Forest', spanish: 'Bosque', emoji: '🌲', phonetic: 'Fó-rest', color: '#DCFCE7' },
  { id: 'ocean', difficulty: 'medium', word: 'Ocean', spanish: 'Océano', emoji: '🌊', phonetic: 'Óu-shen', color: '#BFDBFE' },
  // Hard (12)
  { id: 'solar', difficulty: 'hard', word: 'Solar Energy', spanish: 'Energía Solar', emoji: '☀️', phonetic: 'Sóu-lar É-ner-yi', color: '#FEF08A' },
  { id: 'gravity', difficulty: 'hard', word: 'Gravity', spanish: 'Gravedad', emoji: '🪐', phonetic: 'Grá-vi-ti', color: '#E0E7FF' },
  { id: 'oxygen', difficulty: 'hard', word: 'Oxygen', spanish: 'Oxígeno', emoji: '🫁', phonetic: 'Ók-si-yen', color: '#BAE6FD' },
  { id: 'renewable', difficulty: 'hard', word: 'Renewable', spanish: 'Renovable', emoji: '♻️', phonetic: 'Ri-niú-a-bol', color: '#DCFCE7' },
  { id: 'ecosystem', difficulty: 'hard', word: 'Ecosystem', spanish: 'Ecosistema', emoji: '🌿', phonetic: 'Í-kou-sis-tem', color: '#BBF7D0' },
  { id: 'atmosphere', difficulty: 'hard', word: 'Atmosphere', spanish: 'Atmósfera', emoji: '🌍', phonetic: 'Át-mos-fir', color: '#DBEAFE' },
  { id: 'hurricane', difficulty: 'hard', word: 'Hurricane', spanish: 'Huracán', emoji: '🌀', phonetic: 'Jú-ri-kein', color: '#CFFAFE' },
  { id: 'astronaut', difficulty: 'hard', word: 'Astronaut', spanish: 'Astronauta', emoji: '🧑‍🚀', phonetic: 'Ás-tro-not', color: '#E9D5FF' },
  { id: 'satellite', difficulty: 'hard', word: 'Satellite', spanish: 'Satélite', emoji: '🛰️', phonetic: 'Sá-te-lait', color: '#E2E8F0' },
  { id: 'electricity', difficulty: 'hard', word: 'Electricity', spanish: 'Electricidad', emoji: '💡', phonetic: 'I-lek-trí-si-ti', color: '#FEF08A' },
  { id: 'skeleton', difficulty: 'hard', word: 'Skeleton', spanish: 'Esqueleto', emoji: '🦴', phonetic: 'Ské-le-ton', color: '#F1F5F9' },
  { id: 'experiment', difficulty: 'hard', word: 'Experiment', spanish: 'Experimento', emoji: '🧪', phonetic: 'Iks-pé-ri-ment', color: '#FCE7F3' },
];

export const ENGLISH_SENTENCE_POOL: EnglishChallenge[] = [
  // Easy (12)
  {
    id: 'es_e1', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "El gato salta alto"',
    englishTarget: 'The cat jumps high', phoneticHint: 'De kat yamps jái',
    options: [], correctId: 's', sentenceWords: ['jumps', 'The', 'high', 'cat'], correctSentence: 'The cat jumps high',
  },
  {
    id: 'es_e2', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Me gusta la pizza roja"',
    englishTarget: 'I like red apples', phoneticHint: 'Ái láik red á-pols',
    options: [], correctId: 's', sentenceWords: ['red', 'I', 'apples', 'like'], correctSentence: 'I like red apples',
  },
  {
    id: 'es_e3', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "El sol es muy brillante"',
    englishTarget: 'The sun is bright', phoneticHint: 'De san is bráit',
    options: [], correctId: 's', sentenceWords: ['is', 'sun', 'bright', 'The'], correctSentence: 'The sun is bright',
  },
  {
    id: 'es_e4', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Yo leo un libro"',
    englishTarget: 'I read a book', phoneticHint: 'Ái rid a buk',
    options: [], correctId: 's', sentenceWords: ['book', 'I', 'a', 'read'], correctSentence: 'I read a book',
  },
  {
    id: 'es_e5', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Nosotros jugamos en el parque"',
    englishTarget: 'We play in park', phoneticHint: 'Ui pléi in park',
    options: [], correctId: 's', sentenceWords: ['park', 'We', 'in', 'play'], correctSentence: 'We play in park',
  },
  {
    id: 'es_e6', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Mi mascota es feliz"',
    englishTarget: 'My pet is happy', phoneticHint: 'Mai pet is já-pi',
    options: [], correctId: 's', sentenceWords: ['happy', 'My', 'is', 'pet'], correctSentence: 'My pet is happy',
  },
  {
    id: 'es_e7', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Los pájaros vuelan rápido"',
    englishTarget: 'Blue birds fly fast', phoneticHint: 'Blu berds flái fast',
    options: [], correctId: 's', sentenceWords: ['fly', 'Blue', 'fast', 'birds'], correctSentence: 'Blue birds fly fast',
  },
  {
    id: 'es_e8', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Ella pinta una estrella"',
    englishTarget: 'She paints a star', phoneticHint: 'Shi péints a star',
    options: [], correctId: 's', sentenceWords: ['star', 'She', 'a', 'paints'], correctSentence: 'She paints a star',
  },
  {
    id: 'es_e9', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Veo la luna blanca"',
    englishTarget: 'I see the moon', phoneticHint: 'Ái si de mun',
    options: [], correctId: 's', sentenceWords: ['moon', 'I', 'the', 'see'], correctSentence: 'I see the moon',
  },
  {
    id: 'es_e10', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Él monta una bici"',
    englishTarget: 'He rides a bike', phoneticHint: 'Ji ráids a báik',
    options: [], correctId: 's', sentenceWords: ['bike', 'He', 'a', 'rides'], correctSentence: 'He rides a bike',
  },
  {
    id: 'es_e11', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Dos delfines nadan juntos"',
    englishTarget: 'Two dolphins swim together', phoneticHint: 'Tu dól-fins suím tu-gué-der',
    options: [], correctId: 's', sentenceWords: ['swim', 'Two', 'together', 'dolphins'], correctSentence: 'Two dolphins swim together',
  },
  {
    id: 'es_e12', difficulty: 'easy', type: 'sentence',
    promptEs: 'Ordena: "Abrimos el cofre dorado"',
    englishTarget: 'We open gold chests', phoneticHint: 'Ui óu-pen gold chests',
    options: [], correctId: 's', sentenceWords: ['gold', 'We', 'chests', 'open'], correctSentence: 'We open gold chests',
  },
  // Medium (12)
  {
    id: 'es_m1', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Ella estudia ciencia después de la escuela"',
    englishTarget: 'She studies science after school', phoneticHint: 'Shi stá-dis sái-ens áf-ter skul',
    options: [], correctId: 's', sentenceWords: ['science', 'She', 'school', 'studies', 'after'], correctSentence: 'She studies science after school',
  },
  {
    id: 'es_m2', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Ellos exploran el sistema solar"',
    englishTarget: 'They explore the solar system', phoneticHint: 'Déi iks-plór de sóu-lar sís-tem',
    options: [], correctId: 's', sentenceWords: ['system', 'They', 'solar', 'explore', 'the'], correctSentence: 'They explore the solar system',
  },
  {
    id: 'es_m3', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Ayer resolví cinco ecuaciones"',
    englishTarget: 'Yesterday I solved five equations', phoneticHint: 'Yés-ter-dei ái solvd fáiv i-kuéi-shons',
    options: [], correctId: 's', sentenceWords: ['solved', 'Yesterday', 'equations', 'I', 'five'], correctSentence: 'Yesterday I solved five equations',
  },
  {
    id: 'es_m4', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Usamos la brújula en el bosque"',
    englishTarget: 'We use compass in forest', phoneticHint: 'Ui yús kóm-pas in fó-rest',
    options: [], correctId: 's', sentenceWords: ['in', 'We', 'forest', 'use', 'compass'], correctSentence: 'We use compass in forest',
  },
  {
    id: 'es_m5', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "El telescopio mira estrellas lejanas"',
    englishTarget: 'The telescope watches distant stars', phoneticHint: 'De té-les-koup uó-ches dís-tant stars',
    options: [], correctId: 's', sentenceWords: ['stars', 'The', 'watches', 'telescope', 'distant'], correctSentence: 'The telescope watches distant stars',
  },
  {
    id: 'es_m6', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Mi gato naranja bebe agua limpia"',
    englishTarget: 'My orange cat drinks water', phoneticHint: 'Mai ó-riny kat drinks uó-ter',
    options: [], correctId: 's', sentenceWords: ['drinks', 'My', 'water', 'orange', 'cat'], correctSentence: 'My orange cat drinks water',
  },
  {
    id: 'es_m7', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Siempre dormimos ocho horas"',
    englishTarget: 'We always sleep eight hours', phoneticHint: 'Ui ól-weis slip éit áu-ers',
    options: [], correctId: 's', sentenceWords: ['sleep', 'We', 'hours', 'always', 'eight'], correctSentence: 'We always sleep eight hours',
  },
  {
    id: 'es_m8', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "El volcán tiene roca muy caliente"',
    englishTarget: 'The volcano holds hot lava', phoneticHint: 'De vol-kéi-nou jolds jot lá-va',
    options: [], correctId: 's', sentenceWords: ['holds', 'The', 'lava', 'volcano', 'hot'], correctSentence: 'The volcano holds hot lava',
  },
  {
    id: 'es_m9', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Nuestras plantas necesitan luz solar"',
    englishTarget: 'Green plants need bright sunlight', phoneticHint: 'Grin plants nid bráit sán-lait',
    options: [], correctId: 's', sentenceWords: ['need', 'Green', 'sunlight', 'plants', 'bright'], correctSentence: 'Green plants need bright sunlight',
  },
  {
    id: 'es_m10', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Tú dibujas un dinosaurio increíble"',
    englishTarget: 'You draw an amazing dinosaur', phoneticHint: 'Yu dro an a-méi-zing dái-no-sor',
    options: [], correctId: 's', sentenceWords: ['amazing', 'You', 'dinosaur', 'draw', 'an'], correctSentence: 'You draw an amazing dinosaur',
  },
  {
    id: 'es_m11', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "La luna refleja luz del sol"',
    englishTarget: 'The moon reflects solar light', phoneticHint: 'De mun ri-flékts sóu-lar láit',
    options: [], correctId: 's', sentenceWords: ['solar', 'The', 'light', 'moon', 'reflects'], correctSentence: 'The moon reflects solar light',
  },
  {
    id: 'es_m12', difficulty: 'medium', type: 'sentence',
    promptEs: 'Ordena: "Mañana visitaremos el gran museo"',
    englishTarget: 'Tomorrow we visit the museum', phoneticHint: 'Tu-mó-rou ui ví-sit de miu-zí-um',
    options: [], correctId: 's', sentenceWords: ['visit', 'Tomorrow', 'museum', 'we', 'the'], correctSentence: 'Tomorrow we visit the museum',
  },
  // Hard (12)
  {
    id: 'es_h1', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "La gravedad mantiene los planetas orbitando al Sol"',
    englishTarget: 'Gravity keeps planets orbiting the Sun', phoneticHint: 'Grá-vi-ti kips plá-nets ór-bi-ting de San',
    options: [], correctId: 's', sentenceWords: ['planets', 'Gravity', 'Sun', 'keeps', 'the', 'orbiting'], correctSentence: 'Gravity keeps planets orbiting the Sun',
  },
  {
    id: 'es_h2', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "El oxígeno viaja de los pulmones a la sangre"',
    englishTarget: 'Oxygen travels from lungs to blood', phoneticHint: 'Ók-si-yen trá-vels from langs tu blad',
    options: [], correctId: 's', sentenceWords: ['lungs', 'Oxygen', 'blood', 'from', 'travels', 'to'], correctSentence: 'Oxygen travels from lungs to blood',
  },
  {
    id: 'es_h3', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Los astronautas viajan más allá de Marte"',
    englishTarget: 'Brave astronauts travel beyond red Mars', phoneticHint: 'Bréiv ás-tro-nots trá-vel bi-yónd red Mars',
    options: [], correctId: 's', sentenceWords: ['travel', 'Brave', 'Mars', 'astronauts', 'beyond', 'red'], correctSentence: 'Brave astronauts travel beyond red Mars',
  },
  {
    id: 'es_h4', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "La energía solar produce electricidad limpia"',
    englishTarget: 'Solar panels create very clean electricity', phoneticHint: 'Sóu-lar pá-nels kri-éit vé-ri klin i-lek-trí-si-ti',
    options: [], correctId: 's', sentenceWords: ['create', 'Solar', 'electricity', 'panels', 'very', 'clean'], correctSentence: 'Solar panels create very clean electricity',
  },
  {
    id: 'es_h5', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "El corazón fuerte bombea sangre rápido"',
    englishTarget: 'Your strong heart pumps blood fast', phoneticHint: 'Yur strong jart pamps blad fast',
    options: [], correctId: 's', sentenceWords: ['pumps', 'Your', 'fast', 'strong', 'blood', 'heart'], correctSentence: 'Your strong heart pumps blood fast',
  },
  {
    id: 'es_h6', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Los científicos prueban nuevas hipótesis hoy"',
    englishTarget: 'Young scientists test new ideas today', phoneticHint: 'Yang sái-en-tists test niu ai-días tu-déi',
    options: [], correctId: 's', sentenceWords: ['test', 'Young', 'today', 'scientists', 'new', 'ideas'], correctSentence: 'Young scientists test new ideas today',
  },
  {
    id: 'es_h7', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Cada planeta gira alrededor del Sol"',
    englishTarget: 'Every planet orbits around our Sun', phoneticHint: 'Év-ri plá-net ór-bits a-ráund áur San',
    options: [], correctId: 's', sentenceWords: ['around', 'Every', 'Sun', 'planet', 'orbits', 'our'], correctSentence: 'Every planet orbits around our Sun',
  },
  {
    id: 'es_h8', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "El océano profundo protege mucha vida"',
    englishTarget: 'The deep ocean protects sea life', phoneticHint: 'De dip óu-shen pro-tékts si láif',
    options: [], correctId: 's', sentenceWords: ['protects', 'The', 'life', 'deep', 'ocean', 'sea'], correctSentence: 'The deep ocean protects sea life',
  },
  {
    id: 'es_h9', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Nuestros huesos sostienen todo el cuerpo"',
    englishTarget: 'Healthy bones support your entire body', phoneticHint: 'Jél-zi bouns su-pórt yur en-táir bó-di',
    options: [], correctId: 's', sentenceWords: ['support', 'Healthy', 'body', 'bones', 'your', 'entire'], correctSentence: 'Healthy bones support your entire body',
  },
  {
    id: 'es_h10', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Proteger los bosques salva nuestro planeta"',
    englishTarget: 'Protecting green forests saves our planet', phoneticHint: 'Pro-ték-ting grin fó-rests séivs áur plá-net',
    options: [], correctId: 's', sentenceWords: ['saves', 'Protecting', 'planet', 'green', 'our', 'forests'], correctSentence: 'Protecting green forests saves our planet',
  },
  {
    id: 'es_h11', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Saturno tiene enormes anillos de hielo"',
    englishTarget: 'Saturn has bright rings of ice', phoneticHint: 'Sá-tern jas bráit rings of áis',
    options: [], correctId: 's', sentenceWords: ['rings', 'Saturn', 'ice', 'has', 'bright', 'of'], correctSentence: 'Saturn has bright rings of ice',
  },
  {
    id: 'es_h12', difficulty: 'hard', type: 'sentence',
    promptEs: 'Ordena: "Los gatos curiosos exploran cada rincón"',
    englishTarget: 'Curious cats explore every secret corner', phoneticHint: 'Kiú-rios kats iks-plór év-ri sí-kret kór-ner',
    options: [], correctId: 's', sentenceWords: ['explore', 'Curious', 'corner', 'cats', 'every', 'secret'], correctSentence: 'Curious cats explore every secret corner',
  },
];

export const ENGLISH_LISTENING_POOL: EnglishListeningItem[] = [
  // Easy (12)
  { id: 'el_e1', difficulty: 'easy', word: 'CAT', spanish: 'Gato', emoji: '🐱', phonetic: 'Kat', missingIndex: 1, letterChoices: ['A', 'E', 'O', 'U'] },
  { id: 'el_e2', difficulty: 'easy', word: 'SUN', spanish: 'Sol', emoji: '☀️', phonetic: 'San', missingIndex: 1, letterChoices: ['U', 'A', 'I', 'O'] },
  { id: 'el_e3', difficulty: 'easy', word: 'MOON', spanish: 'Luna', emoji: '🌙', phonetic: 'Mun', missingIndex: 1, letterChoices: ['O', 'A', 'E', 'U'] },
  { id: 'el_e4', difficulty: 'easy', word: 'STAR', spanish: 'Estrella', emoji: '⭐', phonetic: 'Star', missingIndex: 2, letterChoices: ['A', 'E', 'O', 'I'] },
  { id: 'el_e5', difficulty: 'easy', word: 'BOOK', spanish: 'Libro', emoji: '📚', phonetic: 'Buk', missingIndex: 0, letterChoices: ['B', 'P', 'D', 'T'] },
  { id: 'el_e6', difficulty: 'easy', word: 'TREE', spanish: 'Árbol', emoji: '🌳', phonetic: 'Tri', missingIndex: 2, letterChoices: ['E', 'A', 'I', 'O'] },
  { id: 'el_e7', difficulty: 'easy', word: 'APPLE', spanish: 'Manzana', emoji: '🍎', phonetic: 'Á-pol', missingIndex: 0, letterChoices: ['A', 'E', 'O', 'U'] },
  { id: 'el_e8', difficulty: 'easy', word: 'FROG', spanish: 'Rana', emoji: '🐸', phonetic: 'Frog', missingIndex: 2, letterChoices: ['O', 'A', 'U', 'I'] },
  { id: 'el_e9', difficulty: 'easy', word: 'KING', spanish: 'Rey', emoji: '👑', phonetic: 'King', missingIndex: 1, letterChoices: ['I', 'E', 'A', 'O'] },
  { id: 'el_e10', difficulty: 'easy', word: 'FISH', spanish: 'Pez', emoji: '🐟', phonetic: 'Fish', missingIndex: 1, letterChoices: ['I', 'E', 'A', 'U'] },
  { id: 'el_e11', difficulty: 'easy', word: 'BIRD', spanish: 'Pájaro', emoji: '🐦', phonetic: 'Berd', missingIndex: 1, letterChoices: ['I', 'E', 'O', 'A'] },
  { id: 'el_e12', difficulty: 'easy', word: 'CAKE', spanish: 'Pastel', emoji: '🎂', phonetic: 'Kéik', missingIndex: 1, letterChoices: ['A', 'O', 'E', 'I'] },
  // Medium (12)
  { id: 'el_m1', difficulty: 'medium', word: 'ROCKET', spanish: 'Cohete', emoji: '🚀', phonetic: 'Ró-ket', missingIndex: 2, letterChoices: ['C', 'K', 'S', 'T'] },
  { id: 'el_m2', difficulty: 'medium', word: 'PLANET', spanish: 'Planeta', emoji: '🪐', phonetic: 'Plá-net', missingIndex: 4, letterChoices: ['E', 'A', 'I', 'O'] },
  { id: 'el_m3', difficulty: 'medium', word: 'GALAXY', spanish: 'Galaxia', emoji: '🌌', phonetic: 'Gá-lak-si', missingIndex: 3, letterChoices: ['A', 'E', 'O', 'U'] },
  { id: 'el_m4', difficulty: 'medium', word: 'OCEAN', spanish: 'Océano', emoji: '🌊', phonetic: 'Óu-shen', missingIndex: 2, letterChoices: ['E', 'I', 'A', 'U'] },
  { id: 'el_m5', difficulty: 'medium', word: 'FOREST', spanish: 'Bosque', emoji: '🌲', phonetic: 'Fó-rest', missingIndex: 1, letterChoices: ['O', 'A', 'U', 'E'] },
  { id: 'el_m6', difficulty: 'medium', word: 'CASTLE', spanish: 'Castillo', emoji: '🏰', phonetic: 'Ká-sol', missingIndex: 3, letterChoices: ['T', 'D', 'S', 'K'] },
  { id: 'el_m7', difficulty: 'medium', word: 'DRAGON', spanish: 'Dragón', emoji: '🐉', phonetic: 'Drá-gon', missingIndex: 3, letterChoices: ['G', 'J', 'C', 'K'] },
  { id: 'el_m8', difficulty: 'medium', word: 'COMPASS', spanish: 'Brújula', emoji: '🧭', phonetic: 'Kóm-pas', missingIndex: 1, letterChoices: ['O', 'U', 'A', 'E'] },
  { id: 'el_m9', difficulty: 'medium', word: 'VOLCANO', spanish: 'Volcán', emoji: '🌋', phonetic: 'Vol-kéi-nou', missingIndex: 3, letterChoices: ['C', 'K', 'G', 'S'] },
  { id: 'el_m10', difficulty: 'medium', word: 'DESERT', spanish: 'Desierto', emoji: '🏜️', phonetic: 'Dé-zert', missingIndex: 2, letterChoices: ['S', 'Z', 'C', 'T'] },
  { id: 'el_m11', difficulty: 'medium', word: 'MAGNET', spanish: 'Imán', emoji: '🧲', phonetic: 'Mág-net', missingIndex: 2, letterChoices: ['G', 'C', 'J', 'K'] },
  { id: 'el_m12', difficulty: 'medium', word: 'RAINBOW', spanish: 'Arcoíris', emoji: '🌈', phonetic: 'Réin-bou', missingIndex: 4, letterChoices: ['B', 'P', 'V', 'D'] },
  // Hard (12)
  { id: 'el_h1', difficulty: 'hard', word: 'GRAVITY', spanish: 'Gravedad', emoji: '🪐', phonetic: 'Grá-vi-ti', missingIndex: 3, letterChoices: ['V', 'B', 'F', 'P'] },
  { id: 'el_h2', difficulty: 'hard', word: 'OXYGEN', spanish: 'Oxígeno', emoji: '🫁', phonetic: 'Ók-si-yen', missingIndex: 1, letterChoices: ['X', 'S', 'Z', 'C'] },
  { id: 'el_h3', difficulty: 'hard', word: 'TELESCOPE', spanish: 'Telescopio', emoji: '🔭', phonetic: 'Té-les-koup', missingIndex: 4, letterChoices: ['S', 'C', 'Z', 'T'] },
  { id: 'el_h4', difficulty: 'hard', word: 'MICROSCOPE', spanish: 'Microscopio', emoji: '🔬', phonetic: 'Mái-kros-koup', missingIndex: 2, letterChoices: ['C', 'K', 'S', 'Q'] },
  { id: 'el_h5', difficulty: 'hard', word: 'ASTRONAUT', spanish: 'Astronauta', emoji: '🧑‍🚀', phonetic: 'Ás-tro-not', missingIndex: 4, letterChoices: ['O', 'A', 'U', 'E'] },
  { id: 'el_h6', difficulty: 'hard', word: 'SATELLITE', spanish: 'Satélite', emoji: '🛰️', phonetic: 'Sá-te-lait', missingIndex: 3, letterChoices: ['E', 'A', 'I', 'O'] },
  { id: 'el_h7', difficulty: 'hard', word: 'LIGHTNING', spanish: 'Relámpago', emoji: '⚡', phonetic: 'Láit-ning', missingIndex: 2, letterChoices: ['G', 'C', 'H', 'K'] },
  { id: 'el_h8', difficulty: 'hard', word: 'LIBRARY', spanish: 'Biblioteca', emoji: '📚', phonetic: 'Lái-bre-ri', missingIndex: 3, letterChoices: ['R', 'L', 'N', 'D'] },
  { id: 'el_h9', difficulty: 'hard', word: 'GLACIER', spanish: 'Glaciar', emoji: '🧊', phonetic: 'Gléi-sher', missingIndex: 3, letterChoices: ['C', 'S', 'T', 'K'] },
  { id: 'el_h10', difficulty: 'hard', word: 'HURRICANE', spanish: 'Huracán', emoji: '🌀', phonetic: 'Jú-ri-kein', missingIndex: 4, letterChoices: ['I', 'E', 'A', 'U'] },
  { id: 'el_h11', difficulty: 'hard', word: 'SKELETON', spanish: 'Esqueleto', emoji: '🦴', phonetic: 'Ské-le-ton', missingIndex: 1, letterChoices: ['K', 'C', 'Q', 'G'] },
  { id: 'el_h12', difficulty: 'hard', word: 'ECOSYSTEM', spanish: 'Ecosistema', emoji: '🌿', phonetic: 'Í-kou-sis-tem', missingIndex: 3, letterChoices: ['S', 'C', 'Z', 'X'] },
];

export interface EnglishMemoryPair {
  id: string;
  word: string;
  emoji: string;
  spanish: string;
}

export const ENGLISH_MEMORY_PAIRS: EnglishMemoryPair[] = [
  { id: 'galaxy', word: 'Galaxy', emoji: '🌌', spanish: 'Galaxia' },
  { id: 'telescope', word: 'Telescope', emoji: '🔭', spanish: 'Telescopio' },
  { id: 'compass', word: 'Compass', emoji: '🧭', spanish: 'Brújula' },
  { id: 'volcano', word: 'Volcano', emoji: '🌋', spanish: 'Volcán' },
  { id: 'microscope', word: 'Microscope', emoji: '🔬', spanish: 'Microscopio' },
  { id: 'lightning', word: 'Lightning', emoji: '⚡', spanish: 'Relámpago' },
  { id: 'rocket', word: 'Rocket', emoji: '🚀', spanish: 'Cohete' },
  { id: 'rainbow', word: 'Rainbow', emoji: '🌈', spanish: 'Arcoíris' },
  { id: 'dolphin', word: 'Dolphin', emoji: '🐬', spanish: 'Delfín' },
  { id: 'castle', word: 'Castle', emoji: '🏰', spanish: 'Castillo' },
  { id: 'butterfly', word: 'Butterfly', emoji: '🦋', spanish: 'Mariposa' },
  { id: 'dragon', word: 'Dragon', emoji: '🐉', spanish: 'Dragón' },
  { id: 'guitar', word: 'Guitar', emoji: '🎸', spanish: 'Guitarra' },
  { id: 'crown', word: 'Crown', emoji: '👑', spanish: 'Corona' },
  { id: 'planet', word: 'Planet', emoji: '🪐', spanish: 'Planeta' },
  { id: 'magnet', word: 'Magnet', emoji: '🧲', spanish: 'Imán' },
  { id: 'glacier', word: 'Glacier', emoji: '🧊', spanish: 'Glaciar' },
  { id: 'desert', word: 'Desert', emoji: '🏜️', spanish: 'Desierto' },
  { id: 'ocean', word: 'Ocean', emoji: '🌊', spanish: 'Océano' },
  { id: 'astronaut', word: 'Astronaut', emoji: '🧑‍🚀', spanish: 'Astronauta' },
];

// ========================
// 3. PLANETAS DEL SISTEMA SOLAR
// ========================
export interface PlanetData {
  id: string;
  nameEs: string;
  nameEn: string;
  color: string;
  secondaryColor: string;
  radius: number;
  orbitRadius: number;
  orbitSpeed: number;
  hasRings?: boolean;
  moons: number;
  typeEs: string;
  funFactEs: string;
  clueEasy: string;
  clueMedium: string;
  clueHard: string;
}

export const PLANETS_DATA: PlanetData[] = [
  {
    id: 'mercury',
    nameEs: 'Mercurio',
    nameEn: 'Mercury',
    color: '#A8A29E',
    secondaryColor: '#78716C',
    radius: 0.42,
    orbitRadius: 3.4,
    orbitSpeed: 1.4,
    moons: 0,
    typeEs: 'Planeta rocoso interior',
    funFactEs: 'Es el más cercano al Sol, su año dura solo 88 días terrestres y casi no tiene atmósfera para retener el calor.',
    clueEasy: 'Soy el planeta rocoso MÁS cercano al Sol y no tengo ninguna luna.',
    clueMedium: 'Aunque estoy pegado al Sol, no soy el más caliente porque casi no tengo atmósfera.',
    clueHard: 'Mi traslación dura apenas 88 días terrestres y sufro cambios extremos entre día y noche.',
  },
  {
    id: 'venus',
    nameEs: 'Venus',
    nameEn: 'Venus',
    color: '#FBBF24',
    secondaryColor: '#D97706',
    radius: 0.65,
    orbitRadius: 5.0,
    orbitSpeed: 1.05,
    moons: 0,
    typeEs: 'Planeta rocoso con efecto invernadero',
    funFactEs: 'Su atmósfera densa de dióxido de carbono atrapa tanto calor que supera los 460 °C, y gira en sentido contrario.',
    clueEasy: 'Soy el segundo planeta desde el Sol y el más caliente de todos.',
    clueMedium: 'Tengo una atmósfera súper densa que crea un intenso efecto invernadero.',
    clueHard: 'Tengo rotación retrógrada (giro al revés que la Tierra) y un día mío dura más que mi año.',
  },
  {
    id: 'earth',
    nameEs: 'Tierra',
    nameEn: 'Earth',
    color: '#38BDF8',
    secondaryColor: '#22C55E',
    radius: 0.72,
    orbitRadius: 6.8,
    orbitSpeed: 0.85,
    moons: 1,
    typeEs: 'Planeta rocoso en zona habitable',
    funFactEs: 'El 71% de su superficie es agua líquida y su campo magnético protege la vida de la radiación solar.',
    clueEasy: 'Soy el tercer planeta, tengo agua líquida en la superficie y 1 satélite natural.',
    clueMedium: 'Estoy en la zona habitable del Sol y mi atmósfera contiene 21% de oxígeno.',
    clueHard: 'Poseo placas tectónicas activas, una luna que regula las mareas y un campo magnético protector.',
  },
  {
    id: 'mars',
    nameEs: 'Marte',
    nameEn: 'Mars',
    color: '#EF4444',
    secondaryColor: '#B91C1C',
    radius: 0.54,
    orbitRadius: 8.6,
    orbitSpeed: 0.68,
    moons: 2,
    typeEs: 'Planeta rocoso con óxido de hierro',
    funFactEs: 'Su color rojizo viene del óxido de hierro y alberga al Monte Olimpo, un volcán tres veces más alto que el Everest.',
    clueEasy: 'Soy el cuarto planeta, tengo 2 lunas pequeñas y suelo oxidado rojizo.',
    clueMedium: 'Rovers como Perseverance exploran mis cráteres y mi atmósfera delgada de CO₂.',
    clueHard: 'Albergo al Monte Olimpo, el volcán más alto del Sistema Solar, y a mis lunas Fobos y Deimos.',
  },
  {
    id: 'jupiter',
    nameEs: 'Júpiter',
    nameEn: 'Jupiter',
    color: '#FB923C',
    secondaryColor: '#FEF3C7',
    radius: 1.32,
    orbitRadius: 11.4,
    orbitSpeed: 0.45,
    moons: 95,
    typeEs: 'Gigante gaseoso',
    funFactEs: 'Es el planeta con mayor masa y gravedad del Sistema Solar; su Gran Mancha Roja es una tormenta mayor que la Tierra.',
    clueEasy: 'Soy el planeta MÁS grande del Sistema Solar, formado principalmente de hidrógeno y helio.',
    clueMedium: 'Mi Gran Mancha Roja es una tormenta gigante que lleva siglos girando.',
    clueHard: 'Tengo el día más corto (10 horas) y cuatro grandes lunas descubiertas por Galileo.',
  },
  {
    id: 'saturn',
    nameEs: 'Saturno',
    nameEn: 'Saturn',
    color: '#FDE047',
    secondaryColor: '#CA8A04',
    radius: 1.08,
    orbitRadius: 14.6,
    orbitSpeed: 0.34,
    hasRings: true,
    moons: 146,
    typeEs: 'Gigante gaseoso con anillos',
    funFactEs: 'Sus anillos están formados por millones de fragmentos de hielo y roca, y es menos denso que el agua.',
    clueEasy: 'Soy el sexto planeta y destaco por mis anillos brillantes de hielo y polvo.',
    clueMedium: 'Soy el planeta con más lunas conocidas y mi densidad es menor que la del agua.',
    clueHard: 'Mi luna Titán posee atmósfera densa y lagos líquidos de metano y etano.',
  },
  {
    id: 'uranus',
    nameEs: 'Urano',
    nameEn: 'Uranus',
    color: '#67E8F9',
    secondaryColor: '#06B6D4',
    radius: 0.85,
    orbitRadius: 17.5,
    orbitSpeed: 0.25,
    moons: 28,
    typeEs: 'Gigante helado',
    funFactEs: 'El gas metano de su atmósfera le da su color cian y su eje está inclinado 98°, por lo que rueda de lado.',
    clueEasy: 'Soy un gigante helado color turquesa y el séptimo planeta desde el Sol.',
    clueMedium: 'El metano en mi atmósfera absorbe luz roja y me hace lucir azul verdoso.',
    clueHard: 'Mi eje de rotación está inclinado casi 98°, provocando estaciones extremas de 42 años.',
  },
  {
    id: 'neptune',
    nameEs: 'Neptuno',
    nameEn: 'Neptune',
    color: '#3B82F6',
    secondaryColor: '#1D4ED8',
    radius: 0.82,
    orbitRadius: 20.2,
    orbitSpeed: 0.19,
    moons: 16,
    typeEs: 'Gigante helado exterior',
    funFactEs: 'Tiene los vientos más veloces del Sistema Solar (hasta 2,100 km/h) y tarda 165 años terrestres en orbitar al Sol.',
    clueEasy: 'Soy el octavo y más lejano planeta, de color azul intenso y muy ventoso.',
    clueMedium: 'Mis vientos supersónicos superan los 2,000 kilómetros por hora.',
    clueHard: 'Fui descubierto primero mediante cálculos matemáticos de gravedad antes de ser visto con telescopio.',
  },
];

export interface PlanetScienceChallenge {
  id: string;
  difficulty: Difficulty;
  promptEs: string;
  targetPlanetId: string;
  hintEs: string;
}

export const PLANET_ORDER_CHALLENGES: PlanetScienceChallenge[] = [
  { id: 'po_1', difficulty: 'easy', promptEs: '¿Qué planeta ocupa la órbita #1 (el más cercano al Sol)?', targetPlanetId: 'mercury', hintEs: 'Empieza por la órbita interior más rápida.' },
  { id: 'po_2', difficulty: 'easy', promptEs: '¿Qué planeta está en la órbita #2 desde el Sol?', targetPlanetId: 'venus', hintEs: 'Está justo entre Mercurio y la Tierra.' },
  { id: 'po_3', difficulty: 'easy', promptEs: '¿Qué planeta ocupa la órbita #3 desde el Sol?', targetPlanetId: 'earth', hintEs: 'Es nuestro hogar azul con 1 luna.' },
  { id: 'po_4', difficulty: 'easy', promptEs: '¿Qué planeta ocupa la órbita #4 (el planeta rojo)?', targetPlanetId: 'mars', hintEs: 'Está justo después de la Tierra.' },
  { id: 'po_5', difficulty: 'easy', promptEs: '¿Qué planeta gigante está en la órbita #5?', targetPlanetId: 'jupiter', hintEs: 'Es el primero después del cinturón de asteroides.' },
  { id: 'po_6', difficulty: 'easy', promptEs: '¿Qué planeta con anillos ocupa la órbita #6?', targetPlanetId: 'saturn', hintEs: 'Está entre Júpiter y Urano.' },
  { id: 'po_7', difficulty: 'easy', promptEs: '¿Qué planeta turquesa ocupa la órbita #7?', targetPlanetId: 'uranus', hintEs: 'Está después de Saturno.' },
  { id: 'po_8', difficulty: 'easy', promptEs: '¿Qué planeta azul ocupa la última órbita (#8)?', targetPlanetId: 'neptune', hintEs: 'Es el más lejano del Sistema Solar.' },
  { id: 'po_9', difficulty: 'medium', promptEs: '¿Qué planeta orbita justo DESPUÉS de la Tierra?', targetPlanetId: 'mars', hintEs: 'Tierra es #3, busca el #4.' },
  { id: 'po_10', difficulty: 'medium', promptEs: '¿Qué planeta orbita justo ANTES de Saturno?', targetPlanetId: 'jupiter', hintEs: 'Saturno es #6, busca el #5.' },
  { id: 'po_11', difficulty: 'medium', promptEs: '¿Qué planeta está justo ENTRE Venus y Marte?', targetPlanetId: 'earth', hintEs: 'Es la órbita #3.' },
  { id: 'po_12', difficulty: 'medium', promptEs: '¿Qué planeta está justo ENTRE Saturno y Neptuno?', targetPlanetId: 'uranus', hintEs: 'Es la órbita #7.' },
  { id: 'po_13', difficulty: 'medium', promptEs: '¿Qué planeta orbita justo DESPUÉS de Mercurio?', targetPlanetId: 'venus', hintEs: 'Mercurio es #1, el siguiente es #2.' },
  { id: 'po_14', difficulty: 'hard', promptEs: '¿Cuál es el último planeta rocoso antes de los gigantes gaseosos?', targetPlanetId: 'mars', hintEs: 'Es el cuarto planeta interior.' },
  { id: 'po_15', difficulty: 'hard', promptEs: 'Si viajas desde Neptuno hacia el Sol 3 órbitas adentro, ¿a cuál llegas?', targetPlanetId: 'jupiter', hintEs: 'Neptuno(8) -> Urano(7) -> Saturno(6) -> ¡#5!' },
  { id: 'po_16', difficulty: 'hard', promptEs: '¿Cuál es el primer gigante helado después de Saturno?', targetPlanetId: 'uranus', hintEs: 'Es la órbita #7.' },
];

export const PLANET_COMPARE_CHALLENGES: PlanetScienceChallenge[] = [
  { id: 'pc_1', difficulty: 'easy', promptEs: '¿Cuál planeta tiene MÁS lunas conocidas (146)?', targetPlanetId: 'saturn', hintEs: 'Sus anillos no están solos: tiene 146 lunas.' },
  { id: 'pc_2', difficulty: 'easy', promptEs: '¿Cuál planeta es el MÁS GRANDE de todo el Sistema Solar?', targetPlanetId: 'jupiter', hintEs: 'Tiene más masa que todos los demás juntos.' },
  { id: 'pc_3', difficulty: 'easy', promptEs: '¿Cuál planeta es el MÁS PEQUEÑO de los 8?', targetPlanetId: 'mercury', hintEs: 'También es el más cercano al Sol.' },
  { id: 'pc_4', difficulty: 'easy', promptEs: '¿Cuál planeta es el MÁS CALIENTE (más de 460 °C)?', targetPlanetId: 'venus', hintEs: 'Sus nubes densas atrapan el calor.' },
  { id: 'pc_5', difficulty: 'easy', promptEs: '¿Qué planeta tiene más agua líquida en su superficie (71%)?', targetPlanetId: 'earth', hintEs: 'Es nuestro planeta azul.' },
  { id: 'pc_6', difficulty: 'easy', promptEs: '¿Qué planeta tiene los vientos más veloces (2,100 km/h)?', targetPlanetId: 'neptune', hintEs: 'Es el gigante helado azul oscuro.' },
  { id: 'pc_7', difficulty: 'medium', promptEs: '¿Cuál gira más RÁPIDO sobre su eje (su día dura solo 10 horas)?', targetPlanetId: 'jupiter', hintEs: 'Es el gigante gaseoso más grande.' },
  { id: 'pc_8', difficulty: 'medium', promptEs: '¿Qué planeta tiene su eje inclinado 98° y gira de lado?', targetPlanetId: 'uranus', hintEs: 'Es el séptimo planeta, color cian.' },
  { id: 'pc_9', difficulty: 'medium', promptEs: '¿Qué planeta alberga el volcán más alto (Monte Olimpo)?', targetPlanetId: 'mars', hintEs: 'Es el planeta rojo.' },
  { id: 'pc_10', difficulty: 'medium', promptEs: '¿Qué planeta da la vuelta al Sol más RÁPIDO (año de 88 días)?', targetPlanetId: 'mercury', hintEs: 'Su órbita es la más corta.' },
  { id: 'pc_11', difficulty: 'medium', promptEs: '¿Cuál planeta tarda MÁS en orbitar al Sol (165 años terrestres)?', targetPlanetId: 'neptune', hintEs: 'Tiene la órbita más lejana.' },
  { id: 'pc_12', difficulty: 'hard', promptEs: '¿Qué gigante gaseoso es MENOS denso que el agua?', targetPlanetId: 'saturn', hintEs: 'Famoso por sus anillos de hielo.' },
  { id: 'pc_13', difficulty: 'hard', promptEs: '¿En cuál un DÍA dura más que su propio AÑO y gira al revés?', targetPlanetId: 'venus', hintEs: 'Rotación retrógrada extrema.' },
  { id: 'pc_14', difficulty: 'hard', promptEs: '¿Cuál tiene la Gran Mancha Roja, una tormenta más grande que la Tierra?', targetPlanetId: 'jupiter', hintEs: 'Gigante gaseoso #5.' },
  { id: 'pc_15', difficulty: 'hard', promptEs: '¿Qué planeta fue descubierto primero con matemáticas antes de verse?', targetPlanetId: 'neptune', hintEs: 'Octavo planeta.' },
  { id: 'pc_16', difficulty: 'hard', promptEs: '¿Qué planeta rocoso tiene placas tectónicas activas y campo magnético fuerte?', targetPlanetId: 'earth', hintEs: 'La vida depende de ese escudo.' },
];

// ========================
// 4. CUERPO HUMANO + HÁBITOS + SISTEMAS Y NUTRICIÓN
// ========================
export interface BodyOrgan {
  id: string;
  nameEs: string;
  nameEn: string;
  systemEs: string;
  color: string;
  emoji: string;
  functionEs: string;
  careTipEs: string;
  quizEasy: string;
  quizMedium: string;
  quizHard: string;
  extraClues?: { difficulty: Difficulty; prompt: string }[];
}

export const BODY_ORGANS: BodyOrgan[] = [
  {
    id: 'brain',
    nameEs: 'Cerebro',
    nameEn: 'Brain',
    systemEs: 'Sistema Nervioso',
    color: '#EC4899',
    emoji: '🧠',
    functionEs: 'Procesa información mediante miles de millones de neuronas para controlar memoria, razonamiento, sentidos y movimiento.',
    careTipEs: 'Duerme de 8 a 10 horas, hidrátate y protege tu cabeza con casco al patinar o ir en bici.',
    quizEasy: '¿Qué órgano coordina tus sentidos, la memoria y las decisiones mediante neuronas?',
    quizMedium: 'Envía impulsos eléctricos por la médula espinal y los nervios a todo el cuerpo.',
    quizHard: 'Órgano principal del Sistema Nervioso Central dividido en hemisferios y corteza cerebral.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Cuando resuelves acertijos o sueñas al dormir, ¿qué órgano está trabajando?' },
      { difficulty: 'medium', prompt: 'Está protegido por el cráneo y controla el equilibrio y las emociones.' },
      { difficulty: 'hard', prompt: 'El hipocampo y el cerebelo forman parte de esta maravilla de tejido nervioso.' },
    ],
  },
  {
    id: 'lungs',
    nameEs: 'Pulmones',
    nameEn: 'Lungs',
    systemEs: 'Sistema Respiratorio',
    color: '#38BDF8',
    emoji: '🫁',
    functionEs: 'Realizan el intercambio gaseoso: absorben oxígeno del aire hacia la sangre y expulsan dióxido de carbono.',
    careTipEs: 'Practica deporte aeróbico y evita ambientes con humo o contaminación.',
    quizEasy: '¿Qué órganos realizan el intercambio de oxígeno y dióxido de carbono al respirar?',
    quizMedium: 'Trabajan junto al diafragma para inhalar aire limpio y llevar oxígeno a la sangre.',
    quizHard: 'Contienen millones de alvéolos donde el oxígeno pasa directamente a los capilares sanguíneos.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Se inflan como dos globos suaves cada vez que tomas aire fresco.' },
      { difficulty: 'medium', prompt: 'El aire entra por la tráquea y los bronquios hasta llegar a este par de órganos.' },
      { difficulty: 'hard', prompt: 'Permiten eliminar el dióxido de carbono (CO₂) al exhalar.' },
    ],
  },
  {
    id: 'heart',
    nameEs: 'Corazón',
    nameEn: 'Heart',
    systemEs: 'Sistema Circulatorio',
    color: '#EF4444',
    emoji: '❤️',
    functionEs: 'Músculo de cuatro cavidades que impulsa la sangre con oxígeno y nutrientes por arterias y venas.',
    careTipEs: 'Haz actividad física diaria y reduce alimentos ultraprocesados o con exceso de sal.',
    quizEasy: '¿Qué órgano muscular bombea la sangre con oxígeno a cada célula del cuerpo?',
    quizMedium: 'Impulsa la sangre por arterias y recibe el retorno por venas unas 100,000 veces al día.',
    quizHard: 'Posee dos aurículas y dos ventrículos que separan la sangre oxigenada de la desoxigenada.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Late más rápido cuando corres en el parque para llevar energía al cuerpo.' },
      { difficulty: 'medium', prompt: 'Tiene el tamaño aproximado de tu puño cerrado y nunca descansa.' },
      { difficulty: 'hard', prompt: 'Su músculo cardíaco impulsa la circulación mayor y menor mediante válvulas.' },
    ],
  },
  {
    id: 'stomach',
    nameEs: 'Estómago',
    nameEn: 'Stomach',
    systemEs: 'Sistema Digestivo',
    color: '#F59E0B',
    emoji: '🍎',
    functionEs: 'Descompone los alimentos con ácidos y enzimas digestivas antes de que los nutrientes pasen al intestino.',
    careTipEs: 'Mastica bien cada bocado, come fibra y mantén horarios regulares de comida.',
    quizEasy: '¿Qué órgano del sistema digestivo descompone los alimentos para aprovechar sus nutrientes?',
    quizMedium: 'Usa jugos gástricos y enzimas para transformar la comida antes del intestino delgado.',
    quizHard: 'Produce ácido clorhídrico y pepsina para digerir proteínas y eliminar bacterias.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Recibe la manzana o galleta que masticaste para convertirla en energía.' },
      { difficulty: 'medium', prompt: 'Sus paredes musculares se mueven como una batidora suave para mezclar la comida.' },
      { difficulty: 'hard', prompt: 'El quimo ácido que se forma aquí pasa después al duodeno en el intestino.' },
    ],
  },
  {
    id: 'bones',
    nameEs: 'Huesos (Esqueleto)',
    nameEn: 'Bones',
    systemEs: 'Sistema Óseo',
    color: '#94A3B8',
    emoji: '🦴',
    functionEs: 'Forman la estructura rígida que sostiene el cuerpo, protege órganos vitales y produce células sanguíneas en la médula.',
    careTipEs: 'Consume calcio, vitamina D y realiza deportes de impacto moderado como saltar o correr.',
    quizEasy: '¿Qué estructuras ricas en calcio protegen al cerebro y al corazón y sostienen el cuerpo?',
    quizMedium: 'El cráneo y la caja torácica actúan como armadura natural de órganos vitales.',
    quizHard: 'El cuerpo adulto cuenta con 206 piezas óseas; el fémur es el hueso más largo y fuerte.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Gracias a ellos nos mantenemos erguidos y no somos como una gelatina.' },
      { difficulty: 'medium', prompt: 'Las costillas protegen a los pulmones y se unen mediante articulaciones.' },
      { difficulty: 'hard', prompt: 'En la médula roja de su interior se fabrican glóbulos rojos y plaquetas.' },
    ],
  },
  {
    id: 'muscles',
    nameEs: 'Músculos',
    nameEn: 'Muscles',
    systemEs: 'Sistema Muscular',
    color: '#F97316',
    emoji: '💪',
    functionEs: 'Tejidos elásticos unidos a los huesos por tendones que se contraen para generar fuerza, postura y movimiento.',
    careTipEs: 'Calienta antes de entrenar, estira al terminar y consume proteínas saludables.',
    quizEasy: '¿Qué tejidos se contraen y relajan para mover el esqueleto y mantener la postura?',
    quizMedium: 'Se conectan a los huesos mediante tendones y funcionan en pares opuestos.',
    quizHard: 'Existen más de 600 en el cuerpo, divididos en tejido esquelético, liso y cardíaco.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Te permiten saltar alto, sonreír y patear una pelota en el parque.' },
      { difficulty: 'medium', prompt: 'El bíceps y el tríceps trabajan en equipo para doblar y estirar el brazo.' },
      { difficulty: 'hard', prompt: 'Las fibras proteicas de actina y miosina producen la contracción muscular.' },
    ],
  },
  {
    id: 'liver',
    nameEs: 'Hígado',
    nameEn: 'Liver',
    systemEs: 'Sistema Digestivo y Metabólico',
    color: '#9A3412',
    emoji: '🩺',
    functionEs: 'Filtra sustancias de la sangre, produce bilis para digerir grasas y almacena energía en forma de glucógeno.',
    careTipEs: 'Toma suficiente agua natural, evita golosinas en exceso y come verduras verdes frescas.',
    quizEasy: '¿Qué órgano produce la bilis y ayuda a limpiar toxinas de la sangre?',
    quizMedium: 'Trabaja como un laboratorio químico: procesa nutrientes del intestino y guarda reservas de energía.',
    quizHard: 'Es la glándula interna más grande del cuerpo; sintetiza bilis, proteínas plasmáticas y almacena glucógeno.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Está justo al lado derecho del estómago y limpia lo que llega por la sangre.' },
      { difficulty: 'medium', prompt: 'Sin su bilis sería muy difícil digerir los aceites y grasas saludables.' },
      { difficulty: 'hard', prompt: 'Los hepatocitos regulan el nivel de glucosa sanguínea y metabolizan nutrientes.' },
    ],
  },
  {
    id: 'kidneys',
    nameEs: 'Riñones',
    nameEn: 'Kidneys',
    systemEs: 'Sistema Urinario',
    color: '#B91C1C',
    emoji: '💧',
    functionEs: 'Dos órganos con forma de frijol que filtran la sangre constantemente para eliminar desechos y regular líquidos.',
    careTipEs: 'Bebe varios vasos de agua pura al día y no consumas alimentos demasiado salados.',
    quizEasy: '¿Qué par de órganos con forma de frijol limpian la sangre y producen la orina?',
    quizMedium: 'Filtran el exceso de agua, sales y desechos para mantener en equilibrio todo el cuerpo.',
    quizHard: 'Cada uno contiene cerca de un millón de nefronas encargadas de filtrar el plasma sanguíneo.',
    extraClues: [
      { difficulty: 'easy', prompt: 'Son dos y agradecen muchísimo que tomes agua natural todos los días.' },
      { difficulty: 'medium', prompt: 'Envían los desechos filtrados hacia la vejiga por medio de los uréteres.' },
      { difficulty: 'hard', prompt: 'Regulan la presión arterial y el equilibrio de electrolitos mediante la filtración glomerular.' },
    ],
  },
];

export interface HealthyHabitItem {
  id: string;
  labelEs: string;
  emoji: string;
  healthy: boolean;
  reasonEs: string;
}

export const HEALTHY_HABITS: HealthyHabitItem[] = [
  { id: 'h1', labelEs: 'Hidratarse con agua natural al hacer deporte', emoji: '💧', healthy: true, reasonEs: 'El agua regula la temperatura corporal y mejora la concentración.' },
  { id: 'h2', labelEs: 'Dormir entre 8 y 10 horas cada noche', emoji: '😴', healthy: true, reasonEs: 'Durante el sueño el cerebro consolida lo aprendido y repara los músculos.' },
  { id: 'h3', labelEs: 'Tomar refrescos o bebidas energéticas a diario', emoji: '🥤', healthy: false, reasonEs: 'Tienen exceso de azúcar y cafeína que alteran el sueño y la energía.' },
  { id: 'h4', labelEs: 'Usar casco al andar en bicicleta o patineta', emoji: '⛑️', healthy: true, reasonEs: 'El casco protege el cráneo y el cerebro frente a caídas inesperadas.' },
  { id: 'h5', labelEs: 'Hacer 60 minutos de ejercicio o deporte al día', emoji: '⚽', healthy: true, reasonEs: 'Fortalece el corazón, la capacidad pulmonar y la densidad de los huesos.' },
  { id: 'h6', labelEs: 'Pasar más de 4 horas seguidas en pantallas sin pausas', emoji: '📱', healthy: false, reasonEs: 'Provoca fatiga visual, mala postura y reduce la calidad del descanso.' },
  { id: 'h7', labelEs: 'Comer frutas y verduras de muchos colores cada día', emoji: '🥦', healthy: true, reasonEs: 'Aportan vitaminas, minerales y fibra para el sistema digestivo.' },
  { id: 'h8', labelEs: 'Cepillarse los dientes después de cada comida', emoji: '🪥', healthy: true, reasonEs: 'Previene caries y mantiene las encías sanas y fuertes.' },
  { id: 'h9', labelEs: 'Saltarse el desayuno antes de ir a estudiar', emoji: '🥐', healthy: false, reasonEs: 'Sin energía matutina el cerebro rinde menos y aparece el cansancio.' },
  { id: 'h10', labelEs: 'Lavarse las manos con agua y jabón antes de comer', emoji: '🧼', healthy: true, reasonEs: 'Elimina gérmenes y bacterias que pueden causar infecciones.' },
  { id: 'h11', labelEs: 'Cargar la mochila muy pesada de un solo hombro', emoji: '🎒', healthy: false, reasonEs: 'Puede desviar la columna vertebral y provocar dolor de espalda.' },
  { id: 'h12', labelEs: 'Estirar los músculos antes y después de correr', emoji: '🤸', healthy: true, reasonEs: 'Mejora la flexibilidad y evita tirones o lesiones musculares.' },
  { id: 'h13', labelEs: 'Comer dulces o golosinas antes de dormir', emoji: '🍬', healthy: false, reasonEs: 'El pico de azúcar altera el descanso y daña el esmalte dental.' },
  { id: 'h14', labelEs: 'Tomar el sol unos minutos con protector solar', emoji: '☀️', healthy: true, reasonEs: 'Ayuda al cuerpo a producir vitamina D para fijar calcio en los huesos.' },
  { id: 'h15', labelEs: 'Respirar aire puro en parques o áreas verdes', emoji: '🌳', healthy: true, reasonEs: 'Oxigena mejor los pulmones y reduce el estrés mental.' },
  { id: 'h16', labelEs: 'Escuchar música con audífonos al volumen máximo', emoji: '🎧', healthy: false, reasonEs: 'El ruido excesivo puede dañar las células delicadas del oído.' },
  { id: 'h17', labelEs: 'Sentarse con la espalda recta al leer o dibujar', emoji: '🪑', healthy: true, reasonEs: 'Protege la columna vertebral y permite respirar con mayor facilidad.' },
  { id: 'h18', labelEs: 'Masticar despacio y bien cada bocado de comida', emoji: '🍽️', healthy: true, reasonEs: 'Facilita el trabajo del estómago y mejora la absorción de nutrientes.' },
  { id: 'h19', labelEs: 'Acostarse muy tarde viendo videos entre semana', emoji: '🦉', healthy: false, reasonEs: 'La falta de sueño afecta la memoria, el ánimo y el crecimiento.' },
  { id: 'h20', labelEs: 'Tomar leche, yogur o alimentos ricos en calcio', emoji: '🥛', healthy: true, reasonEs: 'El calcio fortalece huesos y dientes mientras estás creciendo.' },
];

export interface BodySystemQuestion {
  id: string;
  difficulty: Difficulty;
  promptEs: string;
  emoji: string;
  targetOrganId: string;
  hintEs: string;
}

export const BODY_SYSTEMS_QUESTIONS: BodySystemQuestion[] = [
  { id: 'bs_1', difficulty: 'easy', emoji: '🥛', promptEs: 'El calcio de la leche y el brócoli fortalece principalmente a:', targetOrganId: 'bones', hintEs: 'Te dan soporte rígido y protegen órganos.' },
  { id: 'bs_2', difficulty: 'easy', emoji: '🥑', promptEs: 'El aguacate, las nueces y dormir bien nutren y recargan al:', targetOrganId: 'brain', hintEs: 'Es el centro de control de tu Sistema Nervioso.' },
  { id: 'bs_3', difficulty: 'easy', emoji: '🍓', promptEs: 'La fibra de las frutas y cereales ayuda muchísimo a:', targetOrganId: 'stomach', hintEs: 'Forma parte del Sistema Digestivo.' },
  { id: 'bs_4', difficulty: 'easy', emoji: '🏃', promptEs: 'Correr, nadar y caminar rápido entrenan y fortalecen al:', targetOrganId: 'heart', hintEs: 'Bombea la sangre del Sistema Circulatorio.' },
  { id: 'bs_5', difficulty: 'easy', emoji: '🌬️', promptEs: 'Respirar hondo aire limpio de los árboles cuida directamente a:', targetOrganId: 'lungs', hintEs: 'Absorben el oxígeno al inspirar.' },
  { id: 'bs_6', difficulty: 'easy', emoji: '🥚', promptEs: 'Las proteínas del huevo, frijoles y pescado reparan a tus:', targetOrganId: 'muscles', hintEs: 'Se contraen para darte fuerza al saltar.' },
  { id: 'bs_7', difficulty: 'medium', emoji: '🌞', promptEs: 'La vitamina D del sol permite que el calcio se fije en:', targetOrganId: 'bones', hintEs: 'Sistema Óseo de 206 piezas.' },
  { id: 'bs_8', difficulty: 'medium', emoji: '💧', promptEs: 'Los jugos gástricos y el agua facilitan la digestión dentro de:', targetOrganId: 'stomach', hintEs: 'Transforma los alimentos en quimo.' },
  { id: 'bs_9', difficulty: 'medium', emoji: '🫐', promptEs: 'Los antioxidantes de los arándanos protegen las neuronas de:', targetOrganId: 'brain', hintEs: 'Procesa recuerdos y pensamientos.' },
  { id: 'bs_10', difficulty: 'medium', emoji: '🚴', promptEs: 'El ejercicio aeróbico aumenta la capacidad de los alvéolos en:', targetOrganId: 'lungs', hintEs: 'Órganos esponjosos del pecho.' },
  { id: 'bs_11', difficulty: 'medium', emoji: '🐟', promptEs: 'El Omega-3 y menos sal protegen las arterias que salen de:', targetOrganId: 'heart', hintEs: 'Tiene dos aurículas y dos ventrículos.' },
  { id: 'bs_12', difficulty: 'medium', emoji: '🍌', promptEs: 'El potasio del plátano evita calambres y ayuda a relajar tus:', targetOrganId: 'muscles', hintEs: 'Se unen a los huesos por tendones.' },
  { id: 'bs_13', difficulty: 'hard', emoji: '🩸', promptEs: '¿Dónde está la médula roja que fabrica glóbulos rojos nuevos?', targetOrganId: 'bones', hintEs: 'Dentro de piezas largas como el fémur.' },
  { id: 'bs_14', difficulty: 'hard', emoji: '⚡', promptEs: '¿Qué órgano consume cerca del 20% de toda la energía del cuerpo pensando?', targetOrganId: 'brain', hintEs: 'Miles de millones de sinapsis.' },
  { id: 'bs_15', difficulty: 'hard', emoji: '🫧', promptEs: '¿Dónde ocurre la hematosis (paso de oxígeno a capilares sanguíneos)?', targetOrganId: 'lungs', hintEs: 'Millones de alvéolos microscópicos.' },
  { id: 'bs_16', difficulty: 'hard', emoji: '🧪', promptEs: '¿Dónde actúa la enzima pepsina junto al ácido clorhídrico?', targetOrganId: 'stomach', hintEs: 'Primera parada química fuerte tras el esófago.' },
  { id: 'bs_17', difficulty: 'hard', emoji: '💓', promptEs: '¿Qué tejido especializado incluye fibras estriadas, lisas y cardíacas?', targetOrganId: 'muscles', hintEs: 'Más de 600 unidades motoras en el cuerpo.' },
  { id: 'bs_18', difficulty: 'hard', emoji: '🫀', promptEs: '¿Qué órgano envía sangre hacia los pulmones por la arteria pulmonar?', targetOrganId: 'heart', hintEs: 'Impulsa circulación menor y mayor.' },
  { id: 'bs_19', difficulty: 'easy', emoji: '💧', promptEs: 'Tomar agua limpia todos los días protege y ayuda a trabajar a tus:', targetOrganId: 'kidneys', hintEs: 'Son dos órganos con forma de frijol que filtran la sangre.' },
  { id: 'bs_20', difficulty: 'easy', emoji: '🥬', promptEs: 'Las verduras verdes y poca azúcar cuidan al gran laboratorio llamado:', targetOrganId: 'liver', hintEs: 'Está al lado derecho bajo las costillas y produce bilis.' },
  { id: 'bs_21', difficulty: 'medium', emoji: '🧂', promptEs: 'Reducir la sal evita sobrecargar la filtración de líquidos en los:', targetOrganId: 'kidneys', hintEs: 'Forman parte del Sistema Urinario.' },
  { id: 'bs_22', difficulty: 'medium', emoji: '🫒', promptEs: 'Para digerir grasas buenas como el aceite de oliva, libera bilis el:', targetOrganId: 'liver', hintEs: 'Glándula grande del Sistema Digestivo.' },
  { id: 'bs_23', difficulty: 'hard', emoji: '🧬', promptEs: '¿Qué órganos usan millones de nefronas para purificar el plasma sanguíneo?', targetOrganId: 'kidneys', hintEs: 'Regulan agua, sales y eliminan desechos.' },
  { id: 'bs_24', difficulty: 'hard', emoji: '🔋', promptEs: '¿Qué órgano almacena glucógeno como reserva de glucosa para todo el cuerpo?', targetOrganId: 'liver', hintEs: 'Sus hepatocitos procesan nutrientes tras la digestión.' },
];
