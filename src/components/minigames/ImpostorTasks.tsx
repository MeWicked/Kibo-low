import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { IMPOSTOR_ROOM_LABELS } from '../../data/impostorContent';
import { ImpostorTaskItem } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';

interface ImpostorTaskModalProps {
  task: ImpostorTaskItem;
  onCompleteStep: (taskId: string) => void;
  onClose: () => void;
}

export const ImpostorTaskModal: React.FC<ImpostorTaskModalProps> = ({
  task,
  onCompleteStep,
  onClose,
}) => {
  const step = task.steps[task.currentStep] ?? task.steps[0];
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);

  // Wires state
  const [wireLeft, setWireLeft] = useState<number | null>(null);
  const [wiredPairs, setWiredPairs] = useState<number[]>([]);
  const wireRightOrder = useRef([2, 0, 3, 1]).current;
  const wireColors = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E'];

  // Card swipe state
  const [cardVal, setCardVal] = useState(0);
  const [cardMsg, setCardMsg] = useState('Desliza la tarjeta de izquierda a derecha');

  // O2 leaves state
  const [leaves, setLeaves] = useState([
    { id: 0, x: 22, y: 28 },
    { id: 1, x: 64, y: 22 },
    { id: 2, x: 42, y: 54 },
    { id: 3, x: 74, y: 66 },
    { id: 4, x: 28, y: 74 },
  ]);

  // Asteroids state
  const [asteroidsLeft, setAsteroidsLeft] = useState(6);
  const [astPos, setAstPos] = useState({ x: 50, y: 45 });

  // Align nav state
  const [navAngle, setNavAngle] = useState(32);

  // Shields hex state
  const [shieldsLit, setShieldsLit] = useState<boolean[]>([false, true, false, false, true, false, false]);

  const finishedRef = useRef(false);
  const finishOnce = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    soundEngine.playSuccess();
    window.setTimeout(() => onCompleteStep(task.id), 320);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(100, prev + 4);
        if (next >= 100) {
          window.clearInterval(id);
          finishOnce();
        }
        return next;
      });
    }, 85);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 pointer-events-auto">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 text-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-800/90 border-b border-slate-700">
          <div>
            <p className="text-xs font-bold text-amber-300">
              {IMPOSTOR_ROOM_LABELS[step.room]}
            </p>
            <h3 className="text-lg font-extrabold tracking-tight">{task.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-700 hover:bg-slate-600 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar tarea"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {(task.kind === 'download_upload' ||
            task.kind === 'fuel_engines' ||
            task.kind === 'medbay_scan') && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-slate-300">{step.label}</p>
              <div className="h-6 w-full rounded-full bg-slate-800 border border-slate-600 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="text-xl font-black tabular-nums text-emerald-300">{progress}%</div>
              <button
                type="button"
                disabled={running || progress >= 100}
                onClick={() => {
                  soundEngine.playClick();
                  setRunning(true);
                }}
                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black text-base cursor-pointer"
              >
                {progress >= 100
                  ? 'Completado'
                  : running
                  ? 'Procesando...'
                  : task.kind === 'download_upload'
                  ? task.currentStep === 0
                    ? 'Iniciar Descarga'
                    : 'Iniciar Subida'
                  : task.kind === 'fuel_engines'
                  ? 'Mantener Flujo'
                  : 'Iniciar Escáner'}
              </button>
            </div>
          )}

          {task.kind === 'wires' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-300 text-center">
                Conecta cada color de la izquierda con su color igual a la derecha
              </p>
              <div className="grid grid-cols-2 gap-8 py-2">
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((idx) => {
                    const done = wiredPairs.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={done}
                        onClick={() => {
                          soundEngine.playClick();
                          setWireLeft(idx);
                        }}
                        className={`w-full h-11 rounded-xl border-2 flex items-center justify-between px-3 font-bold text-xs cursor-pointer ${
                          wireLeft === idx ? 'ring-4 ring-white' : ''
                        } ${done ? 'opacity-45' : ''}`}
                        style={{ backgroundColor: wireColors[idx], borderColor: '#ffffff55' }}
                      >
                        <span>Cable {idx + 1}</span>
                        {done && <CheckCircle2 className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-3">
                  {wireRightOrder.map((colorIdx) => {
                    const done = wiredPairs.includes(colorIdx);
                    return (
                      <button
                        key={colorIdx}
                        type="button"
                        disabled={done}
                        onClick={() => {
                          if (wireLeft === colorIdx) {
                            soundEngine.playPop();
                            const next = [...wiredPairs, colorIdx];
                            setWiredPairs(next);
                            setWireLeft(null);
                            if (next.length >= 4) finishOnce();
                          } else {
                            soundEngine.playError();
                          }
                        }}
                        className={`w-full h-11 rounded-xl border-2 flex items-center justify-center font-bold text-xs cursor-pointer ${
                          done ? 'opacity-45' : ''
                        }`}
                        style={{ backgroundColor: wireColors[colorIdx], borderColor: '#ffffff55' }}
                      >
                        {done ? 'Conectado' : 'Conectar'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {task.kind === 'card_swipe' && (
            <div className="space-y-4 text-center">
              <div className="p-4 rounded-2xl bg-slate-800 border border-slate-600">
                <div className="text-sm font-bold text-cyan-300 mb-3">{cardMsg}</div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={cardVal}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setCardVal(v);
                    if (v >= 95) {
                      setCardMsg('¡Aceptada!');
                      finishOnce();
                    }
                  }}
                  className="w-full h-4 accent-emerald-400 cursor-pointer"
                />
              </div>
            </div>
          )}

          {task.kind === 'o2_filter' && (
            <div className="space-y-3 text-center">
              <p className="text-sm text-slate-300">
                Toca todas las hojas para limpiar el ducto ({leaves.length} restantes)
              </p>
              <div className="relative h-56 rounded-2xl bg-slate-950 border border-cyan-500/40 overflow-hidden">
                {leaves.map((lf) => (
                  <button
                    key={lf.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      const next = leaves.filter((x) => x.id !== lf.id);
                      setLeaves(next);
                      if (next.length === 0) finishOnce();
                    }}
                    className="absolute w-12 h-12 -ml-6 -mt-6 rounded-2xl bg-emerald-500/90 hover:bg-emerald-400 border border-emerald-200 flex items-center justify-center font-black text-slate-950 shadow-lg cursor-pointer"
                    style={{ left: `${lf.x}%`, top: `${lf.y}%` }}
                  >
                    Hoja
                  </button>
                ))}
              </div>
            </div>
          )}

          {task.kind === 'asteroids' && (
            <div className="space-y-3 text-center">
              <p className="text-sm text-slate-300">
                Destruye los asteroides en el radar ({asteroidsLeft} restantes)
              </p>
              <div className="relative h-56 rounded-2xl bg-slate-950 border border-emerald-500/40 overflow-hidden">
                {asteroidsLeft > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      const next = asteroidsLeft - 1;
                      setAsteroidsLeft(next);
                      setAstPos({
                        x: 18 + Math.random() * 64,
                        y: 18 + Math.random() * 64,
                      });
                      if (next <= 0) finishOnce();
                    }}
                    className="absolute w-14 h-14 -ml-7 -mt-7 rounded-full bg-amber-600 hover:bg-amber-500 border-2 border-amber-300 shadow-lg cursor-pointer"
                    style={{ left: `${astPos.x}%`, top: `${astPos.y}%` }}
                  >
                    <span className="text-xs font-black text-white">Roca</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {task.kind === 'align_nav' && (
            <div className="space-y-4 text-center">
              <p className="text-sm text-slate-300">
                Centra el timón en 0° (Actual: {navAngle}°)
              </p>
              <div className="h-24 flex items-center justify-center bg-slate-950 rounded-2xl border border-sky-500/40">
                <div
                  className="w-40 h-3 rounded-full bg-cyan-400 transition-transform"
                  style={{ transform: `rotate(${navAngle}deg)` }}
                />
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                value={navAngle}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setNavAngle(val);
                  if (Math.abs(val) <= 3) finishOnce();
                }}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          )}

          {task.kind === 'shields_prime' && (
            <div className="space-y-3 text-center">
              <p className="text-sm text-slate-300">
                Activa todas las celdas de escudos hasta ponerlas en azul
              </p>
              <div className="grid grid-cols-4 gap-2">
                {shieldsLit.map((lit, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      const next = shieldsLit.map((v, i) => (i === idx ? true : v));
                      setShieldsLit(next);
                      if (next.every(Boolean)) finishOnce();
                    }}
                    className={`h-14 rounded-2xl font-black text-xs border-2 cursor-pointer ${
                      lit
                        ? 'bg-cyan-400 text-slate-950 border-white'
                        : 'bg-rose-600 text-white border-rose-300'
                    }`}
                  >
                    {lit ? 'OK' : 'Activar'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SabotageFixModalProps {
  sabotage: 'o2' | 'reactor';
  nodeId: string;
  onFixed: (nodeId: string) => void;
  onClose: () => void;
}

export const SabotageFixModal: React.FC<SabotageFixModalProps> = ({
  sabotage,
  nodeId,
  onFixed,
  onClose,
}) => {
  const [code] = useState(() => String(1000 + Math.floor(Math.random() * 8999)));
  const [typed, setTyped] = useState('');
  const [holdPct, setHoldPct] = useState(0);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    if (!holding) return;
    const id = window.setInterval(() => {
      setHoldPct((p) => {
        const next = Math.min(100, p + 8);
        if (next >= 100) {
          window.clearInterval(id);
          soundEngine.playSuccess();
          onFixed(nodeId);
        }
        return next;
      });
    }, 65);
    return () => window.clearInterval(id);
  }, [holding, nodeId, onFixed]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/75 backdrop-blur-sm p-4 pointer-events-auto">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border-2 border-rose-500 text-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-rose-900/70 border-b border-rose-500/40">
          <div className="flex items-center gap-2 font-black text-base">
            <ShieldAlert className="w-5 h-5 text-amber-300" />
            <span>{sabotage === 'o2' ? 'Reparar Oxígeno' : 'Estabilizar Reactor'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-center">
          {sabotage === 'o2' ? (
            <>
              <div className="text-xs text-rose-200">Ingresa el código de emergencia:</div>
              <div className="text-3xl font-black tracking-widest bg-slate-950 py-2 rounded-xl border border-slate-700 text-amber-300 tabular-nums">
                {code}
              </div>
              <div className="h-11 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center text-2xl font-black tracking-widest tabular-nums">
                {typed || '----'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      if (k === 'C') setTyped('');
                      else if (k === 'OK') {
                        if (typed === code) {
                          soundEngine.playSuccess();
                          onFixed(nodeId);
                        } else {
                          soundEngine.playError();
                          setTyped('');
                        }
                      } else if (typed.length < 4) {
                        const next = typed + k;
                        setTyped(next);
                        if (next === code) {
                          soundEngine.playSuccess();
                          window.setTimeout(() => onFixed(nodeId), 180);
                        }
                      }
                    }}
                    className={`h-12 rounded-xl font-black text-lg cursor-pointer ${
                      k === 'OK'
                        ? 'bg-emerald-500 text-slate-950'
                        : k === 'C'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-700 hover:bg-slate-600 text-white'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-rose-100">
                Mantén presionado el escáner hasta llegar al 100%
              </p>
              <div className="h-5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-emerald-400"
                  style={{ width: `${holdPct}%` }}
                />
              </div>
              <button
                type="button"
                onPointerDown={() => setHolding(true)}
                onPointerUp={() => setHolding(false)}
                onPointerLeave={() => setHolding(false)}
                className="w-full py-6 rounded-2xl bg-cyan-500 active:bg-emerald-400 text-slate-950 font-black text-lg cursor-pointer select-none"
              >
                {holding ? `Estabilizando... ${holdPct}%` : 'Mantén Presionado'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
