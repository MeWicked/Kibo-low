export type GameArea = 'world' | 'math' | 'english' | 'planets' | 'body' | 'studio' | 'minesweeper';

export type ParkStationId =
  | GameArea
  | 'quizcave'
  | 'parkour'
  | 'paintarena'
  | 'impostor'
  | 'customize'
  | 'shop'
  | 'daily'
  | 'accessibility'
  | 'share'
  | 'cafe'
  | 'dancefloor';

export type PaintArenaMode = '1v1' | '2v2' | '3v3';
export type PaintWeaponId = 'roller' | 'blaster' | 'aerospray';
export type PaintMapId = 'skate_peak' | 'salmon_run';
export type PaintArenaPhase = 'lobby' | 'roulette' | 'flyover' | 'countdown' | 'playing' | 'ended';

export interface PaintArenaHudState {
  inArena: boolean;
  phase: PaintArenaPhase;
  mode: PaintArenaMode;
  mapId: PaintMapId;
  weapon: PaintWeaponId;
  teamAWeapon: PaintWeaponId;
  teamBWeapon: PaintWeaponId;
  countdownLeft: number;
  timeLeft: number;
  teamAPct: number;
  teamBPct: number;
  mushroomBoostLeft: number;
  playerFallen: boolean;
  pushCooldown: number;
  bombCooldown: number;
  winner: 'teamA' | 'teamB' | 'draw' | null;
  starsEarned: number;
  gemsEarned: number;
}

export type PaintArenaCommand =
  | { type: 'enter' }
  | { type: 'exit' }
  | { type: 'start'; mode: PaintArenaMode; mapId: PaintMapId }
  | { type: 'set_config'; mode: PaintArenaMode; mapId?: PaintMapId; weapon?: PaintWeaponId }
  | { type: 'finish_roulette'; mapId: PaintMapId; teamAWeapon: PaintWeaponId; teamBWeapon: PaintWeaponId }
  | { type: 'push' }
  | { type: 'fire' }
  | { type: 'bomb' }
  | { type: 'back_to_lobby' };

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

export type WorldThemeId = 'meadow' | 'space' | 'toybox' | 'night';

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
  | 'exploded'
  | 'push'
  | 'fall_front'
  | 'fall_back'
  | 'shhh'
  | 'hammer_bonk'
  | 'crying_down';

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

export type MultiplayerRealm = 'park' | 'quizArena' | 'parkour' | 'paintArena' | 'impostor';

export interface RemotePlayerState {
  id: string;
  name: string;
  customization: PetCustomization;
  realm: MultiplayerRealm;
  x: number;
  y: number;
  z: number;
  ry: number;
  speedNorm: number;
  isJumping: boolean;
  isSprinting: boolean;
  reaction: PetReaction;
  reactionSeq: number;
  paintTeam: 'teamA' | 'teamB' | null;
  updatedAt: number;
}

export interface MultiplayerChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: number;
}

export interface RemotePaintSplatEvent {
  senderId: string;
  team: 'teamA' | 'teamB';
  x: number;
  z: number;
  radius: number;
  layerY: number;
}

export interface RemotePaintMatchStart {
  hostId: string;
  mode: PaintArenaMode;
  mapId: PaintMapId;
  teamAWeapon: PaintWeaponId;
  teamBWeapon: PaintWeaponId;
  teamAssignments: Record<string, 'teamA' | 'teamB'>;
}

export interface RemotePaintPushEvent {
  senderId: string;
  targetId: string;
  vx: number;
  vz: number;
}

export interface LocalPlayerSyncPayload {
  realm: MultiplayerRealm;
  x: number;
  y: number;
  z: number;
  ry: number;
  speedNorm: number;
  isJumping: boolean;
  isSprinting: boolean;
  reaction: PetReaction;
  reactionSeq: number;
  paintTeam: 'teamA' | 'teamB' | null;
}

export type MultiplayerConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface MultiplayerBridge {
  connected: boolean;
  selfId: string | null;
  roomCode: string | null;
  remotePlayers: Map<string, RemotePlayerState>;
  pendingPaintSplats: RemotePaintSplatEvent[];
  pendingPaintPushes: RemotePaintPushEvent[];
  pendingPaintMatchStart: RemotePaintMatchStart | null;
  onLocalState?: (payload: LocalPlayerSyncPayload) => void;
  onSendPaintSplat?: (splat: Omit<RemotePaintSplatEvent, 'senderId'>) => void;
  onSendPaintPush?: (push: Omit<RemotePaintPushEvent, 'senderId'>) => void;
  onRequestPaintMatchStart?: (payload: {
    mode: PaintArenaMode;
    mapId: PaintMapId;
    teamAWeapon: PaintWeaponId;
    teamBWeapon: PaintWeaponId;
  }) => void;
  impostorState?: ImpostorBridgeState;
}

// ============================================================================
// IMPOSTOR (AMONG US 3D) MINIGAME TYPES
// ============================================================================

export type ImpostorSuitColorId =
  | 'red'
  | 'blue'
  | 'green'
  | 'pink'
  | 'orange'
  | 'yellow'
  | 'black'
  | 'white'
  | 'purple'
  | 'brown'
  | 'cyan'
  | 'lime';

export type ImpostorRole = 'crewmate' | 'detective' | 'impostor';

export type ImpostorRoomId =
  | 'cafeteria'
  | 'medbay'
  | 'upper_engine'
  | 'reactor'
  | 'security'
  | 'lower_engine'
  | 'electrical'
  | 'storage'
  | 'admin'
  | 'comms'
  | 'shields'
  | 'navigation'
  | 'o2'
  | 'weapons'
  | 'hallway'
  | 'dropship';

export type ImpostorPhase =
  | 'lobby'
  | 'shhh'
  | 'role_reveal'
  | 'playing'
  | 'report_banner'
  | 'discussion'
  | 'ejection'
  | 'ended';

export type ImpostorSabotageType = 'none' | 'o2' | 'reactor';

export type ImpostorTaskKind =
  | 'download_upload'
  | 'fuel_engines'
  | 'wires'
  | 'card_swipe'
  | 'o2_filter'
  | 'medbay_scan'
  | 'asteroids'
  | 'align_nav'
  | 'shields_prime';

export interface ImpostorTaskStep {
  room: ImpostorRoomId;
  stationId: string;
  label: string;
}

export interface ImpostorTaskItem {
  id: string;
  kind: ImpostorTaskKind;
  title: string;
  steps: ImpostorTaskStep[];
  currentStep: number;
  completed: boolean;
}

export interface ImpostorSettings {
  maxPlayers: number; // 6..11
  impostorCount: number; // 1..3
  discussionTime: number; // 15..60s
  votingTime: number; // 15..60s
  anonymousVotes: boolean;
  confirmEjects: boolean;
  killCooldown: number; // 15..30s
  enableDetective: boolean;
}

export interface ImpostorParticipant {
  id: string;
  name: string;
  isNpc: boolean;
  isHost: boolean;
  color: ImpostorSuitColorId;
  customization: PetCustomization;
  role: ImpostorRole;
  alive: boolean;
  isGhost: boolean;
  room: ImpostorRoomId;
  x: number;
  z: number;
  ry: number;
  inVent: boolean;
  hasVoted: boolean;
  votedFor: string | null; // player id or 'skip'
  personality?: string;
}

export interface ImpostorCryingBody {
  id: string;
  victimId: string;
  victimName: string;
  color: ImpostorSuitColorId;
  room: ImpostorRoomId;
  x: number;
  z: number;
  killerId: string;
  createdAt: number;
}

export interface ImpostorDetectiveEntry {
  targetId: string;
  targetName: string;
  targetColor: ImpostorSuitColorId;
  roomAtMurder: ImpostorRoomId;
}

export interface ImpostorDetectivePage {
  incidentNumber: number;
  victimId: string;
  victimName: string;
  victimColor: ImpostorSuitColorId;
  murderRoom: ImpostorRoomId;
  interrogations: ImpostorDetectiveEntry[];
}

export interface ImpostorChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: ImpostorSuitColorId;
  text: string;
  isSystem?: boolean;
  sentAt: number;
}

export interface ImpostorPublicRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  phase: ImpostorPhase;
  isPublic: boolean;
}

export interface ImpostorEjectionResult {
  ejectedId: string | null;
  ejectedName: string | null;
  ejectedColor: ImpostorSuitColorId | null;
  wasImpostor: boolean | null;
  reason: 'voted' | 'tie' | 'skipped';
  remainingImpostors: number;
}

export interface ImpostorHudState {
  inArena: boolean;
  phase: ImpostorPhase;
  isMultiplayerRoom: boolean;
  roomCode: string | null;
  isRoomPublic: boolean;
  isHost: boolean;
  selfId: string;
  selfColor: ImpostorSuitColorId;
  selfRole: ImpostorRole;
  selfAlive: boolean;
  selfIsGhost: boolean;
  selfInVent: boolean;
  currentRoom: ImpostorRoomId;
  settings: ImpostorSettings;
  participants: ImpostorParticipant[];
  takenColors: ImpostorSuitColorId[];
  cryingBodies: ImpostorCryingBody[];
  tasks: ImpostorTaskItem[];
  taskProgressPct: number;
  activeTaskModal: ImpostorTaskItem | null;
  sabotage: ImpostorSabotageType;
  sabotageTimer: number;
  sabotageFixedNodes: string[];
  killCooldownLeft: number;
  emergencyCooldownLeft: number;
  canReport: boolean;
  nearestReportBodyId: string | null;
  canKill: boolean;
  nearestKillTargetId: string | null;
  canVent: boolean;
  nearestVentId: string | null;
  ventTargets: { id: string; label: string }[];
  nearEmergencyButton: boolean;
  nearTaskConsole: ImpostorTaskItem | null;
  nearSabotageNode: string | null;
  nearColorTerminal: boolean;
  canInterrogate: boolean;
  nearestInterrogateTarget: { id: string; name: string; color: ImpostorSuitColorId } | null;
  interrogationsUsedThisMurder: number;
  detectivePages: ImpostorDetectivePage[];
  meetingTitle: string;
  meetingReporterName: string;
  meetingVictimName: string | null;
  meetingVictimColor: ImpostorSuitColorId | null;
  discussionTimeLeft: number;
  votingTimeLeft: number;
  inVotingSubphase: boolean;
  chatMessages: ImpostorChatMessage[];
  ejection: ImpostorEjectionResult | null;
  winner: 'crew' | 'impostor' | null;
  winReason: string;
  publicRooms: ImpostorPublicRoomSummary[];
  playerX: number;
  playerZ: number;
}

export type ImpostorCommand =
  | { type: 'enter' }
  | { type: 'exit' }
  | { type: 'set_color'; color: ImpostorSuitColorId }
  | { type: 'update_settings'; settings: Partial<ImpostorSettings> }
  | { type: 'start_match' }
  | { type: 'back_to_lobby' }
  | { type: 'open_nearest_task' }
  | { type: 'complete_task_step'; taskId: string }
  | { type: 'close_task_modal' }
  | { type: 'kill_nearest' }
  | { type: 'report_body' }
  | { type: 'call_emergency' }
  | { type: 'toggle_vent' }
  | { type: 'hop_vent'; ventId: string }
  | { type: 'trigger_sabotage'; sabotage: 'o2' | 'reactor' }
  | { type: 'fix_sabotage_node'; nodeId: string }
  | { type: 'interrogate_nearest' }
  | { type: 'send_meeting_chat'; text: string }
  | { type: 'cast_vote'; targetId: string | 'skip' }
  | { type: 'create_mp_room'; isPublic: boolean }
  | { type: 'join_mp_room'; code: string }
  | { type: 'leave_mp_room' }
  | { type: 'refresh_public_rooms' };

export interface ImpostorBridgeState {
  inRoom: boolean;
  roomCode: string | null;
  isPublic: boolean;
  isHost: boolean;
  selfId: string | null;
  settings: ImpostorSettings;
  members: {
    id: string;
    name: string;
    color: ImpostorSuitColorId;
    customization: PetCustomization;
    isHost: boolean;
  }[];
  publicRooms: ImpostorPublicRoomSummary[];
  pendingEvents: { type: string; payload: Record<string, unknown> }[];
  onCommand?: (cmd: string, payload?: Record<string, unknown>) => void;
}


