import * as THREE from 'three';
import { ALL_SKINS } from '../data/gameContent';
import { PetCustomization, PetReaction } from '../types/game';
import {
  createFeatherNormalTexture,
  createFeatherTexture,
  createFurNormalTexture,
  createFurTexture,
  createGlowSpriteTexture,
  createIrisTexture,
  createLeatherNormalTexture,
  createLeatherTexture,
  createPolkaStarTexture,
  createSoftShadowTexture,
  createStripedTexture,
  createWovenScarfNormalTexture,
  createWovenScarfTexture,
} from './proceduralTextures';

export interface KiboRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  dogLeftEar: THREE.Group;
  dogRightEar: THREE.Group;
  sheepLeftEar: THREE.Group;
  sheepRightEar: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  lumiLeftBrow: THREE.Mesh;
  lumiRightBrow: THREE.Mesh;
  dogLeftBrow: THREE.Mesh;
  dogRightBrow: THREE.Mesh;
  sheepLeftBrow: THREE.Mesh;
  sheepRightBrow: THREE.Mesh;
  tailGroup: THREE.Group;
  tailSeg2: THREE.Group;
  tailLantern: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  lumiLeftEyelid: THREE.Mesh;
  lumiRightEyelid: THREE.Mesh;
  dogLeftEyelid: THREE.Mesh;
  dogRightEyelid: THREE.Mesh;
  sheepLeftEyelid: THREE.Mesh;
  sheepRightEyelid: THREE.Mesh;
  leftClosedSeam: THREE.Mesh;
  rightClosedSeam: THREE.Mesh;
  lumiLeftClosedSeam: THREE.Mesh;
  lumiRightClosedSeam: THREE.Mesh;
  dogLeftClosedSeam: THREE.Mesh;
  dogRightClosedSeam: THREE.Mesh;
  sheepLeftClosedSeam: THREE.Mesh;
  sheepRightClosedSeam: THREE.Mesh;
  leftEyeLook: THREE.Group;
  rightEyeLook: THREE.Group;
  lumiLeftEyeLook: THREE.Group;
  lumiRightEyeLook: THREE.Group;
  dogLeftEyeLook: THREE.Group;
  dogRightEyeLook: THREE.Group;
  sheepLeftEyeLook: THREE.Group;
  sheepRightEyeLook: THREE.Group;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  lumiLeftPupil: THREE.Mesh;
  lumiRightPupil: THREE.Mesh;
  dogLeftPupil: THREE.Mesh;
  dogRightPupil: THREE.Mesh;
  sheepLeftPupil: THREE.Mesh;
  sheepRightPupil: THREE.Mesh;
  lumiLowerBeak: THREE.Group;
  lumiCrestRig: THREE.Group;
  bellyCrystal: THREE.Mesh;
  bellyHalo: THREE.Object3D;
  chestGemLight?: THREE.PointLight;
  contactShadow: THREE.Mesh;
  lumiOnlyParts: THREE.Object3D[];
  nekoOnlyParts: THREE.Object3D[];
  dogOnlyParts: THREE.Object3D[];
  sheepOnlyParts: THREE.Object3D[];
  adventurerScarf: THREE.Group;
  adventurerBackpack: THREE.Group;
  astronautSuitGroup: THREE.Group;
  astroSuitPrimaryMat: THREE.MeshPhysicalMaterial;
  astroSuitAccentMat: THREE.MeshStandardMaterial;
  pilotCostumeGroup: THREE.Group;
  pilotForeheadGoggles: THREE.Group;
  pilotLeftGlove: THREE.Group;
  pilotRightGlove: THREE.Group;
  ninjaCostumeGroup: THREE.Group;
  knightCostumeGroup: THREE.Group;
  nekoCollarRing: THREE.Mesh;
  hatsContainer: THREE.Group;
  glassesContainer: THREE.Group;
  backAccContainer: THREE.Group;
  hatSlots: Record<string, THREE.Object3D>;
  glassesSlots: Record<string, THREE.Object3D>;
  accessorySlots: Record<string, THREE.Object3D>;
  auraOrbit: THREE.Group;
  haloFloat?: THREE.Group;
  wingsLeft?: THREE.Object3D;
  wingsRight?: THREE.Object3D;
  dragonWingLeft?: THREE.Object3D;
  dragonWingRight?: THREE.Object3D;
  bodyMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshPhysicalMaterial;
  wingTipMat: THREE.MeshPhysicalMaterial;
  irisMat: THREE.MeshStandardMaterial;
  dogEarMat: THREE.MeshPhysicalMaterial;
  sheepWoolMat: THREE.MeshPhysicalMaterial;
  speciesKind: 'lumi' | 'neko' | 'dog' | 'sheep';
  isNeko: boolean;
  isDog: boolean;
  isSheep: boolean;
  setSpeciesSurface: (isFurSpecies: boolean) => void;
  blinkTimer: number;
  nextBlink: number;
  disposeTextures: () => void;
}

export interface KiboAnimState {
  speed: number;
  isRunning?: boolean;
  isJumping: boolean;
  jumpY: number;
  velY?: number;
  landSquash?: number;
  reaction: PetReaction;
  reactionTimer: number;
  calmMotion?: boolean;
  boundedHop?: boolean;
  somersaultAngle?: number;
  isClimbing?: boolean;
  eyeLookX?: number;
  eyeLookY?: number;
  headLookX?: number;
  headLookY?: number;
}

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createHeartShape(scale = 0.16): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -scale * 0.85);
  s.bezierCurveTo(scale * 1.25, -scale * 0.05, scale * 1.1, scale * 1.05, 0, scale * 0.45);
  s.bezierCurveTo(-scale * 1.1, scale * 1.05, -scale * 1.25, -scale * 0.05, 0, -scale * 0.85);
  return s;
}

function createWingShape(scale = 0.48): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(scale * 0.35, scale * 0.9, scale * 1.25, scale * 1.05, scale * 1.15, scale * 0.35);
  s.bezierCurveTo(scale * 1.1, -scale * 0.05, scale * 0.65, -scale * 0.1, scale * 0.55, -scale * 0.2);
  s.bezierCurveTo(scale * 0.95, -scale * 0.35, scale * 0.85, -scale * 0.95, scale * 0.25, -scale * 0.72);
  s.bezierCurveTo(scale * 0.08, -scale * 0.55, scale * 0.04, -scale * 0.2, 0, 0);
  return s;
}

function createRhombusShape(w = 0.11, h = 0.16): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, h);
  s.lineTo(w, 0);
  s.lineTo(0, -h);
  s.lineTo(-w, 0);
  s.closePath();
  return s;
}

function createVisorHudTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#22d3ee');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let y = 12; y < 60; y += 12) {
    ctx.beginPath();
    ctx.moveTo(12, y);
    ctx.lineTo(244, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(36, 18, 22, 6);
  ctx.fillRect(198, 18, 22, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Cute rounded kid-friendly chibi baby-parrot torso (warm, soft pear silhouette).
 */
function createParrotTorsoGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, -0.32),
    new THREE.Vector2(0.22, -0.28),
    new THREE.Vector2(0.35, -0.14),
    new THREE.Vector2(0.38, 0.04),
    new THREE.Vector2(0.34, 0.2),
    new THREE.Vector2(0.25, 0.32),
    new THREE.Vector2(0.01, 0.36),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = (y + 0.32) / 0.68;
    const tummySwell = Math.sin(ny * Math.PI) * 0.035;
    pos.setXYZ(i, x * 1.0, y, z * 0.96 + (z > 0 ? tummySwell : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Big adorable rounded chibi baby-parrot cranium with chubby cheeks.
 */
function createParrotHeadGeometry(radius = 0.45): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = y / radius;
    const cheekSwell = ny < 0.12 ? 1 + Math.max(0, -ny) * 0.12 : 1 - ny * 0.04;
    pos.setXYZ(i, x * 1.08 * cheekSwell, y * 0.95, z * 1.02);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Soft rounded feather petal blade for cozy chibi wings & stubby parrot tail.
 */
function createFeatherBladeGeometry(
  length = 0.38,
  width = 0.15,
  thickness = 0.045,
  curve = 0.04
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.5, 14, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(0.5 - y, 0, 1);
    const profile = Math.sin(Math.pow(t, 0.78) * Math.PI) * 0.56 + (1 - t) * 0.28;
    const tipRound = 1 - Math.pow(t, 2.8) * 0.55;
    const nx = x * width * Math.max(0.24, profile * tipRound * 1.45);
    const ny = -t * length;
    const nz = z * thickness * (1 - t * 0.42) + Math.pow(t, 1.5) * curve;
    pos.setXYZ(i, nx, ny, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Short, smooth, friendly cartoon upper parrot beak (rounded mango curve, zero menacing hook).
 */
function createHookedBeakGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.115, 16, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((z + 0.115) / 0.23, 0, 1);
    const softCurve = Math.pow(t, 1.8) * 0.042;
    const taper = 1 - Math.pow(t, 2.0) * 0.42;
    const flatBottom = y < 0 ? y * 0.38 : y * 0.92;
    pos.setXYZ(i, x * 0.96 * taper, flatBottom * taper - softCurve, z * 1.18 + 0.075);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cute rounded smiling lower parrot beak for cheerful chirps.
 */
function createLowerBeakGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.086, 14, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const flatTop = y > 0 ? y * 0.35 : y * 0.85;
    pos.setXYZ(i, x * 0.92, flatTop, z * 0.98 + 0.055);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPlushTuftGeometry(radius = 0.11, height = 0.27, curl = 0.045): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 12, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + radius) / (2 * radius), 0, 1);
    const taper = Math.pow(Math.max(0.05, 1 - t * 0.92), 0.72) * (1 + Math.sin(t * Math.PI) * 0.25);
    const ny = t * height;
    const nz = z * taper + Math.pow(t, 1.8) * curl;
    pos.setXYZ(i, x * taper, ny, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

function createNekoHeadGeometry(radius = 0.64): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = y / radius;
    const cheekSwell = ny < 0.08 ? 1 + Math.max(0, -ny) * 0.12 : 1 - ny * 0.05;
    pos.setXYZ(i, x * 1.1 * cheekSwell, y * 0.96, z * 1.01);
  }
  geo.computeVertexNormals();
  return geo;
}

function createNekoTorsoGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.58, 24, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = y / 0.58;
    const pear = ny < 0 ? 1 + Math.max(0, -ny) * 0.1 : 1 - ny * 0.14;
    pos.setXYZ(i, x * 1.02 * pear, y * 1.08, z * 0.95 * pear);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createKiboPet(isSoftwareGl = false): KiboRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const featherTex = createFeatherTexture();
  const featherNormal = createFeatherNormalTexture();
  const furTex = createFurTexture();
  const furNormal = createFurNormalTexture();
  const irisTex = createIrisTexture();
  const scarfWovenTex = createWovenScarfTexture();
  const scarfWovenNormal = createWovenScarfNormalTexture();
  const leatherTex = createLeatherTexture();
  const leatherNormal = createLeatherNormalTexture();
  const glowSpriteTex = createGlowSpriteTexture();
  const softShadowTex = createSoftShadowTexture();
  const wizTex = createPolkaStarTexture('#7c3aed', '#fde047');
  const capTex = createPolkaStarTexture('#ef4444', '#fca5a5');
  const scarfTex = createStripedTexture(['#ef4444', '#fde047', '#38bdf8', '#ffffff'], 8);
  const partyTex = createStripedTexture(['#06b6d4', '#f472b6', '#fde047', '#8b5cf6'], 10);
  const visorHudTex = createVisorHudTexture();

  const lumiOnlyParts: THREE.Object3D[] = [];
  const nekoOnlyParts: THREE.Object3D[] = [];
  const dogOnlyParts: THREE.Object3D[] = [];
  const sheepOnlyParts: THREE.Object3D[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    map: featherTex,
    roughness: 0.62,
    metalness: 0.0,
    bumpMap: featherNormal,
    bumpScale: 0.028,
    sheen: 1.0,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color(0xfef08a),
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef08a,
    map: featherTex,
    roughness: 0.68,
    metalness: 0.0,
    bumpMap: featherNormal,
    bumpScale: 0.024,
    sheen: 1.0,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color(0xffffff),
  });

  const wingTipMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    map: featherTex,
    roughness: 0.54,
    metalness: 0.05,
    bumpMap: featherNormal,
    bumpScale: 0.022,
    sheen: 1.0,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color(0xbae6fd),
  });

  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    map: irisTex,
    emissive: 0x5b21b6,
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.08,
  });

  const darkEyeMat = new THREE.MeshStandardMaterial({
    color: 0x0b0514,
    roughness: 0.06,
    metalness: 0.1,
  });

  const whiteMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });

  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.15,
    metalness: 0.0,
  });

  const cheekMat = new THREE.MeshPhysicalMaterial({
    color: 0xfb7185,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.14,
    roughness: 0.45,
    clearcoat: 0.25,
  });

  const upperBeakMat = new THREE.MeshPhysicalMaterial({
    color: 0xfb923c,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.58,
    clearcoatRoughness: 0.18,
  });

  const lowerBeakMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.26,
    clearcoat: 0.5,
  });

  const talonGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfb923c,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.28,
  });

  const nekoStripeMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.72,
  });

  const dogEarMat = new THREE.MeshPhysicalMaterial({
    color: 0xb45309,
    map: furTex,
    bumpMap: furNormal,
    bumpScale: 0.024,
    roughness: 0.76,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xfef3c7),
  });

  const dogCollarMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.34,
    clearcoat: 0.35,
  });

  const dogTongueMat = new THREE.MeshPhysicalMaterial({
    color: 0xfb7185,
    roughness: 0.28,
    clearcoat: 0.45,
  });

  const sheepWoolMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffdf5,
    map: furTex,
    bumpMap: furNormal,
    bumpScale: 0.03,
    roughness: 0.9,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffffff),
  });

  const sheepSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde4cf,
    roughness: 0.62,
    metalness: 0.0,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xfff1f2),
  });

  const sheepHoofMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    roughness: 0.36,
    metalness: 0.08,
    clearcoat: 0.35,
  });

  const sheepRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.42,
  });

  // Soft radial ground contact shadow (compact footprint for sleek parrot)
  const shadowGeo = new THREE.PlaneGeometry(1.38, 1.38);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const tuftGeo = createPlushTuftGeometry(0.11, 0.26, 0.05);
  const smallTuftGeo = createPlushTuftGeometry(0.084, 0.2, 0.04);

  // =========================================================
  // 1. FEET & PAWS: CHIBI PARROT (LUMI), CAT (NEKO), PUPPY (DOG)
  // =========================================================
  const makeLegOrFoot = (side: -1 | 1) => {
    const fg = new THREE.Group();
    fg.position.set(side * 0.16, 0.25, 0.04);

    // Lumi Cute Short Cartoon Bird Feet (plump drumstick + rounded soft 3-toe orange feet, no claws)
    const lumiLegWrap = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), bodyMat);
    thigh.scale.set(0.95, 0.95, 0.95);
    thigh.position.set(0, -0.04, 0);
    thigh.castShadow = true;
    lumiLegWrap.add(thigh);

    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.13, 10), talonGoldMat);
    shortLeg.position.set(0, -0.15, 0);
    shortLeg.castShadow = true;
    lumiLegWrap.add(shortLeg);

    const toeAngles = [-0.38, 0, 0.38];
    toeAngles.forEach((ang, idx) => {
      const toePivot = new THREE.Group();
      toePivot.position.set(0, -0.21, 0.02);
      toePivot.rotation.y = ang + side * -0.04;
      const len = idx === 1 ? 0.105 : 0.088;
      const toeSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len, 6, 8), talonGoldMat);
      toeSeg.rotation.x = Math.PI / 2;
      toeSeg.position.set(0, 0, len * 0.55);
      toeSeg.castShadow = true;
      toePivot.add(toeSeg);
      lumiLegWrap.add(toePivot);
    });
    fg.add(lumiLegWrap);
    lumiOnlyParts.push(lumiLegWrap);

    // Neko Cat Paw
    const nekoFootWrap = new THREE.Group();
    const footMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), accentMat);
    footMesh.scale.set(1.0, 0.66, 1.38);
    footMesh.castShadow = true;
    footMesh.receiveShadow = true;
    nekoFootWrap.add(footMesh);
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), accentMat);
      toe.scale.set(0.95, 0.8, 1.25);
      toe.position.set(t * 0.07, -0.02, 0.21 - Math.abs(t) * 0.025);
      nekoFootWrap.add(toe);
    }
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), cheekMat);
    pad.position.set(0, -0.055, 0.17);
    nekoFootWrap.add(pad);
    fg.add(nekoFootWrap);
    nekoOnlyParts.push(nekoFootWrap);

    // Dog Puppy Paw (soft plump puppy paws with cream toes)
    const dogFootWrap = new THREE.Group();
    const dogPawMain = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), accentMat);
    dogPawMain.scale.set(1.04, 0.68, 1.32);
    dogPawMain.castShadow = true;
    dogPawMain.receiveShadow = true;
    dogFootWrap.add(dogPawMain);
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), accentMat);
      toe.scale.set(0.98, 0.82, 1.2);
      toe.position.set(t * 0.072, -0.015, 0.2 - Math.abs(t) * 0.024);
      dogFootWrap.add(toe);
    }
    const dogPad = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), cheekMat);
    dogPad.position.set(0, -0.052, 0.16);
    dogFootWrap.add(dogPad);
    fg.add(dogFootWrap);
    dogOnlyParts.push(dogFootWrap);

    // Sheep Cute Cloven Hoof Foot
    const sheepFootWrap = new THREE.Group();
    const sheepAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.16, 12), sheepSkinMat);
    sheepAnkle.position.set(0, 0.05, 0);
    sheepAnkle.castShadow = true;
    sheepFootWrap.add(sheepAnkle);
    const sheepHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.132, 0.13, 14), sheepHoofMat);
    sheepHoof.scale.set(1.0, 1.0, 1.24);
    sheepHoof.position.set(0, -0.04, 0.03);
    sheepHoof.castShadow = true;
    sheepHoof.receiveShadow = true;
    sheepFootWrap.add(sheepHoof);
    const hoofGroove = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.09), darkEyeMat);
    hoofGroove.position.set(0, -0.045, 0.14);
    sheepFootWrap.add(hoofGroove);
    fg.add(sheepFootWrap);
    sheepOnlyParts.push(sheepFootWrap);

    bodyGroup.add(fg);
    return fg;
  };
  const leftFoot = makeLegOrFoot(-1);
  const rightFoot = makeLegOrFoot(1);

  // =========================================================
  // 2. CHIBI PARROT TORSO (LUMI) + CAT TORSO (NEKO) + PUPPY TORSO (DOG)
  // =========================================================
  const lumiTorsoGroup = new THREE.Group();
  const parrotTorso = new THREE.Mesh(createParrotTorsoGeometry(), bodyMat);
  parrotTorso.position.set(0, 0.56, 0);
  parrotTorso.castShadow = true;
  parrotTorso.receiveShadow = true;
  lumiTorsoGroup.add(parrotTorso);

  const parrotChest = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 18), accentMat);
  parrotChest.scale.set(0.94, 1.06, 0.58);
  parrotChest.position.set(0, 0.58, 0.22);
  parrotChest.receiveShadow = true;
  lumiTorsoGroup.add(parrotChest);

  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.048, 10, 22), bodyMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, 0.87, 0.02);
  lumiTorsoGroup.add(neckCollar);

  // Embedded 3D Rhombus Magic Gem on Chest + Brass Bezel + Warm Radiance
  const bezelGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.6,
  });
  const gemBezelGeo = new THREE.ExtrudeGeometry(createRhombusShape(0.086, 0.124), {
    depth: 0.022,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
  gemBezelGeo.center();
  const bellyBezel = new THREE.Mesh(gemBezelGeo, bezelGoldMat);
  bellyBezel.position.set(0, 0.61, 0.365);
  bellyBezel.castShadow = true;
  lumiTorsoGroup.add(bellyBezel);

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.82,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    ior: 1.85,
  });
  const gemCoreGeo = new THREE.ExtrudeGeometry(createRhombusShape(0.07, 0.102), {
    depth: 0.032,
    bevelEnabled: true,
    bevelSize: 0.024,
    bevelThickness: 0.026,
    bevelSegments: 2,
  });
  gemCoreGeo.center();
  const bellyCrystal = new THREE.Mesh(gemCoreGeo, crystalMat);
  bellyCrystal.position.set(0, 0.61, 0.382);
  lumiTorsoGroup.add(bellyCrystal);

  const bellyHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bellyHalo.scale.set(0.44, 0.52, 1);
  bellyHalo.position.set(0, 0.61, 0.42);
  lumiTorsoGroup.add(bellyHalo);

  const chestGemLight = new THREE.PointLight(0xfde047, isSoftwareGl ? 0.35 : 0.72, 1.8, 2);
  chestGemLight.position.set(0, 0.61, 0.56);
  chestGemLight.castShadow = false;
  lumiTorsoGroup.add(chestGemLight);

  bodyGroup.add(lumiTorsoGroup);
  lumiOnlyParts.push(lumiTorsoGroup);

  // Neko Fluffy Torso + Collar + Bell
  const nekoTorsoGroup = new THREE.Group();
  const nekoTorso = new THREE.Mesh(createNekoTorsoGeometry(), bodyMat);
  nekoTorso.position.set(0, 0.74, 0);
  nekoTorso.castShadow = true;
  nekoTorso.receiveShadow = true;
  nekoTorsoGroup.add(nekoTorso);

  const nekoBelly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16), accentMat);
  nekoBelly.scale.set(0.9, 1.0, 0.5);
  nekoBelly.position.set(0, 0.73, 0.34);
  nekoTorsoGroup.add(nekoBelly);

  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.055, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 })
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 1.15, 0.04);
  nekoTorsoGroup.add(collarRing);

  const goldBellMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.2,
    roughness: 0.15,
    metalness: 0.88,
  });
  const bellSphere = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), goldBellMat);
  bellSphere.position.set(0, 1.07, 0.45);
  nekoTorsoGroup.add(bellSphere);
  const bellLoop = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.014, 8, 12), goldBellMat);
  bellLoop.position.set(0, 1.15, 0.43);
  nekoTorsoGroup.add(bellLoop);

  const nekoChestRibbon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 })
  );
  nekoChestRibbon.position.set(0, 0.76, 0.54);
  nekoChestRibbon.scale.set(1.1, 0.85, 0.45);
  nekoTorsoGroup.add(nekoChestRibbon);

  const nekoChestTuftOffsets = [
    { x: 0, y: 1.0, z: 0.5, rx: 2.35, rz: 0, s: 1.1 },
    { x: -0.15, y: 1.04, z: 0.46, rx: 2.25, rz: -0.35, s: 0.92 },
    { x: 0.15, y: 1.04, z: 0.46, rx: 2.25, rz: 0.35, s: 0.92 },
  ];
  nekoChestTuftOffsets.forEach((ft) => {
    const ct = new THREE.Mesh(smallTuftGeo, accentMat);
    ct.position.set(ft.x, ft.y, ft.z);
    ct.rotation.x = ft.rx;
    ct.rotation.z = ft.rz;
    ct.scale.setScalar(ft.s);
    nekoTorsoGroup.add(ct);
  });
  bodyGroup.add(nekoTorsoGroup);
  nekoOnlyParts.push(nekoTorsoGroup);

  // Dog Playable Hero Torso + Puppy Collar + Golden Dog Tag
  const dogTorsoGroup = new THREE.Group();
  const dogTorso = new THREE.Mesh(createNekoTorsoGeometry(), bodyMat);
  dogTorso.scale.set(0.98, 0.96, 1.02);
  dogTorso.position.set(0, 0.72, 0);
  dogTorso.castShadow = true;
  dogTorso.receiveShadow = true;
  dogTorsoGroup.add(dogTorso);

  const dogBelly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), accentMat);
  dogBelly.scale.set(0.88, 1.02, 0.5);
  dogBelly.position.set(0, 0.71, 0.34);
  dogTorsoGroup.add(dogBelly);

  const dogCollar = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.06, 10, 24), dogCollarMat);
  dogCollar.rotation.x = Math.PI / 2;
  dogCollar.position.set(0, 1.11, 0.04);
  dogCollar.castShadow = true;
  dogTorsoGroup.add(dogCollar);

  const dogTagRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 12), goldBellMat);
  dogTagRing.position.set(0, 1.07, 0.42);
  dogTorsoGroup.add(dogTagRing);

  const dogTag = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.028, 16), goldBellMat);
  dogTag.rotation.x = Math.PI / 2 - 0.14;
  dogTag.position.set(0, 0.98, 0.45);
  dogTag.castShadow = true;
  dogTorsoGroup.add(dogTag);

  const dogTagBone = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.065, 4, 8), accentMat);
  dogTagBone.rotation.z = Math.PI / 2;
  dogTagBone.position.set(0, 0.98, 0.466);
  dogTorsoGroup.add(dogTagBone);

  bodyGroup.add(dogTorsoGroup);
  dogOnlyParts.push(dogTorsoGroup);

  // Sheep Fluffy Cloud-Wool Torso + Pink Bell Collar
  const sheepTorsoGroup = new THREE.Group();
  const sheepCore = new THREE.Mesh(createNekoTorsoGeometry(), sheepWoolMat);
  sheepCore.scale.set(1.06, 0.96, 1.08);
  sheepCore.position.set(0, 0.72, 0);
  sheepCore.castShadow = true;
  sheepCore.receiveShadow = true;
  sheepTorsoGroup.add(sheepCore);

  // Sculpted layered curly fleece cloud puffs around torso
  const woolPuffGeo = new THREE.SphereGeometry(0.24, 14, 12);
  const woolSpots: [number, number, number, number][] = [
    [0, 0.72, 0.44, 1.18],
    [-0.3, 0.78, 0.34, 1.05],
    [0.3, 0.78, 0.34, 1.05],
    [-0.36, 0.62, 0.18, 1.08],
    [0.36, 0.62, 0.18, 1.08],
    [-0.24, 0.52, 0.36, 0.98],
    [0.24, 0.52, 0.36, 0.98],
    [0, 0.5, 0.42, 1.04],
    [-0.4, 0.76, -0.14, 1.1],
    [0.4, 0.76, -0.14, 1.1],
    [-0.26, 0.68, -0.4, 1.12],
    [0.26, 0.68, -0.4, 1.12],
    [0, 0.84, -0.42, 1.08],
    [-0.22, 0.98, 0.2, 0.94],
    [0.22, 0.98, 0.2, 0.94],
    [0, 0.96, -0.24, 0.96],
  ];
  for (const [wx, wy, wz, ws] of woolSpots) {
    const puff = new THREE.Mesh(woolPuffGeo, sheepWoolMat);
    puff.position.set(wx, wy, wz);
    puff.scale.setScalar(ws);
    puff.castShadow = true;
    puff.receiveShadow = true;
    sheepTorsoGroup.add(puff);
  }
  const sheepCollar = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.052, 10, 24), sheepRibbonMat);
  sheepCollar.rotation.x = Math.PI / 2;
  sheepCollar.position.set(0, 1.09, 0.04);
  sheepCollar.castShadow = true;
  sheepTorsoGroup.add(sheepCollar);

  const sheepBell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), goldBellMat);
  sheepBell.position.set(0, 1.01, 0.45);
  sheepBell.castShadow = true;
  sheepTorsoGroup.add(sheepBell);

  bodyGroup.add(sheepTorsoGroup);
  sheepOnlyParts.push(sheepTorsoGroup);

  // =========================================================
  // ADVENTURER SIGNATURE GEAR (CHIBI-SCALED FOR LUMI)
  // =========================================================
  const adventurerScarf = new THREE.Group();
  const advScarfMat = new THREE.MeshPhysicalMaterial({
    map: scarfWovenTex,
    bumpMap: scarfWovenNormal,
    bumpScale: 0.024,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.8,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xcffafe),
  });
  const neckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.055, 12, 24), advScarfMat);
  neckWrap.rotation.x = Math.PI / 2 + 0.08;
  neckWrap.position.set(0, 0.85, 0.03);
  neckWrap.castShadow = true;
  adventurerScarf.add(neckWrap);

  const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), advScarfMat);
  scarfKnot.scale.set(1.1, 0.85, 0.9);
  scarfKnot.position.set(-0.18, 0.81, 0.21);
  adventurerScarf.add(scarfKnot);

  const tailRibbon1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 6, 10), advScarfMat);
  tailRibbon1.scale.set(1.15, 1, 0.4);
  tailRibbon1.position.set(-0.24, 0.71, 0.16);
  tailRibbon1.rotation.set(0.28, 0.2, -0.42);
  tailRibbon1.castShadow = true;
  adventurerScarf.add(tailRibbon1);

  const tailRibbon2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 6, 10), advScarfMat);
  tailRibbon2.scale.set(1.1, 1, 0.4);
  tailRibbon2.position.set(-0.22, 0.73, 0.05);
  tailRibbon2.rotation.set(-0.32, -0.15, -0.58);
  adventurerScarf.add(tailRibbon2);
  bodyGroup.add(adventurerScarf);

  const adventurerBackpack = new THREE.Group();
  adventurerBackpack.position.set(0, 0.62, -0.34);
  adventurerBackpack.scale.setScalar(0.56);

  const leatherMat = new THREE.MeshPhysicalMaterial({
    map: leatherTex,
    bumpMap: leatherNormal,
    bumpScale: 0.025,
    roughness: 0.52,
    metalness: 0.04,
    clearcoat: 0.16,
  });
  const darkLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    bumpMap: leatherNormal,
    bumpScale: 0.02,
    roughness: 0.62,
  });
  const brassBuckleMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.18,
    metalness: 0.92,
    clearcoat: 0.45,
  });

  const packShape = new THREE.Shape();
  packShape.moveTo(-0.22, -0.25);
  packShape.quadraticCurveTo(0, -0.29, 0.22, -0.25);
  packShape.quadraticCurveTo(0.28, 0, 0.23, 0.23);
  packShape.quadraticCurveTo(0, 0.29, -0.23, 0.23);
  packShape.quadraticCurveTo(-0.28, 0, -0.22, -0.25);
  const packBodyGeo = new THREE.ExtrudeGeometry(packShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
  });
  packBodyGeo.center();
  const packBody = new THREE.Mesh(packBodyGeo, leatherMat);
  packBody.castShadow = true;
  adventurerBackpack.add(packBody);

  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.27), leatherMat);
  packFlap.position.set(0, 0.16, -0.02);
  packFlap.rotation.x = 0.12;
  adventurerBackpack.add(packFlap);

  const bedroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.48, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 })
  );
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, -0.3, -0.02);
  adventurerBackpack.add(bedroll);

  for (const sx of [-0.14, 0.14]) {
    const flapStrap = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.32, 0.03), darkLeatherMat);
    flapStrap.position.set(sx, 0.08, -0.165);
    adventurerBackpack.add(flapStrap);
    const buckleFrame = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 8, 12), brassBuckleMat);
    buckleFrame.position.set(sx, 0.01, -0.185);
    adventurerBackpack.add(buckleFrame);
  }
  bodyGroup.add(adventurerBackpack);

  // =========================================================
  // 3. COZY CHIBI PARROT WINGS (LUMI) + ARMS (NEKO & DOG)
  // =========================================================
  const primaryFeatherGeo = createFeatherBladeGeometry(0.36, 0.15, 0.055, 0.035);
  const secondaryFeatherGeo = createFeatherBladeGeometry(0.28, 0.14, 0.055, 0.025);
  const covertFeatherGeo = createFeatherBladeGeometry(0.2, 0.13, 0.058, 0.018);

  const makeArmOrWing = (side: -1 | 1) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.36, 0.76, 0.02);

    // Lumi Cozy Rounded Toy-Parrot Wing
    const lumiWingWrap = new THREE.Group();
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), bodyMat);
    shoulderCap.scale.set(0.86, 1.05, 1.08);
    shoulderCap.castShadow = true;
    lumiWingWrap.add(shoulderCap);

    const wingBladeGroup = new THREE.Group();
    wingBladeGroup.rotation.z = side * -0.14;
    wingBladeGroup.rotation.x = 0.16;
    wingBladeGroup.rotation.y = side * -0.14;

    for (let c = 0; c < 2; c++) {
      const covert = new THREE.Mesh(covertFeatherGeo, bodyMat);
      covert.position.set(side * 0.035, -0.04 - c * 0.025, -0.02 - c * 0.05);
      covert.rotation.x = 0.22 + c * 0.12;
      covert.rotation.z = side * (-0.1 - c * 0.05);
      covert.castShadow = true;
      wingBladeGroup.add(covert);
    }
    for (let s = 0; s < 2; s++) {
      const sec = new THREE.Mesh(secondaryFeatherGeo, s === 1 ? accentMat : bodyMat);
      sec.position.set(side * 0.042, -0.09 - s * 0.03, -0.04 - s * 0.065);
      sec.rotation.x = 0.3 + s * 0.12;
      sec.rotation.z = side * (-0.12 - s * 0.06);
      sec.castShadow = true;
      wingBladeGroup.add(sec);
    }
    for (let p = 0; p < 3; p++) {
      const prim = new THREE.Mesh(primaryFeatherGeo, wingTipMat);
      prim.position.set(side * (0.04 - p * 0.008), -0.13 - p * 0.02, -0.06 - p * 0.065);
      prim.rotation.x = 0.35 + p * 0.12;
      prim.rotation.z = side * (-0.14 - p * 0.04);
      prim.castShadow = true;
      wingBladeGroup.add(prim);
    }

    lumiWingWrap.add(wingBladeGroup);
    ag.add(lumiWingWrap);
    lumiOnlyParts.push(lumiWingWrap);

    // Neko Plush Cat Arm
    const nekoArmWrap = new THREE.Group();
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.27, 8, 12), bodyMat);
    armMesh.position.set(0, -0.15, 0);
    armMesh.castShadow = true;
    nekoArmWrap.add(armMesh);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), accentMat);
    paw.scale.set(1.05, 0.95, 1.1);
    paw.position.set(0, -0.32, 0.02);
    paw.castShadow = true;
    nekoArmWrap.add(paw);
    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), cheekMat);
    pawPad.position.set(0, -0.34, 0.12);
    nekoArmWrap.add(pawPad);

    const pilotGloveGroup = new THREE.Group();
    pilotGloveGroup.visible = false;
    const blueSleeveMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.42, clearcoat: 0.25 });
    const whiteGloveMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.35, clearcoat: 0.3 });
    const sleeveMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.2, 8, 12), blueSleeveMat);
    sleeveMesh.position.set(0, -0.12, 0);
    sleeveMesh.castShadow = true;
    pilotGloveGroup.add(sleeveMesh);
    const cuffMesh = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 8, 16), whiteGloveMat);
    cuffMesh.rotation.x = Math.PI / 2;
    cuffMesh.position.set(0, -0.23, 0);
    pilotGloveGroup.add(cuffMesh);
    const gloveSphere = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12), whiteGloveMat);
    gloveSphere.scale.set(1.08, 0.96, 1.15);
    gloveSphere.position.set(0, -0.32, 0.03);
    gloveSphere.castShadow = true;
    pilotGloveGroup.add(gloveSphere);
    nekoArmWrap.add(pilotGloveGroup);
    nekoArmWrap.userData.pilotGlove = pilotGloveGroup;

    ag.add(nekoArmWrap);
    nekoOnlyParts.push(nekoArmWrap);

    // Dog Puppy Arm + Cream Paw
    const dogArmWrap = new THREE.Group();
    const dogArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.25, 8, 12), bodyMat);
    dogArmMesh.position.set(0, -0.14, 0);
    dogArmMesh.castShadow = true;
    dogArmWrap.add(dogArmMesh);
    const dogPaw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), accentMat);
    dogPaw.scale.set(1.05, 0.95, 1.12);
    dogPaw.position.set(0, -0.3, 0.02);
    dogPaw.castShadow = true;
    dogArmWrap.add(dogPaw);
    const dogPawPad = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), cheekMat);
    dogPawPad.position.set(0, -0.32, 0.12);
    dogArmWrap.add(dogPawPad);
    ag.add(dogArmWrap);
    dogOnlyParts.push(dogArmWrap);

    // Sheep Fluffy Wool Sleeve + Warm Beige Arm + Little Hoof Hand
    const sheepArmWrap = new THREE.Group();
    const sheepShoulderWool = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10), sheepWoolMat);
    sheepShoulderWool.position.set(0, -0.02, 0);
    sheepShoulderWool.castShadow = true;
    sheepArmWrap.add(sheepShoulderWool);
    const sheepArmLimb = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.21, 8, 12), sheepSkinMat);
    sheepArmLimb.position.set(0, -0.17, 0);
    sheepArmLimb.castShadow = true;
    sheepArmWrap.add(sheepArmLimb);
    const sheepHandHoof = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 10), sheepHoofMat);
    sheepHandHoof.scale.set(1.0, 0.92, 1.12);
    sheepHandHoof.position.set(0, -0.32, 0.02);
    sheepHandHoof.castShadow = true;
    sheepArmWrap.add(sheepHandHoof);
    ag.add(sheepArmWrap);
    sheepOnlyParts.push(sheepArmWrap);

    bodyGroup.add(ag);
    return ag;
  };
  const leftArm = makeArmOrWing(-1);
  const rightArm = makeArmOrWing(1);
  const pilotLeftGlove = (leftArm.children.find((c) => c.userData.pilotGlove)?.userData.pilotGlove as THREE.Group) ?? new THREE.Group();
  const pilotRightGlove = (rightArm.children.find((c) => c.userData.pilotGlove)?.userData.pilotGlove as THREE.Group) ?? new THREE.Group();

  // =========================================================
  // 4. COMPACT CUTE PARROT TAIL (LUMI), CAT TAIL (NEKO), PUPPY TAIL (DOG)
  // =========================================================
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.42, -0.28);

  const lumiTailPart = new THREE.Group();
  const tailRootCoverts = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bodyMat);
  tailRootCoverts.scale.set(1.1, 0.85, 1.25);
  tailRootCoverts.position.set(0, 0.02, -0.04);
  lumiTailPart.add(tailRootCoverts);

  const upperTailGeo = createFeatherBladeGeometry(0.36, 0.135, 0.042, 0.02);
  for (let i = -2; i <= 2; i++) {
    const f = new THREE.Mesh(upperTailGeo, Math.abs(i) === 1 ? wingTipMat : bodyMat);
    f.position.set(i * 0.048, 0.02, -0.05);
    f.rotation.x = 0.84 + Math.abs(i) * 0.04;
    f.rotation.z = i * -0.15;
    f.castShadow = true;
    lumiTailPart.add(f);
  }
  tailGroup.add(lumiTailPart);
  lumiOnlyParts.push(lumiTailPart);

  const tailSeg2 = new THREE.Group();
  tailSeg2.position.set(0, -0.16, -0.26);

  const lumiTailPlumeWrap = new THREE.Group();
  const longTailGeo = createFeatherBladeGeometry(0.32, 0.125, 0.036, 0.02);
  for (let i = -1; i <= 1; i++) {
    const tipFeather = new THREE.Mesh(longTailGeo, i === 0 ? accentMat : wingTipMat);
    tipFeather.position.set(i * 0.045, 0, -0.01);
    tipFeather.rotation.x = 0.9;
    tipFeather.rotation.z = i * -0.12;
    tipFeather.castShadow = true;
    lumiTailPlumeWrap.add(tipFeather);
  }
  const tailLantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.05, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.85,
      roughness: 0.14,
    })
  );
  tailLantern.position.set(0, -0.14, -0.22);
  lumiTailPlumeWrap.add(tailLantern);
  tailSeg2.add(lumiTailPlumeWrap);
  lumiOnlyParts.push(lumiTailPlumeWrap);
  tailGroup.add(tailSeg2);

  // Neko Graceful Curved Striped Cat Tail
  const nekoTailWrap = new THREE.Group();
  const nekoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.12, -0.35),
    new THREE.Vector3(0, 0.45, -0.62),
    new THREE.Vector3(0, 0.78, -0.48),
  ]);
  const nekoTailMesh = new THREE.Mesh(new THREE.TubeGeometry(nekoCurve, 20, 0.135, 10, false), bodyMat);
  nekoTailMesh.castShadow = true;
  nekoTailWrap.add(nekoTailMesh);
  const nekoTailTip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), accentMat);
  nekoTailTip.position.set(0, 0.81, -0.46);
  nekoTailWrap.add(nekoTailTip);
  const nekoStripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.025, 8, 16), nekoStripeMat);
  nekoStripe1.position.set(0, 0.25, -0.46);
  nekoStripe1.rotation.x = 0.7;
  nekoTailWrap.add(nekoStripe1);
  const nekoStripe2 = nekoStripe1.clone();
  nekoStripe2.position.set(0, 0.56, -0.58);
  nekoStripe2.rotation.x = -0.3;
  nekoTailWrap.add(nekoStripe2);
  tailGroup.add(nekoTailWrap);
  nekoOnlyParts.push(nekoTailWrap);

  // Dog Cheerful Curved Puppy Tail
  const dogTailWrap = new THREE.Group();
  const dogTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14, -0.24),
    new THREE.Vector3(0, 0.42, -0.34),
    new THREE.Vector3(0, 0.56, -0.22),
  ]);
  const dogTailMesh = new THREE.Mesh(new THREE.TubeGeometry(dogTailCurve, 16, 0.115, 10, false), bodyMat);
  dogTailMesh.castShadow = true;
  dogTailWrap.add(dogTailMesh);
  const dogTailTip = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), accentMat);
  dogTailTip.position.set(0, 0.57, -0.2);
  dogTailWrap.add(dogTailTip);
  tailGroup.add(dogTailWrap);
  dogOnlyParts.push(dogTailWrap);

  // Sheep Bouncy Cotton-Ball Pom-Pom Tail
  const sheepTailWrap = new THREE.Group();
  const sTail1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), sheepWoolMat);
  sTail1.position.set(0, 0.04, -0.08);
  sTail1.castShadow = true;
  sheepTailWrap.add(sTail1);
  const sTail2 = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), sheepWoolMat);
  sTail2.position.set(-0.07, 0.1, -0.13);
  sheepTailWrap.add(sTail2);
  const sTail3 = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), sheepWoolMat);
  sTail3.position.set(0.07, 0.1, -0.13);
  sheepTailWrap.add(sTail3);
  tailGroup.add(sheepTailWrap);
  sheepOnlyParts.push(sheepTailWrap);

  bodyGroup.add(tailGroup);

  // =========================================================
  // 5. EXPRESSIVE HEAD: CHIBI PARROT (LUMI) VS NEKO CAT VS PUPPY (DOG)
  // =========================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.18, 0.04);
  bodyGroup.add(headGroup);

  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.48,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const crescentGlowMat = new THREE.MeshBasicMaterial({
    color: 0xe9d5ff,
    transparent: true,
    opacity: 0.78,
    toneMapped: false,
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.42 });

  // ----- LUMI CUTE CHIBI PARROT HEAD -----
  const lumiHeadGroup = new THREE.Group();
  const parrotHeadMesh = new THREE.Mesh(createParrotHeadGeometry(0.455), bodyMat);
  parrotHeadMesh.castShadow = true;
  parrotHeadMesh.receiveShadow = true;
  lumiHeadGroup.add(parrotHeadMesh);

  // Soft cream heart-like face mask & rosy cheeks
  const faceMaskMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffdf7,
    roughness: 0.58,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xffffff),
  });
  for (const side of [-1, 1] as const) {
    const eyePatch = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), faceMaskMat);
    eyePatch.scale.set(1.0, 0.96, 0.45);
    eyePatch.position.set(side * 0.195, 0.01, 0.355);
    eyePatch.rotation.y = side * 0.22;
    lumiHeadGroup.add(eyePatch);

    const cheekBlush = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), cheekMat);
    cheekBlush.scale.set(1.3, 0.74, 0.42);
    cheekBlush.position.set(side * 0.29, -0.1, 0.35);
    cheekBlush.rotation.y = side * 0.32;
    lumiHeadGroup.add(cheekBlush);
  }

  // Cute Short Rounded Cartoon Parrot Beak (Mango-orange upper + Sunny-gold lower!)
  const beakGroup = new THREE.Group();
  beakGroup.position.set(0, -0.06, 0.41);

  const upperBeak = new THREE.Mesh(createHookedBeakGeometry(), upperBeakMat);
  upperBeak.position.set(0, 0.025, 0);
  upperBeak.castShadow = true;
  beakGroup.add(upperBeak);

  const lumiLowerBeak = new THREE.Group();
  lumiLowerBeak.position.set(0, -0.022, 0.01);
  const lowerBeakMesh = new THREE.Mesh(createLowerBeakGeometry(), lowerBeakMat);
  lowerBeakMesh.castShadow = true;
  lumiLowerBeak.add(lowerBeakMesh);
  beakGroup.add(lumiLowerBeak);

  lumiHeadGroup.add(beakGroup);

  // Big Sparkling Forward Cartoon Parrot Eyes
  const makeParrotEye = (side: -1 | 1) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.205, 0.06, 0.385);
    eyePivot.rotation.y = side * 0.18;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 14), scleraMat);
    sclera.scale.set(1.02, 1.12, 0.48);
    eyePivot.add(sclera);

    const eyeLook = new THREE.Group();
    eyePivot.add(eyeLook);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 14), irisMat);
    iris.scale.set(1.0, 1.1, 0.5);
    iris.position.set(0, 0, 0.018);
    eyeLook.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), darkEyeMat);
    pupil.scale.set(1, 1.14, 0.48);
    pupil.position.set(0, 0.002, 0.044);
    eyeLook.add(pupil);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 12), corneaMat);
    cornea.scale.set(1.02, 1.12, 0.56);
    cornea.position.set(0, 0, 0.022);
    eyeLook.add(cornea);

    const sparkleBig = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), whiteMat);
    sparkleBig.scale.set(1.2, 0.95, 0.5);
    sparkleBig.position.set(0.034, 0.042, 0.086);
    eyeLook.add(sparkleBig);

    const sparkleSmall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), whiteMat);
    sparkleSmall.position.set(-0.032, -0.036, 0.086);
    eyeLook.add(sparkleSmall);

    const lowerBounce = new THREE.Mesh(
      new THREE.TorusGeometry(0.06, 0.011, 6, 12, Math.PI * 0.7),
      crescentGlowMat
    );
    lowerBounce.position.set(0, -0.015, 0.068);
    lowerBounce.rotation.z = Math.PI + 0.48;
    eyeLook.add(lowerBounce);

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.105, 0.055, 0.04),
      new THREE.Vector3(0, 0.122, 0.054),
      new THREE.Vector3(0.105, 0.055, 0.04),
    ]);
    eyePivot.add(new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 10, 0.013, 6, false), lashMat));

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 12), bodyMat);
    lid.scale.set(1.08, 0.05, 0.72);
    lid.position.set(0, 0.028, 0.036);
    lid.visible = false;
    eyePivot.add(lid);

    const closedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.095, 0.012, 0.088),
      new THREE.Vector3(0, -0.025, 0.104),
      new THREE.Vector3(0.095, 0.012, 0.088),
    ]);
    const closedSeam = new THREE.Mesh(
      new THREE.TubeGeometry(closedCurve, 10, 0.014, 6, false),
      lashMat
    );
    closedSeam.visible = false;
    eyePivot.add(closedSeam);

    lumiHeadGroup.add(eyePivot);
    return { lid, closedSeam, eyeLook, pupil };
  };
  const {
    lid: lumiLeftEyelid,
    closedSeam: lumiLeftClosedSeam,
    eyeLook: lumiLeftEyeLook,
    pupil: lumiLeftPupil,
  } = makeParrotEye(-1);
  const {
    lid: lumiRightEyelid,
    closedSeam: lumiRightClosedSeam,
    eyeLook: lumiRightEyeLook,
    pupil: lumiRightPupil,
  } = makeParrotEye(1);

  // Cute Rounded Parrot Eyebrows
  const lumiBrowCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, -0.014, 0.01),
    new THREE.Vector3(0, 0.028, 0.022),
    new THREE.Vector3(0.072, 0.002, 0),
  ]);
  const lumiLeftBrow = new THREE.Mesh(
    new THREE.TubeGeometry(lumiBrowCurveL, 10, 0.018, 6, false),
    browMat
  );
  lumiLeftBrow.position.set(-0.205, 0.225, 0.405);
  lumiLeftBrow.rotation.y = -0.18;
  lumiLeftBrow.rotation.z = 0.12;
  lumiHeadGroup.add(lumiLeftBrow);

  const lumiRightBrow = new THREE.Mesh(
    new THREE.TubeGeometry(lumiBrowCurveL, 10, 0.018, 6, false),
    browMat
  );
  lumiRightBrow.position.set(0.205, 0.215, 0.405);
  lumiRightBrow.rotation.y = 0.18;
  lumiRightBrow.rotation.z = -0.14;
  lumiHeadGroup.add(lumiRightBrow);

  // Soft Fluffy Baby-Bird Crest Tufts on Top of Crown
  const lumiCrestRig = new THREE.Group();
  lumiCrestRig.position.set(0, 0.4, 0.04);

  const crestCenter = new THREE.Mesh(tuftGeo, accentMat);
  crestCenter.position.set(0, 0, 0);
  crestCenter.rotation.x = -0.22;
  crestCenter.scale.set(1.1, 1.12, 1.0);
  crestCenter.castShadow = true;
  lumiCrestRig.add(crestCenter);

  const crestLeft = new THREE.Mesh(smallTuftGeo, wingTipMat);
  crestLeft.position.set(-0.085, -0.02, -0.02);
  crestLeft.rotation.x = -0.28;
  crestLeft.rotation.z = 0.36;
  crestLeft.castShadow = true;
  lumiCrestRig.add(crestLeft);

  const crestRight = new THREE.Mesh(smallTuftGeo, bodyMat);
  crestRight.position.set(0.085, -0.02, -0.015);
  crestRight.rotation.x = -0.26;
  crestRight.rotation.z = -0.36;
  crestRight.castShadow = true;
  lumiCrestRig.add(crestRight);

  lumiHeadGroup.add(lumiCrestRig);
  headGroup.add(lumiHeadGroup);
  lumiOnlyParts.push(lumiHeadGroup);

  // ----- NEKO CAT HEAD (Shopkeeper & Unlockable Cat) -----
  const nekoHeadGroup = new THREE.Group();
  const nekoHeadMesh = new THREE.Mesh(createNekoHeadGeometry(0.64), bodyMat);
  nekoHeadMesh.castShadow = true;
  nekoHeadMesh.receiveShadow = true;
  nekoHeadGroup.add(nekoHeadMesh);

  for (let i = -1; i <= 1; i++) {
    const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.16, 4, 8), nekoStripeMat);
    stripe.position.set(i * 0.11, 0.43 - Math.abs(i) * 0.03, 0.44);
    stripe.rotation.x = 0.65;
    stripe.rotation.z = -i * 0.14;
    nekoHeadGroup.add(stripe);

    const crownTuft = new THREE.Mesh(smallTuftGeo, i === 0 ? accentMat : bodyMat);
    crownTuft.position.set(i * 0.09, 0.59 - Math.abs(i) * 0.04, 0.12);
    crownTuft.rotation.z = -i * 0.35;
    crownTuft.rotation.x = 0.22;
    nekoHeadGroup.add(crownTuft);
  }
  for (const side of [-1, 1] as const) {
    for (let w = -1; w <= 1; w++) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.28, 6), darkEyeMat);
      whisker.position.set(side * 0.48, -0.06 + w * 0.055, 0.48);
      whisker.rotation.z = Math.PI / 2 - side * (w * 0.18);
      whisker.rotation.y = side * -0.25;
      nekoHeadGroup.add(whisker);
    }
  }

  const nekoMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), accentMat);
  nekoMuzzle.scale.set(1.4, 0.85, 0.76);
  nekoMuzzle.position.set(0, -0.11, 0.49);
  nekoHeadGroup.add(nekoMuzzle);

  const nekoLeftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cheekMat);
  nekoLeftCheek.scale.set(1.3, 0.72, 0.42);
  nekoLeftCheek.position.set(-0.41, -0.09, 0.5);
  nekoHeadGroup.add(nekoLeftCheek);
  const nekoRightCheek = nekoLeftCheek.clone();
  nekoRightCheek.position.x = 0.41;
  nekoHeadGroup.add(nekoRightCheek);

  const makeNekoEye = (x: number, side: -1 | 1) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), scleraMat);
    sclera.scale.set(1.04, 1.16, 0.5);
    sclera.position.set(x + side * 0.014, 0.09, 0.52);
    nekoHeadGroup.add(sclera);

    const eyeLook = new THREE.Group();
    eyeLook.position.set(x, 0.09, 0);
    eyeLook.userData.baseX = x;
    eyeLook.userData.baseY = 0.09;
    nekoHeadGroup.add(eyeLook);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.152, 18, 14), irisMat);
    iris.scale.set(1.0, 1.14, 0.52);
    iris.position.set(0, 0, 0.546);
    eyeLook.add(iris);

    const nekoSlit = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 6, 10), darkEyeMat);
    nekoSlit.scale.set(0.85, 1, 0.45);
    nekoSlit.position.set(0, 0, 0.595);
    eyeLook.add(nekoSlit);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.162, 16, 14), corneaMat);
    cornea.scale.set(1.02, 1.15, 0.58);
    cornea.position.set(0, 0, 0.552);
    eyeLook.add(cornea);

    const sparkleBig = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), whiteMat);
    sparkleBig.position.set(0.05, 0.06, 0.64);
    eyeLook.add(sparkleBig);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.172, 14, 12), bodyMat);
    lid.scale.set(1.08, 0.05, 0.72);
    lid.position.set(x, 0.14, 0.568);
    lid.visible = false;
    nekoHeadGroup.add(lid);

    const closedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.11, 0.012, 0.635),
      new THREE.Vector3(0, -0.028, 0.652),
      new THREE.Vector3(0.11, 0.012, 0.635),
    ]);
    const closedSeam = new THREE.Mesh(
      new THREE.TubeGeometry(closedCurve, 10, 0.016, 6, false),
      lashMat
    );
    closedSeam.position.set(x, 0.09, 0);
    closedSeam.visible = false;
    nekoHeadGroup.add(closedSeam);

    return { lid, closedSeam, eyeLook, pupil: nekoSlit };
  };
  const {
    lid: leftEyelid,
    closedSeam: leftClosedSeam,
    eyeLook: leftEyeLook,
    pupil: leftPupil,
  } = makeNekoEye(-0.24, -1);
  const {
    lid: rightEyelid,
    closedSeam: rightClosedSeam,
    eyeLook: rightEyeLook,
    pupil: rightPupil,
  } = makeNekoEye(0.24, 1);

  const nekoBrowCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.09, -0.02, 0.01),
    new THREE.Vector3(0, 0.038, 0.025),
    new THREE.Vector3(0.09, 0.005, 0),
  ]);
  const leftBrow = new THREE.Mesh(
    new THREE.TubeGeometry(nekoBrowCurveL, 10, 0.024, 6, false),
    browMat
  );
  leftBrow.position.set(-0.24, 0.325, 0.565);
  leftBrow.rotation.z = 0.12;
  nekoHeadGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(
    new THREE.TubeGeometry(nekoBrowCurveL, 10, 0.024, 6, false),
    browMat
  );
  rightBrow.position.set(0.24, 0.308, 0.565);
  rightBrow.rotation.z = -0.18;
  nekoHeadGroup.add(rightBrow);

  const nekoNose = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.075, 3), cheekMat);
  nekoNose.rotation.x = Math.PI / 2;
  nekoNose.rotation.z = Math.PI;
  nekoNose.position.set(0, -0.02, 0.655);
  nekoHeadGroup.add(nekoNose);
  for (const side of [-1, 1] as const) {
    const catCurl = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 8, 14, Math.PI), darkEyeMat);
    catCurl.rotation.z = Math.PI;
    catCurl.position.set(side * 0.055, -0.1, 0.635);
    nekoHeadGroup.add(catCurl);
  }
  const fangMat = new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, roughness: 0.2, clearcoat: 0.7 });
  const nekoFang = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.04, 10), fangMat);
  nekoFang.position.set(0.072, -0.105, 0.646);
  nekoFang.rotation.x = Math.PI + 0.12;
  nekoHeadGroup.add(nekoFang);

  const makeNekoEar = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.44, 0.46, -0.02);
    const catOuter = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 3), bodyMat);
    catOuter.position.set(side * 0.04, 0.14, 0.02);
    catOuter.rotation.y = side * 0.25;
    catOuter.rotation.z = side * -0.32;
    catOuter.castShadow = true;
    eg.add(catOuter);
    const catInner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), cheekMat);
    catInner.position.set(side * 0.04, 0.13, 0.08);
    catInner.rotation.y = side * 0.25;
    catInner.rotation.z = side * -0.32;
    eg.add(catInner);
    const earFluff = new THREE.Mesh(smallTuftGeo, accentMat);
    earFluff.position.set(side * -0.02, 0.05, 0.12);
    earFluff.rotation.z = side * 0.55;
    earFluff.rotation.x = 0.25;
    eg.add(earFluff);
    nekoHeadGroup.add(eg);
    return eg;
  };
  const leftEar = makeNekoEar(-1);
  const rightEar = makeNekoEar(1);

  headGroup.add(nekoHeadGroup);
  nekoOnlyParts.push(nekoHeadGroup);

  // ----- PLAYABLE PUPPY DOG HEAD (PERRITO AVENTURERO) -----
  const dogHeadGroup = new THREE.Group();
  const dogHeadMesh = new THREE.Mesh(createNekoHeadGeometry(0.61), bodyMat);
  dogHeadMesh.castShadow = true;
  dogHeadMesh.receiveShadow = true;
  dogHeadGroup.add(dogHeadMesh);

  // Cute forehead puppy tuft & soft eye patch
  for (let i = -1; i <= 1; i++) {
    const dTuft = new THREE.Mesh(smallTuftGeo, i === 0 ? accentMat : bodyMat);
    dTuft.position.set(i * 0.085, 0.56 - Math.abs(i) * 0.03, 0.14);
    dTuft.rotation.z = -i * 0.32;
    dTuft.rotation.x = 0.2;
    dogHeadGroup.add(dTuft);
  }

  const dogMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), accentMat);
  dogMuzzle.scale.set(1.26, 0.86, 0.96);
  dogMuzzle.position.set(0, -0.1, 0.51);
  dogMuzzle.castShadow = true;
  dogHeadGroup.add(dogMuzzle);

  const dogNose = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 14, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.12, clearcoat: 0.9 })
  );
  dogNose.scale.set(1.2, 0.85, 0.95);
  dogNose.position.set(0, -0.01, 0.72);
  dogHeadGroup.add(dogNose);

  // Cute friendly puppy smile & pink tongue
  for (const side of [-1, 1] as const) {
    const dSmile = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.018, 8, 14, Math.PI), darkEyeMat);
    dSmile.rotation.z = Math.PI;
    dSmile.position.set(side * 0.056, -0.11, 0.7);
    dogHeadGroup.add(dSmile);
  }
  const dogTongue = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), dogTongueMat);
  dogTongue.scale.set(0.88, 1.35, 0.55);
  dogTongue.position.set(0.025, -0.19, 0.69);
  dogTongue.rotation.x = 0.35;
  dogHeadGroup.add(dogTongue);

  for (const side of [-1, 1] as const) {
    const dCheek = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cheekMat);
    dCheek.scale.set(1.28, 0.72, 0.42);
    dCheek.position.set(side * 0.39, -0.08, 0.49);
    dogHeadGroup.add(dCheek);
  }

  const makeDogEye = (x: number, side: -1 | 1) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), scleraMat);
    sclera.scale.set(1.04, 1.14, 0.5);
    sclera.position.set(x + side * 0.01, 0.1, 0.5);
    dogHeadGroup.add(sclera);

    const eyeLook = new THREE.Group();
    eyeLook.position.set(x, 0.1, 0);
    eyeLook.userData.baseX = x;
    eyeLook.userData.baseY = 0.1;
    dogHeadGroup.add(eyeLook);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), irisMat);
    iris.scale.set(1.0, 1.12, 0.52);
    iris.position.set(0, 0, 0.528);
    eyeLook.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), darkEyeMat);
    pupil.scale.set(1.0, 1.12, 0.48);
    pupil.position.set(0, 0, 0.57);
    eyeLook.add(pupil);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.152, 16, 14), corneaMat);
    cornea.scale.set(1.02, 1.14, 0.58);
    cornea.position.set(0, 0, 0.535);
    eyeLook.add(cornea);

    const sparkleBig = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), whiteMat);
    sparkleBig.position.set(0.046, 0.05, 0.618);
    eyeLook.add(sparkleBig);

    const sparkleSmall = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), whiteMat);
    sparkleSmall.position.set(-0.036, -0.045, 0.618);
    eyeLook.add(sparkleSmall);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.162, 14, 12), bodyMat);
    lid.scale.set(1.08, 0.05, 0.72);
    lid.position.set(x, 0.145, 0.548);
    lid.visible = false;
    dogHeadGroup.add(lid);

    const closedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.105, 0.012, 0.614),
      new THREE.Vector3(0, -0.025, 0.632),
      new THREE.Vector3(0.105, 0.012, 0.614),
    ]);
    const closedSeam = new THREE.Mesh(
      new THREE.TubeGeometry(closedCurve, 10, 0.015, 6, false),
      lashMat
    );
    closedSeam.position.set(x, 0.1, 0);
    closedSeam.visible = false;
    dogHeadGroup.add(closedSeam);

    return { lid, closedSeam, eyeLook, pupil };
  };
  const {
    lid: dogLeftEyelid,
    closedSeam: dogLeftClosedSeam,
    eyeLook: dogLeftEyeLook,
    pupil: dogLeftPupil,
  } = makeDogEye(-0.23, -1);
  const {
    lid: dogRightEyelid,
    closedSeam: dogRightClosedSeam,
    eyeLook: dogRightEyeLook,
    pupil: dogRightPupil,
  } = makeDogEye(0.23, 1);

  const dogLeftBrow = new THREE.Mesh(new THREE.TubeGeometry(nekoBrowCurveL, 10, 0.024, 6, false), browMat);
  dogLeftBrow.position.set(-0.23, 0.32, 0.545);
  dogLeftBrow.rotation.z = 0.12;
  dogHeadGroup.add(dogLeftBrow);

  const dogRightBrow = new THREE.Mesh(new THREE.TubeGeometry(nekoBrowCurveL, 10, 0.024, 6, false), browMat);
  dogRightBrow.position.set(0.23, 0.305, 0.545);
  dogRightBrow.rotation.z = -0.16;
  dogHeadGroup.add(dogRightBrow);

  // Articulated Floppy Puppy Ears
  const makeDogEar = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.52, 0.32, 0.02);
    const earOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.32, 8, 12), dogEarMat);
    earOuter.scale.set(0.95, 1.0, 0.58);
    earOuter.position.set(side * 0.08, -0.18, 0.02);
    earOuter.rotation.z = side * 0.28;
    earOuter.rotation.x = 0.12;
    earOuter.castShadow = true;
    eg.add(earOuter);
    const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 6, 10), cheekMat);
    earInner.scale.set(0.9, 1.0, 0.4);
    earInner.position.set(side * 0.06, -0.19, 0.075);
    earInner.rotation.z = side * 0.28;
    earInner.rotation.x = 0.12;
    eg.add(earInner);
    dogHeadGroup.add(eg);
    return eg;
  };
  const dogLeftEar = makeDogEar(-1);
  const dogRightEar = makeDogEar(1);

  headGroup.add(dogHeadGroup);
  dogOnlyParts.push(dogHeadGroup);

  // ----- PLAYABLE FLUFFY SHEEP HEAD (OVEJA ESPONJOSA) -----
  const sheepHeadGroup = new THREE.Group();
  const sheepFaceMesh = new THREE.Mesh(createNekoHeadGeometry(0.58), sheepSkinMat);
  sheepFaceMesh.castShadow = true;
  sheepFaceMesh.receiveShadow = true;
  sheepHeadGroup.add(sheepFaceMesh);

  // Fluffy 9-puff cloud-wool crown & cheek ruff
  const headWoolSpots: [number, number, number, number][] = [
    [0, 0.56, 0.06, 1.18],
    [-0.26, 0.52, 0.12, 1.0],
    [0.26, 0.52, 0.12, 1.0],
    [-0.42, 0.34, 0.06, 0.92],
    [0.42, 0.34, 0.06, 0.92],
    [-0.16, 0.48, 0.34, 0.94],
    [0.16, 0.48, 0.34, 0.94],
    [0, 0.46, -0.26, 1.08],
    [-0.32, 0.24, -0.34, 1.04],
    [0.32, 0.24, -0.34, 1.04],
    [0, 0.05, -0.44, 1.06],
  ];
  for (const [hx, hy, hz, hs] of headWoolSpots) {
    const hw = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), sheepWoolMat);
    hw.position.set(hx, hy, hz);
    hw.scale.setScalar(hs);
    hw.castShadow = true;
    sheepHeadGroup.add(hw);
  }

  const sheepMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), sheepSkinMat);
  sheepMuzzle.scale.set(1.24, 0.84, 0.85);
  sheepMuzzle.position.set(0, -0.1, 0.48);
  sheepHeadGroup.add(sheepMuzzle);

  const sheepNose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), cheekMat);
  sheepNose.scale.set(1.25, 0.82, 0.85);
  sheepNose.position.set(0, -0.02, 0.66);
  sheepHeadGroup.add(sheepNose);

  for (const side of [-1, 1] as const) {
    const sSmile = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 8, 14, Math.PI), darkEyeMat);
    sSmile.rotation.z = Math.PI;
    sSmile.position.set(side * 0.052, -0.11, 0.645);
    sheepHeadGroup.add(sSmile);

    const sCheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), cheekMat);
    sCheek.scale.set(1.28, 0.72, 0.42);
    sCheek.position.set(side * 0.37, -0.09, 0.47);
    sheepHeadGroup.add(sCheek);
  }

  const makeSheepEye = (x: number, side: -1 | 1) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), scleraMat);
    sclera.scale.set(1.04, 1.14, 0.5);
    sclera.position.set(x + side * 0.01, 0.09, 0.48);
    sheepHeadGroup.add(sclera);

    const eyeLook = new THREE.Group();
    eyeLook.position.set(x, 0.09, 0);
    eyeLook.userData.baseX = x;
    eyeLook.userData.baseY = 0.09;
    sheepHeadGroup.add(eyeLook);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.136, 18, 14), irisMat);
    iris.scale.set(1.0, 1.12, 0.52);
    iris.position.set(0, 0, 0.506);
    eyeLook.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), darkEyeMat);
    pupil.scale.set(1.0, 1.12, 0.48);
    pupil.position.set(0, 0, 0.546);
    eyeLook.add(pupil);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 14), corneaMat);
    cornea.scale.set(1.02, 1.14, 0.58);
    cornea.position.set(0, 0, 0.514);
    eyeLook.add(cornea);

    const sparkleBig = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), whiteMat);
    sparkleBig.position.set(0.044, 0.05, 0.594);
    eyeLook.add(sparkleBig);

    const sparkleSmall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), whiteMat);
    sparkleSmall.position.set(-0.034, -0.042, 0.594);
    eyeLook.add(sparkleSmall);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.157, 14, 12), sheepSkinMat);
    lid.scale.set(1.08, 0.05, 0.72);
    lid.position.set(x, 0.138, 0.528);
    lid.visible = false;
    sheepHeadGroup.add(lid);

    const closedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, 0.012, 0.592),
      new THREE.Vector3(0, -0.025, 0.608),
      new THREE.Vector3(0.1, 0.012, 0.592),
    ]);
    const closedSeam = new THREE.Mesh(
      new THREE.TubeGeometry(closedCurve, 10, 0.015, 6, false),
      lashMat
    );
    closedSeam.position.set(x, 0.09, 0);
    closedSeam.visible = false;
    sheepHeadGroup.add(closedSeam);

    return { lid, closedSeam, eyeLook, pupil };
  };
  const {
    lid: sheepLeftEyelid,
    closedSeam: sheepLeftClosedSeam,
    eyeLook: sheepLeftEyeLook,
    pupil: sheepLeftPupil,
  } = makeSheepEye(-0.22, -1);
  const {
    lid: sheepRightEyelid,
    closedSeam: sheepRightClosedSeam,
    eyeLook: sheepRightEyeLook,
    pupil: sheepRightPupil,
  } = makeSheepEye(0.22, 1);

  const sheepLeftBrow = new THREE.Mesh(new THREE.TubeGeometry(nekoBrowCurveL, 10, 0.022, 6, false), browMat);
  sheepLeftBrow.position.set(-0.22, 0.305, 0.525);
  sheepLeftBrow.rotation.z = 0.12;
  sheepHeadGroup.add(sheepLeftBrow);

  const sheepRightBrow = new THREE.Mesh(new THREE.TubeGeometry(nekoBrowCurveL, 10, 0.022, 6, false), browMat);
  sheepRightBrow.position.set(0.22, 0.295, 0.525);
  sheepRightBrow.rotation.z = -0.15;
  sheepHeadGroup.add(sheepRightBrow);

  // Cute Floppy Soft Sheep Ears with Wool Collar Tufts
  const makeSheepEar = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.52, 0.24, 0.02);
    const earOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 8, 12), sheepSkinMat);
    earOuter.scale.set(0.95, 1.0, 0.55);
    earOuter.position.set(side * 0.14, -0.1, 0.04);
    earOuter.rotation.z = side * 0.92;
    earOuter.rotation.y = side * -0.25;
    earOuter.castShadow = true;
    eg.add(earOuter);
    const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.18, 6, 10), cheekMat);
    earInner.scale.set(0.9, 1.0, 0.4);
    earInner.position.set(side * 0.14, -0.11, 0.082);
    earInner.rotation.z = side * 0.92;
    earInner.rotation.y = side * -0.25;
    eg.add(earInner);
    const basePuff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), sheepWoolMat);
    basePuff.position.set(side * 0.02, 0.02, 0.02);
    eg.add(basePuff);
    sheepHeadGroup.add(eg);
    return eg;
  };
  const sheepLeftEar = makeSheepEar(-1);
  const sheepRightEar = makeSheepEar(1);

  headGroup.add(sheepHeadGroup);
  sheepOnlyParts.push(sheepHeadGroup);

  // =========================================================
  // 6. HATS, GLASSES & BACK ACCESSORIES (AUTO-SCALED PER SPECIES!)
  // =========================================================
  const hatsContainer = new THREE.Group();
  headGroup.add(hatsContainer);
  const glassesContainer = new THREE.Group();
  headGroup.add(glassesContainer);
  const backAccContainer = new THREE.Group();
  bodyGroup.add(backAccContainer);

  const hatSlots: Record<string, THREE.Object3D> = {};

  // 1. Explorer Cap
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.47, 0.04);
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.45 })
  );
  capDome.castShadow = true;
  capGroup.add(capDome);
  const capButton = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3 })
  );
  capButton.position.y = 0.46;
  capGroup.add(capButton);
  const capBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.47, 0.51, 0.055, 22, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3 })
  );
  capBrim.position.set(0, 0.04, 0.22);
  capBrim.rotation.x = 0.14;
  capBrim.castShadow = true;
  capGroup.add(capBrim);
  const capBadge = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.095, 0.045), { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.4, roughness: 0.25 })
  );
  capBadge.position.set(0, 0.22, 0.41);
  capBadge.rotation.x = -0.35;
  capGroup.add(capBadge);
  hatsContainer.add(capGroup);
  hatSlots.cap = capGroup;

  // 2. Happy Sprout
  const sproutGroup = new THREE.Group();
  sproutGroup.position.set(0, 0.58, 0);
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 0.18, 0.02),
    new THREE.Vector3(0, 0.35, 0),
  ]);
  sproutGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 10, 0.032, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 })
    )
  );
  const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x4ade80, roughness: 0.32, clearcoat: 0.45 });
  for (const side of [-1, 1] as const) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), leafMat);
    leaf.scale.set(1.45, 0.32, 0.78);
    leaf.position.set(side * 0.15, 0.34, 0);
    leaf.rotation.z = side * -0.35;
    sproutGroup.add(leaf);
  }
  const dewdrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.08, clearcoat: 1 })
  );
  dewdrop.position.set(0, 0.39, 0.04);
  sproutGroup.add(dewdrop);
  hatsContainer.add(sproutGroup);
  hatSlots.sprout = sproutGroup;

  // 3. Pop Headphones
  const hpGroup = new THREE.Group();
  const hpMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.26, metalness: 0.25 });
  const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 12, 28, Math.PI), hpMat);
  hpBand.position.set(0, 0.06, 0);
  hpGroup.add(hpBand);
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.22, metalness: 0.3 });
  const padRingMat = new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.65 });
  const neonRingMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.7 });
  for (const side of [-1, 1] as const) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 18), cupMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.71, 0.05, 0);
    hpGroup.add(cup);
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 18), padRingMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(side * 0.65, 0.05, 0);
    hpGroup.add(cushion);
    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 18), neonRingMat);
    eqRing.rotation.y = Math.PI / 2;
    eqRing.position.set(side * 0.78, 0.05, 0);
    hpGroup.add(eqRing);
  }
  const micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), darkEyeMat);
  micBoom.rotation.x = Math.PI / 2.2;
  micBoom.rotation.z = -0.35;
  micBoom.position.set(0.62, -0.08, 0.18);
  hpGroup.add(micBoom);
  hatsContainer.add(hpGroup);
  hatSlots.headphones = hpGroup;

  // 4. Wizard Hat
  const wizGroup = new THREE.Group();
  wizGroup.position.set(0, 0.53, -0.02);
  const wizMat = new THREE.MeshStandardMaterial({ map: wizTex, roughness: 0.42 });
  const wizBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.72, 0.055, 24), wizMat);
  wizGroup.add(wizBrim);
  const wizCone = new THREE.Mesh(new THREE.ConeGeometry(0.43, 0.88, 22), wizMat);
  wizCone.position.y = 0.43;
  wizCone.rotation.z = -0.1;
  wizGroup.add(wizCone);
  const wizBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.048, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.65 })
  );
  wizBand.rotation.x = Math.PI / 2;
  wizBand.position.y = 0.08;
  wizGroup.add(wizBand);
  const wizTipStar = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.12, 0.055), { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.55 })
  );
  wizTipStar.position.set(0.08, 0.88, 0);
  wizGroup.add(wizTipStar);
  hatsContainer.add(wizGroup);
  hatSlots.wizard = wizGroup;

  // 5. Space Helmet
  const astroGroup = new THREE.Group();
  const visorDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.08,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 0.9,
      depthWrite: false,
    })
  );
  visorDome.renderOrder = 5;
  astroGroup.add(visorDome);
  const astroCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.08, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.35 })
  );
  astroCollar.rotation.x = Math.PI / 2;
  astroCollar.position.y = -0.45;
  astroGroup.add(astroCollar);
  const astroAntenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.025, 0.32, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6 })
  );
  astroAntenna.position.set(0.65, 0.45, -0.1);
  astroGroup.add(astroAntenna);
  const antennaOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.85 })
  );
  antennaOrb.position.set(0.65, 0.62, -0.1);
  astroGroup.add(antennaOrb);
  hatsContainer.add(astroGroup);
  hatSlots.astronaut = astroGroup;

  // 6. Royal Crown
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.59, 0);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.16, metalness: 0.85 });
  const velvetCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.75 })
  );
  velvetCap.position.y = 0.04;
  crownGroup.add(velvetCap);
  crownGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.29, 0.18, 14), goldMat));
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), goldMat);
    spike.position.set(Math.cos(angle) * 0.26, 0.17, Math.sin(angle) * 0.26);
    crownGroup.add(spike);
    const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), goldMat);
    tipOrb.position.set(Math.cos(angle) * 0.26, 0.29, Math.sin(angle) * 0.26);
    crownGroup.add(tipOrb);
  }
  const crownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.45, roughness: 0.12 })
  );
  crownGem.position.set(0, 0.03, 0.31);
  crownGroup.add(crownGem);
  hatsContainer.add(crownGroup);
  hatSlots.crown = crownGroup;

  // 7. Artist Beret
  const beretGroup = new THREE.Group();
  beretGroup.position.set(0.06, 0.56, 0);
  beretGroup.rotation.z = -0.18;
  const beretMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.78 })
  );
  beretMesh.scale.set(1.15, 0.36, 1.1);
  beretGroup.add(beretMesh);
  const beretRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.045, 8, 22),
    new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 })
  );
  beretRim.rotation.x = Math.PI / 2;
  beretRim.position.y = -0.06;
  beretGroup.add(beretRim);
  const beretStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 })
  );
  beretStem.position.y = 0.18;
  beretGroup.add(beretStem);
  hatsContainer.add(beretGroup);
  hatSlots.beret = beretGroup;

  // 8. Cosmic Party Hat
  const partyGroup = new THREE.Group();
  partyGroup.position.set(0, 0.58, 0.02);
  partyGroup.rotation.z = 0.12;
  const partyCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.76, 18),
    new THREE.MeshStandardMaterial({ map: partyTex, roughness: 0.35 })
  );
  partyCone.position.y = 0.35;
  partyGroup.add(partyCone);
  const partyTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.055, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45 })
  );
  partyTrim.rotation.x = Math.PI / 2;
  partyGroup.add(partyTrim);
  const pomPom = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.25, roughness: 0.7 })
  );
  pomPom.position.y = 0.76;
  partyGroup.add(pomPom);
  hatsContainer.add(partyGroup);
  hatSlots.party = partyGroup;

  // 9. Viking Helm
  const vikingGroup = new THREE.Group();
  vikingGroup.position.set(0, 0.46, 0);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.78 });
  vikingGroup.add(
    new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), steelMat)
  );
  const helmBand = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.048, 8, 24), goldMat);
  helmBand.rotation.x = Math.PI / 2;
  vikingGroup.add(helmBand);
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
  for (const side of [-1, 1] as const) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.46, 0.14, 0),
      new THREE.Vector3(side * 0.75, 0.28, 0.04),
      new THREE.Vector3(side * 0.72, 0.56, 0.08),
    ]);
    vikingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.075, 10, false), hornMat));
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 10), hornMat);
    hornTip.position.set(side * 0.71, 0.62, 0.08);
    hornTip.rotation.z = side * 0.2;
    vikingGroup.add(hornTip);
  }
  const helmRuby = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.08, 0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.4 })
  );
  helmRuby.position.set(0, 0.1, 0.53);
  vikingGroup.add(helmRuby);
  hatsContainer.add(vikingGroup);
  hatSlots.viking = vikingGroup;

  // 10. Celestial Halo
  const haloFloat = new THREE.Group();
  haloFloat.position.set(0, 0.92, 0);
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.052, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.7 })
  );
  haloRing.rotation.x = Math.PI / 2;
  haloFloat.add(haloRing);
  const haloGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 })
  );
  haloGem.position.set(0, 0.02, 0.42);
  haloFloat.add(haloGem);
  hatsContainer.add(haloFloat);
  hatSlots.halo = haloFloat;

  // --- GLASSES ---
  const glassesSlots: Record<string, THREE.Object3D> = {};

  const roundGlasses = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.55 });
  const roundGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1,
  });
  for (const sx of [-0.24, 0.24]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 12, 24), frameMat);
    ring.position.set(sx, 0.09, 0.635);
    roundGlasses.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), roundGlassMat);
    lens.position.set(sx, 0.09, 0.635);
    roundGlasses.add(lens);
  }
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 0.11, 0.64),
    new THREE.Vector3(0, 0.15, 0.66),
    new THREE.Vector3(0.07, 0.11, 0.64),
  ]);
  roundGlasses.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 8, 0.018, 8, false), frameMat));
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), frameMat);
    temple.rotation.x = Math.PI / 2;
    temple.position.set(side * 0.43, 0.11, 0.36);
    roundGlasses.add(temple);
  }
  glassesContainer.add(roundGlasses);
  glassesSlots.round = roundGlasses;

  const starShades = new THREE.Group();
  const starFrameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.18, metalness: 0.72 });
  const darkLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x312e81,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1,
    transparent: true,
    opacity: 0.85,
  });
  const starFrameGeo = new THREE.ExtrudeGeometry(createStarShape(0.22, 0.11), {
    depth: 0.028,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.012,
  });
  const starLensGeo = new THREE.ExtrudeGeometry(createStarShape(0.17, 0.085), { depth: 0.036, bevelEnabled: false });
  for (const sx of [-0.24, 0.24]) {
    const sFrame = new THREE.Mesh(starFrameGeo, starFrameMat);
    sFrame.position.set(sx, 0.09, 0.62);
    starShades.add(sFrame);
    const sLens = new THREE.Mesh(starLensGeo, darkLensMat);
    sLens.position.set(sx, 0.09, 0.625);
    starShades.add(sLens);
  }
  const starBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), starFrameMat);
  starBridge.rotation.z = Math.PI / 2;
  starBridge.position.set(0, 0.11, 0.64);
  starShades.add(starBridge);
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), starFrameMat);
    temple.rotation.x = Math.PI / 2;
    temple.position.set(side * 0.44, 0.11, 0.36);
    starShades.add(temple);
  }
  glassesContainer.add(starShades);
  glassesSlots.star = starShades;

  const visorGroup = new THREE.Group();
  const visorMat = new THREE.MeshPhysicalMaterial({
    map: visorHudTex,
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.52,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const curvedShield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.67, 0.67, 0.24, 28, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
    visorMat
  );
  curvedShield.position.set(0, 0.1, 0.02);
  visorGroup.add(curvedShield);
  const cyberMetalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.75 });
  for (const ty of [0.225, -0.025]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.675, 0.022, 8, 28, Math.PI * 0.72), cyberMetalMat);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = Math.PI * 0.14;
    rim.position.set(0, ty, 0.02);
    visorGroup.add(rim);
  }
  const podLedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9 });
  for (const side of [-1, 1] as const) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 14), cyberMetalMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.62, 0.1, 0.26);
    visorGroup.add(pod);
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.098, 12), podLedMat);
    led.rotation.z = Math.PI / 2;
    led.position.set(side * 0.62, 0.1, 0.26);
    visorGroup.add(led);
  }
  glassesContainer.add(visorGroup);
  glassesSlots.visor = visorGroup;

  const heartShades = new THREE.Group();
  const heartFrameMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.22, metalness: 0.25 });
  const heartLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbcfe8,
    emissive: 0xec4899,
    emissiveIntensity: 0.18,
    roughness: 0.1,
    clearcoat: 1,
    transparent: true,
    opacity: 0.78,
  });
  const heartFrameGeo = new THREE.ExtrudeGeometry(createHeartShape(0.21), {
    depth: 0.026,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.01,
  });
  const heartLensGeo = new THREE.ExtrudeGeometry(createHeartShape(0.165), { depth: 0.034, bevelEnabled: false });
  for (const sx of [-0.24, 0.24]) {
    const hFrame = new THREE.Mesh(heartFrameGeo, heartFrameMat);
    hFrame.position.set(sx, 0.1, 0.625);
    heartShades.add(hFrame);
    const hLens = new THREE.Mesh(heartLensGeo, heartLensMat);
    hLens.position.set(sx, 0.1, 0.628);
    heartShades.add(hLens);
  }
  const hBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8), heartFrameMat);
  hBridge.rotation.z = Math.PI / 2;
  hBridge.position.set(0, 0.13, 0.64);
  heartShades.add(hBridge);
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), heartFrameMat);
    temple.rotation.x = Math.PI / 2;
    temple.position.set(side * 0.44, 0.13, 0.36);
    heartShades.add(temple);
  }
  glassesContainer.add(heartShades);
  glassesSlots.heart = heartShades;

  const monocleGroup = new THREE.Group();
  const monoRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.028, 12, 24), goldMat);
  monoRing.position.set(0.24, 0.09, 0.64);
  monocleGroup.add(monoRing);
  const monoGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 22),
    new THREE.MeshPhysicalMaterial({ color: 0xa7f3d0, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.42 })
  );
  monoGlass.position.set(0.24, 0.09, 0.64);
  monocleGroup.add(monoGlass);
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.06, 0.63),
    new THREE.Vector3(0.49, -0.14, 0.58),
    new THREE.Vector3(0.46, -0.34, 0.48),
  ]);
  monocleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 10, 0.012, 6, false), goldMat));
  glassesContainer.add(monocleGroup);
  glassesSlots.monocle = monocleGroup;

  const gogglesGroup = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.65 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
  const goggleGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1,
    transparent: true,
    opacity: 0.72,
  });
  for (const sx of [-0.24, 0.24]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.09, 20), brassMat);
    cup.rotation.x = Math.PI / 2;
    cup.position.set(sx, 0.1, 0.63);
    gogglesGroup.add(cup);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), goggleGlassMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.1, 0.64);
    gogglesGroup.add(lens);
  }
  const gStrap = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.042, 8, 28), strapMat);
  gStrap.rotation.x = Math.PI / 2;
  gStrap.position.set(0, 0.11, 0.01);
  gogglesGroup.add(gStrap);
  glassesContainer.add(gogglesGroup);
  glassesSlots.goggles = gogglesGroup;

  // --- BACK ACCESSORIES ---
  const accessorySlots: Record<string, THREE.Object3D> = {};

  const capeGroup = new THREE.Group();
  const capeMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.58, 0.98, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.58, side: THREE.DoubleSide })
  );
  capeMesh.position.set(0, 0.72, -0.35);
  capeMesh.rotation.y = Math.PI;
  capeMesh.rotation.x = -0.25;
  capeGroup.add(capeMesh);
  for (const side of [-1, 1] as const) {
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), goldMat);
    clasp.position.set(side * 0.28, 1.15, 0.18);
    capeGroup.add(clasp);
  }
  backAccContainer.add(capeGroup);
  accessorySlots.cape = capeGroup;

  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 0.92, -0.44);
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.22,
    roughness: 0.24,
    clearcoat: 0.75,
    side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.ExtrudeGeometry(createWingShape(0.58), {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  const makeButterflyWing = (dir: -1 | 1) => {
    const wg = new THREE.Group();
    const wingMesh = new THREE.Mesh(wingGeo, wingMat);
    if (dir === -1) wingMesh.scale.x = -1;
    wg.add(wingMesh);
    const spot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
    );
    spot.position.set(dir * 0.44, 0.26, 0.042);
    wg.add(spot);
    wg.rotation.y = dir * -0.35;
    return wg;
  };
  const wingsLeft = makeButterflyWing(-1);
  wingsLeft.position.set(-0.1, 0, 0);
  wingsGroup.add(wingsLeft);
  const wingsRight = makeButterflyWing(1);
  wingsRight.position.set(0.1, 0, 0);
  wingsGroup.add(wingsRight);
  backAccContainer.add(wingsGroup);
  accessorySlots.wings = wingsGroup;

  const jetGroup = new THREE.Group();
  jetGroup.position.set(0, 0.82, -0.56);
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.22, metalness: 0.62 });
  const jetNoseMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.32 });
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf97316, emissiveIntensity: 0.9 });
  jetGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.14), steelMat));
  for (const sx of [-0.19, 0.19]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.5, 16), tankMat);
    tank.position.set(sx, 0, 0);
    jetGroup.add(tank);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 16), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(sx, 0.1, 0);
    jetGroup.add(band);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.18, 16), jetNoseMat);
    cone.position.set(sx, 0.34, 0);
    jetGroup.add(cone);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 12), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(sx, -0.34, 0);
    jetGroup.add(flame);
  }
  backAccContainer.add(jetGroup);
  accessorySlots.jetpack = jetGroup;

  // Starry Orbit Aura stays around whole bodyGroup so orbit radius frames cleanly
  const auraOrbit = new THREE.Group();
  auraOrbit.position.set(0, 0.92, 0);
  const starMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.72, roughness: 0.18 });
  const orbitStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.1, 0.045), {
    depth: 0.025,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
  const auraTrack = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.015, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.45 })
  );
  auraTrack.rotation.x = Math.PI / 2 - 0.18;
  auraOrbit.add(auraTrack);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const star = new THREE.Mesh(orbitStarGeo, starMat);
    star.position.set(Math.cos(a) * 0.86, Math.sin(a * 2) * 0.18, Math.sin(a) * 0.86);
    star.rotation.y = -a;
    auraOrbit.add(star);
  }
  bodyGroup.add(auraOrbit);
  accessorySlots.aura = auraOrbit;

  const scarfGroup = new THREE.Group();
  const scarfMat = new THREE.MeshStandardMaterial({ map: scarfTex, roughness: 0.72 });
  const scarfNeck = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 12, 24), scarfMat);
  scarfNeck.rotation.x = Math.PI / 2;
  scarfNeck.position.set(0, 1.15, 0.03);
  scarfGroup.add(scarfNeck);
  for (const offset of [0, 1]) {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.4 - offset * 0.1, 6, 10), scarfMat);
    tail.position.set(-0.18 + offset * 0.18, 0.92 - offset * 0.04, -0.4);
    tail.rotation.x = 0.48;
    tail.rotation.z = 0.2 - offset * 0.15;
    scarfGroup.add(tail);
  }
  backAccContainer.add(scarfGroup);
  accessorySlots.scarf = scarfGroup;

  const guitarGroup = new THREE.Group();
  guitarGroup.position.set(0.05, 0.85, -0.56);
  guitarGroup.rotation.z = -0.62;
  const guitarBody = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createStarShape(0.36, 0.17), {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    }),
    new THREE.MeshPhysicalMaterial({ color: 0xec4899, roughness: 0.2, clearcoat: 0.85 })
  );
  guitarBody.position.y = -0.18;
  guitarGroup.add(guitarBody);
  const guitarNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.76, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
  );
  guitarNeck.position.set(0, 0.32, 0.03);
  guitarGroup.add(guitarNeck);
  const guitarHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.3 })
  );
  guitarHead.position.set(0, 0.74, 0.03);
  guitarGroup.add(guitarHead);
  const pickGuard = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 14),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );
  pickGuard.position.set(0, -0.18, 0.105);
  guitarGroup.add(pickGuard);
  backAccContainer.add(guitarGroup);
  accessorySlots.guitar = guitarGroup;

  const dragonWingsGroup = new THREE.Group();
  dragonWingsGroup.position.set(0, 0.96, -0.44);
  const dragonMembraneMat = new THREE.MeshPhysicalMaterial({
    color: 0x2dd4bf,
    emissive: 0x0d9488,
    emissiveIntensity: 0.25,
    roughness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const makeDragonWing = (dir: -1 | 1) => {
    const dw = new THREE.Group();
    const dShape = new THREE.Shape();
    dShape.moveTo(0, 0);
    dShape.lineTo(dir * 0.76, 0.56);
    dShape.lineTo(dir * 0.98, 0.14);
    dShape.quadraticCurveTo(dir * 0.72, -0.05, dir * 0.78, -0.32);
    dShape.quadraticCurveTo(dir * 0.45, -0.15, dir * 0.42, -0.45);
    dShape.quadraticCurveTo(dir * 0.2, -0.18, 0, -0.2);
    dShape.closePath();
    dw.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(dShape, { depth: 0.024, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 }),
        dragonMembraneMat
      )
    );
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.95, 8), goldMat);
    spar.rotation.z = dir * -0.92;
    spar.position.set(dir * 0.38, 0.28, 0.015);
    dw.add(spar);
    dw.rotation.y = dir * -0.35;
    return dw;
  };
  const dragonWingLeft = makeDragonWing(-1);
  dragonWingLeft.position.set(-0.1, 0, 0);
  dragonWingsGroup.add(dragonWingLeft);
  const dragonWingRight = makeDragonWing(1);
  dragonWingRight.position.set(0.1, 0, 0);
  dragonWingsGroup.add(dragonWingRight);
  backAccContainer.add(dragonWingsGroup);
  accessorySlots.dragonwings = dragonWingsGroup;

  // =========================================================
  // 4. DEDICATED ASTRONAUT EVA SPACE SUIT (PLANETS MODE ONLY)
  // =========================================================
  const astronautSuitGroup = new THREE.Group();
  astronautSuitGroup.visible = false;

  const astroWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.35,
  });
  const astroNavyMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.42,
    metalness: 0.2,
  });
  const astroOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.32,
    metalness: 0.15,
  });
  const astroCyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });

  // Pressurized EVA torso shell
  const suitTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.56, 22), astroWhiteMat);
  suitTorso.scale.set(1.06, 1.0, 0.94);
  suitTorso.position.set(0, 0.78, 0.02);
  suitTorso.castShadow = true;
  suitTorso.receiveShadow = true;
  astronautSuitGroup.add(suitTorso);

  // Mission stripes & utility waist belt
  const suitBelt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 10, 24), astroNavyMat);
  suitBelt.rotation.x = Math.PI / 2;
  suitBelt.position.set(0, 0.56, 0.02);
  astronautSuitGroup.add(suitBelt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.06), astroOrangeMat);
  beltBuckle.position.set(0, 0.56, 0.38);
  astronautSuitGroup.add(beltBuckle);

  // Chest Life-Support Telemetry Console Box
  const chestConsole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.21, 0.09), astroWhiteMat);
  chestConsole.position.set(0, 0.85, 0.34);
  chestConsole.castShadow = true;
  astronautSuitGroup.add(chestConsole);

  const consoleScreen = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.02), astroCyanGlowMat);
  consoleScreen.position.set(0, 0.87, 0.388);
  astronautSuitGroup.add(consoleScreen);

  for (const bx of [-0.07, 0, 0.07]) {
    const btn = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      bx === 0 ? astroOrangeMat : astroNavyMat
    );
    btn.position.set(bx, 0.78, 0.388);
    astronautSuitGroup.add(btn);
  }

  // Space shoulder & wrist rings + boots
  for (const side of [-1, 1] as const) {
    const shPad = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.038, 10, 18), astroOrangeMat);
    shPad.rotation.y = Math.PI / 2;
    shPad.position.set(side * 0.34, 1.01, 0.02);
    astronautSuitGroup.add(shPad);

    const moonBoot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), astroWhiteMat);
    moonBoot.scale.set(1.0, 0.78, 1.35);
    moonBoot.position.set(side * 0.16, 0.13, 0.06);
    moonBoot.castShadow = true;
    astronautSuitGroup.add(moonBoot);

    const bootSole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.05, 14), astroNavyMat);
    bootSole.scale.set(1.0, 1.0, 1.3);
    bootSole.position.set(side * 0.16, 0.04, 0.06);
    astronautSuitGroup.add(bootSole);
  }

  // EVA PLSS Life-Support Backpack + Twin Oxygen Tanks + Thruster Nozzles
  const plssGroup = new THREE.Group();
  plssGroup.position.set(0, 0.84, -0.34);
  const plssBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.18), astroWhiteMat);
  plssBox.castShadow = true;
  plssGroup.add(plssBox);

  const plssPatch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.03), astroNavyMat);
  plssPatch.position.set(0, 0.11, -0.095);
  plssGroup.add(plssPatch);

  for (const tx of [-0.14, 0.14]) {
    const oxyTank = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.42, 14), astroOrangeMat);
    oxyTank.position.set(tx, 0.02, -0.09);
    plssGroup.add(oxyTank);
    const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.12, 12), astroCyanGlowMat);
    thruster.rotation.x = Math.PI;
    thruster.position.set(tx, -0.24, -0.09);
    plssGroup.add(thruster);
  }
  astronautSuitGroup.add(plssGroup);
  bodyGroup.add(astronautSuitGroup);

  // =========================================================
  // 5. SPECIAL SKIN OUTFITS (PILOT CAT BLINX / CYBER NINJA / SOLAR KNIGHT)
  // =========================================================
  const pilotCostumeGroup = new THREE.Group();
  pilotCostumeGroup.visible = false;

  const pilotBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.42,
    clearcoat: 0.22,
    sheen: 0.45,
    sheenColor: new THREE.Color(0x93c5fd),
  });
  const pilotBlueCollarMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    roughness: 0.46,
    clearcoat: 0.2,
  });
  const pilotYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.25,
  });
  const pilotChromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.12,
    metalness: 0.94,
    clearcoat: 0.85,
  });
  const pilotGoggleGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });

  // Royal Blue Adventure Jacket Torso + Back Yellow Detail
  const jacketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.62, 22), pilotBlueMat);
  jacketBody.scale.set(1.06, 1.0, 0.92);
  jacketBody.position.set(0, 0.72, 0.01);
  jacketBody.castShadow = true;
  jacketBody.receiveShadow = true;
  pilotCostumeGroup.add(jacketBody);

  const jacketZipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.54, 0.03), pilotChromeMat);
  jacketZipper.position.set(0, 0.71, 0.48);
  pilotCostumeGroup.add(jacketZipper);

  const backYellowPack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.16), pilotYellowMat);
  backYellowPack.position.set(0, 0.78, -0.45);
  backYellowPack.castShadow = true;
  pilotCostumeGroup.add(backYellowPack);

  // Puffy High Royal-Blue Neck Collar + Hanging Gold Bell
  const puffyCollar = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.125, 14, 26), pilotBlueCollarMat);
  puffyCollar.rotation.x = Math.PI / 2 + 0.1;
  puffyCollar.scale.set(1.05, 1.02, 0.95);
  puffyCollar.position.set(0, 1.12, 0.03);
  puffyCollar.castShadow = true;
  pilotCostumeGroup.add(puffyCollar);

  const pilotBell = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), pilotYellowMat);
  pilotBell.position.set(0, 0.99, 0.5);
  pilotBell.castShadow = true;
  pilotCostumeGroup.add(pilotBell);
  const pilotBellSlit = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  pilotBellSlit.position.set(0, 0.95, 0.59);
  pilotCostumeGroup.add(pilotBellSlit);
  bodyGroup.add(pilotCostumeGroup);

  // Forehead Chrome Aviator Goggles + Two-Tone White Face Cheeks on headGroup
  const pilotForeheadGoggles = new THREE.Group();
  pilotForeheadGoggles.visible = false;

  // Bright cream-white lower face muzzle wrap matching Blinx photo
  const pilotWhiteFaceMat = new THREE.MeshPhysicalMaterial({ color: 0xfffdf7, roughness: 0.72, sheen: 0.4 });
  for (const sx of [-0.26, 0.26]) {
    const facePuff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), pilotWhiteFaceMat);
    facePuff.scale.set(1.18, 0.72, 0.78);
    facePuff.position.set(sx, -0.13, 0.37);
    pilotForeheadGoggles.add(facePuff);
  }

  // Chrome Goggles resting high on forehead
  const fgGroup = new THREE.Group();
  fgGroup.position.set(0, 0.44, 0.22);
  fgGroup.rotation.x = -0.54;
  for (const sx of [-0.21, 0.21]) {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.14, 22), pilotChromeMat);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(sx, 0, 0.28);
    frame.castShadow = true;
    fgGroup.add(frame);

    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
      pilotGoggleGlassMat
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0, 0.34);
    fgGroup.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.07), pilotChromeMat);
  bridge.position.set(0, 0.02, 0.32);
  fgGroup.add(bridge);
  const goggleStrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.042, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  goggleStrap.rotation.x = Math.PI / 2;
  goggleStrap.position.set(0, -0.04, -0.18);
  fgGroup.add(goggleStrap);
  pilotForeheadGoggles.add(fgGroup);
  headGroup.add(pilotForeheadGoggles);

  // Cyber Ninja Special Outfit
  const ninjaCostumeGroup = new THREE.Group();
  ninjaCostumeGroup.visible = false;
  const ninjaMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const ninjaNeonMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.8 });
  const ninjaVest = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.52, 18), ninjaMat);
  ninjaVest.position.set(0, 0.75, 0.02);
  ninjaVest.castShadow = true;
  ninjaCostumeGroup.add(ninjaVest);
  const ninjaCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), ninjaNeonMat);
  ninjaCore.scale.set(1.2, 1.2, 0.4);
  ninjaCore.position.set(0, 0.84, 0.4);
  ninjaCostumeGroup.add(ninjaCore);
  const ninjaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 10, 22), ninjaNeonMat);
  ninjaCollar.rotation.x = Math.PI / 2;
  ninjaCollar.position.set(0, 1.07, 0.02);
  ninjaCostumeGroup.add(ninjaCollar);
  bodyGroup.add(ninjaCostumeGroup);

  // Solar Knight Special Outfit
  const knightCostumeGroup = new THREE.Group();
  knightCostumeGroup.visible = false;
  const knightGoldMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, roughness: 0.18, metalness: 0.88, clearcoat: 0.5 });
  const knightRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 });
  const armorPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.41, 0.5, 18), knightGoldMat);
  armorPlate.position.set(0, 0.76, 0.02);
  armorPlate.castShadow = true;
  knightCostumeGroup.add(armorPlate);
  const knightCrest = new THREE.Mesh(new THREE.ExtrudeGeometry(createStarShape(0.11, 0.05), { depth: 0.03, bevelEnabled: false }), knightRedMat);
  knightCrest.position.set(0, 0.84, 0.39);
  knightCostumeGroup.add(knightCrest);
  for (const sx of [-0.4, 0.4]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), knightGoldMat);
    pauldron.position.set(sx, 1.06, 0.02);
    pauldron.rotation.z = sx > 0 ? -0.35 : 0.35;
    knightCostumeGroup.add(pauldron);
  }
  bodyGroup.add(knightCostumeGroup);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftFoot,
    rightFoot,
    leftEar,
    rightEar,
    dogLeftEar,
    dogRightEar,
    sheepLeftEar,
    sheepRightEar,
    leftBrow,
    rightBrow,
    lumiLeftBrow,
    lumiRightBrow,
    dogLeftBrow,
    dogRightBrow,
    sheepLeftBrow,
    sheepRightBrow,
    tailGroup,
    tailSeg2,
    tailLantern,
    leftEyelid,
    rightEyelid,
    lumiLeftEyelid,
    lumiRightEyelid,
    dogLeftEyelid,
    dogRightEyelid,
    sheepLeftEyelid,
    sheepRightEyelid,
    leftClosedSeam,
    rightClosedSeam,
    lumiLeftClosedSeam,
    lumiRightClosedSeam,
    dogLeftClosedSeam,
    dogRightClosedSeam,
    sheepLeftClosedSeam,
    sheepRightClosedSeam,
    leftEyeLook,
    rightEyeLook,
    lumiLeftEyeLook,
    lumiRightEyeLook,
    dogLeftEyeLook,
    dogRightEyeLook,
    sheepLeftEyeLook,
    sheepRightEyeLook,
    leftPupil,
    rightPupil,
    lumiLeftPupil,
    lumiRightPupil,
    dogLeftPupil,
    dogRightPupil,
    sheepLeftPupil,
    sheepRightPupil,
    lumiLowerBeak,
    lumiCrestRig,
    bellyCrystal,
    bellyHalo,
    chestGemLight,
    contactShadow,
    lumiOnlyParts,
    nekoOnlyParts,
    dogOnlyParts,
    sheepOnlyParts,
    adventurerScarf,
    adventurerBackpack,
    astronautSuitGroup,
    astroSuitPrimaryMat: astroWhiteMat,
    astroSuitAccentMat: astroOrangeMat,
    pilotCostumeGroup,
    pilotForeheadGoggles,
    pilotLeftGlove,
    pilotRightGlove,
    ninjaCostumeGroup,
    knightCostumeGroup,
    nekoCollarRing: collarRing,
    hatsContainer,
    glassesContainer,
    backAccContainer,
    hatSlots,
    glassesSlots,
    accessorySlots,
    auraOrbit,
    haloFloat,
    wingsLeft,
    wingsRight,
    dragonWingLeft,
    dragonWingRight,
    bodyMat,
    accentMat,
    wingTipMat,
    irisMat,
    dogEarMat,
    sheepWoolMat,
    speciesKind: 'lumi',
    isNeko: false,
    isDog: false,
    isSheep: false,
    setSpeciesSurface: (isFurSpecies: boolean) => {
      const nextColorTex = isFurSpecies ? furTex : featherTex;
      const nextNormTex = isFurSpecies ? furNormal : featherNormal;
      if (bodyMat.map !== nextColorTex) {
        bodyMat.map = nextColorTex;
        bodyMat.bumpMap = nextNormTex;
        bodyMat.roughness = isFurSpecies ? 0.74 : 0.6;
        bodyMat.needsUpdate = true;
      }
      if (accentMat.map !== nextColorTex) {
        accentMat.map = nextColorTex;
        accentMat.bumpMap = nextNormTex;
        accentMat.roughness = isFurSpecies ? 0.78 : 0.64;
        accentMat.needsUpdate = true;
      }
    },
    blinkTimer: 0,
    nextBlink: 2.2,
    disposeTextures: () => {
      featherTex.dispose();
      featherNormal.dispose();
      furTex.dispose();
      furNormal.dispose();
      irisTex.dispose();
      scarfWovenTex.dispose();
      scarfWovenNormal.dispose();
      leatherTex.dispose();
      leatherNormal.dispose();
      glowSpriteTex.dispose();
      softShadowTex.dispose();
      wizTex.dispose();
      capTex.dispose();
      scarfTex.dispose();
      partyTex.dispose();
      visorHudTex.dispose();
    },
  };
}

export function applyKiboCustomization(
  rig: KiboRig,
  customization: PetCustomization,
  astronautMode = false,
  suitColorHex?: string
) {
  const skin = ALL_SKINS.find((s) => s.id === customization.skin) ?? ALL_SKINS[0];
  const isPilotCat = customization.skin === 'pilot_cat' && customization.species !== 'dog' && customization.species !== 'sheep';
  const isCyberNinja = customization.skin === 'cyber_ninja';
  const isSolarKnight = customization.skin === 'solar_knight';
  const isAuroraFox = customization.skin === 'aurora_fox';
  const isGoldenDog = customization.skin === 'golden_dog';

  const speciesKind: 'lumi' | 'neko' | 'dog' | 'sheep' =
    customization.species === 'sheep'
      ? 'sheep'
      : customization.species === 'dog'
      ? 'dog'
      : customization.species === 'neko' || isPilotCat
      ? 'neko'
      : 'lumi';
  const isNeko = speciesKind === 'neko';
  const isDog = speciesKind === 'dog';
  const isSheep = speciesKind === 'sheep';

  // If Dog is picked with starter green parrot skin, default to golden puppy coat; if Sheep with starter skins, cream wool!
  const isStarterSkin =
    customization.skin === 'parrot' || customization.skin === 'fox' || customization.skin === 'sky';
  const bodyHex = isGoldenDog
    ? '#FACC15'
    : isSheep && isStarterSkin
    ? '#FFFDF5'
    : isDog && customization.skin === 'parrot'
    ? '#F59E0B'
    : (skin.color ?? '#10B981');
  const accentHex = isGoldenDog
    ? '#FEF08A'
    : isSheep && isStarterSkin
    ? '#FFFDF5'
    : isDog && customization.skin === 'parrot'
    ? '#FEF3C7'
    : (skin.accent ?? '#FEF08A');

  const effectiveBodyHex = astronautMode && suitColorHex ? suitColorHex : bodyHex;
  const effectiveAccentHex = astronautMode && suitColorHex ? suitColorHex : accentHex;

  rig.bodyMat.color.set(effectiveBodyHex);
  rig.accentMat.color.set(effectiveAccentHex);
  rig.bodyMat.sheenColor.set(effectiveAccentHex);
  rig.dogEarMat.color.set(effectiveBodyHex).multiplyScalar(isGoldenDog ? 0.92 : 0.74);
  rig.dogEarMat.sheenColor.set(effectiveAccentHex);
  rig.sheepWoolMat.color.set(
    astronautMode && suitColorHex
      ? suitColorHex
      : isGoldenDog
      ? '#FACC15'
      : isSheep && isStarterSkin
      ? '#FFFDF5'
      : bodyHex
  );

  if (astronautMode && suitColorHex) {
    rig.astroSuitPrimaryMat.color.set(suitColorHex);
    rig.astroSuitAccentMat.color.set(suitColorHex).multiplyScalar(0.72);
    rig.astroSuitPrimaryMat.needsUpdate = true;
    rig.astroSuitAccentMat.needsUpdate = true;
  } else {
    rig.astroSuitPrimaryMat.color.set(0xf8fafc);
    rig.astroSuitAccentMat.color.set(0xf97316);
    rig.astroSuitPrimaryMat.needsUpdate = true;
    rig.astroSuitAccentMat.needsUpdate = true;
  }

  // Explicit shiny 24K metallic shader for Perro Dorado Supremo + clean reset for all other skins!
  const applyMetallicReset = (mat: THREE.MeshPhysicalMaterial, baseRough: number) => {
    if (isGoldenDog) {
      mat.metalness = 0.88;
      mat.roughness = 0.14;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.08;
      mat.emissive.set('#78350f');
      mat.emissiveIntensity = 0.14;
    } else {
      mat.metalness = 0.0;
      mat.roughness = baseRough;
      mat.clearcoat = 0.0;
      mat.clearcoatRoughness = 0.1;
      mat.emissive.set('#000000');
      mat.emissiveIntensity = 0.0;
    }
    mat.needsUpdate = true;
  };

  if (customization.skin === 'parrot') {
    rig.wingTipMat.color.set('#06B6D4');
  } else if (customization.skin === 'sky') {
    rig.wingTipMat.color.set('#4338CA');
  } else if (customization.skin === 'coral') {
    rig.wingTipMat.color.set('#F59E0B');
  } else {
    rig.wingTipMat.color.set(isGoldenDog ? '#FDE047' : (skin.accent ?? '#38BDF8'));
  }

  rig.speciesKind = speciesKind;
  rig.isNeko = isNeko;
  rig.isDog = isDog;
  rig.isSheep = isSheep;
  rig.setSpeciesSurface(isNeko || isDog || isSheep);

  applyMetallicReset(rig.bodyMat, isNeko || isDog || isSheep ? 0.74 : 0.6);
  applyMetallicReset(rig.accentMat, isNeko || isDog || isSheep ? 0.78 : 0.64);
  applyMetallicReset(rig.dogEarMat, 0.76);
  applyMetallicReset(rig.sheepWoolMat, 0.9);
  applyMetallicReset(rig.wingTipMat, 0.54);

  if (isGoldenDog) {
    rig.irisMat.color.set('#F59E0B');
    rig.irisMat.emissive.set('#B45309');
  } else if (isPilotCat) {
    rig.irisMat.color.set('#A3E635');
    rig.irisMat.emissive.set('#4D7C0F');
  } else if (isCyberNinja) {
    rig.irisMat.color.set('#22D3EE');
    rig.irisMat.emissive.set('#0891B2');
  } else if (isSolarKnight) {
    rig.irisMat.color.set('#FDE047');
    rig.irisMat.emissive.set('#D97706');
  } else if (isAuroraFox) {
    rig.irisMat.color.set('#C084FC');
    rig.irisMat.emissive.set('#0D9488');
  } else if (isDog) {
    rig.irisMat.color.set('#78350F');
    rig.irisMat.emissive.set('#451A03');
  } else if (isSheep) {
    rig.irisMat.color.set('#38BDF8');
    rig.irisMat.emissive.set('#0284C7');
  } else {
    rig.irisMat.color.set(isNeko ? '#10B981' : '#7C3AED');
    rig.irisMat.emissive.set(isNeko ? '#059669' : '#5B21B6');
  }

  rig.lumiOnlyParts.forEach((p) => {
    p.visible = speciesKind === 'lumi';
  });
  rig.nekoOnlyParts.forEach((p) => {
    p.visible = isNeko;
  });
  rig.dogOnlyParts.forEach((p) => {
    p.visible = isDog;
  });
  rig.sheepOnlyParts.forEach((p) => {
    p.visible = isSheep;
  });

  // Fit proportions & accessory mounts cleanly per species
  if (isNeko || isDog || isSheep) {
    rig.headGroup.position.set(0, isSheep ? 1.5 : isDog ? 1.52 : 1.56, 0.05);
    rig.leftArm.position.set(isSheep ? -0.56 : isDog ? -0.54 : -0.57, 0.94, 0.06);
    rig.rightArm.position.set(isSheep ? 0.56 : isDog ? 0.54 : 0.57, 0.94, 0.06);
    rig.leftFoot.position.set(isDog || isSheep ? -0.28 : -0.3, 0.17, 0.06);
    rig.rightFoot.position.set(isDog || isSheep ? 0.28 : 0.3, 0.17, 0.06);
    rig.tailGroup.position.set(isDog || isSheep ? 0 : 0.1, isSheep ? 0.64 : 0.5, isSheep ? -0.5 : -0.45);
    rig.hatsContainer.scale.setScalar(isSheep ? 0.92 : isDog ? 0.95 : 1.0);
    rig.hatsContainer.position.set(0, isSheep ? 0.06 : 0, 0);
    rig.glassesContainer.scale.setScalar(isDog || isSheep ? 0.93 : 1.0);
    rig.glassesContainer.position.set(0, 0, isSheep ? -0.02 : 0);
    rig.backAccContainer.scale.setScalar(0.96);
    rig.backAccContainer.position.set(0, 0, isSheep ? -0.06 : 0);
    rig.astronautSuitGroup.scale.set(1.24, 1.04, 1.16);
    rig.astronautSuitGroup.position.set(0, 0.02, 0.02);
    rig.ninjaCostumeGroup.scale.set(1.28, 1.05, 1.2);
    rig.knightCostumeGroup.scale.set(1.28, 1.05, 1.2);
  } else {
    rig.headGroup.position.set(0, 1.18, 0.04);
    rig.leftArm.position.set(-0.36, 0.76, 0.02);
    rig.rightArm.position.set(0.36, 0.76, 0.02);
    rig.leftFoot.position.set(-0.16, 0.25, 0.04);
    rig.rightFoot.position.set(0.16, 0.25, 0.04);
    rig.tailGroup.position.set(0, 0.42, -0.28);
    rig.hatsContainer.scale.setScalar(0.72);
    rig.hatsContainer.position.set(0, 0.02, -0.02);
    rig.glassesContainer.scale.setScalar(0.72);
    rig.glassesContainer.position.set(0, -0.01, -0.04);
    rig.backAccContainer.scale.setScalar(0.66);
    rig.backAccContainer.position.set(0, 0.14, 0.08);
    rig.astronautSuitGroup.scale.set(0.92, 0.88, 0.92);
    rig.astronautSuitGroup.position.set(0, -0.08, 0);
    rig.ninjaCostumeGroup.scale.set(0.92, 0.88, 0.92);
    rig.knightCostumeGroup.scale.set(0.92, 0.88, 0.92);
  }

  rig.astronautSuitGroup.visible = astronautMode;
  rig.pilotCostumeGroup.visible = !astronautMode && isPilotCat;
  rig.pilotForeheadGoggles.visible = !astronautMode && isPilotCat;
  rig.pilotLeftGlove.visible = !astronautMode && isPilotCat;
  rig.pilotRightGlove.visible = !astronautMode && isPilotCat;
  rig.nekoCollarRing.visible = !astronautMode && !isPilotCat && isNeko;
  rig.ninjaCostumeGroup.visible = !astronautMode && isCyberNinja;
  rig.knightCostumeGroup.visible = !astronautMode && isSolarKnight;

  const hasSpecialSuit = astronautMode || isPilotCat || isCyberNinja || isSolarKnight;
  rig.adventurerScarf.visible = !hasSpecialSuit && speciesKind === 'lumi' && customization.accessory !== 'scarf';
  const backAccOccupiesBack =
    customization.accessory === 'cape' ||
    customization.accessory === 'wings' ||
    customization.accessory === 'jetpack' ||
    customization.accessory === 'guitar' ||
    customization.accessory === 'dragonwings';
  rig.adventurerBackpack.visible = !hasSpecialSuit && speciesKind === 'lumi' && !backAccOccupiesBack;

  const activeHat = astronautMode ? (suitColorHex ? customization.hat : 'astronaut') : customization.hat;
  Object.entries(rig.hatSlots).forEach(([key, obj]) => {
    obj.visible = astronautMode && suitColorHex
      ? key === 'astronaut' || (customization.hat !== 'none' && key === customization.hat)
      : key === activeHat;
  });
  Object.entries(rig.glassesSlots).forEach(([key, obj]) => {
    obj.visible = key === customization.glasses;
  });
  Object.entries(rig.accessorySlots).forEach(([key, obj]) => {
    obj.visible = astronautMode
      ? suitColorHex
        ? key === customization.accessory
        : key === 'aura' && customization.accessory === 'aura'
      : key === customization.accessory;
  });
}

export function updateKiboAnimation(
  rig: KiboRig,
  elapsed: number,
  rawDt: number,
  state: KiboAnimState
) {
  const dt = Math.min(rawDt, 0.05);
  const motionScale = state.calmMotion ? 0.35 : 1.0;
  const isFurQuad = rig.isNeko || rig.isDog || rig.isSheep;

  // Dynamic soft radial contact shadow shrink with jump height
  const shadowScale = Math.max(0.38, 1 - state.jumpY * 0.16);
  rig.contactShadow.scale.setScalar(shadowScale);
  (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
    0.18,
    0.76 - state.jumpY * 0.14
  );

  const isEmoting = state.reactionTimer > 0 && state.reaction === 'emote';
  const isEmote67 = state.reactionTimer > 0 && state.reaction === 'emote67';
  const isArmCheer = state.reactionTimer > 0 && state.reaction === 'arm_cheer';
  const isSad = state.reactionTimer > 0 && (state.reaction === 'sad' || state.reaction === 'crying_down');
  const isWorried = state.reactionTimer > 0 && state.reaction === 'worried';
  const isAngry = state.reactionTimer > 0 && (state.reaction === 'angry' || state.reaction === 'hammer_bonk');
  const isPush = state.reactionTimer > 0 && state.reaction === 'push';
  const isFallFront = state.reactionTimer > 0 && state.reaction === 'fall_front';
  const isFallBack = state.reactionTimer > 0 && state.reaction === 'fall_back';
  const isFallen = isFallFront || isFallBack;
  const isOops =
    state.reactionTimer > 0 &&
    (state.reaction === 'oops' || state.reaction === 'exploded' || isFallen);
  const isRunning = Boolean(state.isRunning && state.speed > 0.15);

  // Blinking + Emotional Eyelids & Dynamic Pupils across all 4 species
  rig.blinkTimer += dt;
  const isBlinking = rig.blinkTimer > rig.nextBlink && rig.blinkTimer < rig.nextBlink + 0.15;
  if (rig.blinkTimer >= rig.nextBlink + 0.15) {
    rig.blinkTimer = 0;
    rig.nextBlink = 2.0 + Math.random() * 2.5;
  }
  const isEffortSquint =
    isOops ||
    isPush ||
    (state.isJumping && (state.velY ?? 0) < 1.2) ||
    (isRunning && state.reactionTimer <= 0);
  const showEmotionalLid = !isBlinking && (isSad || isWorried || isAngry || isEffortSquint);
  const lidVisible = isBlinking || showEmotionalLid;
  rig.leftEyelid.visible = rig.isNeko && lidVisible;
  rig.rightEyelid.visible = rig.isNeko && lidVisible;
  rig.dogLeftEyelid.visible = rig.isDog && lidVisible;
  rig.dogRightEyelid.visible = rig.isDog && lidVisible;
  rig.sheepLeftEyelid.visible = rig.isSheep && lidVisible;
  rig.sheepRightEyelid.visible = rig.isSheep && lidVisible;
  rig.lumiLeftEyelid.visible = !isFurQuad && lidVisible;
  rig.lumiRightEyelid.visible = !isFurQuad && lidVisible;

  const targetLidScaleY = isBlinking
    ? 1.18
    : isOops
    ? 1.1
    : isSad
    ? 0.52
    : isAngry || isPush
    ? 0.48
    : isWorried
    ? 0.36
    : isEffortSquint
    ? 0.42
    : 0.05;
  const eyesShut = isBlinking || targetLidScaleY >= 0.78;
  const targetLidTilt = isBlinking
    ? 0
    : isOops
    ? -0.26
    : isAngry || isPush
    ? -0.34
    : isEffortSquint
    ? -0.18
    : isSad || isWorried
    ? 0.28
    : 0;
  rig.leftEyelid.scale.y = targetLidScaleY;
  rig.rightEyelid.scale.y = targetLidScaleY;
  rig.dogLeftEyelid.scale.y = targetLidScaleY;
  rig.dogRightEyelid.scale.y = targetLidScaleY;
  rig.sheepLeftEyelid.scale.y = targetLidScaleY;
  rig.sheepRightEyelid.scale.y = targetLidScaleY;
  rig.lumiLeftEyelid.scale.y = targetLidScaleY;
  rig.lumiRightEyelid.scale.y = targetLidScaleY;
  rig.leftEyelid.rotation.z = targetLidTilt;
  rig.rightEyelid.rotation.z = -targetLidTilt;
  rig.dogLeftEyelid.rotation.z = targetLidTilt;
  rig.dogRightEyelid.rotation.z = -targetLidTilt;
  rig.sheepLeftEyelid.rotation.z = targetLidTilt;
  rig.sheepRightEyelid.rotation.z = -targetLidTilt;
  rig.lumiLeftEyelid.rotation.z = targetLidTilt;
  rig.lumiRightEyelid.rotation.z = -targetLidTilt;

  // Hide iris/pupil/sparkles completely when eyes are blinked or squeezed shut so white pupil dots NEVER bleed through!
  rig.lumiLeftEyeLook.visible = !eyesShut;
  rig.lumiRightEyeLook.visible = !eyesShut;
  rig.leftEyeLook.visible = !eyesShut;
  rig.rightEyeLook.visible = !eyesShut;
  rig.dogLeftEyeLook.visible = !eyesShut;
  rig.dogRightEyeLook.visible = !eyesShut;
  rig.sheepLeftEyeLook.visible = !eyesShut;
  rig.sheepRightEyeLook.visible = !eyesShut;

  rig.lumiLeftClosedSeam.visible = !isFurQuad && eyesShut;
  rig.lumiRightClosedSeam.visible = !isFurQuad && eyesShut;
  rig.leftClosedSeam.visible = rig.isNeko && eyesShut;
  rig.rightClosedSeam.visible = rig.isNeko && eyesShut;
  rig.dogLeftClosedSeam.visible = rig.isDog && eyesShut;
  rig.dogRightClosedSeam.visible = rig.isDog && eyesShut;
  rig.sheepLeftClosedSeam.visible = rig.isSheep && eyesShut;
  rig.sheepRightClosedSeam.visible = rig.isSheep && eyesShut;

  // Side-to-side & vertical pupil tracking (also damped smoothly)
  const lookX = THREE.MathUtils.clamp(state.eyeLookX ?? 0, -0.036, 0.036);
  const lookY = THREE.MathUtils.clamp(state.eyeLookY ?? 0, -0.025, 0.025);
  rig.lumiLeftEyeLook.position.x = THREE.MathUtils.damp(rig.lumiLeftEyeLook.position.x, lookX, 16, dt);
  rig.lumiLeftEyeLook.position.y = THREE.MathUtils.damp(rig.lumiLeftEyeLook.position.y, lookY, 16, dt);
  rig.lumiRightEyeLook.position.x = THREE.MathUtils.damp(rig.lumiRightEyeLook.position.x, lookX, 16, dt);
  rig.lumiRightEyeLook.position.y = THREE.MathUtils.damp(rig.lumiRightEyeLook.position.y, lookY, 16, dt);

  [
    rig.leftEyeLook,
    rig.rightEyeLook,
    rig.dogLeftEyeLook,
    rig.dogRightEyeLook,
    rig.sheepLeftEyeLook,
    rig.sheepRightEyeLook,
  ].forEach((el) => {
    const bx = (el.userData.baseX as number) ?? 0;
    const by = (el.userData.baseY as number) ?? 0;
    el.position.x = THREE.MathUtils.damp(el.position.x, bx + lookX, 16, dt);
    el.position.y = THREE.MathUtils.damp(el.position.y, by + lookY, 16, dt);
  });

  const targetPupilScale =
    isWorried || isOops ? 0.72 : isSad ? 1.24 : isAngry || isPush ? 0.82 : isEffortSquint ? 0.88 : 1.0;
  const nextPupilX = THREE.MathUtils.damp(rig.lumiLeftPupil.scale.x, targetPupilScale, 14, dt);
  rig.lumiLeftPupil.scale.set(nextPupilX, nextPupilX * 1.14, 0.48);
  rig.lumiRightPupil.scale.set(nextPupilX, nextPupilX * 1.14, 0.48);
  rig.leftPupil.scale.set(nextPupilX * 0.85, nextPupilX, 0.45);
  rig.rightPupil.scale.set(nextPupilX * 0.85, nextPupilX, 0.45);
  rig.dogLeftPupil.scale.set(nextPupilX, nextPupilX * 1.12, 0.48);
  rig.dogRightPupil.scale.set(nextPupilX, nextPupilX * 1.12, 0.48);
  rig.sheepLeftPupil.scale.set(nextPupilX, nextPupilX * 1.12, 0.48);
  rig.sheepRightPupil.scale.set(nextPupilX, nextPupilX * 1.12, 0.48);

  // Chest rhombus gem radiance pulse
  const gemPulse = 1 + Math.sin(elapsed * (isEmoting || isArmCheer ? 11 : 3.6)) * 0.08 * motionScale;
  rig.bellyCrystal.scale.setScalar(gemPulse);
  rig.bellyHalo.scale.set(0.44 * gemPulse, 0.52 * gemPulse, 1);
  const crystalMat = rig.bellyCrystal.material as THREE.MeshPhysicalMaterial;
  crystalMat.emissiveIntensity =
    isEmoting || isArmCheer ? 1.45 : isEmote67 ? 1.15 : 0.85 + Math.sin(elapsed * 3.6) * 0.12;
  if (rig.chestGemLight) {
    rig.chestGemLight.intensity =
      isEmoting || isArmCheer ? 1.25 : 0.72 + Math.sin(elapsed * 3.6) * 0.15;
  }

  if (rig.haloFloat) {
    rig.haloFloat.position.y = 0.92 + Math.sin(elapsed * 3.5) * 0.05 * motionScale;
    rig.haloFloat.rotation.y = elapsed * 1.4 * motionScale;
  }

  rig.auraOrbit.rotation.y = elapsed * (isEmoting ? 6.0 : 1.8) * motionScale;

  // Cosmetic Wings flap
  const flapSpeed = isRunning ? 21 : state.speed > 0.1 || state.isJumping || isEmoting ? 15 : 5;
  const flap = Math.sin(elapsed * flapSpeed) * 0.45 * motionScale;
  if (rig.wingsLeft && rig.wingsRight) {
    rig.wingsLeft.rotation.y = THREE.MathUtils.damp(rig.wingsLeft.rotation.y, 0.35 + flap, 14, dt);
    rig.wingsRight.rotation.y = THREE.MathUtils.damp(rig.wingsRight.rotation.y, -0.35 - flap, 14, dt);
  }
  if (rig.dragonWingLeft && rig.dragonWingRight) {
    rig.dragonWingLeft.rotation.y = THREE.MathUtils.damp(rig.dragonWingLeft.rotation.y, 0.35 + flap * 0.85, 14, dt);
    rig.dragonWingRight.rotation.y = THREE.MathUtils.damp(rig.dragonWingRight.rotation.y, -0.35 - flap * 0.85, 14, dt);
  }

  // Breath + Jump Stretch + Landing Squash + Eat pulse
  const breath = Math.sin(elapsed * 3.1) * 0.024 * motionScale;
  const velY = state.velY ?? 0;
  const squashAmt = Math.max(0, state.landSquash ?? 0);

  let targetSx = 1 - breath * 0.35;
  let targetSy = 1 + breath;
  let targetSz = 1 - breath * 0.35;

  if (squashAmt > 0.01) {
    targetSx = 1 + squashAmt * 0.2 * motionScale;
    targetSy = 1 - squashAmt * 0.22 * motionScale;
    targetSz = 1 + squashAmt * 0.2 * motionScale;
  } else if (state.isJumping) {
    const stretch = THREE.MathUtils.clamp(Math.abs(velY) * 0.02, 0.04, 0.15) * motionScale;
    targetSx = 1 - stretch * 0.6;
    targetSy = 1 + stretch;
    targetSz = 1 - stretch * 0.6;
  } else if (state.reactionTimer > 0 && state.reaction === 'eat') {
    const chewPulse = 1 + Math.sin(elapsed * 16) * 0.055 * motionScale;
    targetSx = chewPulse;
    targetSy = 2 - chewPulse;
    targetSz = chewPulse;
  }

  rig.bodyGroup.scale.x = THREE.MathUtils.damp(rig.bodyGroup.scale.x, targetSx, 14, dt);
  rig.bodyGroup.scale.y = THREE.MathUtils.damp(rig.bodyGroup.scale.y, targetSy, 14, dt);
  rig.bodyGroup.scale.z = THREE.MathUtils.damp(rig.bodyGroup.scale.z, targetSz, 14, dt);

  // Expressive eyebrows (angry/push scowl, worried/sad inner lift, surprised raise)
  const browRaise =
    isAngry || isPush
      ? -0.044
      : isSad
      ? -0.015
      : isWorried || isOops
      ? 0.028
      : state.isJumping ||
        isEmoting ||
        isEmote67 ||
        isArmCheer ||
        isRunning ||
        (state.reactionTimer > 0 && (state.reaction === 'excited' || state.reaction === 'admire'))
      ? 0.032
      : 0;
  const browTargetTilt = isAngry || isPush ? -0.36 : isSad || isWorried || isFallen ? 0.34 : 0.12;
  rig.leftBrow.position.y = THREE.MathUtils.damp(rig.leftBrow.position.y, 0.328 + browRaise, 10, dt);
  rig.rightBrow.position.y = THREE.MathUtils.damp(rig.rightBrow.position.y, 0.308 + browRaise, 10, dt);
  rig.leftBrow.rotation.z = THREE.MathUtils.damp(rig.leftBrow.rotation.z, browTargetTilt, 12, dt);
  rig.rightBrow.rotation.z = THREE.MathUtils.damp(rig.rightBrow.rotation.z, -browTargetTilt - (isAngry || isPush || isSad || isWorried || isFallen ? 0 : 0.06), 12, dt);

  rig.dogLeftBrow.position.y = THREE.MathUtils.damp(rig.dogLeftBrow.position.y, 0.32 + browRaise, 10, dt);
  rig.dogRightBrow.position.y = THREE.MathUtils.damp(rig.dogRightBrow.position.y, 0.305 + browRaise, 10, dt);
  rig.dogLeftBrow.rotation.z = THREE.MathUtils.damp(rig.dogLeftBrow.rotation.z, browTargetTilt, 12, dt);
  rig.dogRightBrow.rotation.z = THREE.MathUtils.damp(rig.dogRightBrow.rotation.z, -browTargetTilt - (isAngry || isSad || isWorried ? 0 : 0.04), 12, dt);

  rig.sheepLeftBrow.position.y = THREE.MathUtils.damp(rig.sheepLeftBrow.position.y, 0.305 + browRaise, 10, dt);
  rig.sheepRightBrow.position.y = THREE.MathUtils.damp(rig.sheepRightBrow.position.y, 0.295 + browRaise, 10, dt);
  rig.sheepLeftBrow.rotation.z = THREE.MathUtils.damp(rig.sheepLeftBrow.rotation.z, browTargetTilt, 12, dt);
  rig.sheepRightBrow.rotation.z = THREE.MathUtils.damp(rig.sheepRightBrow.rotation.z, -browTargetTilt - (isAngry || isSad || isWorried ? 0 : 0.04), 12, dt);

  rig.lumiLeftBrow.position.y = THREE.MathUtils.damp(rig.lumiLeftBrow.position.y, 0.225 + browRaise * 0.7, 10, dt);
  rig.lumiRightBrow.position.y = THREE.MathUtils.damp(rig.lumiRightBrow.position.y, 0.215 + browRaise * 0.7, 10, dt);
  rig.lumiLeftBrow.rotation.z = THREE.MathUtils.damp(rig.lumiLeftBrow.rotation.z, browTargetTilt, 12, dt);
  rig.lumiRightBrow.rotation.z = THREE.MathUtils.damp(rig.lumiRightBrow.rotation.z, -browTargetTilt - (isAngry || isSad || isWorried ? 0 : 0.02), 12, dt);

  // Parrot lower beak chatter on excitement/eat/running
  const chirpAmount =
    state.reactionTimer > 0 &&
    (state.reaction === 'eat' ||
      state.reaction === 'happy' ||
      state.reaction === 'excited' ||
      state.reaction === 'emote' ||
      state.reaction === 'arm_cheer')
      ? Math.max(0, Math.sin(elapsed * 18)) * 0.28
      : isRunning
      ? 0.06 + Math.max(0, Math.sin(elapsed * 14)) * 0.08
      : Math.max(0, Math.sin(elapsed * 2.5) - 0.85) * 0.35;
  rig.lumiLowerBeak.rotation.x = THREE.MathUtils.damp(rig.lumiLowerBeak.rotation.x, chirpAmount, 16, dt);

  // Crest plume / Ears motion (smoothly damped!)
  if (!isFurQuad) {
    const crestTargetX = isSad || isWorried
      ? 0.16
      : isRunning
      ? -0.35 + Math.sin(elapsed * 16) * 0.08 * motionScale
      : state.isJumping
      ? -0.22
      : state.speed > 0.04
      ? -0.08 + Math.sin(elapsed * 9.8) * 0.06 * motionScale
      : Math.sin(elapsed * 2.4) * 0.05 * motionScale;
    rig.lumiCrestRig.rotation.x = THREE.MathUtils.damp(rig.lumiCrestRig.rotation.x, crestTargetX, 12, dt);
  } else {
    const jumpEarBoost = state.isJumping ? THREE.MathUtils.clamp(-velY * 0.045, -0.32, 0.32) : 0;
    const emoteEarFlutter = isEmoting || isArmCheer ? Math.sin(elapsed * 16) * 0.24 * motionScale : 0;
    const sadEarDroop = isSad ? -0.34 : isWorried ? -0.2 : isAngry ? -0.14 : 0;
    const earTargetZ =
      Math.sin(elapsed * 3.4) * 0.08 * motionScale + state.speed * 0.14 + jumpEarBoost + emoteEarFlutter + sadEarDroop;
    rig.leftEar.rotation.z = THREE.MathUtils.damp(rig.leftEar.rotation.z, earTargetZ, 12, dt);
    rig.rightEar.rotation.z = THREE.MathUtils.damp(rig.rightEar.rotation.z, -earTargetZ, 12, dt);

    const dogEarBounce =
      (isRunning ? 0.28 + Math.sin(elapsed * 19.5) * 0.16 : state.speed * 0.18) * motionScale +
      Math.abs(jumpEarBoost) * 0.7 +
      Math.abs(emoteEarFlutter) * 0.5;
    rig.dogLeftEar.rotation.z = THREE.MathUtils.damp(rig.dogLeftEar.rotation.z, -dogEarBounce, 14, dt);
    rig.dogRightEar.rotation.z = THREE.MathUtils.damp(rig.dogRightEar.rotation.z, dogEarBounce, 14, dt);
    rig.dogLeftEar.rotation.x = THREE.MathUtils.damp(
      rig.dogLeftEar.rotation.x,
      isRunning ? -0.38 : state.speed * -0.15,
      12,
      dt
    );
    rig.dogRightEar.rotation.x = rig.dogLeftEar.rotation.x;

    rig.sheepLeftEar.rotation.z = THREE.MathUtils.damp(rig.sheepLeftEar.rotation.z, -dogEarBounce * 0.65 + sadEarDroop * 0.5, 14, dt);
    rig.sheepRightEar.rotation.z = THREE.MathUtils.damp(rig.sheepRightEar.rotation.z, dogEarBounce * 0.65 - sadEarDroop * 0.5, 14, dt);
  }

  // Tail dynamics (damped cleanly)
  const tailSpeed = isRunning
    ? 14
    : (rig.isDog || rig.isSheep ? 7.5 : 4.2) + state.speed * 5 + (state.isJumping ? 5 : 0) + (isEmoting || isArmCheer ? 9 : 0);
  const tailAmp = rig.isDog || rig.isSheep ? (isEmoting || isArmCheer ? 0.42 : 0.32) : isRunning ? 0.16 : 0.22;
  const targetTailY = (rig.isNeko ? 0.46 : 0) + Math.sin(elapsed * tailSpeed) * tailAmp * motionScale;
  rig.tailGroup.rotation.y = THREE.MathUtils.damp(rig.tailGroup.rotation.y, targetTailY, 14, dt);
  rig.tailSeg2.rotation.y = THREE.MathUtils.damp(
    rig.tailSeg2.rotation.y,
    Math.sin(elapsed * tailSpeed - 0.9) * 0.2 * motionScale,
    14,
    dt
  );
  rig.tailGroup.rotation.x = THREE.MathUtils.damp(
    rig.tailGroup.rotation.x,
    state.isJumping
      ? THREE.MathUtils.clamp(velY * 0.05, -0.35, 0.45)
      : isRunning
      ? 0.52
      : state.speed > 0.04
      ? 0.15
      : 0,
    10,
    dt
  );
  rig.tailLantern.rotation.y = elapsed * (isEmoting ? 9.0 : 3.2);

  // =========================================================
  // SILKY-SMOOTH TARGET COMPUTATION (ZERO SINGLE-FRAME SNAPS!)
  // =========================================================
  const walkAmt = state.speed;
  const baseHeadY = rig.isSheep ? 1.5 : rig.isDog ? 1.52 : rig.isNeko ? 1.56 : 1.18;
  const baseHeadZ = isFurQuad ? 0.05 : 0.04;
  const baseFootY = isFurQuad ? 0.17 : 0.25;
  const baseFootZ = isFurQuad ? 0.06 : 0.04;
  const baseFootX = rig.isDog || rig.isSheep ? 0.28 : rig.isNeko ? 0.3 : 0.16;
  const hopScale = state.boundedHop ? 0.28 : 1.0;

  let targetBodyY = 0;
  let targetBodyRx = 0;
  let targetBodyRz = 0;
  let targetBodyRy = 0.14 + Math.sin(elapsed * 0.9) * 0.04 * motionScale;
  let spinSpeedY = 0;

  let targetHeadY = baseHeadY;
  let targetHeadZ = baseHeadZ;
  let targetHeadRx = -0.02;
  let targetHeadRy = 0;
  let targetHeadRz = 0;

  let targetLArmRx = 0;
  let targetLArmRy = 0;
  let targetLArmRz = isFurQuad ? -0.44 : -0.08;
  let targetRArmRx = 0;
  let targetRArmRy = 0;
  let targetRArmRz = isFurQuad ? 0.44 : 0.08;

  let targetLFootX = -baseFootX;
  let targetLFootY = baseFootY;
  let targetLFootZ = baseFootZ;
  let targetLFootRx = 0;
  let targetLFootRy = 0;
  let targetLFootRz = 0;
  let targetRFootX = baseFootX;
  let targetRFootY = baseFootY;
  let targetRFootZ = baseFootZ;
  let targetRFootRx = 0;
  let targetRFootRy = 0;
  let targetRFootRz = 0;

  if (state.isClimbing) {
    // === LADDER CLIMBING POSE (alternating hands & feet up rungs) ===
    const climbCycle = elapsed * 13.5;
    const reach = Math.sin(climbCycle);
    const step = Math.cos(climbCycle);
    targetBodyRx = 0.1;
    targetBodyRy = 0;
    targetHeadRx = -0.28;
    targetLArmRx = -1.65 + reach * 0.62 * motionScale;
    targetRArmRx = -1.65 - reach * 0.62 * motionScale;
    targetLArmRz = -0.25;
    targetRArmRz = 0.25;
    targetLFootY = baseFootY + Math.max(0, step) * 0.17 * motionScale;
    targetRFootY = baseFootY + Math.max(0, -step) * 0.17 * motionScale;
    targetLFootRx = -reach * 0.45;
    targetRFootRx = reach * 0.45;
  } else if (state.isJumping) {
    const flapWave = Math.sin(elapsed * 22) * 0.48 * motionScale;
    const armTargetZ = isFurQuad
      ? isEmoting
        ? -1.65 + Math.sin(elapsed * 16) * 0.35
        : -1.35
      : -1.15 + flapWave;

    targetLArmRz = armTargetZ;
    targetRArmRz = -armTargetZ;
    targetLArmRx = isEmoting ? -0.55 + Math.cos(elapsed * 14) * 0.35 : -0.25;
    targetRArmRx = isEmoting ? -0.55 - Math.cos(elapsed * 14) * 0.35 : -0.25;

    if (isFurQuad) {
      targetLFootY = 0.26 + (isEmoting ? Math.max(0, Math.sin(elapsed * 16)) * 0.12 : 0);
      targetRFootY = 0.3 + (isEmoting ? Math.max(0, -Math.sin(elapsed * 16)) * 0.12 : 0);
      targetLFootRx = isEmoting ? Math.sin(elapsed * 16) * 0.65 : 0.45;
      targetRFootRx = isEmoting ? -Math.sin(elapsed * 16) * 0.65 : -0.25;
    } else {
      targetLFootY = baseFootY + 0.05 + (isEmoting ? Math.max(0, Math.sin(elapsed * 16)) * 0.1 : 0);
      targetRFootY = baseFootY + 0.07 + (isEmoting ? Math.max(0, -Math.sin(elapsed * 16)) * 0.1 : 0);
      targetLFootRx = isEmoting ? Math.sin(elapsed * 16) * 0.6 : 0.55;
      targetRFootRx = isEmoting ? -Math.sin(elapsed * 16) * 0.6 : 0.35;
    }

    targetHeadRx = -0.1;
    targetBodyRx = THREE.MathUtils.clamp(-velY * 0.025, -0.16, 0.22);
    if (isEmoting && walkAmt <= 0.04) {
      spinSpeedY = 9.5 * motionScale;
    } else {
      targetBodyRy = 0;
    }
  } else if (walkAmt > 0.04 && isRunning) {
    // === DISTINCT FLUID SPRINT ANIMATION ===
    const sprintStride = elapsed * 18.5;
    const sprintCycle = Math.sin(sprintStride);
    const sprintOpp = Math.cos(sprintStride);

    targetBodyRx = 0.44;
    targetBodyY = Math.abs(sprintCycle) * 0.14 * motionScale;
    targetBodyRz = sprintCycle * 0.085 * motionScale;
    targetBodyRy = 0;

    targetHeadRx = -0.32 + Math.sin(sprintStride * 2) * 0.04 * motionScale;
    targetHeadY = baseHeadY - 0.02;
    targetHeadZ = baseHeadZ + 0.06;
    targetHeadRz = -sprintCycle * 0.055 * motionScale;

    if (isFurQuad) {
      const quadSwing = sprintCycle * 0.88;
      targetLFootZ = baseFootZ + quadSwing * 0.42;
      targetRFootZ = baseFootZ - quadSwing * 0.42;
      targetLFootY = baseFootY + Math.max(0, sprintOpp) * 0.2;
      targetRFootY = baseFootY + Math.max(0, -sprintOpp) * 0.2;
      targetLFootRx = -quadSwing * 0.52;
      targetRFootRx = quadSwing * 0.52;

      targetLArmRx = -quadSwing * 1.18;
      targetRArmRx = quadSwing * 1.18;
      targetLArmRz = -0.55;
      targetRArmRz = 0.55;
    } else {
      const legSwing = sprintCycle * 0.92 * motionScale;
      targetLFootRx = -legSwing;
      targetRFootRx = legSwing;
      targetLFootY = baseFootY + Math.max(0, sprintOpp) * 0.11 * motionScale;
      targetRFootY = baseFootY + Math.max(0, -sprintOpp) * 0.11 * motionScale;

      const wingPump = Math.sin(sprintStride * 0.5) * 0.34 * motionScale;
      targetLArmRz = -1.06 + wingPump;
      targetRArmRz = 1.06 - wingPump;
      targetLArmRx = -0.22 + sprintCycle * 0.22;
      targetRArmRx = -0.22 - sprintCycle * 0.22;
    }
  } else if (walkAmt > 0.04) {
    // === DISTINCT UPRIGHT FLUID WALK ANIMATION ===
    const stride = elapsed * 10.0;
    const cycle = Math.sin(stride);
    const opp = Math.cos(stride);

    targetBodyRx = 0.08 * walkAmt;
    targetBodyY = Math.abs(cycle) * 0.065 * walkAmt * motionScale;
    targetBodyRz = cycle * 0.05 * walkAmt * motionScale;
    targetBodyRy = 0;

    if (isFurQuad) {
      const swing = cycle * 0.54 * walkAmt;
      targetLFootZ = baseFootZ + swing * 0.3;
      targetRFootZ = baseFootZ - swing * 0.3;
      targetLFootY = baseFootY + Math.max(0, opp) * 0.12 * walkAmt;
      targetRFootY = baseFootY + Math.max(0, -opp) * 0.12 * walkAmt;
      targetLFootRx = -swing * 0.34;
      targetRFootRx = swing * 0.34;
      targetLArmRx = -swing * 0.92;
      targetRArmRx = swing * 0.92;
      targetLArmRz = -0.42;
      targetRArmRz = 0.42;
    } else {
      const headBob = Math.sin(stride * 2);
      targetHeadZ = baseHeadZ + Math.max(0, headBob) * 0.055 * walkAmt * motionScale;
      targetHeadY = baseHeadY - Math.max(0, -headBob) * 0.015;
      targetHeadRx = headBob * 0.09 * walkAmt * motionScale;
      targetHeadRz = cycle * 0.04 * walkAmt * motionScale;

      const legSwing = cycle * 0.48 * walkAmt * motionScale;
      targetLFootRx = -legSwing;
      targetRFootRx = legSwing;
      targetLFootY = baseFootY + Math.max(0, opp) * 0.06 * walkAmt * motionScale;
      targetRFootY = baseFootY + Math.max(0, -opp) * 0.06 * walkAmt * motionScale;

      targetLArmRz = -0.1 + cycle * 0.06;
      targetRArmRz = 0.1 - cycle * 0.06;
      targetLArmRx = 0.06 - cycle * 0.12;
      targetRArmRx = 0.06 + cycle * 0.12;
    }
  } else {
    // === IDLE CHARISMATIC STANCE ===
    targetRFootZ = baseFootZ + (isFurQuad ? 0.05 : 0.02);
    targetHeadRz = 0.07 + Math.sin(elapsed * 1.9) * 0.042 * motionScale;
    targetHeadRy = state.reactionTimer <= 0 ? -0.06 + Math.sin(elapsed * 1.1) * 0.07 * motionScale : 0;

    if (isFurQuad) {
      targetLArmRx = 0.08 + Math.sin(elapsed * 2.2) * 0.05;
      targetRArmRx = -0.16 - Math.sin(elapsed * 2.2) * 0.05;
    } else {
      targetLArmRx = Math.sin(elapsed * 2.2) * 0.04;
      targetRArmRx = Math.sin(elapsed * 2.2) * 0.04;
    }
  }

  // Smoothly layered Reactions & Expressive Multi-Joint Emote Choreography!
  const isStandingStill = walkAmt <= 0.04;
  if (state.reactionTimer > 0 && !state.isJumping) {
    if (state.reaction === 'emote') {
      // ✨ Giro Estelar: Wide soaring arm sweeps + joyful star-spin + alternating bicycle foot kicks!
      const sw = Math.sin(elapsed * 11.5);
      const cw = Math.cos(elapsed * 11.5);
      if (isStandingStill) spinSpeedY = 6.8 * motionScale;
      targetBodyY += Math.abs(sw) * 0.28 * hopScale * motionScale;
      targetBodyRz = sw * 0.14 * motionScale;
      targetBodyRx = -0.08 * motionScale;
      targetHeadRz = -sw * 0.12 * motionScale;
      targetHeadRx = -0.1 * motionScale;

      targetLArmRz = -1.68 + sw * 0.56 * motionScale;
      targetRArmRz = 1.68 - sw * 0.56 * motionScale;
      targetLArmRx = -0.58 + cw * 0.46 * motionScale;
      targetRArmRx = -0.58 - cw * 0.46 * motionScale;
      targetLArmRy = cw * 0.36 * motionScale;
      targetRArmRy = -cw * 0.36 * motionScale;

      if (isStandingStill) {
        const kick = Math.sin(elapsed * 12.5);
        targetLFootY = baseFootY + Math.max(0, kick) * 0.24 * motionScale;
        targetRFootY = baseFootY + Math.max(0, -kick) * 0.24 * motionScale;
        targetLFootZ = baseFootZ + kick * 0.18 * motionScale;
        targetRFootZ = baseFootZ - kick * 0.18 * motionScale;
        targetLFootRx = -kick * 0.78 * motionScale;
        targetRFootRx = kick * 0.78 * motionScale;
        targetLFootRz = 0.16 * Math.max(0, kick) * motionScale;
        targetRFootRz = -0.16 * Math.max(0, -kick) * motionScale;
      }
    } else if (state.reaction === 'emote67') {
      // 🙌 Baile 6-7: Rhythmic seesaw arm pumps + shoulder groove + alternating high knee-steps & toe taps!
      const seesaw = Math.sin(elapsed * 9.8);
      const groove = Math.cos(elapsed * 9.8);
      targetLArmRx = -1.35 - seesaw * 0.88 * motionScale;
      targetRArmRx = -1.35 + seesaw * 0.88 * motionScale;
      targetLArmRz = -0.68 - Math.abs(seesaw) * 0.32 * motionScale;
      targetRArmRz = 0.68 + Math.abs(seesaw) * 0.32 * motionScale;
      targetLArmRy = groove * 0.28 * motionScale;
      targetRArmRy = groove * 0.28 * motionScale;

      targetBodyY += Math.abs(seesaw) * 0.18 * hopScale * motionScale;
      targetBodyRz = seesaw * 0.12 * motionScale;
      targetBodyRy = groove * 0.22 * motionScale;
      targetHeadRz = -seesaw * 0.14 * motionScale;
      targetHeadRx = Math.abs(seesaw) * 0.11 * motionScale;

      if (isStandingStill) {
        targetLFootY = baseFootY + Math.max(0, seesaw) * 0.22 * motionScale;
        targetRFootY = baseFootY + Math.max(0, -seesaw) * 0.22 * motionScale;
        targetLFootZ = baseFootZ + seesaw * 0.16 * motionScale;
        targetRFootZ = baseFootZ - seesaw * 0.16 * motionScale;
        targetLFootRx = -seesaw * 0.64 * motionScale;
        targetRFootRx = seesaw * 0.64 * motionScale;
        targetLFootX = -baseFootX - Math.max(0, seesaw) * 0.08 * motionScale;
        targetRFootX = baseFootX + Math.max(0, -seesaw) * 0.08 * motionScale;
        targetLFootRz = groove * 0.16 * motionScale;
        targetRFootRz = groove * 0.16 * motionScale;
      }
    } else if (state.reaction === 'dance') {
      // 🕺 Baile Fiesta: Full disco/salsa groove with sweeping alternating arms, hip sway, & shuffle footwork!
      const beat = elapsed * 8.6;
      const s1 = Math.sin(beat);
      const c1 = Math.cos(beat);
      const s2 = Math.sin(beat * 2);
      if (isStandingStill) spinSpeedY = 3.6 * motionScale;
      targetBodyY += Math.abs(s2) * 0.2 * hopScale * motionScale;
      targetBodyRz = s1 * 0.17 * motionScale;
      targetBodyRx = c1 * 0.09 * motionScale;
      targetHeadRz = -s1 * 0.14 * motionScale;
      targetHeadRy = c1 * 0.22 * motionScale;

      targetLArmRz = -1.22 + s1 * 0.96 * motionScale;
      targetRArmRz = 1.22 + s1 * 0.96 * motionScale;
      targetLArmRx = -0.68 - c1 * 0.72 * motionScale;
      targetRArmRx = -0.68 + c1 * 0.72 * motionScale;
      targetLArmRy = c1 * 0.45 * motionScale;
      targetRArmRy = -c1 * 0.45 * motionScale;

      if (isStandingStill) {
        targetLFootY = baseFootY + Math.max(0, s1) * 0.24 * motionScale;
        targetRFootY = baseFootY + Math.max(0, -s1) * 0.24 * motionScale;
        targetLFootZ = baseFootZ + c1 * 0.22 * motionScale;
        targetRFootZ = baseFootZ - c1 * 0.22 * motionScale;
        targetLFootX = -baseFootX - Math.abs(c1) * 0.09 * motionScale;
        targetRFootX = baseFootX + Math.abs(c1) * 0.09 * motionScale;
        targetLFootRx = -s1 * 0.72 * motionScale;
        targetRFootRx = s1 * 0.72 * motionScale;
        targetLFootRy = s1 * 0.28 * motionScale;
        targetRFootRy = -s1 * 0.28 * motionScale;
      }
    } else if (state.reaction === 'happy' || state.reaction === 'excited') {
      // 💖 Súper Feliz: Joyful overhead wave-clap + bouncy happy foot-patter!
      const beat = elapsed * 11.8;
      const hs = Math.sin(beat);
      const hc = Math.cos(beat);
      targetBodyY += Math.abs(hs) * 0.24 * hopScale * motionScale;
      targetBodyRz = hc * 0.1 * motionScale;
      targetHeadRz = -hc * 0.12 * motionScale;
      targetHeadRx = -0.08 + Math.abs(hs) * 0.08 * motionScale;

      targetLArmRz = -1.48 - hs * 0.64 * motionScale;
      targetRArmRz = 1.48 + hs * 0.64 * motionScale;
      targetLArmRx = -0.62 + hc * 0.48 * motionScale;
      targetRArmRx = -0.62 + hc * 0.48 * motionScale;
      targetLArmRy = 0.34 * hc * motionScale;
      targetRArmRy = -0.34 * hc * motionScale;

      if (isStandingStill) {
        targetLFootY = baseFootY + Math.max(0, hs) * 0.2 * motionScale;
        targetRFootY = baseFootY + Math.max(0, -hs) * 0.2 * motionScale;
        targetLFootZ = baseFootZ + hs * 0.14 * motionScale;
        targetRFootZ = baseFootZ - hs * 0.14 * motionScale;
        targetLFootRx = -hs * 0.58 * motionScale;
        targetRFootRx = hs * 0.58 * motionScale;
        targetLFootRz = 0.14 * hs * motionScale;
        targetRFootRz = 0.14 * hs * motionScale;
      }
    } else if (state.reaction === 'arm_cheer') {
      const fistPump = Math.sin(elapsed * 12.5) * 0.26 * motionScale;
      const stepWave = Math.sin(elapsed * 8.4);
      targetBodyY += Math.abs(stepWave) * 0.2 * hopScale * motionScale;
      targetBodyRy = -0.22 + Math.sin(elapsed * 4.5) * 0.18 * motionScale;
      targetBodyRz = 0.095 * motionScale;
      targetBodyRx = -0.06 * motionScale;
      targetRArmRz = 2.52 + fistPump;
      targetRArmRx = -0.24 + Math.cos(elapsed * 12.5) * 0.2 * motionScale;
      targetLArmRz = (isFurQuad ? -0.82 : -0.64) - Math.abs(stepWave) * 0.34 * motionScale;
      targetLArmRx = -0.35 + stepWave * 0.35 * motionScale;
      targetHeadRz = -0.14 * motionScale;
      targetHeadRx = -0.08 * motionScale;
      if (isStandingStill) {
        targetLFootY = baseFootY + Math.max(0, stepWave) * 0.18 * motionScale;
        targetRFootY = baseFootY + Math.max(0, -stepWave) * 0.16 * motionScale;
        targetLFootRx = -stepWave * 0.48 * motionScale;
        targetRFootRx = stepWave * 0.42 * motionScale;
      }
    } else if (state.reaction === 'admire') {
      const tw = Math.sin(elapsed * 5.2);
      if (isStandingStill) spinSpeedY = 1.65 * motionScale;
      targetBodyY += Math.abs(tw) * 0.08 * motionScale;
      targetLArmRz = -0.58 - tw * 0.22 * motionScale;
      targetRArmRz = 1.05 + tw * 0.26 * motionScale;
      targetLArmRx = -0.22;
      targetRArmRx = -0.38;
      targetHeadRz = 0.1 + Math.sin(elapsed * 3) * 0.07 * motionScale;
      if (isStandingStill) {
        targetLFootY = baseFootY + Math.max(0, tw) * 0.1 * motionScale;
        targetRFootY = baseFootY + Math.max(0, -tw) * 0.1 * motionScale;
        targetLFootRx = -tw * 0.28 * motionScale;
        targetRFootRx = tw * 0.28 * motionScale;
      }
    } else if (state.reaction === 'eat') {
      targetHeadRx = Math.sin(elapsed * 16) * 0.18 * motionScale;
      targetLArmRx = -0.45 + Math.sin(elapsed * 12) * 0.18 * motionScale;
      targetRArmRx = -0.45 + Math.cos(elapsed * 12) * 0.18 * motionScale;
    } else if (state.reaction === 'thinking') {
      targetHeadRz = 0.22;
      targetRArmRz = 0.95;
      targetRArmRx = -0.4;
    } else if (state.reaction === 'oops') {
      targetHeadRy = Math.sin(elapsed * 13) * 0.26 * motionScale;
      targetLArmRz = -0.95;
      targetRArmRz = 0.95;
    } else if (state.reaction === 'sad') {
      targetHeadRx = 0.25;
      targetHeadRz = 0.09;
      targetBodyRx = 0.08;
      targetLArmRz = isFurQuad ? -0.26 : -0.05;
      targetRArmRz = isFurQuad ? 0.26 : 0.05;
      targetLArmRx = 0.22;
      targetRArmRx = 0.22;
    } else if (state.reaction === 'worried') {
      targetHeadRz = Math.sin(elapsed * 8.5) * 0.11 * motionScale;
      targetHeadRx = 0.07;
      targetLArmRx = -0.68;
      targetRArmRx = -0.68;
      targetLArmRz = -0.26;
      targetRArmRz = 0.26;
    } else if (state.reaction === 'angry') {
      targetHeadRx = 0.15;
      targetBodyRx = 0.08;
      targetLArmRz = -0.58;
      targetRArmRz = 0.58;
      targetLArmRx = -0.54;
      targetRArmRx = -0.54;
    } else if (state.reaction === 'push') {
      // Spliptoon Forward Power-Push Lunge!
      targetBodyRx = 0.36;
      targetBodyRy = -0.18;
      targetHeadRx = -0.12;
      targetLArmRx = -1.18;
      targetRArmRx = -1.48;
      targetLArmRz = -0.32;
      targetRArmRz = 0.24;
      targetLFootZ = baseFootZ - 0.14;
      targetRFootZ = baseFootZ + 0.16;
      targetLFootRx = 0.38;
      targetRFootRx = -0.36;
    } else if (state.reaction === 'fall_front') {
      // Slipped & Fell Face-Down Onto the Floor!
      targetBodyY = isFurQuad ? 0.44 : 0.38;
      targetBodyRx = 1.48;
      targetBodyRz = 0.14;
      targetHeadRx = -0.32;
      targetHeadRz = 0.32;
      targetLArmRz = -1.35;
      targetRArmRz = 1.35;
      targetLArmRx = -0.92;
      targetRArmRx = -0.78;
      targetLFootRx = 0.52;
      targetRFootRx = 0.42;
      targetLFootRz = 0.18;
      targetRFootRz = -0.18;
    } else if (state.reaction === 'fall_back') {
      // Slipped & Fell Flat Onto Back!
      targetBodyY = isFurQuad ? 0.44 : 0.38;
      targetBodyRx = -1.48;
      targetBodyRz = -0.12;
      targetHeadRx = 0.24;
      targetHeadRz = -0.26;
      targetLArmRz = -1.45;
      targetRArmRz = 1.45;
      targetLArmRx = 0.32;
      targetRArmRx = 0.26;
      targetLFootRx = -0.45;
      targetRFootRx = -0.35;
      targetLFootRz = 0.22;
      targetRFootRz = -0.22;
    } else if (state.reaction === 'exploded') {
      spinSpeedY = 13.0 * motionScale;
      targetBodyRz = Math.sin(elapsed * 10.5) * 0.58 * motionScale;
      targetBodyRx = Math.cos(elapsed * 9) * 0.48 * motionScale;
      targetBodyY = Math.abs(Math.sin(elapsed * 7.2)) * 0.82 * hopScale * motionScale;
      targetLArmRz = -1.6 + Math.sin(elapsed * 20) * 0.48;
      targetRArmRz = 1.6 - Math.sin(elapsed * 20) * 0.48;
      targetHeadRz = Math.sin(elapsed * 16) * 0.3;
      targetLFootRx = Math.sin(elapsed * 18) * 0.65;
      targetRFootRx = -Math.sin(elapsed * 18) * 0.65;
    } else if (state.reaction === 'shhh') {
      // Iconic Among Us "SHHHH!" Paw-to-Mouth Spotlight Pose
      targetBodyRx = 0.05;
      targetHeadRx = -0.06;
      targetHeadRy = Math.sin(elapsed * 1.8) * 0.06;
      targetRArmRx = -1.78;
      targetRArmRz = -0.58;
      targetRArmRy = 0.35;
      targetLArmRz = -0.24;
      targetLArmRx = 0.14;
    } else if (state.reaction === 'hammer_bonk') {
      // Cartoon Giant Hammer Wind-Up & Smash!
      const p = Math.min(1, Math.max(0, 1 - state.reactionTimer / 0.72));
      if (p < 0.42) {
        const up = p / 0.42;
        targetBodyRx = -0.22 * up;
        targetRArmRx = -2.65 * up;
        targetLArmRx = -1.35 * up;
        targetRArmRz = 0.28;
      } else {
        const smash = Math.min(1, (p - 0.42) / 0.25);
        targetBodyRx = 0.42 * smash;
        targetHeadRx = -0.18 * smash;
        targetRArmRx = -2.65 + 3.45 * smash;
        targetLArmRx = -0.9 + 1.1 * smash;
        targetLFootZ = baseFootZ - 0.14;
        targetRFootZ = baseFootZ + 0.16;
      }
    } else if (state.reaction === 'crying_down') {
      // Censored Cartoon Knockdown: Sitting Low & Sobbing!
      targetBodyY = isFurQuad ? 0.32 : 0.28;
      targetBodyRx = 0.24;
      targetHeadRx = 0.28 + Math.sin(elapsed * 14) * 0.06;
      targetHeadRz = Math.sin(elapsed * 9) * 0.12;
      targetLArmRx = -1.38 + Math.sin(elapsed * 16) * 0.14;
      targetRArmRx = -1.38 - Math.sin(elapsed * 16) * 0.14;
      targetLArmRz = 0.45;
      targetRArmRz = -0.45;
      targetLFootZ = baseFootZ + 0.24;
      targetRFootZ = baseFootZ + 0.24;
      targetLFootRx = -0.68;
      targetRFootRx = -0.68;
    }
  }

  // Optional scripted head-look override (e.g., Park Entrance Cinematic scanning left & right)
  if (state.headLookY !== undefined) {
    targetHeadRy = state.headLookY;
  }
  if (state.headLookX !== undefined) {
    targetHeadRx = state.headLookX;
  }

  // Apply fluid exponential damping to EVERY body part so transitions glide naturally
  const isAnyEmote =
    state.reactionTimer > 0 &&
    (state.reaction === 'emote' ||
      state.reaction === 'emote67' ||
      state.reaction === 'dance' ||
      state.reaction === 'happy' ||
      state.reaction === 'excited' ||
      state.reaction === 'arm_cheer');
  const limbRate = isRunning ? 20 : isAnyEmote ? 16 : 13;
  const poseRate = isAnyEmote ? 14 : 12;

  rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, targetBodyY, 15, dt);
  const prevTilt = (rig.bodyGroup.userData.tiltRx as number | undefined) ?? 0;
  const nextTilt = THREE.MathUtils.damp(prevTilt, targetBodyRx, poseRate, dt);
  rig.bodyGroup.userData.tiltRx = nextTilt;
  rig.bodyGroup.rotation.x = nextTilt + (state.somersaultAngle ?? 0);
  rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, targetBodyRz, poseRate, dt);

  if (spinSpeedY > 0.01) {
    rig.bodyGroup.rotation.y += dt * spinSpeedY;
  } else {
    // Unwrap accumulated spin rotations into [-PI, PI] before damping back to idle/run heading!
    const wrappedY = Math.atan2(Math.sin(rig.bodyGroup.rotation.y), Math.cos(rig.bodyGroup.rotation.y));
    rig.bodyGroup.rotation.y = THREE.MathUtils.damp(wrappedY, targetBodyRy, 9, dt);
  }

  rig.headGroup.position.y = THREE.MathUtils.damp(rig.headGroup.position.y, targetHeadY, 14, dt);
  rig.headGroup.position.z = THREE.MathUtils.damp(rig.headGroup.position.z, targetHeadZ, 14, dt);
  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, targetHeadRx, poseRate, dt);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, targetHeadRy, poseRate, dt);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, targetHeadRz, poseRate, dt);

  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, targetLArmRx, limbRate, dt);
  rig.leftArm.rotation.y = THREE.MathUtils.damp(rig.leftArm.rotation.y, targetLArmRy, limbRate, dt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, targetLArmRz, limbRate, dt);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, targetRArmRx, limbRate, dt);
  rig.rightArm.rotation.y = THREE.MathUtils.damp(rig.rightArm.rotation.y, targetRArmRy, limbRate, dt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, targetRArmRz, limbRate, dt);

  rig.leftFoot.position.x = THREE.MathUtils.damp(rig.leftFoot.position.x, targetLFootX, 14, dt);
  rig.rightFoot.position.x = THREE.MathUtils.damp(rig.rightFoot.position.x, targetRFootX, 14, dt);
  rig.leftFoot.position.y = THREE.MathUtils.damp(rig.leftFoot.position.y, targetLFootY, limbRate, dt);
  rig.rightFoot.position.y = THREE.MathUtils.damp(rig.rightFoot.position.y, targetRFootY, limbRate, dt);
  rig.leftFoot.position.z = THREE.MathUtils.damp(rig.leftFoot.position.z, targetLFootZ, limbRate, dt);
  rig.rightFoot.position.z = THREE.MathUtils.damp(rig.rightFoot.position.z, targetRFootZ, limbRate, dt);
  rig.leftFoot.rotation.x = THREE.MathUtils.damp(rig.leftFoot.rotation.x, targetLFootRx, limbRate, dt);
  rig.rightFoot.rotation.x = THREE.MathUtils.damp(rig.rightFoot.rotation.x, targetRFootRx, limbRate, dt);
  rig.leftFoot.rotation.y = THREE.MathUtils.damp(rig.leftFoot.rotation.y, targetLFootRy, limbRate, dt);
  rig.rightFoot.rotation.y = THREE.MathUtils.damp(rig.rightFoot.rotation.y, targetRFootRy, limbRate, dt);
  rig.leftFoot.rotation.z = THREE.MathUtils.damp(rig.leftFoot.rotation.z, targetLFootRz, limbRate, dt);
  rig.rightFoot.rotation.z = THREE.MathUtils.damp(rig.rightFoot.rotation.z, targetRFootRz, limbRate, dt);
}
