import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  inputRef: React.MutableRefObject<{ x: number; y: number }>;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ inputRef }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const maxRadius = 38;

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
      className="relative w-[122px] h-[122px] rounded-full bg-white/95 border-4 border-b-[7px] border-sky-400 shadow-xl flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
    >
      {/* Direction rings */}
      <div className="w-[82px] h-[82px] rounded-full border-2 border-dashed border-sky-200 pointer-events-none" />

      {/* Movable 3D Thumb Knob */}
      <div
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
        className="absolute w-14 h-14 rounded-full bg-gradient-to-b from-sky-400 to-sky-600 border-3 border-b-[5px] border-sky-800 shadow-lg pointer-events-none flex items-center justify-center"
      >
        <div className="w-8 h-3 rounded-full bg-white/35 -mt-4" />
      </div>
    </div>
  );
};
