import * as THREE from 'three';
import { PaintMapId, PaintWeaponId } from '../types/game';

export const PAINT_ARENA_ORIGIN_X = 180;
export const PAINT_ARENA_ORIGIN_Z = 0;
export const PAINT_ARENA_HALF_W = 20;
export const PAINT_ARENA_HALF_D = 14;
export const PAINT_EXIT_PORTAL_X = PAINT_ARENA_ORIGIN_X - 18.0;
export const PAINT_EXIT_PORTAL_Z = -11.4;

export const PAINT_TEAM_A_COLOR = '#06b6d4';
export const PAINT_TEAM_A_LIGHT = '#22d3ee';
export const PAINT_TEAM_A_DARK = '#0e7490';
export const PAINT_TEAM_A_HEX = 0x06b6d4;
export const PAINT_TEAM_B_COLOR = '#ec4899';
export const PAINT_TEAM_B_LIGHT = '#f472b6';
export const PAINT_TEAM_B_DARK = '#be185d';
export const PAINT_TEAM_B_HEX = 0xec4899;

export interface PaintBoxObstacle {
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  topY: number;
  solidFromGround: boolean;
  isSecondFloor?: boolean;
}

export interface PaintRampSlope {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  dir: 1 | -1; // 1 => rises toward +axis, -1 => rises toward -axis
  minY: number;
  maxY: number;
  isSecondFloorRamp?: boolean;
}

export interface PaintMushroomSlot {
  group: THREE.Group;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  phase: number;
}

export interface PaintWeaponRig {
  group: THREE.Group;
  rollerDrum: THREE.Mesh | null;
  nozzleTip: THREE.Object3D;
}

export interface PaintTvState {
  mapId: PaintMapId;
  phaseLabel: string;
  teamAWeapon: PaintWeaponId;
  teamBWeapon: PaintWeaponId;
  teamAPct: number;
  teamBPct: number;
}

interface InkProjectile {
  mesh: THREE.Group;
  coreMatTarget: THREE.MeshStandardMaterial;
  active: boolean;
  isBomb: boolean;
  team: 1 | 2;
  ownerIndex: number;
  radius: number;
  vel: THREE.Vector3;
  life: number;
}

const GRID_W = 120;
const MAIN_GRID_H = 80;
const SECOND_GRID_H = 24;
const GRID_H = MAIN_GRID_H + SECOND_GRID_H; // 104
const TOTAL_CELLS = GRID_W * GRID_H;

const CANVAS_W = 512;
const MAIN_CANVAS_H = 336;
const SECOND_CANVAS_H = 112;
const CANVAS_H = MAIN_CANVAS_H + SECOND_CANVAS_H; // 448

// Skate Peak 2nd-floor bridge footprint (world coords relative to ORIGIN_X)
const SECOND_FLOOR_HALF_W = 7.4;
const SECOND_FLOOR_HALF_D = 3.2;
const SECOND_FLOOR_Y = 2.45;

function applyWorldTopUVs(geometry: THREE.BufferGeometry, secondFloor = false) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return;

  if (secondFloor) {
    const minX = PAINT_ARENA_ORIGIN_X - SECOND_FLOOR_HALF_W;
    const spanX = SECOND_FLOOR_HALF_W * 2;
    const minZ = -SECOND_FLOOR_HALF_D;
    const spanZ = SECOND_FLOOR_HALF_D * 2;
    const vMin = 0.008;
    const vMax = SECOND_CANVAS_H / CANVAS_H - 0.008;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const u = THREE.MathUtils.clamp((wx - minX) / spanX, 0.004, 0.996);
      const zNorm = THREE.MathUtils.clamp(1 - (wz - minZ) / spanZ, 0.004, 0.996);
      const v = vMin + zNorm * (vMax - vMin);
      uv.setXY(i, u, v);
    }
  } else {
    const minX = PAINT_ARENA_ORIGIN_X - PAINT_ARENA_HALF_W;
    const spanX = PAINT_ARENA_HALF_W * 2;
    const minZ = PAINT_ARENA_ORIGIN_Z - PAINT_ARENA_HALF_D;
    const spanZ = PAINT_ARENA_HALF_D * 2;
    const vMin = SECOND_CANVAS_H / CANVAS_H + 0.004;
    const vMax = 0.998;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const u = THREE.MathUtils.clamp((wx - minX) / spanX, 0.002, 0.998);
      const zNorm = THREE.MathUtils.clamp(1 - (wz - minZ) / spanZ, 0.002, 0.998);
      const v = vMin + zNorm * (vMax - vMin);
      uv.setXY(i, u, v);
    }
  }
  uv.needsUpdate = true;
}

function createWedgeRampGeometry(
  cx: number,
  cz: number,
  w: number,
  d: number,
  h: number,
  axis: 'x' | 'z',
  dir: 1 | -1
): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const x0 = cx - hw;
  const x1 = cx + hw;
  const z0 = cz - hd;
  const z1 = cz + hd;

  const hAt = (x: number, z: number) => {
    if (axis === 'x') {
      const t = (x - x0) / w;
      return (dir === 1 ? t : 1 - t) * h;
    }
    const t = (z - z0) / d;
    return (dir === 1 ? t : 1 - t) * h;
  };

  const y00 = hAt(x0, z0);
  const y10 = hAt(x1, z0);
  const y01 = hAt(x0, z1);
  const y11 = hAt(x1, z1);

  const positions = [
    x0, y01, z1,
    x1, y11, z1,
    x1, y10, z0,
    x0, y01, z1,
    x1, y10, z0,
    x0, y00, z0,

    x0, 0, z0,
    x0, y00, z0,
    x1, y10, z0,
    x0, 0, z0,
    x1, y10, z0,
    x1, 0, z0,

    x0, 0, z1,
    x1, 0, z1,
    x1, y11, z1,
    x0, 0, z1,
    x1, y11, z1,
    x0, y01, z1,

    x0, 0, z0,
    x0, 0, z1,
    x0, y01, z1,
    x0, 0, z0,
    x0, y01, z1,
    x0, y00, z0,

    x1, 0, z0,
    x1, y10, z0,
    x1, y11, z1,
    x1, 0, z0,
    x1, y11, z1,
    x1, 0, z1,
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((positions.length / 3) * 2).fill(0), 2));
  geo.computeVertexNormals();
  applyWorldTopUVs(geo, false);
  return geo;
}

export function createPaintWeaponMesh(
  weapon: PaintWeaponId,
  teamColorHex: number
): PaintWeaponRig {
  const group = new THREE.Group();
  const darkGripMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.15,
  });
  const metallicMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.72,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.18,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.78,
  });
  const teamMat = new THREE.MeshStandardMaterial({
    color: teamColorHex,
    emissive: teamColorHex,
    emissiveIntensity: 0.22,
    roughness: 0.3,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
  });

  const nozzleTip = new THREE.Object3D();

  if (weapon === 'roller') {
    const pivot = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 1.05, 10), metallicMat);
    handle.rotation.x = Math.PI * 0.28;
    handle.position.set(0, 0.08, 0.32);
    handle.castShadow = true;
    pivot.add(handle);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.28, 12), teamMat);
    grip.rotation.x = Math.PI * 0.28;
    grip.position.set(0, 0.31, 0.03);
    pivot.add(grip);

    const headBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.09), darkGripMat);
    headBar.position.set(0, -0.22, 0.72);
    headBar.castShadow = true;
    pivot.add(headBar);

    const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.16), accentMat);
    leftCap.position.set(-0.46, -0.26, 0.76);
    pivot.add(leftCap);
    const rightCap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.16), accentMat);
    rightCap.position.set(0.46, -0.26, 0.76);
    pivot.add(rightCap);

    const rollerDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.88, 18),
      teamMat
    );
    rollerDrum.rotation.z = Math.PI / 2;
    rollerDrum.position.set(0, -0.29, 0.78);
    rollerDrum.castShadow = true;
    pivot.add(rollerDrum);

    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.143, 0.015, 6, 16), stripeMat);
    ring1.rotation.y = Math.PI / 2;
    ring1.position.x = -0.24;
    rollerDrum.add(ring1);
    const ring2 = ring1.clone();
    ring2.position.x = 0.24;
    rollerDrum.add(ring2);

    nozzleTip.position.set(0, -0.29, 0.82);
    pivot.add(nozzleTip);
    group.add(pivot);
    return { group, rollerDrum, nozzleTip };
  }

  if (weapon === 'aerospray') {
    // Detailed metallic Aerospray RG-style airbrush sprayer!
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.64, 16), chromeMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.2, 0.34);
    barrel.castShadow = true;
    group.add(barrel);

    // Flared chrome airbrush trumpet nozzle
    const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.07, 0.18, 16), brassMat);
    flare.rotation.x = Math.PI / 2;
    flare.position.set(0, 0.2, 0.71);
    flare.castShadow = true;
    group.add(flare);

    const tipCore = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), teamMat);
    tipCore.rotation.x = Math.PI / 2;
    tipCore.position.set(0, 0.2, 0.8);
    group.add(tipCore);

    // Top pressure trigger & metallic valve dial
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12), brassMat);
    dial.position.set(0, 0.31, 0.24);
    group.add(dial);

    // Handle grip
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.13), darkGripMat);
    handle.rotation.x = 0.24;
    handle.position.set(0, 0.02, 0.1);
    group.add(handle);

    // Suspended pressurized metallic paint canister underneath barrel
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.28, 16), teamMat);
    canister.position.set(0, -0.02, 0.42);
    canister.castShadow = true;
    group.add(canister);
    const canisterNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.09, 12), chromeMat);
    canisterNeck.position.set(0, 0.14, 0.42);
    group.add(canisterNeck);

    // Side metallic air hose arc
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 16, Math.PI), metallicMat);
    hose.rotation.y = Math.PI / 2;
    hose.position.set(0.08, 0.05, 0.24);
    group.add(hose);

    nozzleTip.position.set(0, 0.2, 0.85);
    group.add(nozzleTip);
    return { group, rollerDrum: null, nozzleTip };
  }

  // Blaster ("Pistola de Pintura")
  const blasterBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.56), teamMat);
  blasterBody.position.set(0, 0.18, 0.24);
  blasterBody.castShadow = true;
  group.add(blasterBody);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.14), darkGripMat);
  grip.rotation.x = 0.22;
  grip.position.set(0, 0.02, 0.08);
  group.add(grip);

  const tankBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 14), teamMat);
  tankBottle.position.set(0, 0.38, 0.18);
  tankBottle.castShadow = true;
  group.add(tankBottle);
  const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.06, 14), accentMat);
  tankCap.position.set(0, 0.52, 0.18);
  group.add(tankCap);

  const nozzleOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.22, 14), accentMat);
  nozzleOuter.rotation.x = Math.PI / 2;
  nozzleOuter.position.set(0, 0.19, 0.58);
  nozzleOuter.castShadow = true;
  group.add(nozzleOuter);

  const nozzleInner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), darkGripMat);
  nozzleInner.rotation.x = Math.PI / 2;
  nozzleInner.position.set(0, 0.19, 0.69);
  group.add(nozzleInner);

  nozzleTip.position.set(0, 0.19, 0.74);
  group.add(nozzleTip);
  return { group, rollerDrum: null, nozzleTip };
}

function createGoldenDogBombGroup(): { root: THREE.Group; inkOrbMat: THREE.MeshStandardMaterial } {
  const root = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.18,
    metalness: 0.45,
    roughness: 0.24,
  });
  const earMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.35,
    roughness: 0.35,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });
  const inkOrbMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });

  // Golden dog cranium
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), goldMat);
  root.add(head);

  // Cute snout + black nose
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), goldMat);
  snout.scale.set(1.1, 0.85, 1.05);
  snout.position.set(0, -0.06, 0.26);
  root.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
  nose.position.set(0, -0.02, 0.39);
  root.add(nose);

  // Eyes
  [-0.11, 0.11].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), darkMat);
    eye.position.set(ex, 0.08, 0.27);
    root.add(eye);
  });

  // Floppy golden-amber ears
  [-0.27, 0.27].forEach((ex, i) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), earMat);
    ear.scale.set(0.65, 1.45, 0.72);
    ear.position.set(ex, 0.04, -0.02);
    ear.rotation.z = i === 0 ? 0.32 : -0.32;
    root.add(ear);
  });

  // Open top spout ring + bubbling team-colored ink droplet spraying from top
  const spoutRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 16), goldMat);
  spoutRim.rotation.x = Math.PI / 2;
  spoutRim.position.set(0, 0.29, 0);
  root.add(spoutRim);

  const inkPlume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 10), inkOrbMat);
  inkPlume.rotation.x = Math.PI;
  inkPlume.position.set(0, 0.42, 0);
  root.add(inkPlume);

  const inkDrop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), inkOrbMat);
  inkDrop.position.set(0, 0.56, 0);
  root.add(inkDrop);

  return { root, inkOrbMat };
}

export function buildPaintArena(scene: THREE.Scene) {
  const arenaGroup = new THREE.Group();
  arenaGroup.visible = false;
  scene.add(arenaGroup);

  const skateGroup = new THREE.Group();
  const salmonGroup = new THREE.Group();
  salmonGroup.visible = false;
  arenaGroup.add(skateGroup);
  arenaGroup.add(salmonGroup);

  let activeMapId: PaintMapId = 'skate_peak';
  const disposableTextures: THREE.Texture[] = [];

  // Dynamic Paint Canvas Texture (Main arena + Dedicated 2nd floor band!)
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = CANVAS_W;
  paintCanvas.height = CANVAS_H;
  const paintCtx = paintCanvas.getContext('2d')!;
  const paintTex = new THREE.CanvasTexture(paintCanvas);
  paintTex.colorSpace = THREE.SRGBColorSpace;
  paintTex.minFilter = THREE.LinearFilter;
  paintTex.magFilter = THREE.LinearFilter;
  disposableTextures.push(paintTex);

  const ownershipGrid = new Uint8Array(TOTAL_CELLS);
  let teamACells = 0;
  let teamBCells = 0;
  let paintTexDirty = false;
  let lastFlushTime = 0;

  const paintableFloorMat = new THREE.MeshStandardMaterial({
    map: paintTex,
    roughness: 0.74,
    metalness: 0.05,
  });

  // Main Ground Arena Floor shared across both maps (world UVs into main canvas band)
  const floorGeo = new THREE.PlaneGeometry(PAINT_ARENA_HALF_W * 2, PAINT_ARENA_HALF_D * 2);
  floorGeo.rotateX(-Math.PI / 2);
  floorGeo.translate(PAINT_ARENA_ORIGIN_X, 0, PAINT_ARENA_ORIGIN_Z);
  applyWorldTopUVs(floorGeo, false);
  const floorMesh = new THREE.Mesh(floorGeo, paintableFloorMat);
  floorMesh.receiveShadow = true;
  arenaGroup.add(floorMesh);

  // =========================================================
  // MAP 1: SKATE PEAK (Expanded Skatepark + Paintable 2nd Floor!)
  // =========================================================
  const apronCanvas = document.createElement('canvas');
  apronCanvas.width = 256;
  apronCanvas.height = 256;
  const apCtx = apronCanvas.getContext('2d')!;
  apCtx.fillStyle = '#475569';
  apCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    apCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.12)';
    apCtx.fillRect((i * 53) % 256, (i * 97) % 256, 3, 3);
  }
  apCtx.strokeStyle = 'rgba(30,41,59,0.55)';
  apCtx.lineWidth = 4;
  apCtx.strokeRect(2, 2, 252, 252);
  const apronTex = new THREE.CanvasTexture(apronCanvas);
  apronTex.colorSpace = THREE.SRGBColorSpace;
  apronTex.wrapS = THREE.RepeatWrapping;
  apronTex.wrapT = THREE.RepeatWrapping;
  apronTex.repeat.set(18, 16);
  disposableTextures.push(apronTex);

  const outerApron = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 92),
    new THREE.MeshStandardMaterial({ map: apronTex, color: 0x94a3b8, roughness: 0.88 })
  );
  outerApron.rotation.x = -Math.PI / 2;
  outerApron.position.set(PAINT_ARENA_ORIGIN_X, -0.05, PAINT_ARENA_ORIGIN_Z);
  outerApron.receiveShadow = true;
  skateGroup.add(outerApron);

  // Skate Peak Planters & Trees
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const soilFillMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  const leafLushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const planterSpots: [number, number][] = [
    [PAINT_ARENA_ORIGIN_X - 24.5, -16.5],
    [PAINT_ARENA_ORIGIN_X + 24.5, -16.5],
    [PAINT_ARENA_ORIGIN_X - 24.5, 16.5],
    [PAINT_ARENA_ORIGIN_X + 24.5, 16.5],
    [PAINT_ARENA_ORIGIN_X - 10.5, -18.0],
    [PAINT_ARENA_ORIGIN_X + 10.5, -18.0],
    [PAINT_ARENA_ORIGIN_X - 10.5, 18.0],
    [PAINT_ARENA_ORIGIN_X + 10.5, 18.0],
  ];
  for (const [px, pz] of planterSpots) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 2.2), planterMat);
    planter.position.set(px, 0.35, pz);
    skateGroup.add(planter);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 1.9), soilFillMat);
    soil.position.set(px, 0.72, pz);
    skateGroup.add(soil);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 8), palmTrunkMat);
    trunk.position.set(px, 2.0, pz);
    skateGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), leafLushMat);
    crown.scale.set(1.15, 0.85, 1.15);
    crown.position.set(px, 3.45, pz);
    skateGroup.add(crown);
  }

  // Skate Peak Elevated 2nd Floor Skybridge Deck (topY = 2.45, open ground underneath!)
  const secondFloorBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const secondFloorBeam = new THREE.Mesh(
    new THREE.BoxGeometry(SECOND_FLOOR_HALF_W * 2, 0.38, SECOND_FLOOR_HALF_D * 2),
    secondFloorBodyMat
  );
  secondFloorBeam.position.set(PAINT_ARENA_ORIGIN_X, SECOND_FLOOR_Y - 0.19, 0);
  secondFloorBeam.castShadow = true;
  secondFloorBeam.receiveShadow = true;
  skateGroup.add(secondFloorBeam);

  // Paintable 2nd Floor Top Deck mapped to dedicated 2nd-floor canvas band!
  const secondFloorTopGeo = new THREE.PlaneGeometry(SECOND_FLOOR_HALF_W * 2 - 0.12, SECOND_FLOOR_HALF_D * 2 - 0.12);
  secondFloorTopGeo.rotateX(-Math.PI / 2);
  secondFloorTopGeo.translate(PAINT_ARENA_ORIGIN_X, SECOND_FLOOR_Y + 0.015, 0);
  applyWorldTopUVs(secondFloorTopGeo, true);
  const secondFloorTopMesh = new THREE.Mesh(secondFloorTopGeo, paintableFloorMat);
  secondFloorTopMesh.receiveShadow = true;
  skateGroup.add(secondFloorTopMesh);

  // 4 Sturdy Corner Pillars Holding the 2nd Floor Deck (leaving clear walk-underpass!)
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.2 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.35 });
  [
    [-SECOND_FLOOR_HALF_W + 0.55, -SECOND_FLOOR_HALF_D + 0.45],
    [SECOND_FLOOR_HALF_W - 0.55, -SECOND_FLOOR_HALF_D + 0.45],
    [-SECOND_FLOOR_HALF_W + 0.55, SECOND_FLOOR_HALF_D - 0.45],
    [SECOND_FLOOR_HALF_W - 0.55, SECOND_FLOOR_HALF_D - 0.45],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, SECOND_FLOOR_Y - 0.25, 12), pillarMat);
    col.position.set(PAINT_ARENA_ORIGIN_X + px, (SECOND_FLOOR_Y - 0.25) / 2, pz);
    col.castShadow = true;
    skateGroup.add(col);
  });

  // Safety Guard Rails along North & South edges of 2nd Floor (West/East open for ramps!)
  [-SECOND_FLOOR_HALF_D + 0.12, SECOND_FLOOR_HALF_D - 0.12].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(SECOND_FLOOR_HALF_W * 2 - 0.4, 0.14, 0.12), copingMat);
    rail.position.set(PAINT_ARENA_ORIGIN_X, SECOND_FLOOR_Y + 0.65, rz);
    skateGroup.add(rail);
    for (let sx = -6; sx <= 6; sx += 3) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 8), pillarMat);
      post.position.set(PAINT_ARENA_ORIGIN_X + sx, SECOND_FLOOR_Y + 0.32, rz);
      skateGroup.add(post);
    }
  });

  // Skate Peak Ramps (West & East Long Ramps Up to 2nd Floor + North/South Side Skate Banks)
  const skateRamps: PaintRampSlope[] = [
    // West ramp rising +X into 2nd floor
    {
      minX: PAINT_ARENA_ORIGIN_X - 13.8,
      maxX: PAINT_ARENA_ORIGIN_X - SECOND_FLOOR_HALF_W,
      minZ: -2.5,
      maxZ: 2.5,
      axis: 'x',
      dir: 1,
      minY: 0,
      maxY: SECOND_FLOOR_Y,
      isSecondFloorRamp: true,
    },
    // East ramp rising -X into 2nd floor
    {
      minX: PAINT_ARENA_ORIGIN_X + SECOND_FLOOR_HALF_W,
      maxX: PAINT_ARENA_ORIGIN_X + 13.8,
      minZ: -2.5,
      maxZ: 2.5,
      axis: 'x',
      dir: -1,
      minY: 0,
      maxY: SECOND_FLOOR_Y,
      isSecondFloorRamp: true,
    },
    // North Side Skate Bank
    {
      minX: PAINT_ARENA_ORIGIN_X - 8.5,
      maxX: PAINT_ARENA_ORIGIN_X + 8.5,
      minZ: -13.6,
      maxZ: -10.5,
      axis: 'z',
      dir: -1,
      minY: 0,
      maxY: 1.25,
    },
    // South Side Skate Bank
    {
      minX: PAINT_ARENA_ORIGIN_X - 8.5,
      maxX: PAINT_ARENA_ORIGIN_X + 8.5,
      minZ: 10.5,
      maxZ: 13.6,
      axis: 'z',
      dir: 1,
      minY: 0,
      maxY: 1.25,
    },
  ];

  for (const r of skateRamps) {
    const rw = r.maxX - r.minX;
    const rd = r.maxZ - r.minZ;
    const rcx = (r.minX + r.maxX) / 2;
    const rcz = (r.minZ + r.maxZ) / 2;
    const rampGeo = createWedgeRampGeometry(rcx, rcz, rw, rd, r.maxY, r.axis, r.dir);
    const rampMesh = new THREE.Mesh(rampGeo, paintableFloorMat);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    skateGroup.add(rampMesh);
  }

  // Skate Peak Boxes & Obstacles (index 0 = 2nd Floor Bridge, open underneath!)
  const skateBoxes: PaintBoxObstacle[] = [
    {
      cx: PAINT_ARENA_ORIGIN_X,
      cz: 0,
      halfW: SECOND_FLOOR_HALF_W,
      halfD: SECOND_FLOOR_HALF_D,
      topY: SECOND_FLOOR_Y,
      solidFromGround: false,
      isSecondFloor: true,
    },
    // 4 Symmetrical Skatepark Crates on North/South Flanks
    { cx: PAINT_ARENA_ORIGIN_X - 10.5, cz: -7.2, halfW: 1.35, halfD: 1.25, topY: 0.95, solidFromGround: true },
    { cx: PAINT_ARENA_ORIGIN_X - 10.5, cz: 7.2, halfW: 1.35, halfD: 1.25, topY: 0.95, solidFromGround: true },
    { cx: PAINT_ARENA_ORIGIN_X + 10.5, cz: -7.2, halfW: 1.35, halfD: 1.25, topY: 0.95, solidFromGround: true },
    { cx: PAINT_ARENA_ORIGIN_X + 10.5, cz: 7.2, halfW: 1.35, halfD: 1.25, topY: 0.95, solidFromGround: true },
    // 2 Wide Low Skate Benches North & South
    { cx: PAINT_ARENA_ORIGIN_X, cz: -7.4, halfW: 2.2, halfD: 0.85, topY: 0.82, solidFromGround: true },
    { cx: PAINT_ARENA_ORIGIN_X, cz: 7.4, halfW: 2.2, halfD: 0.85, topY: 0.82, solidFromGround: true },
  ];

  const crateMatA = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.62 });
  const crateMatB = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.58 });
  const crateDarkTrim = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  for (let i = 1; i < skateBoxes.length; i++) {
    const b = skateBoxes[i];
    const w = b.halfW * 2;
    const d = b.halfD * 2;
    const h = b.topY;
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      i % 2 === 1 ? crateMatA : crateMatB
    );
    boxMesh.position.set(b.cx, h / 2, b.cz);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    skateGroup.add(boxMesh);

    const capGeo = new THREE.PlaneGeometry(w - 0.14, d - 0.14);
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(b.cx, h + 0.015, b.cz);
    applyWorldTopUVs(capGeo, false);
    const capMesh = new THREE.Mesh(capGeo, paintableFloorMat);
    capMesh.receiveShadow = true;
    skateGroup.add(capMesh);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.1, d + 0.06), crateDarkTrim);
    frame.position.set(b.cx, h - 0.04, b.cz);
    skateGroup.add(frame);
  }

  // Skate Peak Perimeter Walls + Graffiti Banners + City Skyscrapers
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const railCyanMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3, metalness: 0.35 });
  const railYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.3 });

  const buildPerimeterWall = (
    target: THREE.Group,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yellowRail: boolean
  ) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    wall.position.set(x, h / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    target.add(wall);

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08),
      yellowRail ? railYellowMat : railCyanMat
    );
    rail.position.set(x, h + 0.07, z);
    target.add(rail);
  };

  buildPerimeterWall(skateGroup, PAINT_ARENA_ORIGIN_X, -PAINT_ARENA_HALF_D - 0.5, PAINT_ARENA_HALF_W * 2 + 1.4, 1.85, 1.0, false);
  buildPerimeterWall(skateGroup, PAINT_ARENA_ORIGIN_X, PAINT_ARENA_HALF_D + 0.5, PAINT_ARENA_HALF_W * 2 + 1.4, 1.85, 1.0, true);
  buildPerimeterWall(skateGroup, PAINT_ARENA_ORIGIN_X - PAINT_ARENA_HALF_W - 0.5, 0, 1.0, 1.85, PAINT_ARENA_HALF_D * 2, false);
  buildPerimeterWall(skateGroup, PAINT_ARENA_ORIGIN_X + PAINT_ARENA_HALF_W + 0.5, 0, 1.0, 1.85, PAINT_ARENA_HALF_D * 2, true);

  const bannerColors = [0x06b6d4, 0xec4899, 0xa3e635, 0xf97316, 0x8b5cf6];
  for (let i = 0; i < 6; i++) {
    const bx = PAINT_ARENA_ORIGIN_X - 15 + i * 6;
    const bannerN = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.0, 0.14),
      new THREE.MeshStandardMaterial({
        color: bannerColors[i % bannerColors.length],
        emissive: bannerColors[i % bannerColors.length],
        emissiveIntensity: 0.18,
        roughness: 0.4,
      })
    );
    bannerN.position.set(bx, 1.15, -PAINT_ARENA_HALF_D - 0.02);
    skateGroup.add(bannerN);
    const bannerS = bannerN.clone();
    bannerS.position.set(bx, 1.15, PAINT_ARENA_HALF_D + 0.02);
    skateGroup.add(bannerS);
  }

  const makeBuildingWindowTex = (wallHex: string, litHex: string, accentHex: string) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    for (let y = 0; y < 256; y += 22) ctx.fillRect(0, y, 128, 4);
    for (let r = 0; r < 10; r++) {
      for (let cl = 0; cl < 4; cl++) {
        const seed = (r * 7 + cl * 13) % 5;
        ctx.fillStyle = seed === 0 ? accentHex : seed <= 2 ? litHex : '#1E293B';
        ctx.fillRect(12 + cl * 28, 14 + r * 23, 18, 14);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    disposableTextures.push(tex);
    return tex;
  };

  const bldgThemes = [
    { wall: '#334155', lit: '#FEF08A', accent: '#38BDF8', neon: 0x22d3ee },
    { wall: '#475569', lit: '#E0F2FE', accent: '#F472B6', neon: 0xec4899 },
    { wall: '#3B2F63', lit: '#FDE68A', accent: '#A3E635', neon: 0xfacc15 },
    { wall: '#1E3A5F', lit: '#BAE6FD', accent: '#FB923C', neon: 0xf97316 },
  ];
  const bldgMats = bldgThemes.map((t) => {
    const tex = makeBuildingWindowTex(t.wall, t.lit, t.accent);
    return {
      wallMat: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, emissive: 0x0f172a, emissiveIntensity: 0.25 }),
      neonMat: new THREE.MeshStandardMaterial({ color: t.neon, emissive: t.neon, emissiveIntensity: 0.75, roughness: 0.3 }),
    };
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.14;
    const dist = 34 + (i % 3) * 5.2;
    const bx = PAINT_ARENA_ORIGIN_X + Math.cos(ang) * dist;
    const bz = Math.sin(ang) * (dist * 0.84);
    const bh = 12 + (i % 4) * 4.5;
    const bw = 4.4 + (i % 3) * 1.2;
    const bd = 4.2 + ((i + 1) % 3) * 1.1;
    const theme = bldgMats[i % bldgMats.length];
    const tower = new THREE.Group();
    tower.position.set(bx, 0, bz);
    tower.lookAt(PAINT_ARENA_ORIGIN_X, 0, 0);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), theme.wallMat);
    shaft.position.y = bh / 2;
    tower.add(shaft);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.34, bd + 0.3), theme.neonMat);
    cornice.position.y = bh - 0.55;
    tower.add(cornice);
    skateGroup.add(tower);
  }

  // =========================================================
  // MAP 2: SALMON RUN (IMG_0527 Sunset Industrial Pier & Twin-Horn Tower)
  // =========================================================
  const sunsetSkyGeo = new THREE.SphereGeometry(86, 24, 18);
  const sunsetSkyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3b1f14) },
      midColor: { value: new THREE.Color(0xd97706) },
      horizonColor: { value: new THREE.Color(0xfbbf24) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.32, h));
        col = mix(col, topColor, smoothstep(0.28, 0.88, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sunsetSky = new THREE.Mesh(sunsetSkyGeo, sunsetSkyMat);
  sunsetSky.position.set(PAINT_ARENA_ORIGIN_X, -2, 0);
  salmonGroup.add(sunsetSky);

  // Glowing sunset sun orb on far West-North horizon (matching IMG_0527!)
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  sunOrb.position.set(PAINT_ARENA_ORIGIN_X - 42, 8.5, -52);
  salmonGroup.add(sunOrb);

  // Dark teal/green ocean water surrounding the concrete piers
  const oceanGeo = new THREE.PlaneGeometry(145, 130);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x134e4a,
    emissive: 0x064e3b,
    emissiveIntensity: 0.22,
    roughness: 0.24,
    metalness: 0.55,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(PAINT_ARENA_ORIGIN_X, -0.55, 0);
  oceanMesh.receiveShadow = true;
  salmonGroup.add(oceanMesh);

  // Concrete Pier Retaining Foundation under playable deck
  const pierWallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const pierSlab = new THREE.Mesh(
    new THREE.BoxGeometry(PAINT_ARENA_HALF_W * 2 + 1.8, 0.9, PAINT_ARENA_HALF_D * 2 + 1.8),
    pierWallMat
  );
  pierSlab.position.set(PAINT_ARENA_ORIGIN_X, -0.48, 0);
  salmonGroup.add(pierSlab);

  // Salmon Run Ramps & Raised Central Pier Bunker Platform
  const salmonRamps: PaintRampSlope[] = [
    // West ramp onto central pier bunker
    { minX: PAINT_ARENA_ORIGIN_X - 8.2, maxX: PAINT_ARENA_ORIGIN_X - 3.6, minZ: -3.2, maxZ: 3.2, axis: 'x', dir: 1, minY: 0, maxY: 1.25 },
    // East ramp onto central pier bunker
    { minX: PAINT_ARENA_ORIGIN_X + 3.6, maxX: PAINT_ARENA_ORIGIN_X + 8.2, minZ: -3.2, maxZ: 3.2, axis: 'x', dir: -1, minY: 0, maxY: 1.25 },
    // North-West catwalk ramp
    { minX: PAINT_ARENA_ORIGIN_X - 11.5, maxX: PAINT_ARENA_ORIGIN_X - 5.5, minZ: -11.5, maxZ: -8.6, axis: 'x', dir: 1, minY: 0, maxY: 1.0 },
    // North-East catwalk ramp
    { minX: PAINT_ARENA_ORIGIN_X + 5.5, maxX: PAINT_ARENA_ORIGIN_X + 11.5, minZ: -11.5, maxZ: -8.6, axis: 'x', dir: -1, minY: 0, maxY: 1.0 },
  ];
  for (const r of salmonRamps) {
    const rw = r.maxX - r.minX;
    const rd = r.maxZ - r.minZ;
    const rcx = (r.minX + r.maxX) / 2;
    const rcz = (r.minZ + r.maxZ) / 2;
    const rampGeo = createWedgeRampGeometry(rcx, rcz, rw, rd, r.maxY, r.axis, r.dir);
    const rampMesh = new THREE.Mesh(rampGeo, paintableFloorMat);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    salmonGroup.add(rampMesh);
  }

  const salmonBoxes: PaintBoxObstacle[] = [
    // Central raised pier platform (connected smoothly by East & West ramps!)
    { cx: PAINT_ARENA_ORIGIN_X, cz: 0, halfW: 3.6, halfD: 3.2, topY: 1.25, solidFromGround: true },
    // North raised catwalk bridge
    { cx: PAINT_ARENA_ORIGIN_X, cz: -10.05, halfW: 5.5, halfD: 1.45, topY: 1.0, solidFromGround: true },
    // Industrial rusty dock containers / grates
    { cx: PAINT_ARENA_ORIGIN_X - 9.2, cz: 7.4, halfW: 1.6, halfD: 1.3, topY: 1.05, solidFromGround: true },
    { cx: PAINT_ARENA_ORIGIN_X + 9.2, cz: 7.4, halfW: 1.6, halfD: 1.3, topY: 1.05, solidFromGround: true },
    { cx: PAINT_ARENA_ORIGIN_X, cz: 7.8, halfW: 2.2, halfD: 1.1, topY: 0.9, solidFromGround: true },
  ];

  const rustOrangeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68, metalness: 0.25 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 });
  for (let i = 0; i < salmonBoxes.length; i++) {
    const b = salmonBoxes[i];
    const w = b.halfW * 2;
    const d = b.halfD * 2;
    const h = b.topY;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      i === 0 ? pierWallMat : i === 1 ? darkIronMat : rustOrangeMat
    );
    body.position.set(b.cx, h / 2, b.cz);
    body.castShadow = true;
    body.receiveShadow = true;
    salmonGroup.add(body);

    const capGeo = new THREE.PlaneGeometry(w - 0.14, d - 0.14);
    capGeo.rotateX(-Math.PI / 2);
    capGeo.translate(b.cx, h + 0.015, b.cz);
    applyWorldTopUVs(capGeo, false);
    const cap = new THREE.Mesh(capGeo, paintableFloorMat);
    cap.receiveShadow = true;
    salmonGroup.add(cap);
  }

  // Low hazard pier guard curbs around edges
  buildPerimeterWall(salmonGroup, PAINT_ARENA_ORIGIN_X, -PAINT_ARENA_HALF_D - 0.45, PAINT_ARENA_HALF_W * 2 + 1.2, 1.35, 0.85, true);
  buildPerimeterWall(salmonGroup, PAINT_ARENA_ORIGIN_X, PAINT_ARENA_HALF_D + 0.45, PAINT_ARENA_HALF_W * 2 + 1.2, 1.35, 0.85, true);
  buildPerimeterWall(salmonGroup, PAINT_ARENA_ORIGIN_X - PAINT_ARENA_HALF_W - 0.45, 0, 0.85, 1.35, PAINT_ARENA_HALF_D * 2, true);
  buildPerimeterWall(salmonGroup, PAINT_ARENA_ORIGIN_X + PAINT_ARENA_HALF_W + 0.45, 0, 0.85, 1.35, PAINT_ARENA_HALF_D * 2, true);

  // Vintage Dock Lampposts + Floating Glowing Ocean Buoys (IMG_0527)
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [
    [PAINT_ARENA_ORIGIN_X - 14.5, -13.2],
    [PAINT_ARENA_ORIGIN_X + 14.5, -13.2],
    [PAINT_ARENA_ORIGIN_X - 14.5, 13.2],
    [PAINT_ARENA_ORIGIN_X + 14.5, 13.2],
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.4, 8), darkIronMat);
    pole.position.set(lx, 2.2, lz);
    salmonGroup.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), lampGlowMat);
    bulb.position.set(lx, 4.5, lz);
    salmonGroup.add(bulb);
  });

  const buoys: THREE.Mesh[] = [];
  const buoyMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xf97316,
    emissiveIntensity: 0.48,
    roughness: 0.35,
  });
  for (let b = 0; b < 14; b++) {
    const ang = (b / 14) * Math.PI * 2;
    const bx = PAINT_ARENA_ORIGIN_X + Math.cos(ang) * 28.5;
    const bz = Math.sin(ang) * 21.5;
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 10), buoyMat);
    buoy.position.set(bx, -0.36, bz);
    buoy.userData.phase = b * 0.9;
    salmonGroup.add(buoy);
    buoys.push(buoy);
  }

  // Distant forested cliffs around bay horizon
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x1e2923, roughness: 0.92 });
  for (let c = 0; c < 10; c++) {
    const ang = -Math.PI * 0.95 + (c / 9) * Math.PI * 0.9;
    const cx = PAINT_ARENA_ORIGIN_X + Math.cos(ang) * 58;
    const cz = Math.sin(ang) * 44 - 8;
    const ch = 9 + (c % 3) * 4.5;
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(8.5, ch, 7), cliffMat);
    cliff.scale.set(1.4, 1, 1.0);
    cliff.position.set(cx, ch * 0.42 - 1, cz);
    salmonGroup.add(cliff);
  }

  // Iconic Central Salmon Run Metal Lattice Tower with Twin Giant Megaphone Horns & Cables!
  const towerRoot = new THREE.Group();
  towerRoot.position.set(PAINT_ARENA_ORIGIN_X, 0, -21.5);
  const latticeMat = new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.55, metalness: 0.6 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.45, side: THREE.DoubleSide });
  const neonOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85 });
  const neonGreenMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.75 });

  // Main tower scaffold core
  const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(7.2, 8.2, 5.2), latticeMat);
  baseBlock.position.y = 4.1;
  towerRoot.add(baseBlock);

  const upperScaffold = new THREE.Mesh(new THREE.BoxGeometry(5.2, 9.5, 3.8), latticeMat);
  upperScaffold.position.y = 12.5;
  towerRoot.add(upperScaffold);

  // Smokestack pipes rising at top (like IMG_0527)
  for (let p = -2; p <= 2; p++) {
    const pipeH = 4.2 + (2 - Math.abs(p)) * 1.1;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, pipeH, 10), latticeMat);
    pipe.position.set(p * 0.92, 17.2 + pipeH / 2, 0);
    towerRoot.add(pipe);
  }

  // Twin Giant Horn/Megaphone Speakers facing arena!
  [
    { x: -1.75, y: 12.2, rotY: 0.24, scale: 1.0 },
    { x: 1.85, y: 13.4, rotY: -0.22, scale: 1.15 },
  ].forEach((h) => {
    const hornGroup = new THREE.Group();
    hornGroup.position.set(h.x, h.y, 2.2);
    hornGroup.rotation.y = h.rotY;
    hornGroup.rotation.x = 0.16;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.45 * h.scale, 0.36 * h.scale, 2.4 * h.scale, 18, 1, true), hornMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 1.0;
    hornGroup.add(cone);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.85 * h.scale, 16), darkIronMat);
    inner.position.z = 0.4;
    hornGroup.add(inner);
    towerRoot.add(hornGroup);
  });

  // Glowing Orange & Green Signal Panels on Tower Facade
  const orangeSign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.25), neonOrangeMat);
  orangeSign.position.set(-0.3, 9.0, 2.65);
  towerRoot.add(orangeSign);

  [
    [-2.4, 5.5],
    [2.2, 6.2],
    [0.2, 3.8],
    [-1.8, 11.2],
  ].forEach(([gx, gy]) => {
    const gLight = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.25), neonGreenMat);
    gLight.position.set(gx, gy, 2.65);
    towerRoot.add(gLight);
  });

  // Tension Overhead Cables angling outward from tower
  [-1, 1].forEach((side) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 28, 6), latticeMat);
    cable.position.set(side * 14, 13.5, -1);
    cable.rotation.z = side * 1.18;
    towerRoot.add(cable);
  });

  salmonGroup.add(towerRoot);

  // =========================================================
  // SHARED TEAM SPAWN PADS & EXIT DOORWAY & SPLIPTOON FLOATING TV
  // =========================================================
  const createSpawnZone = (x: number, z: number, colorHex: number) => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.35, 0.08, 28),
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.25, roughness: 0.35 })
    );
    pad.position.set(x, 0.04, z);
    pad.receiveShadow = true;
    arenaGroup.add(pad);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.09, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.09, z);
    arenaGroup.add(ring);
  };

  createSpawnZone(PAINT_ARENA_ORIGIN_X - 16.0, 0, PAINT_TEAM_A_HEX);
  createSpawnZone(PAINT_ARENA_ORIGIN_X + 16.0, 0, PAINT_TEAM_B_HEX);

  // Exit Doorway Frame
  const exitGroup = new THREE.Group();
  exitGroup.position.set(PAINT_EXIT_PORTAL_X, 0, PAINT_EXIT_PORTAL_Z);
  exitGroup.rotation.y = Math.PI * 0.25;
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.25), doorFrameMat);
  jambL.position.set(-0.9, 1.25, 0);
  const jambR = jambL.clone();
  jambR.position.set(0.9, 1.25, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.26, 0.28), doorFrameMat);
  lintel.position.set(0, 2.55, 0);
  const whitePortal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 2.38),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  whitePortal.position.set(0, 1.2, 0);
  exitGroup.add(jambL, jambR, lintel, whitePortal);
  arenaGroup.add(exitGroup);

  // Floating Twin-Fan TV Inside Spliptoon Arena!
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 1024;
  tvCanvas.height = 320;
  const tvCtx = tvCanvas.getContext('2d')!;
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tvTex);

  const weaponLabel = (w: PaintWeaponId) =>
    w === 'roller' ? 'RODILLO' : w === 'aerospray' ? 'AEROSPRAY' : 'PISTOLA';

  let lastTvKey = '';
  const drawSpliptoonTv = (state: PaintTvState) => {
    const key = `${state.mapId}|${state.phaseLabel}|${state.teamAWeapon}|${state.teamBWeapon}|${Math.round(state.teamAPct)}|${Math.round(state.teamBPct)}`;
    if (key === lastTvKey) return;
    lastTvKey = key;

    const w = tvCanvas.width;
    const h = tvCanvas.height;
    const grad = tvCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#3b0764');
    tvCtx.fillStyle = grad;
    tvCtx.fillRect(0, 0, w, h);

    tvCtx.strokeStyle = '#facc15';
    tvCtx.lineWidth = 10;
    tvCtx.strokeRect(8, 8, w - 16, h - 16);

    tvCtx.fillStyle = '#facc15';
    tvCtx.font = '900 32px Fredoka, Nunito, sans-serif';
    tvCtx.textAlign = 'center';
    tvCtx.fillText(
      `${state.mapId === 'salmon_run' ? 'SALMON RUN' : 'SKATE PEAK'} · ${state.phaseLabel}`,
      w / 2,
      54
    );

    // Team A vs Team B Weapons
    tvCtx.fillStyle = '#06b6d4';
    tvCtx.beginPath();
    tvCtx.roundRect(38, 84, 430, 128, 20);
    tvCtx.fill();
    tvCtx.fillStyle = '#ec4899';
    tvCtx.beginPath();
    tvCtx.roundRect(w - 468, 84, 430, 128, 20);
    tvCtx.fill();

    tvCtx.fillStyle = '#ffffff';
    tvCtx.font = '900 28px Fredoka, Nunito, sans-serif';
    tvCtx.fillText(`AZUL · ${state.teamAPct.toFixed(1)}%`, 253, 128);
    tvCtx.font = '900 38px Fredoka, Nunito, sans-serif';
    tvCtx.fillText(weaponLabel(state.teamAWeapon), 253, 182);

    tvCtx.font = '900 28px Fredoka, Nunito, sans-serif';
    tvCtx.fillText(`ROSA · ${state.teamBPct.toFixed(1)}%`, w - 253, 128);
    tvCtx.font = '900 38px Fredoka, Nunito, sans-serif';
    tvCtx.fillText(weaponLabel(state.teamBWeapon), w - 253, 182);

    // Progress Turf Bar
    const total = Math.max(1, state.teamAPct + state.teamBPct);
    const aShare = state.teamAPct === 0 && state.teamBPct === 0 ? 0.5 : state.teamAPct / total;
    tvCtx.fillStyle = '#1e293b';
    tvCtx.fillRect(48, 238, w - 96, 42);
    tvCtx.fillStyle = '#22d3ee';
    tvCtx.fillRect(48, 238, (w - 96) * aShare, 42);
    tvCtx.fillStyle = '#f472b6';
    tvCtx.fillRect(48 + (w - 96) * aShare, 238, (w - 96) * (1 - aShare), 42);
    tvCtx.strokeStyle = '#ffffff';
    tvCtx.lineWidth = 4;
    tvCtx.strokeRect(48, 238, w - 96, 42);

    tvTex.needsUpdate = true;
  };

  drawSpliptoonTv({
    mapId: 'skate_peak',
    phaseLabel: 'SPLIPTOON',
    teamAWeapon: 'roller',
    teamBWeapon: 'blaster',
    teamAPct: 0,
    teamBPct: 0,
  });

  const tvGroup = new THREE.Group();
  tvGroup.position.set(PAINT_ARENA_ORIGIN_X, 6.7, -PAINT_ARENA_HALF_D - 1.5);
  const tvChassis = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 2.45, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 })
  );
  tvGroup.add(tvChassis);
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.15), new THREE.MeshBasicMaterial({ map: tvTex }));
  tvScreen.position.z = 0.24;
  tvGroup.add(tvScreen);
  const tvRotors: THREE.Group[] = [];
  [-2.5, 2.5].forEach((fx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8), darkIronMat);
    strut.position.set(fx, 1.48, 0);
    tvGroup.add(strut);
    const rotor = new THREE.Group();
    rotor.position.set(fx, 1.82, 0);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.02, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      const angle = (b * Math.PI) / 2;
      blade.rotation.y = angle;
      blade.position.set(Math.cos(angle) * 0.35, 0, -Math.sin(angle) * 0.35);
      rotor.add(blade);
    }
    tvGroup.add(rotor);
    tvRotors.push(rotor);
  });
  arenaGroup.add(tvGroup);

  // =========================================================
  // 2 ACTIVE POWER-UP MUSHROOMS ("SETAS")
  // =========================================================
  const mushrooms: PaintMushroomSlot[] = [];
  const mushCapGeo = new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const mushCapMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.22,
    roughness: 0.3,
  });
  const mushStemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const mushSpotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mushRingMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const getActiveRamps = () => (activeMapId === 'salmon_run' ? salmonRamps : skateRamps);
  const getActiveBoxes = () => (activeMapId === 'salmon_run' ? salmonBoxes : skateBoxes);

  const getSupportY = (x: number, z: number, footY = 0): number => {
    let bestY = 0;
    const ramps = getActiveRamps();
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const t =
          r.axis === 'x'
            ? (x - r.minX) / (r.maxX - r.minX)
            : (z - r.minZ) / (r.maxZ - r.minZ);
        const h = (r.dir === 1 ? t : 1 - t) * (r.maxY - r.minY) + r.minY;
        // For tall 2nd floor ramps, still step smoothly up/down along the slope!
        if (h <= footY + 1.15 && h > bestY) {
          bestY = h;
        }
      }
    }
    const boxes = getActiveBoxes();
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        Math.abs(x - b.cx) <= b.halfW + 0.16 &&
        Math.abs(z - b.cz) <= b.halfD + 0.16 &&
        footY >= b.topY - 0.45
      ) {
        if (b.topY > bestY) bestY = b.topY;
      }
    }
    return bestY;
  };

  const sampleValidMushroomPos = (avoidIdx: number): { x: number; y: number; z: number } => {
    const boxes = getActiveBoxes();
    for (let attempt = 0; attempt < 40; attempt++) {
      const x = PAINT_ARENA_ORIGIN_X + (Math.random() * 2 - 1) * (PAINT_ARENA_HALF_W - 3.2);
      const z = (Math.random() * 2 - 1) * (PAINT_ARENA_HALF_D - 2.8);
      if (Math.hypot(x - (PAINT_ARENA_ORIGIN_X - 16.0), z) < 3.2) continue;
      if (Math.hypot(x - (PAINT_ARENA_ORIGIN_X + 16.0), z) < 3.2) continue;
      let blocked = false;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!b.solidFromGround) continue;
        if (Math.abs(x - b.cx) < b.halfW + 0.9 && Math.abs(z - b.cz) < b.halfD + 0.9) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      let tooCloseToOther = false;
      for (let i = 0; i < mushrooms.length; i++) {
        if (i === avoidIdx) continue;
        if (Math.hypot(x - mushrooms[i].x, z - mushrooms[i].z) < 5.5) {
          tooCloseToOther = true;
          break;
        }
      }
      if (tooCloseToOther) continue;
      return { x, y: getSupportY(x, z, 0.5), z };
    }
    return {
      x: PAINT_ARENA_ORIGIN_X + (avoidIdx === 0 ? -5.0 : 5.0),
      y: 0,
      z: avoidIdx === 0 ? -5.2 : 5.2,
    };
  };

  for (let i = 0; i < 2; i++) {
    const mg = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 12), mushStemMat);
    stem.position.y = 0.21;
    stem.castShadow = true;
    mg.add(stem);

    const cap = new THREE.Mesh(mushCapGeo, mushCapMat);
    cap.position.y = 0.38;
    cap.castShadow = true;
    mg.add(cap);

    const dotPositions: [number, number, number][] = [
      [0, 0.72, 0.12],
      [0.22, 0.58, 0.14],
      [-0.22, 0.58, 0.14],
      [0.14, 0.58, -0.22],
      [-0.14, 0.58, -0.22],
    ];
    for (const [dx, dy, dz] of dotPositions) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mushSpotMat);
      dot.position.set(dx, dy, dz);
      mg.add(dot);
    }

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), mushRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    mg.add(ring);

    arenaGroup.add(mg);
    const pos = sampleValidMushroomPos(i);
    mg.position.set(pos.x, pos.y, pos.z);
    mushrooms.push({ group: mg, ring, x: pos.x, y: pos.y, z: pos.z, phase: i * 1.9 });
  }

  const respawnMushroom = (idx: number) => {
    const slot = mushrooms[idx];
    if (!slot) return;
    const pos = sampleValidMushroomPos(idx);
    slot.x = pos.x;
    slot.y = pos.y;
    slot.z = pos.z;
    slot.group.position.set(pos.x, pos.y, pos.z);
  };

  // =========================================================
  // INK PROJECTILE & GOLDEN DOG-HEAD PAINT BOMB POOL
  // =========================================================
  const projGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const projMatA = new THREE.MeshStandardMaterial({
    color: PAINT_TEAM_A_HEX,
    emissive: PAINT_TEAM_A_HEX,
    emissiveIntensity: 0.4,
    roughness: 0.22,
  });
  const projMatB = new THREE.MeshStandardMaterial({
    color: PAINT_TEAM_B_HEX,
    emissive: PAINT_TEAM_B_HEX,
    emissiveIntensity: 0.4,
    roughness: 0.22,
  });
  const projectiles: InkProjectile[] = [];
  for (let i = 0; i < 42; i++) {
    const holder = new THREE.Group();
    const blob = new THREE.Mesh(projGeo, projMatA);
    holder.add(blob);
    holder.visible = false;
    arenaGroup.add(holder);
    projectiles.push({
      mesh: holder,
      coreMatTarget: projMatA,
      active: false,
      isBomb: false,
      team: 1,
      ownerIndex: 0,
      radius: 1.2,
      vel: new THREE.Vector3(),
      life: 0,
    });
  }

  const bombProjectiles: InkProjectile[] = [];
  for (let i = 0; i < 6; i++) {
    const { root, inkOrbMat } = createGoldenDogBombGroup();
    root.visible = false;
    arenaGroup.add(root);
    bombProjectiles.push({
      mesh: root,
      coreMatTarget: inkOrbMat,
      active: false,
      isBomb: true,
      team: 1,
      ownerIndex: 0,
      radius: 4.15,
      vel: new THREE.Vector3(),
      life: 0,
    });
  }

  const spawnInkBlob = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    team: 1 | 2,
    ownerIndex: number,
    splatRadius: number
  ) => {
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (p.active) continue;
      p.active = true;
      p.isBomb = false;
      p.team = team;
      p.ownerIndex = ownerIndex;
      p.radius = splatRadius;
      p.life = 1.25;
      p.vel.set(vx, vy, vz);
      const blobMesh = p.mesh.children[0] as THREE.Mesh;
      blobMesh.material = team === 1 ? projMatA : projMatB;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(splatRadius > 1.5 ? 1.35 : 0.92);
      p.mesh.visible = true;
      return;
    }
  };

  const spawnPaintBomb = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    team: 1 | 2,
    ownerIndex: number
  ) => {
    for (let i = 0; i < bombProjectiles.length; i++) {
      const b = bombProjectiles[i];
      if (b.active) continue;
      b.active = true;
      b.team = team;
      b.ownerIndex = ownerIndex;
      b.radius = 4.15;
      b.life = 2.1;
      b.vel.set(vx, vy, vz);
      b.coreMatTarget.color.set(team === 1 ? PAINT_TEAM_A_COLOR : PAINT_TEAM_B_COLOR);
      b.coreMatTarget.emissive.set(team === 1 ? PAINT_TEAM_A_COLOR : PAINT_TEAM_B_COLOR);
      b.mesh.position.set(x, y, z);
      b.mesh.scale.setScalar(1.05);
      b.mesh.visible = true;
      return;
    }
  };

  // =========================================================
  // PAINT GRID & REALISTIC ORGANIC SPLATTER CANVAS FUNCTIONS
  // =========================================================
  const drawCourtBase = (mapId: PaintMapId) => {
    if (mapId === 'salmon_run') {
      const baseGrad = paintCtx.createLinearGradient(0, 0, CANVAS_W, MAIN_CANVAS_H);
      baseGrad.addColorStop(0, '#475569');
      baseGrad.addColorStop(0.5, '#334155');
      baseGrad.addColorStop(1, '#475569');
      paintCtx.fillStyle = baseGrad;
      paintCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      for (let i = 0; i < 800; i++) {
        paintCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.16)';
        paintCtx.fillRect((i * 73) % CANVAS_W, (i * 131) % MAIN_CANVAS_H, 2, 2);
      }

      // Industrial concrete pier seams & hazard strips
      paintCtx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      paintCtx.lineWidth = 2;
      for (let x = 0; x <= CANVAS_W; x += 48) {
        paintCtx.beginPath();
        paintCtx.moveTo(x, 0);
        paintCtx.lineTo(x, MAIN_CANVAS_H);
        paintCtx.stroke();
      }
      for (let y = 0; y <= MAIN_CANVAS_H; y += 48) {
        paintCtx.beginPath();
        paintCtx.moveTo(0, y);
        paintCtx.lineTo(CANVAS_W, y);
        paintCtx.stroke();
      }

      paintCtx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      paintCtx.lineWidth = 5;
      paintCtx.strokeRect(10, 10, CANVAS_W - 20, MAIN_CANVAS_H - 20);
      paintCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      paintCtx.setLineDash([12, 10]);
      paintCtx.beginPath();
      paintCtx.moveTo(CANVAS_W / 2, 14);
      paintCtx.lineTo(CANVAS_W / 2, MAIN_CANVAS_H - 14);
      paintCtx.stroke();
      paintCtx.setLineDash([]);
    } else {
      const baseGrad = paintCtx.createLinearGradient(0, 0, CANVAS_W, MAIN_CANVAS_H);
      baseGrad.addColorStop(0, '#E2E8F0');
      baseGrad.addColorStop(0.5, '#CBD5E1');
      baseGrad.addColorStop(1, '#E2E8F0');
      paintCtx.fillStyle = baseGrad;
      paintCtx.fillRect(0, 0, CANVAS_W, MAIN_CANVAS_H);

      for (let i = 0; i < 650; i++) {
        paintCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(51,65,85,0.08)';
        paintCtx.fillRect((i * 73) % CANVAS_W, (i * 131) % MAIN_CANVAS_H, 2, 2);
      }

      paintCtx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
      paintCtx.lineWidth = 2;
      for (let x = 0; x <= CANVAS_W; x += 48) {
        paintCtx.beginPath();
        paintCtx.moveTo(x, 0);
        paintCtx.lineTo(x, MAIN_CANVAS_H);
        paintCtx.stroke();
      }
      for (let y = 0; y <= MAIN_CANVAS_H; y += 48) {
        paintCtx.beginPath();
        paintCtx.moveTo(0, y);
        paintCtx.lineTo(CANVAS_W, y);
        paintCtx.stroke();
      }

      paintCtx.fillStyle = 'rgba(6, 182, 212, 0.08)';
      paintCtx.fillRect(0, 0, 88, MAIN_CANVAS_H);
      paintCtx.fillStyle = 'rgba(236, 72, 153, 0.08)';
      paintCtx.fillRect(CANVAS_W - 88, 0, 88, MAIN_CANVAS_H);

      paintCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      paintCtx.lineWidth = 6;
      paintCtx.setLineDash([14, 10]);
      paintCtx.beginPath();
      paintCtx.moveTo(CANVAS_W / 2, 14);
      paintCtx.lineTo(CANVAS_W / 2, MAIN_CANVAS_H - 14);
      paintCtx.stroke();
      paintCtx.setLineDash([]);

      paintCtx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      paintCtx.lineWidth = 4;
      paintCtx.strokeRect(10, 10, CANVAS_W - 20, MAIN_CANVAS_H - 20);

      // Dedicated 2nd Floor Canvas Band (py ∈ [MAIN_CANVAS_H, CANVAS_H])
      paintCtx.fillStyle = '#E2E8F0';
      paintCtx.fillRect(0, MAIN_CANVAS_H, CANVAS_W, SECOND_CANVAS_H);
      paintCtx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      paintCtx.lineWidth = 4;
      paintCtx.strokeRect(8, MAIN_CANVAS_H + 8, CANVAS_W - 16, SECOND_CANVAS_H - 16);
      paintCtx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
      paintCtx.lineWidth = 2;
      paintCtx.beginPath();
      paintCtx.moveTo(CANVAS_W / 2, MAIN_CANVAS_H + 8);
      paintCtx.lineTo(CANVAS_W / 2, CANVAS_H - 8);
      paintCtx.stroke();
    }
  };

  const drawOrganicSplatter = (px: number, py: number, pr: number, team: 1 | 2, seed: number) => {
    const mainCol = team === 1 ? PAINT_TEAM_A_COLOR : PAINT_TEAM_B_COLOR;
    const lightCol = team === 1 ? PAINT_TEAM_A_LIGHT : PAINT_TEAM_B_LIGHT;
    const darkCol = team === 1 ? PAINT_TEAM_A_DARK : PAINT_TEAM_B_DARK;

    // 14-point organic jagged splatter silhouette
    const lobes = 14;
    paintCtx.save();
    paintCtx.beginPath();
    for (let i = 0; i < lobes; i++) {
      const ang = (i / lobes) * Math.PI * 2;
      const wobble = 0.78 + 0.34 * Math.abs(Math.sin(seed * 2.3 + i * 1.9));
      const r = pr * wobble;
      const vx = px + Math.cos(ang) * r;
      const vy = py + Math.sin(ang) * r;
      if (i === 0) paintCtx.moveTo(vx, vy);
      else {
        const prevAng = ((i - 0.5) / lobes) * Math.PI * 2;
        const midR = pr * (0.68 + 0.42 * Math.cos(seed * 1.7 + i * 2.7));
        paintCtx.quadraticCurveTo(
          px + Math.cos(prevAng) * midR,
          py + Math.sin(prevAng) * midR,
          vx,
          vy
        );
      }
    }
    paintCtx.closePath();

    // Subtle dark wet ink rim for crisp contrast
    paintCtx.lineWidth = Math.max(1.5, pr * 0.12);
    paintCtx.strokeStyle = darkCol;
    paintCtx.stroke();

    paintCtx.fillStyle = mainCol;
    paintCtx.fill();

    // Glossy inner specular ink highlights
    paintCtx.fillStyle = lightCol;
    paintCtx.beginPath();
    paintCtx.ellipse(px - pr * 0.24, py - pr * 0.24, pr * 0.34, pr * 0.2, -0.55, 0, Math.PI * 2);
    paintCtx.fill();

    // Satellite ink splash droplets around main splat
    for (let s = 0; s < 5; s++) {
      const ang = (seed * 3.1 + s * 1.37) % (Math.PI * 2);
      const dist = pr * (0.98 + (s % 3) * 0.24);
      const dr = Math.max(2.0, pr * (0.14 + (s % 2) * 0.1));
      paintCtx.fillStyle = s % 2 === 0 ? mainCol : lightCol;
      paintCtx.beginPath();
      paintCtx.arc(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, dr, 0, Math.PI * 2);
      paintCtx.fill();
    }
    paintCtx.restore();
  };

  const paintCircle = (
    worldX: number,
    worldZ: number,
    team: 1 | 2,
    radiusWorld: number,
    layerY = 0
  ) => {
    const onSecondFloorDeck =
      activeMapId === 'skate_peak' &&
      layerY >= 1.85 &&
      Math.abs(worldX - PAINT_ARENA_ORIGIN_X) <= SECOND_FLOOR_HALF_W + 0.5 &&
      Math.abs(worldZ) <= SECOND_FLOOR_HALF_D + 0.5;

    if (onSecondFloorDeck) {
      const minX = PAINT_ARENA_ORIGIN_X - SECOND_FLOOR_HALF_W;
      const spanX = SECOND_FLOOR_HALF_W * 2;
      const minZ = -SECOND_FLOOR_HALF_D;
      const spanZ = SECOND_FLOOR_HALF_D * 2;

      const uCenter = (worldX - minX) / spanX;
      const zCenter = (worldZ - minZ) / spanZ;
      const cellX = uCenter * GRID_W;
      const cellZ = MAIN_GRID_H + zCenter * SECOND_GRID_H;
      const radCellsX = (radiusWorld / spanX) * GRID_W;
      const radCellsZ = (radiusWorld / spanZ) * SECOND_GRID_H;

      const x0 = Math.max(0, Math.floor(cellX - radCellsX));
      const x1 = Math.min(GRID_W - 1, Math.ceil(cellX + radCellsX));
      const z0 = Math.max(MAIN_GRID_H, Math.floor(cellZ - radCellsZ));
      const z1 = Math.min(GRID_H - 1, Math.ceil(cellZ + radCellsZ));

      for (let gz = z0; gz <= z1; gz++) {
        const dz = (gz + 0.5 - cellZ) / radCellsZ;
        for (let gx = x0; gx <= x1; gx++) {
          const dx = (gx + 0.5 - cellX) / radCellsX;
          if (dx * dx + dz * dz <= 1.0) {
            const idx = gz * GRID_W + gx;
            const prev = ownershipGrid[idx];
            if (prev !== team) {
              if (prev === 1) teamACells--;
              else if (prev === 2) teamBCells--;
              ownershipGrid[idx] = team;
              if (team === 1) teamACells++;
              else teamBCells++;
            }
          }
        }
      }

      const px = THREE.MathUtils.clamp(uCenter, 0, 1) * CANVAS_W;
      const py = MAIN_CANVAS_H + THREE.MathUtils.clamp(zCenter, 0, 1) * SECOND_CANVAS_H;
      const pr = Math.max(5, (radiusWorld / spanX) * CANVAS_W);
      paintCtx.save();
      paintCtx.beginPath();
      paintCtx.rect(0, MAIN_CANVAS_H, CANVAS_W, SECOND_CANVAS_H);
      paintCtx.clip();
      drawOrganicSplatter(px, py, pr, team, worldX + worldZ * 3.1);
      paintCtx.restore();
      paintTexDirty = true;
      return;
    }

    const minX = PAINT_ARENA_ORIGIN_X - PAINT_ARENA_HALF_W;
    const minZ = -PAINT_ARENA_HALF_D;
    const spanX = PAINT_ARENA_HALF_W * 2;
    const spanZ = PAINT_ARENA_HALF_D * 2;

    const uCenter = (worldX - minX) / spanX;
    const vCenter = (worldZ - minZ) / spanZ;
    if (uCenter < -0.05 || uCenter > 1.05 || vCenter < -0.05 || vCenter > 1.05) return;

    const cellX = uCenter * GRID_W;
    const cellZ = vCenter * MAIN_GRID_H;
    const radCellsX = (radiusWorld / spanX) * GRID_W;
    const radCellsZ = (radiusWorld / spanZ) * MAIN_GRID_H;
    const x0 = Math.max(0, Math.floor(cellX - radCellsX));
    const x1 = Math.min(GRID_W - 1, Math.ceil(cellX + radCellsX));
    const z0 = Math.max(0, Math.floor(cellZ - radCellsZ));
    const z1 = Math.min(MAIN_GRID_H - 1, Math.ceil(cellZ + radCellsZ));

    for (let gz = z0; gz <= z1; gz++) {
      const dz = (gz + 0.5 - cellZ) / radCellsZ;
      for (let gx = x0; gx <= x1; gx++) {
        const dx = (gx + 0.5 - cellX) / radCellsX;
        if (dx * dx + dz * dz <= 1.0) {
          const idx = gz * GRID_W + gx;
          const prev = ownershipGrid[idx];
          if (prev !== team) {
            if (prev === 1) teamACells--;
            else if (prev === 2) teamBCells--;
            ownershipGrid[idx] = team;
            if (team === 1) teamACells++;
            else teamBCells++;
          }
        }
      }
    }

    const px = THREE.MathUtils.clamp(uCenter, 0, 1) * CANVAS_W;
    const py = THREE.MathUtils.clamp(vCenter, 0, 1) * MAIN_CANVAS_H;
    const pr = Math.max(4.5, (radiusWorld / spanX) * CANVAS_W);
    paintCtx.save();
    paintCtx.beginPath();
    paintCtx.rect(0, 0, CANVAS_W, MAIN_CANVAS_H);
    paintCtx.clip();
    drawOrganicSplatter(px, py, pr, team, worldX * 1.7 + worldZ * 2.9);
    paintCtx.restore();
    paintTexDirty = true;
  };

  const resetArenaPaint = (mapId: PaintMapId = activeMapId) => {
    activeMapId = mapId;
    skateGroup.visible = mapId === 'skate_peak';
    salmonGroup.visible = mapId === 'salmon_run';

    ownershipGrid.fill(0);
    teamACells = 0;
    teamBCells = 0;
    drawCourtBase(mapId);
    paintCircle(PAINT_ARENA_ORIGIN_X - 16.0, 0, 1, 2.7, 0);
    paintCircle(PAINT_ARENA_ORIGIN_X + 16.0, 0, 2, 2.7, 0);
    paintTex.needsUpdate = true;
    paintTexDirty = false;
    for (let i = 0; i < projectiles.length; i++) {
      projectiles[i].active = false;
      projectiles[i].mesh.visible = false;
    }
    for (let i = 0; i < bombProjectiles.length; i++) {
      bombProjectiles[i].active = false;
      bombProjectiles[i].mesh.visible = false;
    }
    respawnMushroom(0);
    respawnMushroom(1);
  };

  const setMap = (mapId: PaintMapId) => {
    if (activeMapId !== mapId) {
      resetArenaPaint(mapId);
    } else {
      skateGroup.visible = mapId === 'skate_peak';
      salmonGroup.visible = mapId === 'salmon_run';
    }
  };

  resetArenaPaint('skate_peak');

  const resolveCollision = (pos: THREE.Vector3, radius: number, footY: number) => {
    pos.x = THREE.MathUtils.clamp(
      pos.x,
      PAINT_ARENA_ORIGIN_X - PAINT_ARENA_HALF_W + radius,
      PAINT_ARENA_ORIGIN_X + PAINT_ARENA_HALF_W - radius
    );
    pos.z = THREE.MathUtils.clamp(
      pos.z,
      -PAINT_ARENA_HALF_D + radius,
      PAINT_ARENA_HALF_D - radius
    );

    const boxes = getActiveBoxes();
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b.solidFromGround || footY >= b.topY - 0.42) continue;

      if (activeMapId === 'salmon_run' && i === 0) {
        if (Math.abs(pos.z) <= 3.2) continue;
      }
      if (activeMapId === 'salmon_run' && i === 1) {
        if (pos.z >= -11.5 && pos.z <= -8.6) continue;
      }

      const closestX = THREE.MathUtils.clamp(pos.x, b.cx - b.halfW, b.cx + b.halfW);
      const closestZ = THREE.MathUtils.clamp(pos.z, b.cz - b.halfD, b.cz + b.halfD);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const penX = b.halfW + radius - Math.abs(pos.x - b.cx);
          const penZ = b.halfD + radius - Math.abs(pos.z - b.cz);
          if (penX < penZ) pos.x += pos.x >= b.cx ? penX : -penX;
          else pos.z += pos.z >= b.cz ? penZ : -penZ;
        }
      }
    }
  };

  const updateVisuals = (
    elapsed: number,
    dt: number
  ): {
    bombImpacts: { x: number; y: number; z: number; team: 1 | 2; ownerIdx: number }[];
    playerSplats: { x: number; z: number; radius: number; layerY: number; team: 1 | 2 }[];
  } => {
    const bombImpacts: { x: number; y: number; z: number; team: 1 | 2; ownerIdx: number }[] = [];
    const playerSplats: { x: number; z: number; radius: number; layerY: number; team: 1 | 2 }[] = [];

    for (let i = 0; i < mushrooms.length; i++) {
      const m = mushrooms[i];
      m.group.position.y = m.y + Math.sin(elapsed * 3.4 + m.phase) * 0.14;
      m.group.rotation.y = elapsed * 1.4 + m.phase;
      m.ring.scale.setScalar(0.92 + Math.sin(elapsed * 4.5 + m.phase) * 0.12);
    }

    for (let i = 0; i < tvRotors.length; i++) {
      tvRotors[i].rotation.y = elapsed * 24 * (i === 0 ? 1 : -1);
    }
    tvGroup.position.y = 6.7 + Math.sin(elapsed * 2.2) * 0.18;

    if (activeMapId === 'salmon_run') {
      for (let i = 0; i < buoys.length; i++) {
        const b = buoys[i];
        b.position.y = -0.34 + Math.sin(elapsed * 2.4 + (b.userData.phase as number)) * 0.12;
      }
    }

    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p.active) continue;
      p.life -= dt;
      p.vel.y -= 13.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      const floorY = getSupportY(p.mesh.position.x, p.mesh.position.z, p.mesh.position.y + 0.35);
      const outOfBounds =
        Math.abs(p.mesh.position.x - PAINT_ARENA_ORIGIN_X) > PAINT_ARENA_HALF_W ||
        Math.abs(p.mesh.position.z) > PAINT_ARENA_HALF_D;

      if (p.mesh.position.y <= floorY + 0.12 || p.life <= 0 || outOfBounds) {
        if (!outOfBounds) {
          paintCircle(p.mesh.position.x, p.mesh.position.z, p.team, p.radius, floorY);
          if (p.ownerIndex === 0) {
            playerSplats.push({
              x: p.mesh.position.x,
              z: p.mesh.position.z,
              radius: p.radius,
              layerY: floorY,
              team: p.team,
            });
          }
        }
        p.active = false;
        p.mesh.visible = false;
      }
    }

    for (let i = 0; i < bombProjectiles.length; i++) {
      const b = bombProjectiles[i];
      if (!b.active) continue;
      b.life -= dt;
      b.vel.y -= 14.5 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += dt * 7.5;
      b.mesh.rotation.y += dt * 5.2;

      const floorY = getSupportY(b.mesh.position.x, b.mesh.position.z, b.mesh.position.y + 0.35);
      const outOfBounds =
        Math.abs(b.mesh.position.x - PAINT_ARENA_ORIGIN_X) > PAINT_ARENA_HALF_W ||
        Math.abs(b.mesh.position.z) > PAINT_ARENA_HALF_D;

      if (b.mesh.position.y <= floorY + 0.18 || b.life <= 0 || outOfBounds) {
        const ix = THREE.MathUtils.clamp(b.mesh.position.x, PAINT_ARENA_ORIGIN_X - PAINT_ARENA_HALF_W + 0.5, PAINT_ARENA_ORIGIN_X + PAINT_ARENA_HALF_W - 0.5);
        const iz = THREE.MathUtils.clamp(b.mesh.position.z, -PAINT_ARENA_HALF_D + 0.5, PAINT_ARENA_HALF_D - 0.5);
        // Explosive multi-splash blast!
        paintCircle(ix, iz, b.team, b.radius, floorY);
        if (b.ownerIndex === 0) {
          playerSplats.push({ x: ix, z: iz, radius: b.radius, layerY: floorY, team: b.team });
        }
        for (let ring = 0; ring < 5; ring++) {
          const ang = (ring / 5) * Math.PI * 2 + 0.3;
          const rx = ix + Math.cos(ang) * 2.1;
          const rz = iz + Math.sin(ang) * 2.1;
          paintCircle(rx, rz, b.team, 1.55, floorY);
          if (b.ownerIndex === 0) {
            playerSplats.push({ x: rx, z: rz, radius: 1.55, layerY: floorY, team: b.team });
          }
        }
        bombImpacts.push({ x: ix, y: floorY, z: iz, team: b.team, ownerIdx: b.ownerIndex });
        b.active = false;
        b.mesh.visible = false;
      }
    }

    if (paintTexDirty && elapsed - lastFlushTime >= 0.04) {
      paintTex.needsUpdate = true;
      paintTexDirty = false;
      lastFlushTime = elapsed;
    }

    return { bombImpacts, playerSplats };
  };

  const getPercentages = () => {
    const activeTotal = activeMapId === 'skate_peak' ? TOTAL_CELLS : GRID_W * MAIN_GRID_H;
    const teamAPct = Math.min(100, Math.round((teamACells / activeTotal) * 1000) / 10);
    const teamBPct = Math.min(100, Math.round((teamBCells / activeTotal) * 1000) / 10);
    return { teamAPct, teamBPct };
  };

  const dispose = () => {
    disposableTextures.forEach((t) => t.dispose());
  };

  return {
    arenaGroup,
    mushrooms,
    respawnMushroom,
    getSupportY,
    resolveCollision,
    paintCircle,
    spawnInkBlob,
    spawnPaintBomb,
    setMap,
    getActiveMap: () => activeMapId,
    drawSpliptoonTv,
    updateVisuals,
    resetArenaPaint,
    getPercentages,
    dispose,
  };
}
