import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Crown,
  DoorOpen,
  EyeOff,
  Hammer,
  Map as MapIcon,
  Megaphone,
  MessageSquare,
  Play,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import {
  getSuitColorMeta,
  IMPOSTOR_ROOM_LABELS,
  IMPOSTOR_SUIT_COLORS,
  SKELD_ROOMS,
  SKELD_TASK_STATIONS,
  SKELD_VENTS,
} from '../../data/impostorContent';
import {
  ImpostorCommand,
  ImpostorHudState,
  ImpostorSuitColorId,
} from '../../types/game';
import { ImpostorTaskModal, SabotageFixModal } from './ImpostorTasks';

interface ImpostorOverlayProps {
  state: ImpostorHudState;
  onCommand: (cmd: ImpostorCommand) => void;
}

const AvatarDot: React.FC<{
  color: ImpostorSuitColorId;
  alive?: boolean;
  size?: 'sm' | 'md' | 'lg';
}> = ({ color, alive = true, size = 'md' }) => {
  const meta = getSuitColorMeta(color);
  const dim =
    size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-7 h-7' : 'w-10 h-10';
  return (
    <div
      className={`${dim} relative rounded-2xl border-2 border-white/80 shadow-md flex items-center justify-center shrink-0 ${
        alive ? '' : 'opacity-45 grayscale'
      }`}
      style={{ backgroundColor: meta.hex }}
    >
      <div className="w-3/5 h-2/5 rounded-full bg-sky-200 border border-slate-900/40 -mt-1" />
      {!alive && (
        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-[10px] font-black text-white flex items-center justify-center">
          X
        </span>
      )}
    </div>
  );
};

export const ImpostorOverlay: React.FC<ImpostorOverlayProps> = ({ state, onCommand }) => {
  const [showMinimap, setShowMinimap] = useState(false);
  const [showNotebook, setShowNotebook] = useState(false);
  const [notebookPageIdx, setNotebookPageIdx] = useState(0);
  const [showSabotageMenu, setShowSabotageMenu] = useState(false);
  const [activeSabotageNode, setActiveSabotageNode] = useState<string | null>(null);
  const [showColorModal, setShowColorModal] = useState(false);
  const [roomInput, setRoomInput] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedVoteTarget, setSelectedVoteTarget] = useState<string | 'skip' | null>(null);

  const me = state.participants.find((p) => p.id === state.selfId);
  const canChat = state.phase === 'discussion' && !state.selfIsGhost;

  const myActiveTaskStations = useMemo(() => {
    const map = new Map<string, string>();
    state.tasks.forEach((t) => {
      if (!t.completed) {
        const st = t.steps[t.currentStep];
        if (st) map.set(st.stationId, t.title);
      }
    });
    return map;
  }, [state.tasks]);

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned || !canChat) return;
    onCommand({ type: 'send_meeting_chat', text: cleaned });
    setChatDraft('');
  };

  const copyRoomInvite = async () => {
    if (!state.roomCode) return;
    const base = window.location.href.split('?')[0].replace('ais-dev-', 'ais-pre-');
    const url = `${base}?room=${state.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  // =========================================================================
  // 1. LOBBY OVERLAY
  // =========================================================================
  if (state.phase === 'lobby') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
        {/* Top Lobby Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 pointer-events-auto">
          <div className="rounded-3xl bg-slate-900/90 border border-slate-700 text-white px-4 py-3 shadow-2xl max-w-xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xl font-black tracking-tight text-rose-400">
                IMPOSTOR
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-sm font-bold text-sky-200">
                {state.isMultiplayerRoom && state.roomCode
                  ? `Sala ${state.isRoomPublic ? 'Pública' : 'Privada'}: ${state.roomCode}`
                  : 'Sala Local (Solo + NPCs)'}
              </span>
              {state.isHost && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300">
                  <Crown className="w-3.5 h-3.5" />
                  Líder
                </span>
              )}
            </div>

            {/* Public/Private Room Coordination Controls */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {!state.isMultiplayerRoom ? (
                <>
                  <button
                    type="button"
                    onClick={() => onCommand({ type: 'create_mp_room', isPublic: true })}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    Crear Sala Pública
                  </button>
                  <button
                    type="button"
                    onClick={() => onCommand({ type: 'create_mp_room', isPublic: false })}
                    className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    Crear Sala Privada
                  </button>
                  <div className="flex items-center gap-1">
                    <input
                      value={roomInput}
                      onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                      placeholder="Código"
                      maxLength={6}
                      className="w-20 px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-600 text-xs font-bold uppercase text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (roomInput.trim().length >= 4) {
                          onCommand({ type: 'join_mp_room', code: roomInput.trim() });
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                    >
                      Unirse
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCommand({ type: 'refresh_public_rooms' })}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                  >
                    Ver Públicas
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={copyRoomInvite}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-xs cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Enlace Copiado' : 'Copiar Invitación'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCommand({ type: 'leave_mp_room' })}
                    className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs cursor-pointer"
                  >
                    Salir de Sala
                  </button>
                </>
              )}
            </div>

            {/* Public Rooms Quick List */}
            {!state.isMultiplayerRoom && state.publicRooms.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-slate-700/80 space-y-1.5">
                <div className="text-xs font-bold text-emerald-300">Salas Públicas Abiertas:</div>
                <div className="flex flex-wrap gap-2">
                  {state.publicRooms.map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => onCommand({ type: 'join_mp_room', code: r.code })}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <span className="text-emerald-300">{r.code}</span>
                      <span>· {r.hostName}</span>
                      <span className="text-slate-400">
                        ({r.playerCount}/{r.maxPlayers})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onCommand({ type: 'exit' })}
            className="px-4 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-rose-600 border border-slate-700 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer"
          >
            <DoorOpen className="w-4 h-4" />
            Salir al Parque
          </button>
        </div>

        {/* Bottom-Right / Side Match Settings + Color Customization */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* Suit Color Selector Card */}
          <div className="pointer-events-auto rounded-3xl bg-slate-900/90 border border-slate-700 text-white p-3.5 shadow-2xl max-w-xs">
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs font-black text-sky-300">
                Tu Color de Astronauta
              </span>
              <span className="text-xs text-slate-400">
                {state.participants.length} / {state.settings.maxPlayers} listos
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {IMPOSTOR_SUIT_COLORS.map((c) => {
                const takenByOther =
                  c.id !== state.selfColor && state.takenColors.includes(c.id);
                const selected = c.id === state.selfColor;
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={takenByOther}
                    onClick={() => onCommand({ type: 'set_color', color: c.id })}
                    title={c.label}
                    className={`w-9 h-9 rounded-xl border-2 transition-transform cursor-pointer flex items-center justify-center ${
                      selected
                        ? 'border-white scale-110 ring-2 ring-amber-300'
                        : takenByOther
                        ? 'opacity-30 border-slate-600 cursor-not-allowed'
                        : 'border-white/30 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {selected && <Check className="w-4 h-4 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 text-[11px] text-slate-300">
              Los puestos vacíos se completan automáticamente con NPCs inteligentes.
            </div>
          </div>

          {/* Leader Settings + Start Button */}
          <div className="pointer-events-auto rounded-3xl bg-slate-900/92 border border-slate-700 text-white p-4 shadow-2xl w-full sm:w-80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-amber-300">
                Configuración de Partida
              </span>
              {!state.isHost && (
                <span className="text-xs text-slate-400">Solo el Líder edita</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-800/90 rounded-xl p-2 flex items-center justify-between">
                <span>Jugadores</span>
                <div className="flex items-center gap-1.5 font-black tabular-nums">
                  <button
                    type="button"
                    disabled={!state.isHost || state.settings.maxPlayers <= 6}
                    onClick={() =>
                      onCommand({
                        type: 'update_settings',
                        settings: { maxPlayers: state.settings.maxPlayers - 1 },
                      })
                    }
                    className="w-6 h-6 rounded bg-slate-700 disabled:opacity-35 cursor-pointer"
                  >
                    -
                  </button>
                  <span>{state.settings.maxPlayers}</span>
                  <button
                    type="button"
                    disabled={!state.isHost || state.settings.maxPlayers >= 11}
                    onClick={() =>
                      onCommand({
                        type: 'update_settings',
                        settings: { maxPlayers: state.settings.maxPlayers + 1 },
                      })
                    }
                    className="w-6 h-6 rounded bg-slate-700 disabled:opacity-35 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-slate-800/90 rounded-xl p-2 flex items-center justify-between">
                <span>Impostores</span>
                <div className="flex items-center gap-1.5 font-black tabular-nums">
                  <button
                    type="button"
                    disabled={!state.isHost || state.settings.impostorCount <= 1}
                    onClick={() =>
                      onCommand({
                        type: 'update_settings',
                        settings: { impostorCount: state.settings.impostorCount - 1 },
                      })
                    }
                    className="w-6 h-6 rounded bg-slate-700 disabled:opacity-35 cursor-pointer"
                  >
                    -
                  </button>
                  <span>{state.settings.impostorCount}</span>
                  <button
                    type="button"
                    disabled={
                      !state.isHost ||
                      state.settings.impostorCount >= (state.settings.maxPlayers <= 7 ? 2 : 3)
                    }
                    onClick={() =>
                      onCommand({
                        type: 'update_settings',
                        settings: { impostorCount: state.settings.impostorCount + 1 },
                      })
                    }
                    className="w-6 h-6 rounded bg-slate-700 disabled:opacity-35 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-slate-800/90 rounded-xl p-2 flex items-center justify-between">
                <span>Discusión</span>
                <button
                  type="button"
                  disabled={!state.isHost}
                  onClick={() => {
                    const opts = [15, 25, 40, 60];
                    const next = opts[(opts.indexOf(state.settings.discussionTime) + 1) % opts.length];
                    onCommand({ type: 'update_settings', settings: { discussionTime: next } });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-700 font-black tabular-nums cursor-pointer disabled:opacity-50"
                >
                  {state.settings.discussionTime}s
                </button>
              </div>

              <div className="bg-slate-800/90 rounded-xl p-2 flex items-center justify-between">
                <span>Votación</span>
                <button
                  type="button"
                  disabled={!state.isHost}
                  onClick={() => {
                    const opts = [30, 40, 60];
                    const next = opts[(opts.indexOf(state.settings.votingTime) + 1) % opts.length];
                    onCommand({ type: 'update_settings', settings: { votingTime: next } });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-700 font-black tabular-nums cursor-pointer disabled:opacity-50"
                >
                  {state.settings.votingTime}s
                </button>
              </div>

              <button
                type="button"
                disabled={!state.isHost}
                onClick={() =>
                  onCommand({
                    type: 'update_settings',
                    settings: { anonymousVotes: !state.settings.anonymousVotes },
                  })
                }
                className="bg-slate-800/90 rounded-xl p-2 flex items-center justify-between cursor-pointer disabled:opacity-50"
              >
                <span>Votos Anónimos</span>
                <span className={state.settings.anonymousVotes ? 'text-emerald-400 font-black' : 'text-slate-400 font-bold'}>
                  {state.settings.anonymousVotes ? 'Sí' : 'No'}
                </span>
              </button>

              <button
                type="button"
                disabled={!state.isHost}
                onClick={() =>
                  onCommand({
                    type: 'update_settings',
                    settings: { enableDetective: !state.settings.enableDetective },
                  })
                }
                className="bg-slate-800/90 rounded-xl p-2 flex items-center justify-between cursor-pointer disabled:opacity-50"
              >
                <span>Rol Detective</span>
                <span className={state.settings.enableDetective ? 'text-cyan-300 font-black' : 'text-slate-400 font-bold'}>
                  {state.settings.enableDetective ? 'Sí' : 'No'}
                </span>
              </button>
            </div>

            {state.nearColorTerminal && (
              <button
                type="button"
                onClick={() => setShowColorModal(true)}
                className="w-full py-2 rounded-xl bg-cyan-500 text-slate-950 font-black text-xs cursor-pointer"
              >
                Abrir Terminal de Colores
              </button>
            )}

            <button
              type="button"
              disabled={!state.isHost}
              onClick={() => onCommand({ type: 'start_match' })}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-lime-400 hover:brightness-105 disabled:opacity-45 text-slate-950 font-black text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              {state.isHost ? 'Iniciar Partida' : 'Esperando al Líder...'}
            </button>
          </div>
        </div>

        {showColorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 max-w-sm w-full text-white space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-lg">Color de Traje</h3>
                <button
                  type="button"
                  onClick={() => setShowColorModal(false)}
                  className="p-2 rounded-xl bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {IMPOSTOR_SUIT_COLORS.map((c) => {
                  const taken = c.id !== state.selfColor && state.takenColors.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={taken}
                      onClick={() => {
                        onCommand({ type: 'set_color', color: c.id });
                        setShowColorModal(false);
                      }}
                      className="p-2 rounded-2xl border border-white/20 flex flex-col items-center gap-1 disabled:opacity-30 cursor-pointer"
                      style={{ backgroundColor: c.darkHex }}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-white"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="text-[11px] font-bold">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. SHHHH! INTRO (CARTOON DOG SPOTLIGHT)
  // =========================================================================
  if (state.phase === 'shhh') {
    return (
      <div className="fixed inset-0 z-40 bg-slate-950/88 flex flex-col items-center justify-end pb-14 pointer-events-auto">
        <div className="relative text-center space-y-2 animate-bounce">
          <div className="text-6xl sm:text-7xl font-black tracking-widest text-white drop-shadow-[0_6px_24px_rgba(255,255,255,0.45)]">
            SHHHH!
          </div>
          <p className="text-sm font-bold text-slate-300">
            Guarda silencio... la nave está por despegar
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. ROLE REVEAL LINEUP
  // =========================================================================
  if (state.phase === 'role_reveal') {
    const isImp = state.selfRole === 'impostor';
    const isDet = state.selfRole === 'detective';
    const lineup = isImp
      ? state.participants.filter((p) => p.role === 'impostor')
      : state.participants;
    return (
      <div
        className={`fixed inset-0 z-40 flex flex-col items-center justify-between py-10 px-4 pointer-events-auto ${
          isImp
            ? 'bg-gradient-to-b from-rose-950/90 via-slate-950/75 to-slate-950/95'
            : 'bg-gradient-to-b from-sky-950/90 via-slate-950/70 to-slate-950/95'
        }`}
      >
        <div className="text-center space-y-2">
          <div
            className={`text-4xl sm:text-6xl font-black tracking-wide ${
              isImp
                ? 'text-rose-500'
                : isDet
                ? 'text-amber-300'
                : 'text-cyan-300'
            }`}
          >
            {isImp ? 'IMPOSTOR' : isDet ? 'DETECTIVE' : 'TRIPULANTE'}
          </div>
          <p className="text-sm sm:text-base font-bold text-white/90 max-w-md mx-auto">
            {isImp
              ? 'Sabotea la nave, usa los ductos y da bonks de juguete sin que te descubran.'
              : isDet
              ? 'Tripulante especial: interroga hasta 3 sospechosos por incidente con tu libreta.'
              : `Completa las tareas de la nave y descubre ${
                  state.settings.impostorCount === 1 ? 'al Impostor' : `a los ${state.settings.impostorCount} Impostores`
                }.`}
          </p>
        </div>

        <div className="text-xs font-bold text-slate-300">
          {me ? `${me.name} (Centro)` : ''}
        </div>

        {/* All Players Lineup at Bottom */}
        <div className="w-full max-w-4xl flex flex-wrap items-center justify-center gap-3">
          {lineup.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col items-center gap-1 px-2.5 py-2 rounded-2xl bg-slate-900/75 border ${
                p.id === state.selfId ? 'border-amber-300 scale-110' : 'border-white/15'
              }`}
            >
              <AvatarDot color={p.color} size="md" />
              <span className="text-xs font-extrabold text-white truncate max-w-[76px]">
                {p.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. REPORT / EMERGENCY FULL-SCREEN BANNER
  // =========================================================================
  if (state.phase === 'report_banner') {
    const isBodyReport = Boolean(state.meetingVictimName);
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center pointer-events-auto">
        <div
          className={`max-w-2xl w-full rounded-3xl p-8 border-4 shadow-2xl space-y-4 ${
            isBodyReport
              ? 'bg-gradient-to-br from-rose-700 to-rose-950 border-amber-300'
              : 'bg-gradient-to-br from-amber-500 to-orange-700 border-white'
          }`}
        >
          <div className="flex justify-center">
            {isBodyReport && state.meetingVictimColor ? (
              <AvatarDot color={state.meetingVictimColor} alive={false} size="lg" />
            ) : (
              <Megaphone className="w-16 h-16 text-white animate-bounce" />
            )}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            {isBodyReport
              ? '¡HAN REPORTADO A UN KIBO LASTIMADO!'
              : '¡REUNIÓN DE EMERGENCIA!'}
          </h1>
          <p className="text-base sm:text-lg font-bold text-amber-100">
            {isBodyReport
              ? `${state.meetingReporterName} encontró a ${state.meetingVictimName} llorando.`
              : `${state.meetingReporterName} presionó el botón central.`}
          </p>
          <p className="text-xs font-bold text-white/80">
            Reuniendo a todos en la mesa de Cafetería...
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. DISCUSSION & VOTING TABLET
  // =========================================================================
  if (state.phase === 'discussion') {
    return (
      <div className="fixed inset-0 z-40 bg-slate-950/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 pointer-events-auto">
        <div className="w-full max-w-5xl h-[90vh] max-h-[700px] rounded-3xl bg-slate-900 border-2 border-slate-600 text-white shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 sm:px-6 py-3 bg-slate-800 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-amber-300">
                {state.meetingTitle}
              </h2>
              <p className="text-xs text-slate-300">
                {state.inVotingSubphase
                  ? `Fase de Votación · Quedan ${state.votingTimeLeft}s`
                  : `Fase de Discusión · Votación abre en ${state.discussionTimeLeft}s`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {state.selfRole === 'detective' && (
                <button
                  type="button"
                  onClick={() => setShowNotebook(true)}
                  className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Libreta ({state.detectivePages.length})
                </button>
              )}
              {state.selfIsGhost && (
                <span className="px-3 py-1.5 rounded-xl bg-slate-700 text-slate-300 text-xs font-bold">
                  Espectador (solo observa)
                </span>
              )}
            </div>
          </div>

          {/* Body: Players Grid + Live Chat */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 overflow-hidden">
            {/* Players Voting Grid */}
            <div className="lg:col-span-7 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {state.participants.map((p) => {
                  const canSelect =
                    state.inVotingSubphase &&
                    !state.selfIsGhost &&
                    !me?.hasVoted &&
                    p.alive;
                  const isSelected = selectedVoteTarget === p.id;
                  const votersForP = state.participants.filter(
                    (v) => v.hasVoted && v.votedFor === p.id
                  );

                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={!canSelect}
                      onClick={() => setSelectedVoteTarget(p.id)}
                      className={`p-2.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                        !p.alive
                          ? 'bg-slate-950/70 border-slate-800 opacity-55'
                          : isSelected
                          ? 'bg-emerald-900/50 border-emerald-400 ring-2 ring-emerald-400 cursor-pointer'
                          : canSelect
                          ? 'bg-slate-800 hover:bg-slate-750 border-slate-600 cursor-pointer'
                          : 'bg-slate-800/80 border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarDot color={p.color} alive={p.alive} size="md" />
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm truncate flex items-center gap-1.5">
                            <span
                              className={
                                state.selfRole === 'impostor' && p.role === 'impostor'
                                  ? 'text-rose-400'
                                  : 'text-white'
                              }
                            >
                              {p.name}
                            </span>
                            {p.id === state.selfId && (
                              <span className="text-[11px] text-amber-300">(Tú)</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {!p.alive
                              ? 'Eliminado'
                              : p.hasVoted
                              ? 'Ya votó'
                              : 'Pensando...'}
                          </div>
                        </div>
                      </div>

                      {/* Vote indicators */}
                      <div className="flex items-center gap-1 shrink-0">
                        {p.hasVoted && (
                          <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                        {votersForP.length > 0 && (
                          <div className="flex -space-x-1">
                            {votersForP.map((v) =>
                              state.settings.anonymousVotes ? (
                                <span
                                  key={v.id}
                                  className="w-4 h-4 rounded-full bg-slate-400 border border-slate-900"
                                />
                              ) : (
                                <span
                                  key={v.id}
                                  className="w-4 h-4 rounded-full border border-white"
                                  style={{ backgroundColor: getSuitColorMeta(v.color).hex }}
                                  title={v.name}
                                />
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Vote Confirm & Skip Footer */}
              {state.inVotingSubphase && !state.selfIsGhost && !me?.hasVoted && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!selectedVoteTarget}
                    onClick={() => {
                      if (!selectedVoteTarget) return;
                      onCommand({ type: 'cast_vote', targetId: selectedVoteTarget });
                      setSelectedVoteTarget(null);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-sm cursor-pointer"
                  >
                    Confirmar Voto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCommand({ type: 'cast_vote', targetId: 'skip' });
                      setSelectedVoteTarget(null);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-slate-700 hover:bg-slate-600 text-white font-black text-sm cursor-pointer"
                  >
                    Saltar Voto (Skip)
                  </button>
                </div>
              )}
            </div>

            {/* Free-form Meeting Chat */}
            <div className="lg:col-span-5 flex flex-col min-h-0 rounded-2xl bg-slate-950/85 border border-slate-700 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-800/80 border-b border-slate-700 flex items-center gap-2 text-xs font-black text-sky-300">
                <MessageSquare className="w-4 h-4" />
                Chat de Discusión
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
                {state.chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-3 py-2 text-xs ${
                      m.isSystem
                        ? 'bg-amber-500/15 text-amber-200 border border-amber-500/30 font-bold'
                        : 'bg-slate-800/90 text-white'
                    }`}
                  >
                    {!m.isSystem && (
                      <div className="flex items-center gap-1.5 mb-0.5 font-black">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: getSuitColorMeta(m.senderColor).hex }}
                        />
                        <span>{m.senderName}</span>
                      </div>
                    )}
                    <p className="leading-snug break-words">{m.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendChat} className="p-2.5 border-t border-slate-700 flex gap-2">
                <input
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  disabled={!canChat}
                  maxLength={95}
                  placeholder={
                    state.selfIsGhost
                      ? 'Los espectadores no pueden escribir'
                      : 'Escribe dónde estabas o acusa...'
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-600 text-xs text-white disabled:opacity-45"
                />
                <button
                  type="submit"
                  disabled={!canChat || !chatDraft.trim()}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {showNotebook && (
          <DetectiveNotebookModal
            pages={state.detectivePages}
            pageIdx={notebookPageIdx}
            onChangePage={setNotebookPageIdx}
            onClose={() => setShowNotebook(false)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. SPACE EJECTION ANIMATION SCREEN
  // =========================================================================
  if (state.phase === 'ejection' && state.ejection) {
    const ej = state.ejection;
    const msg =
      ej.reason === 'tie'
        ? 'Empate en los votos. Nadie fue expulsado.'
        : ej.reason === 'skipped' || !ej.ejectedName
        ? 'Nadie fue expulsado (Skip).'
        : !state.settings.confirmEjects || ej.wasImpostor === null
        ? `${ej.ejectedName} fue expulsado al espacio.`
        : ej.wasImpostor
        ? `${ej.ejectedName} era un Impostor.`
        : `${ej.ejectedName} no era un Impostor.`;

    return (
      <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center overflow-hidden p-6 text-center pointer-events-auto">
        {ej.ejectedColor && (
          <div
            className="mb-8 animate-[spin_2.2s_linear_infinite] transition-transform"
            style={{ transform: 'translateX(0)' }}
          >
            <AvatarDot color={ej.ejectedColor} size="lg" />
          </div>
        )}
        <h2 className="text-2xl sm:text-4xl font-black text-white max-w-xl leading-snug">
          {msg}
        </h2>
        <p className="mt-3 text-sm font-bold text-slate-300">
          Quedan {ej.remainingImpostors} Impostor{ej.remainingImpostors === 1 ? '' : 'es'}.
        </p>
      </div>
    );
  }

  // =========================================================================
  // 7. VICTORY / DEFEAT SCREEN (CLEAN AS REQUESTED)
  // =========================================================================
  if (state.phase === 'ended') {
    const won =
      (state.winner === 'impostor' && state.selfRole === 'impostor') ||
      (state.winner === 'crew' && state.selfRole !== 'impostor');

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center pointer-events-auto">
        <div className="max-w-md w-full space-y-8">
          <h1
            className={`text-5xl sm:text-7xl font-black tracking-wider ${
              won ? 'text-emerald-400' : 'text-rose-500'
            }`}
          >
            {won ? 'VICTORIA' : 'DERROTA'}
          </h1>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              disabled={!state.isHost && state.isMultiplayerRoom}
              onClick={() => onCommand({ type: 'back_to_lobby' })}
              className="px-6 py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-black text-base cursor-pointer"
            >
              Volver a la sala
            </button>
            <button
              type="button"
              onClick={() => onCommand({ type: 'exit' })}
              className="px-6 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-black text-base cursor-pointer"
            >
              Salir al parque
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. ACTIVE GAMEPLAY HUD (PLAYING)
  // =========================================================================
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Red Flashing Vignette during Oxygen / Reactor Sabotage */}
      {state.sabotage !== 'none' && (
        <div className="fixed inset-0 pointer-events-none border-[10px] border-rose-600/75 bg-rose-600/20 animate-pulse z-10" />
      )}

      {/* Top Row: Global Task Bar + Personal Tasks | Room + Sabotage Alert | Map + Notebook + Exit */}
      <div className="relative z-20 flex items-start justify-between gap-3">
        {/* Global Green Task Bar + Task Checklist */}
        <div className="pointer-events-auto rounded-2xl bg-slate-900/88 border border-slate-700 text-white p-3 shadow-xl w-56 sm:w-64 space-y-2">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-emerald-300">Tareas Totales</span>
            <span className="tabular-nums">{Math.round(state.taskProgressPct)}%</span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-slate-800 border border-slate-600 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-300"
              style={{ width: `${Math.min(100, state.taskProgressPct)}%` }}
            />
          </div>

          <div className="space-y-1 pt-1">
            {state.selfRole === 'impostor' && (
              <div className="text-[11px] font-bold text-rose-300">
                Finge tareas o sabotea la nave
              </div>
            )}
            {state.tasks.map((t) => {
              const step = t.steps[t.currentStep] ?? t.steps[t.steps.length - 1];
              return (
                <div
                  key={t.id}
                  className={`text-[11px] leading-tight flex items-center gap-1.5 ${
                    t.completed ? 'text-emerald-400 line-through opacity-75' : 'text-slate-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      t.completed ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span className="truncate">
                    {t.title} ({t.completed ? t.steps.length : t.currentStep}/{t.steps.length}) ·{' '}
                    {IMPOSTOR_ROOM_LABELS[step.room]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: Room Label + Sabotage Alert + Ghost Banner */}
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-2xl bg-slate-900/88 border border-slate-700 text-white px-4 py-1.5 text-xs sm:text-sm font-black shadow-lg">
            {IMPOSTOR_ROOM_LABELS[state.currentRoom]}
          </div>

          {state.selfIsGhost && (
            <div className="rounded-2xl bg-indigo-950/90 border border-indigo-400 text-indigo-100 px-4 py-1.5 text-xs font-extrabold flex items-center gap-2 shadow-lg">
              <EyeOff className="w-4 h-4 text-cyan-300" />
              Modo Espectador · Invisible · Atraviesas paredes · No puedes escribir
            </div>
          )}

          {state.sabotage !== 'none' && (
            <div className="rounded-2xl bg-rose-700/95 border-2 border-amber-300 text-white px-4 py-2 text-xs sm:text-sm font-black flex items-center gap-2 shadow-2xl animate-bounce">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>
                {state.sabotage === 'o2'
                  ? `¡SABOTAJE O2! ${state.sabotageTimer}s · Arregla O2 y Admin (${state.sabotageFixedNodes.length}/2)`
                  : `¡FUSIÓN REACTOR! ${state.sabotageTimer}s · Paneles (${state.sabotageFixedNodes.length}/2)`}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Utilities: Map, Detective Notebook, Exit */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMinimap((v) => !v)}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-600 text-white font-black text-xs flex items-center gap-1.5 shadow-xl cursor-pointer"
          >
            <MapIcon className="w-4 h-4 text-cyan-300" />
            Mapa
          </button>

          {state.selfRole === 'detective' && (
            <button
              type="button"
              onClick={() => setShowNotebook(true)}
              className="px-3.5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-xl cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Libreta
            </button>
          )}

          <button
            type="button"
            onClick={() => onCommand({ type: 'exit' })}
            className="px-3 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-rose-600 border border-slate-600 text-white font-black text-xs flex items-center gap-1 shadow-xl cursor-pointer"
          >
            <DoorOpen className="w-4 h-4" />
            Salir
          </button>
        </div>
      </div>

      {/* Bottom-Right Contextual Action Cluster */}
      <div className="relative z-20 flex items-end justify-end">
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2.5 max-w-md">
          {/* Vent Hop Selector Popup if currently inside a vent */}
          {state.selfInVent && state.ventTargets.length > 0 && (
            <div className="w-full flex flex-wrap justify-end gap-2 mb-1">
              {state.ventTargets.map((vt) => (
                <button
                  key={vt.id}
                  type="button"
                  onClick={() => onCommand({ type: 'hop_vent', ventId: vt.id })}
                  className="px-3.5 py-2 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
                >
                  Ir a {vt.label}
                </button>
              ))}
            </div>
          )}

          {/* Sabotage Fix Button */}
          {state.nearSabotageNode && state.selfAlive && (
            <button
              type="button"
              onClick={() => setActiveSabotageNode(state.nearSabotageNode)}
              className="h-14 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
            >
              <Wrench className="w-5 h-5" />
              Reparar Sabotaje
            </button>
          )}

          {/* Task Use Button */}
          {state.nearTaskConsole && !state.selfInVent && (
            <button
              type="button"
              onClick={() => onCommand({ type: 'open_nearest_task' })}
              className="h-14 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              Usar Tarea
            </button>
          )}

          {/* Emergency Button (Cafeteria Table) */}
          {state.nearEmergencyButton && state.selfAlive && (
            <button
              type="button"
              disabled={state.emergencyCooldownLeft > 0}
              onClick={() => onCommand({ type: 'call_emergency' })}
              className="h-14 px-4 rounded-2xl bg-orange-500 hover:bg-orange-400 disabled:opacity-45 text-white font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
            >
              <Megaphone className="w-5 h-5" />
              {state.emergencyCooldownLeft > 0
                ? `Botón (${Math.ceil(state.emergencyCooldownLeft)}s)`
                : 'Botón Emergencia'}
            </button>
          )}

          {/* Report Crying Body (ONLY active when near a crying body!) */}
          {state.selfAlive && (
            <button
              type="button"
              disabled={!state.canReport}
              onClick={() => onCommand({ type: 'report_body' })}
              className="h-14 px-4 rounded-2xl bg-rose-600 hover:bg-rose-500 disabled:opacity-35 text-white font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
            >
              <Megaphone className="w-5 h-5" />
              Reportar
            </button>
          )}

          {/* Detective Interrogate Button (Max 3 per murder) */}
          {state.selfRole === 'detective' && state.selfAlive && (
            <button
              type="button"
              disabled={!state.canInterrogate}
              onClick={() => onCommand({ type: 'interrogate_nearest' })}
              className="h-14 px-4 rounded-2xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-35 text-slate-950 font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
            >
              <Search className="w-5 h-5" />
              Interrogar ({3 - state.interrogationsUsedThisMurder}/3)
            </button>
          )}

          {/* Impostor Actions: Cartoon Hammer Bonk, Vent, Sabotage */}
          {state.selfRole === 'impostor' && state.selfAlive && (
            <>
              <button
                type="button"
                disabled={!state.canVent && !state.selfInVent}
                onClick={() => onCommand({ type: 'toggle_vent' })}
                className="h-14 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 border border-cyan-400/50 text-cyan-300 font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
              >
                <Wind className="w-5 h-5" />
                {state.selfInVent ? 'Salir Ducto' : 'Ventilar'}
              </button>

              <button
                type="button"
                disabled={state.sabotage !== 'none'}
                onClick={() => setShowSabotageMenu((s) => !s)}
                className="h-14 px-4 rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-white font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer"
              >
                <ShieldAlert className="w-5 h-5" />
                Sabotear
              </button>

              <button
                type="button"
                disabled={!state.canKill || state.killCooldownLeft > 0}
                onClick={() => onCommand({ type: 'kill_nearest' })}
                className="h-14 px-4 rounded-2xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white font-black text-sm flex items-center gap-2 shadow-2xl cursor-pointer tabular-nums"
              >
                <Hammer className="w-5 h-5" />
                {state.killCooldownLeft > 0
                  ? `Martillo (${Math.ceil(state.killCooldownLeft)}s)`
                  : 'Golpe Martillo'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sabotage Picker Popover */}
      {showSabotageMenu && state.selfRole === 'impostor' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 pointer-events-auto">
          <div className="bg-slate-900 border-2 border-rose-500 rounded-3xl p-5 max-w-xs w-full text-white space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base text-rose-400">Elegir Sabotaje</h3>
              <button
                type="button"
                onClick={() => setShowSabotageMenu(false)}
                className="p-1.5 rounded-lg bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowSabotageMenu(false);
                onCommand({ type: 'trigger_sabotage', sabotage: 'o2' });
              }}
              className="w-full py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm cursor-pointer"
            >
              Sabotear Oxígeno (O2)
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSabotageMenu(false);
                onCommand({ type: 'trigger_sabotage', sabotage: 'reactor' });
              }}
              className="w-full py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm cursor-pointer"
            >
              Sabotear Reactor
            </button>
          </div>
        </div>
      )}

      {/* Interactive Task Modal */}
      {state.activeTaskModal && (
        <ImpostorTaskModal
          task={state.activeTaskModal}
          onCompleteStep={(taskId) => onCommand({ type: 'complete_task_step', taskId })}
          onClose={() => onCommand({ type: 'close_task_modal' })}
        />
      )}

      {/* Interactive Sabotage Fix Modal */}
      {activeSabotageNode && state.sabotage !== 'none' && (
        <SabotageFixModal
          sabotage={state.sabotage}
          nodeId={activeSabotageNode}
          onFixed={(nodeId) => {
            setActiveSabotageNode(null);
            onCommand({ type: 'fix_sabotage_node', nodeId });
          }}
          onClose={() => setActiveSabotageNode(null)}
        />
      )}

      {/* Interactive Skeld Minimap Modal */}
      {showMinimap && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 pointer-events-auto">
          <div className="w-full max-w-3xl rounded-3xl bg-slate-900 border-2 border-cyan-500/50 text-white p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-black text-lg text-cyan-300">
                <MapIcon className="w-5 h-5" />
                Mapa de la Nave · {IMPOSTOR_ROOM_LABELS[state.currentRoom]}
              </div>
              <button
                type="button"
                onClick={() => setShowMinimap(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full aspect-[16/10] rounded-2xl bg-slate-950 border border-slate-700 overflow-hidden">
              <svg viewBox="-48 208 98 64" className="w-full h-full">
                {/* Hallways */}
                <rect x="-30" y="217" width="18" height="6" fill="#334155" />
                <rect x="12" y="217" width="11" height="6" fill="#334155" />
                <rect x="-3.2" y="234" width="6.4" height="11" fill="#334155" />
                <rect x="2.8" y="238.5" width="10.2" height="6" fill="#334155" />
                <rect x="-34.5" y="227" width="6.5" height="26" fill="#334155" />
                <rect x="-28.5" y="257.5" width="20" height="6" fill="#334155" />
                <rect x="8.5" y="250.5" width="18.5" height="6.5" fill="#334155" />
                <rect x="28" y="223" width="8.5" height="28" fill="#334155" />
                <rect x="13.5" y="222" width="5.5" height="10.5" fill="#334155" />

                {/* 14 Rooms */}
                {SKELD_ROOMS.map((r) => (
                  <g key={r.id}>
                    <rect
                      x={r.minX}
                      y={r.minZ}
                      width={r.maxX - r.minX}
                      height={r.maxZ - r.minZ}
                      rx={1.2}
                      fill={r.id === state.currentRoom ? '#0e7490' : '#1e293b'}
                      stroke="#64748b"
                      strokeWidth={0.45}
                    />
                    <text
                      x={r.cx}
                      y={r.cz + 0.8}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="2.3"
                      fontWeight="bold"
                    >
                      {IMPOSTOR_ROOM_LABELS[r.id]}
                    </text>
                  </g>
                ))}

                {/* Vent icons for Impostor */}
                {state.selfRole === 'impostor' &&
                  SKELD_VENTS.map((v) => (
                    <rect
                      key={v.id}
                      x={v.x - 1}
                      y={v.z - 0.8}
                      width={2}
                      height={1.6}
                      fill="#38bdf8"
                      opacity={0.75}
                    />
                  ))}

                {/* Remaining Task Markers (!) */}
                {SKELD_TASK_STATIONS.filter((st) => myActiveTaskStations.has(st.stationId)).map(
                  (st) => (
                    <g key={st.stationId}>
                      <circle cx={st.x} cy={st.z} r={1.8} fill="#facc15" />
                      <text
                        x={st.x}
                        y={st.z + 0.85}
                        textAnchor="middle"
                        fill="#0f172a"
                        fontSize="2.4"
                        fontWeight="900"
                      >
                        !
                      </text>
                    </g>
                  )
                )}

                {/* Live Player Dot */}
                <circle
                  cx={state.playerX}
                  cy={state.playerZ}
                  r={1.7}
                  fill={getSuitColorMeta(state.selfColor).hex}
                  stroke="#ffffff"
                  strokeWidth={0.55}
                />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Detective Notebook Modal */}
      {showNotebook && state.selfRole === 'detective' && (
        <DetectiveNotebookModal
          pages={state.detectivePages}
          pageIdx={notebookPageIdx}
          onChangePage={setNotebookPageIdx}
          onClose={() => setShowNotebook(false)}
        />
      )}
    </div>
  );
};

const DetectiveNotebookModal: React.FC<{
  pages: ImpostorHudState['detectivePages'];
  pageIdx: number;
  onChangePage: (idx: number) => void;
  onClose: () => void;
}> = ({ pages, pageIdx, onChangePage, onClose }) => {
  const safeIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const activePage = pages[safeIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 pointer-events-auto">
      <div className="w-full max-w-md rounded-3xl bg-amber-50 border-4 border-amber-800 text-slate-900 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-amber-900 text-amber-50 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-base">
            <BookOpen className="w-5 h-5 text-amber-300" />
            Libreta de Detective
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-amber-800 hover:bg-amber-700 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Pages Tabs */}
        {pages.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-4 pt-3 pb-2 bg-amber-100 border-b border-amber-300">
            {pages.map((pg, idx) => (
              <button
                key={pg.incidentNumber}
                type="button"
                onClick={() => onChangePage(idx)}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer ${
                  idx === safeIdx
                    ? 'bg-amber-800 text-white shadow'
                    : 'bg-amber-200 text-amber-950 hover:bg-amber-300'
                }`}
              >
                Página {pg.incidentNumber}
              </button>
            ))}
          </div>
        )}

        <div className="p-5 space-y-4">
          {!activePage ? (
            <div className="text-center py-8 space-y-2">
              <Users className="w-10 h-10 text-amber-700 mx-auto" />
              <p className="font-black text-base">Sin casos todavía</p>
              <p className="text-xs text-slate-600">
                Cuando haya un ataque, aquí aparecerá cada página con el jugador lastimado y las ubicaciones reales de hasta 3 interrogados.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-rose-100 border-2 border-rose-300 p-3.5 flex items-center gap-3">
                <AvatarDot color={activePage.victimColor} alive={false} size="md" />
                <div>
                  <div className="text-xs font-black text-rose-700">
                    Kibo Lastimado (#{activePage.incidentNumber})
                  </div>
                  <div className="font-black text-base text-slate-900">
                    {activePage.victimName}
                  </div>
                  <div className="text-xs font-bold text-rose-800">
                    Lugar del ataque: {IMPOSTOR_ROOM_LABELS[activePage.murderRoom]}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-black text-amber-900">
                  Jugadores Interrogados ({activePage.interrogations.length}/3):
                </div>
                {activePage.interrogations.length === 0 ? (
                  <p className="text-xs text-slate-600 italic">
                    Acércate a un jugador vivo y presiona Interrogar para registrar su ubicación exacta durante este ataque.
                  </p>
                ) : (
                  activePage.interrogations.map((entry) => (
                    <div
                      key={entry.targetId}
                      className="rounded-xl bg-white border border-amber-300 p-2.5 flex items-center justify-between gap-2 shadow-sm"
                    >
                      <div className="flex items-center gap-2">
                        <AvatarDot color={entry.targetColor} size="sm" />
                        <span className="font-extrabold text-sm">{entry.targetName}</span>
                      </div>
                      <span className="text-xs font-black text-sky-700">
                        Estuvo en: {IMPOSTOR_ROOM_LABELS[entry.roomAtMurder]}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
