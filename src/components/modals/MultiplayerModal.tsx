import React, { useMemo, useState } from 'react';
import { Check, Copy, Globe, KeyRound, LogOut, Send, Users, X } from 'lucide-react';
import {
  MultiplayerChatMessage,
  MultiplayerConnectionStatus,
  MultiplayerRealm,
  PetCustomization,
  RemotePlayerState,
} from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';
import { ToyButton } from '../ui/ToyButton';

interface MultiplayerModalProps {
  status: MultiplayerConnectionStatus;
  roomCode: string | null;
  selfId: string | null;
  localCustomization: PetCustomization;
  localRealm: MultiplayerRealm;
  remotePlayers: RemotePlayerState[];
  chatMessages: MultiplayerChatMessage[];
  errorMessage: string | null;
  onConnectPublic: () => void;
  onCreatePrivateRoom: () => void;
  onJoinRoomCode: (code: string) => void;
  onDisconnect: () => void;
  onSendChat: (text: string) => void;
  onClose: () => void;
}

const SPECIES_EMOJI: Record<string, string> = {
  lumi: '🦜',
  neko: '🐱',
  dog: '🐶',
  sheep: '🐑',
};

const REALM_LABELS: Record<MultiplayerRealm, string> = {
  park: 'Parque',
  paintArena: 'Spliptoon',
  parkour: 'Parkour 30',
  quizArena: 'Cueva Quiz',
};

const QUICK_CHATS = [
  '¡Hola! 👋',
  '¡Vamos a Spliptoon! 🎨',
  '¡Al Parkour! ⚡',
  '¡Buen juego! ⭐',
];

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  status,
  roomCode,
  localCustomization,
  localRealm,
  remotePlayers,
  chatMessages,
  errorMessage,
  onConnectPublic,
  onCreatePrivateRoom,
  onJoinRoomCode,
  onDisconnect,
  onSendChat,
  onClose,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const shareInviteUrl = useMemo(() => {
    if (typeof window === 'undefined' || !roomCode) return '';
    const base = window.location.origin.replace('://ais-dev-', '://ais-pre-');
    return `${base}/?room=${encodeURIComponent(roomCode)}`;
  }, [roomCode]);

  const handleCopyInvite = async () => {
    if (!shareInviteUrl) return;
    soundEngine.playUiClick();
    try {
      await navigator.clipboard.writeText(shareInviteUrl);
      setCopiedLink(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareInviteUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedLink(true);
      } catch {
        // Ignore
      }
      document.body.removeChild(textarea);
    }
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatInput.trim();
    if (!cleaned) return;
    soundEngine.playUiClick();
    onSendChat(cleaned);
    setChatInput('');
  };

  const isConnected = status === 'connected';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white w-full max-w-xl max-h-[90dvh] rounded-3xl border-4 border-b-[8px] border-cyan-400 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <Users className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-lg sm:text-xl font-black leading-none">Modo Multijugador</h2>
              <p className="text-xs font-bold text-cyan-100 mt-0.5">
                {status === 'connected'
                  ? `Conectado · Sala ${roomCode === 'PUBLIC' ? 'Parque Público' : roomCode}`
                  : status === 'connecting'
                  ? 'Conectando al servidor...'
                  : 'Juega en tiempo real con amigos'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            aria-label="Cerrar multijugador"
            className="p-2 rounded-xl bg-white/20 hover:bg-white/30 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-4">
          {errorMessage && (
            <div className="px-3.5 py-2 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-800 text-xs sm:text-sm font-extrabold">
              {errorMessage}
            </div>
          )}

          {/* Room Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ToyButton
              color="emerald"
              size="md"
              className="w-full"
              onClick={() => {
                soundEngine.playUiClick();
                onConnectPublic();
              }}
            >
              <Globe className="w-4 h-4" />
              Parque Público
            </ToyButton>
            <ToyButton
              color="amber"
              size="md"
              className="w-full"
              onClick={() => {
                soundEngine.playUiClick();
                onCreatePrivateRoom();
              }}
            >
              <KeyRound className="w-4 h-4" />
              Crear Sala Privada
            </ToyButton>
          </div>

          {/* Join by Code */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
              if (clean.length < 4) return;
              soundEngine.playUiClick();
              onJoinRoomCode(clean);
            }}
            className="flex items-stretch gap-2"
          >
            <input
              type="text"
              value={joinCode}
              maxLength={8}
              onChange={(e) =>
                setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
              }
              placeholder="Código de sala (ej. K7M2)"
              className="flex-1 px-3.5 py-2 rounded-2xl border-2 border-slate-300 focus:border-cyan-500 outline-none font-black text-sm text-slate-900 uppercase tracking-wider"
            />
            <ToyButton
              color="sky"
              size="md"
              type="submit"
              disabled={joinCode.trim().length < 4}
            >
              Entrar
            </ToyButton>
          </form>

          {/* Active Room Banner & Invite Copy */}
          {isConnected && roomCode && (
            <div className="p-3.5 rounded-2xl bg-cyan-50 border-2 border-cyan-300 flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-cyan-700">
                  Sala Activa
                </div>
                <div className="font-black text-lg text-slate-900 tracking-wider">
                  {roomCode === 'PUBLIC' ? 'PARQUE PÚBLICO' : roomCode}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-cyan-100 border-2 border-cyan-400 text-cyan-900 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copiedLink ? '¡Copiado!' : 'Copiar Invitación'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onDisconnect();
                  }}
                  aria-label="Desconectar del multijugador"
                  className="px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 border-2 border-rose-700 text-white font-black text-xs flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Salir
                </button>
              </div>
            </div>
          )}

          {/* Connected Players Roster */}
          <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-3">
            <div className="text-xs font-black text-slate-700 uppercase tracking-wide mb-2">
              Jugadores en Sala ({1 + remotePlayers.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
              <div className="px-3 py-2 rounded-xl bg-white border-2 border-emerald-400 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg leading-none">
                    {SPECIES_EMOJI[localCustomization.species] ?? '🦜'}
                  </span>
                  <span className="font-black text-xs sm:text-sm text-slate-900 truncate">
                    {localCustomization.name} (Tú)
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-black shrink-0">
                  {REALM_LABELS[localRealm]}
                </span>
              </div>

              {remotePlayers.map((rp) => (
                <div
                  key={rp.id}
                  className="px-3 py-2 rounded-xl bg-white border-2 border-sky-200 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg leading-none">
                      {SPECIES_EMOJI[rp.customization.species] ?? '🦜'}
                    </span>
                    <span className="font-black text-xs sm:text-sm text-slate-900 truncate">
                      {rp.name}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-800 text-[10px] font-black shrink-0">
                    {REALM_LABELS[rp.realm] ?? 'Parque'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Room Chat */}
          {isConnected && (
            <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-3 flex flex-col gap-2">
              <div className="text-xs font-black text-slate-700 uppercase tracking-wide">
                Chat de la Sala
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CHATS.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSendChat(phrase);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-white hover:bg-cyan-50 border border-cyan-300 text-slate-800 font-extrabold text-xs cursor-pointer"
                  >
                    {phrase}
                  </button>
                ))}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-2.5 max-h-32 overflow-y-auto flex flex-col gap-1.5 text-xs">
                {chatMessages.length === 0 ? (
                  <div className="text-slate-400 font-bold text-center py-2">
                    Envía un saludo a los jugadores de la sala
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div key={msg.id} className="leading-snug break-words">
                      <span className="font-black text-indigo-700">{msg.senderName}: </span>
                      <span className="font-bold text-slate-800">{msg.text}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSubmitChat} className="flex items-stretch gap-2">
                <input
                  type="text"
                  value={chatInput}
                  maxLength={90}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Escribe un mensaje..."
                  className="flex-1 px-3 py-2 rounded-xl border-2 border-slate-300 focus:border-cyan-500 outline-none text-xs sm:text-sm font-bold text-slate-900"
                />
                <button
                  type="submit"
                  aria-label="Enviar mensaje"
                  className="px-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 border-2 border-cyan-700 text-white font-black flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
