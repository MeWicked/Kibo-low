import React from 'react';
import { Sparkles, Star } from 'lucide-react';

interface CelebrationBurstProps {
  triggerKey: number;
  label?: string;
  streak?: number;
  calmMotion?: boolean;
}

const CONFETTI_PIECES = [
  { tx: '-140px', ty: '-110px', color: '#FACC15', shape: '⭐' },
  { tx: '-95px', ty: '-145px', color: '#38BDF8', shape: '🎉' },
  { tx: '-40px', ty: '-160px', color: '#FB7185', shape: '✨' },
  { tx: '25px', ty: '-165px', color: '#4ADE80', shape: '🌟' },
  { tx: '90px', ty: '-145px', color: '#A78BFA', shape: '🎈' },
  { tx: '145px', ty: '-110px', color: '#F97316', shape: '⭐' },
  { tx: '-160px', ty: '-40px', color: '#22C55E', shape: '💫' },
  { tx: '165px', ty: '-45px', color: '#EC4899', shape: '🌈' },
  { tx: '-110px', ty: '-75px', color: '#F59E0B', shape: '✨' },
  { tx: '115px', ty: '-75px', color: '#06B6D4', shape: '⭐' },
  { tx: '-60px', ty: '-95px', color: '#F43F5E', shape: '🎊' },
  { tx: '60px', ty: '-95px', color: '#3B82F6', shape: '🌟' },
];

export const CelebrationBurst: React.FC<CelebrationBurstProps> = ({
  triggerKey,
  label = '¡Súper Bien!',
  streak = 0,
  calmMotion = false,
}) => {
  if (triggerKey <= 0) return null;

  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {!calmMotion &&
        CONFETTI_PIECES.map((piece, idx) => (
          <span
            key={idx}
            className="animate-confetti absolute text-2xl sm:text-3xl select-none drop-shadow-md"
            style={
              {
                '--tx': piece.tx,
                '--ty': piece.ty,
                animationDelay: `${(idx % 4) * 35}ms`,
              } as React.CSSProperties
            }
          >
            {piece.shape}
          </span>
        ))}

      <div className="animate-float-badge flex flex-col items-center gap-1.5">
        <div className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 text-white px-6 py-3 rounded-3xl border-4 border-white shadow-2xl flex items-center gap-2.5 text-xl sm:text-2xl font-extrabold">
          <Sparkles className="w-6 h-6 text-yellow-200" />
          <span>{label}</span>
          <Star className="w-6 h-6 fill-yellow-200 text-yellow-100" />
        </div>
        {streak >= 2 && (
          <div className="bg-emerald-500 text-white px-4 py-1 rounded-2xl border-2 border-white shadow-lg text-sm font-extrabold">
            🔥 ¡Racha x{streak}!
          </div>
        )}
      </div>
    </div>
  );
};
