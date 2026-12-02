import * as THREE from 'three';
import { ParkourDoorPuzzle, PARKOUR_DOOR_PUZZLES } from '../data/parkourQuestions';
import { ParkourObstacleKind } from '../types/game';
import {
  applyKiboCustomization,
  createKiboPet,
  KiboRig,
  updateKiboAnimation,
} from './createKiboPet';
import { createFoliageTexture, createGrassTuftTexture } from './proceduralTextures';

export const PARKOUR_ORIGIN_X = -160;
export const PARKOUR_START_Z = 4.2;

export interface ParkourDoorState {
  puzzle: ParkourDoorPuzzle;
  solved: boolean;
  openProgress: number;
  leftPivot: THREE.Group;
  rightPivot: THREE.Group;
  signTex: THREE.CanvasTexture;
  signCanvas: HTMLCanvasElement;
  doorZ: number;
}

export interface ParkourLadderInfo {
  x: number;
  frontZ: number;
  bottomY: number;
  topY: number;
}

export interface ParkourObstacle {
  id: number;
  kind: ParkourObstacleKind;
  baseX: number;
  x: number;
  prevX: number;
  z: number;
  topY: number;
  w: number;
  d: number;
  ampX: number;
  speed: number;
  phase: number;
  group: THREE.Group;
  topMat?: THREE.MeshPhysicalMaterial;
  ladder?: ParkourLadderInfo;
  doors?: ParkourDoorState;
  checkpointRing?: THREE.Mesh;
}

export interface ParkourSkyBird {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface ParkourTvState {
  currentObs: number;
  wrongCount: number;
  event?: 'start' | 'correct' | 'wrong' | 'progress' | 'victory';
  message?: string;
}

export interface ParkourArenaHandle {
  group: THREE.Group;
  obstacles: ParkourObstacle[];
  exitPortalDisc: THREE.Mesh;
  exitPortalRing: THREE.Mesh;
  finishVortexDisc: THREE.Mesh;
  finishVortexRing: THREE.Mesh;
  skyClouds: { group: THREE.Group; baseAngle: number; dist: number; y: number; zCenter: number }[];
  skyBirds: ParkourSkyBird[];
  jetpackBuddy: KiboRig;
  setTvState: (tvState: ParkourTvState) => void;
  refreshDoors: () => void;
  updateVisuals: (
    elapsed: number,
    dt: number,
    clearedCheckpoints: Set<number>,
    playerPos?: THREE.Vector3
  ) => void;
  disposeExtra: () => void;
}

function createSignTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAniso: number,
  disposableTextures: THREE.Texture[]
): { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  disposableTextures.push(tex);
  return { canvas, tex };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (let wi = 0; wi < words.length; wi++) {
    const word = words[wi];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (lines.length < maxLines - 1) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawDoorClueBoard(
  canvas: HTMLCanvasElement,
  puzzle: ParkourDoorPuzzle
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#4338CA';
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, 30);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Clue header well inside yellow frame so long questions NEVER overflow horizontally or vertically
  const innerPadX = 68;
  const maxClueWidth = w - innerPadX * 2;
  const headerTop = 30;
  const headerBottom = 160;
  const maxHeaderH = headerBottom - headerTop;

  let chosenFont = 34;
  let clueLines: string[] = [puzzle.clueEs];
  for (let f = 36; f >= 20; f -= 2) {
    ctx.font = `900 ${f}px Fredoka, Nunito, sans-serif`;
    const candidate = wrapLines(ctx, puzzle.clueEs, maxClueWidth, 3);
    const fitsWidth = candidate.every((ln) => ctx.measureText(ln).width <= maxClueWidth);
    const totalH = candidate.length * (f + 6);
    if (fitsWidth && totalH <= maxHeaderH) {
      chosenFont = f;
      clueLines = candidate;
      break;
    }
    chosenFont = f;
    clueLines = candidate;
  }

  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${chosenFont}px Fredoka, Nunito, sans-serif`;
  const lineH = chosenFont + 6;
  const centerY = (headerTop + headerBottom) / 2;
  const startY = centerY - ((clueLines.length - 1) * lineH) / 2;
  clueLines.forEach((ln, li) => {
    ctx.fillText(ln, w / 2, startY + li * lineH, maxClueWidth);
  });

  // Left door choice box
  const boxY = 176;
  const boxH = h - boxY - 34;
  const boxW = w / 2 - 58;
  ctx.fillStyle = '#0EA5E9';
  ctx.beginPath();
  ctx.roundRect(36, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  const leftText = `⬅ ${puzzle.leftLabel}`;
  ctx.font = `900 ${leftText.length > 16 ? 28 : 34}px Fredoka, Nunito, sans-serif`;
  ctx.fillText(leftText, 36 + boxW / 2, boxY + boxH / 2, boxW - 40);

  // Right door choice box
  const rightX = w / 2 + 22;
  ctx.fillStyle = '#EC4899';
  ctx.beginPath();
  ctx.roundRect(rightX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  const rightText = `${puzzle.rightLabel} ➡`;
  ctx.font = `900 ${rightText.length > 16 ? 28 : 34}px Fredoka, Nunito, sans-serif`;
  ctx.fillText(rightText, rightX + boxW / 2, boxY + boxH / 2, boxW - 40);
}

function createIslandGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const planes = 3;
  const segsY = 3;
  const width = 0.62;
  const height = 0.46;

  let vOffset = 0;
  for (let p = 0; p < planes; p++) {
    const angle = (p / planes) * Math.PI;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    for (let iy = 0; iy <= segsY; iy++) {
      const t = iy / segsY;
      const y = t * height;
      const curveZ = t * t * 0.09;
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

interface IslandDecorAssets {
  grassTex: THREE.Texture;
  tuftGeo: THREE.BufferGeometry;
  tuftMats: THREE.MeshStandardMaterial[];
  flowerHeadGeo: THREE.BufferGeometry;
  flowerMats: THREE.MeshStandardMaterial[];
  flowerCenterGeo: THREE.BufferGeometry;
  flowerCenterMat: THREE.MeshStandardMaterial;
  mossRimMat: THREE.MeshStandardMaterial;
}

/**
 * Sculpts a chunky floating sky island with lush textured grass slab,
 * mossy grass overhang rim, 3D curved grass tufts, wildflowers,
 * soil rim, tapered cobblestone underside, and surface props.
 */
function decorateFloatingIsland(
  obsGroup: THREE.Group,
  w: number,
  d: number,
  grassHex: number,
  soilMat: THREE.Material,
  stoneMat: THREE.Material,
  crystalMat: THREE.Material,
  isCheckpoint: boolean,
  variantIdx: number,
  decor: IslandDecorAssets
): THREE.MeshPhysicalMaterial {
  const grassMat = new THREE.MeshPhysicalMaterial({
    map: decor.grassTex,
    color: grassHex,
    roughness: 0.62,
    clearcoat: 0.14,
  });

  // Top textured grass cap
  const grassSlab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, d), grassMat);
  grassSlab.position.y = -0.17;
  grassSlab.receiveShadow = true;
  grassSlab.castShadow = true;
  obsGroup.add(grassSlab);

  // Overhanging lush mossy grass rim lip framing the top edge
  const grassLip = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16),
    decor.mossRimMat
  );
  grassLip.position.y = -0.08;
  grassLip.receiveShadow = true;
  obsGroup.add(grassLip);

  // Scatter 3D curved grass tufts & wildflowers around outer edge so center landing pad stays clear
  const tuftCount = Math.min(12, Math.max(6, Math.round((w + d) * 0.9)));
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  for (let t = 0; t < tuftCount; t++) {
    const angle = (t / tuftCount) * Math.PI * 2 + variantIdx * 0.47;
    const edgeBias = 0.72 + ((t * 37 + variantIdx) % 10) * 0.022;
    const gx = Math.cos(angle) * (halfW - 0.36) * edgeBias;
    const gz = Math.sin(angle) * (halfD - 0.36) * edgeBias;
    const tuft = new THREE.Mesh(
      decor.tuftGeo,
      decor.tuftMats[(t + variantIdx) % decor.tuftMats.length]
    );
    const sc = 0.72 + ((t + variantIdx) % 4) * 0.14;
    tuft.position.set(gx, -0.01, gz);
    tuft.rotation.y = angle + t * 0.7;
    tuft.scale.set(sc, sc * 0.95, sc);
    obsGroup.add(tuft);

    if (t % 3 === 0) {
      const fl = new THREE.Mesh(
        decor.flowerHeadGeo,
        decor.flowerMats[(t + variantIdx) % decor.flowerMats.length]
      );
      fl.position.set(gx * 0.94, 0.12, gz * 0.94);
      obsGroup.add(fl);
      const ctr = new THREE.Mesh(decor.flowerCenterGeo, decor.flowerCenterMat);
      ctr.position.set(gx * 0.94, 0.16, gz * 0.94);
      obsGroup.add(ctr);
    }
  }

  // Soil mid block
  const soilSlab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.55, d * 0.94), soilMat);
  soilSlab.position.y = -0.61;
  soilSlab.castShadow = true;
  soilSlab.receiveShadow = true;
  obsGroup.add(soilSlab);

  // Jagged tiered rocky stalactite underside (gives unmistakable floating sky island silhouette!)
  const rockTier1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.65, d * 0.78), stoneMat);
  rockTier1.position.y = -1.16;
  rockTier1.castShadow = true;
  obsGroup.add(rockTier1);

  const rockTier2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.72, d * 0.54), stoneMat);
  rockTier2.position.set(0.12, -1.75, -0.08);
  rockTier2.castShadow = true;
  obsGroup.add(rockTier2);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.28, 1.35, 5), stoneMat);
  spire.rotation.x = Math.PI;
  spire.position.set(-0.08, -2.55, 0.06);
  obsGroup.add(spire);

  // Hanging side rock tooth
  const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 5), stoneMat);
  tooth.rotation.x = Math.PI;
  tooth.position.set((variantIdx % 2 === 0 ? 1 : -1) * (w * 0.24), -1.72, d * 0.2);
  obsGroup.add(tooth);

  // Decorative sky island details along outer edge (away from landing center)
  const cornerX = (variantIdx % 2 === 0 ? -1 : 1) * (w * 0.36);
  const cornerZ = -d * 0.32;

  if (variantIdx % 3 === 0) {
    // Glowing sky crystal cluster on edge
    const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
    c1.scale.set(0.75, 1.45, 0.75);
    c1.position.set(cornerX, 0.24, cornerZ);
    c1.rotation.z = 0.18;
    obsGroup.add(c1);
  } else if (variantIdx % 3 === 1) {
    // Cute mushroom & pebble cluster
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
    );
    stem.position.set(cornerX, 0.11, cornerZ);
    obsGroup.add(stem);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
    );
    cap.position.set(cornerX, 0.2, cornerZ);
    obsGroup.add(cap);
  } else {
    // Tiny stylized bush patch
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 })
    );
    bush.position.set(cornerX, 0.16, cornerZ);
    obsGroup.add(bush);
  }

  if (isCheckpoint) {
    // Glowing wooden lantern post beside checkpoint diamond
    const postMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.25, 8), postMat);
    post.position.set(-w * 0.4, 0.62, 0);
    obsGroup.add(post);
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95 })
    );
    lantern.position.set(-w * 0.4, 1.32, 0);
    obsGroup.add(lantern);
  }

  return grassMat;
}

export function buildParkourArena(
  maxAniso: number,
  disposableTextures: THREE.Texture[],
  clickableMeshes: THREE.Object3D[],
  isSoftwareGl = false
): ParkourArenaHandle {
  const group = new THREE.Group();
  group.visible = false;

  // Vast soft blue sky horizon haze floor deep beneath floating islands
  const abyssFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 340),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45 })
  );
  abyssFloor.rotation.x = -Math.PI / 2;
  abyssFloor.position.set(PARKOUR_ORIGIN_X, -22, -110);
  group.add(abyssFloor);

  // Richer volumetric cumulus clouds surrounding the floating world
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const cloudGeo = new THREE.SphereGeometry(1.35, 12, 10);
  const skyClouds: { group: THREE.Group; baseAngle: number; dist: number; y: number; zCenter: number }[] = [];
  for (let i = 0; i < 20; i++) {
    const cg = new THREE.Group();
    const puffs = 4 + (i % 3);
    for (let b = 0; b < puffs; b++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      const t = b - (puffs - 1) / 2;
      puff.scale.set(1.25 - Math.abs(t) * 0.14, 0.85 + (b === 1 ? 0.35 : 0), 1.0);
      puff.position.set(t * 1.45, b === 1 || b === 2 ? 0.35 : 0, (b % 2) * 0.35);
      cg.add(puff);
    }
    const ang = (i / 20) * Math.PI * 2;
    const dist = 25 + (i % 4) * 9;
    const y = -4 + (i % 5) * 4.2;
    const zCenter = -105 + Math.sin(ang) * 95;
    cg.position.set(PARKOUR_ORIGIN_X + Math.cos(ang) * dist, y, zCenter);
    group.add(cg);
    skyClouds.push({ group: cg, baseAngle: ang, dist, y, zCenter });
  }

  // Soaring Sky Birds gliding between islands
  const skyBirds: ParkourSkyBird[] = [];
  const birdBodyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
  const birdWingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, side: THREE.DoubleSide });
  for (let b = 0; b < 8; b++) {
    const bg = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 4, 8), birdBodyMat);
    bBody.rotation.x = Math.PI / 2;
    bg.add(bBody);
    const wingGeo = new THREE.PlaneGeometry(0.46, 0.16);
    const lw = new THREE.Mesh(wingGeo, birdWingMat);
    lw.position.set(-0.24, 0.02, 0);
    bg.add(lw);
    const rw = new THREE.Mesh(wingGeo, birdWingMat);
    rw.position.set(0.24, 0.02, 0);
    bg.add(rw);
    group.add(bg);
    skyBirds.push({
      group: bg,
      leftWing: lw,
      rightWing: rw,
      centerX: PARKOUR_ORIGIN_X + ((b % 2 === 0 ? 1 : -1) * 8),
      centerZ: -25 - b * 24,
      baseY: 6.5 + (b % 3) * 2.4,
      radius: 10 + (b % 3) * 3.5,
      speed: 0.55 + (b % 3) * 0.14,
      phase: b * 0.9,
    });
  }

  // Flying Jetpack Sky Companion cheering the player on along the floating islands!
  const jetpackBuddy = createKiboPet(isSoftwareGl);
  applyKiboCustomization(jetpackBuddy, {
    name: 'Piloto Sky',
    species: 'lumi',
    skin: 'sky',
    hat: 'cap',
    glasses: 'goggles',
    accessory: 'jetpack',
    worldTheme: 'meadow',
  });
  jetpackBuddy.root.scale.setScalar(1.05);
  group.add(jetpackBuddy.root);

  const soilMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.86 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, flatShading: true });
  const skyCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    clearcoat: 0.9,
  });

  const islandGrassTex = createFoliageTexture('#4ade80', '#bbf7d0', maxAniso);
  const islandTuftTex = createGrassTuftTexture(maxAniso);
  disposableTextures.push(islandGrassTex, islandTuftTex);

  const islandDecor: IslandDecorAssets = {
    grassTex: islandGrassTex,
    tuftGeo: createIslandGrassTuftGeometry(),
    tuftMats: [0x4ade80, 0x22c55e, 0x86efac].map(
      (col) =>
        new THREE.MeshStandardMaterial({
          map: islandTuftTex,
          color: col,
          alphaTest: 0.36,
          side: THREE.DoubleSide,
          roughness: 0.72,
        })
    ),
    flowerHeadGeo: new THREE.SphereGeometry(0.11, 8, 6),
    flowerMats: [0xf472b6, 0xfef08a, 0xffffff, 0x38bdf8].map(
      (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
    ),
    flowerCenterGeo: new THREE.SphereGeometry(0.055, 6, 6),
    flowerCenterMat: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 }),
    mossRimMat: new THREE.MeshStandardMaterial({
      map: islandGrassTex,
      color: 0x86efac,
      roughness: 0.68,
    }),
  };

  // Starting Plaza Floating Island at (PARKOUR_ORIGIN_X, 0, PARKOUR_START_Z)
  const startGroup = new THREE.Group();
  startGroup.position.set(PARKOUR_ORIGIN_X, 0, PARKOUR_START_Z);
  decorateFloatingIsland(startGroup, 11.4, 7.8, 0x86efac, soilMat, stoneMat, skyCrystalMat, false, 0, islandDecor);
  group.add(startGroup);

  // Return Exit Portal on Start Island
  const exitPortalGroup = new THREE.Group();
  exitPortalGroup.position.set(PARKOUR_ORIGIN_X - 3.9, 0, PARKOUR_START_Z + 0.5);
  const exitPortalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.12, 10, 24),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x4ade80,
      emissiveIntensity: 0.85,
    })
  );
  exitPortalRing.position.y = 1.15;
  exitPortalRing.userData.parkourAction = 'exit';
  exitPortalGroup.add(exitPortalRing);
  clickableMeshes.push(exitPortalRing);

  const exitPortalDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 22),
    new THREE.MeshBasicMaterial({
      color: 0x86efac,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  exitPortalDisc.position.y = 1.15;
  exitPortalDisc.userData.parkourAction = 'exit';
  exitPortalGroup.add(exitPortalDisc);
  clickableMeshes.push(exitPortalDisc);

  const { tex: exitSignTex } = createSignTexture(
    256,
    88,
    (ctx, w, h) => {
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.roundRect(4, 4, w - 8, h - 8, 18);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 32px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌳 PARQUE', w / 2, h / 2);
    },
    maxAniso,
    disposableTextures
  );
  const exitSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.62),
    new THREE.MeshBasicMaterial({ map: exitSignTex, side: THREE.DoubleSide })
  );
  exitSignMesh.position.set(0, 2.55, 0);
  exitSignMesh.userData.parkourAction = 'exit';
  exitPortalGroup.add(exitSignMesh);
  clickableMeshes.push(exitSignMesh);
  group.add(exitPortalGroup);

  // Flying TV Drone Billboard Held by Two Spinning Overhead Rotor Fans!
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 768;
  tvCanvas.height = 256;
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  tvTex.anisotropy = maxAniso;
  disposableTextures.push(tvTex);

  const drawTvScreen = (tvState: ParkourTvState) => {
    const ctx = tvCanvas.getContext('2d')!;
    const w = tvCanvas.width;
    const h = tvCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (tvState.event === 'correct') {
      grad.addColorStop(0, '#059669');
      grad.addColorStop(0.5, '#0EA5E9');
      grad.addColorStop(1, '#10B981');
    } else if (tvState.event === 'wrong') {
      grad.addColorStop(0, '#E11D48');
      grad.addColorStop(0.5, '#F97316');
      grad.addColorStop(1, '#F59E0B');
    } else {
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, '#1E3A8A');
      grad.addColorStop(1, '#312E81');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(8, 8, w - 16, h - 16, 28);
    ctx.fill();
    ctx.strokeStyle = tvState.event === 'wrong' ? '#FEF08A' : '#38BDF8';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Subtle scanline TV feel
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let sy = 24; sy < h - 20; sy += 14) {
      ctx.fillRect(20, sy, w - 40, 3);
    }

    // Header pill badge
    ctx.fillStyle = tvState.event === 'correct' ? '#FEF08A' : tvState.event === 'wrong' ? '#FFF1F2' : '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(32, 22, 292, 46, 16);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 26px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const badgeLabel =
      tvState.event === 'correct'
        ? '¡BIEN HECHO!'
        : tvState.event === 'wrong'
        ? '¡TÚ PUEDES!'
        : `PARKOUR TV · ${tvState.currentObs}/30`;
    ctx.fillText(badgeLabel, 178, 45);

    // Performance rating text top right
    const ratingText =
      tvState.wrongCount === 0
        ? 'Rango: S+ Impecable'
        : tvState.wrongCount <= 2
        ? 'Rango: A Muy bien'
        : 'Rango: B ¡Sigue adelante!';
    ctx.fillStyle = '#FEF9C3';
    ctx.font = '900 26px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ratingText, w - 34, 45);

    // Main Headline & Encouragement Subtitle
    const headline =
      tvState.event === 'correct'
        ? '¡Genial! ¡Vas volando súper bien!'
        : tvState.event === 'wrong'
        ? '¡Ánimo! No te rindas, inténtalo otra vez'
        : tvState.currentObs === 0
        ? 'PARKOUR 30 ISLAS FLOTANTES'
        : tvState.currentObs >= 25
        ? '¡Ya casi llegas a la meta!'
        : `¡Excelente ritmo! Isla ${tvState.currentObs} de 30`;
    const sub =
      tvState.message ??
      (tvState.currentObs === 0
        ? 'Salta las islas, usa escaleras y supera las puertas'
        : tvState.wrongCount === 0
        ? 'Cero fallos hasta ahora. ¡Sigue así!'
        : '¡Cada salto te hace más fuerte!');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px Fredoka, Nunito, sans-serif';
    ctx.fillText(headline, w / 2, 134, w - 58);

    ctx.fillStyle = '#E0F2FE';
    ctx.font = '800 30px Fredoka, Nunito, sans-serif';
    ctx.fillText(sub, w / 2, 200, w - 58);
    tvTex.needsUpdate = true;
  };

  drawTvScreen({ currentObs: 0, wrongCount: 0, event: 'start' });

  const tvDroneGroup = new THREE.Group();
  const tvStartX = PARKOUR_ORIGIN_X + 0.5;
  const tvStartY = 5.6;
  const tvStartZ = PARKOUR_START_Z - 7.8;
  tvDroneGroup.position.set(tvStartX, tvStartY, tvStartZ);

  const tvShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.45,
    clearcoat: 0.55,
  });
  const tvTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // Outer TV Chassis & Glowing Screen
  const tvChassis = new THREE.Mesh(new THREE.BoxGeometry(6.3, 2.25, 0.42), tvShellMat);
  tvChassis.castShadow = true;
  tvDroneGroup.add(tvChassis);

  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(6.46, 2.38, 0.28), tvTrimMat);
  tvBezel.position.z = -0.02;
  tvDroneGroup.add(tvBezel);

  const tvScreenFront = new THREE.Mesh(
    new THREE.PlaneGeometry(5.96, 1.98),
    new THREE.MeshBasicMaterial({ map: tvTex })
  );
  tvScreenFront.position.z = 0.22;
  tvDroneGroup.add(tvScreenFront);

  const tvScreenBack = new THREE.Mesh(
    new THREE.PlaneGeometry(5.96, 1.98),
    new THREE.MeshBasicMaterial({ map: tvTex })
  );
  tvScreenBack.position.z = -0.22;
  tvScreenBack.rotation.y = Math.PI;
  tvDroneGroup.add(tvScreenBack);

  // Two Sleek Thin Open Overhead Propeller Fans ("dos ventiladores sosteniendo el cartel")
  const tvRotors: THREE.Group[] = [];
  const fanHubMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.65 });
  const fanBladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.35 });

  [-2.25, 2.25].forEach((fx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 8), fanHubMat);
    strut.position.set(fx, 1.38, 0);
    tvDroneGroup.add(strut);

    const motorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 10), tvShellMat);
    motorHub.position.set(fx, 1.72, 0);
    tvDroneGroup.add(motorHub);

    const rotor = new THREE.Group();
    rotor.position.set(fx, 1.79, 0);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, 0.13), fanBladeMat);
      const angle = (b * Math.PI) / 2;
      blade.rotation.y = angle;
      blade.rotation.x = 0.14;
      blade.position.set(Math.cos(angle) * 0.36, 0, -Math.sin(angle) * 0.36);
      rotor.add(blade);
    }
    const spinnerCap = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 10), tvTrimMat);
    spinnerCap.position.y = 0.06;
    rotor.add(spinnerCap);
    tvDroneGroup.add(rotor);
    tvRotors.push(rotor);
  });

  group.add(tvDroneGroup);
  let lastTvKey = 'start|0|0|';
  const setTvState = (tvState: ParkourTvState) => {
    const key = `${tvState.event ?? 'progress'}|${tvState.currentObs}|${tvState.wrongCount}|${tvState.message ?? ''}`;
    if (key === lastTvKey) return;
    lastTvKey = key;
    drawTvScreen(tvState);
  };

  // Build 30 Varied Floating Sky Islands along a Winding S-Curve!
  const obstacles: ParkourObstacle[] = [];
  const LADDER_IDS = new Set([4, 11, 18, 24]);
  const DOOR_IDS = new Set([7, 13, 19, 27]);
  const BOUNCE_IDS = new Set([3, 9, 16, 22, 28]);
  const MOVING_IDS = new Set([6, 12, 17, 23, 29]);
  const ISLAND_GRASS_COLS = [0x86efac, 0x4ade80, 0x6ee7b7, 0xbbf7d0, 0x34d399, 0xa7f3d0];

  const ladderRailMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.25 });
  const ladderRungMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const doorFrameMat = new THREE.MeshPhysicalMaterial({ color: 0xfef08a, roughness: 0.25, clearcoat: 0.6 });
  const bounceSpringMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xdb2777,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  let curY = 0.25;
  let curZ = -2.4;

  let finishVortexRing = new THREE.Mesh();
  let finishVortexDisc = new THREE.Mesh();

  for (let id = 1; id <= 30; id++) {
    let kind: ParkourObstacleKind = 'platform';
    if (id === 30) kind = 'finish';
    else if (LADDER_IDS.has(id)) kind = 'ladder';
    else if (DOOR_IDS.has(id)) kind = 'doors';
    else if (BOUNCE_IDS.has(id)) kind = 'bounce';
    else if (MOVING_IDS.has(id)) kind = 'moving';

    const obsGroup = new THREE.Group();
    // Winding exploratory S-curve X path across floating islands (kept well inside [-176, -144])
    const sCurve = Math.sin(id * 0.62) * 5.8 + (id % 2 === 0 ? 1.3 : -1.3);
    const baseX =
      kind === 'finish'
        ? PARKOUR_ORIGIN_X
        : kind === 'doors' || kind === 'ladder'
        ? PARKOUR_ORIGIN_X + Math.sin(id * 0.55) * 3.2
        : PARKOUR_ORIGIN_X + THREE.MathUtils.clamp(sCurve, -8.8, 8.8);

    let w = 4.6;
    let d = 4.3;
    let ampX = 0;
    let speed = 0;

    if (kind === 'finish') {
      curZ -= 6.8;
      curY = Math.max(0.6, curY + 0.4);
      w = 8.8;
      d = 6.8;
      decorateFloatingIsland(obsGroup, w, d, 0x86efac, soilMat, stoneMat, skyCrystalMat, false, id, islandDecor);
      const goldEdge = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.24, 0.1, d + 0.24),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.28 })
      );
      goldEdge.position.y = -0.26;
      obsGroup.add(goldEdge);

      // Golden Victory Arch & Sky Vortex (Flies player back to Park!)
      finishVortexRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.18, 12, 32),
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.9,
        })
      );
      finishVortexRing.position.set(0, 2.0, -1.1);
      obsGroup.add(finishVortexRing);

      finishVortexDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.6, 28),
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        })
      );
      finishVortexDisc.position.set(0, 2.0, -1.1);
      obsGroup.add(finishVortexDisc);

      const { tex: winTex } = createSignTexture(
        560,
        132,
        (ctx, cw, ch) => {
          ctx.fillStyle = '#7C2D12';
          ctx.beginPath();
          ctx.roundRect(4, 4, cw - 8, ch - 8, 20);
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.font = '900 38px Fredoka, Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🏆 ¡META #30! VUELA AL PARQUE 🦅', cw / 2, ch / 2, cw - 36);
        },
        maxAniso,
        disposableTextures
      );
      const winSign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.8, 1.38),
        new THREE.MeshBasicMaterial({ map: winTex, side: THREE.DoubleSide })
      );
      winSign.position.set(0, 4.45, -1.1);
      obsGroup.add(winSign);

      obsGroup.position.set(baseX, curY, curZ);
      group.add(obsGroup);
      obstacles.push({
        id,
        kind,
        baseX,
        x: baseX,
        prevX: baseX,
        z: curZ,
        topY: curY,
        w,
        d,
        ampX: 0,
        speed: 0,
        phase: id * 0.7,
        group: obsGroup,
      });
      continue;
    }

    if (kind === 'ladder') {
      curZ -= 6.5;
      const bottomY = curY;
      const climbHeight = 2.85;
      const topY = bottomY + climbHeight;
      w = 4.8;
      d = 4.9;

      // Lower step apron island in front of ladder (now with lush grass!)
      const apronGroup = new THREE.Group();
      apronGroup.position.set(0, 0, 2.5);
      decorateFloatingIsland(apronGroup, 4.2, 2.6, 0x6ee7b7, soilMat, stoneMat, skyCrystalMat, false, id, islandDecor);
      obsGroup.add(apronGroup);

      // Tall upper floating cliff island behind ladder
      const upperGroup = new THREE.Group();
      upperGroup.position.set(0, climbHeight, -0.8);
      const upperDeckMat = decorateFloatingIsland(
        upperGroup,
        w,
        d,
        0x86efac,
        soilMat,
        stoneMat,
        skyCrystalMat,
        id % 5 === 0,
        id,
        islandDecor
      );
      const cliffWall = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.94, climbHeight + 0.1, d * 0.92),
        soilMat
      );
      cliffWall.position.set(0, -climbHeight / 2 - 0.15, 0);
      upperGroup.add(cliffWall);
      obsGroup.add(upperGroup);

      // Twin golden vertical rails + 7 bright rungs on front face
      const ladderFrontLocalZ = 1.68;
      [-0.58, 0.58].forEach((rx) => {
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.075, climbHeight + 0.45, 8),
          ladderRailMat
        );
        rail.position.set(rx, climbHeight / 2 + 0.1, ladderFrontLocalZ);
        obsGroup.add(rail);
      });
      for (let r = 0; r < 7; r++) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.18, 8), ladderRungMat);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(0, 0.35 + (r / 6) * (climbHeight - 0.3), ladderFrontLocalZ);
        obsGroup.add(rung);
      }

      obsGroup.position.set(baseX, bottomY, curZ);
      group.add(obsGroup);

      obstacles.push({
        id,
        kind,
        baseX,
        x: baseX,
        prevX: baseX,
        z: curZ - 0.8,
        topY,
        w,
        d,
        ampX: 0,
        speed: 0,
        phase: id * 0.7,
        group: obsGroup,
        topMat: upperDeckMat,
        ladder: {
          x: baseX,
          frontZ: curZ + ladderFrontLocalZ + 0.45,
          bottomY,
          topY,
        },
      });
      curY = topY;
      curZ -= 1.2;
      continue;
    }

    if (kind === 'doors') {
      curZ -= 7.2;
      curY = Math.max(0.25, curY - 0.35);
      w = 8.4;
      d = 6.2;
      const deckMat = decorateFloatingIsland(
        obsGroup,
        w,
        d,
        0x86efac,
        soilMat,
        stoneMat,
        skyCrystalMat,
        false,
        id,
        islandDecor
      );

      // Build 2 Full-Width Choice Doors + Solid Side Barrier Walls (No Edge Bypass!)
      const buildDoorFrame = (sideX: number, doorColor: number): THREE.Group => {
        const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.85, 0.44), doorFrameMat);
        pillarL.position.set(sideX - 1.15, 1.42, 0);
        obsGroup.add(pillarL);
        const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.85, 0.44), doorFrameMat);
        pillarR.position.set(sideX + 1.15, 1.42, 0);
        obsGroup.add(pillarR);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.38, 0.48), doorFrameMat);
        lintel.position.set(sideX, 2.86, 0);
        obsGroup.add(lintel);

        const pivot = new THREE.Group();
        pivot.position.set(sideX - 0.96, 0, 0);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(1.94, 2.65, 0.18),
          new THREE.MeshPhysicalMaterial({
            color: doorColor,
            emissive: doorColor,
            emissiveIntensity: 0.24,
            roughness: 0.24,
            clearcoat: 0.65,
          })
        );
        panel.position.set(0.97, 1.32, 0);
        pivot.add(panel);
        obsGroup.add(pivot);
        return pivot;
      };

      const leftPivot = buildDoorFrame(-1.95, 0x0ea5e9);
      const rightPivot = buildDoorFrame(1.95, 0xec4899);

      const centerWall = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.85, 0.46), doorFrameMat);
      centerWall.position.set(0, 1.42, 0);
      obsGroup.add(centerWall);

      const leftOuterWall = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.85, 0.5), doorFrameMat);
      leftOuterWall.position.set(-3.72, 1.42, 0);
      obsGroup.add(leftOuterWall);
      const rightOuterWall = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.85, 0.5), doorFrameMat);
      rightOuterWall.position.set(3.72, 1.42, 0);
      obsGroup.add(rightOuterWall);

      const puzzle = PARKOUR_DOOR_PUZZLES[(id + 1) % PARKOUR_DOOR_PUZZLES.length];
      const { canvas: signCanvas, tex: signTex } = createSignTexture(
        1024,
        384,
        () => {},
        maxAniso,
        disposableTextures
      );
      drawDoorClueBoard(signCanvas, puzzle);
      signTex.needsUpdate = true;

      const clueSign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 2.4),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      clueSign.position.set(0, 4.25, 0.18);
      obsGroup.add(clueSign);

      obsGroup.position.set(baseX, curY, curZ);
      group.add(obsGroup);
      obstacles.push({
        id,
        kind,
        baseX,
        x: baseX,
        prevX: baseX,
        z: curZ,
        topY: curY,
        w,
        d,
        ampX: 0,
        speed: 0,
        phase: id * 0.7,
        group: obsGroup,
        topMat: deckMat,
        doors: {
          puzzle,
          solved: false,
          openProgress: 0,
          leftPivot,
          rightPivot,
          signTex,
          signCanvas,
          doorZ: curZ,
        },
      });
      curZ -= 1.2;
      continue;
    }

    // Standard, Moving, or Bounce Pad Floating Sky Island
    // Generous Z separation (~8.0 - 9.0 units between centers) so 1 jump reaches 1 island cleanly!
    const prevWasBounce = BOUNCE_IDS.has(id - 1);
    curZ -= prevWasBounce ? 9.0 : 7.85;
    if (prevWasBounce) {
      curY += 1.4;
    } else if (kind !== 'bounce') {
      curY = Math.max(0.25, curY + (id % 3 === 0 ? 0.35 : -0.15));
    }

    if (kind === 'moving') {
      w = 4.2;
      d = 3.6;
      ampX = 2.6;
      speed = 1.15 + (id % 3) * 0.22;
    } else if (kind === 'bounce') {
      w = 4.4;
      d = 3.8;
    } else {
      w = id % 5 === 0 ? 5.0 : 4.2;
      d = id % 5 === 0 ? 4.3 : 3.65;
    }

    const isCheckpoint = id % 5 === 0;
    const col = ISLAND_GRASS_COLS[id % ISLAND_GRASS_COLS.length];
    const platMat = decorateFloatingIsland(
      obsGroup,
      w,
      d,
      col,
      soilMat,
      stoneMat,
      skyCrystalMat,
      isCheckpoint,
      id,
      islandDecor
    );

    if (kind === 'bounce') {
      const springDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.38, 0.26, 20), bounceSpringMat);
      springDisc.position.y = 0.14;
      obsGroup.add(springDisc);
      const springCenter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.82, 0.82, 0.3, 16),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.55 })
      );
      springCenter.position.y = 0.15;
      obsGroup.add(springCenter);
    }

    let checkpointRing: THREE.Mesh | undefined;
    if (isCheckpoint) {
      // Glowing Checkpoint Question Diamond on every 5th island (5, 10, 15, 20, 25)!
      checkpointRing = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.78,
        })
      );
      checkpointRing.position.set(w / 2 - 0.5, 1.2, 0);
      obsGroup.add(checkpointRing);
    }

    obsGroup.position.set(baseX, curY, curZ);
    group.add(obsGroup);

    obstacles.push({
      id,
      kind,
      baseX,
      x: baseX,
      prevX: baseX,
      z: curZ,
      topY: curY,
      w,
      d,
      ampX,
      speed,
      phase: id * 0.9,
      group: obsGroup,
      topMat: platMat,
      checkpointRing,
    });
  }

  const refreshDoors = () => {
    const shuffled = [...PARKOUR_DOOR_PUZZLES];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    let idx = 0;
    obstacles.forEach((obs) => {
      if (!obs.doors) return;
      obs.doors.puzzle = shuffled[idx % shuffled.length];
      idx++;
      obs.doors.solved = false;
      obs.doors.openProgress = 0;
      obs.doors.leftPivot.rotation.y = 0;
      obs.doors.rightPivot.rotation.y = 0;
      drawDoorClueBoard(obs.doors.signCanvas, obs.doors.puzzle);
      obs.doors.signTex.needsUpdate = true;
    });
  };

  const updateVisuals = (
    elapsed: number,
    dt: number,
    clearedCheckpoints: Set<number>,
    playerPos?: THREE.Vector3
  ) => {
    exitPortalDisc.rotation.z = elapsed * 1.5;
    exitPortalRing.rotation.z = -elapsed * 0.9;
    finishVortexDisc.rotation.z = elapsed * 2.0;
    finishVortexRing.rotation.z = -elapsed * 1.1;

    // Spin both overhead TV drone fans in opposite directions
    if (tvRotors[0]) tvRotors[0].rotation.y += dt * 22;
    if (tvRotors[1]) tvRotors[1].rotation.y -= dt * 22;

    // Hover higher & farther ahead at start (bobbing gently up/down), then follow ahead of player across all 30 islands!
    const isNearStart = !playerPos || playerPos.z > PARKOUR_START_Z - 3.2;
    const bobY = Math.sin(elapsed * 2.15) * 0.42;
    if (isNearStart) {
      tvDroneGroup.position.x = THREE.MathUtils.damp(tvDroneGroup.position.x, tvStartX, 5, dt);
      tvDroneGroup.position.y = THREE.MathUtils.damp(tvDroneGroup.position.y, tvStartY + bobY, 5, dt);
      tvDroneGroup.position.z = THREE.MathUtils.damp(tvDroneGroup.position.z, tvStartZ, 5, dt);
    } else if (playerPos) {
      const followX = THREE.MathUtils.clamp(playerPos.x + 2.8, PARKOUR_ORIGIN_X - 11, PARKOUR_ORIGIN_X + 11);
      const followY = Math.max(5.2, playerPos.y + 4.35) + bobY;
      const followZ = Math.max(-256, playerPos.z - 8.2);
      tvDroneGroup.position.x = THREE.MathUtils.damp(tvDroneGroup.position.x, followX, 4.2, dt);
      tvDroneGroup.position.y = THREE.MathUtils.damp(tvDroneGroup.position.y, followY, 4.5, dt);
      tvDroneGroup.position.z = THREE.MathUtils.damp(tvDroneGroup.position.z, followZ, 4.2, dt);
    }

    skyClouds.forEach((c, idx) => {
      const a = c.baseAngle + elapsed * (0.014 + idx * 0.0018);
      c.group.position.x = PARKOUR_ORIGIN_X + Math.cos(a) * c.dist;
      c.group.position.y = c.y + Math.sin(elapsed * 0.6 + idx) * 0.35;
      c.group.lookAt(PARKOUR_ORIGIN_X, c.group.position.y, c.zCenter);
    });

    skyBirds.forEach((bird) => {
      const ang = elapsed * bird.speed + bird.phase;
      const nx = bird.centerX + Math.cos(ang) * bird.radius;
      const nz = bird.centerZ + Math.sin(ang) * bird.radius;
      const ny = bird.baseY + Math.sin(elapsed * 1.8 + bird.phase) * 0.65;
      const tx = bird.centerX + Math.cos(ang + 0.08) * bird.radius;
      const tz = bird.centerZ + Math.sin(ang + 0.08) * bird.radius;
      bird.group.position.set(nx, ny, nz);
      bird.group.lookAt(tx, ny, tz);
      const flap = Math.sin(elapsed * 9.5 + bird.phase) * 0.55;
      bird.leftWing.rotation.z = flap;
      bird.rightWing.rotation.z = -flap;
    });

    // Flying Jetpack Companion gliding close alongside the floating islands waving at the player!
    const jetAng = elapsed * 0.55;
    const jx = PARKOUR_ORIGIN_X + Math.sin(jetAng) * 7.8;
    const jz = -18 - ((Math.sin(jetAng * 0.45) * 0.5 + 0.5) * 140);
    const jy = 4.2 + Math.sin(elapsed * 2.1) * 1.1;
    const nextAng = jetAng + 0.05;
    const nextJx = PARKOUR_ORIGIN_X + Math.sin(nextAng) * 7.8;
    const nextJz = -18 - ((Math.sin(nextAng * 0.45) * 0.5 + 0.5) * 140);
    jetpackBuddy.root.position.set(jx, jy, jz);
    jetpackBuddy.root.rotation.y = Math.atan2(nextJx - jx, nextJz - jz);
    updateKiboAnimation(jetpackBuddy, elapsed, dt, {
      speed: 0.4,
      isJumping: false,
      jumpY: 0,
      reaction: 'arm_cheer',
      reactionTimer: 1.0,
      boundedHop: true,
    });

    obstacles.forEach((obs) => {
      obs.prevX = obs.x;
      if (obs.kind === 'moving') {
        obs.x = obs.baseX + Math.sin(elapsed * obs.speed + obs.phase) * obs.ampX;
        obs.group.position.x = obs.x;
      }
      if (obs.checkpointRing) {
        obs.checkpointRing.rotation.y = elapsed * 2.4;
        obs.checkpointRing.position.y = 1.2 + Math.sin(elapsed * 3.5 + obs.phase) * 0.14;
        const done = clearedCheckpoints.has(obs.id);
        const mat = obs.checkpointRing.material as THREE.MeshStandardMaterial;
        mat.color.set(done ? 0x22c55e : 0xfacc15);
        mat.emissive.set(done ? 0x16a34a : 0xf59e0b);
      }
      if (obs.doors && obs.doors.solved && obs.doors.openProgress < 1) {
        obs.doors.openProgress = Math.min(1, obs.doors.openProgress + dt * 3.6);
        const swing = obs.doors.openProgress * 1.48;
        if (obs.doors.puzzle.correctSide === 'left') {
          obs.doors.leftPivot.rotation.y = -swing;
        } else {
          obs.doors.rightPivot.rotation.y = swing;
        }
      }
    });
  };

  return {
    group,
    obstacles,
    exitPortalDisc,
    exitPortalRing,
    finishVortexDisc,
    finishVortexRing,
    skyClouds,
    skyBirds,
    jetpackBuddy,
    setTvState,
    refreshDoors,
    updateVisuals,
    disposeExtra: () => {
      jetpackBuddy.disposeTextures();
    },
  };
}
