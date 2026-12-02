import {
  ImpostorBridgeState,
  ImpostorPublicRoomSummary,
  ImpostorSettings,
  ImpostorSuitColorId,
  LocalPlayerSyncPayload,
  MultiplayerBridge,
  MultiplayerChatMessage,
  MultiplayerConnectionStatus,
  PaintArenaMode,
  PaintMapId,
  PaintWeaponId,
  PetCustomization,
  RemotePaintMatchStart,
  RemotePaintPushEvent,
  RemotePaintSplatEvent,
  RemotePlayerState,
} from '../types/game';
import { DEFAULT_IMPOSTOR_SETTINGS } from '../data/impostorContent';

export interface MultiplayerClientCallbacks {
  onStatusChange: (status: MultiplayerConnectionStatus, roomCode: string | null, selfId: string | null) => void;
  onRosterChange: (players: RemotePlayerState[]) => void;
  onChatHistory: (messages: MultiplayerChatMessage[]) => void;
  onChatMessage: (message: MultiplayerChatMessage) => void;
  onError: (message: string) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private status: MultiplayerConnectionStatus = 'disconnected';
  private intentionallyClosed = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private targetRoomCode = 'PUBLIC';
  private createPrivate = false;
  private latestCustomization: PetCustomization;
  private lastLocalPayload: LocalPlayerSyncPayload | null = null;
  private lastSentAt = 0;
  private lastSentRealm = '';
  private lastSentReactionSeq = -1;
  private lastCustomSig = '';
  private pendingChats: string[] = [];
  private callbacks: MultiplayerClientCallbacks;
  public readonly bridge: MultiplayerBridge;

  constructor(initialCustomization: PetCustomization, callbacks: MultiplayerClientCallbacks) {
    this.latestCustomization = initialCustomization;
    this.callbacks = callbacks;
    this.bridge = {
      connected: false,
      selfId: null,
      roomCode: null,
      remotePlayers: new Map(),
      pendingPaintSplats: [],
      pendingPaintPushes: [],
      pendingPaintMatchStart: null,
      onLocalState: (payload) => this.sendLocalState(payload),
      onSendPaintSplat: (splat) => this.sendPaintSplat(splat),
      onSendPaintPush: (push) => this.sendPaintPush(push),
      onRequestPaintMatchStart: (req) => this.requestPaintMatchStart(req),
      impostorState: {
        inRoom: false,
        roomCode: null,
        isPublic: true,
        isHost: true,
        selfId: null,
        settings: { ...DEFAULT_IMPOSTOR_SETTINGS },
        members: [],
        publicRooms: [],
        pendingEvents: [],
        onCommand: (cmd, payload) => this.sendImpostorCommand(cmd, payload),
      },
    };
  }

  public updateCustomization(customization: PetCustomization) {
    this.latestCustomization = customization;
    const sig = JSON.stringify(customization);
    if (sig !== this.lastCustomSig && this.lastLocalPayload) {
      this.sendLocalState(this.lastLocalPayload, true);
    }
  }

  public connect(options: { roomCode?: string; createPrivate?: boolean }) {
    this.intentionallyClosed = false;
    this.createPrivate = Boolean(options.createPrivate);
    this.targetRoomCode = (options.roomCode || 'PUBLIC').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'PUBLIC';
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.reconnectAttempts = 0;

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendJoin();
      return;
    }
    this.openSocket();
  }

  public disconnect() {
    this.intentionallyClosed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close(1000, 'user_left');
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.bridge.connected = false;
    this.bridge.selfId = null;
    this.bridge.roomCode = null;
    this.bridge.remotePlayers.clear();
    this.bridge.pendingPaintSplats.length = 0;
    this.bridge.pendingPaintPushes.length = 0;
    this.bridge.pendingPaintMatchStart = null;
    if (this.bridge.impostorState) {
      this.bridge.impostorState.inRoom = false;
      this.bridge.impostorState.roomCode = null;
      this.bridge.impostorState.members = [];
      this.bridge.impostorState.pendingEvents.length = 0;
    }
    this.setStatus('disconnected', null, null);
    this.callbacks.onRosterChange([]);
  }

  public sendChat(rawText: string) {
    const text = rawText.replace(/\s+/g, ' ').trim().slice(0, 90);
    if (!text) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.bridge.connected) {
      this.ws.send(JSON.stringify({ type: 'chat:send', text }));
    } else {
      this.pendingChats.push(text);
    }
  }

  private openSocket() {
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }

    this.setStatus('connecting', this.bridge.roomCode, this.bridge.selfId);
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket;
    try {
      ws = new WebSocket(`${proto}//${window.location.host}/ws/multiplayer`);
    } catch {
      this.setStatus('disconnected', null, null);
      this.callbacks.onError('No se pudo abrir la conexión multijugador.');
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.reconnectAttempts = 0;
      this.sendJoin();
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws || typeof ev.data !== 'string') return;
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(ev.data) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      if (type === 'welcome') {
        const selfId = typeof msg.selfId === 'string' ? msg.selfId : null;
        const roomCode = typeof msg.roomCode === 'string' ? msg.roomCode : 'PUBLIC';
        this.targetRoomCode = roomCode;
        this.createPrivate = false;
        this.bridge.connected = true;
        this.bridge.selfId = selfId;
        this.bridge.roomCode = roomCode;
        this.bridge.remotePlayers.clear();

        if (Array.isArray(msg.players)) {
          for (const rawP of msg.players) {
            const p = rawP as RemotePlayerState;
            if (p && p.id && p.id !== selfId) {
              this.bridge.remotePlayers.set(p.id, p);
            }
          }
        }
        this.setStatus('connected', roomCode, selfId);
        this.callbacks.onRosterChange(Array.from(this.bridge.remotePlayers.values()));
        if (Array.isArray(msg.chatHistory)) {
          this.callbacks.onChatHistory(msg.chatHistory as MultiplayerChatMessage[]);
        }
        if (this.pendingChats.length > 0) {
          const queued = [...this.pendingChats];
          this.pendingChats = [];
          queued.forEach((txt) => this.sendChat(txt));
        }
        return;
      }

      if (type === 'player:joined') {
        const p = msg.player as RemotePlayerState | undefined;
        if (!p || !p.id || p.id === this.bridge.selfId) return;
        if (!this.bridge.remotePlayers.has(p.id)) {
          this.bridge.remotePlayers.set(p.id, p);
          this.callbacks.onRosterChange(Array.from(this.bridge.remotePlayers.values()));
        }
        return;
      }

      if (type === 'player:moved') {
        const p = msg.player as RemotePlayerState | undefined;
        if (!p || !p.id || p.id === this.bridge.selfId) return;
        const prev = this.bridge.remotePlayers.get(p.id);
        this.bridge.remotePlayers.set(p.id, p);
        if (!prev || prev.realm !== p.realm || prev.name !== p.name || prev.customization.species !== p.customization.species) {
          this.callbacks.onRosterChange(Array.from(this.bridge.remotePlayers.values()));
        }
        return;
      }

      if (type === 'player:left') {
        const id = typeof msg.id === 'string' ? msg.id : '';
        if (id && this.bridge.remotePlayers.delete(id)) {
          this.callbacks.onRosterChange(Array.from(this.bridge.remotePlayers.values()));
        }
        return;
      }

      if (type === 'chat:message') {
        const message = msg.message as MultiplayerChatMessage | undefined;
        if (message && message.id) {
          this.callbacks.onChatMessage(message);
        }
        return;
      }

      if (type === 'paint:match_start') {
        this.bridge.pendingPaintMatchStart = {
          hostId: String(msg.hostId ?? ''),
          mode: (msg.mode as PaintArenaMode) ?? '2v2',
          mapId: (msg.mapId as PaintMapId) ?? 'skate_peak',
          teamAWeapon: (msg.teamAWeapon as PaintWeaponId) ?? 'roller',
          teamBWeapon: (msg.teamBWeapon as PaintWeaponId) ?? 'blaster',
          teamAssignments: (msg.teamAssignments as Record<string, 'teamA' | 'teamB'>) ?? {},
        } satisfies RemotePaintMatchStart;
        return;
      }

      if (type === 'paint:splat') {
        const splat = msg as unknown as RemotePaintSplatEvent;
        if (splat.senderId !== this.bridge.selfId && this.bridge.pendingPaintSplats.length < 180) {
          this.bridge.pendingPaintSplats.push({
            senderId: splat.senderId,
            team: splat.team === 'teamB' ? 'teamB' : 'teamA',
            x: splat.x,
            z: splat.z,
            radius: splat.radius,
            layerY: splat.layerY,
          });
        }
        return;
      }

      if (type === 'paint:push') {
        const push = msg as unknown as RemotePaintPushEvent;
        if (push.targetId === this.bridge.selfId) {
          this.bridge.pendingPaintPushes.push(push);
        }
        return;
      }

      if (type === 'impostor:public_rooms' && this.bridge.impostorState) {
        this.bridge.impostorState.publicRooms = Array.isArray(msg.rooms)
          ? (msg.rooms as ImpostorPublicRoomSummary[])
          : [];
        return;
      }

      if (type === 'impostor:room_state' && this.bridge.impostorState) {
        const st = this.bridge.impostorState;
        st.inRoom = true;
        st.roomCode = typeof msg.code === 'string' ? msg.code : null;
        st.isPublic = Boolean(msg.isPublic);
        st.selfId = this.bridge.selfId;
        st.isHost = msg.hostId === this.bridge.selfId;
        if (msg.settings) st.settings = msg.settings as ImpostorSettings;
        st.members = Array.isArray(msg.members)
          ? (msg.members as ImpostorBridgeState['members'])
          : [];
        st.pendingEvents.push({
          type: 'room_state',
          payload: {
            code: st.roomCode,
            isPublic: st.isPublic,
            isHost: st.isHost,
            settings: st.settings,
            members: st.members,
          },
        });
        return;
      }

      if (type === 'impostor:left_room' && this.bridge.impostorState) {
        const st = this.bridge.impostorState;
        st.inRoom = false;
        st.roomCode = null;
        st.members = [];
        st.isHost = true;
        st.pendingEvents.push({ type: 'left_room', payload: {} });
        return;
      }

      if (type === 'impostor:event' && this.bridge.impostorState) {
        const eventType = typeof msg.eventType === 'string' ? msg.eventType : '';
        const payload = (msg.payload as Record<string, unknown>) ?? {};
        this.bridge.impostorState.pendingEvents.push({
          type: eventType,
          payload: { ...payload, senderId: msg.senderId },
        });
        return;
      }

      if (type === 'error' && typeof msg.message === 'string') {
        this.callbacks.onError(msg.message);
      }
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.bridge.connected = false;
      if (this.intentionallyClosed) {
        this.setStatus('disconnected', null, null);
        return;
      }
      this.setStatus('connecting', this.bridge.roomCode, null);
      if (this.reconnectAttempts < 8) {
        const delayMs = Math.min(8000, 700 * Math.pow(1.5, this.reconnectAttempts));
        this.reconnectAttempts += 1;
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionallyClosed) this.openSocket();
        }, delayMs);
      } else {
        this.setStatus('disconnected', null, null);
        this.callbacks.onError('Se perdió la conexión multijugador.');
      }
    };

    ws.onerror = () => {
      // Handled by onclose
    };
  }

  private sendJoin() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const p = this.lastLocalPayload;
    this.lastCustomSig = JSON.stringify(this.latestCustomization);
    this.ws.send(
      JSON.stringify({
        type: 'join',
        roomCode: this.targetRoomCode,
        createPrivate: this.createPrivate,
        customization: this.latestCustomization,
        realm: p?.realm ?? 'park',
        x: p?.x ?? 0,
        y: p?.y ?? 0.08,
        z: p?.z ?? 4.5,
        ry: p?.ry ?? 0,
      })
    );
  }

  private sendLocalState(payload: LocalPlayerSyncPayload, force = false) {
    this.lastLocalPayload = payload;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.bridge.connected) return;
    const now = performance.now();
    const customSig = JSON.stringify(this.latestCustomization);
    const customChanged = customSig !== this.lastCustomSig;
    const importantChange =
      force ||
      customChanged ||
      payload.realm !== this.lastSentRealm ||
      payload.reactionSeq !== this.lastSentReactionSeq;

    if (!importantChange && now - this.lastSentAt < 55) return;

    this.lastSentAt = now;
    this.lastSentRealm = payload.realm;
    this.lastSentReactionSeq = payload.reactionSeq;
    const body: Record<string, unknown> = {
      type: 'player:state',
      ...payload,
    };
    if (customChanged) {
      this.lastCustomSig = customSig;
      body.customization = this.latestCustomization;
    }
    this.ws.send(JSON.stringify(body));
  }

  private sendPaintSplat(splat: Omit<RemotePaintSplatEvent, 'senderId'>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.bridge.connected) return;
    this.ws.send(JSON.stringify({ type: 'paint:splat', ...splat }));
  }

  private sendPaintPush(push: Omit<RemotePaintPushEvent, 'senderId'>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.bridge.connected) return;
    this.ws.send(JSON.stringify({ type: 'paint:push', ...push }));
  }

  private requestPaintMatchStart(req: {
    mode: PaintArenaMode;
    mapId: PaintMapId;
    teamAWeapon: PaintWeaponId;
    teamBWeapon: PaintWeaponId;
  }) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.bridge.connected) return;
    this.ws.send(JSON.stringify({ type: 'paint:match_request', ...req }));
  }

  private sendImpostorCommand(cmd: string, payload: Record<string, unknown> = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.bridge.connected) {
      if (cmd === 'create_room' || cmd === 'join_room' || cmd === 'list_rooms') {
        this.connect({ roomCode: 'PUBLIC' });
        window.setTimeout(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN && this.bridge.connected) {
            this.sendImpostorCommand(cmd, payload);
          }
        }, 420);
      }
      return;
    }
    if (cmd === 'list_rooms') {
      this.ws.send(JSON.stringify({ type: 'impostor:list_rooms' }));
    } else if (cmd === 'create_room') {
      this.ws.send(JSON.stringify({ type: 'impostor:create_room', ...payload }));
    } else if (cmd === 'join_room') {
      this.ws.send(JSON.stringify({ type: 'impostor:join_room', ...payload }));
    } else if (cmd === 'leave_room') {
      this.ws.send(JSON.stringify({ type: 'impostor:leave_room' }));
    } else if (cmd === 'set_color') {
      this.ws.send(JSON.stringify({ type: 'impostor:set_color', color: payload.color as ImpostorSuitColorId }));
    } else if (cmd === 'update_settings') {
      this.ws.send(JSON.stringify({ type: 'impostor:update_settings', settings: payload.settings }));
    } else if (cmd === 'start_match') {
      this.ws.send(JSON.stringify({ type: 'impostor:start_match' }));
    } else if (cmd === 'relay') {
      this.ws.send(JSON.stringify({
        type: 'impostor:relay',
        eventType: payload.eventType,
        payload: payload.data ?? {},
      }));
    }
  }

  private setStatus(status: MultiplayerConnectionStatus, roomCode: string | null, selfId: string | null) {
    this.status = status;
    this.callbacks.onStatusChange(status, roomCode, selfId);
  }

  public getStatus(): MultiplayerConnectionStatus {
    return this.status;
  }
}
