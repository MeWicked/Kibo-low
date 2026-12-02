import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HeartPulse,
  Salad,
  Search,
  Sparkles,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import anatomyImg from '../../assets/images/human_body_anatomy_1796133432951.jpg';
import {
  BODY_ORGANS,
  BODY_SYSTEMS_QUESTIONS,
  BodyOrgan,
  HEALTHY_HABITS,
} from '../../data/gameContent';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { AccessibilitySettings, Difficulty, PetCustomization, PetReaction } from '../../types/game';
import { pickRandomExercises, shuffleArray } from '../../utils/exerciseGenerators';
import { soundEngine, speakText } from '../../utils/soundEffects';
import { CelebrationBurst } from '../ui/CelebrationBurst';
import { DifficultySelector, ToyButton } from '../ui/ToyButton';

const ORGAN_HOTSPOTS: Record<string, { left: string; top: string; ring: string }> = {
  brain: { left: '50%', top: '8.5%', ring: 'border-pink-500 bg-pink-100/95' },
  lungs: { left: '55.5%', top: '26%', ring: 'border-sky-500 bg-sky-100/95' },
  heart: { left: '51%', top: '28%', ring: 'border-rose-500 bg-rose-100/95' },
  liver: { left: '46.5%', top: '34%', ring: 'border-amber-600 bg-amber-100/95' },
  stomach: { left: '53.5%', top: '36.5%', ring: 'border-orange-500 bg-orange-100/95' },
  kidneys: { left: '46%', top: '41%', ring: 'border-purple-600 bg-purple-100/95' },
  bones: { left: '34.5%', top: '36%', ring: 'border-slate-500 bg-slate-100/95' },
  muscles: { left: '63.5%', top: '35%', ring: 'border-red-500 bg-red-100/95' },
};

interface Props {
  customization: PetCustomization;
  accessibility: AccessibilitySettings;
  muted: boolean;
  unlockedLevels: Difficulty[];
  onCompleteLesson: (starsEarned: number, xpEarned: number, completedDifficulty: Difficulty) => void;
  onBack: () => void;
}

interface OrganQuizItem {
  id: string;
  targetOrganId: string;
  prompt: string;
}

type BodyMode = 'explore' | 'quiz' | 'systems' | 'habits';

export const HumanBodyGame: React.FC<Props> = ({
  customization,
  accessibility,
  muted,
  unlockedLevels,
  onCompleteLesson,
  onBack,
}) => {
  const [mode, setMode] = useState<BodyMode>('explore');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [roundSeed, setRoundSeed] = useState(0);
  const [selectedOrgan, setSelectedOrgan] = useState<BodyOrgan>(BODY_ORGANS[2]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const [habitIdx, setHabitIdx] = useState(0);
  const [habitAnswered, setHabitAnswered] = useState<boolean | null>(null);
  const [habitDone, setHabitDone] = useState(false);

  const [reaction, setReaction] = useState<PetReaction>('idle');
  const [petMsg, setPetMsg] = useState('¡Toca cualquier parte del cuerpo para ver cómo funciona!');
  const [streak, setStreak] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [burstLabel, setBurstLabel] = useState('¡Excelente!');
  const advanceTimerRef = useRef<number | null>(null);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };
  useEffect(() => clearAdvanceTimer, []);

  const quizCases = useMemo((): OrganQuizItem[] => {
    const cases: OrganQuizItem[] = [];
    BODY_ORGANS.forEach((organ) => {
      const basePrompt =
        difficulty === 'easy'
          ? organ.quizEasy
          : difficulty === 'medium'
          ? organ.quizMedium
          : organ.quizHard;
      cases.push({ id: `${organ.id}_base`, targetOrganId: organ.id, prompt: basePrompt });
      organ.extraClues?.forEach((c, idx) => {
        if (c.difficulty === difficulty) {
          cases.push({ id: `${organ.id}_ex_${idx}`, targetOrganId: organ.id, prompt: c.prompt });
        }
      });
    });
    return pickRandomExercises(cases, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [difficulty, roundSeed]);

  const systemsCases = useMemo(() => {
    const filtered = BODY_SYSTEMS_QUESTIONS.filter((q) => q.difficulty === difficulty);
    const extra = shuffleArray(BODY_SYSTEMS_QUESTIONS.filter((q) => q.difficulty !== difficulty)).slice(0, 4);
    return pickRandomExercises([...filtered, ...extra], 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [difficulty, roundSeed]);

  const habitsDeck = useMemo(
    () => pickRandomExercises(HEALTHY_HABITS, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundSeed]
  );

  const currentQuiz = quizCases[quizIndex] ?? quizCases[0];
  const currentSystemQ = systemsCases[quizIndex] ?? systemsCases[0];
  const currentHabit = habitsDeck[habitIdx] ?? habitsDeck[0];

  const handleOrganClick = (organ: BodyOrgan) => {
    setSelectedOrgan(organ);
    if (mode === 'explore') {
      soundEngine.playUiClick();
      setReaction('happy');
      setPetMsg(`${organ.nameEs}: ${organ.functionEs}`);
      if (accessibility.autoVoice) {
        speakText(`${organ.nameEs}. ${organ.functionEs}`, 'es-ES', muted);
      }
      return;
    }

    if ((mode === 'quiz' || mode === 'systems') && !quizDone) {
      const targetId =
        mode === 'quiz' ? currentQuiz?.targetOrganId : currentSystemQ?.targetOrganId;
      const total = mode === 'quiz' ? quizCases.length : systemsCases.length;
      if (!targetId) return;

      if (organ.id === targetId) {
        soundEngine.playExerciseSuccess();
        setReaction('excited');
        setStreak((s) => s + 1);
        setBurstLabel(`¡${organ.nameEs}! ${organ.emoji}`);
        setBurstKey((k) => k + 1);
        if (quizIndex + 1 < total) {
          setPetMsg(`¡Muy bien! ${organ.nameEs} es la respuesta correcta.`);
          setQuizIndex((i) => i + 1);
        } else {
          const bonus = difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22;
          soundEngine.playRoundComplete();
          if (difficulty === 'easy') {
            window.setTimeout(() => soundEngine.playUnlock(), 420);
          }
          setQuizDone(true);
          setReaction('dance');
          setPetMsg(
            difficulty === 'easy'
              ? '¡10 Casos superados! ¡Desbloqueaste Medio y Difícil!'
              : `¡Eres un Doctor ${customization.name} increíble!`
          );
          onCompleteLesson(bonus, bonus * 2, difficulty);
        }
      } else {
        setStreak(0);
        soundEngine.playGentleOops();
        setReaction('worried');
        setPetMsg(
          mode === 'systems' && currentSystemQ
            ? `Ese es ${organ.nameEs}. Pista: ${currentSystemQ.hintEs}`
            : `Ese es ${organ.nameEs}. ¡Lee de nuevo la pista médica!`
        );
      }
    }
  };

  const handleNextHabit = (idxOverride?: number) => {
    clearAdvanceTimer();
    const curIdx = idxOverride ?? habitIdx;
    if (curIdx + 1 < habitsDeck.length) {
      setHabitIdx(curIdx + 1);
      setHabitAnswered(null);
      setReaction('happy');
      setPetMsg('¡Siguiente hábito saludable!');
    } else {
      soundEngine.playRoundComplete();
      setHabitDone(true);
      setReaction('dance');
      setPetMsg('¡Completaste los 10 hábitos saludables!');
      onCompleteLesson(25, 50, 'easy');
    }
  };

  const handleHabitChoice = (choiceHealthy: boolean) => {
    if (habitDone || habitAnswered || !currentHabit) return;
    const isRight = choiceHealthy === currentHabit.healthy;
    setHabitAnswered(isRight);
    if (isRight) {
      soundEngine.playExerciseSuccess();
      setReaction('excited');
      setPetMsg(currentHabit.reasonEs);
      setStreak((s) => s + 1);
      setBurstLabel('¡Hábito Saludable! ⭐');
      setBurstKey((k) => k + 1);
      clearAdvanceTimer();
      const capturedIdx = habitIdx;
      advanceTimerRef.current = window.setTimeout(() => {
        handleNextHabit(capturedIdx);
      }, 1100);
    } else {
      setStreak(0);
      soundEngine.playGentleOops();
      setReaction('sad');
      setPetMsg(`¡Casi! ${currentHabit.reasonEs}`);
    }
  };

  const currentQuestionText =
    mode === 'systems' ? currentSystemQ?.promptEs ?? '' : currentQuiz?.prompt ?? '';

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-rose-200 via-orange-50 to-amber-100 p-4 sm:p-6 flex flex-col">
      <CelebrationBurst
        triggerKey={burstKey}
        label={burstLabel}
        streak={streak}
        calmMotion={accessibility.calmMotion}
      />
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 mb-4">
        <ToyButton color="white" size="md" onClick={onBack}>
          <ArrowLeft className="w-5 h-5 text-rose-500" />
          Volver al Parque 3D
        </ToyButton>

        <div className="flex flex-wrap items-center gap-2">
          <ToyButton
            color={mode === 'explore' ? 'rose' : 'slate'}
            size="sm"
            onClick={() => {
              setMode('explore');
              setQuizDone(false);
            }}
          >
            <Search className="w-4 h-4" />
            Explorar
          </ToyButton>
          <ToyButton
            color={mode === 'quiz' ? 'amber' : 'slate'}
            size="sm"
            onClick={() => {
              setMode('quiz');
              setQuizIndex(0);
              setQuizDone(false);
              setRoundSeed((s) => s + 1);
              setPetMsg('¡10 Casos Médicos aleatorios! Encuentra cada órgano.');
            }}
          >
            <HeartPulse className="w-4 h-4" />
            Doctor (10)
          </ToyButton>
          <ToyButton
            color={mode === 'systems' ? 'indigo' : 'slate'}
            size="sm"
            onClick={() => {
              setMode('systems');
              setQuizIndex(0);
              setQuizDone(false);
              setRoundSeed((s) => s + 1);
              setPetMsg('¡Nutrición y Sistemas! Conecta cada alimento o acción con su órgano.');
            }}
          >
            <Salad className="w-4 h-4" />
            Nutrición (10)
          </ToyButton>
          <ToyButton
            color={mode === 'habits' ? 'emerald' : 'slate'}
            size="sm"
            onClick={() => {
              setMode('habits');
              setHabitIdx(0);
              setHabitAnswered(null);
              setHabitDone(false);
              setRoundSeed((s) => s + 1);
              setPetMsg('¡Evalúa estos 10 hábitos aleatorios para cuidar tu cuerpo!');
            }}
          >
            <Sparkles className="w-4 h-4" />
            Hábitos (10)
          </ToyButton>
        </div>

        {(mode === 'quiz' || mode === 'systems') && (
          <DifficultySelector
            value={difficulty}
            unlockedLevels={unlockedLevels}
            onLockedClick={(lvl) => {
              setReaction('thinking');
              setPetMsg(
                `El nivel ${lvl === 'medium' ? 'Medio' : 'Difícil'} está bloqueado. ¡Completa primero el nivel Fácil!`
              );
            }}
            onChange={(lvl) => {
              setDifficulty(lvl);
              setQuizIndex(0);
              setQuizDone(false);
              setRoundSeed((s) => s + 1);
            }}
          />
        )}
      </div>

      {mode === 'habits' ? (
        <div className="max-w-4xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white rounded-3xl border-3 border-b-[6px] border-emerald-300 p-5 shadow-lg flex flex-col items-center">
            <KiboCompanionWidget
              customization={customization}
              reaction={reaction}
              calmMotion={accessibility.calmMotion}
              message={petMsg}
              onTapPet={() => {
                soundEngine.playPetGiggle();
                setReaction('happy');
              }}
            />
          </div>
          <div className="lg:col-span-7 bg-white rounded-3xl border-3 border-b-[6px] border-emerald-300 p-6 shadow-lg">
            {habitDone ? (
              <div className="py-8 text-center flex flex-col items-center gap-4">
                <Trophy className="w-16 h-16 text-amber-500" />
                <h2 className="text-3xl font-extrabold text-slate-900">¡Guardián de la Salud!</h2>
                <div className="flex items-center gap-2 text-lg font-extrabold text-amber-700 bg-amber-50 px-5 py-2.5 rounded-2xl border-2 border-amber-300">
                  <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                  +25 ⭐ · +6 💎
                </div>
                <ToyButton
                  color="emerald"
                  size="lg"
                  onClick={() => {
                    setHabitIdx(0);
                    setHabitAnswered(null);
                    setHabitDone(false);
                    setRoundSeed((s) => s + 1);
                  }}
                >
                  10 Hábitos Nuevos
                </ToyButton>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center gap-5">
                <div className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-4 py-1.5 rounded-xl border border-emerald-200">
                  Hábito {habitIdx + 1} / {habitsDeck.length}
                </div>
                <div className="text-7xl">{currentHabit.emoji}</div>
                <h3 className="text-2xl font-extrabold text-slate-900">{currentHabit.labelEs}</h3>
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ToyButton color="emerald" size="lg" onClick={() => handleHabitChoice(true)}>
                    <CheckCircle2 className="w-5 h-5" />
                    ¡Muy Saludable!
                  </ToyButton>
                  <ToyButton color="rose" size="lg" onClick={() => handleHabitChoice(false)}>
                    <AlertTriangle className="w-5 h-5" />
                    Con Cuidado
                  </ToyButton>
                </div>
                {habitAnswered && (
                  <ToyButton color="sky" size="lg" className="w-full" onClick={() => handleNextHabit()}>
                    {habitIdx + 1 < habitsDeck.length ? '¡Siguiente Hábito!' : '¡Reclamar Premio!'}
                  </ToyButton>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white rounded-3xl border-3 border-b-[6px] border-rose-300 p-5 shadow-lg flex flex-col items-center">
            <h2 className="text-xl font-extrabold text-slate-900 mb-3">
              Toca un órgano o parte del cuerpo
            </h2>

            <div className="w-full grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-7 flex justify-center">
                <div className="relative w-full max-w-[300px] aspect-[3/4] rounded-3xl overflow-hidden border-3 border-rose-300 bg-slate-50 shadow-inner select-none">
                  <img
                    src={anatomyImg}
                    alt="Anatomía realista del cuerpo humano"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                  {BODY_ORGANS.map((organ) => {
                    const spot = ORGAN_HOTSPOTS[organ.id];
                    if (!spot) return null;
                    const isSelected = selectedOrgan.id === organ.id && mode === 'explore';
                    return (
                      <button
                        key={organ.id}
                        type="button"
                        aria-label={organ.nameEs}
                        title={organ.nameEs}
                        onClick={() => handleOrganClick(organ)}
                        style={{ left: spot.left, top: spot.top }}
                        className={`-translate-x-1/2 -translate-y-1/2 absolute w-9 h-9 rounded-full border-2 flex items-center justify-center text-lg shadow-md cursor-pointer transition-transform hover:scale-115 active:scale-95 ${
                          isSelected
                            ? 'bg-rose-500 border-white ring-4 ring-rose-300 scale-115'
                            : spot.ring
                        }`}
                      >
                        <span className="leading-none">{organ.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
                {BODY_ORGANS.map((organ) => (
                  <button
                    key={organ.id}
                    type="button"
                    onClick={() => handleOrganClick(organ)}
                    className={`p-3 rounded-2xl border-2 border-b-[5px] flex items-center gap-3 text-left transition-all cursor-pointer active:border-b-2 active:translate-y-[3px] shadow-sm ${
                      selectedOrgan.id === organ.id && mode === 'explore'
                        ? 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white'
                        : 'bg-gradient-to-b from-white to-rose-50 hover:to-rose-100 border-rose-300 text-slate-900'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-white/80 border border-rose-200 flex items-center justify-center text-2xl shrink-0">
                      {organ.emoji}
                    </span>
                    <div>
                      <div className="font-extrabold text-sm leading-tight">{organ.nameEs}</div>
                      <div
                        className={`text-xs font-bold ${
                          selectedOrgan.id === organ.id && mode === 'explore'
                            ? 'text-rose-100'
                            : 'text-slate-500'
                        }`}
                      >
                        {organ.systemEs}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border-3 border-b-[6px] border-rose-300 p-5 shadow-lg flex flex-col items-center gap-4">
            <KiboCompanionWidget
              customization={customization}
              reaction={reaction}
              calmMotion={accessibility.calmMotion}
              message={petMsg}
              onTapPet={() => {
                soundEngine.playPetGiggle();
                setReaction('happy');
              }}
            />

            {mode === 'explore' ? (
              <div className="w-full bg-rose-50 border-2 border-b-4 border-rose-200 rounded-2xl p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl">{selectedOrgan.emoji}</span>
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">{selectedOrgan.nameEs}</h3>
                      <p className="text-xs font-extrabold text-rose-600">
                        {selectedOrgan.systemEs}
                        {accessibility.bilingualHints ? ` · EN: ${selectedOrgan.nameEn}` : ''}
                      </p>
                    </div>
                  </div>
                  <ToyButton
                    color="rose"
                    size="sm"
                    onClick={() =>
                      speakText(
                        `${selectedOrgan.nameEs}. ${selectedOrgan.functionEs} ${selectedOrgan.careTipEs}`,
                        'es-ES',
                        muted
                      )
                    }
                  >
                    <Volume2 className="w-4 h-4" />
                  </ToyButton>
                </div>
                <p className="text-sm font-bold text-slate-800">{selectedOrgan.functionEs}</p>
                <div className="bg-white rounded-xl p-3 border border-rose-200 text-xs font-extrabold text-emerald-700">
                  Consejo Saludable: {selectedOrgan.careTipEs}
                </div>
              </div>
            ) : quizDone ? (
              <div className="w-full bg-amber-50 border-2 border-b-4 border-amber-300 rounded-2xl p-5 text-center flex flex-col items-center gap-3">
                <Trophy className="w-12 h-12 text-amber-500" />
                <h3 className="text-2xl font-extrabold text-slate-900">¡10 Casos Completados!</h3>
                <div className="inline-flex items-center gap-2 font-extrabold text-amber-700">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                  +{difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22} ⭐ · +
                  {difficulty === 'hard' ? 15 : difficulty === 'medium' ? 10 : 6} 💎
                </div>
                {difficulty === 'easy' && (
                  <ToyButton
                    color="indigo"
                    size="md"
                    className="w-full"
                    onClick={() => {
                      setDifficulty('hard');
                      setQuizIndex(0);
                      setQuizDone(false);
                      setRoundSeed((s) => s + 1);
                    }}
                  >
                    ¡Probar Nivel Difícil!
                  </ToyButton>
                )}
                <ToyButton
                  color="rose"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setQuizIndex(0);
                    setQuizDone(false);
                    setRoundSeed((s) => s + 1);
                  }}
                >
                  10 Casos Nuevos
                </ToyButton>
              </div>
            ) : (
              <div className="w-full bg-amber-50 border-2 border-b-4 border-amber-300 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-800">
                  <span>
                    {mode === 'systems' ? 'Nutrición y Sistema' : 'Caso Médico'} {quizIndex + 1} /{' '}
                    {mode === 'systems' ? systemsCases.length : quizCases.length}
                  </span>
                  <ToyButton
                    color="amber"
                    size="sm"
                    onClick={() => speakText(currentQuestionText, 'es-ES', muted)}
                  >
                    <Volume2 className="w-4 h-4" />
                  </ToyButton>
                </div>
                {mode === 'systems' && currentSystemQ && (
                  <div className="text-4xl text-center">{currentSystemQ.emoji}</div>
                )}
                <p className="text-base font-extrabold text-slate-900">{currentQuestionText}</p>
                <p className="text-xs font-bold text-slate-600">
                  Toca el órgano correcto en el dibujo del cuerpo o en la lista.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
