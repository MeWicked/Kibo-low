import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Equal,
  Flame,
  GitCompareArrows,
  HelpCircle,
  PieChart,
  Scale,
  Sparkles,
  Star,
  Trophy,
  Volume2,
} from 'lucide-react';
import { InequalityQuestion } from '../../data/gameContent';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { AccessibilitySettings, Difficulty, PetCustomization, PetReaction } from '../../types/game';
import {
  generateArithmeticRound,
  generateCompareRound,
  generateEquationRound,
  generateFractionRound,
  generateInequalityRound,
} from '../../utils/exerciseGenerators';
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

type MathTopic = 'inequalities' | 'equations' | 'fractions' | 'arithmetic' | 'compare';

function evaluateInequality(
  q: InequalityQuestion,
  xVal: number
): { left: number; right: number; valid: boolean } {
  const left = q.unknownMultiplier * xVal + q.constantOffset;
  const right = q.targetRight;
  let valid = false;
  if (q.operator === '<') valid = left < right;
  else if (q.operator === '>') valid = left > right;
  else if (q.operator === '<=') valid = left <= right;
  else valid = left >= right;
  return { left, right, valid };
}

function getSlicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export const MathInequalitiesGame: React.FC<Props> = ({
  customization,
  accessibility,
  muted,
  unlockedLevels,
  onCompleteLesson,
  onBack,
}) => {
  const [topic, setTopic] = useState<MathTopic>('inequalities');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [roundSeed, setRoundSeed] = useState(0);
  const [qIndex, setQIndex] = useState(0);
  const [selectedVal, setSelectedVal] = useState<number | null>(null);
  const [selectedSign, setSelectedSign] = useState<'<' | '=' | '>' | null>(null);
  const [selectedSlices, setSelectedSlices] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [reaction, setReaction] = useState<PetReaction>('idle');
  const [petMsg, setPetMsg] = useState('¡Escoge un tema y resuelve los 10 retos aleatorios!');
  const [streak, setStreak] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [burstLabel, setBurstLabel] = useState('¡Súper Bien!');
  const [isAdvancing, setIsAdvancing] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);

  const ineqList = useMemo(
    () => generateInequalityRound(difficulty, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );
  const eqList = useMemo(
    () => generateEquationRound(difficulty, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );
  const fracList = useMemo(
    () => generateFractionRound(difficulty, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );
  const arithList = useMemo(
    () => generateArithmeticRound(difficulty, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );
  const compareList = useMemo(
    () => generateCompareRound(difficulty, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [difficulty, roundSeed]
  );

  const totalInTopic =
    topic === 'inequalities'
      ? ineqList.length
      : topic === 'equations'
      ? eqList.length
      : topic === 'fractions'
      ? fracList.length
      : topic === 'compare'
      ? compareList.length
      : arithList.length;

  const currentIneq = ineqList[qIndex] ?? ineqList[0];
  const currentEq = eqList[qIndex] ?? eqList[0];
  const currentFrac = fracList[qIndex] ?? fracList[0];
  const currentArith = arithList[qIndex] ?? arithList[0];
  const currentCmp = compareList[qIndex] ?? compareList[0];

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => clearAdvanceTimer, []);

  const resetProgress = (msg: string, newSeed = false) => {
    clearAdvanceTimer();
    if (newSeed) setRoundSeed((s) => s + 1);
    setQIndex(0);
    setSelectedVal(null);
    setSelectedSign(null);
    setSelectedSlices([]);
    setShowHint(false);
    setRoundDone(false);
    setIsAdvancing(false);
    setReaction('idle');
    setPetMsg(msg);
  };

  useEffect(() => {
    const msgs: Record<MathTopic, string> = {
      inequalities: '¡Equilibra la balanza eligiendo el valor correcto de x!',
      equations: '¡Encuentra el número secreto que hace exacta la igualdad!',
      fractions: '¡Toca las rebanadas para armar la fracción exacta!',
      arithmetic: '¡Resuelve rápido los 10 retos numéricos!',
      compare: '¡Calcula ambos lados y decide si es <, = o >!',
    };
    resetProgress(msgs[topic], true);
  }, [topic, difficulty]);

  const currentSpeechText = useMemo(() => {
    if (topic === 'inequalities') return currentIneq?.storyEs ?? '';
    if (topic === 'equations') return currentEq?.storyEs ?? '';
    if (topic === 'fractions') return currentFrac?.promptEs ?? '';
    if (topic === 'compare') return `${currentCmp?.storyEs ?? ''} ${currentCmp?.leftExpr ?? ''} y ${currentCmp?.rightExpr ?? ''}`;
    return `${currentArith?.promptEs ?? ''} ${currentArith?.expression ?? ''}`;
  }, [topic, currentIneq, currentEq, currentFrac, currentArith, currentCmp]);

  useEffect(() => {
    if (accessibility.autoVoice && currentSpeechText && !roundDone) {
      speakText(currentSpeechText, 'es-ES', muted);
    }
  }, [currentSpeechText, accessibility.autoVoice, muted, roundDone]);

  const ineqResult = useMemo(() => {
    if (topic !== 'inequalities' || selectedVal === null || !currentIneq) return null;
    return evaluateInequality(currentIneq, selectedVal);
  }, [topic, selectedVal, currentIneq]);

  const isCurrentValid = useMemo(() => {
    if (topic === 'inequalities') return Boolean(ineqResult?.valid);
    if (topic === 'equations') return selectedVal !== null && selectedVal === currentEq?.answer;
    if (topic === 'arithmetic') return selectedVal !== null && selectedVal === currentArith?.answer;
    if (topic === 'compare') return selectedSign !== null && selectedSign === currentCmp?.answer;
    if (topic === 'fractions') return selectedSlices.length === currentFrac?.numerator;
    return false;
  }, [topic, ineqResult, selectedVal, selectedSign, currentEq, currentArith, currentCmp, selectedSlices, currentFrac]);

  const tiltDeg = useMemo(() => {
    if (!ineqResult) return 0;
    const diff = ineqResult.left - ineqResult.right;
    return Math.max(-14, Math.min(14, -diff * 2.2));
  }, [ineqResult]);

  const advanceToNext = () => {
    clearAdvanceTimer();
    setIsAdvancing(false);
    if (qIndex + 1 < totalInTopic) {
      setQIndex((prev) => prev + 1);
      setSelectedVal(null);
      setSelectedSign(null);
      setSelectedSlices([]);
      setShowHint(false);
      setReaction('happy');
      setPetMsg(
        difficulty === 'easy'
          ? '¡Siguiente problema en Fácil! ¡Sigue así!'
          : '¡Siguiente reto! Vamos súper bien.'
      );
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
          ? '¡Misión Fácil de 10 retos superada! ¡Desbloqueaste Medio y Difícil!'
          : '¡Completaste los 10 desafíos aleatorios de matemáticas!'
      );
      onCompleteLesson(bonus, bonus * 2, difficulty);
    }
  };

  const triggerWinFeedback = (label: string) => {
    setStreak((s) => s + 1);
    setBurstLabel(label);
    setBurstKey((k) => k + 1);
    setIsAdvancing(true);
    clearAdvanceTimer();
    advanceTimerRef.current = window.setTimeout(() => {
      advanceToNext();
    }, 1050);
  };

  const handleChooseOption = (val: number) => {
    if (roundDone || isAdvancing) return;
    setSelectedVal(val);
    if (topic === 'inequalities' && currentIneq) {
      const res = evaluateInequality(currentIneq, val);
      if (res.valid) {
        soundEngine.playSuccess();
        setReaction('excited');
        setPetMsg(`¡Genial! Con x = ${val}, ${res.left} ${currentIneq.operator} ${res.right} es verdadero.`);
        triggerWinFeedback('¡Balanza Perfecta! +5 ⭐');
      } else {
        setStreak(0);
        soundEngine.playGentleOops();
        setReaction('worried');
        setPetMsg(`Casi: con x = ${val} da ${res.left}. ¡Prueba otro número o mira la pista!`);
      }
    } else if (topic === 'equations' && currentEq) {
      if (val === currentEq.answer) {
        soundEngine.playSuccess();
        setReaction('excited');
        setPetMsg(`¡Exacto! x = ${val} hace que ambos lados sean iguales.`);
        triggerWinFeedback('¡Igualdad Mágica! +5 ⭐');
      } else {
        setStreak(0);
        soundEngine.playGentleOops();
        setReaction('sad');
        setPetMsg(`Con x = ${val} no queda igual. ¡Prueba otro bloque!`);
      }
    } else if (topic === 'arithmetic' && currentArith) {
      if (val === currentArith.answer) {
        soundEngine.playSuccess();
        setReaction('excited');
        setPetMsg(`¡Súper rápido! La respuesta es ${val}.`);
        triggerWinFeedback('¡Cálculo Brillante! +5 ⭐');
      } else {
        setStreak(0);
        soundEngine.playGentleOops();
        setReaction('worried');
        setPetMsg('¡Intenta calcular una vez más, tú puedes!');
      }
    }
  };

  const handleChooseCompare = (sign: '<' | '=' | '>') => {
    if (roundDone || isAdvancing || !currentCmp) return;
    setSelectedSign(sign);
    if (sign === currentCmp.answer) {
      soundEngine.playSuccess();
      setReaction('excited');
      setPetMsg(`¡Correcto! ${currentCmp.leftVal} ${sign} ${currentCmp.rightVal}.`);
      triggerWinFeedback(`¡${currentCmp.leftVal} ${sign} ${currentCmp.rightVal}! +5 ⭐`);
    } else {
      setStreak(0);
      soundEngine.playGentleOops();
      setReaction('sad');
      setPetMsg(`Calcula ambos lados: ${currentCmp.leftExpr} vs ${currentCmp.rightExpr}. ¡Prueba otra vez!`);
    }
  };

  const handleToggleSlice = (idx: number) => {
    if (roundDone || isAdvancing || !currentFrac) return;
    soundEngine.playUiClick();
    setSelectedSlices((prev) => {
      const next = prev.includes(idx) ? prev.filter((s) => s !== idx) : [...prev, idx];
      if (next.length === currentFrac.numerator) {
        soundEngine.playExerciseSuccess();
        setReaction('excited');
        setPetMsg(
          `¡Delicioso! Seleccionaste ${next.length}/${currentFrac.denominator} de ${currentFrac.itemName}.`
        );
        triggerWinFeedback(`¡${currentFrac.numerator}/${currentFrac.denominator} Listo! +5 ⭐`);
      } else if (next.length > currentFrac.numerator) {
        setReaction('thinking');
        setPetMsg(`Pusiste ${next.length} porciones y necesitamos ${currentFrac.numerator}. ¡Toca una para quitarla!`);
      } else {
        setReaction('happy');
        setPetMsg(`Llevas ${next.length} de ${currentFrac.numerator} porciones.`);
      }
      return next;
    });
  };

  const currentHint =
    topic === 'inequalities'
      ? currentIneq?.hintEs
      : topic === 'equations'
      ? currentEq?.hintEs
      : topic === 'compare'
      ? currentCmp?.hintEs
      : topic === 'fractions'
      ? `El número de arriba (${currentFrac?.numerator}) dice cuántas porciones pintar de ${currentFrac?.denominator}.`
      : 'Resuelve paso a paso: paréntesis y multiplicaciones primero.';

  const itemEmoji = currentIneq?.visualItem === 'apple' ? '🍎' : currentIneq?.visualItem === 'gem' ? '💎' : '⭐';
  const progressPct = roundDone ? 100 : Math.round(((qIndex + (isCurrentValid ? 1 : 0)) / Math.max(1, totalInTopic)) * 100);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-sky-200 via-cyan-50 to-amber-100 p-4 sm:p-6 flex flex-col">
      <CelebrationBurst
        triggerKey={burstKey}
        label={burstLabel}
        streak={streak}
        calmMotion={accessibility.calmMotion}
      />

      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 mb-3">
        <ToyButton color="white" size="md" onClick={onBack}>
          <ArrowLeft className="w-5 h-5 text-sky-600" />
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
          <div className="text-sm font-extrabold text-sky-950 bg-white px-4 py-2 rounded-2xl border-2 border-b-4 border-sky-300 shadow-sm tabular-nums">
            Reto {Math.min(qIndex + 1, totalInTopic)} / {totalInTopic}
          </div>
        </div>
      </div>

      <div className="max-w-5xl w-full mx-auto mb-3">
        <div className="h-3.5 w-full bg-white/80 rounded-full border-2 border-sky-200 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-all duration-500 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 5 Math Topics Selector */}
      <div className="max-w-5xl w-full mx-auto grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
        <ToyButton color={topic === 'inequalities' ? 'sky' : 'white'} size="sm" onClick={() => setTopic('inequalities')}>
          <Scale className="w-4 h-4" />
          Inecuaciones
        </ToyButton>
        <ToyButton color={topic === 'equations' ? 'indigo' : 'white'} size="sm" onClick={() => setTopic('equations')}>
          <Equal className="w-4 h-4" />
          Ecuaciones
        </ToyButton>
        <ToyButton color={topic === 'fractions' ? 'amber' : 'white'} size="sm" onClick={() => setTopic('fractions')}>
          <PieChart className="w-4 h-4" />
          Fracciones
        </ToyButton>
        <ToyButton color={topic === 'arithmetic' ? 'emerald' : 'white'} size="sm" onClick={() => setTopic('arithmetic')}>
          <Calculator className="w-4 h-4" />
          Cálculo
        </ToyButton>
        <ToyButton color={topic === 'compare' ? 'rose' : 'white'} size="sm" onClick={() => setTopic('compare')}>
          <GitCompareArrows className="w-4 h-4" />
          Comparar &lt;=&gt;
        </ToyButton>
      </div>

      <div className="max-w-5xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 flex flex-col items-center bg-white rounded-3xl border-3 border-b-[6px] border-sky-300 p-5 shadow-lg">
          <KiboCompanionWidget
            customization={customization}
            reaction={reaction}
            calmMotion={accessibility.calmMotion}
            message={petMsg}
            onTapPet={() => {
              soundEngine.playPetGiggle();
              setReaction('happy');
              setPetMsg(`¡Choca esos cinco! ${customization.name} cree en ti.`);
            }}
          />
          <div className="mt-4 w-full flex flex-col gap-2.5">
            <ToyButton
              color="sky"
              size="md"
              className="w-full"
              onClick={() => speakText(currentSpeechText, 'es-ES', muted)}
            >
              <Volume2 className="w-4 h-4" />
              Leer en voz alta
            </ToyButton>
            <ToyButton
              color="amber"
              size="md"
              className="w-full"
              onClick={() => {
                setShowHint((v) => !v);
                setReaction('thinking');
              }}
            >
              <HelpCircle className="w-4 h-4" />
              {showHint ? 'Ocultar Pista' : `Ver Pista de ${customization.name}`}
            </ToyButton>
          </div>
          {showHint && (
            <div className="mt-3 w-full bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 text-sm font-bold text-amber-950 animate-item-pop">
              {currentHint}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl border-3 border-b-[6px] border-sky-300 p-5 sm:p-7 shadow-lg">
          {roundDone ? (
            <div className="py-10 text-center flex flex-col items-center gap-4 animate-item-pop">
              <div className="w-20 h-20 rounded-full bg-amber-100 border-4 border-amber-300 flex items-center justify-center text-amber-500 shadow">
                <Trophy className="w-11 h-11" />
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900">
                ¡10 Retos Matemáticos Superados!
              </h2>
              <p className="text-base font-bold text-slate-600 max-w-md">
                Dominaste una ronda aleatoria completa en nivel{' '}
                {difficulty === 'easy' ? 'Fácil' : difficulty === 'medium' ? 'Medio' : 'Difícil'}.
              </p>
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
                <ToyButton
                  color="sky"
                  size="lg"
                  onClick={() =>
                    resetProgress('¡Nueva ronda de 10 problemas aleatorios generada!', true)
                  }
                >
                  <Sparkles className="w-5 h-5" />
                  10 Nuevos Aleatorios
                </ToyButton>
                <ToyButton color="emerald" size="lg" onClick={onBack}>
                  Volver al Parque
                </ToyButton>
              </div>
            </div>
          ) : topic === 'inequalities' && currentIneq ? (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {currentIneq.storyEs}
                </h2>
                {accessibility.bilingualHints && (
                  <p className="text-sm font-bold text-sky-700 mt-1">{currentIneq.storyEn}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 bg-gradient-to-b from-sky-50 to-indigo-50 border-2 border-b-4 border-sky-200 rounded-3xl py-4 px-5">
                <span className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-wide">
                  {currentIneq.expression.replace('x', selectedVal !== null ? `(${selectedVal})` : 'x')}
                </span>
                {ineqResult && (
                  <span
                    className={`px-3.5 py-1.5 rounded-xl text-sm font-extrabold border-b-2 animate-item-pop ${
                      ineqResult.valid
                        ? 'bg-emerald-500 border-emerald-700 text-white'
                        : 'bg-rose-500 border-rose-700 text-white'
                    }`}
                  >
                    {ineqResult.left} {currentIneq.operator} {ineqResult.right} ·{' '}
                    {ineqResult.valid ? '¡VERDADERO!' : 'NO CUMPLE'}
                  </span>
                )}
              </div>

              <div className="bg-gradient-to-b from-indigo-50 to-sky-50 rounded-3xl border-2 border-indigo-200 p-5 flex flex-col items-center">
                <div className="w-full max-w-lg relative pt-6 pb-4">
                  <div
                    className="w-full h-3.5 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 rounded-full shadow-md transition-transform duration-300 flex items-center justify-between px-2 border border-amber-600"
                    style={{ transform: `rotate(${tiltDeg}deg)` }}
                  >
                    <div className="bg-white border-2 border-b-4 border-sky-400 rounded-2xl px-3 py-2 -mt-14 shadow-md min-w-[138px] max-w-[175px] text-center">
                      <div className="text-[11px] font-extrabold text-sky-700">Tu Lado</div>
                      <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {ineqResult ? ineqResult.left : '?'} {itemEmoji}
                      </div>
                    </div>
                    <div className="w-7 h-7 rounded-full bg-amber-500 border-3 border-white shadow shrink-0" />
                    <div className="bg-white border-2 border-b-4 border-purple-400 rounded-2xl px-3 py-2 -mt-14 shadow-md min-w-[138px] max-w-[175px] text-center">
                      <div className="text-[11px] font-extrabold text-purple-700">Meta</div>
                      <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {currentIneq.targetRight} {itemEmoji}
                      </div>
                    </div>
                  </div>
                  <div className="w-5 h-10 bg-amber-600 mx-auto rounded-b-lg" />
                  <div className="w-24 h-3 bg-amber-700 mx-auto rounded-full" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {currentIneq.options.map((opt) => {
                  const isSelected = selectedVal === opt;
                  const valid = isSelected && ineqResult?.valid;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChooseOption(opt)}
                      className={`py-4 rounded-2xl text-2xl font-extrabold border-2 border-b-[6px] transition-all cursor-pointer active:border-b-2 active:translate-y-[4px] tabular-nums shadow-md ${
                        isSelected
                          ? valid
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-white scale-105'
                            : 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white'
                          : 'bg-gradient-to-b from-white to-sky-100 hover:to-sky-200 border-sky-400 text-slate-900'
                      }`}
                    >
                      x = {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : topic === 'equations' && currentEq ? (
            <div className="flex flex-col gap-5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">{currentEq.storyEs}</h2>
              <div className="bg-gradient-to-b from-indigo-50 to-violet-50 border-3 border-b-[6px] border-indigo-200 rounded-3xl py-6 px-5 text-center flex flex-col items-center gap-3">
                <span className="font-mono text-3xl sm:text-4xl font-extrabold text-indigo-950 tracking-wider">
                  {currentEq.equation.replace('x', selectedVal !== null ? `(${selectedVal})` : 'x')}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {currentEq.options.map((opt) => {
                  const isSelected = selectedVal === opt;
                  const right = isSelected && opt === currentEq.answer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChooseOption(opt)}
                      className={`py-4 rounded-2xl text-2xl font-extrabold border-2 border-b-[6px] transition-all cursor-pointer active:border-b-2 active:translate-y-[4px] tabular-nums shadow-md ${
                        isSelected
                          ? right
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-white scale-105'
                            : 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white'
                          : 'bg-gradient-to-b from-white to-indigo-100 hover:to-indigo-200 border-indigo-400 text-slate-900'
                      }`}
                    >
                      x = {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : topic === 'fractions' && currentFrac ? (
            <div className="flex flex-col items-center gap-5">
              <div className="text-center">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {currentFrac.promptEs}
                </h2>
                <div className="mt-2 inline-flex items-center gap-3 bg-amber-50 border-2 border-amber-300 rounded-2xl px-5 py-2">
                  <span className="text-3xl font-extrabold text-amber-800 tabular-nums">
                    {selectedSlices.length} / {currentFrac.denominator}
                  </span>
                  <span className="text-sm font-bold text-amber-700">
                    Meta: {currentFrac.numerator} / {currentFrac.denominator}
                  </span>
                </div>
              </div>

              <svg viewBox="0 0 260 260" className="w-60 h-60 sm:w-72 sm:h-72 drop-shadow-md select-none">
                <circle cx="130" cy="130" r="118" fill="#FDE68A" stroke="#D97706" strokeWidth="8" />
                {Array.from({ length: currentFrac.denominator }, (_, i) => {
                  const step = (Math.PI * 2) / currentFrac.denominator;
                  const a0 = i * step - Math.PI / 2;
                  const a1 = (i + 1) * step - Math.PI / 2;
                  const active = selectedSlices.includes(i);
                  return (
                    <path
                      key={i}
                      d={getSlicePath(130, 130, 108, a0, a1)}
                      fill={active ? '#FB7185' : '#FEF3C7'}
                      stroke="#B45309"
                      strokeWidth="4"
                      className="cursor-pointer transition-colors hover:opacity-90"
                      onClick={() => handleToggleSlice(i)}
                    />
                  );
                })}
                {Array.from({ length: currentFrac.denominator }, (_, i) => {
                  const step = (Math.PI * 2) / currentFrac.denominator;
                  const mid = i * step + step / 2 - Math.PI / 2;
                  const active = selectedSlices.includes(i);
                  const tx = 130 + Math.cos(mid) * 65;
                  const ty = 130 + Math.sin(mid) * 65;
                  return active ? (
                    <text
                      key={`star-${i}`}
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="24"
                      className="pointer-events-none"
                    >
                      🍓
                    </text>
                  ) : null;
                })}
              </svg>
            </div>
          ) : topic === 'compare' && currentCmp ? (
            <div className="flex flex-col gap-5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {currentCmp.storyEs}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-7 items-center gap-3 bg-gradient-to-b from-rose-50 to-amber-50 border-3 border-b-[6px] border-rose-200 rounded-3xl p-5 text-center">
                <div className="sm:col-span-3 bg-white rounded-2xl border-2 border-rose-300 py-4 px-3 shadow-sm">
                  <div className="text-xs font-extrabold text-rose-500">Lado Izquierdo</div>
                  <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                    {currentCmp.leftExpr}
                  </div>
                </div>
                <div className="sm:col-span-1 flex justify-center">
                  <div className="w-14 h-14 rounded-2xl bg-amber-200 border-3 border-amber-500 flex items-center justify-center text-3xl font-extrabold text-amber-950 shadow">
                    {selectedSign ?? '?'}
                  </div>
                </div>
                <div className="sm:col-span-3 bg-white rounded-2xl border-2 border-indigo-300 py-4 px-3 shadow-sm">
                  <div className="text-xs font-extrabold text-indigo-500">Lado Derecho</div>
                  <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                    {currentCmp.rightExpr}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {(['<', '=', '>'] as const).map((sign) => {
                  const picked = selectedSign === sign;
                  const right = picked && sign === currentCmp.answer;
                  return (
                    <button
                      key={sign}
                      type="button"
                      onClick={() => handleChooseCompare(sign)}
                      className={`py-5 rounded-2xl text-4xl font-extrabold border-2 border-b-[6px] transition-all cursor-pointer active:border-b-2 active:translate-y-[4px] shadow-md ${
                        picked
                          ? right
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-white scale-105'
                            : 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white'
                          : 'bg-gradient-to-b from-white to-rose-100 hover:to-rose-200 border-rose-400 text-slate-900'
                      }`}
                    >
                      {sign}
                      <div className="text-xs font-extrabold mt-1 opacity-80">
                        {sign === '<' ? 'Menor que' : sign === '=' ? 'Igual a' : 'Mayor que'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : currentArith ? (
            <div className="flex flex-col gap-5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {currentArith.promptEs}
              </h2>
              <div className="bg-gradient-to-b from-emerald-50 to-teal-50 border-3 border-b-[6px] border-emerald-200 rounded-3xl py-6 px-5 text-center flex flex-col items-center gap-4">
                <span className="font-mono text-3xl sm:text-5xl font-extrabold text-emerald-950 tracking-wide">
                  {currentArith.expression}
                </span>

                {currentArith.visualA !== undefined && currentArith.visualB !== undefined && (
                  <div className="flex flex-wrap items-center justify-center gap-3 bg-white/90 px-4 py-3 rounded-2xl border-2 border-emerald-200">
                    {currentArith.visualOp === '+' ? (
                      <>
                        <div className="flex flex-wrap justify-center gap-1 text-xl">
                          {Array.from({ length: currentArith.visualA }).map((_, i) => (
                            <span key={`a-${i}`}>⭐</span>
                          ))}
                        </div>
                        <span className="text-2xl font-extrabold text-emerald-700">+</span>
                        <div className="flex flex-wrap justify-center gap-1 text-xl">
                          {Array.from({ length: currentArith.visualB }).map((_, i) => (
                            <span key={`b-${i}`}>🍎</span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap justify-center gap-1.5 text-xl">
                        {Array.from({ length: currentArith.visualA }).map((_, i) => {
                          const removed = i >= currentArith.visualA! - currentArith.visualB!;
                          return (
                            <span key={`sub-${i}`} className={removed ? 'opacity-25 line-through' : ''}>
                              💎
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {currentArith.options.map((opt) => {
                  const isSelected = selectedVal === opt;
                  const right = isSelected && opt === currentArith.answer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChooseOption(opt)}
                      className={`py-5 rounded-2xl text-2xl font-extrabold border-2 border-b-[6px] transition-all cursor-pointer active:border-b-2 active:translate-y-[4px] tabular-nums shadow-md ${
                        isSelected
                          ? right
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-white scale-105'
                            : 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white'
                          : 'bg-gradient-to-b from-white to-emerald-100 hover:to-emerald-200 border-emerald-400 text-slate-900'
                      }`}
                    >
                      {opt}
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
