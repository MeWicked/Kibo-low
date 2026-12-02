import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SlidersHorizontal, Sparkles, User } from 'lucide-react';
import {
  applyKiboCustomization,
  createKiboPet,
  KiboRig,
  updateKiboAnimation,
} from '../../three/createKiboPet';
import { PetCustomization, PetReaction } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';

interface StartMenuProps {
  playerName: string;
  onChangeName: (nextName: string) => void;
  onPlay: () => void;
  onOpenOptions: () => void;
}

interface MenuRunnerConfig {
  id: string;
  label: string;
  customization: PetCustomization;
  startX: number;
  laneZ: number;
  speed: number;
  scale: number;
}

interface DustParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const MENU_RUNNERS: MenuRunnerConfig[] = [
  {
    id: 'runner-lumi',
    label: 'Lumi',
    customization: {
      name: 'Lumi',
      species: 'lumi',
      skin: 'parrot',
      hat: 'none',
      glasses: 'none',
      accessory: 'none',
      worldTheme: 'night',
    },
    startX: -8.5,
    laneZ: 0.4,
    speed: 4.1,
    scale: 0.92,
  },
  {
    id: 'runner-neko',
    label: 'Neko',
    customization: {
      name: 'Neko',
      species: 'neko',
      skin: 'sky',
      hat: 'headphones',
      glasses: 'none',
      accessory: 'none',
      worldTheme: 'night',
    },
    startX: -3.2,
    laneZ: -0.65,
    speed: 4.65,
    scale: 0.85,
  },
  {
    id: 'runner-dog',
    label: 'Perrito',
    customization: {
      name: 'Perrito',
      species: 'dog',
      skin: 'coral',
      hat: 'cap',
      glasses: 'none',
      accessory: 'none',
      worldTheme: 'night',
    },
    startX: 1.8,
    laneZ: 0.95,
    speed: 4.35,
    scale: 0.86,
  },
  {
    id: 'runner-sheep',
    label: 'Ovejita',
    customization: {
      name: 'Ovejita',
      species: 'sheep',
      skin: 'lavender',
      hat: 'none',
      glasses: 'star',
      accessory: 'none',
      worldTheme: 'night',
    },
    startX: 6.4,
    laneZ: -0.2,
    speed: 3.85,
    scale: 0.84,
  },
  {
    id: 'runner-gold',
    label: 'Golden',
    customization: {
      name: 'Golden',
      species: 'dog',
      skin: 'golden_dog',
      hat: 'crown',
      glasses: 'none',
      accessory: 'scarf',
      worldTheme: 'night',
    },
    startX: -12.8,
    laneZ: 1.35,
    speed: 4.95,
    scale: 0.88,
  },
];

function createBuildingWindowTexture(accentHex: string, warmHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090e1d';
  ctx.fillRect(0, 0, 128, 256);

  const cols = 6;
  const rows = 14;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const litRoll = Math.sin(r * 13.7 + c * 7.3) * 0.5 + 0.5;
      if (litRoll > 0.34) {
        ctx.fillStyle = litRoll > 0.72 ? accentHex : litRoll > 0.52 ? warmHex : '#e0f2fe';
        ctx.globalAlpha = 0.65 + (litRoll % 0.35);
      } else {
        ctx.fillStyle = '#111a33';
        ctx.globalAlpha = 0.85;
      }
      ctx.fillRect(10 + c * 18, 12 + r * 17, 11, 10);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGlowHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  grad.addColorStop(0.35, 'rgba(251, 191, 36, 0.45)');
  grad.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  playerName,
  onChangeName,
  onPlay,
  onOpenOptions,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [islandHover, setIslandHover] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    let isSoftwareGl = false;
    try {
      const gl = renderer.getContext();
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const unmaskedRenderer = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '')
        : '';
      const rawRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
      const probe = `${unmaskedRenderer} ${rawRenderer}`.toLowerCase();
      isSoftwareGl =
        probe.includes('swiftshader') ||
        probe.includes('llvmpipe') ||
        probe.includes('software') ||
        probe.includes('mesa');
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070d20, 0.019);

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      140
    );
    camera.position.set(0, 3.35, 11.2);
    camera.lookAt(0, 1.85, -4);

    // Deep starry night sky shader dome
    const skyGeo = new THREE.SphereGeometry(95, 24, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x02040e) },
        midColor: { value: new THREE.Color(0x0a1536) },
        horizonColor: { value: new THREE.Color(0x1f2f5c) },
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
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.35, h));
          col = mix(col, topColor, smoothstep(0.3, 0.9, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Crisp Starfield
    const starCount = 340;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 74 + Math.random() * 10;
      starPositions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r + 4;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r - 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.34,
      transparent: true,
      opacity: 0.85,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // Realistic moon + halo
    const glowTex = createGlowHaloTexture();
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 16), moonMat);
    moonMesh.position.set(20, 21, -55);
    scene.add(moonMesh);

    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    moonHalo.position.copy(moonMesh.position);
    moonHalo.scale.set(14, 14, 1);
    scene.add(moonHalo);

    // Three-point + warm city street lighting
    const hemi = new THREE.HemisphereLight(0x60a5fa, 0x0f172a, 0.92);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xcbd5e1, 1.35);
    moonKey.position.set(12, 20, 14);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.set(1024, 1024);
      moonKey.shadow.camera.near = 2;
      moonKey.shadow.camera.far = 48;
      moonKey.shadow.camera.left = -16;
      moonKey.shadow.camera.right = 16;
      moonKey.shadow.camera.top = 12;
      moonKey.shadow.camera.bottom = -8;
    }
    scene.add(moonKey);

    const cityFillLight = new THREE.PointLight(0x38bdf8, 1.9, 32);
    cityFillLight.position.set(-7, 6, 4);
    scene.add(cityFillLight);

    const warmStreetFill = new THREE.PointLight(0xfbbf24, 2.2, 26);
    warmStreetFill.position.set(5, 5.2, 3.5);
    scene.add(warmStreetFill);

    // Wet Asphalt City Street + Sidewalk Curb
    const roadGeo = new THREE.PlaneGeometry(76, 18);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.28,
      metalness: 0.22,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 1.2);
    road.receiveShadow = true;
    scene.add(road);

    // Dashed glowing street lane divider
    const laneMeshes: THREE.Mesh[] = [];
    const laneGeo = new THREE.PlaneGeometry(1.75, 0.16);
    const laneMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 });
    for (let lx = -22; lx <= 22; lx += 3.6) {
      const dash = new THREE.Mesh(laneGeo, laneMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.012, 0.35);
      scene.add(dash);
      laneMeshes.push(dash);
    }

    // Sidewalk Curb behind runners
    const sidewalkGeo = new THREE.BoxGeometry(76, 0.28, 4.5);
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const sidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    sidewalk.position.set(0, 0.1, -4.4);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // Distant Night City Skyline with Illuminated Windows & Glowing Rooftop Strips
    const winTexCyan = createBuildingWindowTexture('#38bdf8', '#fde047');
    const winTexAmber = createBuildingWindowTexture('#fb923c', '#facc15');
    const winTexPink = createBuildingWindowTexture('#f472b6', '#a5f3fc');
    const bldgTextures = [winTexCyan, winTexAmber, winTexPink];

    const cityGroup = new THREE.Group();
    scene.add(cityGroup);

    const bldgConfigs = [
      { x: -24, z: -20, w: 6.2, h: 19, d: 5.5 },
      { x: -17.5, z: -16, w: 5.2, h: 15, d: 4.8 },
      { x: -11.8, z: -22, w: 5.8, h: 24, d: 6 },
      { x: -6.2, z: -15.5, w: 4.6, h: 13.5, d: 4.4 },
      { x: -0.6, z: -23, w: 6.8, h: 26, d: 6.2 },
      { x: 5.6, z: -16.5, w: 4.8, h: 16.5, d: 4.6 },
      { x: 11.4, z: -21, w: 6.0, h: 22, d: 5.6 },
      { x: 17.6, z: -15.5, w: 5.0, h: 14, d: 4.6 },
      { x: 24.2, z: -20, w: 6.4, h: 20, d: 5.8 },
    ];

    const beaconMeshes: THREE.Mesh[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [skyGeo, starGeo, roadGeo, laneGeo, sidewalkGeo];
    const disposableMats: THREE.Material[] = [
      skyMat,
      starMat,
      moonMat,
      roadMat,
      laneMat,
      sidewalkMat,
    ];

    const neonTrimColors = [0x38bdf8, 0xfbbf24, 0xec4899, 0x34d399];
    bldgConfigs.forEach((b, idx) => {
      const tex = bldgTextures[idx % bldgTextures.length];
      const bGeo = new THREE.BoxGeometry(b.w, b.h, b.d);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        map: tex,
        emissive: 0x1e293b,
        emissiveMap: tex,
        emissiveIntensity: 0.92,
        roughness: 0.45,
        metalness: 0.25,
      });
      const building = new THREE.Mesh(bGeo, bMat);
      building.position.set(b.x, b.h * 0.5 - 0.1, b.z);
      cityGroup.add(building);
      disposableGeos.push(bGeo);
      disposableMats.push(bMat);

      // Glowing rooftop accent rim
      const trimGeo = new THREE.BoxGeometry(b.w + 0.14, 0.24, b.d + 0.14);
      const trimMat = new THREE.MeshBasicMaterial({
        color: neonTrimColors[idx % neonTrimColors.length],
      });
      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.set(b.x, b.h - 0.15, b.z);
      cityGroup.add(trim);
      disposableGeos.push(trimGeo);
      disposableMats.push(trimMat);

      // Spire + aviation beacon on taller towers
      if (b.h >= 19) {
        const spireGeo = new THREE.CylinderGeometry(0.05, 0.1, 3.2, 6);
        const spireMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });
        const spire = new THREE.Mesh(spireGeo, spireMat);
        spire.position.set(b.x, b.h + 1.5, b.z);
        cityGroup.add(spire);
        disposableGeos.push(spireGeo);
        disposableMats.push(spireMat);

        const beaconGeo = new THREE.SphereGeometry(0.2, 8, 8);
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.set(b.x, b.h + 3.15, b.z);
        cityGroup.add(beacon);
        beaconMeshes.push(beacon);
        disposableGeos.push(beaconGeo);
        disposableMats.push(beaconMat);
      }
    });

    // Realistic Streetlamps casting pools along sidewalk
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
    const bulbGeo = new THREE.SphereGeometry(0.24, 12, 10);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    disposableGeos.push(poleGeo, bulbGeo);
    disposableMats.push(poleMat, bulbMat);

    [-11, -3.5, 4, 11.5].forEach((lx) => {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(lx, 2.2, -3.0);
      scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.9), poleMat);
      arm.position.set(lx, 4.35, -2.55);
      scene.add(arm);
      disposableGeos.push(arm.geometry);

      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(lx, 4.22, -2.18);
      scene.add(bulb);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfde047,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(lx, 4.22, -2.18);
      halo.scale.set(3.4, 3.4, 1);
      scene.add(halo);
    });

    // Build 5 Interactive 3D Kibo Runners + Generous Click Hitboxes
    const hitTargets: THREE.Object3D[] = [];
    const hitBoxGeo = new THREE.SphereGeometry(1.15, 10, 8);
    const hitBoxMat = new THREE.MeshBasicMaterial({ visible: false });
    disposableGeos.push(hitBoxGeo);
    disposableMats.push(hitBoxMat);

    interface ActiveMenuRunner {
      cfg: MenuRunnerConfig;
      rig: KiboRig;
      x: number;
      z: number;
      fallenTimer: number;
      fallReaction: PetReaction;
      tumbleRot: number;
    }

    const activeRunners: ActiveMenuRunner[] = MENU_RUNNERS.map((cfg) => {
      const rig = createKiboPet(isSoftwareGl);
      applyKiboCustomization(rig, cfg.customization, false);
      rig.root.scale.setScalar(cfg.scale);
      rig.root.position.set(cfg.startX, 0, cfg.laneZ);
      rig.root.rotation.y = Math.PI * 0.45;
      scene.add(rig.root);

      const hitProxy = new THREE.Mesh(hitBoxGeo, hitBoxMat);
      hitProxy.position.set(0, 0.95, 0);
      hitProxy.userData.runnerId = cfg.id;
      rig.root.add(hitProxy);
      hitTargets.push(hitProxy);

      return {
        cfg,
        rig,
        x: cfg.startX,
        z: cfg.laneZ,
        fallenTimer: 0,
        fallReaction: 'fall_front',
        tumbleRot: 0,
      };
    });

    // Ground Dust / Dirt Burst Particles Pool when tapping runners
    const particles: DustParticle[] = [];
    const particleGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const particleColors = [0x94a3b8, 0xcbd5e1, 0xfef08a, 0x38bdf8];
    const particleMats = particleColors.map(
      (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 })
    );
    disposableGeos.push(particleGeo);
    disposableMats.push(...particleMats);

    const spawnGroundParticles = (px: number, pz: number) => {
      for (let i = 0; i < 16; i++) {
        const mat = particleMats[i % particleMats.length].clone();
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.set(
          px + (Math.random() - 0.5) * 0.6,
          0.18 + Math.random() * 0.25,
          pz + (Math.random() - 0.5) * 0.5
        );
        mesh.scale.setScalar(0.75 + Math.random() * 0.95);
        scene.add(mesh);
        const angle = Math.random() * Math.PI * 2;
        const radial = 1.6 + Math.random() * 3.4;
        particles.push({
          mesh,
          vx: Math.cos(angle) * radial + 1.2,
          vy: 2.2 + Math.random() * 3.2,
          vz: Math.sin(angle) * radial * 0.7,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
        });
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const handleCanvasPointerDown = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.runnerId as string | undefined;
        const target = activeRunners.find((r) => r.cfg.id === hitId);
        if (target) {
          soundEngine.playBonkPush(true);
          target.fallenTimer = 1.65;
          target.fallReaction = Math.random() > 0.38 ? 'fall_front' : 'fall_back';
          target.tumbleRot = (Math.random() - 0.5) * 0.65;
          spawnGroundParticles(target.x, target.z);
        }
      }
    };

    canvas.addEventListener('pointerdown', handleCanvasPointerDown);

    const handleResize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // Subtle cinematic camera breathing
      camera.position.x = Math.sin(elapsed * 0.35) * 0.35;
      camera.position.y = 3.35 + Math.cos(elapsed * 0.45) * 0.08;
      camera.lookAt(0, 1.75, -4);

      // Blinking rooftop beacons
      beaconMeshes.forEach((b, i) => {
        const pulse = Math.sin(elapsed * 3.4 + i * 1.4) > 0.15;
        b.visible = pulse;
      });

      // Update 3D runners along city street
      for (const r of activeRunners) {
        if (r.fallenTimer > 0) {
          r.fallenTimer = Math.max(0, r.fallenTimer - dt);
          const skidFactor = r.fallenTimer > 0.9 ? (r.fallenTimer - 0.9) * 1.8 : 0;
          r.x += skidFactor * dt * r.cfg.speed * 0.55;
          const recoverLift = r.fallenTimer < 0.32 ? (0.32 - r.fallenTimer) * 1.2 : 0;
          r.rig.root.position.set(r.x, recoverLift, r.z);
          r.rig.root.rotation.y = Math.PI * 0.45 + r.tumbleRot * Math.min(1, r.fallenTimer);
          updateKiboAnimation(r.rig, elapsed, dt, {
            speed: 0.2,
            isRunning: false,
            isJumping: false,
            jumpY: recoverLift,
            reaction: r.fallReaction,
            reactionTimer: r.fallenTimer,
          });
          if (Math.random() < dt * 10 && r.fallenTimer > 1.05) {
            spawnGroundParticles(r.x, r.z);
          }
        } else {
          r.x += r.cfg.speed * dt;
          if (r.x > 13.5) {
            r.x = -13.5;
          }
          r.rig.root.position.set(r.x, 0, r.z);
          r.rig.root.rotation.y = Math.PI * 0.45;
          updateKiboAnimation(r.rig, elapsed + r.cfg.startX, dt, {
            speed: 1.0,
            isRunning: true,
            isJumping: false,
            jumpY: 0,
            reaction: 'idle',
            reactionTimer: 0,
          });
        }
      }

      // Update asphalt dust/spark particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        p.vy -= 11.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.06, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 6;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = alpha;
        p.mesh.scale.setScalar(0.5 + alpha * 0.75);
        if (p.life >= p.maxLife) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animate);
        }, 16);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
      for (const p of particles) {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      }
      for (const r of activeRunners) {
        r.rig.disposeTextures();
      }
      bldgTextures.forEach((t) => t.dispose());
      glowTex.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none bg-[#040817] flex flex-col justify-between">
      {/* Live 3D Night City & Interactive Falling Runners Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block cursor-pointer"
        aria-label="Ciudad nocturna 3D de Kibo Low con corredores interactivos"
      />

      {/* Top Navigation: Large Prominent Player Name Input */}
      <header className="relative z-20 flex items-center justify-center sm:justify-start px-5 sm:px-8 pt-4 sm:pt-6 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 bg-slate-950/75 border-2 border-cyan-300/75 rounded-2xl px-4 py-2.5 shadow-[0_8px_24px_rgba(2,6,23,0.65)]">
          <User className="w-5 h-5 text-cyan-300 shrink-0" />
          <label htmlFor="kibo-player-name" className="sr-only">
            Tu nombre
          </label>
          <input
            id="kibo-player-name"
            type="text"
            maxLength={16}
            value={playerName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Tu nombre"
            className="w-44 sm:w-56 bg-transparent text-white placeholder:text-sky-200/70 font-black text-base sm:text-lg focus:outline-none"
          />
        </div>
      </header>

      {/* Center Stage: Bold "Kibo Low" Gaming Title + Floating Grass Island JUGAR + Opciones Below */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 pb-24 sm:pb-28 pointer-events-none">
        <h1
          className="font-gaming text-center text-6xl sm:text-8xl font-bold uppercase tracking-wider text-white mb-2 sm:mb-4"
          style={{
            textShadow:
              '0 5px 0 #1e3a8a, 0 10px 24px rgba(56, 189, 248, 0.55), 0 0 42px rgba(14, 165, 233, 0.35)',
          }}
        >
          Kibo Low
        </h1>

        {/* Floating Grassy Island CTA — NO Dark Rectangle Behind JUGAR */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUnlock();
            onPlay();
          }}
          onMouseEnter={() => setIslandHover(true)}
          onMouseLeave={() => setIslandHover(false)}
          className={`pointer-events-auto group relative w-[285px] sm:w-[355px] h-[195px] sm:h-[228px] cursor-pointer focus-visible:outline-none transition-transform duration-200 ease-out will-change-transform ${
            islandHover ? 'scale-105 -translate-y-1.5' : 'scale-100'
          } active:scale-95 active:translate-y-2`}
        >
          <svg
            viewBox="0 0 380 250"
            className="w-full h-full drop-shadow-[0_20px_28px_rgba(2,6,23,0.75)]"
            aria-hidden="true"
          >
            <polygon points="22,126 38,118 46,134 28,140" fill="#78350F" stroke="#1E293B" strokeWidth="3" />
            <polygon points="22,126 38,118 42,124 25,129" fill="#4ADE80" />
            <polygon points="342,116 362,110 368,128 348,134" fill="#64748B" stroke="#1E293B" strokeWidth="3" />
            <polygon points="184,228 198,224 195,242 180,238" fill="#57534E" stroke="#1E293B" strokeWidth="2.5" />

            <path
              d="M54 114 L326 114 L318 144 L294 148 L286 178 L254 182 L242 208 L206 210 L190 226 L166 208 L136 206 L124 180 L92 174 L82 146 L60 140 Z"
              fill="#92400E"
              stroke="#1E293B"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <rect x="108" y="138" width="28" height="22" fill="#78350F" />
            <rect x="218" y="142" width="32" height="24" fill="#78350F" />
            <rect x="162" y="166" width="38" height="26" fill="#64748B" />
            <rect x="148" y="128" width="24" height="16" fill="#B45309" />
            <rect x="254" y="130" width="22" height="22" fill="#57534E" />

            <path
              d="M36 92 L58 76 L92 70 L140 58 L238 58 L288 68 L322 76 L346 94 L344 114 L318 118 L302 130 L276 116 L246 128 L216 116 L188 134 L158 116 L128 128 L98 114 L74 128 L52 114 L34 112 Z"
              fill="#22C55E"
              stroke="#14532D"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M46 92 L68 78 L98 73 L144 62 L236 62 L282 72 L314 78 L334 92 L312 100 L66 100 Z"
              fill="#4ADE80"
            />
            <rect x="66" y="72" width="12" height="10" fill="#86EFAC" />
            <rect x="294" y="74" width="12" height="10" fill="#86EFAC" />
            <circle cx="80" cy="84" r="5" fill="#FDE047" />
            <circle cx="302" cy="85" r="5" fill="#F472B6" />
            <circle cx="112" cy="68" r="4" fill="#FFFFFF" />
            <circle cx="268" cy="68" r="4" fill="#38BDF8" />
            <rect x="64" y="114" width="10" height="24" rx="2" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
            <rect x="306" y="112" width="10" height="28" rx="2" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          </svg>

          {/* Clean floating JUGAR label directly over turf — NO black box */}
          <span
            className="font-gaming absolute inset-0 flex items-center justify-center -translate-y-4 text-white font-bold text-4xl sm:text-5xl tracking-[0.14em]"
            style={{
              textShadow: '0 4px 0 #14532d, 0 8px 14px rgba(15, 23, 42, 0.65)',
            }}
          >
            JUGAR
          </span>
        </button>

        {/* Bold Expressive Opciones Button Positioned BELOW JUGAR */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onOpenOptions();
          }}
          className="pointer-events-auto mt-3 sm:mt-4 inline-flex items-center gap-3 px-7 py-3 rounded-2xl bg-gradient-to-b from-indigo-500 via-blue-600 to-indigo-800 hover:from-indigo-400 hover:to-blue-700 border-2 border-b-[6px] border-cyan-300 text-white font-gaming font-bold text-lg sm:text-xl tracking-wider shadow-[0_12px_28px_rgba(37,99,235,0.55)] cursor-pointer hover:-translate-y-0.5 active:translate-y-[3px] active:border-b-2 transition-all"
        >
          <span className="w-8 h-8 rounded-xl bg-cyan-400/25 border border-cyan-200/70 flex items-center justify-center">
            <SlidersHorizontal className="w-4 h-4 text-cyan-200" />
          </span>
          <span>Opciones</span>
          <Sparkles className="w-4 h-4 text-amber-300" />
        </button>
      </main>

      <div className="h-8" />
    </div>
  );
};
