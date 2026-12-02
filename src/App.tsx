import React, { useEffect, useRef, useState } from 'react';
import {
  Apple,
  Cookie,
  Gem,
  Heart,
  Music,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Star,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { CreativeStudioGame } from './components/minigames/CreativeStudioGame';
import { EnglishAdventureGame } from './components/minigames/EnglishAdventureGame';
import { HumanBodyGame } from './components/minigames/HumanBodyGame';
import { MathInequalitiesGame } from './components/minigames/MathInequalitiesGame';
import { MinesweeperGame } from './components/minigames/MinesweeperGame';
import { Planets3DGame } from './components/minigames/Planets3DGame';
import { AccessibilityModal } from './components/modals/AccessibilityModal';
import { CustomizeModal } from './components/modals/CustomizeModal';
import { DailyRewardsModal } from './components/modals/DailyRewardsModal';
import { MultiplayerModal } from './components/modals/MultiplayerModal';
import { PlayAnywhereModal } from './components/modals/PlayAnywhereModal';
import { ShopModal } from './components/modals/ShopModal';
import { ToyButton } from './components/ui/ToyButton';
import { VirtualJoystick } from './components/ui/VirtualJoystick';
import { LoadingOverlay } from './components/ui/LoadingOverlay';
import { StartMenu } from './components/ui/StartMenu';
import logoSpliptoonPaintImg from './assets/images/logo_spliptoon_paint_1796217882751.jpg';
import { DAILY_REWARDS } from './data/gameContent';
import { WorldScene } from './three/WorldScene';
import {
  AccessibilitySettings,
  ControlColorTheme,
  Difficulty,
  GameArea,
  MultiplayerBridge,
  MultiplayerChatMessage,
  MultiplayerConnectionStatus,
  MultiplayerRealm,
  PaintArenaCommand,
  PaintArenaHudState,
  PaintArenaMode,
  PaintMapId,
  PaintWeaponId,
  ParkourHudState,
  ParkStationId,
  PetCustomization,
  PetReaction,
  PetSpeciesId,
  PlayerProgress,
  QuizArenaHudState,
  RemotePlayerState,
  SubjectKey,
} from './types/game';
import { musicEngine } from './utils/musicEngine';
import { MultiplayerClient } from './utils/multiplayerClient';
import { soundEngine, speakText } from './utils/soundEffects';
import {
  clampInt,
  DEFAULT_PROGRESS,
  sanitizePaintMatchRewards,
  validateAndSanitizeProgress,
  validateArtworkTitle,
  validatePaintArenaMode,
  validatePaintMapId,
} from './utils/validation';

const STORAGE_KEY = 'kiboworld_3d_progress_v1';

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as unknown;
    const result = validateAndSanitizeProgress(parsed);
    return result.ok ? result.data : DEFAULT_PROGRESS;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

const STATION_LABELS: Record<Exclude<ParkStationId, 'world'>, string> = {
  math: 'Matemáticas',
  english: 'Inglés',
  planets: 'Planetas 3D',
  body: 'Cuerpo Humano',
  studio: 'Estudio de Arte',
  minesweeper: 'Buscaminas 💣',
  customize: 'Armario 3D',
  shop: 'Tienda de Gemas 💎',
  daily: 'Cofre de Premios',
  accessibility: 'Centro Inclusivo e iPad',
  share: 'App iPad',
  cafe: 'Snacks y Baile',
  dancefloor: 'Pista de Baile',
  quizcave: 'Cueva Quiz 🌈',
  parkour: 'Portal Parkour 30 ⚡',
  paintarena: 'Guerra de Pintura 🎨',
};

const INITIAL_PAINT_ARENA_STATE: PaintArenaHudState = {
  inArena: false,
  phase: 'lobby',
  mode: '2v2',
  mapId: 'skate_peak',
  weapon: 'roller',
  teamAWeapon: 'roller',
  teamBWeapon: 'blaster',
  countdownLeft: 0,
  timeLeft: 60,
  teamAPct: 0,
  teamBPct: 0,
  mushroomBoostLeft: 0,
  playerFallen: false,
  pushCooldown: 0,
  bombCooldown: 0,
  winner: null,
  starsEarned: 0,
  gemsEarned: 0,
};

const PAINT_WEAPON_META: Record<PaintWeaponId, { label: string; badge: string }> = {
  roller: { label: 'Rodillo', badge: '🖌️' },
  blaster: { label: 'Pistola', badge: '🔫' },
  aerospray: { label: 'Aerospray', badge: '💨' },
};

const PAINT_MAP_META: Record<PaintMapId, { label: string; accent: string }> = {
  skate_peak: { label: 'Skate Peak', accent: 'from-cyan-400 to-sky-500' },
  salmon_run: { label: 'Salmon Run', accent: 'from-orange-400 to-rose-500' },
};

const INITIAL_QUIZ_ARENA_STATE: QuizArenaHudState = {
  inArena: false,
  phase: 'idle',
  round: 0,
  totalRounds: 5,
  score: 0,
  timeLeft: 0,
  category: '',
  prompt: '',
  icon: '🌈',
  options: [],
  correctIndex: 0,
  wasCorrect: null,
};

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(loadProgress);
  const [showStartMenu, setShowStartMenu] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('kibo_started_session') !== '1';
    } catch {
      return true;
    }
  });
  const [entranceTrigger, setEntranceTrigger] = useState(0);
  const [isCinematicHidden, setIsCinematicHidden] = useState(false);
  const [loadingState, setLoadingState] = useState<{ visible: boolean; label: string }>({
    visible: false,
    label: '',
  });
  const loadingTimersRef = useRef<number[]>([]);
  const [activeArea, setActiveArea] = useState<GameArea>('world');
  const [modal, setModal] = useState<
    'customize' | 'shop' | 'daily' | 'accessibility' | 'share' | 'cafe' | 'multiplayer' | null
  >(null);
  const [mpStatus, setMpStatus] = useState<MultiplayerConnectionStatus>('disconnected');
  const [mpRoomCode, setMpRoomCode] = useState<string | null>(null);
  const [mpSelfId, setMpSelfId] = useState<string | null>(null);
  const [mpPlayers, setMpPlayers] = useState<RemotePlayerState[]>([]);
  const [mpChat, setMpChat] = useState<MultiplayerChatMessage[]>([]);
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpChatToast, setMpChatToast] = useState<{ sender: string; text: string } | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const mpBridgeRef = useRef<MultiplayerBridge | null>(null);
  const mpToastTimerRef = useRef<number | null>(null);

  const [petReaction, setPetReaction] = useState<PetReaction>('idle');
  const [reactionTrigger, setReactionTrigger] = useState(0);
  const [petBubble, setPetBubble] = useState<string>(
    '¡Hola! Camina por el parque o toca cualquier lugar para entrar y jugar.'
  );
  const [nearbyStation, setNearbyStation] = useState<ParkStationId | null>(null);
  const [swingState, setSwingState] = useState<{ near: boolean; riding: boolean }>({
    near: false,
    riding: false,
  });
  const [isSprinting, setIsSprinting] = useState(false);
  const [showEmoteMenu, setShowEmoteMenu] = useState(false);
  const [showAudioPanel, setShowAudioPanel] = useState(false);

  const joystickInputRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpTriggerRef = useRef<boolean>(false);
  const sprintRef = useRef<boolean>(false);
  sprintRef.current = isSprinting;
  const emoteTriggerRef = useRef<'emote' | 'emote67' | 'dance' | 'happy' | null>(null);
  const mineBlastLaunchRef = useRef<boolean>(false);
  const swingToggleRef = useRef<boolean>(false);
  const arenaCommandRef = useRef<'enter' | 'start' | 'retry' | 'exit' | null>(null);
  const parkourCommandRef = useRef<
    { type: 'enter' | 'exit' | 'restart' } | { type: 'answer'; optionIndex: number } | null
  >(null);
  const paintArenaCommandRef = useRef<PaintArenaCommand | null>(null);
  const [quizArenaState, setQuizArenaState] = useState<QuizArenaHudState>(INITIAL_QUIZ_ARENA_STATE);
  const [paintArenaState, setPaintArenaState] = useState<PaintArenaHudState>(
    INITIAL_PAINT_ARENA_STATE
  );
  const [selectedPaintMode, setSelectedPaintMode] = useState<PaintArenaMode>('2v2');
  const [selectedPaintMap, setSelectedPaintMap] = useState<PaintMapId>('skate_peak');
  const [rouletteMapHighlight, setRouletteMapHighlight] = useState<PaintMapId>('skate_peak');
  const [weaponRouletteDisplay, setWeaponRouletteDisplay] = useState<{
    spinning: boolean;
    teamA: PaintWeaponId;
    teamB: PaintWeaponId;
  }>({ spinning: false, teamA: 'roller', teamB: 'blaster' });
  const [parkourState, setParkourState] = useState<ParkourHudState>({
    inParkour: false,
    active: false,
    completed: false,
    currentObstacle: 0,
    totalObstacles: 30,
    obstacleKind: 'platform',
    activeQuestion: null,
    doorPrompt: null,
    feedback: null,
    wrongCount: 0,
  });

  useEffect(() => {
    const client = new MultiplayerClient(progress.customization, {
      onStatusChange: (status, roomCode, selfId) => {
        setMpStatus(status);
        setMpRoomCode(roomCode);
        setMpSelfId(selfId);
        if (status === 'connected') setMpError(null);
      },
      onRosterChange: (players) => {
        setMpPlayers(players);
      },
      onChatHistory: (messages) => {
        setMpChat(messages);
      },
      onChatMessage: (message) => {
        setMpChat((prev) => [...prev.slice(-29), message]);
        setMpChatToast({ sender: message.senderName, text: message.text });
        if (mpToastTimerRef.current !== null) {
          window.clearTimeout(mpToastTimerRef.current);
        }
        mpToastTimerRef.current = window.setTimeout(() => {
          setMpChatToast(null);
        }, 3800);
      },
      onError: (errMsg) => {
        setMpError(errMsg);
      },
    });
    mpClientRef.current = client;
    mpBridgeRef.current = client.bridge;

    // Auto-join room from shared invite link ?room=CODE
    try {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) {
        const clean = roomParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
        if (clean === 'PUBLIC' || clean.length >= 4) {
          client.connect({ roomCode: clean });
        }
      }
    } catch {
      // Ignore URL parsing issues
    }

    return () => {
      if (mpToastTimerRef.current !== null) {
        window.clearTimeout(mpToastTimerRef.current);
      }
      client.disconnect();
      mpClientRef.current = null;
      mpBridgeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mpClientRef.current?.updateCustomization(progress.customization);
  }, [progress.customization]);

  useEffect(() => {
    soundEngine.muted = progress.muted;
    soundEngine.sfxVolume = progress.sfxVolume;
    musicEngine.setMuted(progress.muted);
    musicEngine.setVolume(progress.musicVolume);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota errors
    }
  }, [progress]);

  // Switch background music automatically based on current modal, Paint Arena, Quiz Arena, Parkour 30, or active park/minigame area
  useEffect(() => {
    const musicModal = modal === 'multiplayer' ? null : modal;
    musicEngine.setScene(
      musicModal ??
        (activeArea === 'world' && paintArenaState.inArena
          ? 'paintarena'
          : activeArea === 'world' && parkourState.inParkour
          ? 'parkour'
          : activeArea === 'world' && quizArenaState.inArena
          ? 'quizarena'
          : activeArea)
    );
  }, [
    activeArea,
    modal,
    quizArenaState.inArena,
    parkourState.inParkour,
    paintArenaState.inArena,
  ]);

  // Unlock Web Audio & background music reliably in capture phase (even if controls call stopPropagation)
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlock();
    };
    const opts: AddEventListenerOptions = { capture: true, passive: true };
    window.addEventListener('pointerdown', unlock, opts);
    window.addEventListener('touchstart', unlock, opts);
    window.addEventListener('mousedown', unlock, opts);
    window.addEventListener('click', unlock, opts);
    window.addEventListener('keydown', unlock, opts);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('mousedown', unlock, true);
      window.removeEventListener('click', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  useEffect(() => {
    return () => {
      loadingTimersRef.current.forEach((id) => window.clearTimeout(id));
      loadingTimersRef.current = [];
    };
  }, []);

  // Spliptoon Map Roulette (runs before arena camera flyover)
  useEffect(() => {
    if (!paintArenaState.inArena || paintArenaState.phase !== 'roulette') return;
    let tickCount = 0;
    const maps: PaintMapId[] = ['skate_peak', 'salmon_run'];
    const spinId = window.setInterval(() => {
      tickCount += 1;
      setRouletteMapHighlight(maps[tickCount % maps.length]);
      if (tickCount % 2 === 1) {
        soundEngine.playRouletteTick(false);
      }
    }, 110);

    const weapons: PaintWeaponId[] = ['roller', 'blaster', 'aerospray'];
    const finishId = window.setTimeout(() => {
      window.clearInterval(spinId);
      const finalMap: PaintMapId = Math.random() < 0.5 ? 'skate_peak' : 'salmon_run';
      const teamAWeapon = weapons[Math.floor(Math.random() * weapons.length)];
      const otherWeapons = weapons.filter((w) => w !== teamAWeapon);
      const teamBWeapon = otherWeapons[Math.floor(Math.random() * otherWeapons.length)];
      setRouletteMapHighlight(finalMap);
      setSelectedPaintMap(finalMap);
      soundEngine.playRouletteTick(true);
      paintArenaCommandRef.current = {
        type: 'finish_roulette',
        mapId: finalMap,
        teamAWeapon,
        teamBWeapon,
      };
    }, 1850);

    return () => {
      window.clearInterval(spinId);
      window.clearTimeout(finishId);
    };
  }, [paintArenaState.inArena, paintArenaState.phase]);

  // Spliptoon 5-Second Countdown Weapon Roulette
  useEffect(() => {
    if (!paintArenaState.inArena || paintArenaState.phase !== 'countdown') {
      setWeaponRouletteDisplay((prev) => (prev.spinning ? { ...prev, spinning: false } : prev));
      return;
    }
    const weapons: PaintWeaponId[] = ['roller', 'blaster', 'aerospray'];
    let tick = 0;
    setWeaponRouletteDisplay({
      spinning: true,
      teamA: weapons[0],
      teamB: weapons[1],
    });
    const spinId = window.setInterval(() => {
      tick += 1;
      setWeaponRouletteDisplay({
        spinning: true,
        teamA: weapons[tick % weapons.length],
        teamB: weapons[(tick + 1) % weapons.length],
      });
      if (tick % 2 === 0) soundEngine.playRouletteTick(false);
    }, 95);

    const lockId = window.setTimeout(() => {
      window.clearInterval(spinId);
      soundEngine.playRouletteTick(true);
      setWeaponRouletteDisplay({
        spinning: false,
        teamA: paintArenaState.teamAWeapon,
        teamB: paintArenaState.teamBWeapon,
      });
    }, 1850);

    return () => {
      window.clearInterval(spinId);
      window.clearTimeout(lockId);
    };
  }, [
    paintArenaState.inArena,
    paintArenaState.phase,
    paintArenaState.teamAWeapon,
    paintArenaState.teamBWeapon,
  ]);

  const runWithLoading = (
    label: string,
    action: () => void,
    holdMs = 270,
    fadeOutMs = 230
  ) => {
    loadingTimersRef.current.forEach((id) => window.clearTimeout(id));
    loadingTimersRef.current = [];
    setLoadingState({ visible: true, label });
    const t1 = window.setTimeout(() => {
      action();
    }, holdMs);
    const t2 = window.setTimeout(() => {
      setLoadingState((prev) => ({ ...prev, visible: false }));
    }, holdMs + fadeOutMs);
    loadingTimersRef.current = [t1, t2];
  };

  const triggerReaction = (r: PetReaction, msg: string) => {
    setPetReaction(r);
    setReactionTrigger((c) => c + 1);
    setPetBubble(msg);
  };

  const today = getTodayStr();
  const canClaimToday = progress.lastClaimDate !== today;

  const handleCompleteLesson = (
    starsEarned: number,
    xpEarned: number,
    subject?: SubjectKey,
    completedDifficulty?: Difficulty
  ) => {
    const safeStars = clampInt(starsEarned, 0, 500, 0);
    const safeXp = clampInt(xpEarned, 0, 1000, 0);
    const gemsEarned =
      completedDifficulty === 'hard' ? 15 : completedDifficulty === 'medium' ? 10 : 6;
    setProgress((prev) => {
      const nextXp = prev.xp + safeXp;
      const xpPerLevel = 100;
      const levelsGained = Math.floor(nextXp / xpPerLevel);
      const remXp = nextXp % xpPerLevel;
      if (levelsGained > 0) {
        window.setTimeout(() => soundEngine.playUnlock(), 750);
      }
      const nextUnlocked = { ...prev.unlockedDifficulties };
      if (subject && completedDifficulty) {
        const cur = nextUnlocked[subject] ?? ['easy'];
        const merged = new Set<Difficulty>(cur);
        if (completedDifficulty === 'easy') {
          merged.add('medium');
          merged.add('hard');
        } else if (completedDifficulty === 'medium') {
          merged.add('hard');
        }
        nextUnlocked[subject] = Array.from(merged);
      }
      return {
        ...prev,
        stars: Math.min(999999, prev.stars + safeStars),
        gems: Math.min(999999, prev.gems + gemsEarned),
        xp: remXp,
        level: Math.min(999, prev.level + levelsGained),
        lessonsCompletedToday: prev.lessonsCompletedToday + 1,
        totalLessonsCompleted: prev.totalLessonsCompleted + 1,
        unlockedDifficulties: nextUnlocked,
        petNeeds: {
          happiness: Math.min(100, prev.petNeeds.happiness + 12),
          energy: Math.min(100, prev.petNeeds.energy + 5),
          hunger: Math.max(20, prev.petNeeds.hunger - 4),
        },
      };
    });
  };

  const handleFeedPet = (snackLabel: string) => {
    soundEngine.playEat();
    setProgress((prev) => ({
      ...prev,
      petNeeds: {
        ...prev.petNeeds,
        hunger: Math.min(100, prev.petNeeds.hunger + 20),
        happiness: Math.min(100, prev.petNeeds.happiness + 12),
        energy: Math.min(100, prev.petNeeds.energy + 12),
      },
    }));
    setModal(null);
    triggerReaction('eat', `¡Mmm, qué rica ${snackLabel}! ¡Gracias!`);
  };

  const handleDancePet = () => {
    soundEngine.playPetGiggle();
    setProgress((prev) => ({
      ...prev,
      petNeeds: {
        ...prev.petNeeds,
        happiness: Math.min(100, prev.petNeeds.happiness + 15),
      },
    }));
    setModal(null);
    triggerReaction('dance', `¡Fiesta en el parque! ¡Mira cómo baila ${progress.customization.name}!`);
  };

  const handlePetTapInWorld = () => {
    setProgress((prev) => ({
      ...prev,
      petNeeds: {
        ...prev.petNeeds,
        happiness: Math.min(100, prev.petNeeds.happiness + 8),
      },
    }));
    const phrases = [
      '¡Jeje! ¡Eso hace cosquillas!',
      '¡Eres mi mejor amigo!',
      '¡Salta en el trampolín del parque conmigo!',
      '¡Patea las pelotas gigantes!',
    ];
    const msg = phrases[Math.floor(Math.random() * phrases.length)];
    triggerReaction('happy', msg);
    if (progress.accessibility.autoVoice) {
      speakText(msg, 'es-ES', progress.muted);
    }
  };

  const handleCollectWorldStar = () => {
    setProgress((prev) => ({ ...prev, stars: Math.min(999999, prev.stars + 3) }));
    triggerReaction('happy', '¡Encontraste una estrella brillante en el parque! +3 ⭐');
  };

  const handleCollectWorldGem = () => {
    setProgress((prev) => ({ ...prev, gems: Math.min(999999, prev.gems + 2) }));
    triggerReaction('excited', '¡Encontraste una Gema Diamante en el parque! +2 💎');
  };

  const handleTrampolineGem = () => {
    setProgress((prev) => ({
      ...prev,
      gems: Math.min(999999, prev.gems + 1),
      petNeeds: { ...prev.petNeeds, happiness: Math.min(100, prev.petNeeds.happiness + 4) },
    }));
    triggerReaction('happy', '¡Súper salto en el trampolín! +1 💎');
  };

  const handleClaimDaily = () => {
    if (!canClaimToday || progress.lessonsCompletedToday < 1) return;
    const tierIdx = progress.streakDays % DAILY_REWARDS.length;
    const reward = DAILY_REWARDS[tierIdx];
    soundEngine.playUnlock();
    setProgress((prev) => ({
      ...prev,
      stars: Math.min(999999, prev.stars + reward.stars),
      gems: Math.min(999999, prev.gems + reward.gems),
      streakDays: prev.streakDays + 1,
      lastClaimDate: today,
      claimedDayIndexes: [...prev.claimedDayIndexes, tierIdx],
    }));
    triggerReaction(
      'excited',
      `¡Abriste el Cofre Diario! +${reward.stars} ⭐ y +${reward.gems} 💎`
    );
    setModal(null);
  };

  const handleSelectStation = (station: ParkStationId) => {
    soundEngine.playUiClick();
    if (station === 'world') return;
    if (station === 'quizcave') {
      arenaCommandRef.current = 'enter';
      return;
    }
    if (station === 'parkour') {
      parkourCommandRef.current = { type: 'enter' };
      return;
    }
    if (station === 'paintarena') {
      paintArenaCommandRef.current = { type: 'enter' };
      return;
    }
    if (
      station === 'math' ||
      station === 'english' ||
      station === 'planets' ||
      station === 'body' ||
      station === 'studio' ||
      station === 'minesweeper'
    ) {
      runWithLoading(`Cargando ${STATION_LABELS[station]}...`, () => setActiveArea(station));
      return;
    }
    if (station === 'dancefloor') {
      handleDancePet();
      return;
    }
    runWithLoading(`Abriendo ${STATION_LABELS[station]}...`, () => setModal(station), 220, 180);
  };

  const handleCompleteQuizArena = (starsEarned: number, gemsEarned: number, score: number) => {
    const safeStars = clampInt(starsEarned, 0, 500, 20);
    const safeGems = clampInt(gemsEarned, 0, 500, 8);
    const safeXp = clampInt(score * 15 + 25, 0, 500, 25);
    setProgress((prev) => {
      const nextXp = prev.xp + safeXp;
      const levelsGained = Math.floor(nextXp / 100);
      const remXp = nextXp % 100;
      return {
        ...prev,
        stars: Math.min(999999, prev.stars + safeStars),
        gems: Math.min(999999, prev.gems + safeGems),
        xp: remXp,
        level: Math.min(999, prev.level + levelsGained),
        lessonsCompletedToday: prev.lessonsCompletedToday + 1,
        totalLessonsCompleted: prev.totalLessonsCompleted + 1,
        petNeeds: {
          happiness: Math.min(100, prev.petNeeds.happiness + 15),
          energy: Math.min(100, prev.petNeeds.energy + 6),
          hunger: Math.max(20, prev.petNeeds.hunger - 4),
        },
      };
    });
    triggerReaction(
      'excited',
      `¡Ganaste el Estadio Cueva Quiz (${score}/5)! +${safeStars} ⭐ y +${safeGems} 💎`
    );
  };

  const handleCompleteParkour = (starsEarned: number, gemsEarned: number) => {
    const safeStars = clampInt(starsEarned, 0, 500, 45);
    const safeGems = clampInt(gemsEarned, 0, 500, 16);
    setProgress((prev) => {
      const nextXp = prev.xp + 75;
      const levelsGained = Math.floor(nextXp / 100);
      const remXp = nextXp % 100;
      if (levelsGained > 0) {
        window.setTimeout(() => soundEngine.playUnlock(), 600);
      }
      return {
        ...prev,
        stars: Math.min(999999, prev.stars + safeStars),
        gems: Math.min(999999, prev.gems + safeGems),
        xp: remXp,
        level: Math.min(999, prev.level + levelsGained),
        lessonsCompletedToday: prev.lessonsCompletedToday + 1,
        totalLessonsCompleted: prev.totalLessonsCompleted + 1,
        petNeeds: {
          happiness: Math.min(100, prev.petNeeds.happiness + 20),
          energy: Math.min(100, prev.petNeeds.energy + 8),
          hunger: Math.max(20, prev.petNeeds.hunger - 5),
        },
      };
    });
    triggerReaction(
      'excited',
      `¡META! ¡Superaste las 30 islas flotantes y volaste al parque! +${safeStars} ⭐ y +${safeGems} 💎`
    );
  };

  const handleCompletePaintArena = (starsEarned: number, gemsEarned: number, won: boolean) => {
    const safeRewards = sanitizePaintMatchRewards(starsEarned, gemsEarned);
    setProgress((prev) => {
      const nextXp = prev.xp + (won ? 55 : 25);
      const levelsGained = Math.floor(nextXp / 100);
      const remXp = nextXp % 100;
      if (levelsGained > 0) {
        window.setTimeout(() => soundEngine.playUnlock(), 650);
      }
      return {
        ...prev,
        stars: Math.min(999999, prev.stars + safeRewards.stars),
        gems: Math.min(999999, prev.gems + safeRewards.gems),
        xp: remXp,
        level: Math.min(999, prev.level + levelsGained),
        lessonsCompletedToday: prev.lessonsCompletedToday + 1,
        totalLessonsCompleted: prev.totalLessonsCompleted + 1,
        petNeeds: {
          happiness: Math.min(100, prev.petNeeds.happiness + 16),
          energy: Math.min(100, prev.petNeeds.energy + 6),
          hunger: Math.max(20, prev.petNeeds.hunger - 4),
        },
      };
    });
    triggerReaction(
      won ? 'arm_cheer' : 'happy',
      won
        ? `¡Victoria en Guerra de Pintura! +${safeRewards.stars} ⭐ y +${safeRewards.gems} 💎`
        : `¡Buena partida de Pintura! +${safeRewards.stars} ⭐ y +${safeRewards.gems} 💎`
    );
  };

  const rootClasses = [
    progress.accessibility.dyslexiaMode ? 'dyslexia-mode' : '',
    progress.accessibility.highContrast ? 'high-contrast-mode' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const allDiffs: Difficulty[] = ['easy', 'medium', 'hard'];

  const renderMiniGame = () => {
    if (activeArea === 'math') {
      return (
        <MathInequalitiesGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.devMode ? allDiffs : progress.unlockedDifficulties.math}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'math', diff)}
          onBack={() => runWithLoading('Volviendo al parque...', () => setActiveArea('world'))}
        />
      );
    }
    if (activeArea === 'english') {
      return (
        <EnglishAdventureGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.devMode ? allDiffs : progress.unlockedDifficulties.english}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'english', diff)}
          onBack={() => runWithLoading('Volviendo al parque...', () => setActiveArea('world'))}
        />
      );
    }
    if (activeArea === 'planets') {
      return (
        <Planets3DGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.devMode ? allDiffs : progress.unlockedDifficulties.planets}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'planets', diff)}
          onBack={() => runWithLoading('Volviendo al parque...', () => setActiveArea('world'))}
        />
      );
    }
    if (activeArea === 'body') {
      return (
        <HumanBodyGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.devMode ? allDiffs : progress.unlockedDifficulties.body}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'body', diff)}
          onBack={() => runWithLoading('Volviendo al parque...', () => setActiveArea('world'))}
        />
      );
    }
    if (activeArea === 'studio') {
      return (
        <CreativeStudioGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          artworks={progress.artworks}
          onSaveArtwork={(title, dataUrl) => {
            if (!dataUrl.startsWith('data:image/')) return;
            const titleCheck = validateArtworkTitle(title);
            const safeTitle = titleCheck.valid ? titleCheck.sanitized : 'Obra de Arte';
            setProgress((prev) => ({
              ...prev,
              stars: Math.min(999999, prev.stars + 15),
              gems: Math.min(999999, prev.gems + 6),
              xp: prev.xp + 25,
              lessonsCompletedToday: prev.lessonsCompletedToday + 1,
              totalLessonsCompleted: prev.totalLessonsCompleted + 1,
              artworks: [
                {
                  id: `${Date.now()}`,
                  title: safeTitle,
                  dataUrl,
                  createdAt: new Date().toISOString(),
                },
                ...prev.artworks,
              ].slice(0, 12),
            }));
          }}
          onEarnAcademyBonus={(starsEarned, gemsEarned) => {
            setProgress((prev) => ({
              ...prev,
              stars: Math.min(999999, prev.stars + clampInt(starsEarned, 0, 200, 0)),
              gems: Math.min(999999, prev.gems + clampInt(gemsEarned, 0, 200, 0)),
              xp: prev.xp + 30,
            }));
          }}
          onBack={() => runWithLoading('Volviendo al parque...', () => setActiveArea('world'))}
        />
      );
    }
    if (activeArea === 'minesweeper') {
      return (
        <MinesweeperGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.devMode ? allDiffs : progress.unlockedDifficulties.minesweeper}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'minesweeper', diff)}
          onBack={(explodedInPark) => {
            runWithLoading('Volviendo al parque...', () => {
              setActiveArea('world');
              if (explodedInPark) {
                mineBlastLaunchRef.current = true;
                triggerReaction(
                  'exploded',
                  `¡KABUUUM! 💥 ¡${progress.customization.name} salió volando por todo el parque!`
                );
              }
            });
          }}
        />
      );
    }
    return null;
  };

  const controlPalette = {
    sky: {
      sprint: 'from-sky-400 via-sky-500 to-blue-600 border-blue-900',
      emote: 'from-fuchsia-400 via-purple-500 to-indigo-600 border-purple-900',
      jump: 'from-amber-300 via-amber-400 to-orange-500 border-amber-800',
    },
    emerald: {
      sprint: 'from-teal-400 via-emerald-500 to-green-600 border-emerald-900',
      emote: 'from-cyan-400 via-teal-500 to-emerald-600 border-teal-900',
      jump: 'from-lime-300 via-emerald-400 to-green-600 border-green-900',
    },
    purple: {
      sprint: 'from-violet-400 via-purple-500 to-indigo-600 border-indigo-900',
      emote: 'from-pink-400 via-fuchsia-500 to-purple-600 border-purple-900',
      jump: 'from-fuchsia-300 via-purple-400 to-violet-600 border-purple-900',
    },
    amber: {
      sprint: 'from-amber-400 via-orange-500 to-amber-600 border-amber-900',
      emote: 'from-rose-400 via-orange-500 to-amber-600 border-orange-900',
      jump: 'from-yellow-300 via-amber-400 to-orange-500 border-amber-800',
    },
    rose: {
      sprint: 'from-rose-400 via-pink-500 to-rose-600 border-rose-900',
      emote: 'from-fuchsia-400 via-rose-500 to-pink-600 border-rose-900',
      jump: 'from-pink-300 via-rose-400 to-red-500 border-rose-900',
    },
  }[progress.controlSettings.colorTheme] ?? {
    sprint: 'from-sky-400 via-sky-500 to-blue-600 border-blue-900',
    emote: 'from-fuchsia-400 via-purple-500 to-indigo-600 border-purple-900',
    jump: 'from-amber-300 via-amber-400 to-orange-500 border-amber-800',
  };
  const isRightHandStick = progress.controlSettings.handedness === 'right-stick';

  return (
    <div className={rootClasses}>
      {showStartMenu ? (
        <StartMenu
          playerName={progress.customization.name}
          onChangeName={(nextName) =>
            setProgress((prev) => ({
              ...prev,
              customization: { ...prev.customization, name: nextName },
            }))
          }
          onPlay={() => {
            setShowAudioPanel(false);
            setProgress((prev) => ({
              ...prev,
              customization: {
                ...prev.customization,
                name: prev.customization.name.trim() || 'Kibo',
              },
            }));
            runWithLoading(
              'Entrando al parque...',
              () => {
                try {
                  sessionStorage.setItem('kibo_started_session', '1');
                } catch {
                  // Ignore storage errors
                }
                setEntranceTrigger((c) => c + 1);
                setShowStartMenu(false);
              },
              280,
              320
            );
          }}
          onOpenOptions={() => setShowAudioPanel((v) => !v)}
        />
      ) : activeArea !== 'world' ? (
        renderMiniGame()
      ) : (
        <div className="relative w-screen h-[100dvh] overflow-hidden bg-sky-200">
          {/* Unobstructed Full-Viewport 3D Park */}
          <WorldScene
            customization={progress.customization}
            reaction={petReaction}
            reactionTrigger={reactionTrigger}
            calmMotion={progress.accessibility.calmMotion}
            cameraSensitivity={progress.cameraSensitivity}
            playEntranceTrigger={entranceTrigger}
            onCinematicActiveChange={setIsCinematicHidden}
            multiplayerBridgeRef={mpBridgeRef}
            onRequestExitToMenu={() => {
              runWithLoading('Volviendo al menú...', () => {
                try {
                  sessionStorage.setItem('kibo_started_session', '0');
                } catch {
                  // Ignore storage errors
                }
                setShowAudioPanel(false);
                setModal(null);
                setActiveArea('world');
                setShowStartMenu(true);
              });
            }}
            onRealmTransition={(phase, label) => {
              if (phase === 'start') {
                setLoadingState({ visible: true, label: label ?? 'Cargando...' });
              } else {
                setLoadingState((prev) => ({ ...prev, visible: false }));
              }
            }}
            joystickInputRef={joystickInputRef}
            jumpTriggerRef={jumpTriggerRef}
            sprintRef={sprintRef}
            emoteTriggerRef={emoteTriggerRef}
            mineBlastLaunchRef={mineBlastLaunchRef}
            swingToggleRef={swingToggleRef}
            arenaCommandRef={arenaCommandRef}
            parkourCommandRef={parkourCommandRef}
            paintArenaCommandRef={paintArenaCommandRef}
            onSelectStation={handleSelectStation}
            onPetTap={handlePetTapInWorld}
            onCollectWorldStar={handleCollectWorldStar}
            onCollectWorldGem={handleCollectWorldGem}
            onTrampolineGem={handleTrampolineGem}
            onNearbyStationChange={setNearbyStation}
            onSwingStateChange={setSwingState}
            onQuizArenaStateChange={setQuizArenaState}
            onCompleteQuizArena={handleCompleteQuizArena}
            onQuizVoicePrompt={(text) => {
              if (progress.accessibility.autoVoice) {
                speakText(text, 'es-ES', progress.muted);
              }
            }}
            onParkourStateChange={setParkourState}
            onCompleteParkour={handleCompleteParkour}
            onParkourVoicePrompt={(text) => {
              if (progress.accessibility.autoVoice) {
                speakText(text, 'es-ES', progress.muted);
              }
            }}
            onPaintArenaStateChange={setPaintArenaState}
            onCompletePaintArena={handleCompletePaintArena}
          />

          {/* Minimal Corner Status Badge + Mute Toggle (hidden during cinematics) */}
          {!isCinematicHidden && (
            <div className="absolute top-3 left-3 right-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
              <div className="pointer-events-auto bg-white/95 border-2 border-b-[4px] border-sky-400 rounded-2xl px-3 py-1.5 shadow-lg flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-sky-400 to-indigo-500 border-2 border-indigo-700 flex items-center justify-center text-white">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900 leading-none">
                      {progress.customization.name} · Nv.{progress.level}
                    </span>
                    {progress.devMode && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-300 text-amber-950 text-[10px] font-black leading-none">
                        🛠️ DEV
                      </span>
                    )}
                    <div className="w-12 h-2 rounded-full bg-sky-100 border border-sky-200 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all"
                        style={{ width: `${Math.min(100, progress.xp)}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-1 flex items-center gap-2.5 text-xs font-extrabold">
                    <span className="inline-flex items-center gap-1 text-amber-800 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {progress.stars}
                    </span>
                    <span className="inline-flex items-center gap-1 text-cyan-700 tabular-nums">
                      <Gem className="w-3.5 h-3.5 text-cyan-500" />
                      {progress.gems}
                    </span>
                    <span className="inline-flex items-center gap-1 text-rose-600 tabular-nums">
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                      {progress.petNeeds.happiness}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="pointer-events-auto relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setModal('multiplayer');
                  }}
                  aria-label="Abrir modo multijugador"
                  className={`h-11 px-3 rounded-2xl border-2 border-b-[4px] shadow-lg flex items-center gap-1.5 cursor-pointer active:translate-y-[2px] font-black text-xs sm:text-sm ${
                    mpStatus === 'connected'
                      ? 'bg-emerald-500 border-emerald-800 text-white'
                      : 'bg-white/95 border-cyan-400 text-cyan-700'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {mpStatus === 'connected' ? `En línea (${1 + mpPlayers.length})` : 'Multijugador'}
                  </span>
                  {mpStatus === 'connected' && (
                    <span className="sm:hidden tabular-nums">{1 + mpPlayers.length}</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setShowAudioPanel((v) => !v);
                  }}
                  aria-label="Ajustar volumen de música y efectos"
                  aria-expanded={showAudioPanel}
                  className={`w-11 h-11 rounded-2xl bg-white/95 border-2 border-b-[4px] shadow-lg flex items-center justify-center cursor-pointer active:translate-y-[2px] ${
                    showAudioPanel ? 'border-indigo-500 text-indigo-600' : 'border-sky-300 text-sky-700'
                  }`}
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setProgress((p) => ({ ...p, muted: !p.muted }));
                  }}
                  aria-label={progress.muted ? 'Activar sonido' : 'Silenciar'}
                  className="w-11 h-11 rounded-2xl bg-white/95 border-2 border-b-[4px] border-sky-300 shadow-lg flex items-center justify-center cursor-pointer active:translate-y-[2px]"
                >
                  {progress.muted ? (
                    <VolumeX className="w-5 h-5 text-rose-500" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-emerald-600" />
                  )}
                </button>
              </div>
            </div>
          )}

          {mpChatToast && !isCinematicHidden && modal !== 'multiplayer' && (
            <div className="fixed top-16 right-3 z-25 pointer-events-none max-w-xs">
              <div className="bg-slate-900/90 text-white border-2 border-cyan-400 rounded-2xl px-3.5 py-2 shadow-xl text-xs font-bold">
                <span className="font-black text-cyan-300">{mpChatToast.sender}: </span>
                <span>{mpChatToast.text}</span>
              </div>
            </div>
          )}

          {/* Center-Top Speech Bubble / Paint Arena / Quiz Arena / Parkour 30 HUD */}
          {paintArenaState.inArena ? (
            <>
              {/* Clean Spliptoon Lobby Menu (Mode 1v1/2v2/3v3 + 2 Maps + Quick Character Switcher) */}
              {paintArenaState.phase === 'lobby' && (
                <div className="fixed inset-0 z-30 flex flex-col items-center justify-center p-3 sm:p-4 bg-slate-950/60 overflow-y-auto">
                  <div className="mb-2.5 sm:mb-3 shrink-0">
                    <img
                      src={logoSpliptoonPaintImg}
                      alt="Spliptoon"
                      referrerPolicy="no-referrer"
                      className="w-52 sm:w-64 h-24 sm:h-28 object-cover rounded-3xl border-4 border-white shadow-[0_12px_28px_rgba(0,0,0,0.5)]"
                    />
                  </div>

                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="bg-white/95 border-4 border-b-[8px] border-cyan-400 rounded-3xl p-4 sm:p-5 max-w-lg w-full max-h-[76dvh] overflow-y-auto shadow-2xl flex flex-col gap-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-700">
                        Pinta lo que puedas, el de mayor porcentaje gana
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setModal('multiplayer');
                        }}
                        className={`shrink-0 px-2.5 py-1 rounded-xl border-2 text-xs font-black flex items-center gap-1 cursor-pointer ${
                          mpStatus === 'connected'
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                            : 'bg-cyan-50 border-cyan-300 text-cyan-800'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        {mpStatus === 'connected' ? `${1 + mpPlayers.length} en sala` : 'Invitar'}
                      </button>
                    </div>

                    {/* Mode Selector: 1v1, 2v2, 3v3 */}
                    <div>
                      <div className="text-xs font-black text-slate-700 uppercase tracking-wide mb-1.5">
                        Modo de Juego
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: '1v1', title: '1 vs 1', desc: 'Duelo directo' },
                            { id: '2v2', title: '2 vs 2', desc: 'En parejas' },
                            { id: '3v3', title: '3 vs 3', desc: 'Batalla total' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              const validMode = validatePaintArenaMode(m.id);
                              soundEngine.playUiClick();
                              setSelectedPaintMode(validMode);
                              paintArenaCommandRef.current = {
                                type: 'set_config',
                                mode: validMode,
                                mapId: selectedPaintMap,
                              };
                            }}
                            className={`p-2.5 rounded-2xl border-2 border-b-[4px] text-center cursor-pointer transition-all ${
                              selectedPaintMode === m.id
                                ? 'bg-cyan-50 border-cyan-500 ring-2 ring-cyan-300'
                                : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="font-black text-sm sm:text-base text-slate-900">
                              {m.title}
                            </div>
                            <div className="text-[11px] font-bold text-slate-500">{m.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Map Selector: Only Map Names (Skate Peak & Salmon Run) */}
                    <div>
                      <div className="text-xs font-black text-slate-700 uppercase tracking-wide mb-1.5">
                        Mapas en Rotación
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(['skate_peak', 'salmon_run'] as const).map((mapId) => {
                          const meta = PAINT_MAP_META[mapId];
                          const isSelected = selectedPaintMap === mapId;
                          return (
                            <button
                              key={mapId}
                              type="button"
                              onClick={() => {
                                const validMap = validatePaintMapId(mapId);
                                soundEngine.playUiClick();
                                setSelectedPaintMap(validMap);
                                paintArenaCommandRef.current = {
                                  type: 'set_config',
                                  mode: selectedPaintMode,
                                  mapId: validMap,
                                };
                              }}
                              className={`p-3.5 rounded-2xl border-2 border-b-[4px] text-center cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-gradient-to-b from-cyan-50 to-sky-100 border-cyan-500 ring-2 ring-cyan-300'
                                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <div className="font-black text-sm sm:text-base text-slate-900">
                                {meta.label}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Character & Clothing Switcher */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-black text-slate-700 uppercase tracking-wide">
                          Tu Personaje
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            setModal('customize');
                          }}
                          className="text-xs font-black text-indigo-600 hover:text-indigo-700 underline cursor-pointer"
                        >
                          Ropa y Estilo
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: 'lumi', label: 'Lumi', emoji: '🦜' },
                            { id: 'dog', label: 'Perrito', emoji: '🐶' },
                            { id: 'sheep', label: 'Ovejita', emoji: '🐑' },
                            { id: 'neko', label: 'Neko', emoji: '🐱' },
                          ] as { id: PetSpeciesId; label: string; emoji: string }[]
                        ).map((sp) => {
                          const unlocked =
                            progress.devMode ||
                            sp.id !== 'neko' ||
                            progress.unlockedItems.includes('species:neko');
                          const active = progress.customization.species === sp.id;
                          return (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => {
                                soundEngine.playUiClick();
                                if (!unlocked) {
                                  setModal('shop');
                                  return;
                                }
                                setProgress((prev) => ({
                                  ...prev,
                                  customization: { ...prev.customization, species: sp.id },
                                }));
                              }}
                              className={`py-2 px-1.5 rounded-xl border-2 text-center cursor-pointer transition-all ${
                                active
                                  ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-200'
                                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <div className="text-base leading-none">{sp.emoji}</div>
                              <div className="mt-1 text-[11px] font-black text-slate-800 truncate">
                                {unlocked ? sp.label : '🔒 Neko'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-stretch gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick();
                          paintArenaCommandRef.current = {
                            type: 'start',
                            mode: validatePaintArenaMode(selectedPaintMode),
                            mapId: validatePaintMapId(selectedPaintMap),
                          };
                        }}
                        className="flex-1 py-3 px-6 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-105 border-3 border-b-[6px] border-emerald-900 active:translate-y-[2px] text-white font-black text-lg tracking-wide shadow-lg cursor-pointer transition-all"
                      >
                        Jugar
                      </button>

                      {/* Clean Exit Button: Open Door + Exit Arrow SVG ONLY */}
                      <button
                        type="button"
                        aria-label="Volver al parque"
                        onClick={() => {
                          soundEngine.playUiClick();
                          paintArenaCommandRef.current = { type: 'exit' };
                        }}
                        className="w-16 shrink-0 rounded-2xl bg-rose-500 hover:bg-rose-400 border-3 border-b-[6px] border-rose-900 active:translate-y-[2px] text-white flex items-center justify-center shadow-lg cursor-pointer transition-all"
                      >
                        <svg
                          viewBox="0 0 48 48"
                          className="w-8 h-8"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M10 40V10a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v7"
                            stroke="#FFFFFF"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M32 31v9"
                            stroke="#FFFFFF"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M10 10l12 3.5v26L10 38V10Z"
                            fill="rgba(255,255,255,0.28)"
                            stroke="#FFFFFF"
                            strokeWidth="3.2"
                            strokeLinejoin="round"
                          />
                          <circle cx="19" cy="25" r="1.6" fill="#FFFFFF" />
                          <path
                            d="M27 24h14M36 18l6 6-6 6"
                            stroke="#FFFFFF"
                            strokeWidth="3.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Map Roulette Modal */}
              {paintArenaState.phase === 'roulette' && (
                <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/65">
                  <div className="bg-white/95 border-4 border-b-[8px] border-cyan-400 rounded-3xl p-6 max-w-md w-full shadow-2xl text-center flex flex-col gap-4">
                    <div className="text-xs font-black uppercase tracking-widest text-cyan-600">
                      Ruleta de Escenario
                    </div>
                    <h2 className="font-gaming text-2xl sm:text-3xl font-black text-slate-900">
                      ¿Dónde jugamos?
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                      {(['skate_peak', 'salmon_run'] as const).map((mapId) => {
                        const isLit = rouletteMapHighlight === mapId;
                        const meta = PAINT_MAP_META[mapId];
                        return (
                          <div
                            key={mapId}
                            className={`p-4 rounded-2xl border-3 transition-all duration-100 ${
                              isLit
                                ? `bg-gradient-to-b ${meta.accent} text-white border-slate-900 scale-105 shadow-xl`
                                : 'bg-slate-100 text-slate-500 border-slate-300 opacity-75'
                            }`}
                          >
                            <div className="font-black text-lg">{meta.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Flyover Clean Stage Tag */}
              {paintArenaState.phase === 'flyover' && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                  <div className="px-6 py-2.5 rounded-2xl bg-slate-950/75 border-2 border-cyan-400 text-white shadow-2xl text-center">
                    <div className="font-gaming text-xl sm:text-2xl tracking-wider uppercase">
                      {PAINT_MAP_META[paintArenaState.mapId].label}
                    </div>
                  </div>
                </div>
              )}

              {/* 5-Second Countdown + Weapon Roulette Overlay */}
              {paintArenaState.phase === 'countdown' && (
                <div className="fixed inset-x-0 top-16 sm:top-8 z-30 flex flex-col items-center gap-3 px-4 pointer-events-none">
                  <div className="px-7 py-2 rounded-3xl bg-slate-950/85 border-3 border-amber-400 shadow-2xl text-center">
                    <div className="font-gaming text-4xl sm:text-5xl font-black text-amber-300 tabular-nums leading-none">
                      {Math.max(1, paintArenaState.countdownLeft)}
                    </div>
                  </div>

                  <div className="bg-white/95 border-3 border-b-[6px] border-cyan-400 rounded-3xl p-3.5 sm:p-4 max-w-md w-full shadow-2xl">
                    <div className="text-[11px] font-black uppercase tracking-wider text-center text-slate-500 mb-2">
                      {weaponRouletteDisplay.spinning ? 'Ruleta de Armas...' : '¡Armas Asignadas!'}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-center">
                      <div className="p-2.5 rounded-2xl bg-cyan-50 border-2 border-cyan-400">
                        <div className="text-[11px] font-black text-cyan-800 uppercase">
                          Tu Equipo
                        </div>
                        <div className="mt-1 text-2xl leading-none">
                          {
                            PAINT_WEAPON_META[
                              weaponRouletteDisplay.spinning
                                ? weaponRouletteDisplay.teamA
                                : paintArenaState.teamAWeapon
                            ].badge
                          }
                        </div>
                        <div className="mt-1 font-black text-sm text-slate-900">
                          {
                            PAINT_WEAPON_META[
                              weaponRouletteDisplay.spinning
                                ? weaponRouletteDisplay.teamA
                                : paintArenaState.teamAWeapon
                            ].label
                          }
                        </div>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-pink-50 border-2 border-pink-400">
                        <div className="text-[11px] font-black text-pink-800 uppercase">
                          Equipo Rival
                        </div>
                        <div className="mt-1 text-2xl leading-none">
                          {
                            PAINT_WEAPON_META[
                              weaponRouletteDisplay.spinning
                                ? weaponRouletteDisplay.teamB
                                : paintArenaState.teamBWeapon
                            ].badge
                          }
                        </div>
                        <div className="mt-1 font-black text-sm text-slate-900">
                          {
                            PAINT_WEAPON_META[
                              weaponRouletteDisplay.spinning
                                ? weaponRouletteDisplay.teamB
                                : paintArenaState.teamBWeapon
                            ].label
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Paint Arena Top HUD during Gameplay */}
              {paintArenaState.phase === 'playing' && (
                <div className="absolute top-18 sm:top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none w-[94vw] max-w-xl">
                  <div className="pointer-events-auto w-full bg-white/95 border-3 border-b-[5px] border-cyan-400 rounded-3xl px-3.5 py-2 shadow-xl flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-cyan-500 text-white text-xs font-black tabular-nums">
                          {PAINT_WEAPON_META[paintArenaState.teamAWeapon].badge}{' '}
                          {paintArenaState.teamAPct.toFixed(1)}%
                        </span>
                        <span className="text-xs font-black text-slate-400">VS</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-pink-500 text-white text-xs font-black tabular-nums">
                          {PAINT_WEAPON_META[paintArenaState.teamBWeapon].badge}{' '}
                          {paintArenaState.teamBPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black">
                          {PAINT_MAP_META[paintArenaState.mapId].label}
                        </span>
                        <span
                          className={`px-3 py-0.5 rounded-full text-xs sm:text-sm font-black tabular-nums ${
                            paintArenaState.timeLeft <= 10
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'bg-amber-400 text-amber-950'
                          }`}
                        >
                          ⏱ {paintArenaState.timeLeft}s
                        </span>
                        <button
                          type="button"
                          aria-label="Volver al parque"
                          onClick={() => {
                            soundEngine.playUiClick();
                            paintArenaCommandRef.current = { type: 'exit' };
                          }}
                          className="p-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-700 cursor-pointer flex items-center justify-center"
                        >
                          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                            <path
                              d="M5 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v3m0 8v4M5 4l6 2v14l-6-1V4Zm9 8h7m-3-3 3 3-3 3"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Visual Paint Coverage Comparison Bar */}
                    <div className="w-full h-3.5 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-cyan-500 transition-all duration-150"
                        style={{ width: `${Math.min(100, paintArenaState.teamAPct)}%` }}
                      />
                      <div className="flex-1" />
                      <div
                        className="h-full bg-gradient-to-l from-pink-500 to-rose-400 transition-all duration-150"
                        style={{ width: `${Math.min(100, paintArenaState.teamBPct)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {paintArenaState.mushroomBoostLeft > 0 && (
                      <div className="bg-amber-300 border-2 border-amber-700 rounded-2xl px-3 py-1 shadow-md text-xs font-black text-amber-950">
                        🍄 ¡Súper Pintura! {paintArenaState.mushroomBoostLeft}s
                      </div>
                    )}
                    {paintArenaState.playerFallen && (
                      <div className="bg-rose-500 border-2 border-rose-900 rounded-2xl px-3 py-1 shadow-md text-xs font-black text-white">
                        💫 ¡Te empujaron al suelo!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Paint Arena End Results Card */}
              {paintArenaState.phase === 'ended' && (
                <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-900/45">
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="bg-white/95 border-4 border-b-[8px] border-amber-400 rounded-3xl p-5 sm:p-6 max-w-sm w-full shadow-2xl text-center flex flex-col items-center gap-3"
                  >
                    <div className="text-5xl">
                      {paintArenaState.winner === 'teamA'
                        ? '🏆'
                        : paintArenaState.winner === 'draw'
                        ? '🤝'
                        : '🎨'}
                    </div>
                    <h2 className="text-2xl font-black text-slate-900">
                      {paintArenaState.winner === 'teamA'
                        ? '¡VICTORIA DE PINTURA!'
                        : paintArenaState.winner === 'draw'
                        ? '¡EMPATE INCREÍBLE!'
                        : '¡BUEN INTENTO!'}
                    </h2>
                    <div className="w-full grid grid-cols-2 gap-2 text-sm font-black">
                      <div className="p-2.5 rounded-2xl bg-cyan-50 border-2 border-cyan-300 text-cyan-800">
                        Tu Equipo
                        <div className="text-xl tabular-nums">
                          {paintArenaState.teamAPct.toFixed(1)}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded-2xl bg-pink-50 border-2 border-pink-300 text-pink-800">
                        Equipo Rival
                        <div className="text-xl tabular-nums">
                          {paintArenaState.teamBPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-center gap-3 text-sm font-black">
                      <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800">
                        +{paintArenaState.starsEarned} ⭐
                      </span>
                      <span className="px-3 py-1 rounded-full bg-cyan-100 text-cyan-800">
                        +{paintArenaState.gemsEarned} 💎
                      </span>
                    </div>
                    <div className="flex flex-col w-full gap-2 mt-1">
                      <ToyButton
                        color="emerald"
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          paintArenaCommandRef.current = {
                            type: 'start',
                            mode: validatePaintArenaMode(selectedPaintMode),
                            mapId: validatePaintMapId(selectedPaintMap),
                          };
                        }}
                      >
                        🔄 Jugar Otra Vez
                      </ToyButton>
                      <ToyButton
                        color="amber"
                        size="md"
                        className="w-full"
                        onClick={() => {
                          paintArenaCommandRef.current = { type: 'back_to_lobby' };
                        }}
                      >
                        🖌️ Cambiar Mapa / Modo
                      </ToyButton>
                      <ToyButton
                        color="sky"
                        size="md"
                        className="w-full"
                        onClick={() => {
                          paintArenaCommandRef.current = { type: 'exit' };
                        }}
                      >
                        🌳 Volver al Parque
                      </ToyButton>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : parkourState.inParkour ? (
            <>
              <div className="absolute top-18 sm:top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none w-[92vw] max-w-xl">
                <div className="pointer-events-auto w-full bg-white/95 border-3 border-b-[5px] border-rose-400 rounded-3xl px-4 py-2 shadow-xl flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-black">
                      ⚡ PARKOUR
                    </span>
                    <span className="font-black text-sm text-slate-900 tabular-nums">
                      Obstáculo {parkourState.currentObstacle} / {parkourState.totalObstacles}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        parkourCommandRef.current = { type: 'restart' };
                      }}
                      className="px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer"
                    >
                      🔄 Reiniciar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick();
                        parkourCommandRef.current = { type: 'exit' };
                      }}
                      className="px-2.5 py-1 rounded-xl bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-800 text-xs font-extrabold cursor-pointer"
                    >
                      🌳 Parque
                    </button>
                  </div>
                </div>

                {parkourState.feedback && (
                  <div className="bg-white/95 border-2 border-indigo-400 rounded-2xl px-4 py-1.5 shadow-md text-xs sm:text-sm font-black text-indigo-800">
                    {parkourState.feedback}
                  </div>
                )}
              </div>

              {/* Every-5-Obstacles Pause Question Modal */}
              {parkourState.activeQuestion && (
                <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45">
                  <div className="bg-white/95 border-4 border-b-[8px] border-indigo-500 rounded-3xl p-4 sm:p-5 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl flex flex-col gap-3 text-center">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <span className="px-3 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black">
                        {parkourState.activeQuestion.category}
                      </span>
                      <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
                        Control · Obstáculo {parkourState.currentObstacle}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-xl font-black text-slate-900 leading-snug break-words">
                      {parkourState.activeQuestion.prompt}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {parkourState.activeQuestion.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            soundEngine.playUiClick();
                            parkourCommandRef.current = { type: 'answer', optionIndex: idx };
                          }}
                          className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-sky-50 hover:bg-sky-100 active:scale-95 border-2 border-b-[4px] border-sky-400 text-slate-900 font-black text-sm sm:text-base break-words cursor-pointer transition-transform"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs font-bold text-slate-500">
                      Si fallas, caerás hacia atrás al obstáculo anterior.
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : !quizArenaState.inArena ? (
            !isCinematicHidden && (
              <div className="absolute top-18 sm:top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none max-w-[86vw]">
                <div className="bg-white/95 border-2 border-b-4 border-sky-300 rounded-2xl px-4 py-1.5 shadow-md text-center">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-800">{petBubble}</p>
                </div>

                {(swingState.near || swingState.riding) && (
                  <div className="pointer-events-auto">
                    <ToyButton
                      color={swingState.riding ? 'rose' : 'amber'}
                      size="lg"
                      onClick={() => {
                        swingToggleRef.current = true;
                      }}
                    >
                      <Sparkles className="w-5 h-5" />
                      {swingState.riding ? '¡Saltar del Columpio!' : 'Subirse al Columpio 🎠'}
                    </ToyButton>
                  </div>
                )}

                {nearbyStation && nearbyStation !== 'world' && !swingState.riding && (
                  <div className="pointer-events-auto">
                    <ToyButton
                      color="emerald"
                      size="lg"
                      onClick={() => handleSelectStation(nearbyStation)}
                    >
                      <Sparkles className="w-5 h-5" />
                      Entrar a {STATION_LABELS[nearbyStation]}
                    </ToyButton>
                  </div>
                )}
              </div>
            )
          ) : (
            <>
              {/* Compact Non-Obstructive Top Quiz Bar during gameplay & lobby */}
              <div className="absolute top-18 sm:top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none w-[92vw] max-w-xl">
                {quizArenaState.phase === 'idle' && (
                  <div className="pointer-events-auto bg-white/95 border-3 border-b-[6px] border-fuchsia-400 rounded-3xl px-5 py-3.5 shadow-2xl text-center flex flex-col items-center gap-2.5">
                    <div className="text-sm sm:text-base font-black text-fuchsia-700">
                      🌈 ESTADIO CUEVA QUIZ 🏆
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-slate-700 leading-snug">
                      Lee la pregunta en la pantalla gigante y párate en la losa correcta antes de que las demás caigan al agua.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <ToyButton
                        color="emerald"
                        size="md"
                        onClick={() => {
                          arenaCommandRef.current = 'start';
                        }}
                      >
                        ¡Empezar Reto!
                      </ToyButton>
                      <ToyButton
                        color="rose"
                        size="sm"
                        onClick={() => {
                          arenaCommandRef.current = 'exit';
                        }}
                      >
                        Salir al Parque
                      </ToyButton>
                    </div>
                  </div>
                )}

                {(quizArenaState.phase === 'countdown' || quizArenaState.phase === 'reveal') && (
                  <div className="pointer-events-auto w-full bg-white/95 border-3 border-b-[5px] border-purple-400 rounded-3xl px-3.5 py-2.5 shadow-xl">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-800 text-[11px] font-black">
                          {quizArenaState.category}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black tabular-nums">
                          Ronda {quizArenaState.round}/{quizArenaState.totalRounds}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black tabular-nums">
                          ✓ {quizArenaState.score}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {quizArenaState.phase === 'countdown' ? (
                          <span
                            className={`px-3 py-0.5 rounded-full text-sm font-black tabular-nums ${
                              quizArenaState.timeLeft <= 3
                                ? 'bg-rose-500 text-white animate-pulse'
                                : 'bg-amber-400 text-amber-950'
                            }`}
                          >
                            ⏱ {quizArenaState.timeLeft}s
                          </span>
                        ) : (
                          <span
                            className={`px-3 py-0.5 rounded-full text-xs font-black ${
                              quizArenaState.wasCorrect
                                ? 'bg-emerald-500 text-white'
                                : 'bg-rose-500 text-white'
                            }`}
                          >
                            {quizArenaState.wasCorrect ? '¡CORRECTO! 🎉' : '¡UPS! ❌'}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-center text-sm sm:text-base font-black text-slate-900 leading-tight">
                      <span className="mr-1.5">{quizArenaState.icon}</span>
                      {quizArenaState.prompt}
                    </p>
                  </div>
                )}
              </div>

              {/* Lose / Water Splash Modal */}
              {quizArenaState.phase === 'lost_water' && (
                <div className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
                  <div className="pointer-events-auto bg-white/95 border-4 border-b-[8px] border-sky-400 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center flex flex-col items-center gap-3">
                    <div className="text-5xl">💦</div>
                    <h2 className="text-2xl font-black text-sky-700">¡SPLASH!</h2>
                    <p className="text-sm font-bold text-slate-700">
                      ¡Esa losa desapareció y caíste al charco de agua! Lograste{' '}
                      <span className="font-black text-indigo-600">{quizArenaState.score}</span>{' '}
                      aciertos.
                    </p>
                    <div className="flex flex-col w-full gap-2 mt-1">
                      <ToyButton
                        color="emerald"
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          arenaCommandRef.current = 'retry';
                        }}
                      >
                        🔄 Intentar de Nuevo
                      </ToyButton>
                      <ToyButton
                        color="rose"
                        size="md"
                        className="w-full"
                        onClick={() => {
                          arenaCommandRef.current = 'exit';
                        }}
                      >
                        🌳 Volver al Parque
                      </ToyButton>
                    </div>
                  </div>
                </div>
              )}

              {/* Victory Celebration Card */}
              {quizArenaState.phase === 'victory' && (
                <div className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
                  <div className="pointer-events-auto bg-white/95 border-4 border-b-[8px] border-amber-400 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center flex flex-col items-center gap-3">
                    <div className="text-5xl">🏆</div>
                    <h2 className="text-2xl font-black text-amber-600">¡SÚPER CAMPEÓN!</h2>
                    <p className="text-sm font-bold text-slate-700">
                      Sobreviviste las {quizArenaState.totalRounds} rondas con{' '}
                      <span className="font-black text-emerald-600">
                        {quizArenaState.score}/{quizArenaState.totalRounds}
                      </span>{' '}
                      respuestas correctas.
                    </p>
                    <div className="flex flex-col w-full gap-2 mt-1">
                      <ToyButton
                        color="amber"
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          arenaCommandRef.current = 'retry';
                        }}
                      >
                        🎮 Jugar Otra Vez
                      </ToyButton>
                      <ToyButton
                        color="sky"
                        size="md"
                        className="w-full"
                        onClick={() => {
                          arenaCommandRef.current = 'exit';
                        }}
                      >
                        🌳 Volver al Parque
                      </ToyButton>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 360° Smooth Analog Touch Joystick (hidden during cinematics & Spliptoon menus) */}
          {!isCinematicHidden &&
            (!paintArenaState.inArena ||
              paintArenaState.phase === 'playing' ||
              paintArenaState.phase === 'countdown') && (
              <>
                <div className={`absolute bottom-5 ${isRightHandStick ? 'right-5' : 'left-5'} z-20`}>
                  <VirtualJoystick
                    inputRef={joystickInputRef}
                    scale={progress.controlSettings.scale}
                    colorTheme={progress.controlSettings.colorTheme}
                  />
                </div>

                {/* Action Buttons Cluster (Run + Combat + Emotes + Jump) */}
                <div
                  style={{
                    transform: `scale(${progress.controlSettings.scale})`,
                    transformOrigin: isRightHandStick ? 'bottom left' : 'bottom right',
                  }}
                  className={`absolute bottom-5 ${isRightHandStick ? 'left-5 flex-row-reverse' : 'right-5'} z-20 flex items-end gap-2.5 sm:gap-3`}
                >
                  {/* Run / Sprint Toggle Button */}
                  <button
                    type="button"
                    aria-label={isSprinting ? 'Dejar de correr' : 'Correr rápido'}
                    aria-pressed={isSprinting}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      soundEngine.playUiClick();
                      setIsSprinting((v) => !v);
                    }}
                    className={`relative overflow-hidden w-16 h-16 rounded-full border-3 border-b-[6px] active:border-b-3 active:translate-y-[3px] shadow-xl flex items-center justify-center cursor-pointer touch-none select-none transition-all ${
                      isSprinting
                        ? 'bg-gradient-to-b from-emerald-400 via-teal-500 to-emerald-600 border-emerald-900 ring-4 ring-emerald-300/75 scale-105'
                        : `bg-gradient-to-b ${controlPalette.sprint}`
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2 top-1 h-1/3 rounded-full bg-white/40"
                    />
                    <svg
                      viewBox="0 0 64 64"
                      className={`relative z-10 w-10 h-10 drop-shadow-sm transition-transform ${
                        isSprinting ? 'scale-110 -rotate-3' : ''
                      }`}
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 24 H16 M3 32 H14 M7 40 H15"
                        stroke="#FFFFFF"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        opacity={isSprinting ? 0.95 : 0.72}
                      />
                      <path d="M36 12 Q30 4 24 8 Q32 10 34 15 Z" fill="#FFFFFF" />
                      <path d="M39 11 Q35 2 29 4 Q35 8 38 14 Z" fill="#FFFFFF" />
                      <circle cx="42" cy="17" r="6.8" fill="#FFFFFF" />
                      <path d="M47 14 Q57 14 55 22 Q51 19 47 20 Z" fill="#FFFFFF" />
                      <path
                        d="M40 23 C33 24 27 29 25 35 C24 39 29 41 35 38 C41 35 45 29 43 24 Z"
                        fill="#FFFFFF"
                      />
                      <path d="M35 27 Q23 16 16 20 Q22 28 31 32 Z" fill="#FFFFFF" />
                      <path
                        d="M35 37 L44 45 L51 53"
                        stroke="#FFFFFF"
                        strokeWidth="4.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M28 37 L21 45 L13 48"
                        stroke="#FFFFFF"
                        strokeWidth="4.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M26 36 L11 40 M26 38 L14 44"
                        stroke="#FFFFFF"
                        strokeWidth="3.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>

                  {/* Paint Arena Combat Action Buttons (Push, Golden Dog Paint Bomb & Shooter Fire) */}
                  {paintArenaState.inArena && paintArenaState.phase === 'playing' && (
                    <>
                      <button
                        type="button"
                        aria-label="Lanzar bomba de pintura perrito (tecla G)"
                        disabled={paintArenaState.bombCooldown > 0 || paintArenaState.playerFallen}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          paintArenaCommandRef.current = { type: 'bomb' };
                        }}
                        className={`relative overflow-hidden w-16 h-16 rounded-full border-3 border-b-[6px] active:border-b-3 active:translate-y-[3px] shadow-xl flex flex-col items-center justify-center cursor-pointer touch-none select-none transition-all ${
                          paintArenaState.bombCooldown > 0 || paintArenaState.playerFallen
                            ? 'bg-slate-400 border-slate-600 text-white opacity-70'
                            : 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 border-amber-900 text-amber-950'
                        }`}
                      >
                        {/* Golden Dog-Head Paint Bomb with Cyan Spout Spray */}
                        <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" aria-hidden="true">
                          <path d="M18 11 L15 5 M24 10 L24 3 M30 11 L33 5" stroke="#22D3EE" strokeWidth="2.8" strokeLinecap="round" />
                          <circle cx="14" cy="4" r="2" fill="#22D3EE" />
                          <circle cx="24" cy="2.5" r="2.2" fill="#38BDF8" />
                          <circle cx="34" cy="4" r="2" fill="#22D3EE" />
                          <ellipse cx="24" cy="12" rx="6" ry="2.6" fill="#06B6D4" stroke="#78350F" strokeWidth="1.8" />
                          <path d="M11 19 Q8 27 12 31" stroke="#B45309" strokeWidth="4.2" strokeLinecap="round" />
                          <path d="M37 19 Q40 27 36 31" stroke="#B45309" strokeWidth="4.2" strokeLinecap="round" />
                          <circle cx="24" cy="26" r="12" fill="#FBBF24" stroke="#78350F" strokeWidth="2.2" />
                          <circle cx="20" cy="24" r="1.8" fill="#1E293B" />
                          <circle cx="28" cy="24" r="1.8" fill="#1E293B" />
                          <ellipse cx="24" cy="30" rx="4.5" ry="3.2" fill="#FEF3C7" />
                          <circle cx="24" cy="28.8" r="1.8" fill="#1E293B" />
                        </svg>
                        <span className="text-[10px] font-black leading-none -mt-0.5">
                          {paintArenaState.bombCooldown > 0
                            ? `${paintArenaState.bombCooldown.toFixed(1)}s`
                            : 'Bomba'}
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-label="Empujar rival con golpe (tecla E)"
                        disabled={paintArenaState.pushCooldown > 0 || paintArenaState.playerFallen}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          paintArenaCommandRef.current = { type: 'push' };
                        }}
                        className={`relative overflow-hidden w-16 h-16 rounded-full border-3 border-b-[6px] active:border-b-3 active:translate-y-[3px] shadow-xl flex flex-col items-center justify-center cursor-pointer touch-none select-none transition-all ${
                          paintArenaState.pushCooldown > 0 || paintArenaState.playerFallen
                            ? 'bg-slate-400 border-slate-600 text-white opacity-70'
                            : 'bg-gradient-to-b from-rose-400 via-orange-500 to-red-600 border-red-900 text-white'
                        }`}
                      >
                        <span className="text-xl leading-none">💥</span>
                        <span className="text-[10px] font-black leading-none mt-0.5">
                          {paintArenaState.pushCooldown > 0
                            ? `${paintArenaState.pushCooldown.toFixed(1)}s`
                            : 'Empujar'}
                        </span>
                      </button>

                      {(paintArenaState.weapon === 'blaster' ||
                        paintArenaState.weapon === 'aerospray') && (
                        <button
                          type="button"
                          aria-label="Disparar pintura (tecla F)"
                          disabled={paintArenaState.playerFallen}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            paintArenaCommandRef.current = { type: 'fire' };
                          }}
                          className={`relative overflow-hidden w-16 h-16 rounded-full border-3 border-b-[6px] active:border-b-3 active:translate-y-[3px] shadow-xl flex flex-col items-center justify-center cursor-pointer touch-none select-none transition-all ${
                            paintArenaState.playerFallen
                              ? 'bg-slate-400 border-slate-600 text-white opacity-70'
                              : 'bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600 border-blue-900 text-white'
                          }`}
                        >
                          <span className="text-xl leading-none">
                            {paintArenaState.weapon === 'aerospray' ? '💨' : '🔫'}
                          </span>
                          <span className="text-[10px] font-black leading-none mt-0.5">Pintar</span>
                        </button>
                      )}
                    </>
                  )}

            {/* Single Emotes Button + Floating Emote Picker */}
            <div className="relative">
              {showEmoteMenu && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`absolute bottom-20 ${isRightHandStick ? 'left-0' : 'right-0'} z-30 w-48 bg-white/95 rounded-3xl border-3 border-purple-400 shadow-2xl p-2 flex flex-col gap-1.5`}
                >
                  <div className="px-2 py-0.5 text-[11px] font-extrabold text-purple-700 uppercase tracking-wide text-center">
                    Elige un Emote
                  </div>
                  {[
                    {
                      id: 'emote' as const,
                      emoji: '✨',
                      label: 'Giro Estelar',
                      msg: `¡Súper Giro Estelar de ${progress.customization.name}! ✨`,
                    },
                    {
                      id: 'emote67' as const,
                      emoji: '🙌',
                      label: 'Baile 6-7',
                      msg: `¡Baile 6-7 de ${progress.customization.name}! 🙌`,
                    },
                    {
                      id: 'dance' as const,
                      emoji: '🕺',
                      label: 'Baile Fiesta',
                      msg: `¡Fiesta y baile de ${progress.customization.name}! 🕺`,
                    },
                    {
                      id: 'happy' as const,
                      emoji: '💖',
                      label: 'Súper Feliz',
                      msg: `¡${progress.customization.name} está súper feliz! 💖`,
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        emoteTriggerRef.current = item.id;
                        triggerReaction(item.id, item.msg);
                        setShowEmoteMenu(false);
                      }}
                      className="w-full px-3 py-2 rounded-2xl bg-purple-50 hover:bg-purple-100 active:scale-95 border-2 border-purple-200 text-slate-900 font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-transform text-left"
                    >
                      <span className="text-base leading-none">{item.emoji}</span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                aria-label="Elegir emote"
                aria-expanded={showEmoteMenu}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  soundEngine.playUiClick();
                  setShowEmoteMenu((v) => !v);
                }}
                className={`relative overflow-hidden w-16 h-16 rounded-full bg-gradient-to-b ${controlPalette.emote} border-3 border-b-[6px] active:border-b-3 active:translate-y-[3px] shadow-xl flex items-center justify-center cursor-pointer touch-none select-none transition-transform ${
                  showEmoteMenu ? 'ring-4 ring-fuchsia-300/80' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-1 h-1/3 rounded-full bg-white/40"
                />
                <Smile className="relative z-10 w-8 h-8 text-yellow-200 drop-shadow-sm" />
              </button>
            </div>

            {/* Iconic Single Jump Button (Tap twice for Double Jump + 360° Somersault!) */}
            <button
              type="button"
              aria-label="Saltar (toca 2 veces para doble salto mortal)"
              onPointerDown={(e) => {
                e.stopPropagation();
                jumpTriggerRef.current = true;
              }}
              className={`relative overflow-hidden w-22 h-22 rounded-full bg-gradient-to-b ${controlPalette.jump} border-4 border-b-[8px] active:border-b-4 active:translate-y-[4px] shadow-2xl flex items-center justify-center cursor-pointer touch-none select-none transition-transform`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-1.5 h-1/3 rounded-full bg-white/45"
              />
              <svg
                viewBox="0 0 64 64"
                className="relative z-10 w-12 h-12 drop-shadow-sm"
                fill="none"
                aria-hidden="true"
              >
                {/* Ground launch ripple */}
                <path
                  d="M16 54 Q32 48 48 54"
                  stroke="#78350F"
                  strokeWidth="4"
                  strokeLinecap="round"
                  opacity="0.45"
                />
                {/* Motion burst arcs */}
                <path
                  d="M20 46 L24 39 M44 46 L40 39 M32 48 L32 41"
                  stroke="#FEF3C7"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                {/* Leaping character head */}
                <circle cx="34" cy="15" r="7" fill="#FFFFFF" stroke="#78350F" strokeWidth="3" />
                {/* Raised arms & dynamic leaping body */}
                <path
                  d="M18 16 L28 24 L42 18 L49 11"
                  stroke="#FFFFFF"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M18 16 L28 24 L42 18 L49 11"
                  stroke="#78350F"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M32 23 L29 34 L21 41 M29 34 L39 39 L43 45"
                  stroke="#FFFFFF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M32 23 L29 34 L21 41 M29 34 L39 39 L43 45"
                  stroke="#78350F"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
              </>
            )}
        </div>
      )}

      {/* Modals Opened From Park Places */}
      {modal === 'customize' && (
        <CustomizeModal
          customization={progress.customization}
          unlockedItems={progress.unlockedItems}
          stars={progress.stars}
          gems={progress.gems}
          calmMotion={progress.accessibility.calmMotion}
          devMode={progress.devMode}
          onUpdateCustomization={(next: PetCustomization) =>
            setProgress((prev) => ({ ...prev, customization: next }))
          }
          onUnlockAndEquip={(itemId, cost, patch) =>
            setProgress((prev) => {
              const safeCost = clampInt(cost, 0, 10000, 0);
              if (prev.stars < safeCost || prev.unlockedItems.includes(itemId)) {
                return prev;
              }
              return {
                ...prev,
                stars: prev.stars - safeCost,
                unlockedItems: [...prev.unlockedItems, itemId],
                customization: { ...prev.customization, ...patch },
              };
            })
          }
          onOpenShop={() => runWithLoading('Abriendo Tienda...', () => setModal('shop'), 200, 170)}
          onClose={() => runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170)}
        />
      )}

      {modal === 'shop' && (
        <ShopModal
          customization={progress.customization}
          unlockedItems={progress.unlockedItems}
          gems={progress.gems}
          calmMotion={progress.accessibility.calmMotion}
          devMode={progress.devMode}
          onUpdateCustomization={(next: PetCustomization) =>
            setProgress((prev) => ({ ...prev, customization: next }))
          }
          onPurchaseWithGems={(itemId, gemCost, patch) =>
            setProgress((prev) => {
              const safeCost = clampInt(gemCost, 0, 10000, 0);
              if (prev.gems < safeCost || prev.unlockedItems.includes(itemId)) {
                return prev;
              }
              return {
                ...prev,
                gems: prev.gems - safeCost,
                unlockedItems: [...prev.unlockedItems, itemId],
                customization: { ...prev.customization, ...patch },
              };
            })
          }
          onOpenArmario={() => runWithLoading('Abriendo Armario...', () => setModal('customize'), 200, 170)}
          onClose={() => runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170)}
        />
      )}

      {modal === 'daily' && (
        <DailyRewardsModal
          streakDays={progress.streakDays}
          lessonsCompletedToday={progress.lessonsCompletedToday}
          canClaimToday={canClaimToday}
          onClaimDaily={handleClaimDaily}
          onClose={() => runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170)}
        />
      )}

      {modal === 'accessibility' && (
        <AccessibilityModal
          settings={progress.accessibility}
          onChange={(next: AccessibilitySettings) =>
            setProgress((prev) => ({ ...prev, accessibility: next }))
          }
          onOpenIpadHelp={() => runWithLoading('Abriendo App iPad...', () => setModal('share'), 200, 170)}
          onClose={() => runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170)}
        />
      )}

      {modal === 'share' && (
        <PlayAnywhereModal
          progress={progress}
          onImportProgress={(imported) => {
            setProgress(imported);
            runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170);
          }}
          onClose={() => runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170)}
        />
      )}

      {modal === 'multiplayer' && (
        <MultiplayerModal
          status={mpStatus}
          roomCode={mpRoomCode}
          selfId={mpSelfId}
          localCustomization={progress.customization}
          localRealm={
            (paintArenaState.inArena
              ? 'paintArena'
              : parkourState.inParkour
              ? 'parkour'
              : quizArenaState.inArena
              ? 'quizArena'
              : 'park') as MultiplayerRealm
          }
          remotePlayers={mpPlayers}
          chatMessages={mpChat}
          errorMessage={mpError}
          onConnectPublic={() => {
            setMpError(null);
            mpClientRef.current?.connect({ roomCode: 'PUBLIC' });
          }}
          onCreatePrivateRoom={() => {
            setMpError(null);
            mpClientRef.current?.connect({ createPrivate: true });
          }}
          onJoinRoomCode={(code) => {
            setMpError(null);
            mpClientRef.current?.connect({ roomCode: code });
          }}
          onDisconnect={() => {
            setMpError(null);
            mpClientRef.current?.disconnect();
          }}
          onSendChat={(text) => mpClientRef.current?.sendChat(text)}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'cafe' && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl border-4 border-orange-300 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-orange-400 to-rose-500 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cookie className="w-6 h-6" />
                <h2 className="text-xl font-extrabold">Cafetería y Baile de {progress.customization.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  runWithLoading('Volviendo al parque...', () => setModal(null), 200, 170);
                }}
                className="p-2 rounded-xl bg-white/20 hover:bg-white/30 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-3">
              <p className="text-sm font-bold text-slate-600 text-center">
                ¡Consiente a {progress.customization.name} antes de seguir explorando el parque!
              </p>
              <ToyButton color="amber" size="lg" onClick={() => handleFeedPet('Galleta Estelar')}>
                <Cookie className="w-5 h-5" />
                Dar Galleta Estelar
              </ToyButton>
              <ToyButton color="emerald" size="lg" onClick={() => handleFeedPet('Manzana Fresca')}>
                <Apple className="w-5 h-5" />
                Dar Manzana Saludable
              </ToyButton>
              <ToyButton color="rose" size="lg" onClick={handleDancePet}>
                <Music className="w-5 h-5" />
                ¡Poner Música y Bailar!
              </ToyButton>
            </div>
          </div>
        </div>
      )}

      {/* Floating Audio & Music Volume Control available in Minigames & Park */}
      {activeArea !== 'world' && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setShowAudioPanel((v) => !v);
            }}
            aria-label="Control de música y sonido"
            className="w-11 h-11 rounded-2xl bg-white/95 border-2 border-b-[4px] border-sky-300 shadow-lg flex items-center justify-center cursor-pointer text-sky-700 active:translate-y-[2px]"
          >
            {progress.muted ? (
              <VolumeX className="w-5 h-5 text-rose-500" />
            ) : (
              <Music className="w-5 h-5 text-indigo-600" />
            )}
          </button>
        </div>
      )}

      {showAudioPanel && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-16 right-4 z-50 w-80 max-h-[82vh] overflow-y-auto bg-white/95 rounded-3xl border-3 border-sky-300 shadow-2xl p-4 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
              Ajustes y Controles
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowAudioPanel(false);
              }}
              aria-label="Cerrar panel de ajustes"
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeArea === 'world' &&
            !quizArenaState.inArena &&
            !parkourState.inParkour &&
            !paintArenaState.inArena &&
            !modal && (
            <div className="px-3 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900">
              🎵 Ambiente del parque: {musicEngine.getCurrentParkTrackName()}
            </div>
          )}

          {/* Audio */}
          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
              <span>Música del Lugar</span>
              <span className="tabular-nums text-indigo-600">
                {Math.round(progress.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(progress.musicVolume * 100)}
              onChange={(e) => {
                const nextVol = Number(e.target.value) / 100;
                setProgress((p) => ({
                  ...p,
                  muted: nextVol === 0 && p.sfxVolume === 0 ? true : p.muted && nextVol > 0 ? false : p.muted,
                  musicVolume: nextVol,
                }));
              }}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
              <span>Efectos y Voz</span>
              <span className="tabular-nums text-emerald-600">
                {Math.round(progress.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(progress.sfxVolume * 100)}
              onChange={(e) => {
                const nextSfx = Number(e.target.value) / 100;
                setProgress((p) => ({
                  ...p,
                  muted: nextSfx === 0 && p.musicVolume === 0 ? true : p.muted && nextSfx > 0 ? false : p.muted,
                  sfxVolume: nextSfx,
                }));
              }}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </label>

          {/* Camera Sensitivity */}
          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span>🎥 Sensibilidad de Cámara</span>
                <span className="tabular-nums text-sky-700">
                  {progress.cameraSensitivity.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={24}
                value={Math.round(progress.cameraSensitivity * 10)}
                onChange={(e) => {
                  const sens = Number(e.target.value) / 10;
                  setProgress((p) => ({ ...p, cameraSensitivity: sens }));
                }}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </label>

            {/* Touch Control Scale */}
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                <span>🎮 Tamaño de Controles</span>
                <span className="tabular-nums text-purple-700">
                  {Math.round(progress.controlSettings.scale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={75}
                max={135}
                step={5}
                value={Math.round(progress.controlSettings.scale * 100)}
                onChange={(e) => {
                  const nextScale = Number(e.target.value) / 100;
                  setProgress((p) => ({
                    ...p,
                    controlSettings: { ...p.controlSettings, scale: nextScale },
                  }));
                }}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </label>

            {/* Control Handedness */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-extrabold text-slate-700">✋ Posición del Joystick</span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'left-stick' as const, label: '⬅️ Izquierda' },
                  { id: 'right-stick' as const, label: 'Derecha ➡️' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setProgress((p) => ({
                        ...p,
                        controlSettings: { ...p.controlSettings, handedness: opt.id },
                      }));
                    }}
                    className={`py-1.5 px-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition-all ${
                      progress.controlSettings.handedness === opt.id
                        ? 'bg-sky-500 text-white border-sky-700 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Control Color Theme */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-extrabold text-slate-700">🎨 Color de Botones</span>
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'sky', bg: 'bg-sky-500' },
                    { id: 'emerald', bg: 'bg-emerald-500' },
                    { id: 'purple', bg: 'bg-purple-500' },
                    { id: 'amber', bg: 'bg-amber-400' },
                    { id: 'rose', bg: 'bg-rose-500' },
                  ] as { id: ControlColorTheme; bg: string }[]
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Color ${c.id}`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setProgress((p) => ({
                        ...p,
                        controlSettings: { ...p.controlSettings, colorTheme: c.id },
                      }));
                    }}
                    className={`w-7 h-7 rounded-full ${c.bg} border-2 cursor-pointer transition-transform ${
                      progress.controlSettings.colorTheme === c.id
                        ? 'border-slate-900 scale-115 ring-2 ring-slate-300'
                        : 'border-white opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Game Mode: User vs Developer */}
          <div className="pt-2 border-t border-slate-200 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
              <Wrench className="w-3.5 h-3.5 text-amber-600" />
              Modo de Juego
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setProgress((p) => ({ ...p, devMode: false }));
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition-all ${
                  !progress.devMode
                    ? 'bg-emerald-500 text-white border-emerald-700 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                👤 Usuario
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUnlock();
                  setProgress((p) => ({ ...p, devMode: true }));
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition-all ${
                  progress.devMode
                    ? 'bg-amber-400 text-amber-950 border-amber-700 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                🛠️ Desarrollador
              </button>
            </div>
            <p className="text-[11px] font-bold text-slate-500 leading-tight">
              {progress.devMode
                ? 'Todo desbloqueado: skins, tienda y niveles sin gastar tus monedas.'
                : 'Progreso normal: gana estrellas y gemas para desbloquear premios.'}
            </p>
          </div>

          <ToyButton
            color={progress.muted ? 'emerald' : 'rose'}
            size="sm"
            className="w-full"
            onClick={() => setProgress((p) => ({ ...p, muted: !p.muted }))}
          >
            {progress.muted ? (
              <>
                <Volume2 className="w-4 h-4" />
                Activar Todo el Sonido
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                Silenciar Todo
              </>
            )}
          </ToyButton>
        </div>
      )}

      <LoadingOverlay visible={loadingState.visible} label={loadingState.label} />
    </div>
  );
}
