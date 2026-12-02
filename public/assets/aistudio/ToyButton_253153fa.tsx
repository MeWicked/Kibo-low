import React from 'react';
import { Lock } from 'lucide-react';
import { Difficulty } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';

export type ToyColor =
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'purple'
  | 'indigo'
  | 'slate'
  | 'white';

const COLOR_STYLES: Record<ToyColor, string> = {
  sky: 'bg-gradient-to-b from-sky-400 to-sky-500 border-sky-700 text-white hover:from-sky-300 hover:to-sky-500',
  emerald:
    'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-white hover:from-emerald-300 hover:to-emerald-500',
  amber:
    'bg-gradient-to-b from-amber-300 to-amber-400 border-amber-600 text-slate-950 hover:from-amber-200 hover:to-amber-400',
  rose: 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white hover:from-rose-300 hover:to-rose-500',
  purple:
    'bg-gradient-to-b from-purple-400 to-purple-500 border-purple-700 text-white hover:from-purple-300 hover:to-purple-500',
  indigo:
    'bg-gradient-to-b from-indigo-400 to-indigo-500 border-indigo-700 text-white hover:from-indigo-300 hover:to-indigo-500',
  slate:
    'bg-gradient-to-b from-slate-100 to-slate-200 border-slate-400 text-slate-900 hover:from-white hover:to-slate-200',
  white:
    'bg-gradient-to-b from-white to-sky-50 border-sky-300 text-slate-900 hover:from-white hover:to-sky-100',
};

interface ToyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  color?: ToyColor;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const ToyButton: React.FC<ToyButtonProps> = ({
  color = 'sky',
  size = 'md',
  className = '',
  children,
  onClick,
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'px-3.5 py-2 text-xs rounded-2xl border-2 border-b-[5px] active:border-b-2 active:translate-y-[3px]'
      : size === 'lg'
      ? 'px-6 py-4 text-base sm:text-lg rounded-3xl border-2 border-b-[7px] active:border-b-2 active:translate-y-[5px]'
      : 'px-4 py-2.5 text-sm rounded-2xl border-2 border-b-[6px] active:border-b-2 active:translate-y-[4px]';

  return (
    <button
      type="button"
      onClick={(e) => {
        soundEngine.playUiClick();
        onClick?.(e);
      }}
      className={`relative overflow-hidden font-extrabold inline-flex items-center justify-center gap-2 transition-all duration-100 shadow-md cursor-pointer select-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 disabled:opacity-50 disabled:cursor-not-allowed ${COLOR_STYLES[color]} ${sizeClass} ${className}`}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-1 h-1/3 rounded-full bg-white/30"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
};

interface DifficultySelectorProps {
  value: Difficulty;
  onChange: (next: Difficulty) => void;
  unlockedLevels?: Difficulty[];
  onLockedClick?: (locked: Difficulty) => void;
}

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({
  value,
  onChange,
  unlockedLevels = ['easy', 'medium', 'hard'],
  onLockedClick,
}) => {
  const levels: { id: Difficulty; label: string; stars: string; activeCls: string }[] = [
    {
      id: 'easy',
      label: 'Fácil',
      stars: '★',
      activeCls: 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-700 text-white',
    },
    {
      id: 'medium',
      label: 'Medio',
      stars: '★★',
      activeCls: 'bg-gradient-to-b from-amber-300 to-amber-400 border-amber-600 text-slate-950',
    },
    {
      id: 'hard',
      label: 'Difícil',
      stars: '★★★',
      activeCls: 'bg-gradient-to-b from-rose-400 to-rose-500 border-rose-700 text-white',
    },
  ];

  return (
    <div className="inline-flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-b-4 border-slate-300 shadow-sm">
      {levels.map((lvl) => {
        const active = value === lvl.id;
        const unlocked = unlockedLevels.includes(lvl.id);
        return (
          <button
            key={lvl.id}
            type="button"
            title={unlocked ? lvl.label : `Completa Fácil para desbloquear ${lvl.label}`}
            onClick={() => {
              if (!unlocked) {
                soundEngine.playGentleOops();
                onLockedClick?.(lvl.id);
                return;
              }
              soundEngine.playUiClick();
              onChange(lvl.id);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              !unlocked
                ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-85 hover:bg-slate-200'
                : active
                ? `${lvl.activeCls} border-b-4 shadow-sm`
                : 'bg-slate-50 border-transparent text-slate-700 hover:bg-slate-100'
            }`}
          >
            {unlocked ? <span>{lvl.stars}</span> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
            <span>{lvl.label}</span>
          </button>
        );
      })}
    </div>
  );
};
