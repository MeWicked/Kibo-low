import React, { useRef, useState } from 'react';
import { ControlColorTheme } from '../../types/game';

interface VirtualJoystickProps {
  inputRef: React.MutableRefObject<{ x: number; y: number }>;
  scale?: number;
  colorTheme?: ControlColorTheme;
}

const JOYSTICK_THEME_MAP: Record<
  ControlColorTheme,
  { border: string; ring: string; knob: string }
> = {
  sky: {
    border: 'border-sky-400',
    ring: 'border-sky-200',
    knob: 'from-sky-400 to-sky-600 border-sky-800',
  },
  emerald: {
    border: 'border-emerald-400',
    ring: 'border-emerald-200',
    knob: 'from-emerald-400 to-emerald-600 border-emerald-800',
  },
  purple: {
    border: 'border-purple-400',
    ring: 'border-purple-200',
    knob: 'from-purple-400 to-purple-600 border-purple-800',
  },
  amber: {
    border: 'border-amber-400',
    ring: 'border-amber-200',
    knob: 'from-amber-400 to-amber-600 border-amber-800',
  },
  rose: {
    border: 'border-rose-400',
    ring: 'border-rose-200',
    knob: 'from-rose-400 to-rose-600 border-rose-800',
  },
};

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  inputRef,
  scale = 1.0,
  colorTheme = 'sky',
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const safeScale = Math.max(0.75, Math.min(1.35, scale));
  const basePx = Math.round(122 * safeScale);
  const ringPx = Math.round(82 * safeScale);
  const knobPx = Math.round(56 * safeScale);
  const maxRadius = 38 * safeScale;
  const palette = JOYSTICK_THEME_MAP[colorTheme] ?? JOYSTICK_THEME_MAP.sky;

  const updateFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    inputRef.current.x = dx / maxRadius;
    inputRef.current.y = dy / maxRadius;
  };

  const reset = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.x = 0;
    inputRef.current.y = 0;
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Joystick táctil para mover a Kibo"
      style={{ width: `${basePx}px`, height: `${basePx}px` }}
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if unsupported
        }
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
      className={`relative rounded-full bg-white/95 border-4 border-b-[7px] ${palette.border} shadow-xl flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing`}
    >
      {/* Direction rings */}
      <div
        style={{ width: `${ringPx}px`, height: `${ringPx}px` }}
        className={`rounded-full border-2 border-dashed ${palette.ring} pointer-events-none`}
      />

      {/* Movable 3D Thumb Knob */}
      <div
        style={{
          width: `${knobPx}px`,
          height: `${knobPx}px`,
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
        className={`absolute rounded-full bg-gradient-to-b ${palette.knob} border-3 border-b-[5px] shadow-lg pointer-events-none flex items-center justify-center`}
      >
        <div className="w-8 h-3 rounded-full bg-white/35 -mt-4" />
      </div>
    </div>
  );
};
