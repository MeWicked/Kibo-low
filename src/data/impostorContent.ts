import {
  ImpostorRoomId,
  ImpostorSettings,
  ImpostorSuitColorId,
  ImpostorTaskItem,
  ImpostorTaskKind,
  PetSpeciesId,
} from '../types/game';

export const IMPOSTOR_ORIGIN_X = 0;
export const IMPOSTOR_ORIGIN_Z = 240;
export const IMPOSTOR_LOBBY_X = 0;
export const IMPOSTOR_LOBBY_Z = 166;

export const DEFAULT_IMPOSTOR_SETTINGS: ImpostorSettings = {
  maxPlayers: 8,
  impostorCount: 2,
  discussionTime: 25,
  votingTime: 40,
  anonymousVotes: false,
  confirmEjects: true,
  killCooldown: 20,
  enableDetective: true,
};

export interface SuitColorMeta {
  id: ImpostorSuitColorId;
  label: string;
  hex: string;
  darkHex: string;
}

export const IMPOSTOR_SUIT_COLORS: SuitColorMeta[] = [
  { id: 'red', label: 'Rojo', hex: '#EF4444', darkHex: '#991B1B' },
  { id: 'blue', label: 'Azul', hex: '#2563EB', darkHex: '#1E3A8A' },
  { id: 'green', label: 'Verde', hex: '#16A34A', darkHex: '#14532D' },
  { id: 'pink', label: 'Rosa', hex: '#EC4899', darkHex: '#9D174D' },
  { id: 'orange', label: 'Naranja', hex: '#F97316', darkHex: '#9A3412' },
  { id: 'yellow', label: 'Amarillo', hex: '#FACC15', darkHex: '#A16207' },
  { id: 'black', label: 'Negro', hex: '#334155', darkHex: '#0F172A' },
  { id: 'white', label: 'Blanco', hex: '#F1F5F9', darkHex: '#94A3B8' },
  { id: 'purple', label: 'Morado', hex: '#8B5CF6', darkHex: '#5B21B6' },
  { id: 'brown', label: 'Café', hex: '#A16207', darkHex: '#5C3409' },
  { id: 'cyan', label: 'Cian', hex: '#06B6D4', darkHex: '#155E75' },
  { id: 'lime', label: 'Lima', hex: '#84CC16', darkHex: '#3F6212' },
];

export function getSuitColorMeta(id: ImpostorSuitColorId): SuitColorMeta {
  return IMPOSTOR_SUIT_COLORS.find((c) => c.id === id) ?? IMPOSTOR_SUIT_COLORS[0];
}

export const IMPOSTOR_ROOM_LABELS: Record<ImpostorRoomId, string> = {
  cafeteria: 'Cafetería',
  medbay: 'Ala Médica',
  upper_engine: 'Motor Superior',
  reactor: 'Reactor',
  security: 'Seguridad',
  lower_engine: 'Motor Inferior',
  electrical: 'Electricidad',
  storage: 'Almacén',
  admin: 'Administración',
  comms: 'Comunicaciones',
  shields: 'Escudos',
  navigation: 'Navegación',
  o2: 'Oxígeno',
  weapons: 'Armería',
  hallway: 'Pasillo',
  dropship: 'Sala de Espera',
};

export interface SkeldRoomBounds {
  id: ImpostorRoomId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx: number;
  cz: number;
  floorColor: number;
}

// Giant Skeld Ship Interior centered at (0, 240), spanning X: -44..+44, Z: 210..270
export const SKELD_ROOMS: SkeldRoomBounds[] = [
  { id: 'cafeteria', minX: -12, maxX: 12, minZ: 214, maxZ: 234, cx: 0, cz: 224, floorColor: 0x94a3b8 },
  { id: 'medbay', minX: -24, maxX: -14, minZ: 222, maxZ: 236, cx: -19, cz: 229, floorColor: 0x7dd3fc },
  { id: 'upper_engine', minX: -40, maxX: -28, minZ: 214, maxZ: 228, cx: -34, cz: 221, floorColor: 0x64748b },
  { id: 'reactor', minX: -44, maxX: -34, minZ: 232, maxZ: 248, cx: -39, cz: 240, floorColor: 0x475569 },
  { id: 'security', minX: -31, maxX: -23, minZ: 234, maxZ: 246, cx: -27, cz: 240, floorColor: 0x64748b },
  { id: 'lower_engine', minX: -40, maxX: -28, minZ: 252, maxZ: 266, cx: -34, cz: 259, floorColor: 0x64748b },
  { id: 'electrical', minX: -24, maxX: -12, minZ: 244, maxZ: 258, cx: -18, cz: 251, floorColor: 0x475569 },
  { id: 'storage', minX: -9, maxX: 9, minZ: 244, maxZ: 266, cx: 0, cz: 255, floorColor: 0x78716c },
  { id: 'admin', minX: 12, maxX: 24, minZ: 236, maxZ: 248, cx: 18, cz: 242, floorColor: 0x86efac },
  { id: 'comms', minX: 12, maxX: 22, minZ: 256, maxZ: 266, cx: 17, cz: 261, floorColor: 0x64748b },
  { id: 'shields', minX: 26, maxX: 38, minZ: 250, maxZ: 264, cx: 32, cz: 257, floorColor: 0x64748b },
  { id: 'navigation', minX: 36, maxX: 46, minZ: 232, maxZ: 248, cx: 41, cz: 240, floorColor: 0x38bdf8 },
  { id: 'o2', minX: 18, maxX: 28, minZ: 224, maxZ: 234, cx: 23, cz: 229, floorColor: 0x86efac },
  { id: 'weapons', minX: 22, maxX: 34, minZ: 212, maxZ: 224, cx: 28, cz: 218, floorColor: 0x64748b },
];

export interface SkeldVentNode {
  id: string;
  room: ImpostorRoomId;
  label: string;
  x: number;
  z: number;
  connections: string[];
}

export const SKELD_VENTS: SkeldVentNode[] = [
  { id: 'vent_medbay', room: 'medbay', label: 'Ala Médica', x: -21.8, z: 233.5, connections: ['vent_electrical', 'vent_security'] },
  { id: 'vent_electrical', room: 'electrical', label: 'Electricidad', x: -21.8, z: 247.5, connections: ['vent_medbay', 'vent_security'] },
  { id: 'vent_security', room: 'security', label: 'Seguridad', x: -28.8, z: 243.5, connections: ['vent_medbay', 'vent_electrical'] },
  { id: 'vent_cafeteria', room: 'cafeteria', label: 'Cafetería', x: 9.5, z: 228.5, connections: ['vent_admin', 'vent_weapons'] },
  { id: 'vent_admin', room: 'admin', label: 'Administración', x: 14.5, z: 245.5, connections: ['vent_cafeteria', 'vent_shields'] },
  { id: 'vent_weapons', room: 'weapons', label: 'Armería', x: 31.5, z: 221.5, connections: ['vent_navigation', 'vent_cafeteria'] },
  { id: 'vent_navigation', room: 'navigation', label: 'Navegación', x: 42.5, z: 235.5, connections: ['vent_weapons', 'vent_shields'] },
  { id: 'vent_shields', room: 'shields', label: 'Escudos', x: 35.5, z: 253.5, connections: ['vent_navigation', 'vent_admin'] },
];

export interface TaskStationPoint {
  stationId: string;
  room: ImpostorRoomId;
  x: number;
  z: number;
  label: string;
}

export const SKELD_TASK_STATIONS: TaskStationPoint[] = [
  { stationId: 'cafe_download', room: 'cafeteria', x: 7.5, z: 216.5, label: 'Panel Cafetería' },
  { stationId: 'medbay_scan', room: 'medbay', x: -19.0, z: 230.0, label: 'Escáner Médico' },
  { stationId: 'upper_fuel', room: 'upper_engine', x: -34.0, z: 217.0, label: 'Motor Superior' },
  { stationId: 'lower_fuel', room: 'lower_engine', x: -34.0, z: 263.0, label: 'Motor Inferior' },
  { stationId: 'storage_fuel', room: 'storage', x: -5.5, z: 261.5, label: 'Tanque Almacén' },
  { stationId: 'electrical_wires', room: 'electrical', x: -15.5, z: 246.2, label: 'Caja Eléctrica' },
  { stationId: 'admin_card', room: 'admin', x: 20.5, z: 240.0, label: 'Lector Admin' },
  { stationId: 'admin_upload', room: 'admin', x: 15.5, z: 238.5, label: 'Subida Admin' },
  { stationId: 'o2_chute', room: 'o2', x: 25.5, z: 226.5, label: 'Filtro O2' },
  { stationId: 'weapons_chair', room: 'weapons', x: 28.0, z: 215.5, label: 'Cañón Armería' },
  { stationId: 'nav_helm', room: 'navigation', x: 43.2, z: 240.0, label: 'Timón Navegación' },
  { stationId: 'shields_panel', room: 'shields', x: 34.5, z: 261.0, label: 'Panel Escudos' },
  { stationId: 'comms_wires', room: 'comms', x: 17.0, z: 263.5, label: 'Panel Comms' },
];

export interface SabotageNodePoint {
  id: string;
  sabotage: 'o2' | 'reactor';
  room: ImpostorRoomId;
  label: string;
  x: number;
  z: number;
}

export const SKELD_SABOTAGE_NODES: SabotageNodePoint[] = [
  { id: 'o2_panel_a', sabotage: 'o2', room: 'o2', label: 'Teclado O2', x: 21.0, z: 226.5 },
  { id: 'o2_panel_b', sabotage: 'o2', room: 'admin', label: 'Teclado Admin', x: 21.5, z: 245.5 },
  { id: 'reactor_top', sabotage: 'reactor', room: 'reactor', label: 'Reactor Superior', x: -41.5, z: 235.5 },
  { id: 'reactor_bot', sabotage: 'reactor', room: 'reactor', label: 'Reactor Inferior', x: -41.5, z: 244.5 },
];

export interface SkeldWaypoint {
  id: string;
  room: ImpostorRoomId;
  x: number;
  z: number;
  neighbors: string[];
}

// Connected navigation graph across all doorways and corridors for smart NPC pathing
export const SKELD_WAYPOINTS: SkeldWaypoint[] = [
  { id: 'cafe_c', room: 'cafeteria', x: 0, z: 228.5, neighbors: ['cafe_w', 'cafe_s', 'cafe_e'] },
  { id: 'cafe_w', room: 'cafeteria', x: -9.5, z: 224, neighbors: ['cafe_c', 'hall_nw'] },
  { id: 'cafe_e', room: 'cafeteria', x: 9.5, z: 224, neighbors: ['cafe_c', 'hall_ne'] },
  { id: 'cafe_s', room: 'cafeteria', x: 0, z: 236, neighbors: ['cafe_c', 'hall_mid', 'storage_n'] },
  { id: 'hall_nw', room: 'hallway', x: -19, z: 219, neighbors: ['cafe_w', 'medbay_n', 'upper_e'] },
  { id: 'medbay_n', room: 'medbay', x: -19, z: 224, neighbors: ['hall_nw', 'medbay_c'] },
  { id: 'medbay_c', room: 'medbay', x: -19, z: 230, neighbors: ['medbay_n'] },
  { id: 'upper_e', room: 'upper_engine', x: -31, z: 221, neighbors: ['hall_nw', 'upper_c', 'hall_w_n'] },
  { id: 'upper_c', room: 'upper_engine', x: -35, z: 221, neighbors: ['upper_e'] },
  { id: 'hall_w_n', room: 'hallway', x: -31, z: 231, neighbors: ['upper_e', 'reactor_e', 'security_w', 'hall_w_s'] },
  { id: 'reactor_e', room: 'reactor', x: -37, z: 240, neighbors: ['hall_w_n', 'reactor_c'] },
  { id: 'reactor_c', room: 'reactor', x: -40.5, z: 240, neighbors: ['reactor_e'] },
  { id: 'security_w', room: 'security', x: -27, z: 240, neighbors: ['hall_w_n', 'hall_w_s'] },
  { id: 'hall_w_s', room: 'hallway', x: -31, z: 249, neighbors: ['hall_w_n', 'security_w', 'lower_e'] },
  { id: 'lower_e', room: 'lower_engine', x: -31, z: 259, neighbors: ['hall_w_s', 'lower_c', 'hall_sw'] },
  { id: 'lower_c', room: 'lower_engine', x: -35, z: 259, neighbors: ['lower_e'] },
  { id: 'hall_sw', room: 'hallway', x: -18, z: 261, neighbors: ['lower_e', 'elec_s', 'storage_w'] },
  { id: 'elec_s', room: 'electrical', x: -18, z: 254, neighbors: ['hall_sw', 'elec_c'] },
  { id: 'elec_c', room: 'electrical', x: -18, z: 248, neighbors: ['elec_s'] },
  { id: 'hall_mid', room: 'hallway', x: 0, z: 240, neighbors: ['cafe_s', 'storage_n', 'admin_w'] },
  { id: 'storage_n', room: 'storage', x: 0, z: 246, neighbors: ['hall_mid', 'cafe_s', 'storage_c'] },
  { id: 'storage_c', room: 'storage', x: 0, z: 255, neighbors: ['storage_n', 'storage_w', 'storage_e'] },
  { id: 'storage_w', room: 'storage', x: -7, z: 258, neighbors: ['storage_c', 'hall_sw'] },
  { id: 'storage_e', room: 'storage', x: 7, z: 254, neighbors: ['storage_c', 'hall_se', 'admin_w'] },
  { id: 'admin_w', room: 'admin', x: 14, z: 242, neighbors: ['hall_mid', 'storage_e', 'admin_c'] },
  { id: 'admin_c', room: 'admin', x: 19, z: 242, neighbors: ['admin_w'] },
  { id: 'hall_ne', room: 'hallway', x: 17, z: 219, neighbors: ['cafe_e', 'weapons_w', 'hall_e_mid'] },
  { id: 'weapons_w', room: 'weapons', x: 28, z: 218, neighbors: ['hall_ne', 'hall_e_n'] },
  { id: 'hall_e_n', room: 'hallway', x: 32, z: 228, neighbors: ['weapons_w', 'o2_e', 'nav_w', 'hall_e_mid'] },
  { id: 'hall_e_mid', room: 'hallway', x: 15, z: 229, neighbors: ['hall_ne', 'o2_w', 'hall_e_n'] },
  { id: 'o2_w', room: 'o2', x: 21, z: 229, neighbors: ['hall_e_mid', 'o2_e'] },
  { id: 'o2_e', room: 'o2', x: 26, z: 229, neighbors: ['o2_w', 'hall_e_n'] },
  { id: 'nav_w', room: 'navigation', x: 39, z: 240, neighbors: ['hall_e_n', 'hall_e_s', 'nav_c'] },
  { id: 'nav_c', room: 'navigation', x: 42.5, z: 240, neighbors: ['nav_w'] },
  { id: 'hall_e_s', room: 'hallway', x: 32, z: 248, neighbors: ['nav_w', 'shields_n'] },
  { id: 'shields_n', room: 'shields', x: 32, z: 255, neighbors: ['hall_e_s', 'hall_se'] },
  { id: 'hall_se', room: 'hallway', x: 17, z: 253, neighbors: ['storage_e', 'shields_n', 'comms_n'] },
  { id: 'comms_n', room: 'comms', x: 17, z: 260, neighbors: ['hall_se'] },
];

export interface NpcPersonaProfile {
  name: string;
  species: PetSpeciesId;
  personality: string;
  hat: string;
}

export const IMPOSTOR_NPC_PERSONAS: NpcPersonaProfile[] = [
  { name: 'Cap. Leo', species: 'dog', personality: 'valiente', hat: 'cap' },
  { name: 'Dra. Mía', species: 'neko', personality: 'analítica', hat: 'beret' },
  { name: 'Ing. Max', species: 'lumi', personality: 'observador', hat: 'headphones' },
  { name: 'Piloto Sofía', species: 'sheep', personality: 'tranquila', hat: 'none' },
  { name: 'Cadete Toby', species: 'dog', personality: 'nervioso', hat: 'party' },
  { name: 'Oficial Luna', species: 'neko', personality: 'directa', hat: 'crown' },
  { name: 'Mecánico Hugo', species: 'lumi', personality: 'bromista', hat: 'wizard' },
  { name: 'Navegante Zoe', species: 'sheep', personality: 'prudente', hat: 'halo' },
  { name: 'Científica Emma', species: 'neko', personality: 'curiosa', hat: 'sprout' },
  { name: 'Comandante Nico', species: 'dog', personality: 'protector', hat: 'viking' },
];

export function generateTasksForCrewmate(seedOffset: number): ImpostorTaskItem[] {
  const pool: (() => ImpostorTaskItem)[] = [
    () => ({
      id: `task_dl_${seedOffset}`,
      kind: 'download_upload',
      title: 'Descargar y Subir Datos',
      steps: [
        { room: 'cafeteria', stationId: 'cafe_download', label: 'Descargar en Cafetería' },
        { room: 'admin', stationId: 'admin_upload', label: 'Subir en Administración' },
      ],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_fuel_${seedOffset}`,
      kind: 'fuel_engines',
      title: 'Llenar Combustible (Doble)',
      steps: [
        { room: 'storage', stationId: 'storage_fuel', label: 'Cargar tanque en Almacén' },
        { room: seedOffset % 2 === 0 ? 'upper_engine' : 'lower_engine', stationId: seedOffset % 2 === 0 ? 'upper_fuel' : 'lower_fuel', label: seedOffset % 2 === 0 ? 'Llenar Motor Superior' : 'Llenar Motor Inferior' },
      ],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_wires_${seedOffset}`,
      kind: 'wires',
      title: 'Conectar Cables',
      steps: [
        { room: seedOffset % 2 === 0 ? 'electrical' : 'comms', stationId: seedOffset % 2 === 0 ? 'electrical_wires' : 'comms_wires', label: seedOffset % 2 === 0 ? 'Cables en Electricidad' : 'Cables en Comms' },
      ],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_card_${seedOffset}`,
      kind: 'card_swipe',
      title: 'Pasar Tarjeta de Acceso',
      steps: [{ room: 'admin', stationId: 'admin_card', label: 'Tarjeta en Administración' }],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_o2_${seedOffset}`,
      kind: 'o2_filter',
      title: 'Limpiar Filtro de Oxígeno',
      steps: [{ room: 'o2', stationId: 'o2_chute', label: 'Limpiar hojas en O2' }],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_med_${seedOffset}`,
      kind: 'medbay_scan',
      title: 'Escáner Biométrico',
      steps: [{ room: 'medbay', stationId: 'medbay_scan', label: 'Escanear en Ala Médica' }],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_ast_${seedOffset}`,
      kind: 'asteroids',
      title: 'Destruir Asteroides',
      steps: [{ room: 'weapons', stationId: 'weapons_chair', label: 'Cañón en Armería' }],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_nav_${seedOffset}`,
      kind: 'align_nav',
      title: 'Alinear Curso Espacial',
      steps: [{ room: 'navigation', stationId: 'nav_helm', label: 'Timón en Navegación' }],
      currentStep: 0,
      completed: false,
    }),
    () => ({
      id: `task_shd_${seedOffset}`,
      kind: 'shields_prime',
      title: 'Activar Escudos',
      steps: [{ room: 'shields', stationId: 'shields_panel', label: 'Panel en Escudos' }],
      currentStep: 0,
      completed: false,
    }),
  ];

  // Pick 4 varied tasks per crewmate
  const indices: number[] = [];
  let cursor = Math.abs(seedOffset) % pool.length;
  for (let i = 0; i < 4; i++) {
    indices.push(cursor);
    cursor = (cursor + 2 + (i % 2)) % pool.length;
    if (indices.includes(cursor)) {
      cursor = (cursor + 1) % pool.length;
    }
  }
  return indices.map((idx, i) => {
    const t = pool[idx]();
    return { ...t, id: `${t.kind}_${seedOffset}_${i}` };
  });
}

export function getRoomAtPosition(x: number, z: number): ImpostorRoomId {
  if (z < 192) return 'dropship';
  for (let i = 0; i < SKELD_ROOMS.length; i++) {
    const r = SKELD_ROOMS[i];
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return r.id;
    }
  }
  return 'hallway';
}

export function findShortestWaypointPath(fromX: number, fromZ: number, toX: number, toZ: number): SkeldWaypoint[] {
  const nearest = (px: number, pz: number): SkeldWaypoint => {
    let best = SKELD_WAYPOINTS[0];
    let bestD = Infinity;
    for (const wp of SKELD_WAYPOINTS) {
      const d = Math.hypot(wp.x - px, wp.z - pz);
      if (d < bestD) {
        bestD = d;
        best = wp;
      }
    }
    return best;
  };
  const start = nearest(fromX, fromZ);
  const goal = nearest(toX, toZ);
  if (start.id === goal.id) return [goal];

  const queue: string[] = [start.id];
  const parent = new Map<string, string | null>([[start.id, null]]);
  const byId = new Map(SKELD_WAYPOINTS.map((w) => [w.id, w]));

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === goal.id) break;
    const node = byId.get(cur);
    if (!node) continue;
    for (const nb of node.neighbors) {
      if (!parent.has(nb)) {
        parent.set(nb, cur);
        queue.push(nb);
      }
    }
  }

  const path: SkeldWaypoint[] = [];
  let trace: string | null = goal.id;
  while (trace) {
    const wp = byId.get(trace);
    if (wp) path.unshift(wp);
    trace = parent.get(trace) ?? null;
  }
  return path.length > 0 ? path : [goal];
}

export function getTaskKindColor(kind: ImpostorTaskKind): string {
  switch (kind) {
    case 'download_upload':
      return '#38BDF8';
    case 'fuel_engines':
      return '#F97316';
    case 'wires':
      return '#FACC15';
    case 'card_swipe':
      return '#4ADE80';
    case 'o2_filter':
      return '#22D3EE';
    case 'medbay_scan':
      return '#34D399';
    case 'asteroids':
      return '#F43F5E';
    case 'align_nav':
      return '#A855F7';
    default:
      return '#FBBF24';
  }
}
