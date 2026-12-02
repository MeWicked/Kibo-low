import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Flame,
  Grid2X2,
  Headphones,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  ENGLISH_LISTENING_POOL,
  ENGLISH_MEMORY_PAIRS,
  ENGLISH_SENTENCE_POOL,
  ENGLISH_VOCAB_SEEDS,
  EnglishChallenge,
} from '../../data/gameContent';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { AccessibilitySettings, Difficulty, PetCustomization, PetReaction } from '../../types/game';
import { pickRandomExercises, shuffleArray } from '../../utils/exerciseGenerators';
import { soundEngine, speakText } from '../../utils/soundEffects';
import { CelebrationBurst } from '../ui/CelebrationBurst';
import { DifficultySelector, ToyButton } from '../ui/ToyButton';

interface Props {
  customization: PetCustomization;
  accessibility: AccessibilitySettings;
  muted: boolean;
  unlockedLevels: Difficulty[];
  onCompleteLesson: (starsEarned: number, xpEarned: number, completedDifficulty: Difficulty) => void;
  onBack: () => void;
}

interface MemoryCard {
  uid: string;
  pairId: string;
  kind: 'word' | 'emoji';
  display: string;
  speakWord: string;
}

function buildDeck(pairCount: number): MemoryCard[] {
  const chosen = pickRandomExercises(ENGLISH_MEMORY_PAIRS, pairCount);
  const deck: MemoryCard[] = [];
  chosen.forEach((p) => {
    deck.push({ uid: `${p.id}-w`, pairId: p.id, kind: 'word', display: p.word, speakWord: p.word });
    deck.push({ uid: `${p.id}-e`, pairId: p.id, kind: 'emoji', display: p.emoji, speakWord: p.word });
  });
  return shuffleArray(deck);
}

function buildVocabRound(difficulty: Difficulty): EnglishChallenge[] {
  const pool = ENGLISH_VOCAB_SEEDS.filter((v) => v.difficulty === difficulty);
  const picked = pickRandomExercises(pool, 10);
  return picked.map((target, idx) => {
    const distractors = shuffleArray(ENGLISH_VOCAB_SEEDS.filter((v) => v.id !== target.id)).slice(0, 3);
    const options = shuffleArray([target, ...distractors]).map((o) => ({
      id: o.id,
      label: o.spanish,
      emoji: o.emoji,
      color: o.color,
    }));
    return {
      id: `voc_${target.id}_${idx}`,
      difficulty,
      type: 'vocab',
      promptEs: `¿Qué significa "${target.word}" en español?`,
      englishTarget: target.word,
      phoneticHint: target.phonetic,
      options,
      correctId: target.id,
    };
  });
}

type EnglishMode = 'adventure' | 'sentences' | 'listening' | 'memory';

export const EnglishAdventureGame: React.FC<Props> = ({
  customization,
  accessibility,
  muted,
  unlockedLevels,
  onCompleteLesson,
  onBack,
}) => {
  const [mode, setMode] = useState<EnglishMode>('adventure');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [roundSeed, setRoundSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [pickedLetter, setPickedLetter] = useState<string | null>(null);
  const [builtWords, setBuiltWords] = useState<string[]>([]);
  const [isCorrect, setIsCorrect] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [reaction, setReaction] = useState<PetReaction>('idle');
  const [petMsg, setPetMsg] = useState('¡Elige un modo de Inglés y supera 10 retos aleatorios!');
  const [streak, setStreak] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [burstLabel, setBurstLabel] = useState('Awesome!');
  const advanceTimerRef = useRef<number | null>(null);

  const pairCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const [deck, setDeck] = useState<MemoryCard[]>(() => buildDeck(pairCount));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [memoryDone, setMemoryDone] = useState(false);

  const vocabList = useMemo(
    () => buildVocabRound(difficulty),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );

  const sentenceList = useMemo(
    () =>
      pickRandomExercises(
        ENGLISH_SENTENCE_POOL.filter((s) => s.difficulty === difficulty),
        10
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );

  const listeningList = useMemo(
    () =>
      pickRandomExercises(
        ENGLISH_LISTENING_POOL.filter((l) => l.difficulty === difficulty),
        10
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );

  const activeTotal =
    mode === 'adventure'
      ? vocabList.length
      : mode === 'sentences'
      ? sentenceList.length
      : mode === 'listening'
      ? listeningList.length
      : pairCount;

  const currentVocab = vocabList[index] ?? vocabList[0];
  const currentSentence = sentenceList[index] ?? sentenceList[0];
  const currentListening = listeningList[index] ?? listeningList[0];

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };
  useEffect(() => clearAdvanceTimer, []);

  useEffect(() => {
    clearAdvanceTimer();
    setIndex(0);
    setPickedOptionId(null);
    setPickedLetter(null);
    setBuiltWords([]);
    setIsCorrect(false);
    setRoundDone(false);
    setReaction('idle');
    setDeck(buildDeck(pairCount));
    setFlippedUids([]);
    setMatchedPairs([]);
    setMemoryDone(false);
    const msgs: Record<EnglishMode, string> = {
      adventure: '¡Escucha la palabra en inglés y toca el dibujo correcto!',
      sentences: '¡Ordena los bloques para formar la frase en inglés!',
      listening: '¡Escucha el audio y completa la letra que falta!',
      memory: '¡Encuentra cada palabra en inglés con su dibujo!',
    };
    setPetMsg(msgs[mode]);
  }, [difficulty, mode, pairCount, roundSeed]);

  const speechTarget =
    mode === 'adventure'
      ? currentVocab?.englishTarget
      : mode === 'sentences'
      ? currentSentence?.englishTarget
      : mode === 'listening'
      ? currentListening?.word.toLowerCase()
      : '';

  useEffect(() => {
    if (mode !== 'memory' && accessibility.autoVoice && speechTarget && !roundDone) {
      speakText(speechTarget, 'en-US', muted);
    }
  }, [mode, speechTarget, accessibility.autoVoice, muted, roundDone]);

  const handleNext = () => {
    clearAdvanceTimer();
    if (index + 1 < activeTotal) {
      setIndex((i) => i + 1);
      setPickedOptionId(null);
      setPickedLetter(null);
      setBuiltWords([]);
      setIsCorrect(false);
      setReaction('happy');
      setPetMsg('¡Muy bien! Siguiente reto de Inglés.');
    } else {
      const bonus = difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22;
      soundEngine.playRoundComplete();
      if (difficulty === 'easy') {
        window.setTimeout(() => soundEngine.playUnlock(), 420);
      }
      setRoundDone(true);
      setReaction('dance');
      setPetMsg(
        difficulty === 'easy'
          ? 'You unlocked Medium & Hard! ¡Ya desbloqueaste Medio y Difícil!'
          : 'You are an English Superstar! ¡10 retos completos!'
      );
      onCompleteLesson(bonus, bonus * 2, difficulty);
    }
  };

  const triggerWinBurst = (label: string, autoAdvance = true) => {
    setStreak((s) => s + 1);
    setBurstLabel(label);
    setBurstKey((k) => k + 1);
    if (autoAdvance) {
      clearAdvanceTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        handleNext();
      }, 1100);
    }
  };

  const handlePickVocab = (optId: string, label: string) => {
    if (isCorrect || !currentVocab) return;
    setPickedOptionId(optId);
    speakText(label, 'es-ES', muted);
    if (optId === currentVocab.correctId) {
      soundEngine.playSuccess();
      setIsCorrect(true);
      setReaction('excited');
      setPetMsg(`Awesome! "${currentVocab.englishTarget}" significa ${label}.`);
      triggerWinBurst(`¡${currentVocab.englishTarget}! +5 ⭐`, true);
    } else {
      setStreak(0);
      soundEngine.playGentleOops();
      setReaction('worried');
      setPetMsg(`¡Casi! "${label}" no es "${currentVocab.englishTarget}". ¡Escucha y prueba otra opción!`);
    }
  };

  const handleTapWord = (word: string) => {
    if (isCorrect || !currentSentence) return;
    soundEngine.playUiClick();
    speakText(word, 'en-US', muted);
    const next = [...builtWords, word];
    setBuiltWords(next);
    const assembled = next.join(' ');
    if (next.length === (currentSentence.sentenceWords?.length ?? 0)) {
      if (assembled === currentSentence.correctSentence) {
        soundEngine.playSuccess();
        setIsCorrect(true);
        setReaction('excited');
        setPetMsg(`Perfect sentence! "${assembled}"`);
        speakText(assembled, 'en-US', muted);
        triggerWinBurst('¡Frase Perfecta! +5 ⭐', true);
      } else {
        setStreak(0);
        soundEngine.playGentleOops();
        setReaction('sad');
        setPetMsg('El orden es un poquito diferente. ¡Toca Reiniciar y prueba de nuevo!');
      }
    }
  };

  const handlePickListeningLetter = (letter: string) => {
    if (isCorrect || !currentListening) return;
    setPickedLetter(letter);
    const targetLetter = currentListening.word[currentListening.missingIndex];
    if (letter === targetLetter) {
      soundEngine.playSuccess();
      setIsCorrect(true);
      setReaction('excited');
      speakText(currentListening.word.toLowerCase(), 'en-US', muted);
      setPetMsg(`Great spelling! "${currentListening.word}" = ${currentListening.spanish}`);
      triggerWinBurst(`¡${currentListening.word}! +5 ⭐`, true);
    } else {
      setStreak(0);
      soundEngine.playGentleOops();
      setReaction('worried');
      setPetMsg('¡Esa letra no encaja! Escucha de nuevo la pronunciación.');
    }
  };

  const handleCardTap = (card: MemoryCard) => {
    if (memoryDone || flippedUids.includes(card.uid) || matchedPairs.includes(card.pairId)) return;
    if (flippedUids.length >= 2) return;

    soundEngine.playUiClick();
    speakText(card.speakWord, 'en-US', muted);

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstUid, secondUid] = nextFlipped;
      const first = deck.find((c) => c.uid === firstUid);
      const second = deck.find((c) => c.uid === secondUid);
      if (first && second && first.pairId === second.pairId) {
        soundEngine.playExerciseSuccess();
        const nextMatched = [...matchedPairs, first.pairId];
        setMatchedPairs(nextMatched);
        setFlippedUids([]);
        setReaction('excited');
        setPetMsg(`Great match! "${first.speakWord}"`);
        triggerWinBurst(`¡${first.speakWord}! +5 ⭐`, false);
        if (nextMatched.length === pairCount) {
          const bonus = difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22;
          soundEngine.playRoundComplete();
          if (difficulty === 'easy') {
            window.setTimeout(() => soundEngine.playUnlock(), 420);
          }
          setMemoryDone(true);
          setReaction('dance');
          setPetMsg(
            difficulty === 'easy'
              ? '¡Memorama completo! ¡Desbloqueaste Medio y Difícil!'
              : '¡Completaste todo el Memorama en Inglés!'
          );
          onCompleteLesson(bonus, bonus * 2, difficulty);
        }
      } else {
        setStreak(0);
        setTimeout(() => {
          setFlippedUids([]);
        }, 700);
      }
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-emerald-200 via-teal-50 to-sky-100 p-4 sm:p-6 flex flex-col">
      <CelebrationBurst
        triggerKey={burstKey}
        label={burstLabel}
        streak={streak}
        calmMotion={accessibility.calmMotion}
      />
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 mb-3">
        <ToyButton color="white" size="md" onClick={onBack}>
          <ArrowLeft className="w-5 h-5 text-emerald-600" />
          Volver al Parque 3D
        </ToyButton>

        <DifficultySelector
          value={difficulty}
          onChange={setDifficulty}
          unlockedLevels={unlockedLevels}
          onLockedClick={(lvl) => {
            setReaction('thinking');
            setPetMsg(
              `El nivel ${lvl === 'medium' ? 'Medio' : 'Difícil'} está bloqueado. ¡Completa primero el nivel Fácil!`
            );
          }}
        />

        <div className="flex items-center gap-2">
          {streak >= 2 && (
            <div className="bg-gradient-to-r from-orange-400 to-rose-500 text-white px-3 py-2 rounded-2xl border-2 border-b-4 border-rose-700 text-xs font-extrabold flex items-center gap-1 shadow">
              <Flame className="w-4 h-4 fill-yellow-200 text-yellow-100" />
              x{streak}
            </div>
          )}
          <div className="text-sm font-extrabold text-emerald-950 bg-white px-4 py-2 rounded-2xl border-2 border-b-4 border-emerald-300 shadow-sm tabular-nums">
            {mode === 'memory'
              ? `Parejas ${matchedPairs.length} / ${pairCount}`
              : `Reto ${Math.min(index + 1, activeTotal)} / ${activeTotal}`}
          </div>
        </div>
      </div>

      {/* 4 English Modes */}
      <div className="max-w-5xl w-full mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        <ToyButton color={mode === 'adventure' ? 'emerald' : 'white'} size="sm" onClick={() => setMode('adventure')}>
          <BookOpen className="w-4 h-4" />
          Vocabulario (10)
        </ToyButton>
        <ToyButton color={mode === 'sentences' ? 'indigo' : 'white'} size="sm" onClick={() => setMode('sentences')}>
          <MessageSquareQuote className="w-4 h-4" />
          Armar Frases (10)
        </ToyButton>
        <ToyButton color={mode === 'listening' ? 'amber' : 'white'} size="sm" onClick={() => setMode('listening')}>
          <Headphones className="w-4 h-4" />
          Escucha y Letras (10)
        </ToyButton>
        <ToyButton color={mode === 'memory' ? 'sky' : 'white'} size="sm" onClick={() => setMode('memory')}>
          <Grid2X2 className="w-4 h-4" />
          Memorama
        </ToyButton>
      </div>

      <div className="max-w-5xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 flex flex-col items-center bg-white rounded-3xl border-3 border-b-[6px] border-emerald-300 p-5 shadow-lg">
          <KiboCompanionWidget
            customization={customization}
            reaction={reaction}
            calmMotion={accessibility.calmMotion}
            message={petMsg}
            onTapPet={() => {
              soundEngine.playPetGiggle();
              speakText('Hello friend! Let us learn English!', 'en-US', muted);
              setReaction('happy');
            }}
          />
          {mode !== 'memory' && speechTarget && (
            <ToyButton
              color="emerald"
              size="lg"
              className="mt-4 w-full"
              onClick={() => speakText(speechTarget, 'en-US', muted)}
            >
              <Volume2 className="w-5 h-5" />
              Escuchar en Inglés
            </ToyButton>
          )}
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl border-3 border-b-[6px] border-emerald-300 p-5 sm:p-7 shadow-lg">
          {mode === 'memory' ? (
            memoryDone ? (
              <div className="py-10 text-center flex flex-col items-center gap-4">
                <Trophy className="w-16 h-16 text-amber-500" />
                <h2 className="text-3xl font-extrabold text-slate-900">¡Memorama Ganado!</h2>
                <div className="flex items-center gap-2 text-lg font-extrabold text-amber-700 bg-amber-50 px-5 py-2.5 rounded-2xl border-2 border-amber-300">
                  <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                  +{difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22} ⭐ · +
                  {difficulty === 'hard' ? 15 : difficulty === 'medium' ? 10 : 6} 💎
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  <ToyButton color="emerald" size="lg" onClick={() => setRoundSeed((s) => s + 1)}>
                    Nuevo Tablero Aleatorio
                  </ToyButton>
                  <ToyButton color="sky" size="lg" onClick={onBack}>
                    Volver al Parque
                  </ToyButton>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 mb-3">
                  Empareja cada palabra en inglés con su dibujo
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {deck.map((card) => {
                    const isFlipped =
                      flippedUids.includes(card.uid) || matchedPairs.includes(card.pairId);
                    const isMatched = matchedPairs.includes(card.pairId);
                    return (
                      <button
                        key={card.uid}
                        type="button"
                        onClick={() => handleCardTap(card)}
                        className={`h-24 sm:h-28 rounded-2xl border-3 border-b-[6px] flex items-center justify-center p-2 cursor-pointer transition-all active:translate-y-[3px] ${
                          isMatched
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                            : isFlipped
                            ? 'bg-amber-50 border-amber-400 text-slate-900'
                            : 'bg-gradient-to-b from-sky-400 to-sky-500 border-sky-700 text-white'
                        }`}
                      >
                        {isFlipped ? (
                          <span className={card.kind === 'emoji' ? 'text-4xl' : 'text-lg sm:text-xl font-extrabold'}>
                            {card.display}
                          </span>
                        ) : (
                          <span className="text-2xl font-extrabold">?</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          ) : roundDone ? (
            <div className="py-10 text-center flex flex-col items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-emerald-100 border-4 border-emerald-300 flex items-center justify-center text-emerald-600 shadow">
                <Trophy className="w-11 h-11" />
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900">
                ¡10 Retos de Inglés Completados!
              </h2>
              {difficulty === 'easy' && (
                <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-900 px-4 py-2 rounded-2xl text-sm font-extrabold">
                  🔓 ¡Desbloqueaste los niveles Medio y Difícil!
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                <div className="flex items-center gap-2 text-lg font-extrabold text-amber-700 bg-amber-50 px-4 py-2 rounded-2xl border-2 border-amber-300">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                  +{difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22} ⭐
                </div>
                <div className="flex items-center gap-2 text-lg font-extrabold text-cyan-700 bg-cyan-50 px-4 py-2 rounded-2xl border-2 border-cyan-300">
                  +{difficulty === 'hard' ? 15 : difficulty === 'medium' ? 10 : 6} 💎
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {difficulty === 'easy' && (
                  <ToyButton color="rose" size="lg" onClick={() => setDifficulty('hard')}>
                    <Sparkles className="w-5 h-5" />
                    ¡Ir al Nivel Difícil!
                  </ToyButton>
                )}
                <ToyButton color="emerald" size="lg" onClick={() => setRoundSeed((s) => s + 1)}>
                  <Sparkles className="w-5 h-5" />
                  10 Retos Nuevos
                </ToyButton>
                <ToyButton color="sky" size="lg" onClick={onBack}>
                  Volver al Parque
                </ToyButton>
              </div>
            </div>
          ) : mode === 'adventure' && currentVocab ? (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">{currentVocab.promptEs}</h2>
                <div className="mt-2 inline-flex flex-wrap items-center gap-3 bg-emerald-50 border-2 border-b-4 border-emerald-200 rounded-2xl px-4 py-2">
                  <span className="text-lg font-extrabold text-emerald-950">
                    &ldquo;{currentVocab.englishTarget}&rdquo;
                  </span>
                  <span className="text-sm font-bold text-emerald-700">
                    ({currentVocab.phoneticHint})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {currentVocab.options.map((opt) => {
                  const isPicked = pickedOptionId === opt.id;
                  const right = isPicked && opt.id === currentVocab.correctId;
                  const wrong = isPicked && opt.id !== currentVocab.correctId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePickVocab(opt.id, opt.label)}
                      style={{ backgroundColor: right ? '#22C55E' : wrong ? '#F43F5E' : opt.color }}
                      className={`relative overflow-hidden p-6 rounded-3xl border-3 border-b-[8px] transition-all flex flex-col items-center gap-2 cursor-pointer active:border-b-3 active:translate-y-[5px] shadow-md ${
                        right
                          ? 'border-emerald-700 text-white'
                          : wrong
                          ? 'border-rose-700 text-white'
                          : 'border-slate-300 hover:brightness-105 text-slate-900'
                      }`}
                    >
                      <span className="text-5xl sm:text-6xl drop-shadow-sm">{opt.emoji}</span>
                      <span className="text-lg sm:text-xl font-extrabold">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : mode === 'sentences' && currentSentence ? (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">{currentSentence.promptEs}</h2>
                <p className="text-sm font-bold text-emerald-700 mt-1">
                  Pronunciación guía: ({currentSentence.phoneticHint})
                </p>
              </div>
              <div className="min-h-[82px] rounded-3xl border-3 border-dashed border-emerald-300 bg-emerald-50/70 p-4 flex flex-wrap items-center gap-2.5">
                {builtWords.length === 0 ? (
                  <span className="text-sm font-bold text-emerald-700">
                    Toca las palabras en el orden correcto...
                  </span>
                ) : (
                  builtWords.map((w, idx) => (
                    <span
                      key={`${w}-${idx}`}
                      className="px-4 py-2 rounded-2xl bg-white border-2 border-b-4 border-emerald-400 text-lg font-extrabold text-slate-900 shadow-sm"
                    >
                      {w}
                    </span>
                  ))
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                {currentSentence.sentenceWords?.map((word, idx) => {
                  const usedCount = builtWords.filter((w) => w === word).length;
                  const totalCount = currentSentence.sentenceWords!.filter((w) => w === word).length;
                  const isUsed = usedCount >= totalCount;
                  return (
                    <ToyButton
                      key={`${word}-${idx}`}
                      color={isUsed ? 'slate' : 'amber'}
                      size="lg"
                      disabled={isUsed || isCorrect}
                      onClick={() => handleTapWord(word)}
                    >
                      {word}
                    </ToyButton>
                  );
                })}
                <ToyButton
                  color="white"
                  size="md"
                  onClick={() => {
                    setBuiltWords([]);
                    setIsCorrect(false);
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  Reiniciar
                </ToyButton>
              </div>
            </div>
          ) : currentListening ? (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="text-6xl">{currentListening.emoji}</div>
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Completa la palabra en inglés ({currentListening.spanish})
                </h2>
                <p className="text-sm font-bold text-amber-700 mt-1">
                  Sonido guía: &ldquo;{currentListening.phonetic}&rdquo;
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {currentListening.word.split('').map((ch, i) => {
                  const isMissing = i === currentListening.missingIndex;
                  const solved = isCorrect && isMissing;
                  return (
                    <span
                      key={`${ch}-${i}`}
                      className={`w-12 h-14 rounded-2xl border-3 border-b-[5px] flex items-center justify-center text-2xl font-extrabold ${
                        solved
                          ? 'bg-emerald-500 border-emerald-700 text-white'
                          : isMissing
                          ? 'bg-amber-100 border-amber-500 text-amber-800'
                          : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      {isMissing ? (isCorrect ? ch : '?') : ch}
                    </span>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
                {currentListening.letterChoices.map((letter) => {
                  const picked = pickedLetter === letter;
                  const right = picked && letter === currentListening.word[currentListening.missingIndex];
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => handlePickListeningLetter(letter)}
                      className={`py-4 rounded-2xl text-2xl font-extrabold border-2 border-b-[6px] transition-all cursor-pointer active:border-b-2 active:translate-y-[4px] shadow-md ${
                        picked
                          ? right
                            ? 'bg-emerald-500 border-emerald-700 text-white'
                            : 'bg-rose-500 border-rose-700 text-white'
                          : 'bg-amber-50 hover:bg-amber-100 border-amber-400 text-slate-900'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
