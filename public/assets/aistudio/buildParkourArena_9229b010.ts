import * as THREE from 'three';
import { ParkourDoorPuzzle, PARKOUR_DOOR_PUZZLES } from '../data/parkourQuestions';
import { ParkourObstacleKind } from '../types/game';
import {
  applyKiboCustomization,
  createKiboPet,
  KiboRig,
  updateKiboAnimation,
} from './createKiboPet';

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
  refreshDoors: () => void;
  updateVisuals: (elapsed: number, dt: number, clearedCheckpoints: Set<number>) => void;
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
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  // Append any unmerged trailing words onto final line so maxWidth clipping shrinks cleanly
  const usedWords = lines.join(' ').split(/\s+/).length;
  if (usedWords < words.length && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1]} ${words.slice(usedWords).join(' ')}`;
  }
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

  // Clue question box — guaranteed fit with automatic wrapping + maxWidth safety
  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 40px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxClueWidth = w - 108;
  let clueLines = wrapLines(ctx, puzzle.clueEs, maxClueWidth, 2);
  if (clueLines.length > 1) {
    ctx.font = '900 34px Fredoka, Nunito, sans-serif';
    clueLines = wrapLines(ctx, puzzle.clueEs, maxClueWidth, 2);
    ctx.fillText(clueLines[0], w / 2, 74, maxClueWidth);
    ctx.fillText(clueLines[1], w / 2, 122, maxClueWidth);
  } else {
    ctx.fillText(clueLines[0] ?? puzzle.clueEs, w / 2, 96, maxClueWidth);
  }

  // Left door choice box
  const boxY = 172;
  const boxH = h - boxY - 36;
  const boxW = w / 2 - 58;
  ctx.fillStyle = '#0EA5E9';
  ctx.beginPath();
  ctx.roundRect(36, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px Fredoka, Nunito, sans-serif';
  ctx.fillText(`⬅ ${puzzle.leftLabel}`, 36 + boxW / 2, boxY + boxH / 2, boxW - 36);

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
  ctx.font = '900 36px Fredoka, Nunito, sans-serif';
  ctx.fillText(`${puzzle.rightLabel} ➡`, rightX + boxW / 2, boxY + boxH / 2, boxW - 36);
}

/**
 * Sculpts a chunky Minecraft-inspired floating island with lush grass slab,
 * soil rim, tapered jagged cobblestone underside, and surface props.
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
  variantIdx: number
): THREE.MeshPhysicalMaterial {
  const grassMat = new THREE.MeshPhysicalMaterial({
    color: grassHex,
    roughness: 0.58,
    clearcoat: 0.18,
  });

  // Top grass cap
  const grassSlab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, d), grassMat);
  grassSlab.position.y = -0.17;
  grassSlab.receiveShadow = true;
  grassSlab.castShadow = true;
  obsGroup.add(grassSlab);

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

  // Hanging side rock tooth + moss tufts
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
    // Tiny stylized bush / flower patch
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 })
    );
    bush.position.set(cornerX, 0.16, cornerZ);
    obsGroup.add(bush);
  }

  if (isCheckpoint) {
    // Glowing wooden lantern post beside checkpoint diamond
    const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.25, 8), postMat);
    post.position.set(-w * 0.4, 0.62, 0);
    obsGroup.add(post);
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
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

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, flatShading: true });
  const skyCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    clearcoat: 0.9,
  });

  // Starting Plaza Floating Island at (PARKOUR_ORIGIN_X, 0, PARKOUR_START_Z)
  const startGroup = new THREE.Group();
  startGroup.position.set(PARKOUR_ORIGIN_X, 0, PARKOUR_START_Z);
  decorateFloatingIsland(startGroup, 11.4, 7.8, 0x22c55e, soilMat, stoneMat, skyCrystalMat, false, 0);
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

  // Start Banner Signboard
  const { tex: startBannerTex } = createSignTexture(
    560,
    146,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0EA5E9');
      grad.addColorStop(0.5, '#6366F1');
      grad.addColorStop(1, '#10B981');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(6, 6, w - 12, h - 12, 22);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 36px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡ PARKOUR 30 ISLAS FLOTANTES 🏆', w / 2, 50, w - 40);
      ctx.fillStyle = '#FEF9C3';
      ctx.font = '800 22px Fredoka, Nunito, sans-serif';
      ctx.fillText('¡Cada 5 islas hay reto, escaleras y puertas!', w / 2, 102, w - 40);
    },
    maxAniso,
    disposableTextures
  );
  const startBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.52),
    new THREE.MeshBasicMaterial({ map: startBannerTex, side: THREE.DoubleSide })
  );
  startBanner.position.set(PARKOUR_ORIGIN_X + 0.8, 3.1, PARKOUR_START_Z - 2.6);
  group.add(startBanner);

  // Build 30 Varied Floating Sky Islands along a Winding S-Curve!
  const obstacles: ParkourObstacle[] = [];
  const LADDER_IDS = new Set([4, 11, 18, 24]);
  const DOOR_IDS = new Set([7, 13, 19, 27]);
  const BOUNCE_IDS = new Set([3, 9, 16, 22, 28]);
  const MOVING_IDS = new Set([6, 12, 17, 23, 29]);
  const ISLAND_GRASS_COLS = [0x22c55e, 0x16a34a, 0x34d399, 0x10b981, 0x4ade80, 0x0ea5e9];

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
    // Winding exploratory S-curve X path across floating islands (kept well inside [-179, -141])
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
      decorateFloatingIsland(obsGroup, w, d, 0xfacc15, soilMat, stoneMat, skyCrystalMat, false, id);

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

      // Lower step apron island in front of ladder
      const apronGroup = new THREE.Group();
      apronGroup.position.set(0, 0, 2.5);
      decorateFloatingIsland(apronGroup, 4.2, 2.6, 0x0ea5e9, soilMat, stoneMat, skyCrystalMat, false, id);
      obsGroup.add(apronGroup);

      // Tall upper floating cliff island behind ladder
      const upperGroup = new THREE.Group();
      upperGroup.position.set(0, climbHeight, -0.8);
      const upperDeckMat = decorateFloatingIsland(
        upperGroup,
        w,
        d,
        0x22c55e,
        soilMat,
        stoneMat,
        skyCrystalMat,
        id % 5 === 0,
        id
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
      w = 7.4;
      d = 6.0;
      const deckMat = decorateFloatingIsland(
        obsGroup,
        w,
        d,
        0x4f46e5,
        soilMat,
        stoneMat,
        skyCrystalMat,
        false,
        id
      );

      // Build 2 Side-by-Side Choice Doors + Overhead High-Res Wrapped Clue Billboard
      const buildDoorFrame = (sideX: number, doorColor: number): THREE.Group => {
        const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.7, 0.4), doorFrameMat);
        pillarL.position.set(sideX - 1.0, 1.35, 0);
        obsGroup.add(pillarL);
        const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.7, 0.4), doorFrameMat);
        pillarR.position.set(sideX + 1.0, 1.35, 0);
        obsGroup.add(pillarR);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.44), doorFrameMat);
        lintel.position.set(sideX, 2.72, 0);
        obsGroup.add(lintel);

        const pivot = new THREE.Group();
        pivot.position.set(sideX - 0.82, 0, 0);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(1.64, 2.5, 0.16),
          new THREE.MeshPhysicalMaterial({
            color: doorColor,
            emissive: doorColor,
            emissiveIntensity: 0.22,
            roughness: 0.24,
            clearcoat: 0.65,
          })
        );
        panel.position.set(0.82, 1.25, 0);
        pivot.add(panel);
        obsGroup.add(pivot);
        return pivot;
      };

      const leftPivot = buildDoorFrame(-1.65, 0x0ea5e9);
      const rightPivot = buildDoorFrame(1.65, 0xec4899);

      const centerWall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.7, 0.42), doorFrameMat);
      centerWall.position.set(0, 1.35, 0);
      obsGroup.add(centerWall);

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
    // Wider Z separation (~6.5 - 7.6 units between island centers) so 1 jump = 1 island!
    const prevWasBounce = BOUNCE_IDS.has(id - 1);
    curZ -= prevWasBounce ? 7.6 : 6.65;
    if (prevWasBounce) {
      curY += 1.4;
    } else if (kind !== 'bounce') {
      curY = Math.max(0.25, curY + (id % 3 === 0 ? 0.35 : -0.15));
    }

    if (kind === 'moving') {
      w = 4.4;
      d = 4.2;
      ampX = 2.6;
      speed = 1.15 + (id % 3) * 0.22;
    } else if (kind === 'bounce') {
      w = 4.6;
      d = 4.5;
    } else {
      w = id % 5 === 0 ? 5.2 : 4.5;
      d = id % 5 === 0 ? 4.8 : 4.3;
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
      id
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

  const updateVisuals = (elapsed: number, dt: number, clearedCheckpoints: Set<number>) => {
    exitPortalDisc.rotation.z = elapsed * 1.5;
    exitPortalRing.rotation.z = -elapsed * 0.9;
    finishVortexDisc.rotation.z = elapsed * 2.0;
    finishVortexRing.rotation.z = -elapsed * 1.1;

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

    // Flying Jetpack Companion gliding figure-8 along the course waving at the player
    const jetAng = elapsed * 0.42;
    const jx = PARKOUR_ORIGIN_X + Math.sin(jetAng) * 14.5;
    const jz = -82 + Math.cos(jetAng * 0.5) * 72;
    const jy = 5.4 + Math.sin(elapsed * 1.9) * 1.25;
    const nextJx = PARKOUR_ORIGIN_X + Math.sin(jetAng + 0.05) * 14.5;
    const nextJz = -82 + Math.cos((jetAng + 0.05) * 0.5) * 72;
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
    refreshDoors,
    updateVisuals,
    disposeExtra: () => {
      jetpackBuddy.disposeTextures();
    },
  };
}
