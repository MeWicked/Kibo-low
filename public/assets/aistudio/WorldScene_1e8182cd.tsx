import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ParkourHudState,
  ParkourQuestion,
  ParkStationId,
  PetCustomization,
  PetReaction,
  QuizArenaHudState,
  QuizArenaPhase,
} from '../types/game';
import { QUIZ_ARENA_QUESTIONS, QuizArenaQuestion } from '../data/quizArenaQuestions';
import { drawParkourQuestion } from '../data/parkourQuestions';
import { FootstepSurface, soundEngine } from '../utils/soundEffects';
import { applyKiboCustomization, createKiboPet, KiboRig, updateKiboAnimation } from './createKiboPet';
import {
  buildParkourArena,
  PARKOUR_ORIGIN_X,
  PARKOUR_START_Z,
} from './buildParkourArena';
import {
  createBarkNormalTexture,
  createBarkTexture,
  createBoulderNormalTexture,
  createBoulderRockTexture,
  createCheckeredTexture,
  createFoliageNormalTexture,
  createFoliageTexture,
  createGrassTuftTexture,
  createGroundBumpTexture,
  createGroundNormalTexture,
  createGroundRoughnessTexture,
  createGroundTexture,
  createPlazaNormalTexture,
  createPlazaTexture,
  createPolkaStarTexture,
  createSoftShadowTexture,
  createStoneNormalTexture,
  createStoneTexture,
  createStripedTexture,
  createTrampolineTexture,
  createWatermelonTexture,
  createWaterNormalTexture,
  createWaterTexture,
  createWoodNormalTexture,
  createWoodTexture,
} from './proceduralTextures';

export interface WorldSceneProps {
  customization: PetCustomization;
  reaction: PetReaction;
  reactionTrigger: number;
  calmMotion: boolean;
  joystickInputRef: React.MutableRefObject<{ x: number; y: number }>;
  jumpTriggerRef: React.MutableRefObject<boolean>;
  sprintRef: React.MutableRefObject<boolean>;
  emoteTriggerRef: React.MutableRefObject<'emote' | 'emote67' | 'dance' | 'happy' | null>;
  mineBlastLaunchRef: React.MutableRefObject<boolean>;
  swingToggleRef: React.MutableRefObject<boolean>;
  arenaCommandRef: React.MutableRefObject<'enter' | 'start' | 'retry' | 'exit' | null>;
  parkourCommandRef: React.MutableRefObject<
    { type: 'enter' | 'exit' | 'restart' } | { type: 'answer'; optionIndex: number } | null
  >;
  onSelectStation: (station: ParkStationId) => void;
  onPetTap: () => void;
  onCollectWorldStar: () => void;
  onCollectWorldGem: () => void;
  onTrampolineGem: () => void;
  onNearbyStationChange: (station: ParkStationId | null) => void;
  onSwingStateChange: (info: { near: boolean; riding: boolean }) => void;
  onQuizArenaStateChange: (state: QuizArenaHudState) => void;
  onCompleteQuizArena: (stars: number, gems: number, score: number) => void;
  onQuizVoicePrompt?: (text: string) => void;
  onParkourStateChange: (state: ParkourHudState) => void;
  onCompleteParkour: (stars: number, gems: number) => void;
  onParkourVoicePrompt?: (text: string) => void;
}

interface StationDef {
  id: ParkStationId;
  x: number;
  z: number;
  color: number;
}

const STATIONS: StationDef[] = [
  { id: 'studio', x: -11.5, z: -15.5, color: 0xf59e0b },
  { id: 'planets', x: 11.5, z: -15.5, color: 0x8b5cf6 },
  { id: 'math', x: -17.5, z: -5.0, color: 0x0ea5e9 },
  { id: 'english', x: 16.0, z: -10.0, color: 0x22c55e },
  { id: 'accessibility', x: -17.5, z: 7.5, color: 0x6366f1 },
  { id: 'body', x: 16.0, z: 10.0, color: 0xf43f5e },
  { id: 'customize', x: -11.0, z: 16.5, color: 0xec4899 },
  { id: 'shop', x: 0, z: 18.2, color: 0x06b6d4 },
  { id: 'daily', x: 11.0, z: 16.5, color: 0xfbbf24 },
  { id: 'cafe', x: -5.5, z: 11.5, color: 0xfb923c },
  // Extra East Minigame Zone
  { id: 'minesweeper', x: 34.5, z: 0, color: 0xef4444 },
  // North Mystical Quiz Cave Portal
  { id: 'quizcave', x: 0, z: -22.2, color: 0xa855f7 },
  // West Neon Parkour 35 Portal
  { id: 'parkour', x: -22.2, z: 0, color: 0xf43f5e },
];

const MAIN_PARK_RADIUS = 22.4;
const EAST_ZONE_MIN_X = 18.5;
const EAST_ZONE_MAX_X = 41.6;
const EAST_ZONE_HALF_Z = 10.2;

// Special Quiz Cave Stadium Bounds (far North realm centered at Z = -139)
const ARENA_MIN_X = -7.45;
const ARENA_MAX_X = 7.45;
const ARENA_MIN_Z = -145.7;
const ARENA_MAX_Z = -124.2;
const ARENA_CHALLENGE_MAX_Z = -130.8;

// Parkour 35 Realm Bounds (far West realm centered at X = -160)
const PARKOUR_MIN_X = -168.5;
const PARKOUR_MAX_X = -151.5;
const PARKOUR_MIN_Z = -205.0;
const PARKOUR_MAX_Z = 9.0;

function isPointWalkable(
  x: number,
  z: number,
  realm: 'park' | 'quizCave' | 'parkour' = 'park',
  quizLocked = false
): boolean {
  if (realm === 'quizCave') {
    const maxZ = quizLocked ? ARENA_CHALLENGE_MAX_Z : ARENA_MAX_Z;
    return x >= ARENA_MIN_X && x <= ARENA_MAX_X && z >= ARENA_MIN_Z && z <= maxZ;
  }
  if (realm === 'parkour') {
    return x >= PARKOUR_MIN_X && x <= PARKOUR_MAX_X && z >= PARKOUR_MIN_Z && z <= PARKOUR_MAX_Z;
  }
  if (Math.hypot(x, z) <= MAIN_PARK_RADIUS) return true;
  if (Math.abs(x) <= 2.3 && z <= -19.5 && z >= -24.2) return true;
  if (Math.abs(z) <= 2.3 && x <= -19.5 && x >= -24.2) return true;
  return x >= EAST_ZONE_MIN_X && x <= EAST_ZONE_MAX_X && Math.abs(z) <= EAST_ZONE_HALF_Z;
}

function clampToParkBounds(
  x: number,
  z: number,
  margin = 0,
  realm: 'park' | 'quizCave' | 'parkour' = 'park',
  quizLocked = false
): { x: number; z: number; clamped: boolean } {
  if (realm === 'quizCave') {
    const minX = ARENA_MIN_X + margin;
    const maxX = ARENA_MAX_X - margin;
    const minZ = ARENA_MIN_Z + margin;
    const maxZ = (quizLocked ? ARENA_CHALLENGE_MAX_Z : ARENA_MAX_Z) - margin;
    const rx = Math.max(minX, Math.min(maxX, x));
    const rz = Math.max(minZ, Math.min(maxZ, z));
    return { x: rx, z: rz, clamped: rx !== x || rz !== z };
  }
  if (realm === 'parkour') {
    const minX = PARKOUR_MIN_X + margin;
    const maxX = PARKOUR_MAX_X - margin;
    const minZ = PARKOUR_MIN_Z + margin;
    const maxZ = PARKOUR_MAX_Z - margin;
    const rx = Math.max(minX, Math.min(maxX, x));
    const rz = Math.max(minZ, Math.min(maxZ, z));
    return { x: rx, z: rz, clamped: rx !== x || rz !== z };
  }

  const maxR = MAIN_PARK_RADIUS - margin;
  const minX = EAST_ZONE_MIN_X;
  const maxX = EAST_ZONE_MAX_X - margin;
  const maxZ = EAST_ZONE_HALF_Z - margin;
  const r = Math.hypot(x, z);
  const inCircle = r <= maxR;
  const inEast = x >= minX && x <= maxX && Math.abs(z) <= maxZ;
  const inCaveMouth = Math.abs(x) <= 2.1 - margin * 0.5 && z <= -19.0 && z >= -23.8 + margin;
  const inParkourMouth = Math.abs(z) <= 2.1 - margin * 0.5 && x <= -19.0 && x >= -23.8 + margin;
  if (inCircle || inEast || inCaveMouth || inParkourMouth) {
    return { x, z, clamped: false };
  }

  const invR = r > 0.0001 ? maxR / r : 0;
  const cx = r > 0.0001 ? x * invR : maxR;
  const cz = r > 0.0001 ? z * invR : 0;
  const dCircleSq = (x - cx) * (x - cx) + (z - cz) * (z - cz);

  const rx = Math.max(minX, Math.min(maxX, x));
  const rz = Math.max(-maxZ, Math.min(maxZ, z));
  const dRectSq = (x - rx) * (x - rx) + (z - rz) * (z - rz);

  if (dRectSq < dCircleSq) {
    return { x: rx, z: rz, clamped: true };
  }
  return { x: cx, z: cz, clamped: true };
}

const _targetPos = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _swingWorldPos = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();

function createArtPaintingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  // Sky
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(0, 0, 256, 130);
  // Sun
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(52, 46, 22, 0, Math.PI * 2);
  ctx.fill();
  // Rainbow
  const rb = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6'];
  rb.forEach((col, i) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(140, 128, 72 - i * 7, Math.PI, 0);
    ctx.stroke();
  });
  // Green hills
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(80, 185, 95, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(195, 190, 95, Math.PI, 0);
  ctx.fill();
  // Cute flowers
  ['#F472B6', '#FBBF24', '#FB7185'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(46 + i * 74, 158, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBookPageTexture(text: string, bg: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 192);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 144, 176);
  ctx.fillStyle = accent;
  ctx.font = '900 44px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 74);
  ctx.fillStyle = '#334155';
  ctx.fillRect(28, 118, 104, 10);
  ctx.fillRect(38, 140, 84, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIpadScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 192);
  grad.addColorStop(0, '#38BDF8');
  grad.addColorStop(1, '#818CF8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);
  // Friendly icon grid (no cluttered text)
  const cards = [
    { x: 24, y: 24, col: '#FDE047', emoji: '🖐️' },
    { x: 136, y: 24, col: '#F472B6', emoji: '🔊' },
    { x: 24, y: 104, col: '#4ADE80', emoji: '👁️' },
    { x: 136, y: 104, col: '#FB923C', emoji: '📱' },
  ];
  cards.forEach((card) => {
    ctx.fillStyle = card.col;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, 96, 64, 14);
    ctx.fill();
    ctx.font = '34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.emoji, card.x + 48, card.y + 34);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlockFaceTexture(symbol: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = fg;
  ctx.font = '900 68px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMineTileTexture(symbol: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 96, 96);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 90, 90);
  if (symbol) {
    ctx.fillStyle = fg;
    ctx.font = '900 54px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 48, 50);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a 3-plane crossed, gently curved grass tuft BufferGeometry (zero spikes!).
 * Each vertical ribbon bends outward organically near the top so tufts look soft & lush.
 */
function createCurvedGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const planes = 3;
  const segsY = 3;
  const width = 0.78;
  const height = 0.56;

  let vOffset = 0;
  for (let p = 0; p < planes; p++) {
    const angle = (p / planes) * Math.PI;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    for (let iy = 0; iy <= segsY; iy++) {
      const t = iy / segsY;
      const y = t * height;
      // Gentle organic outward droop so blades never look like rigid vertical spikes
      const curveZ = t * t * 0.11;
      for (let ix = 0; ix <= 1; ix++) {
        const u = ix;
        const localX = (ix - 0.5) * width;
        const wx = localX * cosA - curveZ * sinA;
        const wz = localX * sinA + curveZ * cosA;
        positions.push(wx, y, wz);
        normals.push(-sinA * 0.4, 0.88, cosA * 0.4);
        uvs.push(u, t);
      }
    }

    for (let iy = 0; iy < segsY; iy++) {
      const r0 = vOffset + iy * 2;
      const r1 = r0 + 2;
      indices.push(r0, r0 + 1, r1, r0 + 1, r1 + 1, r1);
    }
    vOffset += (segsY + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a cute 5-petal cupped 3D flower blossom BufferGeometry (replaces inverted cones).
 */
function createFlowerBlossomGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  // Center vertex slightly dipped for cupped petal look
  positions.push(0, 0.02, 0);
  normals.push(0, 1, 0);

  const petals = 5;
  let idx = 1;
  for (let i = 0; i < petals; i++) {
    const baseAngle = (i / petals) * Math.PI * 2;
    const aL = baseAngle - 0.34;
    const aM = baseAngle;
    const aR = baseAngle + 0.34;

    const rInner = 0.14;
    const rTip = 0.24;

    const pL = [Math.cos(aL) * rInner, 0.06, Math.sin(aL) * rInner];
    const pM = [Math.cos(aM) * rTip, 0.085, Math.sin(aM) * rTip];
    const pR = [Math.cos(aR) * rInner, 0.06, Math.sin(aR) * rInner];

    positions.push(...pL, ...pM, ...pR);
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);

    indices.push(0, idx, idx + 1);
    indices.push(0, idx + 1, idx + 2);
    idx += 3;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSunMoteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(254, 249, 195, 1)');
  grad.addColorStop(0.45, 'rgba(253, 224, 71, 0.55)');
  grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an organic, craggy sculpted boulder BufferGeometry (replaces boxy cubes & flat pucks).
 */
function createSculptedBoulderGeometry(
  radius: number,
  seed: number,
  topFlatten = 1.0
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const ridge1 = Math.sin(nx * 3.7 + seed) * Math.cos(nz * 3.3 - seed * 0.7);
    const ridge2 = Math.sin((ny * 4.5 + nx * 2.4) + seed * 1.3);
    const disp = 1 + ridge1 * 0.22 + ridge2 * 0.14;
    let wy = y * disp;
    if (wy > 0) wy *= topFlatten;
    // Firm flat underside so rocks sit naturally in soil
    if (wy < -radius * 0.35) wy = -radius * 0.35 + (wy + radius * 0.35) * 0.2;
    pos.setXYZ(i, x * disp, wy, z * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth beveled rounded-rectangle ExtrudeGeometry centered at origin.
 */
function createRoundedExtrudeGeometry(
  width: number,
  height: number,
  depth: number,
  cornerRadius = 0.08,
  bevelSize = 0.03
): THREE.BufferGeometry {
  const hw = Math.max(0.02, width / 2 - bevelSize);
  const hh = Math.max(0.02, height / 2 - bevelSize);
  const r = Math.min(cornerRadius, hw * 0.85, hh * 0.85);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

/**
 * Kidney-shaped wooden artist palette geometry.
 */
function createArtistPaletteGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.62, 0.46, 0.2, Math.PI * 1.85, false, 0);
  s.quadraticCurveTo(0.24, -0.1, 0.56, 0.09);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

/**
 * Flared woven picnic basket geometry via LatheGeometry.
 */
function createWovenBasketGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.34, 0.22),
    new THREE.Vector2(0.36, 0.4),
    new THREE.Vector2(0.31, 0.44),
    new THREE.Vector2(0, 0.42),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

export const WorldScene: React.FC<WorldSceneProps> = ({
  customization,
  reaction,
  reactionTrigger,
  calmMotion,
  joystickInputRef,
  jumpTriggerRef,
  sprintRef,
  emoteTriggerRef,
  mineBlastLaunchRef,
  swingToggleRef,
  arenaCommandRef,
  parkourCommandRef,
  onSelectStation,
  onPetTap,
  onCollectWorldStar,
  onCollectWorldGem,
  onTrampolineGem,
  onNearbyStationChange,
  onSwingStateChange,
  onQuizArenaStateChange,
  onCompleteQuizArena,
  onQuizVoicePrompt,
  onParkourStateChange,
  onCompleteParkour,
  onParkourVoicePrompt,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<KiboRig | null>(null);
  const clonesRef = useRef<KiboRig[]>([]);
  const themeUpdateRef = useRef<((theme: PetCustomization['worldTheme']) => void) | null>(null);

  const callbacksRef = useRef({
    onSelectStation,
    onPetTap,
    onCollectWorldStar,
    onCollectWorldGem,
    onTrampolineGem,
    onNearbyStationChange,
    onSwingStateChange,
    onQuizArenaStateChange,
    onCompleteQuizArena,
    onQuizVoicePrompt,
    onParkourStateChange,
    onCompleteParkour,
    onParkourVoicePrompt,
  });
  callbacksRef.current = {
    onSelectStation,
    onPetTap,
    onCollectWorldStar,
    onCollectWorldGem,
    onTrampolineGem,
    onNearbyStationChange,
    onSwingStateChange,
    onQuizArenaStateChange,
    onCompleteQuizArena,
    onQuizVoicePrompt,
    onParkourStateChange,
    onCompleteParkour,
    onParkourVoicePrompt,
  };

  const stateRef = useRef({
    reaction,
    reactionTimer: 0,
    calmMotion,
  });

  useEffect(() => {
    stateRef.current.calmMotion = calmMotion;
  }, [calmMotion]);

  useEffect(() => {
    if (reaction !== 'idle') {
      stateRef.current.reaction = reaction;
      stateRef.current.reactionTimer = 2.0;
    }
  }, [reaction, reactionTrigger]);

  useEffect(() => {
    if (rigRef.current) {
      applyKiboCustomization(rigRef.current, customization);
    }
    clonesRef.current.forEach((clone) => {
      applyKiboCustomization(clone, customization);
    });
    if (themeUpdateRef.current) {
      themeUpdateRef.current(customization.worldTheme);
    }
  }, [customization]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x93c5fd);
    // Gentle distant bright fog so far hills stay bright and never turn dark
    scene.fog = new THREE.Fog(0xbae6fd, 54, 148);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 420);
    camera.position.set(0, 8, 13.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.58;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x86efac, 0.52);
    scene.add(hemi);

    // Sun direction aligned consistently with visible skySunGroup so ALL shadows point in one coherent direction
    const SUN_OFFSET_X = 30;
    const SUN_OFFSET_Y = 36;
    const SUN_OFFSET_Z = -28;

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.28);
    sunLight.position.set(SUN_OFFSET_X, SUN_OFFSET_Y, SUN_OFFSET_Z);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.camera.left = -26;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 26;
    sunLight.shadow.camera.bottom = -26;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 115;
    sunLight.shadow.radius = 2.4;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.38);
    rimLight.position.set(-18, 14, 20);
    scene.add(rimLight);

    // Bright Sky Dome + Twinkling 360° Sky Stars + Radiant Sun + Shooting Star Comet
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x0284c7) },
      bottomColor: { value: new THREE.Color(0xdbeafe) },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(210, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vLocalPos;
          void main() {
            vLocalPos = position;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 bottomColor;
          varying vec3 vLocalPos;
          void main() {
            float h = normalize(vLocalPos).y;
            gl_FragColor = vec4(mix(bottomColor, topColor, smoothstep(-0.05, 0.65, h)), 1.0);
          }
        `,
      })
    );
    scene.add(skyDome);

    // 380 Sparkling Stars all around the sky dome!
    const skyStarCount = 380;
    const skyStarGeo = new THREE.OctahedronGeometry(0.45, 0);
    const skyStarMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const skyStarsMesh = new THREE.InstancedMesh(skyStarGeo, skyStarMat, skyStarCount);
    const starDummy = new THREE.Object3D();
    const starCol = new THREE.Color();
    const skyStarPalette = ['#FEF08A', '#FFFFFF', '#BAE6FD', '#FDE68A', '#FBCFE8'];
    for (let i = 0; i < skyStarCount; i++) {
      // Fibonacci sphere upper hemisphere distribution so stars surround the entire 360 sky evenly
      const t = (i + 0.5) / skyStarCount;
      const yNorm = 0.08 + t * 0.9; // always above horizon
      const radHoriz = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = i * 2.3999632;
      const r = 92 + (i % 5) * 6;
      starDummy.position.set(
        Math.cos(theta) * radHoriz * r,
        yNorm * r,
        Math.sin(theta) * radHoriz * r
      );
      const s = 0.55 + (i % 4) * 0.35;
      starDummy.scale.set(s, s * 1.4, s);
      starDummy.rotation.set(i * 0.5, i * 0.9, 0);
      starDummy.updateMatrix();
      skyStarsMesh.setMatrixAt(i, starDummy.matrix);
      starCol.set(skyStarPalette[i % skyStarPalette.length]);
      skyStarsMesh.setColorAt(i, starCol);
    }
    skyStarsMesh.computeBoundingSphere();
    scene.add(skyStarsMesh);

    // Radiant Sun with rotating rays high in the sky along the exact directional shadow vector
    const skySunGroup = new THREE.Group();
    skySunGroup.position.set(52, 62, -48);
    const skySunCore = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, 22, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    skySunGroup.add(skySunCore);
    const skySunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.32, depthWrite: false })
    );
    skySunGroup.add(skySunHalo);
    const skySunRays = new THREE.Group();
    const rayGeo = new THREE.ConeGeometry(0.9, 3.2, 6);
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0);
      ray.rotation.z = a - Math.PI / 2;
      skySunRays.add(ray);
    }
    skySunGroup.add(skySunRays);
    scene.add(skySunGroup);

    // Shooting Star Comet gliding across the sky
    const cometGroup = new THREE.Group();
    const cometHead = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    cometGroup.add(cometHead);
    const cometTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 4.5, 8),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.6 })
    );
    cometTail.rotation.z = Math.PI / 2;
    cometTail.position.x = -2.4;
    cometGroup.add(cometTail);
    scene.add(cometGroup);

    // Track all Park-only scene children so entering Quiz Cave hides 100% of Park hills/mountains/trees cleanly
    const parkWorldGroup = new THREE.Group();
    const parkStartChildCount = scene.children.length;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Extended World Ground with 1024px painterly texture + normal map + bump + roughness map
    let groundTex = createGroundTexture(customization.worldTheme, maxAniso);
    let groundBumpTex = createGroundBumpTexture(customization.worldTheme, maxAniso);
    let groundNormalTex = createGroundNormalTexture(customization.worldTheme, maxAniso);
    let groundRoughTex = createGroundRoughnessTexture(customization.worldTheme, maxAniso);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      normalMap: groundNormalTex,
      normalScale: new THREE.Vector2(0.85, 0.85),
      bumpMap: groundBumpTex,
      bumpScale: 0.05,
      roughnessMap: groundRoughTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Visual-fit height-aware obstacle colliders (walk collides, jumping passes over or lands on top!)
    type ParkCollider =
      | {
          kind: 'circle';
          x: number;
          z: number;
          radius: number;
          topY: number;
          standable?: boolean;
        }
      | {
          kind: 'box';
          x: number;
          z: number;
          halfW: number;
          halfD: number;
          rotY: number;
          topY: number;
          standable?: boolean;
        };
    const colliders: ParkCollider[] = [];
    const pushLocalBoxCollider = (
      gx: number,
      gz: number,
      rotY: number,
      lx: number,
      lz: number,
      halfW: number,
      halfD: number,
      topY: number,
      standable = true
    ) => {
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      colliders.push({
        kind: 'box',
        x: gx + lx * c + lz * s,
        z: gz - lx * s + lz * c,
        halfW,
        halfD,
        rotY,
        topY,
        standable,
      });
    };
    const disposableTextures: THREE.Texture[] = [];

    const softShadowTex = createSoftShadowTexture();
    const plazaTex = createPlazaTexture(maxAniso);
    const plazaNormalTex = createPlazaNormalTexture(maxAniso);
    const stoneTex = createStoneTexture('#e2e8f0', '#94a3b8', 2, 1, maxAniso);
    const stoneNormalTex = createStoneNormalTexture(2, 1, maxAniso);
    const boulderRockTex = createBoulderRockTexture(maxAniso);
    const boulderNormalTex = createBoulderNormalTexture(maxAniso);
    const cobbleTex = createStoneTexture('#ffffff', '#cbd5e1', 1, 1, maxAniso);
    const cobbleNormalTex = createStoneNormalTexture(1, 1, maxAniso);
    const windmillBrickTex = createStoneTexture('#fef3c7', '#d97706', 3, 4, maxAniso);
    const windmillBrickNormalTex = createStoneNormalTexture(3, 4, maxAniso);
    const woodTex = createWoodTexture('#b45309', '#78350f', 1, 1, maxAniso);
    const woodNormalTex = createWoodNormalTexture(1, 1, maxAniso);
    const barkTex = createBarkTexture(maxAniso);
    const barkNormalTex = createBarkNormalTexture(maxAniso);
    const foliageDeepTex = createFoliageTexture('#15803d', '#22c55e', maxAniso);
    const foliageMidTex = createFoliageTexture('#22c55e', '#86efac', maxAniso);
    const foliageBrightTex = createFoliageTexture('#4ade80', '#bbf7d0', maxAniso);
    const foliageNormalTex = createFoliageNormalTexture(maxAniso);
    const grassTuftTex = createGrassTuftTexture(maxAniso);
    const waterTex = createWaterTexture(maxAniso);
    const waterNormalTex = createWaterNormalTexture(maxAniso);
    const trampTex = createTrampolineTexture(maxAniso);
    const ginghamTex = createCheckeredTexture('#fb7185', '#ffffff', 8, maxAniso);
    const melonTex = createWatermelonTexture(maxAniso);
    const stripedCanopyTex = createStripedTexture(['#f43f5e', '#ffffff', '#38bdf8', '#fde047'], 12, maxAniso);
    const giftTex = createPolkaStarTexture('#ec4899', '#fde047', maxAniso);
    const ballTexRed = createStripedTexture(['#f43f5e', '#fde047', '#f43f5e', '#ffffff'], 8, maxAniso);
    const ballTexBlue = createStripedTexture(['#38bdf8', '#ffffff', '#0284c7', '#bae6fd'], 8, maxAniso);
    const sunMoteTex = createSunMoteTexture();
    disposableTextures.push(
      softShadowTex,
      plazaTex,
      plazaNormalTex,
      stoneTex,
      stoneNormalTex,
      boulderRockTex,
      boulderNormalTex,
      cobbleTex,
      cobbleNormalTex,
      windmillBrickTex,
      windmillBrickNormalTex,
      woodTex,
      woodNormalTex,
      barkTex,
      barkNormalTex,
      foliageDeepTex,
      foliageMidTex,
      foliageBrightTex,
      foliageNormalTex,
      grassTuftTex,
      waterTex,
      waterNormalTex,
      trampTex,
      ginghamTex,
      melonTex,
      stripedCanopyTex,
      giftTex,
      ballTexRed,
      ballTexBlue,
      sunMoteTex
    );

    const addContactShadow = (x: number, z: number, size: number, opacity = 0.58, y = 0.025) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({
          map: softShadowTex,
          transparent: true,
          opacity,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    };

    // Rolling Colorful Textured Distant Hills + Outer Horizon Mountains (Shared Materials!)
    const hillColors = [0x4ade80, 0x34d399, 0x86efac, 0x6ee7b7];
    const sharedHillMats = hillColors.map(
      (col) =>
        new THREE.MeshStandardMaterial({
          map: foliageMidTex,
          normalMap: foliageNormalTex,
          normalScale: new THREE.Vector2(0.4, 0.4),
          color: col,
          roughness: 0.88,
        })
    );
    const sharedPeakMats = [
      new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.92 }),
    ];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = 66 + (i % 3) * 14;
      const rad = 16 + (i % 4) * 4;
      const hm = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        sharedHillMats[i % sharedHillMats.length]
      );
      hm.scale.set(1.35, 0.42 + (i % 3) * 0.12, 1.15);
      hm.position.set(Math.cos(ang) * dist, -0.4, Math.sin(ang) * dist);
      hm.rotation.y = ang;
      hm.receiveShadow = true;
      scene.add(hm);
    }
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.16;
      const dist = 102 + (i % 2) * 12;
      const rad = 24 + (i % 3) * 5;
      const peak = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        sharedPeakMats[i % 2]
      );
      peak.scale.set(1.5, 0.55 + (i % 3) * 0.15, 1.2);
      peak.position.set(Math.cos(ang) * dist, -0.6, Math.sin(ang) * dist);
      peak.rotation.y = ang;
      scene.add(peak);
    }

    // Soft Pastel Rainbow High in the Distant Sky
    const rainbowGroup = new THREE.Group();
    rainbowGroup.position.set(-12, 5, -72);
    rainbowGroup.rotation.y = 0.25;
    const rbColors = [0xfca5a5, 0xfdba74, 0xfde047, 0x86efac, 0x7dd3fc, 0xc4b5fd];
    rbColors.forEach((col, i) => {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(34 - i * 0.85, 0.36, 10, 56, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.48, depthWrite: false })
      );
      rainbowGroup.add(arc);
    });
    scene.add(rainbowGroup);

    // Fluffy White Clouds in the Sky
    const clouds: { group: THREE.Group; baseAngle: number; dist: number; speed: number; y: number }[] = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const cloudGeo = new THREE.SphereGeometry(1.5, 10, 8);
    for (let i = 0; i < 10; i++) {
      const cg = new THREE.Group();
      for (let b = 0; b < 4; b++) {
        const puff = new THREE.Mesh(cloudGeo, cloudMat);
        const s = 0.92 + (b % 2) * 0.32;
        puff.scale.setScalar(s);
        puff.position.set((b - 1.5) * 1.25, b === 1 || b === 2 ? 0.45 : 0, (b % 2) * 0.4);
        cg.add(puff);
      }
      const ang = (i / 10) * Math.PI * 2;
      const dist = 34 + (i % 3) * 14;
      const y = 17 + (i % 3) * 2.5;
      cg.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
      scene.add(cg);
      clouds.push({ group: cg, baseAngle: ang, dist, speed: 0.015 + (i % 3) * 0.006, y });
    }

    // Open Park Perimeter Borders + Gateway Arch to Extra East Minigame Zone (InstancedMesh!)
    const fenceMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      normalMap: woodNormalTex,
      normalScale: new THREE.Vector2(0.3, 0.3),
      color: 0xffffff,
      roughness: 0.48,
    });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 });
    const postGeo = new THREE.BoxGeometry(0.24, 0.95, 0.16);
    const postTipGeo = new THREE.ConeGeometry(0.16, 0.25, 4);

    const fenceSpots: { x: number; z: number; rotY: number }[] = [];
    // Open Main Park Arc (leaving wide East Gateway |z| < 5.0 at x > 0 AND North Cave Mouth |x| < 3.4 at z < 0 open!)
    for (let i = 0; i < 52; i++) {
      const ang = (i / 52) * Math.PI * 2;
      const fx = Math.cos(ang) * 23.6;
      const fz = Math.sin(ang) * 23.6;
      if (fx > 0 && Math.abs(fz) < 5.0) continue;
      if (fz < 0 && Math.abs(fx) < 3.4) continue;
      fenceSpots.push({ x: fx, z: fz, rotY: -ang });
    }
    // Extra East Zone North & South Borders (x = 24..42.4, z = +-11.2)
    for (let x = 24.4; x <= 42.4; x += 2.6) {
      fenceSpots.push({ x, z: -11.2, rotY: Math.PI / 2 });
      fenceSpots.push({ x, z: 11.2, rotY: Math.PI / 2 });
    }
    // Extra East Zone Back Border (x = 42.6, z = -9..9)
    for (let z = -8.8; z <= 8.8; z += 2.9) {
      fenceSpots.push({ x: 42.6, z, rotY: 0 });
    }

    const fencePostsInst = new THREE.InstancedMesh(postGeo, fenceMat, fenceSpots.length);
    const fenceTipsInst = new THREE.InstancedMesh(postTipGeo, railMat, fenceSpots.length);
    fencePostsInst.castShadow = true;
    fencePostsInst.receiveShadow = true;
    const fPostDummy = new THREE.Object3D();
    fenceSpots.forEach((fs, idx) => {
      fPostDummy.position.set(fs.x, 0.48, fs.z);
      fPostDummy.rotation.set(0, fs.rotY, 0);
      fPostDummy.scale.setScalar(1);
      fPostDummy.updateMatrix();
      fencePostsInst.setMatrixAt(idx, fPostDummy.matrix);

      fPostDummy.position.set(fs.x, 1.07, fs.z);
      fPostDummy.rotation.set(0, fs.rotY + Math.PI / 4, 0);
      fPostDummy.updateMatrix();
      fenceTipsInst.setMatrixAt(idx, fPostDummy.matrix);
    });
    fencePostsInst.computeBoundingSphere();
    fenceTipsInst.computeBoundingSphere();
    scene.add(fencePostsInst);
    scene.add(fenceTipsInst);

    // Open Segmented Wooden Rails (Skipping East Gateway and North Quiz Cave Entrance)
    const eastGapAngle = Math.asin(5.0 / 23.6);
    const northGapHalfAngle = Math.asin(3.4 / 23.6);
    const northRightEnd = Math.PI * 1.5 - northGapHalfAngle;
    const northLeftStart = Math.PI * 1.5 + northGapHalfAngle;
    [0.34, 0.74].forEach((ry) => {
      const railSeg1 = new THREE.Mesh(
        new THREE.TorusGeometry(23.6, 0.06, 8, 52, northRightEnd - eastGapAngle),
        fenceMat
      );
      railSeg1.rotation.x = Math.PI / 2;
      railSeg1.rotation.z = eastGapAngle;
      railSeg1.position.y = ry;
      railSeg1.receiveShadow = true;
      scene.add(railSeg1);

      const railSeg2 = new THREE.Mesh(
        new THREE.TorusGeometry(23.6, 0.06, 8, 28, Math.PI * 2 - eastGapAngle - northLeftStart),
        fenceMat
      );
      railSeg2.rotation.x = Math.PI / 2;
      railSeg2.rotation.z = northLeftStart;
      railSeg2.position.y = ry;
      railSeg2.receiveShadow = true;
      scene.add(railSeg2);

      // North & South East-Zone rails
      for (const rz of [-11.2, 11.2]) {
        const sRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 19.6, 8), fenceMat);
        sRail.rotation.z = Math.PI / 2;
        sRail.position.set(32.8, ry, rz);
        scene.add(sRail);
      }
      // Far East rail
      const eRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 22.4, 8), fenceMat);
      eRail.rotation.x = Math.PI / 2;
      eRail.position.set(42.6, ry, 0);
      scene.add(eRail);
    });

    // Scenic East Gateway Welcome Archway into the Extra Minigame Zone!
    const archStoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      normalMap: stoneNormalTex,
      color: 0xfef3c7,
      roughness: 0.45,
    });
    for (const gz of [-4.7, 4.7]) {
      colliders.push({ kind: 'circle', x: 23.4, z: gz, radius: 0.48, topY: 3.6 });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 3.2, 12), archStoneMat);
      pillar.position.set(23.4, 1.6, gz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      scene.add(pillar);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), railMat);
      cap.position.set(23.4, 3.35, gz);
      scene.add(cap);
    }
    const archBeam = new THREE.Mesh(
      new THREE.TorusGeometry(4.7, 0.22, 10, 28, Math.PI),
      new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.28, clearcoat: 0.5 })
    );
    archBeam.position.set(23.4, 3.1, 0);
    archBeam.rotation.y = Math.PI / 2;
    archBeam.castShadow = true;
    scene.add(archBeam);
    const archStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
    );
    archStar.position.set(23.4, 7.9, 0);
    scene.add(archStar);

    // Central Plaza & Magical Water Fountain
    const plazaMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      normalMap: plazaNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0xfef9c3,
      roughness: 0.64,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.08, 36), plazaMat);
    plaza.position.y = 0.04;
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Fountain centerpiece at (0, 0, -1.6) — standable stone rim + solid central pillar
    const fountain = new THREE.Group();
    fountain.position.set(0, 0, -1.6);
    colliders.push({ kind: 'circle', x: 0, z: -1.6, radius: 1.65, topY: 0.44, standable: true });
    colliders.push({ kind: 'circle', x: 0, z: -1.6, radius: 0.46, topY: 1.85, standable: false });
    addContactShadow(0, -1.6, 4.1, 0.52, 0.085);
    const fRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.22, 12, 28),
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        normalMap: stoneNormalTex,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xf8fafc,
        roughness: 0.44,
      })
    );
    fRim.rotation.x = Math.PI / 2;
    fRim.position.y = 0.26;
    fRim.castShadow = true;
    fRim.receiveShadow = true;
    fountain.add(fRim);
    const waterMaterial = new THREE.MeshPhysicalMaterial({
      map: waterTex,
      normalMap: waterNormalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0x7dd3fc,
      roughness: 0.08,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const fWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 0.24, 24),
      waterMaterial
    );
    fWater.position.y = 0.16;
    fWater.receiveShadow = true;
    fountain.add(fWater);
    const fPillarPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.46, 0.04),
      new THREE.Vector2(0.32, 0.25),
      new THREE.Vector2(0.24, 0.65),
      new THREE.Vector2(0.68, 0.88),
      new THREE.Vector2(0.72, 1.02),
      new THREE.Vector2(0.2, 1.08),
      new THREE.Vector2(0.14, 1.38),
      new THREE.Vector2(0, 1.42),
    ];
    const fPillar = new THREE.Mesh(
      new THREE.LatheGeometry(fPillarPts, 20),
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        normalMap: stoneNormalTex,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xe2e8f0,
        roughness: 0.36,
      })
    );
    fPillar.castShadow = true;
    fPillar.receiveShadow = true;
    fountain.add(fPillar);
    const fTopStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.5,
      })
    );
    fTopStar.position.y = 1.72;
    fTopStar.castShadow = true;
    fountain.add(fTopStar);

    // Sculpted stone boulders tucked around fountain base
    const boulderMat = new THREE.MeshStandardMaterial({
      map: boulderRockTex,
      normalMap: boulderNormalTex,
      normalScale: new THREE.Vector2(0.95, 0.95),
      color: 0xcbd5e1,
      roughness: 0.82,
    });
    const mossyBoulderMat = new THREE.MeshStandardMaterial({
      map: boulderRockTex,
      normalMap: boulderNormalTex,
      normalScale: new THREE.Vector2(0.95, 0.95),
      color: 0xa7f3d0,
      roughness: 0.78,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const bGeo = createSculptedBoulderGeometry(0.28 + (i % 2) * 0.1, i * 2.1, 0.72);
      const bm = new THREE.Mesh(bGeo, i % 3 === 0 ? mossyBoulderMat : boulderMat);
      bm.position.set(Math.cos(a) * 1.65, 0.16, Math.sin(a) * 1.65);
      bm.rotation.y = i * 1.2;
      bm.castShadow = true;
      bm.receiveShadow = true;
      fountain.add(bm);
    }
    scene.add(fountain);

    // Realistic Translucent Parabolic Water Fountain Arcs + Foam Ripples + Fine Mist Spray
    const arcCanvas = document.createElement('canvas');
    arcCanvas.width = 128;
    arcCanvas.height = 32;
    const arcCtx = arcCanvas.getContext('2d')!;
    const arcGrad = arcCtx.createLinearGradient(0, 0, 128, 0);
    arcGrad.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
    arcGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)');
    arcGrad.addColorStop(0.55, 'rgba(125, 211, 252, 0.55)');
    arcGrad.addColorStop(0.8, 'rgba(255, 255, 255, 0.88)');
    arcGrad.addColorStop(1, 'rgba(224, 242, 254, 0.35)');
    arcCtx.fillStyle = arcGrad;
    arcCtx.fillRect(0, 0, 128, 32);
    const waterArcTex = new THREE.CanvasTexture(arcCanvas);
    waterArcTex.colorSpace = THREE.SRGBColorSpace;
    waterArcTex.wrapS = THREE.RepeatWrapping;
    waterArcTex.repeat.set(3, 1);
    disposableTextures.push(waterArcTex);

    const waterJetMat = new THREE.MeshPhysicalMaterial({
      map: waterArcTex,
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.78,
      roughness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(a) * 0.24, 1.32, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.74, 1.82, Math.sin(a) * 0.74),
        new THREE.Vector3(Math.cos(a) * 1.15, 0.22, Math.sin(a) * 1.15)
      );
      const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.036, 7, false), waterJetMat);
      fountain.add(jet);
    }
    const crownJet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.14, 0.42, 10, 1, true),
      waterJetMat
    );
    crownJet.position.y = 1.48;
    fountain.add(crownJet);

    const fountainFoamMat = new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fountainFoamRings: { mesh: THREE.Mesh; phase: number }[] = [];
    for (let r = 0; r < 2; r++) {
      const fr = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.02, 28), fountainFoamMat.clone());
      fr.rotation.x = -Math.PI / 2;
      fr.position.y = 0.23;
      fountain.add(fr);
      fountainFoamRings.push({ mesh: fr, phase: r * 0.5 });
    }

    const fountainMistDrops: { mesh: THREE.Mesh; phase: number; angle: number }[] = [];
    const mistGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    for (let i = 0; i < 16; i++) {
      const dm = new THREE.Mesh(mistGeo, mistMat);
      fountain.add(dm);
      fountainMistDrops.push({ mesh: dm, phase: (i / 16) * Math.PI * 2, angle: (i / 16) * Math.PI * 2 });
    }

    // Sculpted Organic Stepping Stones along Paths (Shared Materials!)
    const stepStoneGeos = [
      createSculptedBoulderGeometry(0.48, 1.1, 0.22),
      createSculptedBoulderGeometry(0.44, 3.7, 0.24),
      createSculptedBoulderGeometry(0.5, 6.2, 0.2),
    ];
    const stoneColors = [0xfef08a, 0xbae6fd, 0xfbcfe8, 0xbbf7d0];
    const sharedStepStoneMats = stoneColors.map(
      (col) =>
        new THREE.MeshStandardMaterial({
          map: boulderRockTex,
          normalMap: boulderNormalTex,
          normalScale: new THREE.Vector2(0.7, 0.7),
          color: col,
          roughness: 0.72,
        })
    );
    const stoneFootstepZones: { x: number; z: number; r: number }[] = [];
    STATIONS.forEach((st, sIdx) => {
      if (st.id === 'minesweeper' || st.id === 'quizcave' || st.id === 'parkour') return;
      const steps = 7;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const sx = st.x * t;
        const sz = st.z * t;
        const sm = new THREE.Mesh(
          stepStoneGeos[(i + sIdx) % stepStoneGeos.length],
          sharedStepStoneMats[(i + sIdx) % sharedStepStoneMats.length]
        );
        sm.position.set(sx, 0.02, sz);
        sm.rotation.y = (i * 1.7 + sIdx) % (Math.PI * 2);
        sm.scale.set(1.05, 0.75, 0.92);
        sm.receiveShadow = true;
        scene.add(sm);
        stoneFootstepZones.push({ x: sx, z: sz, r: 0.72 });
      }
    });
    // Bridge Stepping Stones from Central Plaza -> East Archway -> Minesweeper Arena
    for (let i = 0; i < 12; i++) {
      const sx = 6.5 + i * 2.25;
      const sz = Math.sin(i * 0.7) * 0.45;
      const sm = new THREE.Mesh(
        stepStoneGeos[i % stepStoneGeos.length],
        sharedStepStoneMats[i % sharedStepStoneMats.length]
      );
      sm.position.set(sx, 0.02, sz);
      sm.rotation.y = i * 0.9;
      sm.scale.set(1.15, 0.75, 1.0);
      sm.receiveShadow = true;
      scene.add(sm);
      stoneFootstepZones.push({ x: sx, z: sz, r: 0.78 });
    }
    // Adventure Stepping Stones leading straight North from Fountain -> Mystical Quiz Cave
    for (let i = 0; i < 8; i++) {
      const sz = -4.8 - i * 2.2;
      const sx = Math.sin(i * 0.8) * 0.42;
      const sm = new THREE.Mesh(
        stepStoneGeos[(i + 1) % stepStoneGeos.length],
        sharedStepStoneMats[(i + 2) % sharedStepStoneMats.length]
      );
      sm.position.set(sx, 0.02, sz);
      sm.rotation.y = i * 0.75;
      sm.scale.set(1.2, 0.75, 1.05);
      sm.receiveShadow = true;
      scene.add(sm);
      stoneFootstepZones.push({ x: sx, z: sz, r: 0.82 });
    }

    // Craggy Multi-Boulder Rock Formations across Main Park & Extra East Zone!
    const rockOutcrops = [
      { x: -12.5, z: -2.0, scale: 1.15, inside: true },
      { x: 12.2, z: -2.2, scale: 1.1, inside: true },
      { x: -14.8, z: 12.6, scale: 1.3, inside: true },
      { x: 14.8, z: 13.0, scale: 1.3, inside: true },
      { x: -16.5, z: -13.2, scale: 1.4, inside: true },
      { x: 16.5, z: -14.0, scale: 1.35, inside: true },
      { x: 39.2, z: 6.8, scale: 1.25, inside: true },
      { x: 39.2, z: -7.2, scale: 1.2, inside: true },
      { x: -25.0, z: -18.0, scale: 2.1, inside: false },
      { x: 25.5, z: 18.5, scale: 2.1, inside: false },
    ];
    rockOutcrops.forEach((ro, idx) => {
      const rg = new THREE.Group();
      rg.position.set(ro.x, 0, ro.z);
      addContactShadow(ro.x, ro.z, 3.2 * ro.scale, 0.6);
      if (ro.inside) {
        colliders.push({
          kind: 'circle',
          x: ro.x,
          z: ro.z,
          radius: 0.88 * ro.scale,
          topY: 0.96 * ro.scale,
          standable: true,
        });
      }

      const mainRock = new THREE.Mesh(
        createSculptedBoulderGeometry(0.95 * ro.scale, idx * 4.3 + 1.2, 1.25),
        boulderMat
      );
      mainRock.scale.set(1.05, 1.35, 0.95);
      mainRock.position.set(0, 0.58 * ro.scale, 0);
      mainRock.rotation.y = idx * 0.9;
      mainRock.castShadow = ro.inside;
      mainRock.receiveShadow = true;
      rg.add(mainRock);

      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2 + idx;
        const rad = (0.45 + (c % 2) * 0.18) * ro.scale;
        const subRock = new THREE.Mesh(
          createSculptedBoulderGeometry(rad, idx * 7.1 + c * 2.3, 0.95),
          c === 1 ? mossyBoulderMat : boulderMat
        );
        subRock.position.set(
          Math.cos(ca) * 0.72 * ro.scale,
          rad * 0.45,
          Math.sin(ca) * 0.72 * ro.scale
        );
        subRock.rotation.set(c * 0.2, ca, 0);
        subRock.castShadow = ro.inside;
        subRock.receiveShadow = true;
        rg.add(subRock);
      }

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18 * ro.scale, 0),
        new THREE.MeshPhysicalMaterial({
          color: idx % 2 === 0 ? 0x38bdf8 : 0xa78bfa,
          emissive: idx % 2 === 0 ? 0x0284c7 : 0x7c3aed,
          emissiveIntensity: 0.35,
          roughness: 0.15,
          clearcoat: 1.0,
        })
      );
      crystal.position.set(0.28 * ro.scale, 1.18 * ro.scale, 0.2 * ro.scale);
      crystal.rotation.z = -0.35;
      rg.add(crystal);

      scene.add(rg);
    });

    // Bouncy Park Trampoline at (0, 0, 6.8)
    const trampoline = new THREE.Group();
    trampoline.position.set(0, 0, 6.8);
    addContactShadow(0, 6.8, 3.6, 0.62);
    const trampFrame = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.18, 12, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.15 })
    );
    trampFrame.rotation.x = Math.PI / 2;
    trampFrame.position.y = 0.24;
    trampFrame.castShadow = true;
    trampFrame.receiveShadow = true;
    trampoline.add(trampFrame);
    const trampPad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.28, 1.28, 0.14, 24),
      new THREE.MeshStandardMaterial({ map: trampTex, roughness: 0.45 })
    );
    trampPad.position.y = 0.2;
    trampPad.receiveShadow = true;
    trampoline.add(trampPad);
    scene.add(trampoline);

    // Spinning Rainbow Windmill Tower at (-5.5, 0, -9.5) — SOLID COLLIDER + NORMAL-MAPPED BRICK/WOOD!
    const windmill = new THREE.Group();
    windmill.position.set(-5.5, 0, -9.5);
    colliders.push({ kind: 'circle', x: -5.5, z: -9.5, radius: 0.95, topY: 4.4 });
    addContactShadow(-5.5, -9.5, 3.1, 0.65);
    const wmBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.98, 0.45, 14),
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        normalMap: stoneNormalTex,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xcbd5e1,
        roughness: 0.72,
      })
    );
    wmBase.position.y = 0.22;
    wmBase.castShadow = true;
    wmBase.receiveShadow = true;
    windmill.add(wmBase);
    const wmTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.8, 3.2, 14),
      new THREE.MeshStandardMaterial({
        map: windmillBrickTex,
        normalMap: windmillBrickNormalTex,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughness: 0.6,
      })
    );
    wmTower.position.y = 1.9;
    wmTower.castShadow = true;
    wmTower.receiveShadow = true;
    windmill.add(wmTower);
    // Sculpted arched wooden door + golden doorknob + round porthole window on Windmill
    const wmDoorFrame = new THREE.Mesh(
      createRoundedExtrudeGeometry(0.56, 0.92, 0.2, 0.22, 0.03),
      new THREE.MeshStandardMaterial({
        map: woodTex,
        normalMap: woodNormalTex,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.72,
      })
    );
    wmDoorFrame.position.set(0, 0.72, 0.72);
    wmDoorFrame.castShadow = true;
    windmill.add(wmDoorFrame);
    const wmKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
    );
    wmKnob.position.set(0.16, 0.68, 0.84);
    windmill.add(wmKnob);
    const wmWindowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.045, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
    );
    wmWindowRing.position.set(0, 2.05, 0.66);
    windmill.add(wmWindowRing);
    const wmWindowGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.35 })
    );
    wmWindowGlass.position.set(0, 2.05, 0.67);
    windmill.add(wmWindowGlass);

    // Sculpted base boulders around Windmill
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      const b = new THREE.Mesh(createSculptedBoulderGeometry(0.32, i * 3.1, 0.8), boulderMat);
      b.position.set(Math.cos(a) * 1.0, 0.14, Math.sin(a) * 1.0);
      b.castShadow = true;
      windmill.add(b);
    }

    const wmRoof = new THREE.Mesh(
      new THREE.ConeGeometry(0.78, 1.0, 18),
      new THREE.MeshPhysicalMaterial({
        map: stripedCanopyTex,
        color: 0xf43f5e,
        roughness: 0.32,
        clearcoat: 0.5,
      })
    );
    wmRoof.position.y = 3.92;
    wmRoof.castShadow = true;
    windmill.add(wmRoof);
    const wmBlades = new THREE.Group();
    wmBlades.position.set(0, 3.1, 0.6);
    const bladeColors = [0x38bdf8, 0xfbbf24, 0x34d399, 0xf472b6];
    const bladeGeo = createRoundedExtrudeGeometry(0.4, 1.58, 0.08, 0.14, 0.02);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 1.7, 8),
        new THREE.MeshStandardMaterial({ map: woodTex, color: 0xfef3c7, roughness: 0.5 })
      );
      spar.position.y = 0.85;
      arm.add(spar);
      const blade = new THREE.Mesh(
        bladeGeo,
        new THREE.MeshStandardMaterial({
          map: woodTex,
          normalMap: woodNormalTex,
          color: bladeColors[i],
          roughness: 0.34,
        })
      );
      blade.position.set(0.12, 0.92, 0.02);
      blade.castShadow = true;
      arm.add(blade);
      wmBlades.add(arm);
    }
    const wmHub = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.4 })
    );
    wmHub.castShadow = true;
    wmBlades.add(wmHub);
    windmill.add(wmBlades);
    scene.add(windmill);

    // Park Playground Attraction 1: Spinning Colorful Carousel (Merry-Go-Round) at (6.8, 0, 10.2)
    const carousel = new THREE.Group();
    carousel.position.set(6.8, 0, 10.2);
    colliders.push({ kind: 'circle', x: 6.8, z: 10.2, radius: 1.48, topY: 0.24, standable: true });
    colliders.push({ kind: 'circle', x: 6.8, z: 10.2, radius: 0.24, topY: 3.0 });
    addContactShadow(6.8, 10.2, 3.8, 0.62);
    const carBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.55, 0.2, 24),
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        normalMap: plazaNormalTex,
        color: 0xf472b6,
        roughness: 0.38,
      })
    );
    carBase.position.y = 0.12;
    carBase.castShadow = true;
    carBase.receiveShadow = true;
    carousel.add(carBase);
    const carPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 2.3, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.72, roughness: 0.22 })
    );
    carPole.position.y = 1.25;
    carPole.castShadow = true;
    carousel.add(carPole);
    const carTop = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 0.75, 12),
      new THREE.MeshPhysicalMaterial({ map: stripedCanopyTex, roughness: 0.32, clearcoat: 0.5 })
    );
    carTop.position.y = 2.65;
    carTop.castShadow = true;
    carousel.add(carTop);
    const seatColors = [0xfef08a, 0x4ade80, 0xfb7185, 0xa78bfa];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 1.9, 8),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, metalness: 0.65, roughness: 0.2 })
      );
      rod.position.set(Math.cos(a) * 1.05, 1.2, Math.sin(a) * 1.05);
      rod.castShadow = true;
      carousel.add(rod);
      const seat = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 10),
        new THREE.MeshPhysicalMaterial({ color: seatColors[i], roughness: 0.24, clearcoat: 0.65 })
      );
      seat.scale.set(1.2, 0.65, 1.2);
      seat.position.set(Math.cos(a) * 1.05, 0.65, Math.sin(a) * 1.05);
      seat.castShadow = true;
      carousel.add(seat);
    }
    scene.add(carousel);

    // Park Playground Attraction 2: Sculpted Playhouse Rainbow Slide at (-11.0, 0, 10.5)
    const slideGroup = new THREE.Group();
    slideGroup.position.set(-11.0, 0, 10.5);
    slideGroup.rotation.y = 0.45;
    pushLocalBoxCollider(-11.0, 10.5, 0.45, 0, -0.5, 0.62, 0.62, 2.8, false);
    pushLocalBoxCollider(-11.0, 10.5, 0.45, 0, 0.75, 0.52, 0.96, 0.88, true);
    addContactShadow(-11.0, 10.5, 3.5, 0.62);
    const slideTowerMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      normalMap: woodNormalTex,
      color: 0x7dd3fc,
      roughness: 0.42,
    });
    const slidePlatform = new THREE.Mesh(
      createRoundedExtrudeGeometry(1.22, 0.2, 1.22, 0.2, 0.04),
      slideTowerMat
    );
    slidePlatform.position.set(0, 1.35, -0.5);
    slidePlatform.castShadow = true;
    slidePlatform.receiveShadow = true;
    slideGroup.add(slidePlatform);
    // Four sturdy rounded corner posts + colorful peaked playhouse roof
    [
      [-0.48, -0.98],
      [0.48, -0.98],
      [-0.48, -0.02],
      [0.48, -0.02],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 10), slideTowerMat);
      post.position.set(px, 1.18, pz);
      post.castShadow = true;
      slideGroup.add(post);
    });
    const slideRoof = new THREE.Mesh(
      new THREE.ConeGeometry(0.98, 0.72, 4),
      new THREE.MeshPhysicalMaterial({ map: stripedCanopyTex, roughness: 0.3, clearcoat: 0.45 })
    );
    slideRoof.rotation.y = Math.PI / 4;
    slideRoof.position.set(0, 2.68, -0.5);
    slideRoof.castShadow = true;
    slideGroup.add(slideRoof);
    // Ladder rungs on the back
    for (let r = 0; r < 4; r++) {
      const rung = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 })
      );
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0.32 + r * 0.28, -1.04);
      slideGroup.add(rung);
    }
    const chuteMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    });
    const chute = new THREE.Mesh(
      createRoundedExtrudeGeometry(0.88, 0.14, 2.25, 0.16, 0.03),
      chuteMat
    );
    chute.position.set(0, 0.74, 0.75);
    chute.rotation.x = 0.56;
    chute.castShadow = true;
    chute.receiveShadow = true;
    slideGroup.add(chute);
    // Safety side rails along the slide chute
    for (const sx of [-0.46, 0.46]) {
      const rail = new THREE.Mesh(
        createRoundedExtrudeGeometry(0.1, 0.24, 2.22, 0.05, 0.02),
        new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.22, clearcoat: 0.6 })
      );
      rail.position.set(sx, 0.84, 0.75);
      rail.rotation.x = 0.56;
      rail.castShadow = true;
      slideGroup.add(rail);
    }
    scene.add(slideGroup);

    // Park Attraction 3: Duck Pond with Sculpted Boulder Shoreline & Ducklings at (6.2, 0, -9.2)
    const pondGroup = new THREE.Group();
    pondGroup.position.set(6.2, 0, -9.2);
    colliders.push({ kind: 'circle', x: 6.2, z: -9.2, radius: 1.9, topY: 0.34, standable: true });
    addContactShadow(6.2, -9.2, 4.6, 0.5);
    const pondRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.2, 10, 32),
      boulderMat
    );
    pondRim.rotation.x = Math.PI / 2;
    pondRim.position.y = 0.08;
    pondRim.receiveShadow = true;
    pondGroup.add(pondRim);
    // Natural ring of craggy river boulders around the pond edge
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.15;
      const rad = 0.26 + (i % 3) * 0.12;
      const rock = new THREE.Mesh(
        createSculptedBoulderGeometry(rad, i * 2.7, 0.75),
        i % 4 === 0 ? mossyBoulderMat : boulderMat
      );
      rock.position.set(Math.cos(a) * 1.92, rad * 0.45, Math.sin(a) * 1.92);
      rock.rotation.y = i * 1.4;
      rock.castShadow = true;
      rock.receiveShadow = true;
      pondGroup.add(rock);
    }
    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.8, 0.12, 24),
      waterMaterial
    );
    pondWater.position.y = 0.08;
    pondWater.receiveShadow = true;
    pondGroup.add(pondWater);
    // Lilypads
    const lilyMat = new THREE.MeshStandardMaterial({
      map: foliageMidTex,
      normalMap: foliageNormalTex,
      color: 0x4ade80,
      roughness: 0.52,
    });
    [
      [-0.7, 0.5],
      [0.8, -0.4],
      [-0.2, -0.9],
    ].forEach(([lx, lz]) => {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14), lilyMat);
      lp.position.set(lx, 0.15, lz);
      lp.receiveShadow = true;
      pondGroup.add(lp);
    });
    // Cute Yellow Ducklings
    const ducks: { group: THREE.Group; angleOffset: number }[] = [];
    const duckBodyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const duckBeakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    for (let i = 0; i < 2; i++) {
      const dg = new THREE.Group();
      const db = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), duckBodyMat);
      db.scale.set(1, 0.8, 1.25);
      db.castShadow = true;
      dg.add(db);
      const dh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), duckBodyMat);
      dh.position.set(0, 0.18, 0.14);
      dh.castShadow = true;
      dg.add(dh);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), duckBeakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.17, 0.3);
      dg.add(beak);
      pondGroup.add(dg);
      ducks.push({ group: dg, angleOffset: i * Math.PI });
    }
    scene.add(pondGroup);

    // Sculpted Slatted Park Benches with Curved Armrests (including Extra East Zone Bench!)
    const benchSpots = [
      { x: 5.0, z: 0.5, rot: -0.9 },
      { x: -5.0, z: 0.5, rot: 0.9 },
      { x: 0, z: 10.6, rot: Math.PI },
      { x: 29.8, z: -7.8, rot: 0.15 },
    ];
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      normalMap: woodNormalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.68,
    });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 });
    const benchSlatGeo = createRoundedExtrudeGeometry(1.42, 0.07, 0.2, 0.03, 0.015);
    benchSpots.forEach((bs) => {
      const bench = new THREE.Group();
      bench.position.set(bs.x, 0, bs.z);
      bench.rotation.y = bs.rot;
      // Tight visual-fit OBB colliders for seat and backrest (jumpable & standable!)
      pushLocalBoxCollider(bs.x, bs.z, bs.rot, 0, 0.02, 0.72, 0.22, 0.47, true);
      pushLocalBoxCollider(bs.x, bs.z, bs.rot, 0, -0.22, 0.72, 0.07, 0.88, true);
      addContactShadow(bs.x, bs.z, 1.85, 0.58);
      for (const sz of [-0.13, 0.13]) {
        const slat = new THREE.Mesh(benchSlatGeo, woodMat);
        slat.position.set(0, 0.42, sz);
        slat.castShadow = true;
        slat.receiveShadow = true;
        bench.add(slat);
      }
      for (const sy of [0.62, 0.83]) {
        const backSlat = new THREE.Mesh(benchSlatGeo, woodMat);
        backSlat.position.set(0, sy, -0.22);
        backSlat.rotation.x = Math.PI / 2 - 0.14;
        backSlat.castShadow = true;
        backSlat.receiveShadow = true;
        bench.add(backSlat);
      }
      for (const sx of [-0.58, 0.58]) {
        const postF = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.44, 8), legMat);
        postF.position.set(sx, 0.22, 0.18);
        postF.castShadow = true;
        bench.add(postF);
        const postB = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.9, 8), legMat);
        postB.position.set(sx, 0.45, -0.22);
        postB.castShadow = true;
        bench.add(postB);
        const armrest = new THREE.Mesh(
          new THREE.TorusGeometry(0.2, 0.035, 8, 14, Math.PI),
          legMat
        );
        armrest.rotation.y = Math.PI / 2;
        armrest.position.set(sx, 0.48, -0.02);
        bench.add(armrest);
      }
      scene.add(bench);
    });

    // Warm Glowing Park Lantern Posts around Central Plaza & Extra East Zone
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.35 });
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    [
      [-4.4, -4.0],
      [4.4, -4.0],
      [-4.6, 4.2],
      [4.6, 4.2],
      [28.5, 4.8],
    ].forEach(([lx, lz]) => {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      colliders.push({ kind: 'circle', x: lx, z: lz, radius: 0.22, topY: 2.8 });
      addContactShadow(lx, lz, 1.15, 0.52);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 12), lampMat);
      base.position.y = 0.15;
      base.castShadow = true;
      lamp.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.25, 12), lampMat);
      pole.position.y = 1.25;
      pole.castShadow = true;
      lamp.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), lampBulbMat);
      bulb.position.y = 2.45;
      lamp.add(bulb);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 12), lampMat);
      cap.position.y = 2.72;
      cap.castShadow = true;
      lamp.add(cap);
      scene.add(lamp);
    });

    // Park Attraction 4: Sculpted Woven Picnic Blanket Spot at (-11.2, 0, 1.5)
    const picnicGroup = new THREE.Group();
    picnicGroup.position.set(-11.2, 0, 1.5);
    // Blanket is walkable; only the basket & watermelon have tight jumpable colliders
    colliders.push({ kind: 'circle', x: -11.55, z: 1.3, radius: 0.32, topY: 0.52, standable: true });
    colliders.push({ kind: 'circle', x: -10.75, z: 1.72, radius: 0.24, topY: 0.44, standable: true });
    addContactShadow(-11.2, 1.5, 2.5, 0.45);
    const blanket = new THREE.Mesh(
      createRoundedExtrudeGeometry(2.15, 0.06, 1.85, 0.24, 0.02),
      new THREE.MeshStandardMaterial({ map: ginghamTex, roughness: 0.82 })
    );
    blanket.position.y = 0.03;
    blanket.receiveShadow = true;
    picnicGroup.add(blanket);
    const basket = new THREE.Mesh(
      createWovenBasketGeometry(),
      new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNormalTex, color: 0xf59e0b, roughness: 0.72 })
    );
    basket.position.set(-0.35, 0.05, -0.2);
    basket.castShadow = true;
    basket.receiveShadow = true;
    picnicGroup.add(basket);
    const basketHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 8, 18, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
    );
    basketHandle.position.set(-0.35, 0.44, -0.2);
    picnicGroup.add(basketHandle);
    const watermelon = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 14, 12),
      new THREE.MeshStandardMaterial({ map: melonTex, roughness: 0.42 })
    );
    watermelon.position.set(0.45, 0.26, 0.22);
    watermelon.castShadow = true;
    picnicGroup.add(watermelon);
    scene.add(picnicGroup);

    // Park Attraction 5: Sculpted Rocking Seesaw (Subibaja) at (10.2, 0, 3.8)
    const seesawGroup = new THREE.Group();
    seesawGroup.position.set(10.2, 0, 3.8);
    seesawGroup.rotation.y = -0.35;
    pushLocalBoxCollider(10.2, 3.8, -0.35, 0, 0, 1.32, 0.25, 0.72, true);
    colliders.push({ kind: 'circle', x: 10.2, z: 3.8, radius: 0.36, topY: 0.65, standable: true });
    addContactShadow(10.2, 3.8, 3.0, 0.56);
    const seesawFulcrum = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.65, 14),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
    );
    seesawFulcrum.position.y = 0.32;
    seesawFulcrum.castShadow = true;
    seesawFulcrum.receiveShadow = true;
    seesawGroup.add(seesawFulcrum);
    const seesawPlank = new THREE.Group();
    seesawPlank.position.y = 0.65;
    const plankBar = new THREE.Mesh(
      createRoundedExtrudeGeometry(2.65, 0.14, 0.46, 0.18, 0.03),
      new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNormalTex, color: 0xfde047, roughness: 0.38 })
    );
    plankBar.castShadow = true;
    plankBar.receiveShadow = true;
    seesawPlank.add(plankBar);
    [-1.05, 1.05].forEach((sx, i) => {
      const seat = new THREE.Mesh(
        createRoundedExtrudeGeometry(0.48, 0.13, 0.5, 0.16, 0.03),
        new THREE.MeshPhysicalMaterial({ color: i === 0 ? 0xf43f5e : 0x22c55e, roughness: 0.28, clearcoat: 0.55 })
      );
      seat.position.set(sx, 0.11, 0);
      seat.castShadow = true;
      seesawPlank.add(seat);
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.032, 8, 14, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      handle.position.set(sx * 0.72, 0.22, 0);
      seesawPlank.add(handle);
    });
    seesawGroup.add(seesawPlank);
    scene.add(seesawGroup);

    // Park Attraction 5B: Interactive 3D Swing Set (Columpio) at (-6.4, 0, 5.2)!
    const swingGroup = new THREE.Group();
    swingGroup.position.set(-6.4, 0, 5.2);
    swingGroup.rotation.y = 0.42;
    addContactShadow(-6.4, 5.2, 3.8, 0.52);
    // Collide only with the left & right A-frame post bases so Lumi can walk freely to the center seat
    for (const side of [-1, 1] as const) {
      const cosR = Math.cos(swingGroup.rotation.y);
      const sinR = Math.sin(swingGroup.rotation.y);
      const postX = side * 1.38;
      colliders.push({
        kind: 'circle',
        x: swingGroup.position.x + postX * cosR,
        z: swingGroup.position.z - postX * sinR,
        radius: 0.24,
        topY: 3.0,
      });
    }

    const swingMatPad = new THREE.Mesh(
      createRoundedExtrudeGeometry(3.2, 0.08, 2.5, 0.25, 0.02),
      new THREE.MeshStandardMaterial({ map: plazaTex, color: 0xbae6fd, roughness: 0.6 })
    );
    swingMatPad.position.y = 0.04;
    swingMatPad.receiveShadow = true;
    swingGroup.add(swingMatPad);

    const swingFrameMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      normalMap: woodNormalTex,
      color: 0xf59e0b,
      roughness: 0.42,
    });
    for (const side of [-1, 1] as const) {
      for (const legZ of [-0.72, 0.72]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 3.1, 12), swingFrameMat);
        leg.position.set(side * 1.38, 1.48, legZ * 0.5);
        leg.rotation.x = legZ > 0 ? 0.24 : -0.24;
        leg.castShadow = true;
        leg.receiveShadow = true;
        swingGroup.add(leg);
      }
    }
    const swingTopBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 3.05, 14),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.35 })
    );
    swingTopBar.rotation.z = Math.PI / 2;
    swingTopBar.position.y = 2.95;
    swingTopBar.castShadow = true;
    swingGroup.add(swingTopBar);
    for (const side of [-1, 1] as const) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.25, metalness: 0.5 })
      );
      cap.position.set(side * 1.54, 2.95, 0);
      swingGroup.add(cap);
    }

    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, 2.95, 0);
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
    for (const rx of [-0.52, 0.52]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.25, 8), ropeMat);
      rope.position.set(rx, -1.12, 0);
      rope.castShadow = true;
      swingPivot.add(rope);
    }
    const swingSeat = new THREE.Mesh(
      createRoundedExtrudeGeometry(1.16, 0.12, 0.54, 0.16, 0.03),
      new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.25, clearcoat: 0.65 })
    );
    swingSeat.position.set(0, -2.25, 0);
    swingSeat.castShadow = true;
    swingSeat.receiveShadow = true;
    swingPivot.add(swingSeat);

    const swingSeatAnchor = new THREE.Group();
    swingSeatAnchor.position.set(0, -2.14, 0.04);
    swingPivot.add(swingSeatAnchor);
    swingGroup.add(swingPivot);

    const swingInteractMeshes: THREE.Object3D[] = [];
    swingGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.interactable = 'swing';
        swingInteractMeshes.push(child);
      }
    });
    scene.add(swingGroup);

    // Park Attraction 6: Walkable Rounded Rainbow Musical Xylophone Keys
    const xyloKeys: { mesh: THREE.Mesh; x: number; z: number; freq: number; baseY: number; bounce: number }[] = [];
    const xyloSpecs = [
      { col: 0xef4444, freq: 261.63 },
      { col: 0xf97316, freq: 293.66 },
      { col: 0xfacc15, freq: 329.63 },
      { col: 0x22c55e, freq: 349.23 },
      { col: 0x38bdf8, freq: 392.0 },
      { col: 0xec4899, freq: 440.0 },
    ];
    const xyloBarGeo = createRoundedExtrudeGeometry(0.56, 0.14, 1.05, 0.18, 0.03);
    xyloSpecs.forEach((ks, i) => {
      const kx = -1.75 + i * 0.7;
      const kz = 3.2;
      const keyMesh = new THREE.Mesh(
        xyloBarGeo,
        new THREE.MeshPhysicalMaterial({ map: woodTex, color: ks.col, roughness: 0.26, clearcoat: 0.55 })
      );
      keyMesh.position.set(kx, 0.08, kz);
      keyMesh.castShadow = true;
      keyMesh.receiveShadow = true;
      scene.add(keyMesh);
      xyloKeys.push({ mesh: keyMesh, x: kx, z: kz, freq: ks.freq, baseY: 0.08, bounce: 0 });
    });

    // Park Attraction 7: Rounded Hopscotch Stepping Tiles at (2.6, 0, -5.2)
    const hopColors = [0xfde047, 0xf472b6, 0x38bdf8, 0x4ade80, 0xfb923c];
    const hopGeo = createRoundedExtrudeGeometry(0.62, 0.08, 0.62, 0.16, 0.02);
    for (let i = 0; i < 5; i++) {
      const pad = new THREE.Mesh(
        hopGeo,
        new THREE.MeshStandardMaterial({ map: cobbleTex, normalMap: cobbleNormalTex, color: hopColors[i], roughness: 0.45 })
      );
      pad.position.set(2.6 + (i % 2 === 1 ? 0.32 : -0.1), 0.04, -4.8 - i * 0.68);
      pad.receiveShadow = true;
      scene.add(pad);
    }

    // 2 Cute Hopping Park Bunnies + Rich Animated Park Animal Menagerie (Dog, Sheep, Fox, Cow, Turtle, Deer, Birds!)
    const bunnies: { group: THREE.Group; shadow: THREE.Mesh; cx: number; cz: number; phase: number }[] = [];
    const bunnyWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const bunnyEarPink = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 });
    [
      { cx: -6.8, cz: -3.4, phase: 0 },
      { cx: 7.2, cz: -2.5, phase: 2.4 },
    ].forEach((bc) => {
      const bg = new THREE.Group();
      const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bunnyWhite);
      bBody.position.y = 0.22;
      bBody.castShadow = true;
      bg.add(bBody);
      const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bunnyWhite);
      bHead.position.set(0, 0.44, 0.12);
      bHead.castShadow = true;
      bg.add(bHead);
      [-0.07, 0.07].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 8), bunnyEarPink);
        ear.position.set(ex, 0.68, 0.1);
        ear.castShadow = true;
        bg.add(ear);
      });
      scene.add(bg);
      const bShadow = addContactShadow(bc.cx, bc.cz, 0.72, 0.52);
      bunnies.push({ group: bg, shadow: bShadow, cx: bc.cx, cz: bc.cz, phase: bc.phase });
    });

    interface RoamAnimal {
      kind: 'sheep' | 'fox' | 'bird';
      group: THREE.Group;
      tail?: THREE.Object3D;
      wingL?: THREE.Object3D;
      wingR?: THREE.Object3D;
      shadow: THREE.Mesh;
      cx: number;
      cz: number;
      rx: number;
      rz: number;
      speed: number;
      phase: number;
    }
    const parkAnimals: RoamAnimal[] = [];
    const animalDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

    // 1. Fluffy Grazing Sheep (Ovejita)
    {
      const sc = { cx: 7.4, cz: -6.4, rx: 1.9, rz: 1.5, phase: 0.2 };
      const sg = new THREE.Group();
      const woolMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
      const skinDarkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
      [
        [0, 0.4, 0, 0.3],
        [0.14, 0.42, 0.14, 0.22],
        [-0.14, 0.42, 0.14, 0.22],
        [0.14, 0.4, -0.15, 0.22],
        [-0.14, 0.4, -0.15, 0.22],
        [0, 0.54, 0, 0.22],
      ].forEach(([px, py, pz, r]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), woolMat);
        puff.position.set(px, py, pz);
        puff.castShadow = true;
        sg.add(puff);
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinDarkMat);
      head.scale.set(0.95, 0.9, 1.2);
      head.position.set(0, 0.48, 0.34);
      head.castShadow = true;
      sg.add(head);
      const topWool = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), woolMat);
      topWool.position.set(0, 0.62, 0.3);
      sg.add(topWool);
      for (const sx of [-1, 1] as const) {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 6, 8), skinDarkMat);
        ear.position.set(sx * 0.18, 0.5, 0.3);
        ear.rotation.z = sx * 1.1;
        sg.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        eye.position.set(sx * 0.085, 0.52, 0.48);
        sg.add(eye);
      }
      for (const lx of [-0.14, 0.14]) {
        for (const lz of [-0.15, 0.15]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.24, 8), skinDarkMat);
          leg.position.set(lx, 0.12, lz);
          leg.castShadow = true;
          sg.add(leg);
        }
      }
      scene.add(sg);
      parkAnimals.push({
        kind: 'sheep',
        group: sg,
        shadow: addContactShadow(sc.cx, sc.cz, 1.05, 0.52),
        cx: sc.cx,
        cz: sc.cz,
        rx: sc.rx,
        rz: sc.rz,
        speed: 0.45,
        phase: sc.phase,
      });
    }

    // 2. Curious Orange Fox (Zorrito) with white-tipped bushy tail
    {
      const fg = new THREE.Group();
      const foxOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65 });
      const foxWhite = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.65 });
      const fBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 8, 12), foxOrange);
      fBody.rotation.x = Math.PI / 2;
      fBody.position.set(0, 0.3, 0);
      fBody.castShadow = true;
      fg.add(fBody);
      const fChest = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), foxWhite);
      fChest.position.set(0, 0.32, 0.22);
      fg.add(fChest);
      const fHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), foxOrange);
      fHead.position.set(0, 0.52, 0.3);
      fHead.castShadow = true;
      fg.add(fHead);
      const fSnout = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 10), foxWhite);
      fSnout.rotation.x = Math.PI / 2;
      fSnout.position.set(0, 0.48, 0.49);
      fg.add(fSnout);
      const fNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), animalDarkMat);
      fNose.position.set(0, 0.48, 0.6);
      fg.add(fNose);
      for (const sx of [-1, 1] as const) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 4), foxOrange);
        ear.position.set(sx * 0.12, 0.72, 0.26);
        ear.rotation.z = sx * -0.18;
        ear.castShadow = true;
        fg.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), animalDarkMat);
        eye.position.set(sx * 0.085, 0.56, 0.46);
        fg.add(eye);
      }
      for (const lx of [-0.11, 0.11]) {
        for (const lz of [-0.16, 0.16]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.24, 8), animalDarkMat);
          leg.position.set(lx, 0.12, lz);
          leg.castShadow = true;
          fg.add(leg);
        }
      }
      const fTail = new THREE.Group();
      fTail.position.set(0, 0.34, -0.32);
      const tailMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 8, 10), foxOrange);
      tailMain.rotation.x = -0.9;
      tailMain.position.set(0, 0.08, -0.18);
      tailMain.castShadow = true;
      fTail.add(tailMain);
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), foxWhite);
      tailTip.position.set(0, 0.18, -0.32);
      fTail.add(tailTip);
      fg.add(fTail);
      scene.add(fg);
      parkAnimals.push({
        kind: 'fox',
        group: fg,
        tail: fTail,
        shadow: addContactShadow(11.4, 5.4, 1.0, 0.5),
        cx: 11.4,
        cz: 5.4,
        rx: 2.5,
        rz: 2.0,
        speed: 0.95,
        phase: 1.6,
      });
    }

    // 3. Hopping Songbird (Pajarito Azul)
    {
      const bc = { cx: -9.5, cz: 2.6, col: 0x38bdf8, phase: 0.3 };
      const bg = new THREE.Group();
      const bMat = new THREE.MeshStandardMaterial({ color: bc.col, roughness: 0.42 });
      const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bMat);
      bBody.scale.set(0.95, 0.9, 1.25);
      bBody.position.set(0, 0.14, 0);
      bBody.castShadow = true;
      bg.add(bBody);
      const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), bMat);
      bHead.position.set(0, 0.24, 0.12);
      bHead.castShadow = true;
      bg.add(bHead);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 6), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.23, 0.23);
      bg.add(beak);
      const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bMat);
      wingL.scale.set(0.35, 0.7, 1.3);
      wingL.position.set(-0.12, 0.16, 0);
      bg.add(wingL);
      const wingR = wingL.clone();
      wingR.position.x = 0.12;
      bg.add(wingR);
      scene.add(bg);
      parkAnimals.push({
        kind: 'bird',
        group: bg,
        wingL,
        wingR,
        shadow: addContactShadow(bc.cx, bc.cz, 0.48, 0.45),
        cx: bc.cx,
        cz: bc.cz,
        rx: 1.2,
        rz: 1.2,
        speed: 1.1,
        phase: bc.phase,
      });
    }

    // Ultra-Defined Multi-Branch, Normal-Mapped Bark & Leaf-Cluster 3D Trees (Shared Materials & Geometries for High FPS!)
    const treeGroup = new THREE.Group();
    scene.add(treeGroup);
    const trunkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      normalMap: barkNormalTex,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xb45309,
      roughness: 0.88,
    });
    const darkBarkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      normalMap: barkNormalTex,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0x78350f,
      roughness: 0.9,
    });
    const deepFoliageMats = [0x86efac, 0x6ee7b7, 0xa7f3d0].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          map: foliageDeepTex,
          normalMap: foliageNormalTex,
          normalScale: new THREE.Vector2(0.45, 0.45),
          color: col,
          roughness: 0.76,
        })
    );
    const midFoliageMats = [0x86efac, 0xbbf7d0, 0x6ee7b7].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          map: foliageMidTex,
          normalMap: foliageNormalTex,
          normalScale: new THREE.Vector2(0.45, 0.45),
          color: col,
          roughness: 0.66,
        })
    );
    const brightFoliageMats = [0xbbf7d0, 0xdcfce7, 0xa7f3d0].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          map: foliageBrightTex,
          normalMap: foliageNormalTex,
          normalScale: new THREE.Vector2(0.4, 0.4),
          color: col,
          roughness: 0.56,
        })
    );
    const fruitMats = [0xfb7185, 0xfbbf24, 0xf472b6].map(
      (col) =>
        new THREE.MeshPhysicalMaterial({
          color: col,
          roughness: 0.25,
          clearcoat: 0.6,
        })
    );

    const sharedTrunkGeo = new THREE.CylinderGeometry(0.22, 0.45, 2.35, 10);
    const sharedRootGeo = new THREE.CylinderGeometry(0.11, 0.22, 0.72, 6);
    const sharedBranchGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.0, 6);
    const sharedPuffGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const sharedFruitGeo = new THREE.SphereGeometry(0.13, 8, 6);
    const sharedTuftGeo = new THREE.CylinderGeometry(0.62, 0.74, 0.1, 10);
    const branchSpecs = [
      { x: 0.38, y: 1.85, z: 0.1, rz: -0.72, rx: 0.15, len: 1.05 },
      { x: -0.36, y: 1.98, z: -0.12, rz: 0.68, rx: -0.15, len: 0.98 },
      { x: 0.1, y: 2.08, z: 0.36, rz: -0.2, rx: 0.7, len: 0.92 },
      { x: -0.1, y: 2.12, z: -0.34, rz: 0.22, rx: -0.68, len: 0.88 },
    ];

    const addDefinedTree = (tx: number, tz: number, scale: number, idx: number, hasCollider: boolean) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(scale);
      if (hasCollider) {
        addContactShadow(tx, tz, 3.6 * scale, 0.72);
      }

      const trunk = new THREE.Mesh(sharedTrunkGeo, trunkMat);
      trunk.position.y = 1.18;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      for (let r = 0; r < 3; r++) {
        const ra = (r / 3) * Math.PI * 2 + idx;
        const root = new THREE.Mesh(sharedRootGeo, darkBarkMat);
        root.position.set(Math.cos(ra) * 0.34, 0.22, Math.sin(ra) * 0.34);
        root.rotation.z = -Math.cos(ra) * 0.55;
        root.rotation.x = Math.sin(ra) * 0.55;
        root.castShadow = true;
        tree.add(root);
      }

      branchSpecs.forEach((b) => {
        const br = new THREE.Mesh(sharedBranchGeo, trunkMat);
        br.scale.y = b.len;
        br.position.set(b.x, b.y, b.z);
        br.rotation.set(b.rx, 0, b.rz);
        br.castShadow = true;
        br.receiveShadow = true;
        tree.add(br);
      });

      const matIdx = idx % 3;
      const deepMat = deepFoliageMats[matIdx];
      const midMat = midFoliageMats[matIdx];
      const brightMat = brightFoliageMats[matIdx];

      const puffs = [
        { x: 0, y: 2.65, z: 0, r: 0.98, mat: deepMat },
        { x: 0.78, y: 2.42, z: 0.25, r: 0.68, mat: deepMat },
        { x: -0.76, y: 2.48, z: -0.22, r: 0.72, mat: deepMat },
        { x: 0.15, y: 2.52, z: 0.74, r: 0.65, mat: midMat },
        { x: -0.18, y: 2.55, z: -0.72, r: 0.66, mat: midMat },
        { x: 0.52, y: 3.05, z: -0.28, r: 0.62, mat: midMat },
        { x: -0.48, y: 3.1, z: 0.32, r: 0.6, mat: midMat },
        { x: 0.04, y: 3.52, z: 0.04, r: 0.68, mat: brightMat },
        { x: 0.32, y: 3.25, z: 0.35, r: 0.44, mat: brightMat },
      ];
      puffs.forEach((pf) => {
        const m = new THREE.Mesh(sharedPuffGeo, pf.mat);
        m.position.set(pf.x, pf.y, pf.z);
        m.scale.setScalar(pf.r);
        m.castShadow = true;
        m.receiveShadow = true;
        tree.add(m);
      });

      const fruitMat = fruitMats[matIdx];
      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2 + idx;
        const fr = new THREE.Mesh(sharedFruitGeo, fruitMat);
        fr.position.set(Math.cos(fa) * 0.96, 2.5 + (f % 2) * 0.42, Math.sin(fa) * 0.96);
        tree.add(fr);
      }

      const tuft = new THREE.Mesh(sharedTuftGeo, midMat);
      tuft.position.y = 0.05;
      tuft.receiveShadow = true;
      tree.add(tuft);

      treeGroup.add(tree);
      if (hasCollider) {
        colliders.push({ kind: 'circle', x: tx, z: tz, radius: 0.46 * scale, topY: 3.8 });
      }
    };

    // Inner park & Extra Zone grove trees (spaced cleanly away from stations/paths & North Cave vista)
    const innerTreeSpots = [
      [-4.6, -16.8],
      [4.8, -16.8],
      [-17.2, -10.8],
      [18.2, -4.6],
      [-17.2, 13.4],
      [18.2, 4.6],
      [-5.5, 17.5],
      [5.5, 17.5],
      [27.5, -8.2],
      [27.5, 8.2],
      [39.8, -1.2],
    ];
    innerTreeSpots.forEach(([tx, tz], idx) => addDefinedTree(tx, tz, 1.0 + (idx % 2) * 0.14, idx, true));

    // Outer forest ring framing Main Park (skipping East Zone corridor AND North Cave behind-rock area)
    for (let i = 0; i < 40; i++) {
      const ang = (i / 40) * Math.PI * 2 + 0.08;
      const dist = 27.5 + (i % 4) * 5.2;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (tx > 21.5 && Math.abs(tz) < 14.5) continue;
      if (tx < -20 && Math.abs(tz) < 7.5) continue;
      if (tz < -20 && Math.abs(tx) < 7.5) continue;
      addDefinedTree(tx, tz, 1.08 + (i % 3) * 0.22, i, false);
    }
    // Forest trees framing North, South, and Far-East of the Extra East Minigame Zone
    for (let x = 25.5; x <= 48.0; x += 5.4) {
      addDefinedTree(x, -15.2 - (x % 3), 1.15, Math.floor(x), false);
      addDefinedTree(x, 15.2 + (x % 3), 1.15, Math.floor(x) + 1, false);
    }
    for (let z = -12.0; z <= 12.0; z += 5.5) {
      addDefinedTree(46.5 + (Math.abs(z) % 3), z, 1.2, Math.abs(Math.round(z)), false);
    }

    // Lush Rounded Flowering Park Shrubs along open park borders (Shared geometries & flower materials!)
    const bushMat = new THREE.MeshStandardMaterial({
      map: foliageMidTex,
      normalMap: foliageNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0x86efac,
      roughness: 0.68,
    });
    const bushLobeGeo = new THREE.DodecahedronGeometry(1, 1);
    const bushFlowerGeo = new THREE.SphereGeometry(0.09, 6, 6);
    const bushFlowerMats = [0xf472b6, 0xfef08a, 0x38bdf8, 0xfb7185].map(
      (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
    );
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + 0.2;
      const r = 20.8 + (i % 2) * 1.1;
      const bx = Math.cos(ang) * r;
      const bz = Math.sin(ang) * r;
      if (bx > 18 && Math.abs(bz) < 5.5) continue;
      const bush = new THREE.Group();
      bush.position.set(bx, 0, bz);
      addContactShadow(bx, bz, 1.75, 0.45);
      [
        { x: 0, y: 0.34, z: 0, s: 0.48 },
        { x: 0.34, y: 0.26, z: 0.14, s: 0.34 },
        { x: -0.32, y: 0.26, z: -0.14, s: 0.35 },
      ].forEach((lb) => {
        const lm = new THREE.Mesh(bushLobeGeo, bushMat);
        lm.position.set(lb.x, lb.y, lb.z);
        lm.scale.setScalar(lb.s);
        lm.castShadow = true;
        lm.receiveShadow = true;
        bush.add(lm);
      });
      const bFlMat = bushFlowerMats[i % bushFlowerMats.length];
      for (let f = 0; f < 3; f++) {
        const fl = new THREE.Mesh(bushFlowerGeo, bFlMat);
        fl.position.set((f - 1) * 0.26, 0.56 + (f % 2) * 0.08, (f % 2 ? 1 : -1) * 0.22);
        bush.add(fl);
      }
      scene.add(bush);
    }

    // Lush Soft Curved 3D Grass Tufts across Main Park & Extra East Zone!
    const grassCount = 1050;
    const grassGeo = createCurvedGrassTuftGeometry();
    const grassWindUniforms = { uTime: { value: 0 } };
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTuftTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.74,
      metalness: 0.02,
    });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = grassWindUniforms.uTime;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 instWorld = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            instWorld = instanceMatrix * instWorld;
          #endif
          float swayMask = uv.y * uv.y;
          float breeze = sin(uTime * 2.1 + instWorld.x * 0.55 + instWorld.z * 0.45);
          transformed.x += breeze * 0.14 * swayMask;
          transformed.z += cos(uTime * 1.7 + instWorld.z * 0.6) * 0.08 * swayMask;
          `
        );
    };
    const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    grassMesh.receiveShadow = true;
    const gDummy = new THREE.Object3D();
    const gCol = new THREE.Color();
    const shouldSkipFoliage = (fx: number, fz: number) => {
      if (STATIONS.some((s) => Math.hypot(fx - s.x, fz - s.z) < 2.65)) return true;
      return (
        Math.hypot(fx - 0, fz - 6.8) < 1.85 ||
        Math.hypot(fx - 6.8, fz - 10.2) < 2.05 ||
        Math.hypot(fx - -11.0, fz - 10.5) < 1.85 ||
        Math.hypot(fx - 6.2, fz - -9.2) < 2.45 ||
        Math.hypot(fx - -11.2, fz - 1.5) < 1.75 ||
        Math.hypot(fx - 10.2, fz - 3.8) < 1.75 ||
        Math.hypot(fx - -6.4, fz - 5.2) < 2.25 ||
        Math.hypot(fx - -5.5, fz - -9.5) < 1.6 ||
        (Math.abs(fx) < 2.5 && Math.abs(fz - 3.2) < 1.15) ||
        (fx > 6 && fx < 34.5 && Math.abs(fz) < 1.35)
      );
    };

    let placedGrass = 0;
    for (let i = 0; i < 2100 && placedGrass < grassCount; i++) {
      let gx: number;
      let gz: number;
      if (i % 5 === 0) {
        // Extra East Minigame Zone grass
        gx = 21.5 + ((i * 17) % 195) * 0.1;
        gz = -9.6 + ((i * 23) % 192) * 0.1;
      } else {
        const ang = i * 2.39996;
        const rad = 5.0 + ((i * 19) % 340) * 0.1;
        gx = Math.cos(ang) * rad;
        gz = Math.sin(ang) * rad;
      }
      if (shouldSkipFoliage(gx, gz)) continue;

      gDummy.position.set(gx, 0.0, gz);
      gDummy.rotation.set(0, (i * 1.37) % (Math.PI * 2), 0);
      const sx = 0.85 + (i % 5) * 0.14;
      const sy = 0.82 + (i % 4) * 0.16;
      gDummy.scale.set(sx, sy, sx);
      gDummy.updateMatrix();
      grassMesh.setMatrixAt(placedGrass, gDummy.matrix);
      placedGrass++;
    }
    grassMesh.count = placedGrass;
    grassMesh.computeBoundingSphere();
    scene.add(grassMesh);

    const applyGrassThemeColors = (theme: PetCustomization['worldTheme']) => {
      const palette =
        theme === 'space'
          ? ['#38BDF8', '#818CF8', '#2DD4BF', '#A78BFA']
          : theme === 'toybox'
          ? ['#4ADE80', '#86EFAC', '#FDE047', '#34D399']
          : ['#22C55E', '#4ADE80', '#16A34A', '#86EFAC'];
      for (let i = 0; i < placedGrass; i++) {
        gCol.set(palette[i % palette.length]);
        grassMesh.setColorAt(i, gCol);
      }
      if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    };
    applyGrassThemeColors(customization.worldTheme);

    // Animated Colorful Butterflies fluttering over flowers
    const butterflies: { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; cx: number; cz: number; phase: number }[] = [];
    const bfColors = [0xf472b6, 0xfacc15, 0x38bdf8, 0xfb7185];
    const bfWingGeo = new THREE.PlaneGeometry(0.24, 0.18);
    const bfMats = bfColors.map((col) => new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    for (let i = 0; i < 8; i++) {
      const bg = new THREE.Group();
      const bMat = bfMats[i % bfMats.length];
      const wl = new THREE.Mesh(bfWingGeo, bMat);
      wl.position.x = -0.12;
      bg.add(wl);
      const wr = new THREE.Mesh(bfWingGeo, bMat);
      wr.position.x = 0.12;
      bg.add(wr);
      const cx = i >= 6 ? 30 + (i - 6) * 5 : Math.cos((i / 6) * Math.PI * 2) * 10.5;
      const cz = i >= 6 ? (i === 6 ? -4.5 : 4.5) : Math.sin((i / 6) * Math.PI * 2) * 10.5;
      bg.position.set(cx, 1.4, cz);
      scene.add(bg);
      butterflies.push({ group: bg, wingL: wl, wingR: wr, cx, cz, phase: i * 1.1 });
    }

    // 180 Real Multi-Petal 3D Blossoms scattered across Main Park & Extra East Zone!
    const flowerCount = 180;
    const flowerGeo = createFlowerBlossomGeometry();
    const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const flowerCenterGeo = new THREE.SphereGeometry(0.06, 8, 6);
    const flowerCenterMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const flowerCenters = new THREE.InstancedMesh(flowerCenterGeo, flowerCenterMat, flowerCount);
    const fDummy = new THREE.Object3D();
    const fcDummy = new THREE.Object3D();
    const fCol = new THREE.Color();
    const fPalette = ['#F472B6', '#FBBF24', '#60A5FA', '#FB7185', '#FFFFFF'];
    let placedFlowers = 0;
    for (let i = 0; i < 380 && placedFlowers < flowerCount; i++) {
      let fx: number;
      let fz: number;
      if (i % 5 === 0) {
        fx = 22.0 + ((i * 19) % 180) * 0.1;
        fz = -9.5 + ((i * 29) % 190) * 0.1;
      } else {
        const ang = i * 2.39996;
        const rad = 5.4 + (i % 16) * 1.15;
        fx = Math.cos(ang) * rad;
        fz = Math.sin(ang) * rad;
      }
      if (shouldSkipFoliage(fx, fz)) continue;
      const sc = 0.8 + (i % 3) * 0.24;
      fDummy.position.set(fx, 0.04, fz);
      fDummy.rotation.set(0, i * 0.7, 0);
      fDummy.scale.setScalar(sc);
      fDummy.updateMatrix();
      flowers.setMatrixAt(placedFlowers, fDummy.matrix);
      fCol.set(fPalette[placedFlowers % fPalette.length]);
      flowers.setColorAt(placedFlowers, fCol);

      fcDummy.position.set(fx, 0.08, fz);
      fcDummy.scale.setScalar(sc);
      fcDummy.updateMatrix();
      flowerCenters.setMatrixAt(placedFlowers, fcDummy.matrix);
      placedFlowers++;
    }
    flowers.count = placedFlowers;
    flowerCenters.count = placedFlowers;
    flowers.computeBoundingSphere();
    flowerCenters.computeBoundingSphere();
    scene.add(flowers);
    scene.add(flowerCenters);

    // Floating Golden Sun-Motes / Meadow Sparkles gently drifting in the park breeze
    const moteCount = 72;
    const motePositions = new Float32Array(moteCount * 3);
    const motePhases = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const a = i * 2.39996;
      const r = 3 + (i % 15) * 1.1;
      motePositions[i * 3] = Math.cos(a) * r;
      motePositions[i * 3 + 1] = 0.7 + (i % 5) * 0.45;
      motePositions[i * 3 + 2] = Math.sin(a) * r;
      motePhases[i] = i * 0.85;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      map: sunMoteTex,
      size: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sunMotes = new THREE.Points(moteGeo, moteMat);
    scene.add(sunMotes);

    // Floating Hot-Air Balloons in the Sky (Bright Striped Balloons!)
    const balloons: THREE.Group[] = [];
    const balloonColors = [0xfca5a5, 0xbae6fd, 0xfef08a, 0xa7f3d0];
    for (let i = 0; i < 4; i++) {
      const bg = new THREE.Group();
      const ang = (i / 4) * Math.PI * 2 + 0.4;
      bg.position.set(Math.cos(ang) * 28, 15 + i * 1.6, Math.sin(ang) * 28);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 18, 14),
        new THREE.MeshStandardMaterial({ map: stripedCanopyTex, color: balloonColors[i], roughness: 0.45 })
      );
      bg.add(bulb);
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(1.36, 0.12, 8, 22),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      stripe.rotation.x = Math.PI / 2;
      bg.add(stripe);
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.52, 0.68),
        new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNormalTex, roughness: 0.8 })
      );
      basket.position.y = -2.1;
      bg.add(basket);
      scene.add(bg);
      balloons.push(bg);
    }

    // Build Walkable / Clickable 3D Park Places — Textured Pads, Props & Grounded Shadows!
    const clickableMeshes: THREE.Object3D[] = [...swingInteractMeshes];
    const stationRings: THREE.Mesh[] = [];
    let heartPulseMesh: THREE.Group | null = null;
    let miniPlanetsOrbit: THREE.Group | null = null;
    let bombSparkMesh: THREE.Mesh | null = null;

    STATIONS.forEach((st) => {
      if (st.id === 'quizcave' || st.id === 'parkour') return;
      const group = new THREE.Group();
      group.position.set(st.x, 0, st.z);
      // Face south booths (including Gem Shop) inward toward the plaza, and Minesweeper west toward the path
      const rotY = st.id === 'minesweeper' ? -Math.PI / 2 : st.z > 6 ? Math.PI : 0;
      group.rotation.y = rotY;
      addContactShadow(st.x, st.z, 5.1, 0.42);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 2.25, 0.16, 26),
        new THREE.MeshStandardMaterial({
          map: plazaTex,
          normalMap: plazaNormalTex,
          normalScale: new THREE.Vector2(0.4, 0.4),
          color: 0xffffff,
          roughness: 0.42,
        })
      );
      pad.position.y = 0.08;
      pad.castShadow = true;
      pad.receiveShadow = true;
      pad.userData.station = st.id;
      group.add(pad);
      clickableMeshes.push(pad);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.98, 0.14, 12, 32),
        new THREE.MeshStandardMaterial({
          color: st.color,
          emissive: st.color,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.18;
      ring.receiveShadow = true;
      ring.userData.station = st.id;
      group.add(ring);
      stationRings.push(ring);
      clickableMeshes.push(ring);

      const prop = new THREE.Group();
      prop.position.set(0, 0.16, -1.15);
      // Small collider behind the walkable ring aligned with station facing so Lumi stands in front of each booth
      colliders.push({
        kind: 'circle',
        x: st.x + -1.15 * Math.sin(rotY),
        z: st.z + -1.15 * Math.cos(rotY),
        radius: 0.78,
        topY: 1.55,
      });

      if (st.id === 'math') {
        // Giant Golden Scale + "1 2 +" Painted Toy Blocks!
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.72, 0.32, 16),
          new THREE.MeshStandardMaterial({
            map: stoneTex,
            normalMap: stoneNormalTex,
            color: 0x0284c7,
            roughness: 0.35,
          })
        );
        base.position.y = 0.16;
        prop.add(base);
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.14, 2.2, 12),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 })
        );
        pole.position.y = 1.2;
        prop.add(pole);
        const beam = new THREE.Mesh(
          createRoundedExtrudeGeometry(2.35, 0.16, 0.16, 0.06, 0.02),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 })
        );
        beam.position.y = 2.15;
        beam.rotation.z = 0.12;
        prop.add(beam);
        const bowlPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.26, 0.02),
          new THREE.Vector2(0.42, 0.16),
          new THREE.Vector2(0.45, 0.2),
        ];
        const panGeo = new THREE.LatheGeometry(bowlPts, 16);
        const panL = new THREE.Mesh(
          panGeo,
          new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.22, clearcoat: 0.6 })
        );
        panL.position.set(-0.95, 1.56, 0);
        prop.add(panL);
        const panR = panL.clone();
        panR.position.set(0.95, 1.76, 0);
        prop.add(panR);
        // Sculpted Rounded Toy Blocks ("x" and "+") beside the scale
        const texX = createBlockFaceTexture('x', '#38BDF8', '#FFFFFF');
        const texPlus = createBlockFaceTexture('+', '#FACC15', '#78350F');
        disposableTextures.push(texX, texPlus);
        const blockGeo = createRoundedExtrudeGeometry(0.64, 0.64, 0.64, 0.12, 0.04);
        const b1 = new THREE.Mesh(
          blockGeo,
          new THREE.MeshPhysicalMaterial({ map: texX, roughness: 0.28, clearcoat: 0.5 })
        );
        b1.position.set(-1.1, 0.33, 0.55);
        prop.add(b1);
        const b2 = new THREE.Mesh(
          blockGeo,
          new THREE.MeshPhysicalMaterial({ map: texPlus, roughness: 0.28, clearcoat: 0.5 })
        );
        b2.position.set(1.1, 0.31, 0.55);
        prop.add(b2);
      } else if (st.id === 'english') {
        // Giant Open Picture Book ("A B C" / "Hi!") + Green Globe
        const podium = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9, 1.05, 0.75, 16),
          new THREE.MeshStandardMaterial({
            map: woodTex,
            normalMap: woodNormalTex,
            color: 0x16a34a,
            roughness: 0.48,
          })
        );
        podium.position.y = 0.38;
        prop.add(podium);
        const pageLTex = createBookPageTexture('ABC', '#FFFFFF', '#16A34A');
        const pageRTex = createBookPageTexture('Hi!', '#FEF9C3', '#0284C7');
        disposableTextures.push(pageLTex, pageRTex);
        const pageL = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.15, 0.1),
          new THREE.MeshStandardMaterial({ map: pageLTex, roughness: 0.5 })
        );
        pageL.position.set(-0.48, 1.25, 0.1);
        pageL.rotation.y = 0.25;
        pageL.rotation.x = -0.22;
        prop.add(pageL);
        const pageR = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.15, 0.1),
          new THREE.MeshStandardMaterial({ map: pageRTex, roughness: 0.5 })
        );
        pageR.position.set(0.48, 1.25, 0.1);
        pageR.rotation.y = -0.25;
        pageR.rotation.x = -0.22;
        prop.add(pageR);
      } else if (st.id === 'planets') {
        // Mini Animated Solar System + Space Rocket! (Crisp textured slate/silver observatory)
        const ped = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.68, 0.9, 16),
          new THREE.MeshStandardMaterial({
            map: stoneTex,
            normalMap: stoneNormalTex,
            color: 0x334155,
            roughness: 0.38,
            metalness: 0.2,
          })
        );
        ped.position.y = 0.45;
        prop.add(ped);
        const sun = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 18, 14),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
        );
        sun.position.y = 1.65;
        prop.add(sun);

        miniPlanetsOrbit = new THREE.Group();
        miniPlanetsOrbit.position.y = 1.65;
        const earth = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })
        );
        earth.position.set(0.95, 0.12, 0);
        miniPlanetsOrbit.add(earth);
        const saturn = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 })
        );
        saturn.position.set(-1.15, -0.05, 0.4);
        const sRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.52, 0.06, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
        );
        sRing.rotation.x = Math.PI * 0.4;
        saturn.add(sRing);
        miniPlanetsOrbit.add(saturn);
        prop.add(miniPlanetsOrbit);

        // Mini Rocket beside observatory
        const rocketBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 0.75, 12),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
        );
        rocketBody.position.set(1.15, 0.55, 0.5);
        prop.add(rocketBody);
        const rocketCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 0.35, 12),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
        );
        rocketCone.position.set(1.15, 1.08, 0.5);
        prop.add(rocketCone);
      } else if (st.id === 'body') {
        // Clinic Arch + Medical Cross + Beating 3D Heart!
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(1.15, 0.18, 12, 24, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
        );
        arch.position.y = 0.52;
        prop.add(arch);

        const crossV = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.5, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 })
        );
        crossV.position.set(0, 1.95, 0);
        prop.add(crossV);
        const crossH = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.18, 0.14),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 })
        );
        crossH.position.set(0, 1.95, 0);
        prop.add(crossH);

        const hg = new THREE.Group();
        hg.position.set(0, 1.15, 0.15);
        const heartL = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.2, roughness: 0.28 })
        );
        heartL.position.set(-0.22, 0.15, 0);
        hg.add(heartL);
        const heartR = heartL.clone();
        heartR.position.x = 0.22;
        hg.add(heartR);
        const heartTip = new THREE.Mesh(
          new THREE.ConeGeometry(0.46, 0.68, 14),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.2, roughness: 0.28 })
        );
        heartTip.rotation.x = Math.PI;
        heartTip.position.set(0, -0.16, 0);
        hg.add(heartTip);
        prop.add(hg);
        heartPulseMesh = hg;
      } else if (st.id === 'studio') {
        // Real Artist Easel with Rounded Canvas + Kidney-Shaped Paint Palette + Giant Brush + Paint Buckets!
        const artTex = createArtPaintingTexture();
        disposableTextures.push(artTex);
        const canvasFrame = new THREE.Mesh(
          createRoundedExtrudeGeometry(1.94, 1.44, 0.12, 0.12, 0.03),
          new THREE.MeshStandardMaterial({ map: woodTex, color: 0x92400e, roughness: 0.6 })
        );
        canvasFrame.position.set(0, 1.5, 0);
        canvasFrame.rotation.x = -0.16;
        prop.add(canvasFrame);
        const painting = new THREE.Mesh(
          new THREE.PlaneGeometry(1.72, 1.24),
          new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.45 })
        );
        painting.position.set(0, 1.5, 0.07);
        painting.rotation.x = -0.16;
        prop.add(painting);

        const legMatWood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 });
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.05, 10), legMatWood);
        legL.position.set(-0.62, 0.95, 0.08);
        legL.rotation.z = -0.14;
        prop.add(legL);
        const legR = legL.clone();
        legR.position.x = 0.62;
        legR.rotation.z = 0.14;
        prop.add(legR);
        const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.1, 10), legMatWood);
        legB.position.set(0, 0.95, -0.45);
        legB.rotation.x = 0.34;
        prop.add(legB);

        // Sculpted Kidney-Shaped Artist Paint Palette with colorful paint dabs!
        const palette = new THREE.Mesh(
          createArtistPaletteGeometry(),
          new THREE.MeshStandardMaterial({ map: woodTex, color: 0xfef3c7, roughness: 0.48 })
        );
        palette.position.set(-1.15, 0.56, 0.55);
        palette.rotation.set(-0.95, 0.2, 0.3);
        prop.add(palette);
        [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xa855f7].forEach((col, i) => {
          const dab = new THREE.Mesh(
            new THREE.SphereGeometry(0.095, 10, 8),
            new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, clearcoat: 0.8 })
          );
          const a = (i / 5) * Math.PI * 1.45 - 0.6;
          dab.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.24, 0.06);
          palette.add(dab);
        });

        // Paint buckets with rims + Oversized Paintbrush
        [
          { x: 1.15, z: 0.45, col: 0xec4899 },
          { x: 1.45, z: 0.8, col: 0x38bdf8 },
        ].forEach((bk) => {
          const bucket = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.2, 0.42, 16),
            new THREE.MeshPhysicalMaterial({ color: bk.col, roughness: 0.25, clearcoat: 0.55 })
          );
          bucket.position.set(bk.x, 0.21, bk.z);
          prop.add(bucket);
          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(0.24, 0.025, 8, 18),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.25 })
          );
          rim.rotation.x = Math.PI / 2;
          rim.position.set(bk.x, 0.42, bk.z);
          prop.add(rim);
        });
        const brushHandle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.065, 1.25, 12),
          new THREE.MeshStandardMaterial({ map: woodTex, color: 0xf97316, roughness: 0.4 })
        );
        brushHandle.position.set(1.15, 0.72, 0.45);
        brushHandle.rotation.z = -0.3;
        prop.add(brushHandle);
        const brushTip = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.24, 12),
          new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 })
        );
        brushTip.position.set(1.34, 1.38, 0.45);
        brushTip.rotation.z = -0.3;
        prop.add(brushTip);
      } else if (st.id === 'customize') {
        // Fashion Boutique Gazebo with Golden Mirror & Sculpted Clothing Hanger Rack!
        const mirrorFrame = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.09, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 })
        );
        mirrorFrame.scale.set(0.85, 1.25, 1);
        mirrorFrame.position.set(-0.45, 1.15, 0);
        prop.add(mirrorFrame);
        const mirrorGlass = new THREE.Mesh(
          new THREE.CircleGeometry(0.64, 22),
          new THREE.MeshStandardMaterial({ color: 0xe0f2fe, metalness: 0.85, roughness: 0.08 })
        );
        mirrorGlass.scale.set(0.85, 1.25, 1);
        mirrorGlass.position.set(-0.45, 1.15, 0.02);
        prop.add(mirrorGlass);

        // Clothes Rack + Rounded Sculpted Shirts
        const rackBar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10),
          new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 })
        );
        rackBar.rotation.z = Math.PI / 2;
        rackBar.position.set(0.7, 1.35, 0.15);
        prop.add(rackBar);
        for (const sx of [0.2, 1.2]) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.06, 1.38, 10),
            new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 })
          );
          post.position.set(sx, 0.69, 0.15);
          prop.add(post);
        }
        const shirtGeo = createRoundedExtrudeGeometry(0.28, 0.54, 0.14, 0.09, 0.03);
        [0x7dd3fc, 0xf9a8d4, 0xfef08a].forEach((col, i) => {
          const shirt = new THREE.Mesh(
            shirtGeo,
            new THREE.MeshStandardMaterial({ map: giftTex, color: col, roughness: 0.48 })
          );
          shirt.position.set(0.4 + i * 0.3, 1.0, 0.15);
          prop.add(shirt);
        });
      } else if (st.id === 'daily') {
        // Golden Rounded Treasure Chest + Gold Straps + Polka-Star Gift Box!
        const chest = new THREE.Mesh(
          createRoundedExtrudeGeometry(1.32, 0.72, 0.86, 0.14, 0.04),
          new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNormalTex, roughness: 0.52 })
        );
        chest.position.y = 0.42;
        prop.add(chest);
        const clasp = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
        );
        clasp.rotation.x = Math.PI / 2;
        clasp.position.set(0, 0.56, 0.45);
        prop.add(clasp);
        const lid = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 1.32, 16, 1, false, 0, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 })
        );
        lid.rotation.z = Math.PI / 2;
        lid.rotation.x = -0.45;
        lid.position.set(0, 0.88, -0.2);
        prop.add(lid);
        for (let g = -1; g <= 1; g++) {
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.18, 0),
            new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.6 })
          );
          gem.position.set(g * 0.32, 0.88, 0.08);
          prop.add(gem);
        }
        const gift = new THREE.Mesh(
          createRoundedExtrudeGeometry(0.62, 0.62, 0.62, 0.1, 0.03),
          new THREE.MeshPhysicalMaterial({ map: giftTex, roughness: 0.32, clearcoat: 0.4 })
        );
        gift.position.set(1.05, 0.31, 0.35);
        prop.add(gift);
        const bow = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.14, 0.04, 32, 8),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 })
        );
        bow.position.set(1.05, 0.68, 0.35);
        prop.add(bow);
      } else if (st.id === 'accessibility') {
        // Sleek Rounded-Bezel 3D iPad Tablet on Curved Stand!
        const stand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.55, 0.8, 16),
          new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.35 })
        );
        stand.position.y = 0.4;
        prop.add(stand);
        const tabletFrame = new THREE.Mesh(
          createRoundedExtrudeGeometry(1.78, 1.34, 0.14, 0.18, 0.03),
          new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.35, clearcoat: 0.6 })
        );
        tabletFrame.position.set(0, 1.32, 0);
        tabletFrame.rotation.x = -0.18;
        prop.add(tabletFrame);
        const ipadTex = createIpadScreenTexture();
        disposableTextures.push(ipadTex);
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(1.5, 1.1),
          new THREE.MeshBasicMaterial({ map: ipadTex })
        );
        screen.position.set(0, 1.32, 0.08);
        screen.rotation.x = -0.18;
        prop.add(screen);
      } else if (st.id === 'shop') {
        // Boutique Gem Shop Kiosk with Velvet Gem Displays & Striped Canopy!
        const shopBase = new THREE.Mesh(
          createRoundedExtrudeGeometry(1.9, 0.85, 0.95, 0.14, 0.04),
          new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNormalTex, color: 0x0ea5e9, roughness: 0.45 })
        );
        shopBase.position.y = 0.45;
        prop.add(shopBase);
        for (const sx of [-0.78, 0.78]) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 1.5, 10),
            new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3, metalness: 0.4 })
          );
          post.position.set(sx, 1.45, -0.32);
          prop.add(post);
        }
        const shopRoof = new THREE.Mesh(
          new THREE.ConeGeometry(1.55, 0.72, 18),
          new THREE.MeshStandardMaterial({ map: stripedCanopyTex, color: 0x67e8f9, roughness: 0.38 })
        );
        shopRoof.position.set(0, 2.35, -0.05);
        prop.add(shopRoof);

        // Glowing Display Gems on Counter
        const displayGemMat = new THREE.MeshPhysicalMaterial({
          color: 0x22d3ee,
          emissive: 0x0891b2,
          emissiveIntensity: 0.55,
          roughness: 0.1,
          metalness: 0.2,
          clearcoat: 1,
        });
        for (const gx of [-0.5, 0, 0.5]) {
          const cushion = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.2, 0.1, 14),
            new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.7 })
          );
          cushion.position.set(gx, 0.93, 0.15);
          prop.add(cushion);
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), displayGemMat);
          gem.scale.set(0.95, 1.35, 0.95);
          gem.position.set(gx, 1.18, 0.15);
          prop.add(gem);
        }
      } else if (st.id === 'minesweeper') {
        // Minesweeper Arena Showcase: Tilted 3x3 Board + 3D Red Flag + Cartoon Bomb with Spark Fuse!
        const boardSlate = new THREE.Mesh(
          createRoundedExtrudeGeometry(2.05, 1.75, 0.16, 0.16, 0.04),
          new THREE.MeshStandardMaterial({
            map: stoneTex,
            normalMap: stoneNormalTex,
            color: 0x334155,
            roughness: 0.35,
          })
        );
        boardSlate.position.set(-0.22, 1.08, -0.05);
        boardSlate.rotation.x = -0.35;
        prop.add(boardSlate);

        const texOne = createMineTileTexture('1', '#FFFFFF', '#0284C7');
        const texTwo = createMineTileTexture('2', '#FFFFFF', '#16A34A');
        const texEmpty = createMineTileTexture('', '#E2E8F0', '#334155');
        disposableTextures.push(texOne, texTwo, texEmpty);
        const tileGeo = createRoundedExtrudeGeometry(0.46, 0.42, 0.08, 0.06, 0.02);
        const hiddenTileMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: 0.25,
          clearcoat: 0.5,
        });
        const oneMat = new THREE.MeshStandardMaterial({ map: texOne, roughness: 0.45 });
        const twoMat = new THREE.MeshStandardMaterial({ map: texTwo, roughness: 0.45 });
        const emptyMat = new THREE.MeshStandardMaterial({ map: texEmpty, roughness: 0.45 });

        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const tileMat =
              r === 0 && c === 0
                ? emptyMat
                : r === 0 && c === 1
                ? oneMat
                : r === 1 && c === 1
                ? twoMat
                : hiddenTileMat;
            const tile = new THREE.Mesh(tileGeo, tileMat);
            const lx = (c - 1) * 0.54;
            const ly = (1 - r) * 0.48;
            tile.position.set(lx, ly, 0.1);
            boardSlate.add(tile);
            if (r === 1 && c === 2) {
              // Red warning flag on unrevealed mine tile
              const fPole = new THREE.Mesh(
                new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6),
                new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
              );
              fPole.rotation.x = Math.PI / 2;
              fPole.position.set(0, 0, 0.18);
              tile.add(fPole);
              const fCloth = new THREE.Mesh(
                new THREE.ConeGeometry(0.11, 0.22, 4),
                new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
              );
              fCloth.rotation.z = -Math.PI / 2;
              fCloth.position.set(0.09, 0.05, 0.29);
              tile.add(fCloth);
            }
          }
        }

        // Giant Cartoon Bomb 💣 sitting proudly next to the Minesweeper board
        const bombBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.46, 18, 16),
          new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.22, clearcoat: 0.8 })
        );
        bombBody.position.set(1.02, 0.48, 0.38);
        prop.add(bombBody);
        const hazardRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.045, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
        );
        hazardRing.rotation.x = Math.PI / 2;
        hazardRing.position.set(1.02, 0.5, 0.38);
        prop.add(hazardRing);
        const fuseCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.16, 0.14, 12),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 })
        );
        fuseCap.position.set(1.02, 0.94, 0.38);
        prop.add(fuseCap);
        const fuseSpark = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xf97316,
            emissiveIntensity: 0.9,
          })
        );
        fuseSpark.position.set(1.12, 1.16, 0.38);
        prop.add(fuseSpark);
        bombSparkMesh = fuseSpark;
      } else {
        // Café & Dance Floor: Striped Awning Stand + Giant Cookie + Apple + Sculpted Boombox Speaker!
        const counter = new THREE.Mesh(
          new THREE.CylinderGeometry(1.05, 1.1, 0.88, 18),
          new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNormalTex, color: 0xfdba74, roughness: 0.48 })
        );
        counter.position.y = 0.44;
        prop.add(counter);
        const awning = new THREE.Mesh(
          new THREE.ConeGeometry(1.45, 0.65, 18),
          new THREE.MeshStandardMaterial({ map: stripedCanopyTex, roughness: 0.38 })
        );
        awning.position.y = 2.25;
        prop.add(awning);
        for (const px of [-0.85, 0.85]) {
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 1.3, 10),
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
          );
          pole.position.set(px, 1.45, 0);
          prop.add(pole);
        }
        const cookie = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.16, 18),
          new THREE.MeshStandardMaterial({ map: cobbleTex, color: 0xd97706, roughness: 0.72 })
        );
        cookie.position.set(-0.32, 1.15, 0.35);
        cookie.rotation.x = 0.45;
        prop.add(cookie);
        const apple = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 14, 12),
          new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.22, clearcoat: 0.65 })
        );
        apple.position.set(0.35, 1.12, 0.35);
        prop.add(apple);
        const speaker = new THREE.Mesh(
          createRoundedExtrudeGeometry(0.72, 0.5, 0.34, 0.12, 0.03),
          new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.28, clearcoat: 0.5 })
        );
        speaker.position.set(1.15, 0.26, 0.55);
        prop.add(speaker);
        for (const wx of [-0.18, 0.18]) {
          const woofer = new THREE.Mesh(
            new THREE.TorusGeometry(0.11, 0.03, 8, 16),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
          );
          woofer.position.set(1.15 + wx, 0.26, 0.72);
          prop.add(woofer);
        }
      }

      prop.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData.station = st.id;
          clickableMeshes.push(child);
        }
      });
      group.add(prop);

      scene.add(group);
    });

    // =========================================================================
    // NORTH MYSTICAL QUIZ CAVE ENTRANCE (x: 0, z: -22.8)
    // =========================================================================
    const caveEntranceGroup = new THREE.Group();
    caveEntranceGroup.position.set(0, 0, -22.6);
    addContactShadow(0, -22.4, 7.6, 0.52);

    // Side rocky arch colliders funneling players cleanly into the open cavern mouth
    colliders.push({ kind: 'circle', x: -2.8, z: -22.2, radius: 1.1, topY: 3.4 });
    colliders.push({ kind: 'circle', x: 2.8, z: -22.2, radius: 1.1, topY: 3.4 });

    const caveApron = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.7, 0.14, 24),
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        normalMap: stoneNormalTex,
        color: 0x94a3b8,
        roughness: 0.72,
      })
    );
    caveApron.position.set(0, 0.07, 0.9);
    caveApron.receiveShadow = true;
    caveApron.userData.station = 'quizcave';
    caveEntranceGroup.add(caveApron);
    clickableMeshes.push(caveApron);

    // Wide Open Sculpted Cavern Archway (pushed back behind the portal so nothing blocks the mouth or sign!)
    const caveRockSpecs = [
      { x: -2.85, y: 0.95, z: -0.25, r: 1.22, s: 1.1 },
      { x: 2.85, y: 0.95, z: -0.25, r: 1.22, s: 2.3 },
      { x: -2.55, y: 2.25, z: -0.45, r: 1.15, s: 3.4 },
      { x: 2.55, y: 2.25, z: -0.45, r: 1.15, s: 4.5 },
      { x: -1.55, y: 3.35, z: -0.55, r: 1.05, s: 5.6 },
      { x: 1.55, y: 3.35, z: -0.55, r: 1.05, s: 6.7 },
      { x: 0, y: 3.85, z: -0.65, r: 0.92, s: 7.8 },
      { x: -2.75, y: 1.55, z: -1.85, r: 1.4, s: 8.9 },
      { x: 2.75, y: 1.55, z: -1.85, r: 1.4, s: 9.1 },
      { x: 0, y: 2.3, z: -3.2, r: 1.85, s: 10.2 },
    ];
    caveRockSpecs.forEach((cr, idx) => {
      const rock = new THREE.Mesh(
        createSculptedBoulderGeometry(cr.r, cr.s, idx === 6 ? 0.72 : 0.92),
        idx % 3 === 0 ? mossyBoulderMat : boulderMat
      );
      rock.position.set(cr.x, cr.y, cr.z);
      rock.castShadow = true;
      rock.receiveShadow = true;
      rock.userData.station = 'quizcave';
      caveEntranceGroup.add(rock);
      clickableMeshes.push(rock);
    });

    // Dark recessed cave interior + Unobstructed Rainbow Vortex Portal cleanly inside the open mouth
    const caveInnerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 3.3, 16, 1, false, Math.PI * 0.85, Math.PI * 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95, side: THREE.BackSide })
    );
    caveInnerWall.position.set(0, 1.65, -0.65);
    caveEntranceGroup.add(caveInnerWall);

    const cavePortalGroup = new THREE.Group();
    cavePortalGroup.position.set(0, 1.62, 0.2);
    const cavePortalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.14, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    cavePortalRing.userData.station = 'quizcave';
    cavePortalGroup.add(cavePortalRing);
    clickableMeshes.push(cavePortalRing);

    const cavePortalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.28, 28),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
      })
    );
    cavePortalDisc.userData.station = 'quizcave';
    cavePortalGroup.add(cavePortalDisc);
    clickableMeshes.push(cavePortalDisc);
    caveEntranceGroup.add(cavePortalGroup);

    // Glowing cyan/magenta crystals flanking the Cave Mouth
    [-2.25, 2.25].forEach((cx, ci) => {
      const crys = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({
          color: ci === 0 ? 0x38bdf8 : 0xf472b6,
          emissive: ci === 0 ? 0x0284c7 : 0xdb2777,
          emissiveIntensity: 0.75,
        })
      );
      crys.scale.set(0.8, 1.7, 0.8);
      crys.position.set(cx, 0.55, 1.35);
      crys.rotation.z = ci === 0 ? 0.28 : -0.28;
      caveEntranceGroup.add(crys);
    });

    // Opaque-gold-backed Cave Banner Signboard (zero transparent corners, 100% crisp & clear!)
    const caveSignCanvas = document.createElement('canvas');
    caveSignCanvas.width = 512;
    caveSignCanvas.height = 160;
    const csCtx = caveSignCanvas.getContext('2d')!;
    csCtx.fillStyle = '#FACC15';
    csCtx.fillRect(0, 0, 512, 160);
    const csGrad = csCtx.createLinearGradient(0, 0, 512, 160);
    csGrad.addColorStop(0, '#7C3AED');
    csGrad.addColorStop(0.5, '#EC4899');
    csGrad.addColorStop(1, '#F59E0B');
    csCtx.fillStyle = csGrad;
    csCtx.beginPath();
    csCtx.roundRect(10, 10, 492, 140, 24);
    csCtx.fill();
    csCtx.lineWidth = 8;
    csCtx.strokeStyle = '#FEF08A';
    csCtx.stroke();
    csCtx.fillStyle = '#FFFFFF';
    csCtx.font = '900 46px Fredoka, Nunito, sans-serif';
    csCtx.textAlign = 'center';
    csCtx.textBaseline = 'middle';
    csCtx.fillText('🌈 CUEVA QUIZ 🏆', 256, 60);
    csCtx.fillStyle = '#FEF9C3';
    csCtx.font = '800 27px Fredoka, Nunito, sans-serif';
    csCtx.fillText('¡Entra al Estadio!', 256, 114);
    const caveSignTex = new THREE.CanvasTexture(caveSignCanvas);
    caveSignTex.colorSpace = THREE.SRGBColorSpace;
    caveSignTex.anisotropy = maxAniso;
    disposableTextures.push(caveSignTex);

    const caveSignGroup = new THREE.Group();
    caveSignGroup.position.set(0, 5.15, 0.92);

    const caveSignFrame = new THREE.Mesh(
      createRoundedExtrudeGeometry(3.85, 1.3, 0.18, 0.22, 0.04),
      new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.25, clearcoat: 0.6 })
    );
    caveSignFrame.castShadow = true;
    caveSignFrame.userData.station = 'quizcave';
    caveSignGroup.add(caveSignFrame);
    clickableMeshes.push(caveSignFrame);

    const caveSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.48, 1.06),
      new THREE.MeshBasicMaterial({ map: caveSignTex, side: THREE.DoubleSide })
    );
    caveSignMesh.position.set(0, 0, 0.105);
    caveSignMesh.userData.station = 'quizcave';
    caveSignGroup.add(caveSignMesh);
    clickableMeshes.push(caveSignMesh);

    const caveSignBack = new THREE.Mesh(
      new THREE.PlaneGeometry(3.48, 1.06),
      new THREE.MeshBasicMaterial({ map: caveSignTex, side: THREE.DoubleSide })
    );
    caveSignBack.position.set(0, 0, -0.105);
    caveSignBack.rotation.y = Math.PI;
    caveSignBack.userData.station = 'quizcave';
    caveSignGroup.add(caveSignBack);
    clickableMeshes.push(caveSignBack);

    // Twin vertical timber-gold posts anchoring the sign solidly down to the stone apron
    const cavePostMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
    [-1.78, 1.78].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.1, 10), cavePostMat);
      post.position.set(px, -2.55, -0.02);
      post.castShadow = true;
      caveSignGroup.add(post);
    });

    caveEntranceGroup.add(caveSignGroup);
    scene.add(caveEntranceGroup);

    // =========================================================================
    // WEST EYE-CATCHING 35-OBSTACLE PARKOUR PORTAL (x: -22.2, z: 0)
    // =========================================================================
    const parkourPortalGroup = new THREE.Group();
    parkourPortalGroup.position.set(-22.2, 0, 0);
    parkourPortalGroup.rotation.y = Math.PI / 2;
    addContactShadow(-22.2, 0, 6.4, 0.52);

    colliders.push({ kind: 'circle', x: -22.2, z: -2.6, radius: 0.72, topY: 3.4 });
    colliders.push({ kind: 'circle', x: -22.2, z: 2.6, radius: 0.72, topY: 3.4 });

    const pkApron = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.3, 0.14, 24),
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        normalMap: plazaNormalTex,
        color: 0xfde68a,
        roughness: 0.45,
      })
    );
    pkApron.position.set(0, 0.07, 0.65);
    pkApron.receiveShadow = true;
    pkApron.userData.station = 'parkour';
    parkourPortalGroup.add(pkApron);
    clickableMeshes.push(pkApron);

    [-1.75, 1.75].forEach((px) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.3, 3.3, 12),
        new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.25, clearcoat: 0.6 })
      );
      col.position.set(px, 1.65, 0);
      col.castShadow = true;
      col.userData.station = 'parkour';
      parkourPortalGroup.add(col);
      clickableMeshes.push(col);
    });

    const pkOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.16, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xec4899,
        emissiveIntensity: 0.9,
        roughness: 0.18,
      })
    );
    pkOuterRing.position.set(0, 1.85, 0);
    pkOuterRing.userData.station = 'parkour';
    parkourPortalGroup.add(pkOuterRing);
    clickableMeshes.push(pkOuterRing);

    const pkVortexDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.42, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      })
    );
    pkVortexDisc.position.set(0, 1.85, 0);
    pkVortexDisc.userData.station = 'parkour';
    parkourPortalGroup.add(pkVortexDisc);
    clickableMeshes.push(pkVortexDisc);

    const pkSignCanvas = document.createElement('canvas');
    pkSignCanvas.width = 512;
    pkSignCanvas.height = 148;
    const pkCtx = pkSignCanvas.getContext('2d')!;
    const pkGrad = pkCtx.createLinearGradient(0, 0, 512, 148);
    pkGrad.addColorStop(0, '#F43F5E');
    pkGrad.addColorStop(0.5, '#F59E0B');
    pkGrad.addColorStop(1, '#8B5CF6');
    pkCtx.fillStyle = pkGrad;
    pkCtx.beginPath();
    pkCtx.roundRect(6, 6, 500, 136, 24);
    pkCtx.fill();
    pkCtx.strokeStyle = '#FEF08A';
    pkCtx.lineWidth = 8;
    pkCtx.stroke();
    pkCtx.fillStyle = '#FFFFFF';
    pkCtx.font = '900 44px Fredoka, Nunito, sans-serif';
    pkCtx.textAlign = 'center';
    pkCtx.textBaseline = 'middle';
    pkCtx.fillText('⚡ PORTAL PARKOUR 35', 256, 54);
    pkCtx.fillStyle = '#FEF9C3';
    pkCtx.font = '800 26px Fredoka, Nunito, sans-serif';
    pkCtx.fillText('Escaleras · Puertas · Retos', 256, 108);
    const pkSignTex = new THREE.CanvasTexture(pkSignCanvas);
    pkSignTex.colorSpace = THREE.SRGBColorSpace;
    pkSignTex.anisotropy = maxAniso;
    disposableTextures.push(pkSignTex);

    const pkSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.55, 1.04),
      new THREE.MeshBasicMaterial({ map: pkSignTex, side: THREE.DoubleSide })
    );
    pkSignMesh.position.set(0, 4.15, 0.08);
    pkSignMesh.userData.station = 'parkour';
    parkourPortalGroup.add(pkSignMesh);
    clickableMeshes.push(pkSignMesh);
    scene.add(parkourPortalGroup);

    // Move all Park objects created so far into parkWorldGroup
    const parkChildrenChunk1 = scene.children.slice(parkStartChildCount);
    parkChildrenChunk1.forEach((child) => parkWorldGroup.add(child));
    scene.add(parkWorldGroup);

    // =========================================================================
    // SPECIAL 3D QUIZ CAVE STADIUM ARENA (z = -139, isolated sky & water pool)
    // =========================================================================
    const stadiumGroup = new THREE.Group();
    stadiumGroup.visible = false;
    scene.add(stadiumGroup);

    // Vast Turquoise Stadium World Horizon Floor below the Pool (y = -2.42)
    const stadiumOuterFloor = new THREE.Mesh(
      new THREE.CircleGeometry(130, 48),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.78 })
    );
    stadiumOuterFloor.rotation.x = -Math.PI / 2;
    stadiumOuterFloor.position.set(0, -2.45, -139);
    stadiumGroup.add(stadiumOuterFloor);

    // Cheerful Pastel Fall-Guys Stadium Hills & Floating Clouds around Arena Horizon
    const arenaHillMats = [
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.85 }),
    ];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = 46 + (i % 3) * 10;
      const hm = new THREE.Mesh(
        new THREE.SphereGeometry(12 + (i % 3) * 3.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        arenaHillMats[i % arenaHillMats.length]
      );
      hm.scale.set(1.3, 0.45, 1.1);
      hm.position.set(Math.cos(a) * dist, -2.6, -139 + Math.sin(a) * dist);
      stadiumGroup.add(hm);
    }
    const stadiumClouds: { group: THREE.Group; baseAngle: number; dist: number; y: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      for (let b = 0; b < 4; b++) {
        const puff = new THREE.Mesh(cloudGeo, cloudMat);
        puff.scale.setScalar(1.0 + (b % 2) * 0.35);
        puff.position.set((b - 1.5) * 1.4, b === 1 || b === 2 ? 0.5 : 0, (b % 2) * 0.4);
        cg.add(puff);
      }
      const a = (i / 8) * Math.PI * 2;
      const d = 32 + (i % 2) * 10;
      const y = 16 + (i % 3) * 2.5;
      cg.position.set(Math.cos(a) * d, y, -139 + Math.sin(a) * d);
      stadiumGroup.add(cg);
      stadiumClouds.push({ group: cg, baseAngle: a, dist: d, y });
    }

    // Giant Bright Blue Water Pool ("Charco de Agua") underneath the tiles (y = -2.26)
    const arenaPoolMat = new THREE.MeshPhysicalMaterial({
      map: waterTex,
      normalMap: waterNormalTex,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0,
    });
    const arenaWaterPool = new THREE.Mesh(new THREE.BoxGeometry(28, 0.35, 29), arenaPoolMat);
    arenaWaterPool.position.set(0, -2.38, -138);
    arenaWaterPool.receiveShadow = true;
    stadiumGroup.add(arenaWaterPool);

    // Expanding Water Ripple Ring triggered when falling into the charco de agua!
    const splashRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 28), splashRingMat);
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(0, -2.14, -138);
    splashRing.visible = false;
    stadiumGroup.add(splashRing);

    // Bright Orange & Golden Stadium Rim Bumper Walls (Just like Fall Guys Stadium!)
    const rimOrangeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      roughness: 0.32,
      clearcoat: 0.45,
    });
    const rimYellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.28,
      clearcoat: 0.55,
    });
    [
      { x: -12.6, z: -138, w: 2.2, h: 3.4, d: 30 },
      { x: 12.6, z: -138, w: 2.2, h: 3.4, d: 30 },
      { x: 0, z: -151.4, w: 27.4, h: 3.4, d: 2.2 },
      { x: 0, z: -123.0, w: 27.4, h: 2.4, d: 2.0 },
    ].forEach((wall) => {
      const wm = new THREE.Mesh(
        createRoundedExtrudeGeometry(wall.w, wall.h, wall.d, 0.28, 0.06),
        rimOrangeMat
      );
      wm.position.set(wall.x, -1.0, wall.z);
      wm.receiveShadow = true;
      stadiumGroup.add(wm);

      const trim = new THREE.Mesh(
        createRoundedExtrudeGeometry(wall.w + 0.16, 0.35, wall.d + 0.16, 0.12, 0.04),
        rimYellowMat
      );
      trim.position.set(wall.x, -1.0 + wall.h / 2 + 0.1, wall.z);
      stadiumGroup.add(trim);
    });

    // Pink & White Diagonal-Striped Bumper Trim Texture for Tiles & Deck
    const pinkStripeTex = createStripedTexture(['#F472B6', '#FFFFFF'], 8, maxAniso);
    pinkStripeTex.wrapS = THREE.RepeatWrapping;
    pinkStripeTex.wrapT = THREE.RepeatWrapping;
    disposableTextures.push(pinkStripeTex);
    const tileRimMat = new THREE.MeshPhysicalMaterial({
      map: pinkStripeTex,
      roughness: 0.25,
      clearcoat: 0.65,
    });
    const tileBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c3aed,
      roughness: 0.22,
      clearcoat: 0.72,
    });

    // South Entry / Exit Lobby Deck Group (hidden as soon as the player starts the challenge!)
    const entryDeckGroup = new THREE.Group();
    stadiumGroup.add(entryDeckGroup);

    const entryDeckBase = new THREE.Mesh(
      createRoundedExtrudeGeometry(15.4, 0.55, 6.8, 0.35, 0.06),
      tileBodyMat
    );
    entryDeckBase.position.set(0, -0.28, -127.1);
    entryDeckBase.receiveShadow = true;
    entryDeckGroup.add(entryDeckBase);
    const entryDeckTrim = new THREE.Mesh(
      createRoundedExtrudeGeometry(15.7, 0.18, 7.1, 0.35, 0.03),
      tileRimMat
    );
    entryDeckTrim.position.set(0, -0.1, -127.1);
    entryDeckGroup.add(entryDeckTrim);

    // Return Exit Cave Portal on Entry Deck (-5.6, 0, -125.4)
    const exitPortalGroup = new THREE.Group();
    exitPortalGroup.position.set(-5.6, 0, -125.4);
    const exitPortalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.12, 12, 28),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x4ade80,
        emissiveIntensity: 0.85,
      })
    );
    exitPortalRing.position.y = 1.15;
    exitPortalRing.userData.arenaAction = 'exit';
    exitPortalGroup.add(exitPortalRing);
    clickableMeshes.push(exitPortalRing);

    const exitPortalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 24),
      new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    exitPortalDisc.position.y = 1.15;
    exitPortalDisc.userData.arenaAction = 'exit';
    exitPortalGroup.add(exitPortalDisc);
    clickableMeshes.push(exitPortalDisc);

    const exitSignCanvas = document.createElement('canvas');
    exitSignCanvas.width = 256;
    exitSignCanvas.height = 96;
    const exCtx = exitSignCanvas.getContext('2d')!;
    exCtx.clearRect(0, 0, 256, 96);
    exCtx.fillStyle = '#15803D';
    exCtx.beginPath();
    exCtx.roundRect(4, 4, 248, 88, 20);
    exCtx.fill();
    exCtx.strokeStyle = '#FEF08A';
    exCtx.lineWidth = 6;
    exCtx.stroke();
    exCtx.fillStyle = '#FFFFFF';
    exCtx.font = '900 34px Fredoka, Nunito, sans-serif';
    exCtx.textAlign = 'center';
    exCtx.textBaseline = 'middle';
    exCtx.fillText('🌳 SALIR', 128, 48);
    const exitSignTex = new THREE.CanvasTexture(exitSignCanvas);
    exitSignTex.colorSpace = THREE.SRGBColorSpace;
    disposableTextures.push(exitSignTex);
    const exitSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.7),
      new THREE.MeshBasicMaterial({ map: exitSignTex, transparent: true, side: THREE.DoubleSide })
    );
    exitSignMesh.position.set(0, 2.65, 0);
    exitSignMesh.userData.arenaAction = 'exit';
    exitPortalGroup.add(exitSignMesh);
    clickableMeshes.push(exitSignMesh);
    entryDeckGroup.add(exitPortalGroup);

    // Giant Twin Rainbow-Arched Jumbotron Screen + Side Screens (z = -150.2)
    const jumbotronGroup = new THREE.Group();
    jumbotronGroup.position.set(0, 0.4, -150.2);

    const archRainbowCols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x8b5cf6];
    archRainbowCols.forEach((col, i) => {
      const rArc = new THREE.Mesh(
        new THREE.TorusGeometry(9.2 - i * 0.42, 0.24, 10, 48, Math.PI),
        new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.24, clearcoat: 0.6 })
      );
      rArc.position.set(0, 1.4, -0.35);
      jumbotronGroup.add(rArc);
    });
    // Chunky orange rainbow arch pedestals
    [-7.8, 7.8].forEach((px) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 2.8, 18), rimOrangeMat);
      ped.position.set(px, 0.4, -0.35);
      jumbotronGroup.add(ped);
      const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.35, 18), rimYellowMat);
      pedCap.position.set(px, 1.75, -0.35);
      jumbotronGroup.add(pedCap);
    });

    const jumbotronCanvas = document.createElement('canvas');
    jumbotronCanvas.width = 1024;
    jumbotronCanvas.height = 512;
    const jumboCtx = jumbotronCanvas.getContext('2d')!;
    const jumbotronTex = new THREE.CanvasTexture(jumbotronCanvas);
    jumbotronTex.colorSpace = THREE.SRGBColorSpace;
    jumbotronTex.anisotropy = maxAniso;
    disposableTextures.push(jumbotronTex);

    const screenBezel = new THREE.Mesh(
      createRoundedExtrudeGeometry(12.2, 6.2, 0.55, 0.42, 0.1),
      new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.22, clearcoat: 0.7 })
    );
    screenBezel.position.set(0, 5.2, 0.15);
    jumbotronGroup.add(screenBezel);

    const screenPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11.3, 5.4),
      new THREE.MeshBasicMaterial({ map: jumbotronTex })
    );
    screenPlane.position.set(0, 5.2, 0.46);
    jumbotronGroup.add(screenPlane);

    // Side Stadium Screens angled like the reference screenshot
    [-11.2, 11.2].forEach((sx, si) => {
      const sideFrame = new THREE.Mesh(
        createRoundedExtrudeGeometry(5.6, 3.8, 0.45, 0.3, 0.08),
        rimYellowMat
      );
      sideFrame.position.set(sx, 4.4, 3.4);
      sideFrame.rotation.y = si === 0 ? 0.58 : -0.58;
      jumbotronGroup.add(sideFrame);

      const sidePanel = new THREE.Mesh(
        new THREE.PlaneGeometry(5.0, 3.2),
        new THREE.MeshBasicMaterial({ map: jumbotronTex })
      );
      sidePanel.position.set(sx + (si === 0 ? 0.16 : -0.16), 4.4, 3.66);
      sidePanel.rotation.y = si === 0 ? 0.58 : -0.58;
      jumbotronGroup.add(sidePanel);
    });
    stadiumGroup.add(jumbotronGroup);

    // 4 Option CanvasTextures (shared cleanly across the 16 floor tiles)
    const TILE_BADGE_COLORS = ['#EF4444', '#0EA5E9', '#22C55E', '#F59E0B'];
    const TILE_LETTERS = ['A', 'B', 'C', 'D'];
    const optionTileCanvases: HTMLCanvasElement[] = [];
    const optionTileTextures: THREE.CanvasTexture[] = [];
    const optionTileMaterials: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 4; i++) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      disposableTextures.push(tex);
      optionTileCanvases.push(c);
      optionTileTextures.push(tex);
      optionTileMaterials.push(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: tex,
          emissiveIntensity: 0.36,
          roughness: 0.24,
        })
      );
    }

    // 4x4 Suspended Fall-Guys Purple Platforms Grid (z = -132.5..-144.05, spacing 3.85)
    interface ArenaTile {
      idx: number;
      x: number;
      z: number;
      group: THREE.Group;
      topMesh: THREE.Mesh;
      bodyMesh: THREE.Mesh;
      optionIdx: number;
      active: boolean;
      falling: boolean;
      fallVel: number;
      shakePhase: number;
    }
    const arenaTiles: ArenaTile[] = [];
    const arenaTileBodyGeo = createRoundedExtrudeGeometry(3.48, 0.36, 3.48, 0.28, 0.04);
    const arenaTileRimGeo = createRoundedExtrudeGeometry(3.64, 0.16, 3.64, 0.3, 0.03);
    const arenaTileTopGeo = new THREE.PlaneGeometry(3.05, 3.05);

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const tx = -5.775 + c * 3.85;
        const tz = -132.5 - r * 3.85;
        const tg = new THREE.Group();
        tg.position.set(tx, 0, tz);

        const bodyMatClone = tileBodyMat.clone();
        const body = new THREE.Mesh(arenaTileBodyGeo, bodyMatClone);
        body.position.y = -0.19;
        body.castShadow = true;
        body.receiveShadow = true;
        tg.add(body);

        const rim = new THREE.Mesh(arenaTileRimGeo, tileRimMat);
        rim.position.y = -0.14;
        tg.add(rim);

        const top = new THREE.Mesh(arenaTileTopGeo, optionTileMaterials[(r * 4 + c) % 4]);
        top.rotation.x = -Math.PI / 2;
        top.position.y = 0.006;
        top.receiveShadow = true;
        top.userData.arenaTilePos = { x: tx, z: tz };
        tg.add(top);
        clickableMeshes.push(top);

        stadiumGroup.add(tg);
        arenaTiles.push({
          idx: r * 4 + c,
          x: tx,
          z: tz,
          group: tg,
          topMesh: top,
          bodyMesh: body,
          optionIdx: (r * 4 + c) % 4,
          active: true,
          falling: false,
          fallVel: 0,
          shakePhase: (r * 4 + c) * 0.7,
        });
      }
    }

    // Expressive Well-Sculpted Stadium Spectators with 2-Segment Arms, 5 Eyebrow Styles & Animated Shouting Mouths!
    interface CheerMascot {
      group: THREE.Group;
      body: THREE.Group;
      leftArm: THREE.Group;
      rightArm: THREE.Group;
      forearmL: THREE.Group;
      forearmR: THREE.Group;
      leftFoot: THREE.Group;
      rightFoot: THREE.Group;
      eyes: THREE.Group[];
      browL: THREE.Mesh;
      browR: THREE.Mesh;
      smileMesh: THREE.Mesh;
      openMouth: THREE.Group;
      baseX: number;
      baseZ: number;
      baseY: number;
      baseRotY: number;
      phase: number;
      cheerStyle: number;
      browStyle: number;
      baseBrowY: number;
    }
    const cheerMascots: CheerMascot[] = [];
    const mascotCols = [
      0xf59e0b, 0xf43f5e, 0x38bdf8, 0xa855f7, 0x4ade80, 0xfb7185,
      0xfacc15, 0x2dd4bf, 0xf97316, 0x818cf8, 0xec4899, 0x22c55e,
    ];
    const mascotIrisCols = [0x0ea5e9, 0x7c3aed, 0x10b981, 0xf59e0b, 0xec4899, 0x2563eb];
    const mascotFaceMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.42 });
    const mascotBellyMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 });
    const mascotScleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mascotEyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const mascotSparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mascotCheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const mascotMouthInMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
    const mascotTongueMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    const mascotShoeMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.3, clearcoat: 0.4 });
    const mascotSoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const mascotLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });
    const mascotGoldMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.65 });
    const mascotDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });

    const mascotSpots: { x: number; z: number; rotY: number }[] = [];
    for (let s = 0; s < 5; s++) {
      mascotSpots.push({ x: -12.15, z: -131.6 - s * 3.65, rotY: Math.PI * 0.48 });
      mascotSpots.push({ x: 12.15, z: -131.6 - s * 3.65, rotY: -Math.PI * 0.48 });
    }
    mascotSpots.push({ x: -9.8, z: -148.4, rotY: 0.25 });
    mascotSpots.push({ x: 9.8, z: -148.4, rotY: -0.25 });

    mascotSpots.forEach((spot, i) => {
      const mg = new THREE.Group();
      const by = 0.98;
      mg.position.set(spot.x, by, spot.z);
      mg.rotation.y = spot.rotY;

      const bodyWrap = new THREE.Group();
      mg.add(bodyWrap);

      const col = mascotCols[i % mascotCols.length];
      const beanMat = new THREE.MeshPhysicalMaterial({
        color: col,
        roughness: 0.32,
        clearcoat: 0.45,
        sheen: 0.65,
        sheenRoughness: 0.32,
        sheenColor: new THREE.Color(0xffffff),
      });
      const beanTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.48, 10, 14), beanMat);
      beanTorso.position.y = 0.64;
      beanTorso.castShadow = true;
      bodyWrap.add(beanTorso);

      // Sporty striped stadium belt around waist for tactile visual detail
      const beltStripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.355, 0.036, 8, 20),
        i % 2 === 0 ? mascotGoldMat : mascotShoeMat
      );
      beltStripe.rotation.x = Math.PI / 2;
      beltStripe.position.y = 0.44;
      bodyWrap.add(beltStripe);

      // Soft tummy oval highlight for layered character depth
      const beanBelly = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), mascotBellyMat);
      beanBelly.scale.set(0.92, 1.08, 0.38);
      beanBelly.position.set(0, 0.52, 0.29);
      bodyWrap.add(beanBelly);

      // Rounded faceplate + defined multi-layer eyes (sclera, colored iris, pupil, sparkles), varied eyebrows & shouting mouth!
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), mascotFaceMat);
      face.scale.set(1.08, 0.78, 0.48);
      face.position.set(0, 0.87, 0.28);
      bodyWrap.add(face);

      const irisMat = new THREE.MeshBasicMaterial({ color: mascotIrisCols[i % mascotIrisCols.length] });
      const eyes: THREE.Group[] = [];
      [-0.095, 0.095].forEach((ex) => {
        const eyeG = new THREE.Group();
        eyeG.position.set(ex, 0.9, 0.388);
        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), mascotScleraMat);
        sclera.scale.set(0.95, 1.24, 0.46);
        eyeG.add(sclera);

        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), irisMat);
        iris.scale.set(0.92, 1.2, 0.5);
        iris.position.set(0, 0, 0.015);
        eyeG.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), mascotEyeMat);
        pupil.scale.set(0.92, 1.15, 0.48);
        pupil.position.set(0, 0, 0.028);
        eyeG.add(pupil);

        const spark1 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), mascotSparkMat);
        spark1.position.set(0.016, 0.022, 0.042);
        eyeG.add(spark1);

        const spark2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), mascotSparkMat);
        spark2.position.set(-0.015, -0.018, 0.042);
        eyeG.add(spark2);

        bodyWrap.add(eyeG);
        eyes.push(eyeG);
      });

      // 5 Distinct Eyebrow Styles across Spectators so the crowd looks lively & unique!
      const browStyle = i % 5;
      const browRadius = browStyle === 1 ? 0.024 : 0.016;
      const browLen = browStyle === 1 ? 0.078 : 0.068;
      const browL = new THREE.Mesh(new THREE.CapsuleGeometry(browRadius, browLen, 4, 6), mascotDarkMat);
      const browR = new THREE.Mesh(new THREE.CapsuleGeometry(browRadius, browLen, 4, 6), mascotDarkMat);
      const baseBrowY = browStyle === 4 ? 1.015 : 0.99;
      if (browStyle === 0) {
        browL.rotation.z = Math.PI / 2 - 0.12;
        browR.rotation.z = Math.PI / 2 + 0.12;
      } else if (browStyle === 1) {
        browL.rotation.z = Math.PI / 2 + 0.16;
        browR.rotation.z = Math.PI / 2 - 0.16;
      } else if (browStyle === 2) {
        browL.rotation.z = Math.PI / 2 - 0.05;
        browR.rotation.z = Math.PI / 2 + 0.34;
        browR.position.y = baseBrowY + 0.016;
      } else if (browStyle === 3) {
        browL.rotation.z = Math.PI / 2 - 0.28;
        browR.rotation.z = Math.PI / 2 + 0.28;
      } else {
        browL.rotation.z = Math.PI / 2 - 0.08;
        browR.rotation.z = Math.PI / 2 + 0.08;
      }
      browL.position.set(-0.095, baseBrowY, 0.398);
      if (browStyle !== 2) browR.position.set(0.095, baseBrowY, 0.398);
      else browR.position.set(0.095, baseBrowY + 0.016, 0.398);
      bodyWrap.add(browL);
      bodyWrap.add(browR);

      const smileMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.013, 6, 12, Math.PI),
        mascotDarkMat
      );
      smileMesh.rotation.z = Math.PI;
      smileMesh.position.set(0, 0.815, 0.398);
      bodyWrap.add(smileMesh);

      // Animated Shouting Open Mouth + Pink Tongue
      const openMouth = new THREE.Group();
      openMouth.position.set(0, 0.805, 0.398);
      const mouthCav = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mascotMouthInMat);
      mouthCav.scale.set(1.05, 1.25, 0.45);
      openMouth.add(mouthCav);
      const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mascotTongueMat);
      tongue.scale.set(1.1, 0.65, 0.45);
      tongue.position.set(0, -0.032, 0.012);
      openMouth.add(tongue);
      openMouth.visible = false;
      bodyWrap.add(openMouth);

      [-0.17, 0.17].forEach((cx) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mascotCheekMat);
        cheek.scale.set(1.25, 0.7, 0.45);
        cheek.position.set(cx, 0.82, 0.375);
        bodyWrap.add(cheek);
      });

      // Defined 2-Segment Articulated Arms + Mitten Hands with Thumbs!
      const buildBeanArm = (side: -1 | 1) => {
        const armPiv = new THREE.Group();
        armPiv.position.set(side * 0.36, 0.78, 0.02);

        const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), beanMat);
        armPiv.add(shoulderBall);

        const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 6, 8), beanMat);
        upperArm.position.set(0, -0.1, 0);
        upperArm.castShadow = true;
        armPiv.add(upperArm);

        const forearmPiv = new THREE.Group();
        forearmPiv.position.set(0, -0.2, 0);

        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.14, 6, 8), beanMat);
        forearm.position.set(0, -0.09, 0);
        forearm.castShadow = true;
        forearmPiv.add(forearm);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), mascotShoeMat);
        hand.scale.set(1.0, 1.08, 0.92);
        hand.position.set(0, -0.21, 0.015);
        hand.castShadow = true;
        forearmPiv.add(hand);

        const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.055, 4, 6), mascotShoeMat);
        thumb.position.set(-side * 0.085, -0.19, 0.035);
        thumb.rotation.z = side * 0.55;
        forearmPiv.add(thumb);

        // Optional festive stadium pom-pom for cheerleader spectators!
        if (i % 4 === 1) {
          const pomMat = new THREE.MeshStandardMaterial({
            color: side === -1 ? 0xfacc15 : 0x38bdf8,
            roughness: 0.45,
          });
          const pomCluster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.135, 1), pomMat);
          pomCluster.position.set(0, -0.28, 0.04);
          forearmPiv.add(pomCluster);
        }

        armPiv.add(forearmPiv);
        bodyWrap.add(armPiv);
        return { armPiv, forearmPiv };
      };
      const leftArmBuilt = buildBeanArm(-1);
      const rightArmBuilt = buildBeanArm(1);

      // Articulated Shoes with Soles
      const buildBeanFoot = (side: -1 | 1) => {
        const fPiv = new THREE.Group();
        fPiv.position.set(side * 0.17, 0.22, 0.04);
        const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.13, 6, 8), mascotShoeMat);
        shoe.rotation.x = Math.PI / 2;
        shoe.position.set(0, -0.11, 0.05);
        shoe.castShadow = true;
        fPiv.add(shoe);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.27), mascotSoleMat);
        sole.position.set(0, -0.18, 0.05);
        fPiv.add(sole);
        mg.add(fPiv);
        return fPiv;
      };
      const leftFoot = buildBeanFoot(-1);
      const rightFoot = buildBeanFoot(1);

      // Fun Fall-Guys Style Costumes per Spectator!
      const costumeKind = i % 6;
      if (costumeKind === 0) {
        for (let l = 0; l < 5; l++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), mascotLeafMat);
          const ang = (l / 5) * Math.PI * 2;
          leaf.position.set(Math.cos(ang) * 0.08, 1.32, Math.sin(ang) * 0.08);
          leaf.rotation.z = -Math.cos(ang) * 0.35;
          leaf.rotation.x = Math.sin(ang) * 0.35;
          bodyWrap.add(leaf);
        }
      } else if (costumeKind === 1) {
        const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.18, 12), mascotDarkMat);
        hatBase.scale.set(1.25, 1, 0.85);
        hatBase.position.set(0, 1.26, 0);
        bodyWrap.add(hatBase);
        const hatCrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), mascotGoldMat);
        hatCrest.position.set(0, 1.27, 0.28);
        bodyWrap.add(hatCrest);
      } else if (costumeKind === 2) {
        [-0.14, 0.14].forEach((ex, ei) => {
          const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 6, 8), beanMat);
          ear.position.set(ex, 1.38, -0.02);
          ear.rotation.z = ei === 0 ? 0.18 : -0.18;
          bodyWrap.add(ear);
        });
      } else if (costumeKind === 3) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 18, Math.PI), mascotDarkMat);
        band.position.set(0, 0.88, 0);
        bodyWrap.add(band);
        [-0.39, 0.39].forEach((hx) => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), mascotGoldMat);
          cup.rotation.z = Math.PI / 2;
          cup.position.set(hx, 0.88, 0);
          bodyWrap.add(cup);
        });
      } else if (costumeKind === 4) {
        const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.16, 8), mascotGoldMat);
        crownRing.position.set(0, 1.28, 0);
        bodyWrap.add(crownRing);
      } else {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.38, 12), mascotGoldMat);
        cone.position.set(0, 1.36, 0);
        bodyWrap.add(cone);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), mascotCheekMat);
        pom.position.set(0, 1.56, 0);
        bodyWrap.add(pom);
      }

      stadiumGroup.add(mg);
      cheerMascots.push({
        group: mg,
        body: bodyWrap,
        leftArm: leftArmBuilt.armPiv,
        rightArm: rightArmBuilt.armPiv,
        forearmL: leftArmBuilt.forearmPiv,
        forearmR: rightArmBuilt.forearmPiv,
        leftFoot,
        rightFoot,
        eyes,
        browL,
        browR,
        smileMesh,
        openMouth,
        baseX: spot.x,
        baseZ: spot.z,
        baseY: by,
        baseRotY: spot.rotY,
        phase: i * 0.85,
        cheerStyle: i % 6,
        browStyle,
        baseBrowY,
      });
    });

    // Track remaining Park-only props (shopkeeper, balls, stars, gems) in parkWorldGroup
    const parkChunk2Start = scene.children.length;

    // Distinct NPC Cat Shopkeeper ("Neko") standing right outside the Gem Shop!
    const nekoShopkeeper = createKiboPet(isSoftwareGl);
    applyKiboCustomization(nekoShopkeeper, {
      name: 'Neko',
      species: 'neko',
      skin: 'tiger',
      hat: 'beret',
      glasses: 'monocle',
      accessory: 'scarf',
      worldTheme: 'meadow',
    });
    nekoShopkeeper.root.position.set(1.55, 0, 18.0);
    nekoShopkeeper.root.rotation.y = Math.PI * 1.12;
    nekoShopkeeper.root.scale.setScalar(0.96);
    nekoShopkeeper.root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.station = 'shop';
        clickableMeshes.push(child);
      }
    });
    scene.add(nekoShopkeeper.root);

    // Two Glossy Clearcoat Textured Bouncy Balls with Dynamic Ground Shadows
    const balls: { group: THREE.Group; shadow: THREE.Mesh; vel: THREE.Vector3 }[] = [];
    const ballConfigs = [
      { x: 2.8, z: 2.4, tex: ballTexRed, stripe: 0xfde047 },
      { x: -3.2, z: 2.9, tex: ballTexBlue, stripe: 0xffffff },
    ];
    ballConfigs.forEach((bc) => {
      const bg = new THREE.Group();
      bg.position.set(bc.x, 0.55, bc.z);
      const bm = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 22, 20),
        new THREE.MeshPhysicalMaterial({ map: bc.tex, roughness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.1 })
      );
      bm.castShadow = true;
      bm.receiveShadow = true;
      bg.add(bm);
      const bs = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.06, 10, 24),
        new THREE.MeshStandardMaterial({ color: bc.stripe, roughness: 0.35 })
      );
      bs.castShadow = true;
      bg.add(bs);
      scene.add(bg);
      const ballShadow = addContactShadow(bc.x, bc.z, 1.35, 0.55);
      balls.push({ group: bg, shadow: ballShadow, vel: new THREE.Vector3() });
    });

    // Collectible Floating World Stars across Main Park & Extra East Zone!
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.5,
      roughness: 0.18,
      metalness: 0.65,
    });
    const worldStars: { mesh: THREE.Mesh; shadow: THREE.Mesh; respawnTimer: number }[] = [];
    const starSpots = [
      [-6.2, 0.9, 0.5],
      [6.2, 0.9, -1.5],
      [0, 2.5, 6.8],
      [-7.6, 0.9, -12.5],
      [7.4, 0.9, 6.2],
      [0, 0.9, -9.2],
      [12.5, 0.9, -1.5],
      [27.2, 0.9, 2.2],
      [38.5, 0.9, -3.5],
    ];
    const sharedStarGeo = new THREE.OctahedronGeometry(0.42, 0);
    starSpots.forEach(([sx, sy, sz]) => {
      const sMesh = new THREE.Mesh(sharedStarGeo, starMat);
      sMesh.position.set(sx, sy, sz);
      sMesh.castShadow = true;
      scene.add(sMesh);
      const sShadow = addContactShadow(sx, sz, 0.95, 0.45, Math.abs(sz - 6.8) < 0.2 ? 0.28 : 0.025);
      worldStars.push({ mesh: sMesh, shadow: sShadow, respawnTimer: 0 });
    });

    // Collectible Floating Cyan Diamond Gems across Main Park & Extra East Zone!
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1,
    });
    const worldGems: { mesh: THREE.Mesh; shadow: THREE.Mesh; respawnTimer: number; baseY: number }[] = [];
    const gemSpots = [
      [-3.8, 0.95, 13.8],
      [4.1, 0.95, 13.8],
      [-13.8, 0.95, -2.5],
      [13.8, 0.95, 0.5],
      [-4.5, 0.95, -14.2],
      [4.5, 0.95, -14.2],
      [29.5, 0.95, -4.2],
      [37.5, 0.95, 4.2],
    ];
    const sharedGemGeo = new THREE.OctahedronGeometry(0.38, 0);
    gemSpots.forEach(([gx, gy, gz]) => {
      const gMesh = new THREE.Mesh(sharedGemGeo, gemMat);
      gMesh.scale.set(0.88, 1.35, 0.88);
      gMesh.position.set(gx, gy, gz);
      gMesh.castShadow = true;
      scene.add(gMesh);
      const gShadow = addContactShadow(gx, gz, 0.9, 0.42, 0.025);
      worldGems.push({ mesh: gMesh, shadow: gShadow, respawnTimer: 0, baseY: gy });
    });

    // Move remaining Park props (Neko shopkeeper, balls, collectible stars & gems) into parkWorldGroup
    const parkChildrenChunk2 = scene.children.slice(parkChunk2Start);
    parkChildrenChunk2.forEach((child) => parkWorldGroup.add(child));

    // Tap-to-move Target Ring
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.06;
    targetRing.visible = false;
    scene.add(targetRing);

    // Running Magic Sparkle Trail + Jump Dust + Heart Particles
    const particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    const heartGeo = new THREE.OctahedronGeometry(0.16, 0);
    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.55,
    });
    const trailMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const trailGeo = new THREE.OctahedronGeometry(0.12, 0);

    function spawnHearts(pos: THREE.Vector3) {
      for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(heartGeo, heartMat);
        m.position
          .copy(pos)
          .add(new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.4, (Math.random() - 0.5) * 0.9));
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.4,
            2.4 + Math.random() * 1.6,
            (Math.random() - 0.5) * 2.4
          ),
          life: 1.0,
        });
      }
    }

    function spawnJumpBurst(pos: THREE.Vector3) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const m = new THREE.Mesh(trailGeo, trailMat);
        m.position.set(pos.x + Math.cos(a) * 0.35, pos.y + 0.15, pos.z + Math.sin(a) * 0.35);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(a) * 2.4, 0.9 + Math.random() * 0.8, Math.sin(a) * 2.4),
          life: 0.5,
        });
      }
    }

    function spawnTrailSparkle(pos: THREE.Vector3) {
      const m = new THREE.Mesh(trailGeo, trailMat);
      m.position.set(
        pos.x + (Math.random() - 0.5) * 0.4,
        pos.y + 0.15 + Math.random() * 0.25,
        pos.z + (Math.random() - 0.5) * 0.4
      );
      scene.add(m);
      particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.9, (Math.random() - 0.5) * 0.5),
        life: 0.55,
      });
    }

    const emoteColors = [0xfef08a, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c];
    const emoteMats = emoteColors.map((col) => new THREE.MeshBasicMaterial({ color: col }));
    function spawnEmoteBurst(pos: THREE.Vector3) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const m = new THREE.Mesh(trailGeo, emoteMats[i % emoteMats.length]);
        m.position.set(pos.x + Math.cos(a) * 0.3, pos.y + 0.9, pos.z + Math.sin(a) * 0.3);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            Math.cos(a) * (3.2 + (i % 3) * 1.1),
            3.2 + (i % 4) * 1.1,
            Math.sin(a) * (3.2 + (i % 3) * 1.1)
          ),
          life: 1.15,
        });
      }
    }

    const blastColors = [0xef4444, 0xf97316, 0xfde047, 0x475569];
    const blastMats = blastColors.map((col) => new THREE.MeshBasicMaterial({ color: col }));
    function spawnExplosionBurst(pos: THREE.Vector3) {
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2;
        const m = new THREE.Mesh(heartGeo, blastMats[i % blastMats.length]);
        m.position.set(pos.x + Math.cos(a) * 0.4, pos.y + 0.7, pos.z + Math.sin(a) * 0.4);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            Math.cos(a) * (4.5 + (i % 4) * 1.5),
            4.5 + (i % 5) * 1.6,
            Math.sin(a) * (4.5 + (i % 4) * 1.5)
          ),
          life: 1.35,
        });
      }
    }

    // Lumi Pet Actor
    const kiboRig = createKiboPet(isSoftwareGl);
    applyKiboCustomization(kiboRig, customization);
    kiboRig.root.position.set(0, 0, 1.8);
    scene.add(kiboRig.root);
    rigRef.current = kiboRig;

    // 2 Identical Clone NPCs inside the Quiz Cave Stadium!
    interface ArenaCloneNpc {
      rig: KiboRig;
      x: number;
      y: number;
      z: number;
      velY: number;
      rotY: number;
      targetTileIdx: number;
      nextDecisionAt: number;
      reaction: PetReaction;
      reactionTimer: number;
      inWater: boolean;
    }
    const arenaClones: ArenaCloneNpc[] = [];
    for (let cIdx = 0; cIdx < 2; cIdx++) {
      const cRig = createKiboPet(isSoftwareGl);
      applyKiboCustomization(cRig, customization);
      cRig.root.position.set(cIdx === 0 ? -2.5 : 2.5, 0.15, -126.4);
      cRig.root.rotation.y = Math.PI;
      stadiumGroup.add(cRig.root);
      arenaClones.push({
        rig: cRig,
        x: cIdx === 0 ? -2.5 : 2.5,
        y: 0.15,
        z: -126.4,
        velY: 0,
        rotY: Math.PI,
        targetTileIdx: cIdx === 0 ? 5 : 10,
        nextDecisionAt: 0,
        reaction: 'idle',
        reactionTimer: 0,
        inWater: false,
      });
    }
    clonesRef.current = arenaClones.map((c) => c.rig);

    // 35-Obstacle Sky Parkour Realm (isolated West realm centered at X = -160)
    const parkourArena = buildParkourArena(maxAniso, disposableTextures, clickableMeshes);
    scene.add(parkourArena.group);

    // =========================================================================
    // QUIZ ARENA & PARKOUR CONTROLLERS + REALM SWITCHING
    // =========================================================================
    let activeRealm: 'park' | 'quizCave' | 'parkour' = 'park';
    let portalCooldown = 0;
    let quizPhase: QuizArenaPhase = 'idle';
    let quizRound = 0;
    const QUIZ_TOTAL_ROUNDS = 5;
    let quizScore = 0;
    let quizTimer = 0;
    let quizLastWholeSec = -1;
    let quizWasCorrect: boolean | null = null;
    let quizDeck: QuizArenaQuestion[] = [];
    let currentQuizQ: QuizArenaQuestion = QUIZ_ARENA_QUESTIONS[0];
    let splashRippleTimer = 0;

    let parkourCurrentObs = 0;
    let parkourLastSafeObsIdx = 0;
    let parkourWrongCount = 0;
    let parkourFeedback: string | null = null;
    let parkourFeedbackTimer = 0;
    let parkourActiveQ: ParkourQuestion | null = null;
    const parkourUsedQIds = new Set<string>();
    const parkourClearedCheckpoints = new Set<number>();
    let parkourCheckpointCooldown = 0;
    let isClimbingLadder = false;
    let climbStepAccum = 0;
    let parkourBounceCooldown = 0;
    let parkourCompleted = false;

    const waterSplashMats = [0x38bdf8, 0xbae6fd, 0xffffff].map(
      (col) => new THREE.MeshBasicMaterial({ color: col })
    );
    function spawnWaterSplash(pos: THREE.Vector3) {
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const m = new THREE.Mesh(trailGeo, waterSplashMats[i % waterSplashMats.length]);
        m.position.set(pos.x + Math.cos(a) * 0.35, -2.05, pos.z + Math.sin(a) * 0.35);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            Math.cos(a) * (2.6 + (i % 4) * 0.9),
            4.6 + (i % 5) * 1.1,
            Math.sin(a) * (2.6 + (i % 4) * 0.9)
          ),
          life: 1.05,
        });
      }
      splashRing.position.set(pos.x, -2.14, pos.z);
      splashRing.scale.setScalar(0.5);
      splashRingMat.opacity = 0.92;
      splashRing.visible = true;
      splashRippleTimer = 1.0;
    }

    const redrawJumbotronAndTiles = () => {
      // Draw giant rainbow stadium screen
      const w = jumbotronCanvas.width;
      const h = jumbotronCanvas.height;
      const bgGrad = jumboCtx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#FDE047');
      bgGrad.addColorStop(0.55, '#FACC15');
      bgGrad.addColorStop(1, '#FB923C');
      jumboCtx.fillStyle = bgGrad;
      jumboCtx.fillRect(0, 0, w, h);

      // Subtle diagonal sunburst stripes
      jumboCtx.fillStyle = 'rgba(255,255,255,0.13)';
      for (let s = -4; s < 14; s++) {
        jumboCtx.beginPath();
        jumboCtx.moveTo(s * 95, 0);
        jumboCtx.lineTo(s * 95 + 44, 0);
        jumboCtx.lineTo(s * 95 - 50, h);
        jumboCtx.lineTo(s * 95 - 94, h);
        jumboCtx.closePath();
        jumboCtx.fill();
      }

      if (quizPhase === 'idle') {
        jumboCtx.fillStyle = '#4C1D95';
        jumboCtx.beginPath();
        jumboCtx.roundRect(48, 42, w - 96, h - 84, 34);
        jumboCtx.fill();
        jumboCtx.fillStyle = '#FEF08A';
        jumboCtx.font = '900 54px Fredoka, Nunito, sans-serif';
        jumboCtx.textAlign = 'center';
        jumboCtx.textBaseline = 'middle';
        jumboCtx.fillText('🏆 ¡ESTADIO CUEVA QUIZ! 🌈', w / 2, 165);
        jumboCtx.fillStyle = '#FFFFFF';
        jumboCtx.font = '800 34px Fredoka, Nunito, sans-serif';
        jumboCtx.fillText('Párate en el piso correcto antes que desaparezca', w / 2, 255);
        jumboCtx.fillStyle = '#67E8F9';
        jumboCtx.font = '900 38px Fredoka, Nunito, sans-serif';
        jumboCtx.fillText('Presiona ¡EMPEZAR RETO! o salta a la pista', w / 2, 345);
      } else {
        // Top header bar: Category + Round + Timer Circle
        jumboCtx.fillStyle = '#4C1D95';
        jumboCtx.beginPath();
        jumboCtx.roundRect(32, 24, 360, 56, 20);
        jumboCtx.fill();
        jumboCtx.fillStyle = '#FFFFFF';
        jumboCtx.font = '800 28px Fredoka, Nunito, sans-serif';
        jumboCtx.textAlign = 'center';
        jumboCtx.textBaseline = 'middle';
        jumboCtx.fillText(currentQuizQ.category.toUpperCase(), 212, 53);

        jumboCtx.fillStyle = '#0F172A';
        jumboCtx.beginPath();
        jumboCtx.roundRect(410, 24, 210, 56, 20);
        jumboCtx.fill();
        jumboCtx.fillStyle = '#FEF08A';
        jumboCtx.fillText(`RONDA ${quizRound}/${QUIZ_TOTAL_ROUNDS}`, 515, 53);

        const secDisplay =
          quizPhase === 'countdown' ? Math.max(0, Math.ceil(quizTimer)) : quizPhase === 'victory' ? '🏆' : quizPhase === 'lost_water' ? '💦' : '✓';
        jumboCtx.fillStyle =
          quizPhase === 'countdown' && quizTimer <= 3 ? '#EF4444' : '#0284C7';
        jumboCtx.beginPath();
        jumboCtx.arc(w - 78, 56, 38, 0, Math.PI * 2);
        jumboCtx.fill();
        jumboCtx.strokeStyle = '#FFFFFF';
        jumboCtx.lineWidth = 6;
        jumboCtx.stroke();
        jumboCtx.fillStyle = '#FFFFFF';
        jumboCtx.font = '900 40px Fredoka, Nunito, sans-serif';
        jumboCtx.fillText(String(secDisplay), w - 78, 58);

        // Main question banner box
        jumboCtx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        jumboCtx.beginPath();
        jumboCtx.roundRect(36, 98, w - 72, 232, 30);
        jumboCtx.fill();
        jumboCtx.strokeStyle = '#7C3AED';
        jumboCtx.lineWidth = 8;
        jumboCtx.stroke();

        jumboCtx.font = '82px sans-serif';
        jumboCtx.textAlign = 'center';
        jumboCtx.fillText(currentQuizQ.iconEmoji, w / 2, 165);

        // Word-wrap question nicely inside giant screen
        jumboCtx.fillStyle = '#0F172A';
        jumboCtx.font = '900 40px Fredoka, Nunito, sans-serif';
        const words = currentQuizQ.promptEs.split(' ');
        const lines: string[] = [];
        let cur = '';
        for (const wd of words) {
          const test = cur ? `${cur} ${wd}` : wd;
          if (jumboCtx.measureText(test).width > w - 130) {
            lines.push(cur);
            cur = wd;
          } else {
            cur = test;
          }
        }
        if (cur) lines.push(cur);
        lines.slice(0, 2).forEach((ln, li) => {
          jumboCtx.fillText(ln, w / 2, (lines.length === 1 ? 268 : 244 + li * 48));
        });

        // Bottom 4 answer strip
        const cardW = (w - 96) / 4;
        currentQuizQ.options.forEach((opt, oi) => {
          const ox = 36 + oi * (cardW + 8);
          const oy = 350;
          const highlightCorrect = quizPhase === 'reveal' && oi === currentQuizQ.correctIndex;
          jumboCtx.fillStyle = highlightCorrect
            ? '#16A34A'
            : quizPhase === 'reveal'
            ? 'rgba(100,116,139,0.55)'
            : TILE_BADGE_COLORS[oi];
          jumboCtx.beginPath();
          jumboCtx.roundRect(ox, oy, cardW, 134, 22);
          jumboCtx.fill();
          jumboCtx.strokeStyle = '#FFFFFF';
          jumboCtx.lineWidth = highlightCorrect ? 8 : 5;
          jumboCtx.stroke();

          jumboCtx.font = '46px sans-serif';
          jumboCtx.fillText(opt.emoji ?? TILE_LETTERS[oi], ox + cardW / 2, oy + 46);
          jumboCtx.fillStyle = '#FFFFFF';
          jumboCtx.font = '900 30px Fredoka, Nunito, sans-serif';
          jumboCtx.fillText(opt.label, ox + cardW / 2, oy + 100);
        });
      }
      jumbotronTex.needsUpdate = true;

      // Redraw the 4 Floor Option Textures (so all 16 tiles look ultra-crisp!)
      currentQuizQ.options.forEach((opt, oi) => {
        const c = optionTileCanvases[oi];
        const ctx = c.getContext('2d')!;
        const isCorrectReveal = quizPhase === 'reveal' && oi === currentQuizQ.correctIndex;
        ctx.fillStyle = isCorrectReveal ? '#16A34A' : '#6D28D9';
        ctx.fillRect(0, 0, 256, 256);

        // Inner glossy rounded panel
        ctx.fillStyle = isCorrectReveal ? '#22C55E' : '#8B5CF6';
        ctx.beginPath();
        ctx.roundRect(14, 14, 228, 228, 30);
        ctx.fill();
        ctx.strokeStyle = isCorrectReveal ? '#FEF08A' : TILE_BADGE_COLORS[oi];
        ctx.lineWidth = 10;
        ctx.stroke();

        // Corner letter pill
        ctx.fillStyle = TILE_BADGE_COLORS[oi];
        ctx.beginPath();
        ctx.roundRect(24, 24, 48, 44, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 28px Fredoka, Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(TILE_LETTERS[oi], 48, 47);

        // Big Option Emoji & Crisp Bold Text
        ctx.font = '78px sans-serif';
        ctx.fillText(opt.emoji ?? '⭐', 128, 108);
        ctx.fillStyle = '#FFFFFF';
        const fontSize = opt.label.length > 9 ? 30 : opt.label.length > 6 ? 36 : 42;
        ctx.font = `900 ${fontSize}px Fredoka, Nunito, sans-serif`;
        ctx.fillText(opt.label, 128, 198);

        optionTileTextures[oi].needsUpdate = true;
      });
    };

    const emitQuizHudState = () => {
      callbacksRef.current.onQuizArenaStateChange({
        inArena: activeRealm === 'quizCave',
        phase: quizPhase,
        round: quizRound,
        totalRounds: QUIZ_TOTAL_ROUNDS,
        score: quizScore,
        timeLeft: Math.max(0, Math.ceil(quizTimer)),
        category: currentQuizQ.category,
        prompt: currentQuizQ.promptEs,
        icon: currentQuizQ.iconEmoji,
        options: currentQuizQ.options,
        correctIndex: currentQuizQ.correctIndex,
        wasCorrect: quizWasCorrect,
      });
    };

    const resetTilesAndAssignOptions = () => {
      // Distribute 4 copies of each option [0,1,2,3] across the 16 tiles with Fisher-Yates shuffle
      const bag = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      arenaTiles.forEach((tile, idx) => {
        tile.optionIdx = bag[idx];
        tile.active = true;
        tile.falling = false;
        tile.fallVel = 0;
        tile.group.visible = true;
        tile.group.position.set(tile.x, 0, tile.z);
        tile.group.rotation.set(0, 0, 0);
        tile.group.scale.setScalar(1);
        tile.topMesh.material = optionTileMaterials[tile.optionIdx];
        const bm = tile.bodyMesh.material as THREE.MeshPhysicalMaterial;
        bm.color.set(0x7c3aed);
        bm.emissive.set(0x6d28d9);
        bm.emissiveIntensity = 0.45;
      });
      redrawJumbotronAndTiles();
    };

    const assignCloneTargetsForRound = () => {
      const correctIndices = arenaTiles
        .filter((t) => t.optionIdx === currentQuizQ.correctIndex)
        .map((t) => t.idx);
      const anyIndices = arenaTiles.map((t) => t.idx);
      arenaClones.forEach((cl, cIdx) => {
        cl.inWater = false;
        cl.velY = 0;
        cl.y = 0.08;
        cl.reaction = 'idle';
        cl.reactionTimer = 0;
        if (cl.z > -131.5 || cl.y < -0.5) {
          const spawnTile = arenaTiles[cIdx === 0 ? 6 : 9];
          cl.x = spawnTile.x;
          cl.z = spawnTile.z;
        }
        const pickCorrect = cIdx === 0 ? Math.random() < 0.72 : Math.random() < 0.45;
        const pool = pickCorrect && correctIndices.length > 0 ? correctIndices : anyIndices;
        cl.targetTileIdx = pool[Math.floor(Math.random() * pool.length)];
        cl.nextDecisionAt = 2.4 + cIdx * 1.1;
      });
    };

    const startQuizRound = (roundNum: number) => {
      if (roundNum === 1 || quizDeck.length === 0) {
        const shuffled = [...QUIZ_ARENA_QUESTIONS];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        quizDeck = shuffled;
      }
      currentQuizQ = quizDeck[(roundNum - 1) % quizDeck.length];
      quizRound = roundNum;
      quizPhase = 'countdown';
      quizTimer = 8.5;
      quizLastWholeSec = 9;
      quizWasCorrect = null;
      resetTilesAndAssignOptions();
      assignCloneTargetsForRound();
      emitQuizHudState();
      callbacksRef.current.onQuizVoicePrompt?.(currentQuizQ.promptEs);
    };

    const isQuizChallengeLocked = () =>
      activeRealm === 'quizCave' &&
      (quizPhase === 'countdown' || quizPhase === 'reveal' || quizPhase === 'lost_water');

    const emitParkourHudState = () => {
      const curObs =
        parkourCurrentObs > 0 ? parkourArena.obstacles[parkourCurrentObs - 1] : undefined;
      callbacksRef.current.onParkourStateChange({
        inParkour: activeRealm === 'parkour',
        active: activeRealm === 'parkour' && !parkourCompleted,
        completed: parkourCompleted,
        currentObstacle: parkourCurrentObs,
        totalObstacles: 35,
        obstacleKind: curObs?.kind ?? 'platform',
        activeQuestion: parkourActiveQ,
        doorPrompt: curObs?.doors && !curObs.doors.solved ? curObs.doors.puzzle.clueEs : null,
        feedback: parkourFeedback,
        wrongCount: parkourWrongCount,
      });
    };

    const applyQuizSkyAndLighting = () => {
      skyUniforms.topColor.value.set(0x0284c7);
      skyUniforms.bottomColor.value.set(0xa5f3fc);
      scene.background = new THREE.Color(0x7dd3fc);
      scene.fog = new THREE.Fog(0xbae6fd, 68, 175);
      hemi.color.set(0xf0f9ff);
      hemi.groundColor.set(0x38bdf8);
    };

    const applyParkourSkyAndLighting = () => {
      skyUniforms.topColor.value.set(0x1e1b4b);
      skyUniforms.bottomColor.value.set(0x7dd3fc);
      scene.background = new THREE.Color(0x6366f1);
      scene.fog = new THREE.Fog(0xa5b4fc, 85, 230);
      hemi.color.set(0xf0f9ff);
      hemi.groundColor.set(0x38bdf8);
    };

    let jumpsUsed = 0;
    let somersaultTimer = 0;
    const SOMERSAULT_DUR = 0.56;

    const teleportToParkourObstacle = (obsId: number) => {
      isClimbingLadder = false;
      jumpsUsed = 0;
      somersaultTimer = 0;
      kiboVelY = 0;
      launchVelX = 0;
      launchVelZ = 0;
      isJumping = false;
      clickMoveTarget = null;
      targetRing.visible = false;
      if (obsId <= 0) {
        kiboRig.root.position.set(PARKOUR_ORIGIN_X, 0.15, PARKOUR_START_Z);
        kiboRig.root.rotation.y = Math.PI;
        return;
      }
      const target = parkourArena.obstacles[Math.min(34, Math.max(0, obsId - 1))];
      if (target) {
        const spawnZ = target.doors ? target.z + 1.85 : target.z;
        kiboRig.root.position.set(target.x, target.topY + 0.14, spawnZ);
        kiboRig.root.rotation.y = Math.PI;
      }
    };

    const startNewQuizChallenge = () => {
      quizScore = 0;
      // Hide purple lobby deck & spawn player cleanly on center of tile [1,1] (-1.925, -136.35)!
      entryDeckGroup.visible = false;
      kiboRig.root.position.set(-1.925, 0.08, -136.35);
      kiboRig.root.rotation.y = Math.PI;
      arenaClones.forEach((cl, cIdx) => {
        const spawnTile = arenaTiles[cIdx === 0 ? 6 : 9];
        cl.x = spawnTile.x;
        cl.y = 0.08;
        cl.z = spawnTile.z;
        cl.rig.root.position.set(cl.x, cl.y, cl.z);
        cl.rig.root.rotation.y = Math.PI;
        cl.inWater = false;
      });
      kiboVelY = 0;
      launchVelX = 0;
      launchVelZ = 0;
      isJumping = false;
      jumpsUsed = 0;
      somersaultTimer = 0;
      clickMoveTarget = null;
      targetRing.visible = false;
      stateRef.current.reaction = 'happy';
      stateRef.current.reactionTimer = 0.8;
      startQuizRound(1);
      soundEngine.playPop();
    };

    const switchRealm = (nextRealm: 'park' | 'quizCave' | 'parkour', parkourVictoryFly = false) => {
      if (activeRealm === nextRealm) return;
      const prevRealm = activeRealm;
      activeRealm = nextRealm;
      portalCooldown = 1.6;
      clickMoveTarget = null;
      targetRing.visible = false;
      launchVelX = 0;
      launchVelZ = 0;
      kiboVelY = 0;
      isJumping = false;
      jumpsUsed = 0;
      somersaultTimer = 0;
      isClimbingLadder = false;
      isRidingSwing = false;

      if (nextRealm === 'quizCave') {
        parkWorldGroup.visible = false;
        parkourArena.group.visible = false;
        stadiumGroup.visible = true;
        entryDeckGroup.visible = true;
        skyStarsMesh.visible = false;
        cometGroup.visible = false;
        applyQuizSkyAndLighting();

        kiboRig.root.position.set(0, 0.15, -126.4);
        kiboRig.root.rotation.y = Math.PI;
        arenaClones.forEach((cl, cIdx) => {
          cl.x = cIdx === 0 ? -2.5 : 2.5;
          cl.y = 0.15;
          cl.z = -126.4;
          cl.rotY = Math.PI;
          cl.inWater = false;
          cl.reaction = 'idle';
          cl.rig.root.position.set(cl.x, cl.y, cl.z);
          cl.rig.root.rotation.y = Math.PI;
        });
        camYaw = 0;
        camPitch = 0.44;
        camDist = 13.5;
        camera.position.set(0, 8.2, -113.5);

        quizPhase = 'idle';
        quizRound = 0;
        quizScore = 0;
        quizTimer = 0;
        quizWasCorrect = null;
        resetTilesAndAssignOptions();
        spawnEmoteBurst(kiboRig.root.position);
        soundEngine.playUnlock();
        emitQuizHudState();
        emitParkourHudState();
      } else if (nextRealm === 'parkour') {
        parkWorldGroup.visible = false;
        stadiumGroup.visible = false;
        parkourArena.group.visible = true;
        skyStarsMesh.visible = false;
        cometGroup.visible = false;
        applyParkourSkyAndLighting();

        parkourCurrentObs = 0;
        parkourLastSafeObsIdx = 0;
        parkourWrongCount = 0;
        parkourFeedback = null;
        parkourFeedbackTimer = 0;
        parkourActiveQ = null;
        parkourCompleted = false;
        parkourClearedCheckpoints.clear();
        parkourArena.refreshDoors();
        teleportToParkourObstacle(0);
        camYaw = 0;
        camPitch = 0.42;
        camDist = 12.2;
        camera.position.set(PARKOUR_ORIGIN_X, 6.8, PARKOUR_START_Z + 12);

        spawnEmoteBurst(kiboRig.root.position);
        soundEngine.playUnlock();
        emitQuizHudState();
        emitParkourHudState();
      } else {
        stadiumGroup.visible = false;
        parkourArena.group.visible = false;
        parkWorldGroup.visible = true;
        skyStarsMesh.visible = true;
        cometGroup.visible = true;
        themeUpdateRef.current?.(customization.worldTheme);

        if (parkourVictoryFly) {
          kiboRig.root.position.set(-14.5, 13.5, 13.0);
          kiboRig.root.rotation.y = Math.PI * 0.72;
          launchVelX = 8.4;
          launchVelZ = -8.2;
          kiboVelY = 6.2;
          isJumping = true;
          jumpsUsed = 1;
          somersaultTimer = SOMERSAULT_DUR;
          camYaw = 0;
          camPitch = 0.46;
          camDist = 13.5;
          camera.position.set(-22, 18, 22);
          stateRef.current.reaction = 'emote';
          stateRef.current.reactionTimer = 3.0;
          spawnEmoteBurst(kiboRig.root.position);
          soundEngine.playParkourVictory();
        } else if (prevRealm === 'parkour') {
          kiboRig.root.position.set(-18.0, 0, 0);
          kiboRig.root.rotation.y = Math.PI / 2;
          camYaw = 0;
          camPitch = 0.46;
          camDist = 12.5;
          camera.position.set(-8.0, 8.0, 9.0);
          soundEngine.playPop();
        } else {
          kiboRig.root.position.set(0, 0, -18.2);
          kiboRig.root.rotation.y = 0;
          camYaw = 0;
          camPitch = 0.46;
          camDist = 12.5;
          camera.position.set(0, 8.0, -5.0);
          soundEngine.playPop();
        }

        quizPhase = 'idle';
        parkourActiveQ = null;
        emitQuizHudState();
        emitParkourHudState();
      }
    };

    themeUpdateRef.current = (theme: PetCustomization['worldTheme']) => {
      const nextTex = createGroundTexture(theme, maxAniso);
      const nextBump = createGroundBumpTexture(theme, maxAniso);
      const nextNorm = createGroundNormalTexture(theme, maxAniso);
      const nextRough = createGroundRoughnessTexture(theme, maxAniso);
      groundMat.map = nextTex;
      groundMat.bumpMap = nextBump;
      groundMat.normalMap = nextNorm;
      groundMat.roughnessMap = nextRough;
      groundMat.needsUpdate = true;
      groundTex.dispose();
      groundBumpTex.dispose();
      groundNormalTex.dispose();
      groundRoughTex.dispose();
      groundTex = nextTex;
      groundBumpTex = nextBump;
      groundNormalTex = nextNorm;
      groundRoughTex = nextRough;
      applyGrassThemeColors(theme);

      if (activeRealm === 'quizCave') {
        applyQuizSkyAndLighting();
        return;
      }
      if (activeRealm === 'parkour') {
        applyParkourSkyAndLighting();
        return;
      }

      if (theme === 'space') {
        skyUniforms.topColor.value.set(0x0f172a);
        skyUniforms.bottomColor.value.set(0x1e293b);
        scene.background = new THREE.Color(0x0f172a);
        scene.fog = new THREE.Fog(0x1e293b, 54, 148);
        plazaMat.color.set(0x334155);
        hemi.color.set(0xbae6fd);
        hemi.groundColor.set(0x1e293b);
        sharedHillMats.forEach((m, idx) => m.color.set(idx % 2 === 0 ? 0x1e293b : 0x334155));
        sharedPeakMats.forEach((m, idx) => m.color.set(idx % 2 === 0 ? 0x1e293b : 0x334155));
      } else if (theme === 'toybox') {
        skyUniforms.topColor.value.set(0x38bdf8);
        skyUniforms.bottomColor.value.set(0xfef08a);
        scene.background = new THREE.Color(0xfef08a);
        scene.fog = new THREE.Fog(0xfef9c3, 54, 148);
        plazaMat.color.set(0xfda4af);
        hemi.color.set(0xfef9c3);
        hemi.groundColor.set(0xfde68a);
        sharedHillMats.forEach((m, idx) => m.color.set(idx % 2 === 0 ? 0xfbbf24 : 0xf472b6));
        sharedPeakMats.forEach((m, idx) => m.color.set(idx % 2 === 0 ? 0xfbbf24 : 0xf472b6));
      } else {
        skyUniforms.topColor.value.set(0x0284c7);
        skyUniforms.bottomColor.value.set(0xdbeafe);
        scene.background = new THREE.Color(0xbae6fd);
        scene.fog = new THREE.Fog(0xdbeafe, 54, 148);
        plazaMat.color.set(0xfef9c3);
        hemi.color.set(0xf0f9ff);
        hemi.groundColor.set(0x4ade80);
        sharedHillMats.forEach((m, idx) => m.color.set(hillColors[idx % hillColors.length]));
        sharedPeakMats[0].color.set(0x6ee7b7);
        sharedPeakMats[1].color.set(0x93c5fd);
      }
    };
    themeUpdateRef.current(customization.worldTheme);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Controls State
    const keys: Record<string, boolean> = {};
    let clickMoveTarget: THREE.Vector3 | null = null;
    let kiboVelY = 0;
    let launchVelX = 0;
    let launchVelZ = 0;
    let isJumping = false;
    let landSquash = 0;
    let isRidingSwing = false;
    let swingAngle = 0;
    let swingAngVel = 0;
    let lastSwingNear = false;
    let lastSwingRiding = false;
    let swingCooldown = 0;
    let camYaw = 0;
    let camPitch = 0.46;
    let camDist = 12.5;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;
    let isDraggingCam = false;
    let dragDistMoved = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let lastNearStation: ParkStationId | null = null;
    let trailAccumulator = 0;
    let trampGemCooldown = 0;
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const raycaster = new THREE.Raycaster();

    const mountSwing = () => {
      isRidingSwing = true;
      clickMoveTarget = null;
      targetRing.visible = false;
      isJumping = false;
      kiboVelY = 0;
      launchVelX = 0;
      launchVelZ = 0;
      swingAngle = -0.34;
      swingAngVel = 2.4;
      stateRef.current.reaction = 'happy';
      stateRef.current.reactionTimer = 2.2;
      spawnHearts(kiboRig.root.position);
      soundEngine.playJump();
    };

    const dismountSwing = (launchBoost = true) => {
      if (!isRidingSwing) return;
      isRidingSwing = false;
      swingCooldown = 0.7;
      kiboRig.bodyGroup.rotation.x = 0;
      if (launchBoost) {
        const fwdDir = swingAngVel >= 0 ? 1 : -1;
        const speedHoriz = 6.2 + Math.abs(swingAngVel) * 1.4;
        launchVelX = Math.sin(swingGroup.rotation.y) * fwdDir * speedHoriz;
        launchVelZ = Math.cos(swingGroup.rotation.y) * fwdDir * speedHoriz;
        kiboVelY = 10.4;
        isJumping = true;
        spawnJumpBurst(kiboRig.root.position);
        soundEngine.playJump();
      } else {
        kiboRig.root.position.y = 0;
      }
    };

    const triggerJump = (boost = 8.4) => {
      if (activeRealm === 'parkour' && parkourActiveQ) return;
      if (isRidingSwing) {
        dismountSwing(true);
        return;
      }
      if (isClimbingLadder) {
        isClimbingLadder = false;
        kiboVelY = boost * 0.92;
        isJumping = true;
        jumpsUsed = 1;
        spawnJumpBurst(kiboRig.root.position);
        soundEngine.playJump();
        return;
      }
      if (!isJumping) {
        jumpsUsed = 1;
        kiboVelY = boost;
        isJumping = true;
        spawnJumpBurst(kiboRig.root.position);
        soundEngine.playJump();
      } else if (jumpsUsed < 2) {
        jumpsUsed = 2;
        kiboVelY = 8.9;
        somersaultTimer = SOMERSAULT_DUR;
        spawnJumpBurst(kiboRig.root.position);
        spawnEmoteBurst(kiboRig.root.position);
        soundEngine.playDoubleJumpFlip();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if ((e.target as HTMLElement)?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      keys[e.code] = true;
      if (e.code === 'Space') {
        triggerJump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const getPinchDistance = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size >= 2) {
        isDraggingCam = false;
        lastPinchDist = getPinchDistance();
        return;
      }
      isDraggingCam = true;
      dragDistMoved = 0;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size >= 2) {
        const nextDist = getPinchDistance();
        if (nextDist !== null && lastPinchDist !== null) {
          const delta = lastPinchDist - nextDist;
          camDist = THREE.MathUtils.clamp(camDist + delta * 0.03, 7, 20);
        }
        lastPinchDist = nextDist;
        return;
      }
      if (!isDraggingCam) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragDistMoved += Math.abs(dx) + Math.abs(dy);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      if (dragDistMoved > 6) {
        camYaw -= dx * 0.006;
        camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.004, 0.25, 0.95);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const hadPointer = activePointers.has(e.pointerId);
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = null;
      const wasClick = hadPointer && isDraggingCam && dragDistMoved < 14;
      isDraggingCam = false;
      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);

      const kiboHits = raycaster.intersectObject(kiboRig.root, true);
      if (kiboHits.length > 0) {
        stateRef.current.reaction = 'happy';
        stateRef.current.reactionTimer = 1.8;
        spawnHearts(kiboRig.root.position);
        soundEngine.playPetGiggle();
        callbacksRef.current.onPetTap();
        return;
      }

      const stationHits = raycaster.intersectObjects(clickableMeshes, false).filter((h) => {
        let obj: THREE.Object3D | null = h.object;
        while (obj) {
          if (!obj.visible) return false;
          obj = obj.parent;
        }
        return true;
      });
      if (stationHits.length > 0) {
        const hitObj = stationHits[0].object;
        if (hitObj.userData.arenaAction === 'exit' && entryDeckGroup.visible) {
          switchRealm('park');
          return;
        }
        if (hitObj.userData.parkourAction === 'exit') {
          switchRealm('park');
          return;
        }
        if (hitObj.userData.arenaTilePos && activeRealm === 'quizCave' && quizPhase !== 'lost_water') {
          const tp = hitObj.userData.arenaTilePos as { x: number; z: number };
          clickMoveTarget = new THREE.Vector3(tp.x, 0, tp.z);
          targetRing.position.set(tp.x, 0.04, tp.z);
          targetRing.visible = true;
          return;
        }
        if (hitObj.userData.interactable === 'swing') {
          if (isRidingSwing) {
            dismountSwing(true);
          } else {
            const dSwing = Math.hypot(
              swingGroup.position.x - kiboRig.root.position.x,
              swingGroup.position.z - kiboRig.root.position.z
            );
            if (dSwing < 4.5 && swingCooldown <= 0) {
              mountSwing();
            } else {
              clickMoveTarget = new THREE.Vector3(swingGroup.position.x, 0, swingGroup.position.z);
              targetRing.position.set(clickMoveTarget.x, 0.07, clickMoveTarget.z);
              targetRing.visible = true;
              soundEngine.playPop();
            }
          }
          return;
        }
        if (hitObj.userData.station === 'quizcave') {
          switchRealm('quizCave');
          return;
        }
        if (hitObj.userData.station === 'parkour') {
          switchRealm('parkour');
          return;
        }
        if (hitObj.userData.station) {
          const stId = hitObj.userData.station as ParkStationId;
          soundEngine.playUiClick();
          callbacksRef.current.onSelectStation(stId);
          return;
        }
      }

      if (raycaster.ray.intersectPlane(groundPlane, _targetPos)) {
        if (
          isPointWalkable(
            _targetPos.x,
            _targetPos.z,
            activeRealm,
            isQuizChallengeLocked()
          )
        ) {
          clickMoveTarget = _targetPos.clone();
          targetRing.position.set(clickMoveTarget.x, 0.07, clickMoveTarget.z);
          targetRing.visible = true;
        }
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      lastPinchDist = null;
      isDraggingCam = false;
    };

    const onWheel = (e: WheelEvent) => {
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.01, 7, 20);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    canvasEl.addEventListener('wheel', onWheel, { passive: true });

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const lumiBodyRadius = 0.36;
    let currentGroundY = 0;
    let footstepAccum = 0;

    const getGroundSurfaceAt = (px: number, py: number, pz: number): FootstepSurface => {
      if (activeRealm === 'quizCave') {
        return py < -0.9 ? 'water' : 'tile';
      }
      if (activeRealm === 'parkour') {
        return 'tile';
      }
      // Duck pond water
      if (Math.hypot(px - 6.2, pz - -9.2) <= 1.8 && py < 0.36) {
        return 'water';
      }
      // Wood surfaces: xylophone keys, benches, picnic basket, seesaw, slide tower
      if (Math.abs(px) <= 2.1 && Math.abs(pz - 3.2) <= 0.65) return 'wood';
      if (Math.hypot(px - 10.2, pz - 3.8) <= 1.45 && py > 0.25) return 'wood';
      if (Math.hypot(px - -11.0, pz - 10.5) <= 1.45 && py > 0.2) return 'wood';
      for (const bs of benchSpots) {
        if (Math.hypot(px - bs.x, pz - bs.z) <= 0.9 && py > 0.2) return 'wood';
      }
      // Stone surfaces: central plaza, fountain, station pads, stepping stones, swing stone pad, cave path
      if (Math.hypot(px, pz) <= 4.75) return 'stone';
      if (Math.hypot(px - 0, pz - -1.6) <= 1.95) return 'stone';
      if (Math.hypot(px - -6.4, pz - 5.2) <= 1.6) return 'stone';
      if (Math.abs(px) <= 2.3 && pz <= -19.0) return 'stone';
      if (Math.abs(pz) <= 2.3 && px <= -19.0) return 'stone';
      for (const st of STATIONS) {
        if (Math.hypot(px - st.x, pz - st.z) <= 2.25) return 'stone';
      }
      for (const sp of stoneFootstepZones) {
        if (Math.hypot(px - sp.x, pz - sp.z) <= sp.r) return 'stone';
      }
      for (const ro of rockOutcrops) {
        if (ro.inside && Math.hypot(px - ro.x, pz - ro.z) <= ro.scale * 1.05 && py > 0.2) {
          return 'stone';
        }
      }
      return 'grass';
    };

    const getSupportGroundY = (px: number, py: number, pz: number): number => {
      if (activeRealm === 'quizCave') {
        if (entryDeckGroup.visible && Math.abs(px) <= 7.65 && pz >= -130.65 && pz <= -123.4) {
          return 0;
        }
        // Solid safety deck during idle / countdown / victory so crossing tile seams never causes accidental drops
        if (
          (quizPhase === 'idle' || quizPhase === 'countdown' || quizPhase === 'victory') &&
          Math.abs(px) <= 7.8 &&
          pz >= -146.2 &&
          pz <= -130.5 &&
          py >= -0.6
        ) {
          return 0;
        }
        for (let i = 0; i < arenaTiles.length; i++) {
          const tile = arenaTiles[i];
          if (!tile.active) continue;
          if (Math.abs(px - tile.x) <= 1.98 && Math.abs(pz - tile.z) <= 1.98 && py >= -0.45) {
            return 0;
          }
        }
        return -2.18;
      }

      if (activeRealm === 'parkour') {
        if (
          Math.abs(px - PARKOUR_ORIGIN_X) <= 5.4 &&
          pz >= PARKOUR_START_Z - 3.7 &&
          pz <= PARKOUR_START_Z + 3.7 &&
          py >= -0.6
        ) {
          return 0;
        }
        let bestObsY = -12.5;
        for (let i = 0; i < parkourArena.obstacles.length; i++) {
          const obs = parkourArena.obstacles[i];
          if (obs.ladder) {
            // Lower apron in front of ladder
            if (
              Math.abs(px - obs.x) <= 1.95 &&
              Math.abs(pz - (obs.ladder.frontZ + 0.45)) <= 1.35 &&
              py >= obs.ladder.bottomY - 0.55 &&
              obs.ladder.bottomY > bestObsY
            ) {
              bestObsY = obs.ladder.bottomY;
            }
          }
          if (
            Math.abs(px - obs.x) <= obs.w / 2 + 0.25 &&
            Math.abs(pz - obs.z) <= obs.d / 2 + 0.25 &&
            py >= obs.topY - 0.55 &&
            obs.topY > bestObsY
          ) {
            bestObsY = obs.topY;
          }
        }
        return bestObsY;
      }

      let bestY = 0;
      for (let i = 0; i < colliders.length; i++) {
        const col = colliders[i];
        if (!col.standable) continue;
        if (py < col.topY - 0.34) continue;
        if (col.kind === 'circle') {
          if (Math.hypot(px - col.x, pz - col.z) <= col.radius + 0.16 && col.topY > bestY) {
            bestY = col.topY;
          }
        } else {
          const dx = px - col.x;
          const dz = pz - col.z;
          const cosR = Math.cos(col.rotY);
          const sinR = Math.sin(col.rotY);
          const lx = dx * cosR - dz * sinR;
          const lz = dx * sinR + dz * cosR;
          if (
            Math.abs(lx) <= col.halfW + 0.16 &&
            Math.abs(lz) <= col.halfD + 0.16 &&
            col.topY > bestY
          ) {
            bestY = col.topY;
          }
        }
      }
      return bestY;
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.06);
      const elapsed = clock.getElapsedTime();

      if (portalCooldown > 0) portalCooldown = Math.max(0, portalCooldown - dt);
      if (parkourCheckpointCooldown > 0) parkourCheckpointCooldown = Math.max(0, parkourCheckpointCooldown - dt);
      if (parkourBounceCooldown > 0) parkourBounceCooldown = Math.max(0, parkourBounceCooldown - dt);
      if (somersaultTimer > 0) somersaultTimer = Math.max(0, somersaultTimer - dt);
      if (parkourFeedbackTimer > 0) {
        parkourFeedbackTimer = Math.max(0, parkourFeedbackTimer - dt);
        if (parkourFeedbackTimer <= 0 && parkourFeedback) {
          parkourFeedback = null;
          emitParkourHudState();
        }
      }

      if (arenaCommandRef.current) {
        const cmd = arenaCommandRef.current;
        arenaCommandRef.current = null;
        if (cmd === 'enter') {
          switchRealm('quizCave');
        } else if (cmd === 'start' || cmd === 'retry') {
          if (activeRealm !== 'quizCave') switchRealm('quizCave');
          startNewQuizChallenge();
        } else if (cmd === 'exit') {
          switchRealm('park');
        }
      }

      if (parkourCommandRef.current) {
        const pCmd = parkourCommandRef.current;
        parkourCommandRef.current = null;
        if (pCmd.type === 'enter') {
          switchRealm('parkour');
        } else if (pCmd.type === 'exit') {
          switchRealm('park');
        } else if (pCmd.type === 'restart') {
          if (activeRealm !== 'parkour') switchRealm('parkour');
          else {
            parkourCurrentObs = 0;
            parkourLastSafeObsIdx = 0;
            parkourWrongCount = 0;
            parkourFeedback = null;
            parkourActiveQ = null;
            parkourCompleted = false;
            parkourClearedCheckpoints.clear();
            parkourArena.refreshDoors();
            teleportToParkourObstacle(0);
            emitParkourHudState();
          }
        } else if (pCmd.type === 'answer' && parkourActiveQ) {
          const isOk = pCmd.optionIndex === parkourActiveQ.correctIndex;
          const qObs = parkourCurrentObs;
          parkourActiveQ = null;
          if (isOk) {
            parkourClearedCheckpoints.add(qObs);
            parkourFeedback = '¡Excelente! Sigue saltando 🌟';
            parkourFeedbackTimer = 2.0;
            stateRef.current.reaction = 'arm_cheer';
            stateRef.current.reactionTimer = 2.0;
            spawnEmoteBurst(kiboRig.root.position);
            soundEngine.playExerciseSuccess();
          } else {
            parkourWrongCount += 1;
            const backTarget = Math.max(1, qObs - 2);
            parkourFeedback = '¡Ups! Retrocedes 2 obstáculos ⚠️';
            parkourFeedbackTimer = 2.6;
            parkourCheckpointCooldown = 1.1;
            parkourCurrentObs = backTarget;
            parkourLastSafeObsIdx = backTarget;
            stateRef.current.reaction = 'angry';
            stateRef.current.reactionTimer = 2.2;
            soundEngine.playParkourPenalty();
            teleportToParkourObstacle(backTarget);
          }
          emitParkourHudState();
        }
      }

      if (stateRef.current.reactionTimer > 0) {
        stateRef.current.reactionTimer = Math.max(0, stateRef.current.reactionTimer - dt);
      }

      if (landSquash > 0) {
        landSquash = Math.max(0, landSquash - dt * 4.2);
      }

      if (jumpTriggerRef.current) {
        jumpTriggerRef.current = false;
        if (quizPhase !== 'lost_water') triggerJump();
      }

      if (swingCooldown > 0) swingCooldown = Math.max(0, swingCooldown - dt);

      if (swingToggleRef.current) {
        swingToggleRef.current = false;
        if (activeRealm === 'park') {
          if (isRidingSwing) {
            dismountSwing(true);
          } else {
            const dSwing = Math.hypot(
              swingGroup.position.x - kiboRig.root.position.x,
              swingGroup.position.z - kiboRig.root.position.z
            );
            if (dSwing < 3.4 && swingCooldown <= 0) {
              mountSwing();
            }
          }
        }
      }

      if (mineBlastLaunchRef.current) {
        mineBlastLaunchRef.current = false;
        if (activeRealm !== 'park') switchRealm('park');
        isRidingSwing = false;
        clickMoveTarget = null;
        targetRing.visible = false;
        kiboRig.root.position.set(33.2, 0.35, 0);
        camera.position.set(34.5, 6.2, 11.5);
        spawnExplosionBurst(kiboRig.root.position);
        soundEngine.playExplosion();
        kiboVelY = 21.5;
        launchVelX = -15.5;
        launchVelZ = (Math.random() - 0.5) * 5.0;
        isJumping = true;
        stateRef.current.reaction = 'exploded';
        stateRef.current.reactionTimer = 3.2;
      }

      if (emoteTriggerRef.current) {
        const emoteType = emoteTriggerRef.current;
        emoteTriggerRef.current = null;
        if (emoteType === 'emote67') {
          stateRef.current.reaction = 'emote67';
          stateRef.current.reactionTimer = 2.6;
          spawnJumpBurst(kiboRig.root.position);
          soundEngine.playSixSevenGroove();
        } else if (emoteType === 'dance') {
          stateRef.current.reaction = 'dance';
          stateRef.current.reactionTimer = 2.6;
          spawnEmoteBurst(kiboRig.root.position);
          soundEngine.playPetGiggle();
        } else if (emoteType === 'happy') {
          stateRef.current.reaction = 'happy';
          stateRef.current.reactionTimer = 2.2;
          spawnHearts(kiboRig.root.position);
          soundEngine.playPetGiggle();
        } else {
          stateRef.current.reaction = 'emote';
          stateRef.current.reactionTimer = 2.2;
          if (!isJumping && !isRidingSwing) {
            kiboVelY = 7.2;
            isJumping = true;
          }
          spawnEmoteBurst(kiboRig.root.position);
          soundEngine.playLevelUp();
          soundEngine.playPetGiggle();
        }
      }

      const isSprinting =
        sprintRef.current || Boolean(keys['ShiftLeft'] || keys['ShiftRight']);

      let ix = joystickInputRef.current.x;
      let iz = joystickInputRef.current.y;
      if (keys['KeyW'] || keys['ArrowUp']) iz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;

      const inputMag = Math.hypot(ix, iz);
      let speedNorm = 0;

      if (isRidingSwing && activeRealm === 'park') {
        const motionMultSwing = stateRef.current.calmMotion ? 0.45 : 1.0;
        const pumpInput = Math.abs(iz) > 0.15 ? -iz * 5.8 : Math.cos(elapsed * 2.15) * 1.45;
        swingAngVel += (-Math.sin(swingAngle) * 6.8 + pumpInput) * dt * motionMultSwing;
        swingAngVel *= Math.pow(0.92, dt);
        swingAngle = THREE.MathUtils.clamp(swingAngle + swingAngVel * dt, -1.06, 1.06);
        swingPivot.rotation.x = swingAngle;
        swingPivot.updateMatrixWorld(true);
        swingSeatAnchor.getWorldPosition(_swingWorldPos);
        kiboRig.root.position.copy(_swingWorldPos);
        kiboRig.root.position.y -= 0.08;
        kiboRig.root.rotation.y = swingGroup.rotation.y;
      } else {
        swingPivot.rotation.x = Math.sin(elapsed * 1.4) * 0.08;

        const canMove =
          !(activeRealm === 'quizCave' && quizPhase === 'lost_water') &&
          !(activeRealm === 'parkour' && parkourActiveQ !== null);
        if (canMove && inputMag > 0.08) {
          clickMoveTarget = null;
          targetRing.visible = false;
          const nx = ix / Math.max(1, inputMag);
          const nz = iz / Math.max(1, inputMag);
          const cosY = Math.cos(camYaw);
          const sinY = Math.sin(camYaw);
          const moveX = nx * cosY + nz * sinY;
          const moveZ = -nx * sinY + nz * cosY;

          const moveSpeed = isSprinting ? 11.4 : 6.8;
          if (!isClimbingLadder) {
            kiboRig.root.position.x += moveX * moveSpeed * dt;
            kiboRig.root.position.z += moveZ * moveSpeed * dt;

            const desiredYaw = Math.atan2(moveX, moveZ);
            let diff = desiredYaw - kiboRig.root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            kiboRig.root.rotation.y += diff * Math.min(1, dt * 13);
          }
          speedNorm = Math.min(1, inputMag) * (isSprinting ? 1.38 : 1.0);
        } else if (canMove && clickMoveTarget) {
          const dx = clickMoveTarget.x - kiboRig.root.position.x;
          const dz = clickMoveTarget.z - kiboRig.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.25) {
            const moveSpeed = isSprinting ? 10.8 : 6.2;
            const vx = (dx / dist) * moveSpeed;
            const vz = (dz / dist) * moveSpeed;
            kiboRig.root.position.x += vx * dt;
            kiboRig.root.position.z += vz * dt;
            const desiredYaw = Math.atan2(vx, vz);
            let diff = desiredYaw - kiboRig.root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            kiboRig.root.rotation.y += diff * Math.min(1, dt * 13);
            speedNorm = isSprinting ? 1.3 : 0.9;
          } else {
            clickMoveTarget = null;
            targetRing.visible = false;
          }
        }

        // Apply airborne knockback velocity (e.g. blasted by Minesweeper explosion)
        if (Math.abs(launchVelX) > 0.05 || Math.abs(launchVelZ) > 0.05) {
          kiboRig.root.position.x += launchVelX * dt;
          kiboRig.root.position.z += launchVelZ * dt;
          const drag = kiboRig.root.position.y > 0.05 ? 0.88 : 0.015;
          launchVelX *= Math.pow(drag, dt);
          launchVelZ *= Math.pow(drag, dt);
        }

        // Colliders apply in Main Park
        if (activeRealm === 'park') {
          const charFootY = kiboRig.root.position.y;
          for (let i = 0; i < colliders.length; i++) {
            const col = colliders[i];
            if (charFootY >= col.topY - 0.22) continue;

            if (col.kind === 'circle') {
              const cdx = kiboRig.root.position.x - col.x;
              const cdz = kiboRig.root.position.z - col.z;
              const dist = Math.hypot(cdx, cdz);
              const minDist = col.radius + lumiBodyRadius;
              if (dist < minDist) {
                if (dist > 0.001) {
                  kiboRig.root.position.x = col.x + (cdx / dist) * minDist;
                  kiboRig.root.position.z = col.z + (cdz / dist) * minDist;
                } else {
                  kiboRig.root.position.z = col.z + minDist;
                }
              }
            } else {
              const dx = kiboRig.root.position.x - col.x;
              const dz = kiboRig.root.position.z - col.z;
              const cosR = Math.cos(col.rotY);
              const sinR = Math.sin(col.rotY);
              const lx = dx * cosR - dz * sinR;
              const lz = dx * sinR + dz * cosR;
              const cx = Math.max(-col.halfW, Math.min(col.halfW, lx));
              const cz = Math.max(-col.halfD, Math.min(col.halfD, lz));
              const nx = lx - cx;
              const nz = lz - cz;
              const distSq = nx * nx + nz * nz;
              if (distSq < lumiBodyRadius * lumiBodyRadius) {
                let pushLX = 0;
                let pushLZ = 0;
                if (distSq > 1e-6) {
                  const dist = Math.sqrt(distSq);
                  const push = lumiBodyRadius - dist;
                  pushLX = (nx / dist) * push;
                  pushLZ = (nz / dist) * push;
                } else {
                  const penX = col.halfW - Math.abs(lx);
                  const penZ = col.halfD - Math.abs(lz);
                  if (penX < penZ) {
                    pushLX = (lx >= 0 ? 1 : -1) * (penX + lumiBodyRadius);
                  } else {
                    pushLZ = (lz >= 0 ? 1 : -1) * (penZ + lumiBodyRadius);
                  }
                }
                kiboRig.root.position.x += pushLX * cosR + pushLZ * sinR;
                kiboRig.root.position.z += -pushLX * sinR + pushLZ * cosR;
              }
            }
          }
        }

        // Walkable boundary clamp for active realm
        const clampedPet = clampToParkBounds(
          kiboRig.root.position.x,
          kiboRig.root.position.z,
          0,
          activeRealm,
          isQuizChallengeLocked()
        );
        if (clampedPet.clamped) {
          kiboRig.root.position.x = clampedPet.x;
          kiboRig.root.position.z = clampedPet.z;
          launchVelX *= -0.4;
          launchVelZ *= -0.4;
        }

        // Portal Proximity Teleports!
        if (portalCooldown <= 0) {
          if (activeRealm === 'park') {
            if (Math.hypot(kiboRig.root.position.x - 0, kiboRig.root.position.z - -22.6) < 1.55) {
              switchRealm('quizCave');
            } else if (Math.hypot(kiboRig.root.position.x - -22.2, kiboRig.root.position.z) < 1.55) {
              switchRealm('parkour');
            }
          } else if (activeRealm === 'quizCave' && entryDeckGroup.visible) {
            if (Math.hypot(kiboRig.root.position.x - -5.6, kiboRig.root.position.z - -125.4) < 1.4) {
              switchRealm('park');
            }
          } else if (activeRealm === 'parkour') {
            if (
              Math.hypot(
                kiboRig.root.position.x - (PARKOUR_ORIGIN_X - 3.6),
                kiboRig.root.position.z - (PARKOUR_START_Z + 0.4)
              ) < 1.35
            ) {
              switchRealm('park');
            }
          }
        }

        // Running sparkle & aerodynamic sprint puffs
        if (speedNorm > 0.2 && !stateRef.current.calmMotion && !isClimbingLadder) {
          trailAccumulator += dt;
          const trailInterval = isSprinting ? 0.045 : 0.1;
          if (trailAccumulator > trailInterval) {
            trailAccumulator = 0;
            spawnTrailSparkle(kiboRig.root.position);
          }
        }

        // Surface-aware footsteps synchronized cleanly with stride cadence!
        if (speedNorm > 0.16 && !isJumping && !isClimbingLadder && Math.abs(kiboVelY) < 0.5) {
          footstepAccum += dt * (isSprinting ? 3.9 : 2.55);
          if (footstepAccum >= 1) {
            footstepAccum = 0;
            const surf = getGroundSurfaceAt(
              kiboRig.root.position.x,
              kiboRig.root.position.y,
              kiboRig.root.position.z
            );
            soundEngine.playFootstep(surf, isSprinting);
          }
        } else {
          footstepAccum = 0.65;
        }

        // Trampoline Super-Bounce (only in Park)
        if (activeRealm === 'park') {
          if (trampGemCooldown > 0) trampGemCooldown = Math.max(0, trampGemCooldown - dt);
          const trampDist = Math.hypot(
            trampoline.position.x - kiboRig.root.position.x,
            trampoline.position.z - kiboRig.root.position.z
          );
          if (trampDist < 1.3 && kiboRig.root.position.y < 0.35 && kiboVelY <= 0) {
            kiboVelY = 12.6;
            isJumping = true;
            jumpsUsed = 1;
            spawnJumpBurst(kiboRig.root.position);
            stateRef.current.reaction = 'excited';
            stateRef.current.reactionTimer = 1.4;
            soundEngine.playTrampolineBounce();
            if (trampGemCooldown <= 0) {
              trampGemCooldown = 4.5;
              callbacksRef.current.onTrampolineGem();
            }
          }
        }

        // 35-Obstacle Parkour Interactive Physics (Ladders, Moving Pads, Bounce Pads, 2-Door Gates, Checkpoints & Finish Fly-Home!)
        if (activeRealm === 'parkour') {
          parkourArena.updateVisuals(elapsed, dt, parkourClearedCheckpoints);

          // 1) Check climbable ladders
          let touchedLadderObs = null;
          for (let i = 0; i < parkourArena.obstacles.length; i++) {
            const obs = parkourArena.obstacles[i];
            if (!obs.ladder) continue;
            if (
              Math.abs(kiboRig.root.position.x - obs.ladder.x) <= 0.85 &&
              Math.abs(kiboRig.root.position.z - obs.ladder.frontZ) <= 0.95 &&
              kiboRig.root.position.y >= obs.ladder.bottomY - 0.35 &&
              kiboRig.root.position.y <= obs.ladder.topY + 0.15
            ) {
              touchedLadderObs = obs;
              break;
            }
          }

          if (touchedLadderObs && touchedLadderObs.ladder && (iz < -0.15 || isClimbingLadder)) {
            isClimbingLadder = true;
            isJumping = false;
            jumpsUsed = 0;
            somersaultTimer = 0;
            kiboVelY = 0;
            kiboRig.root.rotation.y = Math.PI;
            kiboRig.root.position.x = THREE.MathUtils.damp(
              kiboRig.root.position.x,
              touchedLadderObs.ladder.x,
              12,
              dt
            );
            const climbDir = iz < -0.1 ? 1 : iz > 0.2 ? -1 : 0;
            kiboRig.root.position.y += climbDir * 4.4 * dt;
            if (climbDir !== 0) {
              climbStepAccum += dt;
              if (climbStepAccum >= 0.22) {
                climbStepAccum = 0;
                soundEngine.playLadderClimbStep();
              }
            }
            if (kiboRig.root.position.y >= touchedLadderObs.ladder.topY - 0.08) {
              kiboRig.root.position.y = touchedLadderObs.ladder.topY + 0.08;
              kiboRig.root.position.z = touchedLadderObs.z + 0.8;
              isClimbingLadder = false;
              soundEngine.playPop();
            } else if (kiboRig.root.position.y < touchedLadderObs.ladder.bottomY) {
              kiboRig.root.position.y = touchedLadderObs.ladder.bottomY;
              isClimbingLadder = false;
            }
          } else {
            isClimbingLadder = false;
          }

          // 2) Carry player horizontally with standing moving platforms & handle door gates / bounce / progress / #35 finish!
          for (let i = 0; i < parkourArena.obstacles.length; i++) {
            const obs = parkourArena.obstacles[i];
            const onObsXZ =
              Math.abs(kiboRig.root.position.x - obs.x) <= obs.w / 2 + 0.25 &&
              Math.abs(kiboRig.root.position.z - obs.z) <= obs.d / 2 + 0.25;
            const onObsY = Math.abs(kiboRig.root.position.y - obs.topY) <= 0.35;

            if (obs.kind === 'moving' && onObsXZ && onObsY) {
              kiboRig.root.position.x += obs.x - obs.prevX;
            }

            if (obs.kind === 'bounce' && onObsXZ && onObsY && parkourBounceCooldown <= 0 && kiboVelY <= 0.5) {
              parkourBounceCooldown = 0.45;
              kiboVelY = 12.2;
              isJumping = true;
              jumpsUsed = 1;
              spawnJumpBurst(kiboRig.root.position);
              soundEngine.playTrampolineBounce();
            }

            if (obs.doors && onObsXZ && kiboRig.root.position.y >= obs.topY - 0.3 && !obs.doors.solved) {
              // Check crossing through door plane z = obs.z (from South +z side toward North -z)
              if (kiboRig.root.position.z <= obs.z + 0.45 && kiboRig.root.position.z >= obs.z - 0.85) {
                const chosenSide = kiboRig.root.position.x < obs.x ? 'left' : 'right';
                if (chosenSide === obs.doors.puzzle.correctSide) {
                  obs.doors.solved = true;
                  soundEngine.playDoorOpen();
                  spawnEmoteBurst(kiboRig.root.position);
                  parkourFeedback = '¡Puerta correcta abierta! 🚪✨';
                  parkourFeedbackTimer = 1.8;
                  stateRef.current.reaction = 'arm_cheer';
                  stateRef.current.reactionTimer = 1.5;
                  emitParkourHudState();
                } else {
                  // Wrong door bumps player back gently + warning feedback
                  kiboRig.root.position.z = obs.z + 1.55;
                  soundEngine.playParkourPenalty();
                  parkourFeedback = '¡Puerta bloqueada! Lee la pista 👀';
                  parkourFeedbackTimer = 1.8;
                  stateRef.current.reaction = 'worried';
                  stateRef.current.reactionTimer = 1.4;
                  emitParkourHudState();
                }
              }
            }

            if (onObsXZ && onObsY) {
              if (obs.id > parkourCurrentObs) {
                parkourCurrentObs = obs.id;
                parkourLastSafeObsIdx = obs.id;
                emitParkourHudState();
              } else if (obs.id > parkourLastSafeObsIdx) {
                parkourLastSafeObsIdx = obs.id;
              }

              // Every 3 obstacles -> Pause & Solve Math / General Knowledge Question!
              if (
                obs.id % 3 === 0 &&
                obs.id < 35 &&
                !parkourClearedCheckpoints.has(obs.id) &&
                !parkourActiveQ &&
                parkourCheckpointCooldown <= 0
              ) {
                parkourActiveQ = drawParkourQuestion(parkourUsedQIds);
                parkourFeedback = null;
                soundEngine.playQuizTick(false);
                emitParkourHudState();
                callbacksRef.current.onParkourVoicePrompt?.(parkourActiveQ.prompt);
              }

              // Obstacle #35 Finish -> Fly triumphantly back into the Central Park!
              if (obs.kind === 'finish' && kiboRig.root.position.z <= obs.z + 0.4 && !parkourCompleted) {
                parkourCompleted = true;
                switchRealm('park', true);
                callbacksRef.current.onCompleteParkour(45, 16);
                break;
              }
            }
          }
        }

        currentGroundY = getSupportGroundY(
          kiboRig.root.position.x,
          kiboRig.root.position.y,
          kiboRig.root.position.z
        );

        if (!isClimbingLadder && (isJumping || kiboRig.root.position.y > currentGroundY + 0.02)) {
          kiboVelY -= 20.5 * dt;
          kiboRig.root.position.y += kiboVelY * dt;
          if (kiboRig.root.position.y <= currentGroundY && kiboVelY <= 0) {
            kiboRig.root.position.y = currentGroundY;
            if (isJumping) {
              landSquash = 1.0;
              if (currentGroundY >= -0.5) {
                spawnJumpBurst(kiboRig.root.position);
              }
            }
            if (kiboVelY < -11 && currentGroundY >= -0.5 && activeRealm !== 'parkour') {
              kiboVelY = Math.abs(kiboVelY) * 0.38;
              isJumping = true;
              jumpsUsed = 1;
              soundEngine.playPop();
            } else {
              kiboVelY = 0;
              isJumping = false;
              jumpsUsed = 0;
              somersaultTimer = 0;
            }
          }
        } else if (!isClimbingLadder && kiboRig.root.position.y < currentGroundY) {
          kiboRig.root.position.y = currentGroundY;
          jumpsUsed = 0;
          somersaultTimer = 0;
        }

        // Respawn gently on last safe Parkour obstacle if falling off into the sky abyss
        if (activeRealm === 'parkour' && !isClimbingLadder) {
          const safeRefObs =
            parkourLastSafeObsIdx > 0 ? parkourArena.obstacles[parkourLastSafeObsIdx - 1] : null;
          const safeFloorY = safeRefObs ? safeRefObs.topY : 0;
          if (kiboRig.root.position.y <= safeFloorY - 5.2) {
            soundEngine.playGentleOops();
            stateRef.current.reaction = 'worried';
            stateRef.current.reactionTimer = 1.5;
            teleportToParkourObstacle(parkourLastSafeObsIdx);
          }
        }

        // Check falling into Quiz Stadium Water Pool ("Charco de Agua")!
        if (activeRealm === 'quizCave' && kiboRig.root.position.y <= -1.75) {
          if (quizPhase !== 'lost_water') {
            quizPhase = 'lost_water';
            quizWasCorrect = false;
            quizTimer = 0;
            spawnWaterSplash(kiboRig.root.position);
            soundEngine.playWaterSplash();
            window.setTimeout(() => soundEngine.playGentleOops(), 220);
            stateRef.current.reaction = 'exploded';
            stateRef.current.reactionTimer = 2.6;
            redrawJumbotronAndTiles();
            emitQuizHudState();
          }
          // Comical bobbing in the water charco after losing!
          kiboRig.root.position.y = -2.14 + Math.sin(elapsed * 4.5) * 0.09;
        }
      }

      // Update Quiz Cave Stadium State Machine & Disappearing Tiles!
      if (activeRealm === 'quizCave') {
        cavePortalDisc.rotation.z = -elapsed * 1.4;
        exitPortalDisc.rotation.z = elapsed * 1.6;
        exitPortalRing.rotation.z = -elapsed * 0.8;

        // Animate expressive Stadium Spectators looking toward the player with 6 smooth varied cheer styles!
        const isSpectatorHype =
          (quizPhase === 'reveal' && quizWasCorrect === true) || quizPhase === 'victory';
        const isSpectatorGasp =
          quizPhase === 'lost_water' || (quizPhase === 'reveal' && quizWasCorrect === false);
        const isSpectatorTense = quizPhase === 'countdown' && quizTimer <= 3.2;

        cheerMascots.forEach((cm) => {
          const p = elapsed * (isSpectatorHype ? 8.2 : isSpectatorTense ? 6.4 : 4.0) + cm.phase;
          const jumpAmp = isSpectatorHype ? 0.52 : isSpectatorTense ? 0.25 : 0.16;
          const targetY = cm.baseY + Math.abs(Math.sin(p)) * jumpAmp;
          cm.group.position.y = THREE.MathUtils.damp(cm.group.position.y, targetY, 14, dt);

          // Turn gently toward the player character on the floor tiles!
          const aimAngle = Math.atan2(
            kiboRig.root.position.x - cm.baseX,
            kiboRig.root.position.z - cm.baseZ
          );
          const wrappedRot = Math.atan2(Math.sin(cm.group.rotation.y), Math.cos(cm.group.rotation.y));
          let deltaAim = aimAngle - wrappedRot;
          if (deltaAim > Math.PI) deltaAim -= Math.PI * 2;
          if (deltaAim < -Math.PI) deltaAim += Math.PI * 2;
          cm.group.rotation.y = THREE.MathUtils.damp(wrappedRot, wrappedRot + deltaAim, 6, dt);

          // Blinking eyes occasionally
          const blinkPhase = (elapsed * 0.9 + cm.phase) % 3.8;
          const eyeScaleY = blinkPhase > 3.66 ? 0.12 : 1.0;
          cm.eyes.forEach((ey) => {
            ey.scale.y = THREE.MathUtils.damp(ey.scale.y, eyeScaleY, 18, dt);
          });

          const browLift = isSpectatorHype ? 0.028 : isSpectatorGasp ? -0.015 : isSpectatorTense ? 0.014 : 0;
          cm.browL.position.y = THREE.MathUtils.damp(cm.browL.position.y, cm.baseBrowY + browLift, 10, dt);
          cm.browR.position.y = THREE.MathUtils.damp(
            cm.browR.position.y,
            cm.baseBrowY + (cm.browStyle === 2 ? 0.016 : 0) + browLift,
            10,
            dt
          );

          // Animated shouting mouth + tongue during cheers / gasps / stadium waves
          const isShouting =
            isSpectatorHype ||
            isSpectatorGasp ||
            isSpectatorTense ||
            Math.sin(elapsed * 3.1 + cm.phase) > 0.32;
          cm.smileMesh.visible = !isShouting;
          cm.openMouth.visible = isShouting;
          if (isShouting) {
            const mouthPulse = 0.85 + Math.abs(Math.sin(elapsed * 11 + cm.phase)) * 0.48;
            cm.openMouth.scale.set(1.0, mouthPulse, 1.0);
          }

          let tBodyRx = 0;
          let tBodyRy = 0;
          let tBodyRz = 0;
          let tLArmRx = -0.25;
          let tLArmRz = -0.9;
          let tRArmRx = -0.25;
          let tRArmRz = 0.9;
          let tForeL = -0.35;
          let tForeR = 0.35;
          let tFootL = Math.sin(p) * 0.25;
          let tFootR = -Math.sin(p) * 0.25;

          if (isSpectatorHype) {
            tBodyRy = Math.sin(elapsed * 4.5 + cm.phase) * 0.38;
            tBodyRx = -0.08;
            tBodyRz = Math.sin(p * 0.7) * 0.15;
            tLArmRz = -2.35 + Math.sin(elapsed * 13 + cm.phase) * 0.36;
            tRArmRz = 2.35 - Math.sin(elapsed * 13 + cm.phase) * 0.36;
            tLArmRx = -0.22;
            tRArmRx = -0.22;
            tForeL = 0.35 + Math.sin(elapsed * 13 + cm.phase) * 0.25;
            tForeR = -0.35 - Math.sin(elapsed * 13 + cm.phase) * 0.25;
            tFootL = Math.sin(p) * 0.6;
            tFootR = -Math.sin(p) * 0.6;
          } else if (isSpectatorGasp) {
            tBodyRy = Math.sin(elapsed * 6 + cm.phase) * 0.2;
            tBodyRx = 0.14;
            tBodyRz = Math.sin(elapsed * 5 + cm.phase) * 0.1;
            tLArmRz = -0.65;
            tRArmRz = 0.85;
            tLArmRx = -1.25;
            tRArmRx = -1.55;
            tForeL = 1.1;
            tForeR = -1.2;
          } else if (isSpectatorTense) {
            tBodyRx = 0.16;
            tBodyRz = Math.sin(p) * 0.12;
            tLArmRz = -1.65 + Math.sin(elapsed * 11 + cm.phase) * 0.35;
            tRArmRz = 1.65 + Math.sin(elapsed * 11 + cm.phase) * 0.35;
            tLArmRx = -0.4;
            tRArmRx = -0.4;
            tForeL = 0.6;
            tForeR = -0.6;
          } else {
            // 6 Distinct Varied Support Animations!
            if (cm.cheerStyle === 0) {
              // Stadium Mexican Wave (sweeping double arms high up & down)
              const wave = Math.sin(elapsed * 4.4 + cm.phase);
              tBodyRx = -0.06 + wave * 0.08;
              tLArmRz = -1.85 - wave * 0.65;
              tRArmRz = 1.85 + wave * 0.65;
              tForeL = 0.35;
              tForeR = -0.35;
            } else if (cm.cheerStyle === 1) {
              // Enthusiastic Chest Clapping!
              const clap = Math.abs(Math.sin(elapsed * 7.5 + cm.phase));
              tBodyRx = 0.08;
              tLArmRx = -1.15;
              tRArmRx = -1.15;
              tLArmRz = -0.35 - clap * 0.32;
              tRArmRz = 0.35 + clap * 0.32;
              tForeL = -0.75 + clap * 0.45;
              tForeR = 0.75 - clap * 0.45;
            } else if (cm.cheerStyle === 2) {
              // Single-Arm Fist Pump ("¡Vamos!")
              const pump = Math.sin(elapsed * 8.2 + cm.phase);
              tBodyRz = -0.1;
              tBodyRx = 0.08;
              tRArmRz = 2.15 + pump * 0.38;
              tRArmRx = -0.35;
              tForeR = -0.4 + pump * 0.3;
              tLArmRz = -0.42;
              tLArmRx = 0.18;
            } else if (cm.cheerStyle === 3) {
              // Side-to-Side Joy Dance Groove
              const groove = Math.sin(elapsed * 4.8 + cm.phase);
              tBodyRz = groove * 0.16;
              tBodyRy = groove * 0.25;
              tLArmRz = -0.95 + groove * 0.55;
              tRArmRz = 0.95 + groove * 0.55;
              tForeL = 0.55;
              tForeR = -0.55;
            } else if (cm.cheerStyle === 4) {
              // Cheerleader Alternating V-Cheer + Kicks
              const alt = Math.sin(elapsed * 6.0 + cm.phase);
              tBodyRx = Math.sin(p) * 0.06;
              tLArmRz = -1.55 - alt * 0.65;
              tRArmRz = 1.55 - alt * 0.65;
              tForeL = 0.25;
              tForeR = -0.25;
              tFootL = alt * 0.45;
              tFootR = -alt * 0.45;
            } else {
              // Warm Encouraging Support Wave toward the Player
              const beckon = Math.sin(elapsed * 6.8 + cm.phase);
              tBodyRx = 0.1;
              tLArmRx = -1.35;
              tLArmRz = -0.8 + beckon * 0.42;
              tForeL = 0.55 + beckon * 0.35;
              tRArmRz = 0.52;
              tRArmRx = -0.15;
            }
          }

          cm.body.rotation.x = THREE.MathUtils.damp(cm.body.rotation.x, tBodyRx, 12, dt);
          cm.body.rotation.y = THREE.MathUtils.damp(cm.body.rotation.y, tBodyRy, 12, dt);
          cm.body.rotation.z = THREE.MathUtils.damp(cm.body.rotation.z, tBodyRz, 12, dt);
          cm.leftArm.rotation.x = THREE.MathUtils.damp(cm.leftArm.rotation.x, tLArmRx, 13, dt);
          cm.leftArm.rotation.z = THREE.MathUtils.damp(cm.leftArm.rotation.z, tLArmRz, 13, dt);
          cm.rightArm.rotation.x = THREE.MathUtils.damp(cm.rightArm.rotation.x, tRArmRx, 13, dt);
          cm.rightArm.rotation.z = THREE.MathUtils.damp(cm.rightArm.rotation.z, tRArmRz, 13, dt);
          cm.forearmL.rotation.z = THREE.MathUtils.damp(cm.forearmL.rotation.z, tForeL, 14, dt);
          cm.forearmR.rotation.z = THREE.MathUtils.damp(cm.forearmR.rotation.z, tForeR, 14, dt);
          cm.leftFoot.rotation.x = THREE.MathUtils.damp(cm.leftFoot.rotation.x, tFootL, 12, dt);
          cm.rightFoot.rotation.x = THREE.MathUtils.damp(cm.rightFoot.rotation.x, tFootR, 12, dt);
        });
        // Animate stadium sky clouds
        stadiumClouds.forEach((c, idx) => {
          const a = c.baseAngle + elapsed * (0.014 + idx * 0.002);
          c.group.position.set(Math.cos(a) * c.dist, c.y, -139 + Math.sin(a) * c.dist);
          c.group.lookAt(0, c.y, -139);
        });
        // Expanding water ripple ring
        if (splashRippleTimer > 0) {
          splashRippleTimer = Math.max(0, splashRippleTimer - dt * 1.25);
          const prog = 1 - splashRippleTimer;
          splashRing.scale.setScalar(0.6 + prog * 4.6);
          splashRingMat.opacity = Math.max(0, splashRippleTimer * 0.85);
          if (splashRippleTimer <= 0) splashRing.visible = false;
        }

        if (quizPhase === 'countdown') {
          quizTimer = Math.max(0, quizTimer - dt);
          const whole = Math.ceil(quizTimer);
          if (whole !== quizLastWholeSec && whole > 0) {
            quizLastWholeSec = whole;
            soundEngine.playQuizTick(whole <= 3);
            redrawJumbotronAndTiles();
            emitQuizHudState();
          }
          if (quizTimer <= 0) {
            // Reveal answer! Drop all wrong floor tiles!
            quizPhase = 'reveal';
            quizTimer = 3.0;
            soundEngine.playTileDrop();

            let stoodOnCorrect = false;
            arenaTiles.forEach((tile) => {
              const isCorrect = tile.optionIdx === currentQuizQ.correctIndex;
              if (!isCorrect) {
                tile.active = false;
                tile.falling = true;
                tile.fallVel = 0;
                const bm = tile.bodyMesh.material as THREE.MeshPhysicalMaterial;
                bm.color.set(0xef4444);
                bm.emissive.set(0xdc2626);
                bm.emissiveIntensity = 0.65;
              } else {
                const bm = tile.bodyMesh.material as THREE.MeshPhysicalMaterial;
                bm.color.set(0x16a34a);
                bm.emissive.set(0x22c55e);
                bm.emissiveIntensity = 0.55;
                if (
                  Math.abs(kiboRig.root.position.x - tile.x) <= 1.9 &&
                  Math.abs(kiboRig.root.position.z - tile.z) <= 1.9 &&
                  kiboRig.root.position.y >= -0.3
                ) {
                  stoodOnCorrect = true;
                }
              }
            });

            if (stoodOnCorrect) {
              quizWasCorrect = true;
              quizScore += 1;
              soundEngine.playExerciseSuccess();
              stateRef.current.reaction = 'arm_cheer';
              stateRef.current.reactionTimer = 2.6;
              spawnEmoteBurst(kiboRig.root.position);
              spawnHearts(kiboRig.root.position);
            } else {
              quizWasCorrect = false;
              stateRef.current.reaction = 'worried';
              stateRef.current.reactionTimer = 2.0;
              soundEngine.playGentleOops();
            }

            // Evaluate 2 identical Clone NPCs on tile survival
            arenaClones.forEach((cl) => {
              const stayedSafe = arenaTiles.some(
                (t) =>
                  t.active &&
                  Math.abs(cl.x - t.x) <= 1.98 &&
                  Math.abs(cl.z - t.z) <= 1.98 &&
                  cl.y >= -0.45
              );
              if (stayedSafe) {
                cl.reaction = 'arm_cheer';
                cl.reactionTimer = 2.4;
              } else {
                cl.reaction = 'sad';
                cl.reactionTimer = 2.4;
              }
            });
            redrawJumbotronAndTiles();
            emitQuizHudState();
          }
        } else if (quizPhase === 'reveal') {
          quizTimer -= dt;
          if (quizTimer <= 0) {
            if (quizRound >= QUIZ_TOTAL_ROUNDS) {
              quizPhase = 'victory';
              entryDeckGroup.visible = true;
              const starsEarned = 20 + quizScore * 6;
              const gemsEarned = 8 + quizScore * 3;
              resetTilesAndAssignOptions();
              stateRef.current.reaction = 'emote';
              stateRef.current.reactionTimer = 2.6;
              spawnEmoteBurst(kiboRig.root.position);
              soundEngine.playRoundComplete();
              soundEngine.playUnlock();
              emitQuizHudState();
              callbacksRef.current.onCompleteQuizArena(starsEarned, gemsEarned, quizScore);
            } else {
              startQuizRound(quizRound + 1);
            }
          }
        }

        // Glow pulse on Quiz Cave tiles during gameplay
        arenaTiles.forEach((tile) => {
          if (tile.active && quizPhase === 'countdown') {
            const bm = tile.bodyMesh.material as THREE.MeshPhysicalMaterial;
            bm.emissiveIntensity = 0.42 + Math.sin(elapsed * 4.5 + tile.shakePhase) * 0.18;
          }
          if (tile.falling && tile.group.visible) {
            tile.fallVel += 18 * dt;
            tile.group.position.y -= tile.fallVel * dt;
            tile.group.rotation.x += dt * 1.4;
            tile.group.rotation.z += (tile.idx % 2 === 0 ? 1 : -1) * dt * 1.1;
            const s = Math.max(0.05, 1 + tile.group.position.y * 0.22);
            tile.group.scale.setScalar(s);
            if (tile.group.position.y < -3.2) {
              tile.group.visible = false;
            }
          }
        });

        // Animate 2 identical Clone NPCs in Quiz Cave!
        arenaClones.forEach((cl, cIdx) => {
          if (cl.reactionTimer > 0) cl.reactionTimer = Math.max(0, cl.reactionTimer - dt);
          let clSpeed = 0;
          let clJumping = false;

          if (quizPhase === 'countdown') {
            if (cl.nextDecisionAt > 0) {
              cl.nextDecisionAt -= dt;
              if (cl.nextDecisionAt <= 0 && cIdx === 1) {
                const corrTiles = arenaTiles.filter((t) => t.optionIdx === currentQuizQ.correctIndex);
                if (corrTiles.length > 0 && Math.random() < 0.65) {
                  cl.targetTileIdx = corrTiles[Math.floor(Math.random() * corrTiles.length)].idx;
                }
              }
            }
            const tgt = arenaTiles[cl.targetTileIdx];
            if (tgt) {
              const dx = tgt.x - cl.x;
              const dz = tgt.z - cl.z;
              const dist = Math.hypot(dx, dz);
              if (dist > 0.22) {
                const spd = 6.0;
                cl.x += (dx / dist) * spd * dt;
                cl.z += (dz / dist) * spd * dt;
                const dYaw = Math.atan2(dx, dz);
                let diff = dYaw - cl.rotY;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                cl.rotY += diff * Math.min(1, dt * 11);
                clSpeed = 1.05;
                if (cl.y <= 0.09 && Math.sin(elapsed * 3.5 + cIdx * 2) > 0.92) {
                  cl.velY = 5.4;
                }
              } else {
                const lookYaw = Math.PI;
                let diff = lookYaw - cl.rotY;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                cl.rotY += diff * Math.min(1, dt * 8);
              }
            }
          }

          const clSupportY = (() => {
            if (quizPhase === 'idle' || quizPhase === 'victory') return cl.z > -131 ? 0 : 0;
            if (quizPhase === 'countdown') return 0;
            const onTile = arenaTiles.some(
              (t) => t.active && Math.abs(cl.x - t.x) <= 1.98 && Math.abs(cl.z - t.z) <= 1.98
            );
            return onTile ? 0 : -2.14;
          })();

          if (cl.y > clSupportY + 0.02 || cl.velY > 0) {
            cl.velY -= 19.5 * dt;
            cl.y += cl.velY * dt;
            clJumping = true;
            if (cl.y <= clSupportY && cl.velY <= 0) {
              cl.y = clSupportY;
              cl.velY = 0;
              clJumping = false;
              if (clSupportY < -1.5 && !cl.inWater) {
                cl.inWater = true;
                spawnWaterSplash(cl.rig.root.position);
              }
            }
          } else if (cl.inWater) {
            cl.y = -2.14 + Math.sin(elapsed * 4.5 + cIdx) * 0.08;
          } else {
            cl.y = clSupportY;
          }

          cl.rig.root.position.set(cl.x, cl.y, cl.z);
          cl.rig.root.rotation.y = cl.rotY;
          cl.rig.contactShadow.visible = !cl.inWater;

          updateKiboAnimation(cl.rig, elapsed + cIdx * 1.4, dt, {
            speed: clSpeed,
            isRunning: clSpeed > 0.95,
            isJumping: clJumping,
            jumpY: Math.max(0, cl.y - clSupportY),
            velY: cl.velY,
            reaction: cl.reactionTimer > 0 ? cl.reaction : 'idle',
            reactionTimer: cl.reactionTimer,
            calmMotion: stateRef.current.calmMotion,
          });
        });
      }

      const heightAboveSupport = isRidingSwing || isClimbingLadder
        ? 0
        : Math.max(0, kiboRig.root.position.y - currentGroundY);

      updateKiboAnimation(kiboRig, elapsed, dt, {
        speed: speedNorm,
        isRunning: isSprinting && speedNorm > 0.2,
        isJumping,
        jumpY: heightAboveSupport,
        velY: kiboVelY,
        landSquash,
        reaction: stateRef.current.reaction,
        reactionTimer: stateRef.current.reactionTimer,
        calmMotion: stateRef.current.calmMotion,
        somersaultAngle:
          somersaultTimer > 0 ? (1 - somersaultTimer / SOMERSAULT_DUR) * Math.PI * 2 : 0,
        isClimbing: isClimbingLadder,
      });

      kiboRig.contactShadow.position.y = 0.025 - heightAboveSupport;

      if (isRidingSwing) {
        kiboRig.bodyGroup.rotation.x = swingAngle * 0.48;
        if (kiboRig.isNeko || kiboRig.isDog) {
          kiboRig.leftArm.rotation.z = -1.12;
          kiboRig.rightArm.rotation.z = 1.12;
          kiboRig.leftArm.rotation.x = -0.58;
          kiboRig.rightArm.rotation.x = -0.58;
          kiboRig.leftFoot.position.set(-0.3, 0.28, 0.28 + Math.sin(swingAngle) * 0.2);
          kiboRig.rightFoot.position.set(0.3, 0.28, 0.28 + Math.sin(swingAngle) * 0.2);
          kiboRig.leftFoot.rotation.x = -0.45 - swingAngle * 0.4;
          kiboRig.rightFoot.rotation.x = -0.45 - swingAngle * 0.4;
        } else {
          kiboRig.leftArm.rotation.z = -0.82;
          kiboRig.rightArm.rotation.z = 0.82;
          kiboRig.leftArm.rotation.x = -0.42;
          kiboRig.rightArm.rotation.x = -0.42;
          kiboRig.leftFoot.position.set(-0.16, 0.25, 0.04);
          kiboRig.rightFoot.position.set(0.16, 0.25, 0.04);
          kiboRig.leftFoot.rotation.x = -0.92 - swingAngle * 0.4;
          kiboRig.rightFoot.rotation.x = -0.92 - swingAngle * 0.4;
        }
        kiboRig.contactShadow.visible = false;
      } else {
        kiboRig.contactShadow.visible = !(activeRealm === 'quizCave' && currentGroundY < -1.0);
      }

      // Animate Neko NPC Shopkeeper waving at the Gem Shop
      updateKiboAnimation(nekoShopkeeper, elapsed + 1.3, dt, {
        speed: 0,
        isJumping: false,
        jumpY: 0,
        reaction: 'admire',
        reactionTimer: 1.0,
        calmMotion: stateRef.current.calmMotion,
        boundedHop: true,
      });

      // Bouncy Balls physics: kickable with realistic bounces, rolling friction & complete rest when untouched!
      if (activeRealm === 'park') {
        balls.forEach(({ group: bg, shadow: bShadow, vel: bVel }) => {
          const bdx = bg.position.x - kiboRig.root.position.x;
          const bdz = bg.position.z - kiboRig.root.position.z;
          const bDist = Math.hypot(bdx, bdz);
          const kiboHeightDelta = Math.abs(kiboRig.root.position.y + 0.55 - bg.position.y);
          if (bDist < 1.12 && bDist > 0.01 && kiboHeightDelta < 1.25 && speedNorm > 0.08) {
            bVel.x = (bdx / bDist) * (6.2 + speedNorm * 2.4);
            bVel.z = (bdz / bDist) * (6.2 + speedNorm * 2.4);
            bVel.y = 3.2;
            soundEngine.playPop();
          }

          const isResting = bg.position.y <= 0.552 && bVel.y <= 0;
          if (!isResting || bVel.y > 0) {
            bVel.y -= 16.5 * dt;
            bg.position.y += bVel.y * dt;
            if (bg.position.y <= 0.55) {
              bg.position.y = 0.55;
              const rebound = Math.abs(bVel.y) * 0.46;
              bVel.y = rebound > 0.85 ? rebound : 0;
            }
          } else {
            bg.position.y = 0.55;
            bVel.y = 0;
          }

          bg.position.x += bVel.x * dt;
          bg.position.z += bVel.z * dt;
          const rollDamp = bg.position.y <= 0.56 ? Math.pow(0.18, dt) : Math.pow(0.62, dt);
          bVel.x *= rollDamp;
          bVel.z *= rollDamp;
          if (Math.hypot(bVel.x, bVel.z) < 0.07) {
            bVel.x = 0;
            bVel.z = 0;
          }

          bg.rotation.x += bVel.z * dt * 1.3;
          bg.rotation.z -= bVel.x * dt * 1.3;
          const clampedBall = clampToParkBounds(bg.position.x, bg.position.z, 1.2, 'park');
          if (clampedBall.clamped) {
            bVel.x *= -0.65;
            bVel.z *= -0.65;
            bg.position.x = clampedBall.x;
            bg.position.z = clampedBall.z;
          }
          bShadow.position.x = bg.position.x;
          bShadow.position.z = bg.position.z;
          const bLift = Math.max(0, bg.position.y - 0.55);
          bShadow.scale.setScalar(Math.max(0.45, 1 - bLift * 0.18));
          (bShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.18, 0.55 - bLift * 0.12);
        });
      }

      // Collectible World Stars + dynamic ground shadows
      worldStars.forEach((ws) => {
        ws.shadow.visible = ws.mesh.visible && activeRealm === 'park';
        if (ws.mesh.visible) {
          ws.mesh.rotation.y = elapsed * 2.4;
          const baseY = Math.abs(ws.mesh.position.z - 6.8) < 0.2 && Math.abs(ws.mesh.position.x) < 1 ? 2.6 : 0.9;
          ws.mesh.position.y = baseY + Math.sin(elapsed * 3 + ws.mesh.position.x) * 0.16;
          ws.shadow.scale.setScalar(0.95 - Math.sin(elapsed * 3 + ws.mesh.position.x) * 0.08);
          if (activeRealm === 'park') {
            const sd = Math.hypot(
              ws.mesh.position.x - kiboRig.root.position.x,
              ws.mesh.position.z - kiboRig.root.position.z
            );
            const dy = Math.abs(ws.mesh.position.y - (kiboRig.root.position.y + 0.9));
            if (sd < 1.2 && dy < 1.3) {
              ws.mesh.visible = false;
              ws.shadow.visible = false;
              ws.respawnTimer = 14;
              soundEngine.playCoin();
              stateRef.current.reaction = 'happy';
              stateRef.current.reactionTimer = 1.2;
              callbacksRef.current.onCollectWorldStar();
            }
          }
        } else {
          ws.respawnTimer -= dt;
          if (ws.respawnTimer <= 0) ws.mesh.visible = true;
        }
      });

      // Collectible World Cyan Gems + dynamic shadows
      worldGems.forEach((wg) => {
        wg.shadow.visible = wg.mesh.visible && activeRealm === 'park';
        if (wg.mesh.visible) {
          wg.mesh.rotation.y = -elapsed * 2.6;
          wg.mesh.position.y = wg.baseY + Math.sin(elapsed * 3.4 + wg.mesh.position.z) * 0.16;
          wg.shadow.scale.setScalar(0.92 - Math.sin(elapsed * 3.4 + wg.mesh.position.z) * 0.08);
          if (activeRealm === 'park') {
            const gd = Math.hypot(
              wg.mesh.position.x - kiboRig.root.position.x,
              wg.mesh.position.z - kiboRig.root.position.z
            );
            const dy = Math.abs(wg.mesh.position.y - (kiboRig.root.position.y + 0.9));
            if (gd < 1.2 && dy < 1.3) {
              wg.mesh.visible = false;
              wg.shadow.visible = false;
              wg.respawnTimer = 16;
              soundEngine.playCoin();
              stateRef.current.reaction = 'excited';
              stateRef.current.reactionTimer = 1.2;
              callbacksRef.current.onCollectWorldGem();
            }
          }
        } else {
          wg.respawnTimer -= dt;
          if (wg.respawnTimer <= 0) wg.mesh.visible = true;
        }
      });

      // Station proximity check (skipping quizcave on stationRings loop)
      let nearStation: ParkStationId | null = null;
      if (activeRealm === 'park') {
        const ringStations = STATIONS.filter((s) => s.id !== 'quizcave' && s.id !== 'parkour');
        stationRings.forEach((ring, idx) => {
          const st = ringStations[idx];
          if (!st) return;
          const dist = Math.hypot(st.x - kiboRig.root.position.x, st.z - kiboRig.root.position.z);
          const pulse = dist < 2.35 ? 1.14 : 1.0;
          ring.scale.setScalar(THREE.MathUtils.damp(ring.scale.x, pulse, 8, dt));
          if (dist < 2.35) nearStation = st.id;
        });
        if (Math.hypot(kiboRig.root.position.x - 0, kiboRig.root.position.z - -22.2) < 3.4) {
          nearStation = 'quizcave';
        } else if (Math.hypot(kiboRig.root.position.x - -22.2, kiboRig.root.position.z - 0) < 3.4) {
          nearStation = 'parkour';
        }
      }
      if (nearStation !== lastNearStation) {
        lastNearStation = nearStation;
        callbacksRef.current.onNearbyStationChange(nearStation);
      }

      const nearSwing =
        activeRealm === 'park' &&
        !isRidingSwing &&
        Math.hypot(
          swingGroup.position.x - kiboRig.root.position.x,
          swingGroup.position.z - kiboRig.root.position.z
        ) < 2.8;
      if (nearSwing !== lastSwingNear || isRidingSwing !== lastSwingRiding) {
        lastSwingNear = nearSwing;
        lastSwingRiding = isRidingSwing;
        callbacksRef.current.onSwingStateChange({ near: nearSwing, riding: isRidingSwing });
      }

      // Park props, animated water ripples & grass breeze
      const motionMult = stateRef.current.calmMotion ? 0.3 : 1.0;
      grassWindUniforms.uTime.value = elapsed * motionMult;
      waterTex.offset.x = (elapsed * 0.055 * motionMult) % 1;
      waterTex.offset.y = (elapsed * 0.038 * motionMult) % 1;
      waterNormalTex.offset.x = (-elapsed * 0.042 * motionMult) % 1;
      waterNormalTex.offset.y = (elapsed * 0.052 * motionMult) % 1;
      waterArcTex.offset.x = -(elapsed * 2.1 * motionMult) % 1;
      cavePortalDisc.rotation.z = elapsed * 1.4;
      cavePortalRing.rotation.z = -elapsed * 0.9;
      pkVortexDisc.rotation.z = elapsed * 1.65;
      pkOuterRing.rotation.z = -elapsed * 0.95;
      wmBlades.rotation.z -= dt * 1.8 * motionMult;
      carousel.rotation.y += dt * 0.9 * motionMult;
      fTopStar.rotation.y = elapsed * 1.8;
      seesawPlank.rotation.z = Math.sin(elapsed * 2.2 * motionMult) * 0.22;
      skySunRays.rotation.z = elapsed * 0.35 * motionMult;
      skyStarsMesh.rotation.y = elapsed * 0.012 * motionMult;

      // Keep sky dome and sun aligned consistently across realms
      skyDome.position.set(kiboRig.root.position.x, 0, kiboRig.root.position.z);
      skyStarsMesh.position.set(kiboRig.root.position.x, 0, kiboRig.root.position.z);
      skySunGroup.position.set(
        kiboRig.root.position.x + SUN_OFFSET_X * 1.75,
        SUN_OFFSET_Y * 1.75,
        kiboRig.root.position.z + SUN_OFFSET_Z * 1.75
      );

      // Drifting golden sun motes
      const moteAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        const baseY = 0.7 + (i % 5) * 0.45;
        moteAttr.setY(i, baseY + Math.sin(elapsed * 1.4 * motionMult + motePhases[i]) * 0.28);
      }
      moteAttr.needsUpdate = true;

      // Gliding Shooting Star Comet across the sky
      const cometAngle = elapsed * 0.28 * motionMult;
      cometGroup.position.set(
        Math.cos(cometAngle) * 72,
        36 + Math.sin(cometAngle * 2) * 8,
        Math.sin(cometAngle) * 72
      );
      cometGroup.rotation.y = -cometAngle;

      // Musical Xylophone Floor Keys interaction
      if (activeRealm === 'park') {
        xyloKeys.forEach((xk) => {
          const kd = Math.hypot(xk.x - kiboRig.root.position.x, xk.z - kiboRig.root.position.z);
          if (kd < 0.56 && kiboRig.root.position.y < 0.35 && xk.bounce <= 0) {
            xk.bounce = 0.45;
            soundEngine.playNote(xk.freq);
          }
          if (xk.bounce > 0) {
            xk.bounce = Math.max(0, xk.bounce - dt);
            xk.mesh.position.y = xk.baseY - Math.sin((xk.bounce / 0.45) * Math.PI) * 0.06;
          } else {
            xk.mesh.position.y = xk.baseY;
          }
        });
      }

      // Hopping Park Bunnies + Dynamic Shadows
      bunnies.forEach((bn) => {
        const t = elapsed * 1.4 * motionMult + bn.phase;
        const hopY = Math.abs(Math.sin(t * 4.5)) * 0.28;
        const bx = bn.cx + Math.cos(t) * 1.5;
        const bz = bn.cz + Math.sin(t) * 1.5;
        bn.group.position.set(bx, hopY, bz);
        bn.group.rotation.y = -t;
        bn.shadow.position.x = bx;
        bn.shadow.position.z = bz;
        bn.shadow.scale.setScalar(Math.max(0.65, 1 - hopY * 0.8));
      });

      // Animate Park Animals (Sheep, Fox, Songbird)
      parkAnimals.forEach((an) => {
        const t = elapsed * an.speed * motionMult + an.phase;
        const ax = an.cx + Math.cos(t) * an.rx;
        const az = an.cz + Math.sin(t) * an.rz;
        const vx = -Math.sin(t) * an.rx;
        const vz = Math.cos(t) * an.rz;
        let hopY = 0;
        if (an.kind === 'bird') {
          hopY = Math.abs(Math.sin(elapsed * 7.2 + an.phase)) * 0.22;
          if (an.wingL && an.wingR) {
            const flap = Math.sin(elapsed * 18 + an.phase) * 0.45;
            an.wingL.rotation.z = flap;
            an.wingR.rotation.z = -flap;
          }
        } else if (an.kind === 'fox') {
          hopY = Math.abs(Math.sin(elapsed * 6.0 + an.phase)) * 0.06;
          if (an.tail) {
            an.tail.rotation.y = Math.sin(elapsed * 12 + an.phase) * 0.48;
          }
        } else if (an.kind === 'sheep') {
          hopY = Math.abs(Math.sin(elapsed * 3.0 + an.phase)) * 0.05;
        }
        an.group.position.set(ax, hopY, az);
        an.group.rotation.y = Math.atan2(vx, vz);
        an.shadow.position.x = ax;
        an.shadow.position.z = az;
        an.shadow.scale.setScalar(Math.max(0.6, 1 - hopY * 0.75));
      });

      if (miniPlanetsOrbit) miniPlanetsOrbit.rotation.y = elapsed * 1.3 * motionMult;
      if (bombSparkMesh) {
        const sp = 0.85 + Math.abs(Math.sin(elapsed * 12)) * 0.45 * motionMult;
        bombSparkMesh.scale.setScalar(sp);
        bombSparkMesh.rotation.y = elapsed * 6;
      }
      if (heartPulseMesh) {
        const hb = 1 + Math.abs(Math.sin(elapsed * 3.8)) * 0.12 * motionMult;
        heartPulseMesh.scale.setScalar(hb);
      }

      // Swimming ducklings
      ducks.forEach((d, idx) => {
        const a = elapsed * 0.7 * motionMult + d.angleOffset;
        const r = 0.85 + idx * 0.25;
        d.group.position.set(Math.cos(a) * r, 0.16, Math.sin(a) * r);
        d.group.rotation.y = -a;
      });

      // Butterflies fluttering
      butterflies.forEach((b) => {
        const t = elapsed * 1.6 * motionMult + b.phase;
        b.group.position.set(b.cx + Math.cos(t) * 1.2, 1.3 + Math.sin(t * 2.2) * 0.35, b.cz + Math.sin(t) * 1.2);
        b.group.rotation.y = -t;
        const flap = Math.sin(elapsed * 16 + b.phase) * 0.75;
        b.wingL.rotation.y = flap;
        b.wingR.rotation.y = -flap;
      });

      // Clouds drifting
      clouds.forEach((c) => {
        const a = c.baseAngle + elapsed * c.speed * motionMult;
        c.group.position.set(Math.cos(a) * c.dist, c.y, Math.sin(a) * c.dist);
        c.group.lookAt(0, c.y, 0);
      });

      fountainFoamRings.forEach((fr) => {
        const phase = (elapsed * 0.95 * motionMult + fr.phase) % 1;
        fr.mesh.scale.setScalar(0.88 + phase * 0.42);
        (fr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.58;
      });
      fountainMistDrops.forEach((wd) => {
        const t = (elapsed * 1.8 * motionMult + wd.phase) % 1;
        const r = 1.05 + Math.sin(t * Math.PI) * 0.25;
        wd.mesh.position.set(
          Math.cos(wd.angle) * r,
          0.22 + t * 0.42,
          Math.sin(wd.angle) * r
        );
      });
      balloons.forEach((b, i) => {
        b.position.y = 15 + i * 1.4 + Math.sin(elapsed * 0.8 + i) * 0.6;
        b.rotation.y += dt * 0.25;
      });

      if (targetRing.visible) {
        targetRing.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.12);
      }

      // Particles update
      for (let i = particles.length - 1; i >= 0; i--) {
        const hp = particles[i];
        hp.life -= dt;
        hp.mesh.position.addScaledVector(hp.vel, dt);
        hp.mesh.rotation.y += dt * 4;
        hp.mesh.scale.setScalar(Math.max(0.01, hp.life));
        if (hp.life <= 0) {
          scene.remove(hp.mesh);
          particles.splice(i, 1);
        }
      }

      // Texel-snapped directional shadow camera aligned strictly with the visible Sun direction
      if (sunLight.castShadow) {
        const texel = 52 / (isSoftwareGl ? 1024 : 2048);
        const sx = Math.round(kiboRig.root.position.x / texel) * texel;
        const sz = Math.round(kiboRig.root.position.z / texel) * texel;
        sunLight.target.position.set(sx, 0, sz);
        sunLight.position.set(sx + SUN_OFFSET_X, SUN_OFFSET_Y, sz + SUN_OFFSET_Z);
      }

      // Smooth follow camera
      _camDesired.set(
        kiboRig.root.position.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        kiboRig.root.position.y + Math.sin(camPitch) * camDist + 1.2,
        kiboRig.root.position.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 6, dt);
      _lookTarget.set(
        kiboRig.root.position.x,
        Math.max(-0.5, kiboRig.root.position.y) + 1.15,
        kiboRig.root.position.z
      );
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      canvasEl.removeEventListener('wheel', onWheel);
      disposableTextures.forEach((t) => t.dispose());
      groundTex.dispose();
      groundBumpTex.dispose();
      groundNormalTex.dispose();
      groundRoughTex.dispose();
      kiboRig.disposeTextures();
      arenaClones.forEach((c) => c.rig.disposeTextures());
      nekoShopkeeper.disposeTextures();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={mountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />;
};
