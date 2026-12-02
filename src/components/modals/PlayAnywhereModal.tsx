import React, { useRef, useState } from 'react';
import { Check, Copy, Download, Share2, Tablet, Upload, X } from 'lucide-react';
import { PlayerProgress } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';
import { validateAndSanitizeProgress } from '../../utils/validation';
import { ToyButton } from '../ui/ToyButton';

interface Props {
  progress: PlayerProgress;
  onImportProgress: (next: PlayerProgress) => void;
  onClose: () => void;
}

export const PlayAnywhereModal: React.FC<Props> = ({
  progress,
  onImportProgress,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const shareUrl = (() => {
    if (typeof window === 'undefined') return 'https://kiboworld3d.app';
    try {
      const parsed = new URL(window.location.href);
      if (parsed.hostname.startsWith('ais-dev-')) {
        parsed.hostname = `ais-pre-${parsed.hostname.slice('ais-dev-'.length)}`;
      }
      return parsed.toString();
    } catch {
      return window.location.href.replace('://ais-dev-', '://ais-pre-');
    }
  })();

  const handleCopyLink = async () => {
    let success = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(shareUrl);
        success = true;
      } catch {
        success = false;
      }
    }
    if (!success) {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        success = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        success = false;
      }
    }
    if (success) {
      soundEngine.playSuccess();
      setCopied(true);
      setStatusMsg(null);
      setTimeout(() => setCopied(false), 2500);
    } else {
      setStatusMsg({
        type: 'error',
        text: 'Copia el enlace directamente desde la barra de Safari en tu iPad.',
      });
    }
  };

  const handleExportSave = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiboworld-progreso-${progress.customization.name.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.playSuccess();
    setStatusMsg({
      type: 'success',
      text: '¡Archivo guardado en Archivos de tu iPad! Puedes cargarlo en otro equipo.',
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      soundEngine.playGentleOops();
      setStatusMsg({
        type: 'error',
        text: 'Formato no válido. Elige un archivo .json guardado de KiboWorld.',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      soundEngine.playGentleOops();
      setStatusMsg({
        type: 'error',
        text: 'El archivo pesa demasiado (máximo 2 MB).',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as unknown;
        const result = validateAndSanitizeProgress(parsed);
        if (result.ok) {
          onImportProgress(result.data);
          soundEngine.playLevelUp();
          setStatusMsg({
            type: 'success',
            text: '¡Partida validada y cargada con éxito! Tu mascota y estrellas ya están aquí.',
          });
        } else {
          soundEngine.playGentleOops();
          setStatusMsg({ type: 'error', text: result.error });
        }
      } catch {
        soundEngine.playGentleOops();
        setStatusMsg({
          type: 'error',
          text: 'No se pudo leer el archivo JSON seleccionado.',
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-3xl border-4 border-sky-300 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-cyan-500 to-sky-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Tablet className="w-6 h-6" />
            <h2 className="text-xl font-extrabold">Instalar en tu iPad o Llevar</h2>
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

        <div className="p-5 sm:p-6 flex flex-col gap-4 overflow-y-auto">
          {/* 1. iPad Fullscreen App Shortcut */}
          <div className="bg-emerald-50 border-2 border-b-4 border-emerald-200 rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-extrabold text-emerald-950">
              <Tablet className="w-5 h-5 text-emerald-600" />
              1. Ponlo como App en la pantalla de tu iPad (Pantalla Completa)
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-700 leading-relaxed">
              Abre el enlace en <strong>Safari</strong>, toca el botón{' '}
              <strong>Compartir</strong> (cuadrado con flecha hacia arriba) y elige{' '}
              <strong>&ldquo;Agregar a inicio&rdquo;</strong>. ¡Así jugarás con Lumi sin barras ni complicaciones!
            </p>
          </div>

          {/* 2. Copy Link */}
          <div className="bg-sky-50 border-2 border-b-4 border-sky-200 rounded-2xl p-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-2 font-extrabold text-sky-950">
              <Share2 className="w-5 h-5 text-sky-600" />
              2. Enlace directo para abrir en otro iPad o tablet
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-white border-2 border-sky-200 text-xs font-mono font-bold text-slate-700"
              />
              <ToyButton color={copied ? 'emerald' : 'sky'} size="sm" onClick={handleCopyLink}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copiado' : 'Copiar'}
              </ToyButton>
            </div>
          </div>

          {/* 3. Export / Import Save */}
          <div className="bg-amber-50 border-2 border-b-4 border-amber-200 rounded-2xl p-4 flex flex-col gap-3">
            <div className="font-extrabold text-amber-950">
              3. Guardar o pasar a {progress.customization.name} y tus {progress.stars} ⭐ a otro iPad
            </div>
            <div className="flex flex-wrap gap-3">
              <ToyButton color="amber" size="sm" onClick={handleExportSave}>
                <Download className="w-4 h-4" />
                Guardar Partida
              </ToyButton>
              <ToyButton
                color="purple"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                Cargar Partida
              </ToyButton>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {statusMsg && (
            <div
              role="alert"
              className={`border-2 rounded-2xl p-3 text-sm font-extrabold text-center ${
                statusMsg.type === 'error'
                  ? 'bg-rose-100 border-rose-400 text-rose-950'
                  : 'bg-emerald-100 border-emerald-400 text-emerald-950'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
