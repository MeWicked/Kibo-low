import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bomb,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
  Rocket,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import { generateMinesweeperMathHint } from '../../data/parkourQuestions';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { AccessibilitySettings, Difficulty, PetCustomization, PetReaction } from '../../types/game';
import { soundEngine, speakText } from '../../utils/soundEffects';
import { validateGridCoords } from '../../utils/validation';
import { CelebrationBurst } from '../ui/CelebrationBurst';
import { DifficultySelector, ToyButton } from '../ui/ToyButton';

interface Props {
  customization: PetCustomization;
  accessibility: AccessibilitySettings;
  muted: boolean;
  unlockedLevels: Difficulty[];
  onCompleteLesson: (starsEarned: number, xpEarned: number, completedDifficulty: Difficulty) => void;
  onBack: (explodedInPark?: boolean) => void;
}

interface CellState {
  row: number;
  col: number;
  isMine: boolean;
  adjacent: number;
  revealed: boolean;
  flagged: boolean;
  detonated: boolean;
}

type GameStatus = 'ready' | 'playing' | 'won' | 'lost';
type InteractionMode = 'reveal' | 'flag';

interface DifficultySpec {
  rows: number;
  cols: number;
  mines: number;
  stars: number;
  xp: number;
  gems: number;
  label: string;
}

const DIFFICULTY_SPECS: Record<Difficulty, DifficultySpec> = {
  easy: { rows: 8, cols: 8, mines: 10, stars: 18, xp: 35, gems: 6, label: '8×8 · 10 Minas' },
  medium: { rows: 10, cols: 10, mines: 18, stars: 28, xp: 55, gems: 10, label: '10×10 · 18 Minas' },
  hard: { rows: 12, cols: 12, mines: 28, stars: 42, xp: 80, gems: 15, label: '12×12 · 28 Minas' },
};

const NUMBER_COLORS: Record<number, string> = {
  1: 'text-sky-600',
  2: 'text-emerald-600',
  3: 'text-rose-600',
  4: 'text-indigo-700',
  5: 'text-amber-700',
  6: 'text-cyan-600',
  7: 'text-slate-900',
  8: 'text-purple-700',
};

const NEIGHBOR_DELTAS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

function createEmptyBoard(rows: number, cols: number): CellState[][] {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      row,
      col,
      isMine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
      detonated: false,
    }))
  );
}

function populateMines(
  current: CellState[][],
  rows: number,
  cols: number,
  mines: number,
  safeRow: number,
  safeCol: number
): CellState[][] {
  const next = current.map((r) => r.map((c) => ({ ...c })));
  const candidates: [number, number][] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // First click 3x3 guaranteed safe zone
      if (Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1) continue;
      candidates.push([r, c]);
    }
  }

  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const count = Math.min(mines, candidates.length);
  for (let i = 0; i < count; i++) {
    const [mr, mc] = candidates[i];
    next[mr][mc].isMine = true;
  }

  // Precompute adjacent mine counts
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].isMine) continue;
      let adj = 0;
      for (const [dr, dc] of NEIGHBOR_DELTAS) {
        const nr = r + dr;
        const nc = c + dc;
        if (validateGridCoords(nr, nc, rows, cols) && next[nr][nc].isMine) {
          adj++;
        }
      }
      next[r][c].adjacent = adj;
    }
  }

  return next;
}

function floodReveal(board: CellState[][], startRow: number, startCol: number, rows: number, cols: number): void {
  const queue: [number, number][] = [[startRow, startCol]];
  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if (!validateGridCoords(r, c, rows, cols)) continue;
    const cell = board[r][c];
    if (cell.revealed || cell.flagged || cell.isMine) continue;
    cell.revealed = true;
    if (cell.adjacent === 0) {
      for (const [dr, dc] of NEIGHBOR_DELTAS) {
        const nr = r + dr;
        const nc = c + dc;
        if (validateGridCoords(nr, nc, rows, cols) && !board[nr][nc].revealed && !board[nr][nc].flagged) {
          queue.push([nr, nc]);
        }
      }
    }
  }
}

export const MinesweeperGame: React.FC<Props> = ({
  customization,
  accessibility,
  muted,
  unlockedLevels,
  onCompleteLesson,
  onBack,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const spec = DIFFICULTY_SPECS[difficulty];

  const [board, setBoard] = useState<CellState[][]>(() =>
    createEmptyBoard(DIFFICULTY_SPECS.easy.rows, DIFFICULTY_SPECS.easy.cols)
  );
  const [minesPlaced, setMinesPlaced] = useState(false);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [mode, setMode] = useState<InteractionMode>('reveal');
  const [seconds, setSeconds] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [explosionKey, setExplosionKey] = useState(0);
  const [mathHint, setMathHint] = useState<{
    question: string;
    options: number[];
    answer: number;
    hintExplanation: string;
  } | null>(null);
  const [recentHintExprs] = useState<Set<string>>(() => new Set());

  const [reaction, setReaction] = useState<PetReaction>('idle');
  const [reactionTrigger, setReactionTrigger] = useState(0);
  const [petMsg, setPetMsg] = useState(
    '¡Encuentra todas las casillas seguras sin pisar las minas escondidas!'
  );
  const [burstKey, setBurstKey] = useState(0);

  const resetBoard = useCallback(
    (nextDiff: Difficulty = difficulty) => {
      const nextSpec = DIFFICULTY_SPECS[nextDiff];
      setBoard(createEmptyBoard(nextSpec.rows, nextSpec.cols));
      setMinesPlaced(false);
      setStatus('ready');
      setSeconds(0);
      setExplosionKey(0);
      setMathHint(null);
      setReaction('idle');
      setPetMsg(`¡Tablero ${nextSpec.label} listo! Tu primer toque siempre es seguro.`);
    },
    [difficulty]
  );

  // Live timer while game is active
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setSeconds((s) => Math.min(999, s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const { flaggedCount, revealedSafeCount } = useMemo(() => {
    let flags = 0;
    let safe = 0;
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        if (board[r][c].flagged) flags++;
        if (board[r][c].revealed && !board[r][c].isMine) safe++;
      }
    }
    return { flaggedCount: flags, revealedSafeCount: safe };
  }, [board]);

  const totalSafeCells = spec.rows * spec.cols - spec.mines;
  const remainingMines = spec.mines - flaggedCount;

  const triggerPetReaction = (r: PetReaction, msg: string) => {
    setReaction(r);
    setReactionTrigger((k) => k + 1);
    setPetMsg(msg);
  };

  const triggerLossSequence = (nextBoard: CellState[][], hitRow: number, hitCol: number) => {
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        const cell = nextBoard[r][c];
        if (cell.isMine) {
          cell.revealed = true;
        }
        if (r === hitRow && c === hitCol) {
          cell.detonated = true;
        }
      }
    }
    setBoard(nextBoard);
    setStatus('lost');
    setExplosionKey((k) => k + 1);
    soundEngine.playExplosion();
    window.setTimeout(() => soundEngine.playGlassShatter(), 110);
    triggerPetReaction(
      'exploded',
      `¡KABUUUM! 💣 ¡${customization.name} rompió el vidrio y salió volando! 🚀`
    );
    if (accessibility.autoVoice) {
      speakText(`¡Pum! Una mina explotó y ${customization.name} salió volando.`, 'es-ES', muted);
    }
  };

  const triggerWinSequence = (nextBoard: CellState[][]) => {
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        if (nextBoard[r][c].isMine) {
          nextBoard[r][c].flagged = true;
        }
      }
    }
    setBoard(nextBoard);
    setStatus('won');
    soundEngine.playRoundComplete();
    if (difficulty === 'easy') {
      window.setTimeout(() => soundEngine.playUnlock(), 420);
    }
    setBurstKey((k) => k + 1);
    const unlockMsg =
      difficulty === 'easy' ? ' ¡Desbloqueaste Medio y Difícil!' : '';
    triggerPetReaction(
      'excited',
      `¡Campeón de Buscaminas! Desactivaste todas las minas en ${seconds}s.${unlockMsg}`
    );
    onCompleteLesson(spec.stars, spec.xp, difficulty);
    if (accessibility.autoVoice) {
      speakText('¡Felicidades! Ganaste el Buscaminas.', 'es-ES', muted);
    }
  };

  const toggleFlag = (row: number, col: number) => {
    if (!validateGridCoords(row, col, spec.rows, spec.cols)) return;
    if (status === 'won' || status === 'lost') return;
    const target = board[row][col];
    if (target.revealed) return;

    soundEngine.playUiClick();
    const nextBoard = board.map((r) => r.map((c) => ({ ...c })));
    nextBoard[row][col].flagged = !nextBoard[row][col].flagged;
    setBoard(nextBoard);
    if (status === 'ready') setStatus('playing');
  };

  const revealOrChordCell = (row: number, col: number) => {
    if (!validateGridCoords(row, col, spec.rows, spec.cols)) return;
    if (status === 'won' || status === 'lost') return;

    let workingBoard = board.map((r) => r.map((c) => ({ ...c })));
    const clicked = workingBoard[row][col];

    // If cell is flagged, do not accidentally detonate
    if (clicked.flagged) return;

    // Classic Chording: clicking an already revealed numbered cell when matching adjacent flags exist
    if (clicked.revealed) {
      if (clicked.adjacent <= 0) return;
      let adjFlags = 0;
      const unflaggedHidden: [number, number][] = [];
      for (const [dr, dc] of NEIGHBOR_DELTAS) {
        const nr = row + dr;
        const nc = col + dc;
        if (!validateGridCoords(nr, nc, spec.rows, spec.cols)) continue;
        const neighbor = workingBoard[nr][nc];
        if (neighbor.flagged) adjFlags++;
        else if (!neighbor.revealed) unflaggedHidden.push([nr, nc]);
      }
      if (adjFlags !== clicked.adjacent || unflaggedHidden.length === 0) return;

      let detonatedCoord: [number, number] | null = null;
      for (const [nr, nc] of unflaggedHidden) {
        if (workingBoard[nr][nc].isMine) {
          detonatedCoord = [nr, nc];
          break;
        }
        floodReveal(workingBoard, nr, nc, spec.rows, spec.cols);
      }

      if (detonatedCoord) {
        triggerLossSequence(workingBoard, detonatedCoord[0], detonatedCoord[1]);
        return;
      }
    } else {
      // First click placement guarantee
      if (!minesPlaced) {
        workingBoard = populateMines(workingBoard, spec.rows, spec.cols, spec.mines, row, col);
        setMinesPlaced(true);
      }
      if (status === 'ready') setStatus('playing');

      if (workingBoard[row][col].isMine) {
        triggerLossSequence(workingBoard, row, col);
        return;
      }

      let prevRevealed = 0;
      for (let r = 0; r < spec.rows; r++) {
        for (let c = 0; c < spec.cols; c++) {
          if (board[r][c].revealed) prevRevealed++;
        }
      }

      floodReveal(workingBoard, row, col, spec.rows, spec.cols);

      let nextRevealed = 0;
      for (let r = 0; r < spec.rows; r++) {
        for (let c = 0; c < spec.cols; c++) {
          if (workingBoard[r][c].revealed) nextRevealed++;
        }
      }
      if (nextRevealed - prevRevealed >= 8) {
        soundEngine.playExerciseSuccess();
      } else {
        soundEngine.playUiClick();
      }
    }

    // Count safe revealed cells for victory
    let safeNow = 0;
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        if (workingBoard[r][c].revealed && !workingBoard[r][c].isMine) safeNow++;
      }
    }

    if (safeNow >= totalSafeCells) {
      triggerWinSequence(workingBoard);
    } else {
      setBoard(workingBoard);
      if (safeNow > 0 && safeNow % 12 === 0) {
        triggerPetReaction('happy', `¡Genial! Ya despejaste ${safeNow} de ${totalSafeCells} casillas.`);
      }
    }
  };

  const handleCellPress = (row: number, col: number) => {
    if (mode === 'flag' && !board[row]?.[col]?.revealed) {
      toggleFlag(row, col);
    } else {
      revealOrChordCell(row, col);
    }
  };

  const handleDifficultyChange = (nextDiff: Difficulty) => {
    setDifficulty(nextDiff);
    resetBoard(nextDiff);
  };

  const handleOpenMathHint = () => {
    if (status === 'won' || status === 'lost') return;
    soundEngine.playUiClick();
    setMathHint(generateMinesweeperMathHint(difficulty, recentHintExprs));
    triggerPetReaction('thinking', '¡Resuelve este problema de matemáticas para ganar una pista!');
  };

  const handleAnswerMathHint = (choice: number) => {
    if (!mathHint) return;
    if (choice === mathHint.answer) {
      let workingBoard = board.map((r) => r.map((c) => ({ ...c })));
      if (!minesPlaced) {
        const sr = Math.floor(spec.rows / 2);
        const sc = Math.floor(spec.cols / 2);
        workingBoard = populateMines(workingBoard, spec.rows, spec.cols, spec.mines, sr, sc);
        setMinesPlaced(true);
      }
      if (status === 'ready') setStatus('playing');

      const safeCandidates: [number, number][] = [];
      const mineCandidates: [number, number][] = [];
      for (let r = 0; r < spec.rows; r++) {
        for (let c = 0; c < spec.cols; c++) {
          const cell = workingBoard[r][c];
          if (!cell.revealed && !cell.flagged) {
            if (cell.isMine) mineCandidates.push([r, c]);
            else safeCandidates.push([r, c]);
          }
        }
      }

      if (safeCandidates.length > 0) {
        const [sr, sc] = safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
        floodReveal(workingBoard, sr, sc, spec.rows, spec.cols);
        soundEngine.playExerciseSuccess();
        let safeNow = 0;
        for (let r = 0; r < spec.rows; r++) {
          for (let c = 0; c < spec.cols; c++) {
            if (workingBoard[r][c].revealed && !workingBoard[r][c].isMine) safeNow++;
          }
        }
        setMathHint(null);
        if (safeNow >= totalSafeCells) {
          triggerWinSequence(workingBoard);
        } else {
          setBoard(workingBoard);
          triggerPetReaction('arm_cheer', `¡Exacto (${choice})! ¡Te revelé una zona segura! 💡`);
        }
      } else if (mineCandidates.length > 0) {
        const [mr, mc] = mineCandidates[Math.floor(Math.random() * mineCandidates.length)];
        workingBoard[mr][mc].flagged = true;
        soundEngine.playExerciseSuccess();
        setBoard(workingBoard);
        setMathHint(null);
        triggerPetReaction('arm_cheer', `¡Genial (${choice})! ¡Marqué una mina con bandera 🚩!`);
      } else {
        setMathHint(null);
      }
    } else {
      soundEngine.playGentleOops();
      setMathHint(null);
      triggerPetReaction('angry', `¡Casi! ${choice} no era correcto. ¡Intenta otra pista!`);
    }
  };

  const cellSizeCls =
    difficulty === 'hard'
      ? 'w-7 h-7 sm:w-9 sm:h-9 text-xs sm:text-sm rounded-lg'
      : difficulty === 'medium'
      ? 'w-8 h-8 sm:w-10 sm:h-10 text-sm sm:text-base rounded-xl'
      : 'w-9 h-9 sm:w-11 sm:h-11 text-base sm:text-lg rounded-xl';

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const faceIcon = status === 'won' ? '😎' : status === 'lost' ? '💥' : '🙂';

  return (
    <div
      className={`min-h-screen w-full bg-gradient-to-b from-slate-100 via-sky-50 to-emerald-50 p-3 sm:p-5 flex flex-col items-center relative overflow-x-hidden ${
        status === 'lost' && explosionKey > 0 && !accessibility.calmMotion
          ? 'animate-screen-blast'
          : ''
      }`}
    >
      <CelebrationBurst
        triggerKey={burstKey}
        label="¡Mina Despejada! 🎉"
        calmMotion={accessibility.calmMotion}
      />

      {/* Top Navigation & Difficulty Bar */}
      <div className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-3 mb-4">
        <ToyButton color="white" size="sm" onClick={() => onBack(status === 'lost')}>
          <ArrowLeft className="w-4 h-4" />
          Volver al Parque
        </ToyButton>

        <div className="flex items-center gap-2 bg-white px-4 py-1.5 rounded-2xl border-2 border-b-4 border-rose-300 shadow-sm">
          <Bomb className="w-5 h-5 text-rose-500" />
          <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            Buscaminas Explosivo
          </h1>
        </div>

        <DifficultySelector
          value={difficulty}
          onChange={handleDifficultyChange}
          unlockedLevels={unlockedLevels}
          onLockedClick={(lvl) =>
            triggerPetReaction(
              'thinking',
              `¡Gana una partida en Fácil primero para desbloquear ${
                lvl === 'medium' ? 'Medio' : 'Difícil'
              }!`
            )
          }
        />
      </div>

      {/* Main Arena Grid */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-4 items-start">
        {/* Left: Minesweeper Board Card */}
        <div
          className={`relative z-10 bg-white rounded-3xl border-4 border-sky-200 shadow-xl p-4 sm:p-5 flex flex-col items-center ${
            status === 'lost' && explosionKey > 0 && !accessibility.calmMotion
              ? 'animate-mine-shake'
              : ''
          }`}
        >
          {/* Classic Minesweeper HUD Strip */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2.5 bg-slate-900 text-white rounded-2xl p-3 border-b-4 border-slate-950 mb-4">
            <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              <Bomb className="w-4 h-4 text-rose-400" />
              <span className="font-mono font-extrabold text-base sm:text-lg tabular-nums text-rose-300">
                {String(Math.max(-99, remainingMines)).padStart(2, '0')}
              </span>
              <span className="text-xs font-bold text-slate-300 hidden sm:inline">Minas</span>
            </div>

            {/* Interactive Smiley Reset Button */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                resetBoard(difficulty);
              }}
              aria-label="Reiniciar tablero"
              className="px-4 py-1.5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-400 border-2 border-b-4 border-amber-700 active:border-b-2 active:translate-y-[2px] text-xl sm:text-2xl shadow-md cursor-pointer select-none"
            >
              {faceIcon}
            </button>

            <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              <Clock className="w-4 h-4 text-sky-400" />
              <span className="font-mono font-extrabold text-base sm:text-lg tabular-nums text-sky-300">
                {formatTimer(seconds)}
              </span>
            </div>
          </div>

          {/* Touch-Friendly Reveal / Flag Mode Switcher + Progress */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="inline-flex bg-slate-100 p-1 rounded-2xl border-2 border-slate-200 gap-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setMode('reveal');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                  mode === 'reveal'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Search className="w-4 h-4" />
                Descubrir
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setMode('flag');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                  mode === 'flag'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Flag className="w-4 h-4" />
                Bandera 🚩
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-xs sm:text-sm font-extrabold text-emerald-700 bg-emerald-50 border-2 border-emerald-200 px-3 py-1.5 rounded-xl tabular-nums">
                Seguras: {revealedSafeCount}/{totalSafeCells}
              </div>
              <ToyButton
                color="amber"
                size="sm"
                disabled={status === 'won' || status === 'lost'}
                onClick={handleOpenMathHint}
              >
                <Lightbulb className="w-4 h-4" />
                Pista (Mate)
              </ToyButton>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setShowRules((v) => !v);
                }}
                className="p-2 rounded-xl bg-sky-50 border-2 border-sky-200 text-sky-700 hover:bg-sky-100 cursor-pointer"
                aria-label="Cómo jugar Buscaminas"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  speakText(petMsg, 'es-ES', muted);
                }}
                className="p-2 rounded-xl bg-amber-50 border-2 border-amber-200 text-amber-700 hover:bg-amber-100 cursor-pointer"
                aria-label="Escuchar"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {showRules && (
            <div className="w-full mb-4 bg-sky-50 border-2 border-sky-200 rounded-2xl p-3 text-xs sm:text-sm font-bold text-slate-700 space-y-1">
              <p>1. Toca cualquier casilla para empezar (tu primer toque siempre es seguro).</p>
              <p>2. Cada número indica cuántas minas hay en las 8 casillas alrededor.</p>
              <p>3. Usa el botón Bandera 🚩 (o clic derecho) para marcar minas sospechosas.</p>
              <p>4. Truco pro: si tocas un número que ya tiene sus banderas puestas, ¡abre las vecinas!</p>
            </div>
          )}

          {/* Minesweeper Tactile Grid */}
          <div className="relative p-2.5 sm:p-3.5 bg-slate-200 rounded-2xl border-4 border-slate-300 shadow-inner overflow-x-auto max-w-full">
            <div
              className="grid gap-1 sm:gap-1.5"
              style={{ gridTemplateColumns: `repeat(${spec.cols}, minmax(0, 1fr))` }}
            >
              {board.map((row) =>
                row.map((cell) => {
                  const isWrongFlag = status === 'lost' && cell.flagged && !cell.isMine;
                  const canChordHighlight = cell.revealed && cell.adjacent > 0 && status === 'playing';

                  let cellClasses =
                    'bg-gradient-to-b from-sky-400 to-sky-500 border-2 border-b-[4px] border-sky-700 hover:from-sky-300 hover:to-sky-500 active:border-b-2 active:translate-y-[1px] text-white';

                  if (cell.detonated) {
                    cellClasses =
                      'bg-gradient-to-b from-rose-500 to-red-600 border-2 border-red-900 text-white animate-pulse';
                  } else if (isWrongFlag) {
                    cellClasses = 'bg-rose-100 border-2 border-rose-400 text-rose-700';
                  } else if (cell.revealed && cell.isMine) {
                    cellClasses = 'bg-amber-100 border-2 border-rose-400 text-slate-900';
                  } else if (cell.revealed) {
                    cellClasses = `bg-white border border-slate-300 shadow-inner ${
                      canChordHighlight ? 'hover:bg-sky-50' : ''
                    }`;
                  } else if (cell.flagged) {
                    cellClasses =
                      'bg-gradient-to-b from-amber-300 to-amber-400 border-2 border-b-[4px] border-amber-700 text-rose-600';
                  }

                  return (
                    <button
                      key={`${cell.row}-${cell.col}`}
                      type="button"
                      disabled={status === 'won' || status === 'lost'}
                      onClick={() => handleCellPress(cell.row, cell.col)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        toggleFlag(cell.row, cell.col);
                      }}
                      aria-label={`Fila ${cell.row + 1} Columna ${cell.col + 1}`}
                      className={`${cellSizeCls} font-display font-extrabold flex items-center justify-center select-none cursor-pointer transition-transform ${cellClasses}`}
                    >
                      {isWrongFlag ? (
                        <span className="leading-none">❌</span>
                      ) : !cell.revealed ? (
                        cell.flagged ? (
                          <span className="leading-none drop-shadow-sm">🚩</span>
                        ) : null
                      ) : cell.isMine ? (
                        <span className="leading-none">{cell.detonated ? '💥' : '💣'}</span>
                      ) : cell.adjacent > 0 ? (
                        <span className={NUMBER_COLORS[cell.adjacent] || 'text-slate-800'}>
                          {cell.adjacent}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>

            {/* Fiery Explosion Blast Overlay inside the Board on Loss */}
            {status === 'lost' && explosionKey > 0 && !accessibility.calmMotion && (
              <div
                key={`blast-${explosionKey}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl"
              >
                <div
                  className="animate-explosion-flash w-52 h-52 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(251,191,36,0.9) 35%, rgba(239,68,68,0.7) 68%, rgba(239,68,68,0) 100%)',
                  }}
                />
                <div className="animate-explosion-ring absolute w-48 h-48 rounded-full border-8 border-amber-300/90 shadow-2xl" />
                <div
                  className="animate-explosion-ring absolute w-36 h-36 rounded-full border-8 border-rose-500/80"
                  style={{ animationDelay: '120ms' }}
                />
              </div>
            )}
          </div>

          {/* Win Outcome Banner */}
          {status === 'won' && (
            <div className="mt-4 w-full bg-gradient-to-r from-emerald-400 to-teal-500 text-white rounded-2xl p-4 border-2 border-emerald-700 shadow-lg flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Trophy className="w-8 h-8 text-yellow-200 shrink-0" />
                <div>
                  <p className="font-display text-lg font-extrabold">
                    ¡Misión Completada en {formatTimer(seconds)}!
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-emerald-50">
                    Ganaste +{spec.stars} ⭐ y +{spec.gems} 💎 para la tienda
                  </p>
                </div>
              </div>
              <ToyButton color="amber" size="md" onClick={() => resetBoard(difficulty)}>
                <RotateCcw className="w-4 h-4" />
                Jugar Otra Ronda
              </ToyButton>
            </div>
          )}
        </div>

        {/* Right: Live 3D Companion + Stats */}
        <div className="relative z-20 bg-white rounded-3xl border-4 border-sky-200 shadow-xl p-4 flex flex-col items-center gap-3">
          <KiboCompanionWidget
            customization={customization}
            reaction={reaction}
            reactionTrigger={reactionTrigger}
            calmMotion={accessibility.calmMotion}
            message={petMsg}
            onTapPet={() =>
              triggerPetReaction('happy', '¡Concéntrate en los números, yo vigilo las banderas!')
            }
          />

          <div className="w-full bg-amber-50 border-2 border-amber-200 rounded-2xl p-3 space-y-1.5 text-xs sm:text-sm font-bold text-slate-700">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-amber-800">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                Premio Victoria:
              </span>
              <span className="font-extrabold text-amber-900">
                +{spec.stars} ⭐ · +{spec.gems} 💎
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sky-800">
                <Sparkles className="w-4 h-4 text-sky-500" />
                Nivel Actual:
              </span>
              <span className="font-extrabold text-sky-900">{spec.label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen Broken Glass Shatter + Smoke + Centered Outcome Modal on Loss (Zero Scrolling Required!) */}
      {status === 'lost' && (
        <div
          key={`shatter-${explosionKey}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden bg-slate-950/55"
        >
          {/* Radial Cracked Glass Screen Overlay */}
          {!accessibility.calmMotion && (
            <>
              <svg
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full animate-glass-crack"
              >
                <defs>
                  <radialGradient id="glassImpact" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
                    <stop offset="18%" stopColor="rgba(224,242,254,0.22)" />
                    <stop offset="65%" stopColor="rgba(186,230,253,0.08)" />
                    <stop offset="100%" stopColor="rgba(15,23,42,0.25)" />
                  </radialGradient>
                </defs>
                <rect width="1000" height="1000" fill="url(#glassImpact)" />
                {/* Main radial shatter cracks */}
                <g stroke="rgba(255,255,255,0.88)" strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <path d="M500 500 L460 390 L380 260 L270 110 L180 0" strokeWidth="4.5" />
                  <path d="M500 500 L545 385 L620 250 L740 120 L860 0" strokeWidth="4" />
                  <path d="M500 500 L640 460 L790 420 L920 350 L1000 290" strokeWidth="4.2" />
                  <path d="M500 500 L635 550 L780 650 L910 770 L1000 880" strokeWidth="4.5" />
                  <path d="M500 500 L535 645 L585 790 L640 930 L680 1000" strokeWidth="3.8" />
                  <path d="M500 500 L440 650 L360 800 L260 935 L190 1000" strokeWidth="4.2" />
                  <path d="M500 500 L355 545 L210 610 L80 690 L0 760" strokeWidth="4" />
                  <path d="M500 500 L365 445 L220 365 L90 270 L0 190" strokeWidth="4.4" />
                  <path d="M500 500 L500 320 L485 160 L515 0" strokeWidth="3.2" />
                  <path d="M500 500 L310 500 L140 480 L0 510" strokeWidth="3.2" />
                  <path d="M500 500 L690 505 L850 530 L1000 500" strokeWidth="3.4" />
                  {/* Concentric spiderweb rings & cross fractures */}
                  <path d="M460 390 L500 365 L545 385 L640 460 L635 550 L535 645 L440 650 L355 545 L365 445 Z" strokeWidth="2.8" opacity="0.9" />
                  <path d="M380 260 L485 210 L620 250 L790 420 L780 650 L585 790 L360 800 L210 610 L220 365 Z" strokeWidth="2.4" opacity="0.72" />
                  <path d="M270 110 L485 80 L740 120 L920 350 L910 770 L640 930 L260 935 L80 690 L90 270 Z" strokeWidth="1.9" opacity="0.52" />
                </g>
              </svg>

              {/* Flying Broken Glass Shards & Smoke Clouds */}
              {[
                { gx: '-340px', gy: '-260px', gr: '-220deg', delay: '20ms', w: 54, h: 40 },
                { gx: '320px', gy: '-280px', gr: '260deg', delay: '40ms', w: 48, h: 52 },
                { gx: '-420px', gy: '-40px', gr: '-180deg', delay: '50ms', w: 60, h: 36 },
                { gx: '410px', gy: '-55px', gr: '195deg', delay: '30ms', w: 52, h: 46 },
                { gx: '-280px', gy: '140px', gr: '-310deg', delay: '70ms', w: 46, h: 44 },
                { gx: '310px', gy: '150px', gr: '290deg', delay: '60ms', w: 58, h: 38 },
                { gx: '-140px', gy: '-340px', gr: '-150deg', delay: '10ms', w: 42, h: 48 },
                { gx: '160px', gy: '-320px', gr: '210deg', delay: '45ms', w: 46, h: 38 },
                { gx: '-95px', gy: '210px', gr: '-240deg', delay: '80ms', w: 50, h: 35 },
                { gx: '115px', gy: '195px', gr: '175deg', delay: '75ms', w: 44, h: 50 },
              ].map((sh, idx) => (
                <div
                  key={`shard-${idx}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute animate-glass-shard"
                  style={
                    {
                      width: `${sh.w}px`,
                      height: `${sh.h}px`,
                      clipPath:
                        idx % 2 === 0
                          ? 'polygon(12% 0%, 100% 28%, 68% 100%, 0% 62%)'
                          : 'polygon(48% 0%, 100% 66%, 18% 100%, 0% 24%)',
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(186,230,253,0.68) 55%, rgba(224,242,254,0.35) 100%)',
                      border: '2px solid rgba(255,255,255,0.9)',
                      boxShadow: '0 6px 18px rgba(56,189,248,0.35)',
                      '--gx': sh.gx,
                      '--gy': sh.gy,
                      '--gr': sh.gr,
                      animationDelay: sh.delay,
                    } as React.CSSProperties
                  }
                />
              ))}

              {[
                { sx: '-130px', sy: '-140px', delay: '40ms' },
                { sx: '135px', sy: '-150px', delay: '110ms' },
                { sx: '-160px', sy: '-50px', delay: '170ms' },
                { sx: '155px', sy: '-65px', delay: '220ms' },
              ].map((puff, i) => (
                <div
                  key={`smoke-${i}`}
                  aria-hidden="true"
                  className="animate-smoke-puff pointer-events-none absolute w-28 h-28 rounded-full bg-slate-200/80 border-2 border-white/60"
                  style={
                    {
                      '--sx': puff.sx,
                      '--sy': puff.sy,
                      animationDelay: puff.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </>
          )}

          {/* Full-Screen Centered Action Card (Always Visible Without Scrolling!) */}
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl border-4 border-b-[8px] border-rose-500 shadow-2xl p-6 text-center flex flex-col items-center gap-3.5 animate-glass-modal">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 border-3 border-rose-800 flex items-center justify-center text-4xl shadow-lg">
              💥
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-rose-600 leading-tight">
              ¡KABUUUM! ¡Vidrio Roto!
            </h2>
            <p className="text-sm sm:text-base font-bold text-slate-700 leading-snug">
              Pisaste una mina escondida y{' '}
              <span className="font-black text-slate-900">{customization.name}</span> salió
              volando por la pantalla.
            </p>
            <div className="text-xs font-extrabold text-slate-600 bg-slate-100 px-3.5 py-1.5 rounded-full">
              Casillas seguras despejadas: {revealedSafeCount}/{totalSafeCells} · Tiempo:{' '}
              {formatTimer(seconds)}
            </div>
            <div className="flex flex-col w-full gap-2.5 mt-1">
              <ToyButton
                color="amber"
                size="lg"
                className="w-full"
                onClick={() => onBack(true)}
              >
                <Rocket className="w-5 h-5" />
                ¡Salir Volando al Parque!
              </ToyButton>
              <ToyButton
                color="emerald"
                size="lg"
                className="w-full"
                onClick={() => resetBoard(difficulty)}
              >
                <RotateCcw className="w-5 h-5" />
                Reintentar Tablero
              </ToyButton>
            </div>
          </div>
        </div>
      )}

      {/* Math Hint Challenge Modal */}
      {mathHint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-sm bg-white rounded-3xl border-4 border-b-[8px] border-amber-400 shadow-2xl p-6 text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center text-amber-600">
              <Lightbulb className="w-8 h-8" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-slate-900">
                💡 Pista Matemática
              </h2>
              <p className="text-xs font-bold text-slate-600 mt-1">
                Resuelve el cálculo para revelar una zona segura:
              </p>
            </div>
            <div className="w-full bg-amber-50 border-2 border-amber-200 rounded-2xl py-3 px-4 font-mono text-xl sm:text-2xl font-black text-amber-950">
              {mathHint.question}
            </div>
            <div className="grid grid-cols-2 gap-3 w-full">
              {mathHint.options.map((opt) => (
                <ToyButton
                  key={opt}
                  color="sky"
                  size="lg"
                  onClick={() => handleAnswerMathHint(opt)}
                >
                  {opt}
                </ToyButton>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMathHint(null)}
              className="text-xs font-extrabold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
