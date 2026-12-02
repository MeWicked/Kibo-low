import React from 'react';
import { CheckCircle2, Gem, Gift, Star, X } from 'lucide-react';
import { DAILY_REWARDS } from '../../data/gameContent';
import { soundEngine } from '../../utils/soundEffects';
import { ToyButton } from '../ui/ToyButton';

interface Props {
  streakDays: number;
  lessonsCompletedToday: number;
  canClaimToday: boolean;
  onClaimDaily: () => void;
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<Props> = ({
  streakDays,
  lessonsCompletedToday,
  canClaimToday,
  onClaimDaily,
  onClose,
}) => {
  const goalDone = lessonsCompletedToday >= 1;
  const activeDay = Math.min(7, (streakDays % 7) + (canClaimToday ? 1 : 0)) || 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl border-4 border-amber-300 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="w-6 h-6" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Cofre Diario: Estrellas y Gemas</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/40 hover:bg-white/60 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-5 overflow-y-auto">
          <div className="bg-sky-50 border-2 border-b-4 border-sky-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Meta de Hoy: Completa 1 lección educativa
              </h3>
              <p className="text-sm font-bold text-slate-600">
                {goalDone
                  ? '¡Meta lograda! Abre tu cofre para ganar Estrellas ⭐ y Gemas 💎.'
                  : 'Completa cualquier minijuego para desbloquear tu cofre del día.'}
              </p>
            </div>
            <div className="font-extrabold text-sm px-3.5 py-2 rounded-xl bg-white border-2 border-sky-200 text-sky-800 tabular-nums">
              Lecciones hoy: {lessonsCompletedToday} / 1
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DAILY_REWARDS.map((tier, idx) => {
              const claimed = idx < streakDays && !(canClaimToday && idx === streakDays);
              const isToday = idx + 1 === activeDay;
              return (
                <div
                  key={tier.day}
                  className={`p-3.5 rounded-2xl border-2 border-b-[5px] flex flex-col items-center text-center gap-1.5 ${
                    claimed
                      ? 'bg-emerald-50 border-emerald-400'
                      : isToday
                      ? 'bg-amber-50 border-amber-400 shadow-md'
                      : 'bg-slate-50 border-slate-200'
                  } ${tier.day === 7 ? 'sm:col-span-2' : ''}`}
                >
                  <div className="text-xs font-extrabold text-slate-600">{tier.title}</div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-10 h-10 rounded-2xl bg-white border-2 border-amber-200 flex items-center justify-center shadow-sm">
                      {claimed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                      )}
                    </div>
                    {!claimed && (
                      <div className="w-10 h-10 rounded-2xl bg-white border-2 border-cyan-200 flex items-center justify-center shadow-sm">
                        <Gem className="w-5 h-5 text-cyan-500" />
                      </div>
                    )}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-amber-800">{tier.bonusLabel}</div>
                </div>
              );
            })}
          </div>

          {canClaimToday && goalDone ? (
            <ToyButton color="emerald" size="lg" className="w-full" onClick={onClaimDaily}>
              <Gift className="w-6 h-6" />
              ¡Abrir Cofre del Día {activeDay}!
            </ToyButton>
          ) : !canClaimToday ? (
            <div className="w-full py-3.5 rounded-2xl bg-emerald-100 text-emerald-900 font-extrabold text-center border-2 border-emerald-300">
              ¡Ya reclamaste tu recompensa de hoy! Racha actual: {streakDays} días.
            </div>
          ) : (
            <div className="w-full py-3.5 rounded-2xl bg-amber-100 text-amber-900 font-extrabold text-center border-2 border-amber-300">
              Completa 1 lección hoy para reclamar estrellas y gemas.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
