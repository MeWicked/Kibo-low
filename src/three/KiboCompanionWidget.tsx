import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { PetCustomization, PetReaction } from '../types/game';
import { applyKiboCustomization, createKiboPet, KiboRig, updateKiboAnimation } from './createKiboPet';
import {
  createGlowSpriteTexture,
  createPlazaNormalTexture,
  createPlazaTexture,
  createStoneNormalTexture,
  createStoneTexture,
} from './proceduralTextures';

interface KiboCompanionWidgetProps {
  customization: PetCustomization;
  reaction: PetReaction;
  reactionTrigger?: number;
  calmMotion?: boolean;
  message?: string;
  onTapPet?: () => void;
  size?: 'sm' | 'md' | 'lg';
  astronautSuit?: boolean;
}

export const KiboCompanionWidget: React.FC<KiboCompanionWidgetProps> = ({
  customization,
  reaction,
  reactionTrigger = 0,
  calmMotion = false,
  message,
  onTapPet,
  size = 'md',
  astronautSuit = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<KiboRig | null>(null);
  const spawnBurstRef = useRef<(() => void) | null>(null);
  const onTapPetRef = useRef(onTapPet);
  onTapPetRef.current = onTapPet;

  const padRef = useRef<THREE.Mesh | null>(null);
  const padTrimRef = useRef<THREE.Mesh | null>(null);

  const stateRef = useRef({
    reaction,
    reactionTimer: reaction === 'idle' ? 0 : 2.3,
    calmMotion,
  });

  useEffect(() => {
    stateRef.current.reaction = reaction;
    stateRef.current.reactionTimer = reaction === 'idle' ? 0 : reaction === 'exploded' ? 3.5 : 2.4;
    stateRef.current.calmMotion = calmMotion;
    if (
      (reaction === 'admire' ||
        reaction === 'excited' ||
        reaction === 'dance' ||
        reaction === 'exploded') &&
      spawnBurstRef.current
    ) {
      spawnBurstRef.current();
    }
  }, [reaction, reactionTrigger, calmMotion]);

  useEffect(() => {
    if (rigRef.current) {
      applyKiboCustomization(rigRef.current, customization, astronautSuit);
    }
  }, [customization, astronautSuit]);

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

    const width = container.clientWidth || 220;
    const height = container.clientHeight || 220;

    const scene = new THREE.Scene();
    scene.background = null;

    // Clean hero framing for the sleek parrot & tall hats on pedestal
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 35);
    camera.position.set(0, 1.35, 4.45);
    camera.lookAt(0, 0.98, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();

    // Cinematic 3-point + warm rim lighting & studio softboxes
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.2);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffbeb, 1.95);
    key.position.set(2.9, 5.2, 4.0);
    key.castShadow = !isSoftwareGl;
    const shadowSize = isSoftwareGl ? 512 : size === 'lg' ? 2048 : 1024;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -2.3;
    key.shadow.camera.right = 2.3;
    key.shadow.camera.top = 2.9;
    key.shadow.camera.bottom = -2.3;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 16;
    key.shadow.radius = 3.8;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    // Warm golden rim light outlining fluffy orange fur, ear crystals & tail
    const warmRim = new THREE.DirectionalLight(0xfdba74, 1.45);
    warmRim.position.set(-2.6, 3.8, -3.4);
    scene.add(warmRim);

    // Cool fill light for soft studio contrast
    const coolFill = new THREE.DirectionalLight(0xbae6fd, 0.82);
    coolFill.position.set(-3.2, 2.0, 2.6);
    scene.add(coolFill);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight(0xfffbeb, 2.8, 3.2, 2.0);
      softboxTop.position.set(1.8, 4.2, 3.4);
      softboxTop.lookAt(0, 1.2, 0);
      scene.add(softboxTop);
    }

    // Luxury Collectible Circular Stone & Brushed Gold Pedestal
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const padTex = createPlazaTexture(maxAniso);
    const padNormal = createPlazaNormalTexture(maxAniso);
    const stoneBaseTex = createStoneTexture('#475569', '#1e293b', 3, 1, maxAniso);
    const stoneBaseNorm = createStoneNormalTexture(3, 1, maxAniso);
    const bokehTex = createGlowSpriteTexture();

    const goldTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.92,
      anisotropy: 0.8,
      clearcoat: 0.5,
    });

    const pedestalGroup = new THREE.Group();
    const upperStone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.38, 0.16, 40),
      new THREE.MeshStandardMaterial({
        map: padTex,
        bumpMap: padNormal,
        bumpScale: 0.02,
        color: 0xe2e8f0,
        roughness: 0.48,
        metalness: 0.08,
      })
    );
    upperStone.position.y = -0.08;
    upperStone.receiveShadow = true;
    pedestalGroup.add(upperStone);

    const lowerStone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.44, 1.54, 0.18, 40),
      new THREE.MeshStandardMaterial({
        map: stoneBaseTex,
        bumpMap: stoneBaseNorm,
        bumpScale: 0.025,
        roughness: 0.62,
        metalness: 0.05,
      })
    );
    lowerStone.position.y = -0.24;
    lowerStone.receiveShadow = true;
    pedestalGroup.add(lowerStone);

    const topGoldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.31, 0.048, 12, 40),
      goldTrimMat
    );
    topGoldRing.rotation.x = Math.PI / 2;
    topGoldRing.position.y = 0.0;
    topGoldRing.receiveShadow = true;
    pedestalGroup.add(topGoldRing);

    const baseGoldRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.44, 0.036, 10, 40),
      goldTrimMat
    );
    baseGoldRing.rotation.x = Math.PI / 2;
    baseGoldRing.position.y = -0.15;
    pedestalGroup.add(baseGoldRing);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldTrimMat);
      stud.position.set(Math.cos(a) * 1.39, -0.075, Math.sin(a) * 1.39);
      pedestalGroup.add(stud);
    }

    scene.add(pedestalGroup);
    padRef.current = upperStone;
    padTrimRef.current = topGoldRing;

    const rig = createKiboPet(isSoftwareGl);
    applyKiboCustomization(rig, customization, astronautSuit);
    scene.add(rig.root);
    rigRef.current = rig;

    // Subtle floating golden dust motes for studio depth on large showcase
    let dustPoints: THREE.Points | null = null;
    if (size === 'lg' && !isSoftwareGl) {
      const dustCount = 24;
      const posArr = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        const a = (i / dustCount) * Math.PI * 2;
        const r = 1.2 + (i % 4) * 0.38;
        posArr[i * 3] = Math.cos(a) * r;
        posArr[i * 3 + 1] = 0.25 + ((i * 0.37) % 2.4);
        posArr[i * 3 + 2] = Math.sin(a) * r - 0.3;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      const dustMat = new THREE.PointsMaterial({
        map: bokehTex,
        color: 0xfef08a,
        size: 0.14,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      dustPoints = new THREE.Points(dustGeo, dustMat);
      scene.add(dustPoints);
    }

    // Celebration / explosion sparkles
    const sparkles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    const spGeo = new THREE.OctahedronGeometry(0.11, 0);
    const spColors = [0xfbbf24, 0xf472b6, 0x38bdf8, 0xef4444];
    spawnBurstRef.current = () => {
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(
          spGeo,
          new THREE.MeshStandardMaterial({
            color: spColors[i % spColors.length],
            emissive: spColors[i % spColors.length],
            emissiveIntensity: 0.65,
          })
        );
        const ang = (i / 16) * Math.PI * 2;
        m.position.set(Math.cos(ang) * 0.85, 0.9 + (i % 3) * 0.4, Math.sin(ang) * 0.85);
        scene.add(m);
        sparkles.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(ang) * 1.4, 1.1 + Math.random() * 1.1, Math.sin(ang) * 1.4),
          life: 1.0,
        });
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Finger drag to spin Lumi 360 in dressing room, or tap to trigger reaction
    let manualYaw = 0;
    let dragging = false;
    let moved = 0;
    let lx = 0;
    const el = renderer.domElement;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lx = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      lx = e.clientX;
      moved += Math.abs(dx);
      manualYaw += dx * 0.015;
    };
    const onUp = () => {
      if (dragging && moved < 8) {
        onTapPetRef.current?.();
      }
      dragging = false;
    };

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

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

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      if (stateRef.current.reactionTimer > 0) {
        stateRef.current.reactionTimer = Math.max(0, stateRef.current.reactionTimer - dt);
      }

      const exploding = stateRef.current.reaction === 'exploded';
      pedestalGroup.visible = !exploding;
      rig.contactShadow.visible = !exploding;
      if (dustPoints) {
        dustPoints.rotation.y = elapsed * 0.18;
        dustPoints.position.y = Math.sin(elapsed * 0.9) * 0.08;
      }

      rig.root.rotation.y = exploding
        ? elapsed * 9
        : manualYaw + Math.sin(elapsed * 0.75) * 0.14;
      updateKiboAnimation(rig, elapsed, dt, {
        speed: 0,
        isJumping: false,
        jumpY: 0,
        reaction: stateRef.current.reaction,
        reactionTimer: stateRef.current.reactionTimer,
        calmMotion: stateRef.current.calmMotion,
        boundedHop: true,
      });

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const s = sparkles[i];
        s.life -= dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.y += dt * 6;
        s.mesh.scale.setScalar(Math.max(0.01, s.life));
        if (s.life <= 0) {
          scene.remove(s.mesh);
          sparkles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 220;
      const h = container.clientHeight || 220;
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
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      padTex.dispose();
      padNormal.dispose();
      stoneBaseTex.dispose();
      stoneBaseNorm.dispose();
      bokehTex.dispose();
      rig.disposeTextures();
      renderer.dispose();
      if (el.parentNode === container) {
        container.removeChild(el);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const boxSize =
    size === 'sm'
      ? 'w-28 h-28'
      : size === 'lg'
      ? 'w-56 h-56 sm:w-64 sm:h-64'
      : 'w-40 h-40 sm:w-48 sm:h-48';

  const isExploded = reaction === 'exploded';

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div
        title={`¡Toca o gira a ${customization.name}!`}
        className={`relative ${boxSize} rounded-3xl border-4 border-white shadow-lg bg-gradient-to-b from-sky-100 to-sky-200 cursor-grab active:cursor-grabbing touch-none ${
          isExploded ? 'overflow-visible' : 'overflow-hidden'
        }`}
      >
        {isExploded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[20px] bg-gradient-to-b from-amber-100 to-rose-100 flex flex-col items-center justify-center pointer-events-none"
          >
            <span className="text-3xl animate-pulse">💥</span>
            <span className="text-[11px] font-extrabold text-rose-700 mt-1 px-2 text-center leading-tight">
              ¡Salió volando!
            </span>
          </div>
        )}

        <div
          className={`w-full h-full relative ${
            isExploded
              ? calmMotion
                ? 'z-50 -translate-y-24 scale-105 transition-transform duration-700 pointer-events-none'
                : 'z-50 animate-pet-eject pointer-events-none'
              : ''
          }`}
        >
          <div ref={mountRef} className="w-full h-full" />
        </div>
      </div>
      {message && (
        <div className="max-w-[260px] bg-white border-2 border-sky-200 rounded-2xl px-3.5 py-2 text-center shadow-sm">
          <p className="text-xs sm:text-sm font-bold text-slate-800 leading-snug">{message}</p>
        </div>
      )}
    </div>
  );
};
