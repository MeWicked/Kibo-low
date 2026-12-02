import React from 'react';

interface LoadingOverlayProps {
  visible: boolean;
  label?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ visible }) => {
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-[120] bg-black flex items-center justify-center select-none transition-opacity duration-300 ease-out will-change-[opacity] ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className={`relative w-24 h-24 flex items-center justify-center transition-transform duration-300 ease-out will-change-transform ${
          visible ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-20 h-20 animate-spin [animation-duration:1.4s] [animation-timing-function:linear] drop-shadow-[0_0_24px_rgba(250,204,21,0.55)]"
          aria-hidden="true"
        >
          <polygon points="50,6 92,50 50,50" fill="#FEF08A" />
          <polygon points="50,6 50,50 8,50" fill="#FDE047" />
          <polygon points="8,50 50,50 50,94" fill="#FACC15" />
          <polygon points="92,50 50,94 50,50" fill="#EAB308" />
          <polygon
            points="50,6 92,50 50,94 8,50"
            fill="none"
            stroke="#FEF9C3"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="50" y1="6" x2="50" y2="94" stroke="#FDE68A" strokeWidth="1.5" opacity="0.6" />
          <line x1="8" y1="50" x2="92" y2="50" stroke="#CA8A04" strokeWidth="1.5" opacity="0.55" />
        </svg>
      </div>
    </div>
  );
};
