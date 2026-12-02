import React from 'react';
import { Accessibility, Eye, Languages, Sparkles, Tablet, Volume2, X } from 'lucide-react';
import { AccessibilitySettings } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';
import { ToyButton } from '../ui/ToyButton';

interface Props {
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
  onOpenIpadHelp: () => void;
  onClose: () => void;
}

export const AccessibilityModal: React.FC<Props> = ({
  settings,
  onChange,
  onOpenIpadHelp,
  onClose,
}) => {
  const toggle = (key: keyof AccessibilitySettings) => {
    soundEngine.playUiClick();
    onChange({ ...settings, [key]: !settings[key] });
  };

  const options: {
    key: keyof AccessibilitySettings;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'dyslexiaMode',
      title: 'Lectura Fácil (Dislexia)',
      desc: 'Aumenta el espacio entre letras y líneas para leer con mayor claridad.',
      icon: <Eye className="w-5 h-5 text-sky-600" />,
    },
    {
      key: 'autoVoice',
      title: 'Narrador Automático por Voz',
      desc: 'Lee en voz alta las preguntas y pistas al iniciar cada tarjeta.',
      icon: <Volume2 className="w-5 h-5 text-emerald-600" />,
    },
    {
      key: 'calmMotion',
      title: 'Modo Calma (Movimiento Suave)',
      desc: 'Reduce las animaciones rápidas para mayor comodidad sensorial.',
      icon: <Sparkles className="w-5 h-5 text-purple-600" />,
    },
    {
      key: 'highContrast',
      title: 'Alto Contraste Visual',
      desc: 'Refuerza el contraste de botones, bordes y textos.',
      icon: <Accessibility className="w-5 h-5 text-amber-600" />,
    },
    {
      key: 'bilingualHints',
      title: 'Pistas Bilingües (Español + Inglés)',
      desc: 'Muestra traducciones de apoyo en matemáticas, planetas y cuerpo humano.',
      icon: <Languages className="w-5 h-5 text-rose-600" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border-4 border-purple-300 shadow-2xl">
        <div className="px-6 py-4 bg-gradient-to-r from-purple-500 to-indigo-600 text-white flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Accessibility className="w-6 h-6" />
            <h2 className="text-xl font-extrabold">Centro Inclusivo e iPad</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/20 hover:bg-white/30 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3">
          {options.map((opt) => {
            const active = settings[opt.key];
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggle(opt.key)}
                className={`p-4 rounded-2xl border-2 border-b-[5px] text-left flex items-center justify-between gap-4 cursor-pointer transition-all active:border-b-2 active:translate-y-[3px] ${
                  active
                    ? 'bg-purple-50 border-purple-500'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-white border-2 border-slate-200 shrink-0 shadow-sm">
                    {opt.icon}
                  </div>
                  <div>
                    <div className="font-extrabold text-sm sm:text-base text-slate-900">
                      {opt.title}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-600">
                      {opt.desc}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 border-b-2 ${
                    active
                      ? 'bg-purple-600 border-purple-800 text-white'
                      : 'bg-slate-200 border-slate-300 text-slate-700'
                  }`}
                >
                  {active ? 'Activo' : 'Apagado'}
                </span>
              </button>
            );
          })}

          <div className="pt-2 border-t-2 border-slate-100">
            <ToyButton
              color="indigo"
              size="md"
              className="w-full"
              onClick={onOpenIpadHelp}
            >
              <Tablet className="w-5 h-5" />
              Instalar en iPad / Guardar Progreso
            </ToyButton>
          </div>
        </div>
      </div>
    </div>
  );
};
