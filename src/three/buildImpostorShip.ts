import * as THREE from 'three';
import {
  IMPOSTOR_LOBBY_X,
  IMPOSTOR_LOBBY_Z,
  IMPOSTOR_ORIGIN_X,
  IMPOSTOR_ORIGIN_Z,
  SKELD_ROOMS,
  SKELD_SABOTAGE_NODES,
  SKELD_TASK_STATIONS,
  SKELD_VENTS,
} from '../data/impostorContent';
import { ImpostorSabotageType } from '../types/game';

interface WalkRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorHex: number;
}

const WALKABLE_RECTS: WalkRect[] = [
  // 14 iconic Skeld rooms
  ...SKELD_ROOMS.map((r) => ({
    minX: r.minX,
    maxX: r.maxX,
    minZ: r.minZ,
    maxZ: r.maxZ,
    floorHex: r.floorColor,
  })),
  // Connecting hallways & doorways
  { minX: -30, maxX: -12, minZ: 217, maxZ: 223, floorHex: 0x64748b }, // NW Hall (Upper Engine - MedBay - Cafe)
  { minX: 12, maxX: 23, minZ: 217, maxZ: 223, floorHex: 0x64748b },  // NE Hall (Cafe - Weapons)
  { minX: -3.2, maxX: 3.2, minZ: 234, maxZ: 245, floorHex: 0x64748b }, // Center Spine (Cafe - Storage)
  { minX: 2.8, maxX: 13, minZ: 238.5, maxZ: 244.5, floorHex: 0x64748b }, // Admin Hall
  { minX: -34.5, maxX: -28, minZ: 227, maxZ: 253, floorHex: 0x64748b }, // West Spine (Upper - Reactor - Security - Lower)
  { minX: -28.5, maxX: -8.5, minZ: 257.5, maxZ: 263.5, floorHex: 0x64748b }, // SW Hall (Lower - Electrical - Storage)
  { minX: 8.5, maxX: 27, minZ: 250.5, maxZ: 257, floorHex: 0x64748b }, // SE Hall (Storage - Comms - Shields)
  { minX: 28, maxX: 36.5, minZ: 223, maxZ: 251, floorHex: 0x64748b }, // East Spine (Weapons - O2 - Nav - Shields)
  { minX: 13.5, maxX: 19, minZ: 222, maxZ: 232.5, floorHex: 0x64748b }, // O2 West Entry Hall
];

const LOBBY_MIN_X = IMPOSTOR_LOBBY_X - 8.5;
const LOBBY_MAX_X = IMPOSTOR_LOBBY_X + 8.5;
const LOBBY_MIN_Z = IMPOSTOR_LOBBY_Z - 7.5;
const LOBBY_MAX_Z = IMPOSTOR_LOBBY_Z + 7.5;

function createSciFiFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  // Beveled steel tile seams
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Subtle corner rivets
  ctx.fillStyle = '#94a3b8';
  for (let gx = 0; gx < 256; gx += 64) {
    for (let gy = 0; gy < 256; gy += 64) {
      ctx.fillRect(gx + 6, gy + 6, 4, 4);
      ctx.fillRect(gx + 54, gy + 6, 4, 4);
      ctx.fillRect(gx + 6, gy + 54, 4, 4);
      ctx.fillRect(gx + 54, gy + 54, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWallPanelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.55, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal bulkhead ribs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 32, 256, 10);
  ctx.fillRect(0, 188, 256, 14);

  // Cyan accent strip near mid-height
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 134, 256, 8);

  // Hazard yellow/black base stripe
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 228, 256, 28);
  ctx.fillStyle = '#0f172a';
  for (let sx = -32; sx < 280; sx += 32) {
    ctx.beginPath();
    ctx.moveTo(sx, 256);
    ctx.lineTo(sx + 16, 256);
    ctx.lineTo(sx + 28, 228);
    ctx.lineTo(sx + 12, 228);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCafeTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
      ctx.fillRect(col * 32, r * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  return tex;
}

function createStarfieldTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 380);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#070b1a');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 240; i++) {
    const x = ((i * 73) % 508) + 2;
    const y = ((i * 137) % 508) + 2;
    const r = i % 7 === 0 ? 2.1 : i % 3 === 0 ? 1.4 : 0.9;
    ctx.fillStyle = i % 11 === 0 ? '#7dd3fc' : i % 13 === 0 ? '#fde68a' : '#ffffff';
    ctx.globalAlpha = 0.45 + (i % 5) * 0.12;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

export function createCartoonToyHammer(): THREE.Group {
  const group = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28 });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.35, 12), handleMat);
  handle.position.y = 0.65;
  handle.castShadow = true;
  group.add(handle);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.92, 16), headMat);
  head.rotation.z = Math.PI / 2;
  head.position.y = 1.32;
  head.castShadow = true;
  group.add(head);

  for (const sx of [-0.47, 0.47]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.12, 16), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(sx, 1.32, 0);
    group.add(cap);
  }
  return group;
}

export interface ImpostorShipBuild {
  shipGroup: THREE.Group;
  colorTerminalPos: THREE.Vector3;
  emergencyBtnPos: THREE.Vector3;
  emergencyBtnMesh: THREE.Mesh;
  resolveWallCollision: (x: number, z: number, radius: number, inLobby: boolean, isGhost: boolean) => { x: number; z: number };
  updateVisuals: (
    elapsed: number,
    dt: number,
    sabotage: ImpostorSabotageType,
    activeTaskStations: Set<string>,
    activeSabotageNodes: Set<string>,
    openVentId: string | null
  ) => void;
  dispose: () => void;
}

export function buildImpostorShip(): ImpostorShipBuild {
  const shipGroup = new THREE.Group();
  const disposableTextures: THREE.Texture[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const floorTex = createSciFiFloorTexture();
  const wallTex = createWallPanelTexture();
  const cafeTex = createCafeTileTexture();
  const starTex = createStarfieldTexture();
  disposableTextures.push(floorTex, wallTex, cafeTex, starTex);

  // Outer Deep Space Dome surrounding both Dropship & Skeld
  const spaceDome = new THREE.Mesh(
    new THREE.SphereGeometry(145, 24, 18),
    new THREE.MeshBasicMaterial({ map: starTex, side: THREE.BackSide })
  );
  spaceDome.position.set(IMPOSTOR_ORIGIN_X, 0, 210);
  shipGroup.add(spaceDome);
  disposableGeos.push(spaceDome.geometry);
  disposableMats.push(spaceDome.material);

  // Subtle Ship Ambient + Overhead Lights
  const shipHemi = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.85);
  shipGroup.add(shipHemi);

  const alertLightA = new THREE.PointLight(0xef4444, 0, 80);
  alertLightA.position.set(-18, 9, 240);
  const alertLightB = new THREE.PointLight(0xef4444, 0, 80);
  alertLightB.position.set(22, 9, 240);
  shipGroup.add(alertLightA, alertLightB);

  // =========================================================================
  // 1. DROPSHIP WAITING LOBBY (Z: 158.5..173.5)
  // =========================================================================
  const lobbyGroup = new THREE.Group();
  shipGroup.add(lobbyGroup);

  const lobbyFloorTex = floorTex.clone();
  lobbyFloorTex.repeat.set(5, 4);
  lobbyFloorTex.needsUpdate = true;
  disposableTextures.push(lobbyFloorTex);

  const lobbyFloor = new THREE.Mesh(
    new THREE.BoxGeometry(17.4, 0.3, 15.4),
    new THREE.MeshStandardMaterial({ map: lobbyFloorTex, color: 0x94a3b8, roughness: 0.45, metalness: 0.25 })
  );
  lobbyFloor.position.set(IMPOSTOR_LOBBY_X, -0.15, IMPOSTOR_LOBBY_Z);
  lobbyFloor.receiveShadow = true;
  lobbyGroup.add(lobbyFloor);

  const lobbyWallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.42, metalness: 0.3 });
  const addLobbyWall = (x: number, z: number, w: number, d: number, h = 4.2) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lobbyWallMat);
    m.position.set(x, h * 0.5, z);
    m.castShadow = true;
    m.receiveShadow = true;
    lobbyGroup.add(m);
  };
  addLobbyWall(IMPOSTOR_LOBBY_X, LOBBY_MIN_Z - 0.35, 18.0, 0.7);
  addLobbyWall(IMPOSTOR_LOBBY_X, LOBBY_MAX_Z + 0.35, 18.0, 0.7);
  addLobbyWall(LOBBY_MIN_X - 0.35, IMPOSTOR_LOBBY_Z, 0.7, 15.4);
  addLobbyWall(LOBBY_MAX_X + 0.35, IMPOSTOR_LOBBY_Z, 0.7, 15.4);

  // Starfield Windshield at Front of Dropship
  const cockpitGlass = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 2.2, 0.25),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, opacity: 0.45, transparent: true, roughness: 0.08 })
  );
  cockpitGlass.position.set(IMPOSTOR_LOBBY_X, 2.3, LOBBY_MIN_Z + 0.05);
  lobbyGroup.add(cockpitGlass);

  // Cargo Crates & Dropship Jump-Seat Benches
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.2 });
  [
    [-6.2, IMPOSTOR_LOBBY_Z - 4.4, 1.8],
    [-6.0, IMPOSTOR_LOBBY_Z + 4.4, 1.5],
    [6.1, IMPOSTOR_LOBBY_Z + 4.2, 1.7],
  ].forEach(([cx, cz, s]) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.85, s), crateMat);
    crate.position.set(cx, s * 0.425, cz);
    crate.castShadow = true;
    lobbyGroup.add(crate);
  });

  for (const bx of [-7.3, 7.3]) {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.5, 6.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
    );
    bench.position.set(bx, 0.25, IMPOSTOR_LOBBY_Z);
    lobbyGroup.add(bench);
  }

  // Customization Laptop Terminal in Dropship
  const colorTerminalPos = new THREE.Vector3(IMPOSTOR_LOBBY_X + 5.6, 0, IMPOSTOR_LOBBY_Z - 4.2);
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.85, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.35 })
  );
  desk.position.set(colorTerminalPos.x, 0.425, colorTerminalPos.z);
  lobbyGroup.add(desk);
  const laptopScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 })
  );
  laptopScreen.position.set(colorTerminalPos.x, 1.18, colorTerminalPos.z - 0.12);
  laptopScreen.rotation.x = -0.25;
  lobbyGroup.add(laptopScreen);

  // =========================================================================
  // 2. THE SKELD GIANT SPACESHIP INTERIOR (Centered around 0, 240)
  // =========================================================================
  const skeldGroup = new THREE.Group();
  shipGroup.add(skeldGroup);

  const wallMeshesMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.42,
    metalness: 0.28,
  });
  disposableMats.push(lobbyWallMat, wallMeshesMat);

  // Build Floors for every room & corridor
  WALKABLE_RECTS.forEach((rect, idx) => {
    const w = rect.maxX - rect.minX;
    const d = rect.maxZ - rect.minZ;
    const isCafe = idx === 0;
    const fTex = isCafe ? cafeTex : floorTex.clone();
    if (!isCafe) {
      fTex.repeat.set(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4)));
      fTex.needsUpdate = true;
      disposableTextures.push(fTex);
    }
    const floorMat = new THREE.MeshStandardMaterial({
      map: fTex,
      color: isCafe ? 0xffffff : rect.floorHex,
      roughness: 0.48,
      metalness: 0.22,
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.26, d), floorMat);
    slab.position.set((rect.minX + rect.maxX) * 0.5, -0.13, (rect.minZ + rect.maxZ) * 0.5);
    slab.receiveShadow = true;
    skeldGroup.add(slab);
    disposableGeos.push(slab.geometry);
    disposableMats.push(floorMat);
  });

  // Grid-based wall compiler over X: -48..+49, Z: 209..270 (1m cell precision!)
  const GRID_MIN_X = -48;
  const GRID_MAX_X = 49;
  const GRID_MIN_Z = 209;
  const GRID_MAX_Z = 270;
  const COLS = GRID_MAX_X - GRID_MIN_X;
  const ROWS = GRID_MAX_Z - GRID_MIN_Z;

  const isCellWalkable = (wx: number, wz: number): boolean => {
    for (let i = 0; i < WALKABLE_RECTS.length; i++) {
      const r = WALKABLE_RECTS[i];
      if (wx >= r.minX && wx <= r.maxX && wz >= r.minZ && wz <= r.maxZ) {
        return true;
      }
    }
    return false;
  };

  // Mark wall boundary cells (non-walkable cells adjacent to at least one walkable cell)
  const wallGrid: boolean[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cx = GRID_MIN_X + c + 0.5;
      const cz = GRID_MIN_Z + r + 0.5;
      if (isCellWalkable(cx, cz)) continue;
      let touchesWalkable = false;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (isCellWalkable(cx + dc, cz + dr)) {
            touchesWalkable = true;
            break;
          }
        }
        if (touchesWalkable) break;
      }
      wallGrid[r][c] = touchesWalkable;
    }
  }

  // Merge contiguous horizontal wall runs into clean AABB wall boxes
  const wallBoxes: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  const wallUnitGeo = new THREE.BoxGeometry(1, 3.8, 1);
  disposableGeos.push(wallUnitGeo);

  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (!wallGrid[r][c]) {
        c++;
        continue;
      }
      const startC = c;
      while (c < COLS && wallGrid[r][c]) c++;
      const runLen = c - startC;
      const minX = GRID_MIN_X + startC;
      const maxX = GRID_MIN_X + c;
      const minZ = GRID_MIN_Z + r;
      const maxZ = minZ + 1;
      wallBoxes.push({ minX, maxX, minZ, maxZ });

      const wallMesh = new THREE.Mesh(
        new THREE.BoxGeometry(runLen, 3.8, 1.0),
        wallMeshesMat
      );
      wallMesh.position.set((minX + maxX) * 0.5, 1.9, (minZ + maxZ) * 0.5);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      skeldGroup.add(wallMesh);
      disposableGeos.push(wallMesh.geometry);
    }
  }

  // Cafeteria Central Octagonal Meeting Table + Red Emergency Button
  const tableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.88, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 })
  );
  tableBase.position.set(IMPOSTOR_ORIGIN_X, 0.44, 224);
  tableBase.castShadow = true;
  tableBase.receiveShadow = true;
  skeldGroup.add(tableBase);
  wallBoxes.push({ minX: -2.8, maxX: 2.8, minZ: 221.2, maxZ: 226.8 });

  const tableTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.32, 3.32, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.3 })
  );
  tableTrim.position.set(IMPOSTOR_ORIGIN_X, 0.88, 224);
  skeldGroup.add(tableTrim);

  const emergencyBtnPos = new THREE.Vector3(IMPOSTOR_ORIGIN_X, 0, 224);
  const btnPedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.14, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
  );
  btnPedestal.position.set(0, 0.95, 224);
  skeldGroup.add(btnPedestal);

  const emergencyBtnMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.18, 18),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    })
  );
  emergencyBtnMesh.position.set(0, 1.08, 224);
  skeldGroup.add(emergencyBtnMesh);

  const btnGlassDome = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.34, 0.84),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, roughness: 0.05 })
  );
  btnGlassDome.position.set(0, 1.15, 224);
  skeldGroup.add(btnGlassDome);

  // Cafeteria Benches around Table
  [
    [0, 219.6, 0],
    [0, 228.4, 0],
    [-4.5, 224, Math.PI / 2],
    [4.5, 224, Math.PI / 2],
  ].forEach(([bx, bz, rotY]) => {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.45, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
    );
    bench.position.set(bx, 0.225, bz);
    bench.rotation.y = rotY;
    skeldGroup.add(bench);
  });

  // MedBay Bio-Scanner Pad + Green Specimen Tanks
  const medScanPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.45, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.55 })
  );
  medScanPad.position.set(-19, 0.06, 230);
  skeldGroup.add(medScanPad);
  for (const sx of [-22.4, -20.8]) {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 2.3, 14),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    tank.position.set(sx, 1.15, 224.2);
    skeldGroup.add(tank);
  }

  // Spinning Upper & Lower Engine Turbines
  const engineTurbines: THREE.Mesh[] = [];
  const turbineMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xc2410c,
    emissiveIntensity: 0.5,
    metalness: 0.5,
    roughness: 0.28,
  });
  [
    [-35.8, 221],
    [-35.8, 259],
  ].forEach(([ex, ez]) => {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.7, 2.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.3 })
    );
    housing.rotation.z = Math.PI / 2;
    housing.position.set(ex, 1.5, ez);
    skeldGroup.add(housing);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.0, 8), turbineMat);
    core.rotation.z = Math.PI / 2;
    core.position.set(ex, 1.5, ez);
    skeldGroup.add(core);
    engineTurbines.push(core);
  });

  // Reactor Core (glows cyan normally, pulses crimson & shakes during Reactor Sabotage!)
  const reactorCoreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
    roughness: 0.18,
  });
  const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 3.4, 18), reactorCoreMat);
  reactorCore.position.set(-42.2, 1.7, 240);
  skeldGroup.add(reactorCore);

  // O2 Lush Hydroponic Plants & Filter Rack (shakes during O2 Sabotage!)
  const o2MachineGroup = new THREE.Group();
  o2MachineGroup.position.set(23, 0, 226.2);
  const o2Tank = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.2, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35 })
  );
  o2Tank.position.y = 1.1;
  o2MachineGroup.add(o2Tank);
  const o2Glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.2, 1.28),
    new THREE.MeshPhysicalMaterial({ color: 0x86efac, transparent: true, opacity: 0.65 })
  );
  o2Glass.position.y = 1.3;
  o2MachineGroup.add(o2Glass);
  skeldGroup.add(o2MachineGroup);

  // Storage Cargo Crates
  const storageCrateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
  [
    [-5.8, 250.5, 2.0],
    [5.8, 259.5, 2.1],
    [0, 257.2, 2.4],
  ].forEach(([cx, cz, s]) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.9, s), storageCrateMat);
    c.position.set(cx, s * 0.45, cz);
    c.castShadow = true;
    skeldGroup.add(c);
    wallBoxes.push({
      minX: cx - s * 0.52,
      maxX: cx + s * 0.52,
      minZ: cz - s * 0.52,
      maxZ: cz + s * 0.52,
    });
  });

  // Admin Hologram Map Table
  const adminTable = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.92, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.3 })
  );
  adminTable.position.set(18.5, 0.46, 242);
  skeldGroup.add(adminTable);
  const adminHolo = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.14, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.9 })
  );
  adminHolo.position.set(18.5, 1.0, 242);
  skeldGroup.add(adminHolo);

  // Security Camera Desk
  const secDesk = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.1, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.35 })
  );
  secDesk.position.set(-25.2, 0.55, 236.2);
  skeldGroup.add(secDesk);

  // Weapons Asteroid Chair & Targeting Screen
  const weaponsScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.4, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.75 })
  );
  weaponsScreen.position.set(28, 1.5, 214);
  skeldGroup.add(weaponsScreen);

  // Navigation Panoramic Cockpit Window
  const navGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 2.6, 12.0),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38, roughness: 0.08 })
  );
  navGlass.position.set(45.5, 2.1, 240);
  skeldGroup.add(navGlass);

  // Task Consoles (glowing yellow rings highlight active tasks!)
  const taskVisuals = new Map<string, { box: THREE.Mesh; ring: THREE.Mesh }>();
  SKELD_TASK_STATIONS.forEach((st) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.25, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.35 })
    );
    box.position.set(st.x, 0.625, st.z);
    skeldGroup.add(box);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.08, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(st.x, 0.14, st.z);
    ring.visible = false;
    skeldGroup.add(ring);
    taskVisuals.set(st.stationId, { box, ring });
  });

  // Sabotage Fix Panels (O2 + Reactor)
  const sabVisuals = new Map<string, { panel: THREE.Mesh; beacon: THREE.Mesh }>();
  SKELD_SABOTAGE_NODES.forEach((sn) => {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.35, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.4,
        roughness: 0.3,
      })
    );
    panel.position.set(sn.x, 0.675, sn.z);
    skeldGroup.add(panel);

    const beacon = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.1, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    beacon.rotation.x = Math.PI / 2;
    beacon.position.set(sn.x, 0.16, sn.z);
    beacon.visible = false;
    skeldGroup.add(beacon);
    sabVisuals.set(sn.id, { panel, beacon });
  });

  // 3D Vent Grates (pop open when an Impostor vents!)
  const ventLids = new Map<string, THREE.Group>();
  const ventFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
  const ventSlatMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.25 });
  SKELD_VENTS.forEach((v) => {
    const hole = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.04, 0.85),
      new THREE.MeshBasicMaterial({ color: 0x020617 })
    );
    hole.position.set(v.x, 0.03, v.z);
    skeldGroup.add(hole);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(v.x, 0.06, v.z - 0.42);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.94), ventFrameMat);
    frame.position.z = 0.42;
    lidGroup.add(frame);
    for (let s = -2; s <= 2; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.1, 0.07), ventSlatMat);
      slat.position.set(0, 0.02, 0.42 + s * 0.15);
      lidGroup.add(slat);
    }
    skeldGroup.add(lidGroup);
    ventLids.set(v.id, lidGroup);
  });

  const resolveWallCollision = (
    x: number,
    z: number,
    radius: number,
    inLobby: boolean,
    isGhost: boolean
  ): { x: number; z: number } => {
    if (inLobby) {
      return {
        x: THREE.MathUtils.clamp(x, LOBBY_MIN_X + radius, LOBBY_MAX_X - radius),
        z: THREE.MathUtils.clamp(z, LOBBY_MIN_Z + radius, LOBBY_MAX_Z - radius),
      };
    }
    if (isGhost) {
      return {
        x: THREE.MathUtils.clamp(x, -46.5, 47.5),
        z: THREE.MathUtils.clamp(z, 210.5, 268.5),
      };
    }

    let rx = THREE.MathUtils.clamp(x, -46.5, 47.5);
    let rz = THREE.MathUtils.clamp(z, 210.5, 268.5);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < wallBoxes.length; i++) {
        const b = wallBoxes[i];
        const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            // Inside box center — push out nearest axis
            const left = rx - b.minX;
            const right = b.maxX - rx;
            const top = rz - b.minZ;
            const bot = b.maxZ - rz;
            const m = Math.min(left, right, top, bot);
            if (m === left) rx = b.minX - radius;
            else if (m === right) rx = b.maxX + radius;
            else if (m === top) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }
    }
    return { x: rx, z: rz };
  };

  const updateVisuals = (
    elapsed: number,
    dt: number,
    sabotage: ImpostorSabotageType,
    activeTaskStations: Set<string>,
    activeSabotageNodes: Set<string>,
    openVentId: string | null
  ) => {
    spaceDome.rotation.y = elapsed * 0.012;
    engineTurbines.forEach((t, idx) => {
      t.rotation.x += dt * (idx === 0 ? 4.2 : -4.2);
    });
    adminHolo.position.y = 1.04 + Math.sin(elapsed * 2.5) * 0.04;

    // Damaged / Emergency Animations during Sabotage
    if (sabotage === 'reactor') {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 9.5);
      reactorCoreMat.color.setHex(0xef4444);
      reactorCoreMat.emissive.setHex(0xdc2626);
      reactorCoreMat.emissiveIntensity = 1.1 + pulse * 1.4;
      reactorCore.position.x = -42.2 + Math.sin(elapsed * 42) * 0.09;
      alertLightA.intensity = 2.6 * pulse;
      alertLightB.intensity = 2.6 * (1 - pulse);
    } else if (sabotage === 'o2') {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 9.5);
      reactorCoreMat.color.setHex(0x38bdf8);
      reactorCoreMat.emissive.setHex(0x0284c7);
      reactorCoreMat.emissiveIntensity = 1.1;
      reactorCore.position.x = -42.2;
      o2MachineGroup.position.x = 23 + Math.sin(elapsed * 38) * 0.08;
      o2MachineGroup.position.z = 226.2 + Math.cos(elapsed * 34) * 0.06;
      alertLightA.intensity = 2.4 * pulse;
      alertLightB.intensity = 2.4 * (1 - pulse);
    } else {
      reactorCoreMat.color.setHex(0x38bdf8);
      reactorCoreMat.emissive.setHex(0x0284c7);
      reactorCoreMat.emissiveIntensity = 1.1;
      reactorCore.position.x = -42.2;
      o2MachineGroup.position.set(23, 0, 226.2);
      alertLightA.intensity = 0;
      alertLightB.intensity = 0;
    }

    taskVisuals.forEach((v, stationId) => {
      const active = activeTaskStations.has(stationId);
      v.ring.visible = active;
      if (active) {
        v.ring.scale.setScalar(0.92 + Math.sin(elapsed * 5.2) * 0.14);
      }
    });

    sabVisuals.forEach((v, nodeId) => {
      const active = activeSabotageNodes.has(nodeId);
      v.beacon.visible = active;
      if (active) {
        v.beacon.scale.setScalar(0.95 + Math.sin(elapsed * 8.0) * 0.18);
      }
    });

    ventLids.forEach((lid, vid) => {
      const targetRx = openVentId === vid ? -1.15 : 0;
      lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, targetRx, 14, dt);
    });
  };

  const dispose = () => {
    disposableTextures.forEach((t) => t.dispose());
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
  };

  return {
    shipGroup,
    colorTerminalPos,
    emergencyBtnPos,
    emergencyBtnMesh,
    resolveWallCollision,
    updateVisuals,
    dispose,
  };
}
