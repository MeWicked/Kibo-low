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
  Volume2,
  VolumeX,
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
import { PlayAnywhereModal } from './components/modals/PlayAnywhereModal';
import { ShopModal } from './components/modals/ShopModal';
import { ToyButton } from './components/ui/ToyButton';
import { VirtualJoystick } from './components/ui/VirtualJoystick';
import { DAILY_REWARDS } from './data/gameContent';
import { WorldScene } from './three/WorldScene';
import {
  AccessibilitySettings,
  Difficulty,
  GameArea,
  ParkourHudState,
  ParkStationId,
  PetCustomization,
  PetReaction,
  PlayerProgress,
  QuizArenaHudState,
  SubjectKey,
} from './types/game';
import { musicEngine } from './utils/musicEngine';
import { soundEngine, speakText } from './utils/soundEffects';
import {
  clampInt,
  DEFAULT_PROGRESS,
  validateAndSanitizeProgress,
  validateArtworkTitle,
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
  parkour: 'Portal Parkour 35 ⚡',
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
  const [activeArea, setActiveArea] = useState<GameArea>('world');
  const [modal, setModal] = useState<
    'customize' | 'shop' | 'daily' | 'accessibility' | 'share' | 'cafe' | null
  >(null);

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
  const [quizArenaState, setQuizArenaState] = useState<QuizArenaHudState>(INITIAL_QUIZ_ARENA_STATE);
  const [parkourState, setParkourState] = useState<ParkourHudState>({
    inParkour: false,
    active: false,
    completed: false,
    currentObstacle: 0,
    totalObstacles: 35,
    obstacleKind: 'platform',
    activeQuestion: null,
    doorPrompt: null,
    feedback: null,
    wrongCount: 0,
  });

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

  // Switch background music automatically based on current modal, Quiz Arena, Parkour 35, or active park/minigame area
  useEffect(() => {
    musicEngine.setScene(
      modal ??
        (activeArea === 'world' && parkourState.inParkour
          ? 'parkour'
          : activeArea === 'world' && quizArenaState.inArena
          ? 'quizarena'
          : activeArea)
    );
  }, [activeArea, modal, quizArenaState.inArena, parkourState.inParkour]);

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
    if (
      station === 'math' ||
      station === 'english' ||
      station === 'planets' ||
      station === 'body' ||
      station === 'studio' ||
      station === 'minesweeper'
    ) {
      setActiveArea(station);
      return;
    }
    if (station === 'dancefloor') {
      handleDancePet();
      return;
    }
    setModal(station);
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
      `¡META! ¡Superaste los 35 obstáculos y volaste al parque! +${safeStars} ⭐ y +${safeGems} 💎`
    );
  };

  const rootClasses = [
    progress.accessibility.dyslexiaMode ? 'dyslexia-mode' : '',
    progress.accessibility.highContrast ? 'high-contrast-mode' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const renderMiniGame = () => {
    if (activeArea === 'math') {
      return (
        <MathInequalitiesGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.unlockedDifficulties.math}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'math', diff)}
          onBack={() => setActiveArea('world')}
        />
      );
    }
    if (activeArea === 'english') {
      return (
        <EnglishAdventureGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.unlockedDifficulties.english}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'english', diff)}
          onBack={() => setActiveArea('world')}
        />
      );
    }
    if (activeArea === 'planets') {
      return (
        <Planets3DGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.unlockedDifficulties.planets}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'planets', diff)}
          onBack={() => setActiveArea('world')}
        />
      );
    }
    if (activeArea === 'body') {
      return (
        <HumanBodyGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.unlockedDifficulties.body}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'body', diff)}
          onBack={() => setActiveArea('world')}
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
          onBack={() => setActiveArea('world')}
        />
      );
    }
    if (activeArea === 'minesweeper') {
      return (
        <MinesweeperGame
          customization={progress.customization}
          accessibility={progress.accessibility}
          muted={progress.muted}
          unlockedLevels={progress.unlockedDifficulties.minesweeper}
          onCompleteLesson={(stars, xp, diff) => handleCompleteLesson(stars, xp, 'minesweeper', diff)}
          onBack={(explodedInPark) => {
            setActiveArea('world');
            if (explodedInPark) {
              mineBlastLaunchRef.current = true;
              triggerReaction(
                'exploded',
                `¡KABUUUM! 💥 ¡${progress.customization.name} salió volando por todo el parque!`
              );
            }
          }}
        />
      );
    }
    return null;
  };

  return (
    <div className={rootClasses}>
      {activeArea !== 'world' ? (
        renderMiniGame()
      ) : (
        <div className="relative w-screen h-[100dvh] overflow-hidden bg-sky-200">
          {/* Unobstructed Full-Viewport 3D Park */}
          <WorldScene
            customization={progress.customization}
            reaction={petReaction}
            reactionTrigger={reactionTrigger}
            calmMotion={progress.accessibility.calmMotion}
            joystickInputRef={joystickInputRef}
            jumpTriggerRef={jumpTriggerRef}
            sprintRef={sprintRef}
            emoteTriggerRef={emoteTriggerRef}
            mineBlastLaunchRef={mineBlastLaunchRef}
            swingToggleRef={swingToggleRef}
            arenaCommandRef={arenaCommandRef}
            parkourCommandRef={parkourCommandRef}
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
          />

          {/* Minimal Corner Status Badge + Mute Toggle */}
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

          {/* Center-Top Speech Bubble / Quiz Arena / Parkour 35 Stadium HUD */}
          {parkourState.inParkour ? (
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

              {/* Every-3-Obstacles Pause Question Modal */}
              {parkourState.activeQuestion && (
                <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-900/45">
                  <div className="bg-white/95 border-4 border-b-[8px] border-indigo-500 rounded-3xl p-5 max-w-md w-full shadow-2xl flex flex-col gap-3.5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className="px-3 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black">
                        {parkourState.activeQuestion.category}
                      </span>
                      <span className="px-3 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
                        Control · Obstáculo {parkourState.currentObstacle}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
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
                          className="px-4 py-3 rounded-2xl bg-sky-50 hover:bg-sky-100 active:scale-95 border-2 border-b-[4px] border-sky-400 text-slate-900 font-black text-sm sm:text-base cursor-pointer transition-transform"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs font-bold text-slate-500">
                      Si fallas, retrocedes 2 obstáculos hacia atrás.
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : !quizArenaState.inArena ? (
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

          {/* Left Thumb (iPad): 360° Smooth Analog Touch Joystick */}
          <div className="absolute bottom-5 left-5 z-20">
            <VirtualJoystick inputRef={joystickInputRef} />
          </div>

          {/* Right Thumb (iPad): Single Emote Picker + Run Toggle + Iconic Jump Button */}
          <div className="absolute bottom-5 right-5 z-20 flex items-end gap-2.5 sm:gap-3">
            {/* Run / Sprint Toggle Button (Pure White Running Character Silhouette) */}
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
                  : 'bg-gradient-to-b from-sky-400 via-sky-500 to-blue-600 border-blue-900'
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
                {/* Speed trail lines */}
                <path
                  d="M5 24 H16 M3 32 H14 M7 40 H15"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity={isSprinting ? 0.95 : 0.72}
                />
                {/* Swept crest feathers & sleek bird head with curved parrot beak */}
                <path d="M36 12 Q30 4 24 8 Q32 10 34 15 Z" fill="#FFFFFF" />
                <path d="M39 11 Q35 2 29 4 Q35 8 38 14 Z" fill="#FFFFFF" />
                <circle cx="42" cy="17" r="6.8" fill="#FFFFFF" />
                <path d="M47 14 Q57 14 55 22 Q51 19 47 20 Z" fill="#FFFFFF" />
                {/* Forward aerodynamic bird torso */}
                <path
                  d="M40 23 C33 24 27 29 25 35 C24 39 29 41 35 38 C41 35 45 29 43 24 Z"
                  fill="#FFFFFF"
                />
                {/* Spread flapping wing */}
                <path
                  d="M35 27 Q23 16 16 20 Q22 28 31 32 Z"
                  fill="#FFFFFF"
                />
                {/* Dynamic running legs stride */}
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
                {/* Long horizontal sweeping parrot tail */}
                <path
                  d="M26 36 L11 40 M26 38 L14 44"
                  stroke="#FFFFFF"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {/* Single Emotes Button + Floating Emote Picker */}
            <div className="relative">
              {showEmoteMenu && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute bottom-20 right-0 z-30 w-48 bg-white/95 backdrop-blur-sm rounded-3xl border-3 border-purple-400 shadow-2xl p-2 flex flex-col gap-1.5"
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
                className={`relative overflow-hidden w-16 h-16 rounded-full bg-gradient-to-b from-fuchsia-400 via-purple-500 to-indigo-600 border-3 border-b-[6px] border-purple-900 active:border-b-3 active:translate-y-[3px] shadow-xl flex items-center justify-center cursor-pointer touch-none select-none transition-transform ${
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
              className="relative overflow-hidden w-22 h-22 rounded-full bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 border-4 border-b-[8px] border-amber-800 active:border-b-4 active:translate-y-[4px] shadow-2xl flex items-center justify-center cursor-pointer touch-none select-none transition-transform"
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
          onOpenShop={() => setModal('shop')}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'shop' && (
        <ShopModal
          customization={progress.customization}
          unlockedItems={progress.unlockedItems}
          gems={progress.gems}
          calmMotion={progress.accessibility.calmMotion}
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
          onOpenArmario={() => setModal('customize')}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'daily' && (
        <DailyRewardsModal
          streakDays={progress.streakDays}
          lessonsCompletedToday={progress.lessonsCompletedToday}
          canClaimToday={canClaimToday}
          onClaimDaily={handleClaimDaily}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'accessibility' && (
        <AccessibilityModal
          settings={progress.accessibility}
          onChange={(next: AccessibilitySettings) =>
            setProgress((prev) => ({ ...prev, accessibility: next }))
          }
          onOpenIpadHelp={() => setModal('share')}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'share' && (
        <PlayAnywhereModal
          progress={progress}
          onImportProgress={(imported) => {
            setProgress(imported);
            setModal(null);
          }}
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
                  setModal(null);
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
          className="fixed top-16 right-4 z-50 w-72 bg-white/95 rounded-3xl border-3 border-sky-300 shadow-2xl p-4 flex flex-col gap-3.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <Music className="w-4 h-4 text-indigo-600" />
              Sonido y Música
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setShowAudioPanel(false);
              }}
              aria-label="Cerrar panel de sonido"
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeArea === 'world' && !quizArenaState.inArena && !modal && (
            <div className="px-3 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900">
              🎵 Ambiente del parque: {musicEngine.getCurrentParkTrackName()}
            </div>
          )}

          <label className="flex flex-col gap-1.5">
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

          <label className="flex flex-col gap-1.5">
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
    </div>
  );
}
