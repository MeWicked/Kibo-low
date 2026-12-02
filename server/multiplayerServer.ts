import type { Server as HttpServer } from 'node:http';
import crypto from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';

type RealmId = 'park' | 'quizArena' | 'parkour' | 'paintArena' | 'impostor';
type PaintMode = '1v1' | '2v2' | '3v3';
type PaintMap = 'skate_peak' | 'salmon_run';
type PaintWeapon = 'roller' | 'blaster' | 'aerospray';
type SuitColorId =
  | 'red' | 'blue' | 'green' | 'pink' | 'orange' | 'yellow'
  | 'black' | 'white' | 'purple' | 'brown' | 'cyan' | 'lime';

interface ImpostorRoomSettings {
  maxPlayers: number;
  impostorCount: number;
  discussionTime: number;
  votingTime: number;
  anonymousVotes: boolean;
  confirmEjects: boolean;
  killCooldown: number;
  enableDetective: boolean;
}

interface ImpostorMember {
  id: string;
  name: string;
  color: SuitColorId;
  customization: SanitizedCustomization;
  ws: WebSocket;
}

interface ImpostorRoom {
  code: string;
  isPublic: boolean;
  hostId: string;
  phase: 'lobby' | 'playing' | 'ended';
  settings: ImpostorRoomSettings;
  members: Map<string, ImpostorMember>;
  createdAt: number;
}

interface SanitizedCustomization {
  name: string;
  species: 'lumi' | 'neko' | 'dog' | 'sheep';
  skin: string;
  hat: string;
  glasses: string;
  accessory: string;
  worldTheme: 'meadow' | 'space' | 'toybox' | 'night';
}

interface PlayerRecord {
  id: string;
  name: string;
  customization: SanitizedCustomization;
  realm: RealmId;
  x: number;
  y: number;
  z: number;
  ry: number;
  speedNorm: number;
  isJumping: boolean;
  isSprinting: boolean;
  reaction: string;
  reactionSeq: number;
  paintTeam: 'teamA' | 'teamB' | null;
  updatedAt: number;
}

interface ChatRecord {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: number;
}

interface RoomState {
  code: string;
  isPrivate: boolean;
  clients: Map<string, { ws: WebSocket; player: PlayerRecord; lastChatAt: number; lastMsgAt: number; msgBurst: number }>;
  chatHistory: ChatRecord[];
  createdAt: number;
}

const VALID_REALMS = new Set<RealmId>(['park', 'quizArena', 'parkour', 'paintArena', 'impostor']);
const VALID_SPECIES = new Set(['lumi', 'neko', 'dog', 'sheep']);
const VALID_THEMES = new Set(['meadow', 'space', 'toybox', 'night']);
const VALID_REACTIONS = new Set([
  'idle', 'happy', 'excited', 'thinking', 'eat', 'dance', 'oops', 'sad',
  'worried', 'angry', 'admire', 'emote', 'emote67', 'arm_cheer', 'exploded',
  'push', 'fall_front', 'fall_back', 'shhh', 'hammer_bonk', 'crying_down',
]);
const VALID_MODES = new Set<PaintMode>(['1v1', '2v2', '3v3']);
const VALID_MAPS = new Set<PaintMap>(['skate_peak', 'salmon_run']);
const VALID_WEAPONS = new Set<PaintWeapon>(['roller', 'blaster', 'aerospray']);
const SUIT_COLOR_LIST: SuitColorId[] = [
  'red', 'blue', 'green', 'pink', 'orange', 'yellow',
  'black', 'white', 'purple', 'brown', 'cyan', 'lime',
];
const VALID_SUIT_COLORS = new Set<SuitColorId>(SUIT_COLOR_LIST);
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_PLAYERS_PER_ROOM = 12;

function defaultImpostorSettings(): ImpostorRoomSettings {
  return {
    maxPlayers: 8,
    impostorCount: 2,
    discussionTime: 25,
    votingTime: 40,
    anonymousVotes: false,
    confirmEjects: true,
    killCooldown: 20,
    enableDetective: true,
  };
}

function sanitizeImpostorSettings(
  raw: unknown,
  prev: ImpostorRoomSettings
): ImpostorRoomSettings {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const maxPlayers = Math.round(clampNum(o.maxPlayers, 6, 11, prev.maxPlayers));
  const maxImpostors = maxPlayers <= 7 ? 2 : 3;
  const impostorCount = Math.round(clampNum(o.impostorCount, 1, maxImpostors, Math.min(prev.impostorCount, maxImpostors)));
  return {
    maxPlayers,
    impostorCount,
    discussionTime: Math.round(clampNum(o.discussionTime, 15, 60, prev.discussionTime)),
    votingTime: Math.round(clampNum(o.votingTime, 15, 60, prev.votingTime)),
    anonymousVotes: o.anonymousVotes !== undefined ? Boolean(o.anonymousVotes) : prev.anonymousVotes,
    confirmEjects: o.confirmEjects !== undefined ? Boolean(o.confirmEjects) : prev.confirmEjects,
    killCooldown: Math.round(clampNum(o.killCooldown, 15, 30, prev.killCooldown)),
    enableDetective: o.enableDetective !== undefined ? Boolean(o.enableDetective) : prev.enableDetective,
  };
}

function sanitizeText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>{}[\]\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, raw));
}

function sanitizeIdToken(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  return /^[a-z0-9_-]{1,24}$/i.test(raw) ? raw : fallback;
}

function sanitizeCustomization(raw: unknown, fallbackName = 'Kibo'): SanitizedCustomization {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const name = sanitizeText(obj.name, 16, fallbackName);
  const species = VALID_SPECIES.has(String(obj.species))
    ? (obj.species as SanitizedCustomization['species'])
    : 'lumi';
  const worldTheme = VALID_THEMES.has(String(obj.worldTheme))
    ? (obj.worldTheme as SanitizedCustomization['worldTheme'])
    : 'meadow';
  return {
    name,
    species,
    skin: sanitizeIdToken(obj.skin, 'parrot'),
    hat: sanitizeIdToken(obj.hat, 'none'),
    glasses: sanitizeIdToken(obj.glasses, 'none'),
    accessory: sanitizeIdToken(obj.accessory, 'none'),
    worldTheme,
  };
}

function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const up = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (up === 'PUBLIC') return 'PUBLIC';
  if (up.length >= 4 && up.length <= 8) return up;
  return null;
}

function generateRoomCode(rooms: Map<string, RoomState>): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_CHARS[crypto.randomInt(0, ROOM_CHARS.length)];
    }
    if (code !== 'PUBLIC' && !rooms.has(code)) return code;
  }
  return `K${crypto.randomInt(100, 999)}`;
}

export function attachMultiplayerServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/multiplayer',
    maxPayload: 16384,
  });

  const rooms = new Map<string, RoomState>();
  const impostorRooms = new Map<string, ImpostorRoom>();

  const getOrCreateRoom = (code: string, isPrivate: boolean): RoomState => {
    let room = rooms.get(code);
    if (!room) {
      room = {
        code,
        isPrivate,
        clients: new Map(),
        chatHistory: [],
        createdAt: Date.now(),
      };
      rooms.set(code, room);
    }
    return room;
  };

  // Always keep PUBLIC room initialized
  getOrCreateRoom('PUBLIC', false);

  const sendJson = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastToRoom = (room: RoomState, payload: unknown, excludeId?: string) => {
    const encoded = JSON.stringify(payload);
    for (const [cid, entry] of room.clients.entries()) {
      if (excludeId && cid === excludeId) continue;
      if (entry.ws.readyState === WebSocket.OPEN) {
        entry.ws.send(encoded);
      }
    }
  };

  const buildPublicImpostorList = () => {
    const list: {
      code: string;
      hostName: string;
      playerCount: number;
      maxPlayers: number;
      phase: string;
      isPublic: boolean;
    }[] = [];
    for (const r of impostorRooms.values()) {
      if (!r.isPublic) continue;
      const host = r.members.get(r.hostId);
      list.push({
        code: r.code,
        hostName: host?.name ?? 'Líder',
        playerCount: r.members.size,
        maxPlayers: r.settings.maxPlayers,
        phase: r.phase,
        isPublic: true,
      });
    }
    return list;
  };

  const broadcastImpostorRoomState = (impRoom: ImpostorRoom) => {
    const members = Array.from(impRoom.members.values()).map((m) => ({
      id: m.id,
      name: m.name,
      color: m.color,
      customization: m.customization,
      isHost: m.id === impRoom.hostId,
    }));
    const payload = JSON.stringify({
      type: 'impostor:room_state',
      code: impRoom.code,
      isPublic: impRoom.isPublic,
      hostId: impRoom.hostId,
      phase: impRoom.phase,
      settings: impRoom.settings,
      members,
    });
    for (const m of impRoom.members.values()) {
      if (m.ws.readyState === WebSocket.OPEN) {
        m.ws.send(payload);
      }
    }
  };

  const leaveImpostorRoom = (clientId: string, impCode: string | null) => {
    if (!impCode) return;
    const impRoom = impostorRooms.get(impCode);
    if (!impRoom) return;
    if (!impRoom.members.delete(clientId)) return;
    if (impRoom.members.size === 0) {
      impostorRooms.delete(impCode);
      return;
    }
    if (impRoom.hostId === clientId) {
      const nextHost = impRoom.members.keys().next().value;
      if (nextHost) impRoom.hostId = nextHost;
    }
    broadcastImpostorRoomState(impRoom);
  };

  const leaveCurrentRoom = (clientId: string, currentRoomCode: string | null) => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    if (room.clients.delete(clientId)) {
      broadcastToRoom(room, { type: 'player:left', id: clientId });
      if (room.isPrivate && room.clients.size === 0) {
        rooms.delete(currentRoomCode);
      }
    }
  };

  wss.on('connection', (ws: WebSocket) => {
    const sock = ws as WebSocket & { _kiboAlive?: boolean };
    sock._kiboAlive = true;
    const clientId = crypto.randomUUID().slice(0, 10);
    let currentRoomCode: string | null = null;
    let currentImpostorCode: string | null = null;

    ws.on('pong', () => {
      sock._kiboAlive = true;
    });

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        const text = rawBuf.toString('utf8');
        const parsed = JSON.parse(text) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      const now = Date.now();

      if (type === 'join') {
        const createPrivate = Boolean(msg.createPrivate);
        const requestedCode = createPrivate
          ? generateRoomCode(rooms)
          : normalizeRoomCode(msg.roomCode) ?? 'PUBLIC';

        const targetRoom = getOrCreateRoom(requestedCode, requestedCode !== 'PUBLIC');
        if (targetRoom.clients.size >= MAX_PLAYERS_PER_ROOM && !targetRoom.clients.has(clientId)) {
          sendJson(ws, {
            type: 'error',
            message: 'Esta sala ya alcanzó el máximo de 12 jugadores.',
          });
          return;
        }

        if (currentRoomCode && currentRoomCode !== targetRoom.code) {
          leaveCurrentRoom(clientId, currentRoomCode);
        }

        const custom = sanitizeCustomization(msg.customization, 'Kibo');
        const playerRecord: PlayerRecord = {
          id: clientId,
          name: custom.name,
          customization: custom,
          realm: VALID_REALMS.has(msg.realm as RealmId) ? (msg.realm as RealmId) : 'park',
          x: clampNum(msg.x, -250, 250, 0),
          y: clampNum(msg.y, -20, 120, 0.08),
          z: clampNum(msg.z, -250, 250, 4.5),
          ry: clampNum(msg.ry, -Math.PI * 4, Math.PI * 4, 0),
          speedNorm: 0,
          isJumping: false,
          isSprinting: false,
          reaction: 'idle',
          reactionSeq: 0,
          paintTeam: null,
          updatedAt: now,
        };

        targetRoom.clients.set(clientId, {
          ws,
          player: playerRecord,
          lastChatAt: 0,
          lastMsgAt: now,
          msgBurst: 0,
        });
        currentRoomCode = targetRoom.code;

        const players: PlayerRecord[] = [];
        for (const [cid, entry] of targetRoom.clients.entries()) {
          if (cid !== clientId) players.push(entry.player);
        }

        sendJson(ws, {
          type: 'welcome',
          selfId: clientId,
          roomCode: targetRoom.code,
          isPrivate: targetRoom.isPrivate,
          players,
          chatHistory: targetRoom.chatHistory.slice(-20),
        });

        broadcastToRoom(
          targetRoom,
          {
            type: 'player:joined',
            player: playerRecord,
          },
          clientId
        );
        return;
      }

      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      const clientEntry = room?.clients.get(clientId);
      if (!room || !clientEntry) return;

      // Simple per-connection flood guard (~65 msgs / sec max)
      if (now - clientEntry.lastMsgAt < 1000) {
        clientEntry.msgBurst += 1;
        if (clientEntry.msgBurst > 65) return;
      } else {
        clientEntry.lastMsgAt = now;
        clientEntry.msgBurst = 1;
      }

      if (type === 'player:state') {
        const p = clientEntry.player;
        if (VALID_REALMS.has(msg.realm as RealmId)) {
          p.realm = msg.realm as RealmId;
        }
        p.x = clampNum(msg.x, -250, 250, p.x);
        p.y = clampNum(msg.y, -20, 120, p.y);
        p.z = clampNum(msg.z, -250, 250, p.z);
        p.ry = clampNum(msg.ry, -Math.PI * 4, Math.PI * 4, p.ry);
        p.speedNorm = clampNum(msg.speedNorm, 0, 2, 0);
        p.isJumping = Boolean(msg.isJumping);
        p.isSprinting = Boolean(msg.isSprinting);
        if (typeof msg.reaction === 'string' && VALID_REACTIONS.has(msg.reaction)) {
          p.reaction = msg.reaction;
        }
        if (typeof msg.reactionSeq === 'number' && Number.isFinite(msg.reactionSeq)) {
          p.reactionSeq = Math.max(0, Math.floor(msg.reactionSeq));
        }
        if (msg.paintTeam === 'teamA' || msg.paintTeam === 'teamB' || msg.paintTeam === null) {
          p.paintTeam = msg.paintTeam;
        }
        if (msg.customization && typeof msg.customization === 'object') {
          p.customization = sanitizeCustomization(msg.customization, p.name);
          p.name = p.customization.name;
        }
        p.updatedAt = now;

        broadcastToRoom(
          room,
          {
            type: 'player:moved',
            player: p,
          },
          clientId
        );
        return;
      }

      if (type === 'chat:send') {
        if (now - clientEntry.lastChatAt < 650) return;
        const text = sanitizeText(msg.text, 90);
        if (!text) return;
        clientEntry.lastChatAt = now;
        const chatMsg: ChatRecord = {
          id: crypto.randomUUID().slice(0, 12),
          senderId: clientId,
          senderName: clientEntry.player.name,
          text,
          sentAt: now,
        };
        room.chatHistory.push(chatMsg);
        if (room.chatHistory.length > 30) {
          room.chatHistory.splice(0, room.chatHistory.length - 30);
        }
        broadcastToRoom(room, { type: 'chat:message', message: chatMsg });
        return;
      }

      if (type === 'paint:match_request') {
        const mode: PaintMode = VALID_MODES.has(msg.mode as PaintMode)
          ? (msg.mode as PaintMode)
          : '2v2';
        const mapId: PaintMap = VALID_MAPS.has(msg.mapId as PaintMap)
          ? (msg.mapId as PaintMap)
          : 'skate_peak';
        const teamAWeapon: PaintWeapon = VALID_WEAPONS.has(msg.teamAWeapon as PaintWeapon)
          ? (msg.teamAWeapon as PaintWeapon)
          : 'roller';
        const teamBWeapon: PaintWeapon = VALID_WEAPONS.has(msg.teamBWeapon as PaintWeapon)
          ? (msg.teamBWeapon as PaintWeapon)
          : 'blaster';

        const participants = Array.from(room.clients.values()).filter(
          (c) => c.player.id === clientId || c.player.realm === 'paintArena'
        );
        const teamAssignments: Record<string, 'teamA' | 'teamB'> = {};
        participants.forEach((c, idx) => {
          const assigned: 'teamA' | 'teamB' = idx % 2 === 0 ? 'teamA' : 'teamB';
          c.player.paintTeam = assigned;
          teamAssignments[c.player.id] = assigned;
        });

        broadcastToRoom(room, {
          type: 'paint:match_start',
          hostId: clientId,
          mode,
          mapId,
          teamAWeapon,
          teamBWeapon,
          teamAssignments,
        });
        return;
      }

      if (type === 'paint:splat') {
        const team = msg.team === 'teamB' ? 'teamB' : 'teamA';
        const x = clampNum(msg.x, -250, 250, 0);
        const z = clampNum(msg.z, -250, 250, 0);
        const radius = clampNum(msg.radius, 0.25, 4.5, 1.0);
        const layerY = clampNum(msg.layerY, 0, 6, 0.05);
        broadcastToRoom(
          room,
          {
            type: 'paint:splat',
            senderId: clientId,
            team,
            x,
            z,
            radius,
            layerY,
          },
          clientId
        );
        return;
      }

      if (type === 'paint:push') {
        const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
        if (!targetId || !room.clients.has(targetId)) return;
        const targetEntry = room.clients.get(targetId);
        if (!targetEntry) return;
        sendJson(targetEntry.ws, {
          type: 'paint:push',
          senderId: clientId,
          targetId,
          vx: clampNum(msg.vx, -28, 28, 0),
          vz: clampNum(msg.vz, -28, 28, 0),
        });
        return;
      }

      // =====================================================================
      // IMPOSTOR (AMONG US 3D) COORDINATED MINIGAME ROOMS
      // =====================================================================
      if (type === 'impostor:list_rooms') {
        sendJson(ws, {
          type: 'impostor:public_rooms',
          rooms: buildPublicImpostorList(),
        });
        return;
      }

      if (type === 'impostor:create_room') {
        leaveImpostorRoom(clientId, currentImpostorCode);
        let code = '';
        for (let attempt = 0; attempt < 25; attempt++) {
          let c = '';
          for (let i = 0; i < 4; i++) {
            c += ROOM_CHARS[crypto.randomInt(0, ROOM_CHARS.length)];
          }
          if (c !== 'PUBLIC' && !impostorRooms.has(c)) {
            code = c;
            break;
          }
        }
        if (!code) code = `N${crypto.randomInt(100, 999)}`;

        const requestedColor = VALID_SUIT_COLORS.has(msg.color as SuitColorId)
          ? (msg.color as SuitColorId)
          : 'red';

        const impRoom: ImpostorRoom = {
          code,
          isPublic: Boolean(msg.isPublic),
          hostId: clientId,
          phase: 'lobby',
          settings: sanitizeImpostorSettings(msg.settings, defaultImpostorSettings()),
          members: new Map(),
          createdAt: now,
        };
        impRoom.members.set(clientId, {
          id: clientId,
          name: clientEntry.player.name,
          color: requestedColor,
          customization: clientEntry.player.customization,
          ws,
        });
        impostorRooms.set(code, impRoom);
        currentImpostorCode = code;
        broadcastImpostorRoomState(impRoom);
        return;
      }

      if (type === 'impostor:join_room') {
        const targetCode = normalizeRoomCode(msg.code);
        if (!targetCode || !impostorRooms.has(targetCode)) {
          sendJson(ws, { type: 'error', message: 'Sala de Impostor no encontrada.' });
          return;
        }
        const impRoom = impostorRooms.get(targetCode)!;
        if (impRoom.phase !== 'lobby' && !impRoom.members.has(clientId)) {
          sendJson(ws, { type: 'error', message: 'La partida en esta sala ya comenzó.' });
          return;
        }
        if (impRoom.members.size >= impRoom.settings.maxPlayers && !impRoom.members.has(clientId)) {
          sendJson(ws, { type: 'error', message: 'La sala ya está llena.' });
          return;
        }
        if (currentImpostorCode && currentImpostorCode !== targetCode) {
          leaveImpostorRoom(clientId, currentImpostorCode);
        }
        const used = new Set(Array.from(impRoom.members.values()).map((m) => m.color));
        const prefColor = VALID_SUIT_COLORS.has(msg.color as SuitColorId)
          ? (msg.color as SuitColorId)
          : 'blue';
        const chosenColor = !used.has(prefColor)
          ? prefColor
          : SUIT_COLOR_LIST.find((c) => !used.has(c)) ?? 'cyan';

        impRoom.members.set(clientId, {
          id: clientId,
          name: clientEntry.player.name,
          color: chosenColor,
          customization: clientEntry.player.customization,
          ws,
        });
        currentImpostorCode = targetCode;
        broadcastImpostorRoomState(impRoom);
        return;
      }

      if (type === 'impostor:leave_room') {
        leaveImpostorRoom(clientId, currentImpostorCode);
        currentImpostorCode = null;
        sendJson(ws, { type: 'impostor:left_room' });
        return;
      }

      if (!currentImpostorCode) return;
      const impRoom = impostorRooms.get(currentImpostorCode);
      const impMember = impRoom?.members.get(clientId);
      if (!impRoom || !impMember) return;

      if (type === 'impostor:set_color') {
        const nextCol = msg.color as SuitColorId;
        if (!VALID_SUIT_COLORS.has(nextCol)) return;
        const takenByOther = Array.from(impRoom.members.values()).some(
          (m) => m.id !== clientId && m.color === nextCol
        );
        if (takenByOther) return;
        impMember.color = nextCol;
        broadcastImpostorRoomState(impRoom);
        return;
      }

      if (type === 'impostor:update_settings') {
        if (impRoom.hostId !== clientId || impRoom.phase !== 'lobby') return;
        impRoom.settings = sanitizeImpostorSettings(msg.settings, impRoom.settings);
        broadcastImpostorRoomState(impRoom);
        return;
      }

      if (type === 'impostor:start_match') {
        if (impRoom.hostId !== clientId || impRoom.phase !== 'lobby') return;
        impRoom.phase = 'playing';
        const matchSeed = crypto.randomInt(100000, 9999999);
        const membersSnapshot = Array.from(impRoom.members.values()).map((m) => ({
          id: m.id,
          name: m.name,
          color: m.color,
          customization: m.customization,
          isHost: m.id === impRoom.hostId,
        }));
        const encoded = JSON.stringify({
          type: 'impostor:event',
          eventType: 'start_match',
          senderId: clientId,
          payload: {
            seed: matchSeed,
            hostId: impRoom.hostId,
            settings: impRoom.settings,
            members: membersSnapshot,
          },
        });
        for (const m of impRoom.members.values()) {
          if (m.ws.readyState === WebSocket.OPEN) m.ws.send(encoded);
        }
        return;
      }

      if (type === 'impostor:relay') {
        const eventType = sanitizeIdToken(msg.eventType, '');
        if (!eventType) return;
        const hostOnlyEvents = new Set(['npc_sync', 'back_to_lobby', 'phase_sync']);
        if (hostOnlyEvents.has(eventType) && impRoom.hostId !== clientId) return;
        if (eventType === 'back_to_lobby') {
          impRoom.phase = 'lobby';
          broadcastImpostorRoomState(impRoom);
        }
        const rawPayload =
          msg.payload && typeof msg.payload === 'object' && !Array.isArray(msg.payload)
            ? (msg.payload as Record<string, unknown>)
            : {};
        if (typeof rawPayload.text === 'string') {
          rawPayload.text = sanitizeText(rawPayload.text, 100);
        }
        const encoded = JSON.stringify({
          type: 'impostor:event',
          eventType,
          senderId: clientId,
          payload: rawPayload,
        });
        for (const m of impRoom.members.values()) {
          if (m.id === clientId && eventType === 'npc_sync') continue;
          if (m.ws.readyState === WebSocket.OPEN) m.ws.send(encoded);
        }
      }
    });

    ws.on('close', () => {
      leaveImpostorRoom(clientId, currentImpostorCode);
      currentImpostorCode = null;
      leaveCurrentRoom(clientId, currentRoomCode);
      currentRoomCode = null;
    });

    ws.on('error', () => {
      leaveImpostorRoom(clientId, currentImpostorCode);
      currentImpostorCode = null;
      leaveCurrentRoom(clientId, currentRoomCode);
      currentRoomCode = null;
    });
  });

  // Periodic heartbeat for stale sockets
  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      const sock = ws as WebSocket & { _kiboAlive?: boolean };
      if (sock._kiboAlive === false) {
        ws.terminate();
        return;
      }
      sock._kiboAlive = false;
      ws.ping();
    });
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return {
    getStats() {
      let totalPlayers = 0;
      for (const r of rooms.values()) totalPlayers += r.clients.size;
      const publicPlayers = rooms.get('PUBLIC')?.clients.size ?? 0;
      return { totalPlayers, publicPlayers, activeRooms: rooms.size };
    },
  };
}
