import * as THREE from 'three';
import { PetCustomization } from '../types/game';

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = anisotropy;
  return tex;
}

function finalizeDataTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Converts a grayscale height canvas into a seamless tangent-space normal map.
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength = 2.2,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return finalizeDataTex(outCanvas, repeatX, repeatY, anisotropy);
}

// Deterministic hash for smooth procedural scatter
function hash2(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
  grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(0.85, 'rgba(15, 23, 42, 0.08)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlushBumpTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2200; i++) {
    const x = Math.floor(hash2(i * 1.1) * 256);
    const y = Math.floor(hash2(i * 2.3) * 256);
    const shade = 104 + Math.floor(hash2(i * 3.7) * 52);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(215,215,215,0.22)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 256; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 3, 170, y - 3, 256, y);
    ctx.stroke();
  }
  return finalizeDataTex(c, 3, 3, anisotropy);
}

export function createPlushNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    const x = hash2(i * 1.3) * 256;
    const y = hash2(i * 2.7) * 256;
    const r = 1.5 + hash2(i * 4.1) * 2.2;
    const shade = 105 + Math.floor(hash2(i * 5.3) * 50);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return heightCanvasToNormalTexture(c, 1.4, 3, 3, anisotropy);
}

/**
 * High-key fibrous fur texture so material.color tints Lumi's skin brightly
 * while showing fine layered fur hairs and soft undercoat depth.
 */
export function createFurTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // High-key base so custom skin colors remain bright, vibrant, and creamy
  ctx.fillStyle = '#f3f5f8';
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy undercoat variation (tiled seamlessly)
  for (let i = 0; i < 160; i++) {
    const x = hash2(i * 2.1) * 512;
    const y = hash2(i * 4.7) * 512;
    const r = 16 + hash2(i * 6.9) * 34;
    const shade = 212 + Math.floor(hash2(i * 8.3) * 38);
    ctx.fillStyle = `rgba(${shade},${shade},${Math.min(255, shade + 4)},0.28)`;
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        if (x + ox + r < 0 || x + ox - r > 512 || y + oy + r < 0 || y + oy - r > 512) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Multi-layered fine directional fur strands for velvety Pixar plush fur
  ctx.lineCap = 'round';
  for (let i = 0; i < 6400; i++) {
    const x = hash2(i * 1.13) * 512;
    const y = hash2(i * 2.91) * 512;
    const len = 10 + hash2(i * 5.17) * 22;
    const lean = (hash2(i * 7.43) - 0.5) * 9;
    const isHighlight = i % 3 === 0;
    const isDeepTuft = i % 5 === 0;
    const shade = isHighlight
      ? 249 + Math.floor(hash2(i * 9.7) * 6)
      : isDeepTuft
      ? 168 + Math.floor(hash2(i * 11.3) * 26)
      : 198 + Math.floor(hash2(i * 11.3) * 32);
    ctx.strokeStyle = `rgba(${shade},${shade},${Math.min(255, shade + 3)},${isHighlight ? 0.68 : isDeepTuft ? 0.54 : 0.46})`;
    ctx.lineWidth = isHighlight ? 1.4 : 2.2;

    for (const oy of [-512, 0, 512]) {
      if (y + oy + len < 0 || y + oy - 4 > 512) continue;
      ctx.beginPath();
      ctx.moveTo(x, y + oy);
      ctx.quadraticCurveTo(x + lean * 0.5, y + oy + len * 0.55, x + lean, y + oy + len);
      ctx.stroke();
    }
  }

  return finalizeColorTex(c, 3, 3, anisotropy);
}

/**
 * Tangent-space normal map matching layered downward fur tufts so lighting
 * creates soft fluffy micro-highlights across Lumi's coat.
 */
export function createFurNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, 512, 512);

  ctx.lineCap = 'round';
  for (let i = 0; i < 4800; i++) {
    const x = hash2(i * 1.41) * 512;
    const y = hash2(i * 3.17) * 512;
    const len = 10 + hash2(i * 5.83) * 19;
    const lean = (hash2(i * 8.11) - 0.5) * 9;
    const shade = 100 + Math.floor(hash2(i * 9.37) * 150);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 2.0;
    for (const oy of [-512, 0, 512]) {
      if (y + oy + len < 0 || y + oy - 4 > 512) continue;
      ctx.beginPath();
      ctx.moveTo(x, y + oy);
      ctx.quadraticCurveTo(x + lean * 0.4, y + oy + len * 0.5, x + lean, y + oy + len);
      ctx.stroke();
    }
  }
  return heightCanvasToNormalTexture(c, 4.1, 3, 3, anisotropy);
}

export function createBoulderRockTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 512, 512);

  // Mineral strata & chiseled stone facets
  const tones = ['#cbd5e1', '#64748b', '#e2e8f0', '#475569'];
  for (let i = 0; i < 240; i++) {
    const x = hash2(i * 1.7) * 512;
    const y = hash2(i * 3.3) * 512;
    const rx = 14 + hash2(i * 5.1) * 38;
    const ry = 10 + hash2(i * 7.9) * 24;
    ctx.fillStyle = tones[i % tones.length];
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, hash2(i * 9.1) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Craggy rock fissures & crystal mineral flecks
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 45; i++) {
    let x = hash2(i * 11.3) * 512;
    let y = hash2(i * 13.7) * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (hash2(i * 17.1 + s) - 0.5) * 44;
      y += (hash2(i * 19.3 + s) - 0.3) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Soft emerald lichen / moss spots
  for (let i = 0; i < 55; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 222, 128, 0.28)' : 'rgba(34, 197, 94, 0.22)';
    ctx.beginPath();
    ctx.arc(hash2(i * 23.1) * 512, hash2(i * 29.7) * 512, 6 + (i % 10), 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTex(c, 2, 2, anisotropy);
}

export function createBoulderNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 180; i++) {
    const shade = 75 + (i % 140);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.ellipse(
      hash2(i * 2.1) * 256,
      hash2(i * 4.3) * 256,
      8 + (i % 18),
      6 + (i % 12),
      hash2(i * 6.7) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.strokeStyle = '#262626';
  ctx.lineWidth = 3;
  for (let i = 0; i < 32; i++) {
    const x = hash2(i * 9.3) * 256;
    const y = hash2(i * 11.7) * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (hash2(i * 15.1) - 0.5) * 40, y + (hash2(i * 17.9) - 0.3) * 28);
    ctx.stroke();
  }
  return heightCanvasToNormalTexture(c, 3.2, 2, 2, anisotropy);
}

/**
 * Alpha-tested painterly grass tuft texture:
 * Draws lush, softly curving, rounded-tip blades fanning from a clover base
 * (zero spiky triangle silhouette) in neutral-bright sage-white so instanced colors tint vividly.
 */
export function createGrassTuftTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const blades = [
    { x0: 112, w: 18, tipX: 34, tipY: 96, ctrlX: 72, ctrlY: 168, shade: 0.78 },
    { x0: 144, w: 18, tipX: 222, tipY: 98, ctrlX: 184, ctrlY: 168, shade: 0.78 },
    { x0: 118, w: 22, tipX: 62, tipY: 50, ctrlX: 84, ctrlY: 138, shade: 0.88 },
    { x0: 138, w: 22, tipX: 196, tipY: 54, ctrlX: 172, ctrlY: 140, shade: 0.88 },
    { x0: 124, w: 24, tipX: 102, tipY: 28, ctrlX: 106, ctrlY: 126, shade: 0.96 },
    { x0: 132, w: 24, tipX: 158, tipY: 30, ctrlX: 152, ctrlY: 128, shade: 0.96 },
    { x0: 128, w: 24, tipX: 129, tipY: 22, ctrlX: 122, ctrlY: 122, shade: 1.0 },
  ];

  // Draw lush curved ribbon-like grass blades with rounded organic tips
  blades.forEach((b) => {
    const grad = ctx.createLinearGradient(0, 256, 0, b.tipY);
    const baseGray = Math.round(132 * b.shade);
    const midGray = Math.round(215 * b.shade);
    const tipGray = Math.round(252 * b.shade);
    grad.addColorStop(0, `rgb(${Math.round(baseGray * 0.82)}, ${baseGray}, ${Math.round(baseGray * 0.8)})`);
    grad.addColorStop(0.45, `rgb(${Math.round(midGray * 0.92)}, ${midGray}, ${Math.round(midGray * 0.88)})`);
    grad.addColorStop(1, `rgb(${tipGray}, ${tipGray}, ${Math.round(tipGray * 0.94)})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(b.x0 - b.w * 0.55, 256);
    ctx.quadraticCurveTo(b.ctrlX - b.w * 0.35, b.ctrlY, b.tipX - 3, b.tipY + 6);
    ctx.quadraticCurveTo(b.tipX, b.tipY - 5, b.tipX + 5, b.tipY + 5);
    ctx.quadraticCurveTo(b.ctrlX + b.w * 0.35, b.ctrlY + 6, b.x0 + b.w * 0.55, 256);
    ctx.closePath();
    ctx.fill();

    // Soft leaf midrib highlight for lush painted detail
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x0, 252);
    ctx.quadraticCurveTo(b.ctrlX, b.ctrlY + 4, b.tipX + 1, b.tipY + 8);
    ctx.stroke();
  });

  // Soft clover leaves tucked around the tuft base so it blends seamlessly with the ground
  const clovers = [
    { x: 96, y: 238, r: 15 },
    { x: 128, y: 232, r: 17 },
    { x: 160, y: 238, r: 15 },
  ];
  clovers.forEach((cl) => {
    ctx.fillStyle = 'rgb(142, 175, 138)';
    ctx.beginPath();
    ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createGroundTexture(
  theme: PetCustomization['worldTheme'],
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'space') {
    ctx.fillStyle = '#312e81';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 140; i++) {
      const x = hash2(i * 1.7) * 1024;
      const y = hash2(i * 3.1) * 1024;
      const r = 18 + hash2(i * 5.3) * 44;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(129, 140, 248, 0.24)'
          : i % 3 === 1
          ? 'rgba(56, 189, 248, 0.18)'
          : 'rgba(167, 139, 250, 0.2)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 40; i++) {
      const cx = 32 + hash2(i * 7.3) * 960;
      const cy = 32 + hash2(i * 9.7) * 960;
      const cr = 12 + hash2(i * 11.1) * 28;
      ctx.strokeStyle = 'rgba(199, 210, 254, 0.32)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
    for (let i = 0; i < 220; i++) {
      ctx.fillRect(hash2(i * 13.7) * 1020, hash2(i * 17.3) * 1020, 3, 3);
    }
  } else if (theme === 'toybox') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 1024, 1024);
    const colors = ['#fde68a', '#bae6fd', '#fbcfe8', '#bbf7d0'];
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        ctx.fillStyle = colors[(gx + gy) % colors.length];
        ctx.globalAlpha = 0.56;
        ctx.beginPath();
        ctx.roundRect(gx * 128 + 6, gy * 128 + 6, 116, 116, 20);
        ctx.fill();
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(gx * 128 + 14, gy * 128 + 14, 100, 100, 14);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (theme === 'night') {
    // Deep Moonlit Forest Turf & Starry Moss (1024x1024 seamless)
    ctx.fillStyle = '#133a35';
    ctx.fillRect(0, 0, 1024, 1024);

    const nightPatches = ['#14532d', '#1e3a5f', '#0f4c5c', '#166534', '#1e293b'];
    for (let i = 0; i < 220; i++) {
      const x = hash2(i * 1.9) * 1024;
      const y = hash2(i * 3.3) * 1024;
      const r = 20 + hash2(i * 5.7) * 44;
      ctx.fillStyle = nightPatches[i % nightPatches.length];
      ctx.globalAlpha = 0.34;
      for (const ox of [-1024, 0, 1024]) {
        for (const oy of [-1024, 0, 1024]) {
          if (x + ox + r < 0 || x + ox - r > 1024 || y + oy + r < 0 || y + oy - r > 1024) continue;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    const nightBlades = ['#0f5132', '#15803d', '#0d9488', '#1e40af', '#34d399'];
    ctx.lineCap = 'round';
    for (let i = 0; i < 640; i++) {
      const gx = hash2(i * 13.1) * 1024;
      const gy = hash2(i * 17.9) * 1024;
      const lean = (hash2(i * 23.3) - 0.5) * 13;
      const h = 10 + hash2(i * 29.1) * 12;
      ctx.strokeStyle = nightBlades[i % nightBlades.length];
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + lean * 0.4, gy - h * 0.55, gx + lean, gy - h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Moonlit dewdrop & firefly speckles
    for (let i = 0; i < 65; i++) {
      const fx = 16 + hash2(i * 31.7) * 992;
      const fy = 16 + hash2(i * 37.3) * 992;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.55)' : 'rgba(253, 224, 71, 0.45)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Rich Painterly Meadow Turf (1024x1024 seamless)
    ctx.fillStyle = '#53d77c';
    ctx.fillRect(0, 0, 1024, 1024);

    // 1. Soft overlapping meadow & clover patches (drawn wrapped around edges for seamless tiling)
    const patchColors = ['#4ade80', '#34d399', '#86efac', '#22c55e', '#6ee7b7'];
    for (let i = 0; i < 240; i++) {
      const x = hash2(i * 1.9) * 1024;
      const y = hash2(i * 3.3) * 1024;
      const r = 20 + hash2(i * 5.7) * 44;
      ctx.fillStyle = patchColors[i % patchColors.length];
      ctx.globalAlpha = 0.28;
      for (const ox of [-1024, 0, 1024]) {
        for (const oy of [-1024, 0, 1024]) {
          if (x + ox + r < 0 || x + ox - r > 1024 || y + oy + r < 0 || y + oy - r > 1024) continue;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    // 2. Subtle warm soil flecks & mossy clover clusters
    for (let i = 0; i < 280; i++) {
      const cx = hash2(i * 7.1) * 1024;
      const cy = hash2(i * 11.3) * 1024;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(21, 128, 61, 0.24)' : 'rgba(22, 163, 74, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, 3 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Hundreds of curved painterly grass tufts woven across the ground texture
    const bladeCols = ['#15803d', '#16a34a', '#22c55e', '#4ade80', '#bbf7d0'];
    ctx.lineCap = 'round';
    for (let i = 0; i < 720; i++) {
      const gx = hash2(i * 13.1) * 1024;
      const gy = hash2(i * 17.9) * 1024;
      const lean = (hash2(i * 23.3) - 0.5) * 14;
      const h = 10 + hash2(i * 29.1) * 12;
      ctx.strokeStyle = bladeCols[i % bladeCols.length];
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.52;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + lean * 0.4, gy - h * 0.55, gx + lean, gy - h);
      ctx.stroke();

      // Paired curved side blade
      ctx.beginPath();
      ctx.moveTo(gx + 3, gy + 1);
      ctx.quadraticCurveTo(gx + 5 - lean * 0.3, gy - h * 0.45, gx + 6 - lean * 0.7, gy - h * 0.85);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4. Tiny clover & daisy sparkles
    for (let i = 0; i < 44; i++) {
      const fx = 16 + hash2(i * 31.7) * 992;
      const fy = 16 + hash2(i * 37.3) * 992;
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : '#ffffff';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 3 === 0 ? '#f59e0b' : '#facc15';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeColorTex(canvas, 22, 22, anisotropy);
}

export function createGroundBumpTexture(
  theme: PetCustomization['worldTheme'],
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  if (theme === 'toybox') {
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        ctx.fillStyle = '#bcbcbc';
        ctx.beginPath();
        ctx.roundRect(gx * 64 + 4, gy * 64 + 4, 56, 56, 10);
        ctx.fill();
      }
    }
  } else {
    for (let i = 0; i < 950; i++) {
      const x = hash2(i * 2.1) * 512;
      const y = hash2(i * 4.3) * 512;
      const val = 92 + Math.floor(hash2(i * 6.7) * 85);
      ctx.fillStyle = `rgb(${val},${val},${val})`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeDataTex(c, 22, 22, anisotropy);
}

export function createGroundNormalTexture(
  theme: PetCustomization['worldTheme'],
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  if (theme === 'toybox') {
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        ctx.fillStyle = '#cfcfcf';
        ctx.beginPath();
        ctx.roundRect(gx * 64 + 5, gy * 64 + 5, 54, 54, 10);
        ctx.fill();
      }
    }
    return heightCanvasToNormalTexture(c, 2.4, 22, 22, anisotropy);
  }

  for (let i = 0; i < 650; i++) {
    const x = hash2(i * 2.3) * 512;
    const y = hash2(i * 5.1) * 512;
    const r = 3 + hash2(i * 7.7) * 9;
    const shade = 95 + Math.floor(hash2(i * 9.3) * 90);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Directional turf weave strokes
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 500; i++) {
    const gx = hash2(i * 11.7) * 512;
    const gy = hash2(i * 15.3) * 512;
    const shade = 145 + (i % 80);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + (hash2(i * 19.1) - 0.5) * 9, gy - 8);
    ctx.stroke();
  }
  return heightCanvasToNormalTexture(c, 1.9, 22, 22, anisotropy);
}

export function createGroundRoughnessTexture(
  theme: PetCustomization['worldTheme'],
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = theme === 'toybox' ? '#b8b8b8' : '#dcdcdc';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = hash2(i * 3.1) * 256;
    const y = hash2(i * 5.7) * 256;
    const val = theme === 'space' || theme === 'night' ? 165 + (i % 65) : 185 + (i % 55);
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.beginPath();
    ctx.arc(x, y, 4 + (i % 7), 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeDataTex(c, 22, 22, anisotropy);
}

export function createPlazaTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(0, 0, 1024, 1024);

  const cx = 512;
  const cy = 512;

  // Alternating warm sandstone radial ring bands
  const bands = [
    { r: 492, col: '#fde68a' },
    { r: 430, col: '#fef3c7' },
    { r: 350, col: '#fef9c3' },
    { r: 265, col: '#fde68a' },
    { r: 175, col: '#fef9c3' },
  ];
  bands.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.beginPath();
    ctx.arc(cx, cy, b.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Concentric carved borders
  [488, 430, 350, 265, 175].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#f59e0b' : '#eab308';
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Radial tile grout lines
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
    ctx.lineTo(cx + Math.cos(a) * 496, cy + Math.sin(a) * 496);
    ctx.stroke();
  }

  // Decorative sunlit mosaic star ring
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dx = cx + Math.cos(a) * 390;
    const dy = cy + Math.sin(a) * 390;
    ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#38bdf8';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(dx, dy, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fine sandstone mineral grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(180,83,9,0.12)';
    ctx.fillRect(hash2(i * 2.1) * 1024, hash2(i * 4.9) * 1024, 3, 3);
  }
  return finalizeColorTex(c, 1, 1, anisotropy);
}

export function createPlazaNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cfcfcf';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  ctx.strokeStyle = '#555555';
  ctx.lineWidth = 5;
  [244, 215, 175, 132, 88].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.lineWidth = 3;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 55, cy + Math.sin(a) * 55);
    ctx.lineTo(cx + Math.cos(a) * 248, cy + Math.sin(a) * 248);
    ctx.stroke();
  }
  return heightCanvasToNormalTexture(c, 2.0, 1, 1, anisotropy);
}

export function createStoneTexture(
  baseHex = '#cbd5e1',
  mortarHex = '#94a3b8',
  repeatX = 2,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 4;
  const cols = 4;
  const bw = 512 / cols;
  const bh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? bw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + offset + 6;
      const by = r * bh + 6;
      ctx.fillStyle = baseHex;
      ctx.globalAlpha = 0.78 + ((r * 3 + col + 4) % 4) * 0.06;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw - 12, bh - 12, 16);
      ctx.fill();

      // Soft top stone highlight bevel
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(bx + 4, by + 4, bw - 20, bh - 20, 12);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.24)' : 'rgba(15,23,42,0.13)';
    ctx.fillRect(hash2(i * 1.3) * 512, hash2(i * 2.9) * 512, 3, 3);
  }
  return finalizeColorTex(c, repeatX, repeatY, anisotropy);
}

export function createStoneNormalTexture(
  repeatX = 2,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 4;
  const cols = 4;
  const bw = 256 / cols;
  const bh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? bw / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + offset + 3;
      const by = r * bh + 3;
      ctx.fillStyle = '#d4d4d4';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw - 6, bh - 6, 8);
      ctx.fill();
    }
  }
  for (let i = 0; i < 320; i++) {
    const shade = 170 + (i % 65);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(hash2(i * 4.1) * 256, hash2(i * 7.3) * 256, 2, 2);
  }
  return heightCanvasToNormalTexture(c, 2.8, repeatX, repeatY, anisotropy);
}

export function createWoodTexture(
  baseHex = '#b45309',
  grainHex = '#78350f',
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle alternating plank tint
  for (let p = 0; p < 4; p++) {
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, p * 128, 512, 128);
  }

  // Plank seams
  ctx.strokeStyle = grainHex;
  ctx.lineWidth = 5;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Fine wavy wood grain fibers
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.36;
  for (let i = 0; i < 48; i++) {
    const y = (i * 11) % 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + 8, 340, y - 8, 512, y);
    ctx.stroke();
  }
  // Two subtle wood knots
  [
    { x: 140, y: 192 },
    { x: 370, y: 446 },
  ].forEach((k) => {
    for (let r = 6; r <= 18; r += 6) {
      ctx.beginPath();
      ctx.ellipse(k.x, k.y, r * 1.8, r * 0.7, 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  return finalizeColorTex(c, repeatX, repeatY, anisotropy);
}

export function createWoodNormalTexture(
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c4c4c4';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#909090';
  ctx.lineWidth = 2;
  for (let i = 0; i < 32; i++) {
    const y = (i * 8) % 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 4, 170, y - 4, 256, y);
    ctx.stroke();
  }
  return heightCanvasToNormalTexture(c, 2.2, repeatX, repeatY, anisotropy);
}

export function createBarkTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 46; i++) {
    const x = (i / 46) * 512;
    ctx.fillStyle = i % 2 === 0 ? '#5c2808' : '#92400e';
    ctx.fillRect(x, 0, 9, 512);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + 2, (i * 53) % 440, 4, 68);
  }
  // Subtle mossy accents on bark
  ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.arc(hash2(i * 3.7) * 512, hash2(i * 6.1) * 512, 8 + (i % 8), 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, 2, 2, anisotropy);
}

export function createBarkNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * 256;
    ctx.fillStyle = i % 2 === 0 ? '#505050' : '#d0d0d0';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = '#303030';
    ctx.fillRect(x + 1, (i * 37) % 210, 2, 42);
  }
  return heightCanvasToNormalTexture(c, 2.8, 2, 2, anisotropy);
}

export function createFoliageTexture(baseHex: string, lightHex: string, anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 320; i++) {
    const x = hash2(i * 1.9) * 512;
    const y = hash2(i * 3.7) * 512;
    const rot = hash2(i * 5.1) * Math.PI;
    ctx.fillStyle = i % 3 === 0 ? lightHex : i % 3 === 1 ? 'rgba(6, 78, 59, 0.28)' : 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + (i % 6) * 3, 10 + (i % 4) * 2.5, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, 2, 2, anisotropy);
}

export function createFoliageNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = hash2(i * 2.3) * 256;
    const y = hash2(i * 4.7) * 256;
    const shade = 110 + (i % 110);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 9 + (i % 4) * 2, 6 + (i % 3) * 2, hash2(i * 6.3) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return heightCanvasToNormalTexture(c, 2.1, 2, 2, anisotropy);
}

export function createWaterTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, 512, 512);

  // Shimmering aqua caustics
  for (let i = 0; i < 55; i++) {
    const cx = hash2(i * 3.1) * 512;
    const cy = hash2(i * 7.3) * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.72)' : 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 18 + (i % 5) * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeColorTex(c, 2, 2, anisotropy);
}

export function createWaterNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 65; i++) {
    const x = hash2(i * 4.3) * 256;
    const y = hash2(i * 8.1) * 256;
    const shade = 115 + (i % 95);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 10 + (i % 5) * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  return heightCanvasToNormalTexture(c, 1.9, 2, 2, anisotropy);
}

export function createCheckeredTexture(
  colA = '#fb7185',
  colB = '#ffffff',
  squares = 8,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const size = 256 / squares;
  for (let x = 0; x < squares; x++) {
    for (let y = 0; y < squares; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colA : colB;
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  return finalizeColorTex(c, 1, 1, anisotropy);
}

export function createStripedTexture(
  colors: string[],
  stripes = 10,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(i * sw, 0, sw + 1, 256);
  }
  return finalizeColorTex(c, 1, 1, anisotropy);
}

export function createTrampolineTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 512, 512);

  // Woven mesh grid
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.38)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Concentric safety target ring
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 192, 0, Math.PI * 2);
  ctx.stroke();

  // Bright yellow center star
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 96 : 44;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = 256 + Math.cos(a) * r;
    const py = 256 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  return finalizeColorTex(c, 1, 1, anisotropy);
}

export function createPolkaStarTexture(
  bgHex: string,
  dotHex: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = dotHex;
  for (let r = 0; r < 6; r++) {
    for (let col = 0; col < 6; col++) {
      const x = col * 44 + (r % 2) * 22 + 10;
      const y = r * 44 + 14;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTex(c, 1, 1, anisotropy);
}

export function createWatermelonTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 10;
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 40, x - 8, 88, x, 128);
    ctx.stroke();
  }
  return finalizeColorTex(c, 1, 1, anisotropy);
}

/**
 * Rich Pixar-style luminous iris texture (high-key neutral-violet fibers so
 * irisMat.color tints smoothly into deep amethyst purple or emerald green).
 */
export function createIrisTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const cx = 128;
  const cy = 128;

  // Deep limbal outer shading -> bright luminous mid ring
  const rad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 126);
  rad.addColorStop(0, '#ffffff');
  rad.addColorStop(0.32, '#f5f3ff');
  rad.addColorStop(0.72, '#ddd6fe');
  rad.addColorStop(0.92, '#7c3aed');
  rad.addColorStop(1, '#2e1065');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  // Fine radial iris muscle striations
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    const r0 = 28 + hash2(i * 1.9) * 16;
    const r1 = 92 + hash2(i * 3.7) * 26;
    const bright = i % 2 === 0;
    ctx.strokeStyle = bright ? 'rgba(255,255,255,0.42)' : 'rgba(59,7,100,0.28)';
    ctx.lineWidth = bright ? 1.6 : 2.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a + 0.04) * r1, cy + Math.sin(a + 0.04) * r1);
    ctx.stroke();
  }

  // Luminous subsurface bounce crescent at lower half of iris
  const glow = ctx.createRadialGradient(cx, cy + 44, 6, cx, cy + 44, 64);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  glow.addColorStop(0.55, 'rgba(233, 213, 255, 0.35)');
  glow.addColorStop(1, 'rgba(233, 213, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy + 44, 64, 0, Math.PI * 2);
  ctx.fill();

  return finalizeColorTex(c, 1, 1, anisotropy);
}

/**
 * Weathered woven explorer scarf fabric texture (warm deep teal-slate knit with
 * subtle cross-threads, worn edge patina, and stitched accent stripe).
 */
export function createWovenScarfTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f5c63';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle adventurer accent weave bands
  ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
  ctx.fillRect(0, 72, 512, 18);
  ctx.fillRect(0, 418, 512, 18);
  ctx.fillStyle = 'rgba(255, 247, 237, 0.16)';
  ctx.fillRect(0, 96, 512, 8);
  ctx.fillRect(0, 404, 512, 8);

  // Woven herringbone / chunky wool threads
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const alt = ((x / 8 + y / 8) | 0) % 2 === 0;
      const n = hash2(x * 0.37 + y * 0.71);
      ctx.fillStyle = alt
        ? `rgba(20, 184, 166, ${0.18 + n * 0.18})`
        : `rgba(15, 45, 52, ${0.24 + n * 0.2})`;
      ctx.fillRect(x, y, 7, 4);
      ctx.fillStyle = `rgba(254, 243, 199, ${0.06 + n * 0.08})`;
      ctx.fillRect(x + 2, y + 3, 4, 3);
    }
  }

  // Worn, gently weathered fabric fuzz & sun-faded patches
  for (let i = 0; i < 85; i++) {
    const wx = hash2(i * 2.3) * 512;
    const wy = hash2(i * 4.9) * 512;
    const wr = 12 + hash2(i * 6.7) * 28;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(226, 232, 240, 0.09)' : 'rgba(15, 23, 42, 0.11)';
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTex(c, 2, 2, anisotropy);
}

export function createWovenScarfNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 6) {
      const alt = ((x / 6 + y / 6) | 0) % 2 === 0;
      const v = alt ? 185 : 95;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 5, 4);
    }
  }
  return heightCanvasToNormalTexture(c, 2.4, 2, 2, anisotropy);
}

/**
 * Rich pebbled saddle leather texture with worn highlights and cream edge stitching.
 */
export function createLeatherTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#92400e');
  grad.addColorStop(0.5, '#78350f');
  grad.addColorStop(1, '#5c280a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Pebbled leather grain cells
  for (let i = 0; i < 650; i++) {
    const x = hash2(i * 1.7) * 512;
    const y = hash2(i * 3.1) * 512;
    const r = 4 + hash2(i * 5.3) * 8;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(217, 119, 6, 0.22)' : 'rgba(69, 26, 3, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle worn leather edge burnishing & creases
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const sx = hash2(i * 7.1) * 512;
    const sy = hash2(i * 11.3) * 512;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (hash2(i * 13.7) - 0.5) * 48, sy + (hash2(i * 17.9) - 0.5) * 32);
    ctx.stroke();
  }

  // Cream saddle-stitch seam border
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(20, 20, 472, 472);
  ctx.setLineDash([]);

  return finalizeColorTex(c, 1, 1, anisotropy);
}

export function createLeatherNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const shade = 95 + Math.floor(hash2(i * 3.9) * 95);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.arc(hash2(i * 1.9) * 256, hash2(i * 4.7) * 256, 2.5 + hash2(i * 7.1) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  return heightCanvasToNormalTexture(c, 2.2, 1, 1, anisotropy);
}

/**
 * Soft radial additive glow texture for bioluminescent ear crystals and chest gem aura.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 251, 214, 1)');
  grad.addColorStop(0.28, 'rgba(253, 224, 71, 0.72)');
  grad.addColorStop(0.65, 'rgba(245, 158, 11, 0.22)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-key scalloped avian feather plumage texture with fine barbule vanes.
 * Neutral-bright base lets Three.js material color tint cleanly into emerald, sky, coral, or amber.
 */
export function createFeatherTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 10;
  const cols = 8;
  const w = 512 / cols;
  const h = 512 / rows;

  for (let row = -1; row <= rows; row++) {
    const offset = row % 2 === 0 ? 0 : w * 0.5;
    for (let col = -1; col <= cols + 1; col++) {
      const cx = col * w + offset;
      const cy = row * h;
      const shade = 236 + Math.floor(hash2(row * 17 + col * 31) * 19);

      // Scalloped feather blade
      const grad = ctx.createRadialGradient(cx, cy + h * 0.25, 2, cx, cy + h * 0.55, w * 0.72);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, `rgb(${shade},${shade},${Math.min(255, shade + 4)})`);
      grad.addColorStop(1, 'rgba(203, 213, 225, 0.85)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + h * 0.45, w * 0.52, h * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle central rachis shaft
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 2);
      ctx.lineTo(cx, cy + h * 0.95);
      ctx.stroke();

      // Delicate diagonal barbules
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1;
      for (let b = 0.2; b <= 0.85; b += 0.22) {
        const by = cy + h * b;
        ctx.beginPath();
        ctx.moveTo(cx, by);
        ctx.lineTo(cx - w * 0.32, by + h * 0.16);
        ctx.moveTo(cx, by);
        ctx.lineTo(cx + w * 0.32, by + h * 0.16);
        ctx.stroke();
      }
    }
  }

  return finalizeColorTex(c, 2, 2, anisotropy);
}

/**
 * Matching tangent-space normal map for layered avian plumage.
 */
export function createFeatherNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 10;
  const cols = 8;
  const w = 256 / cols;
  const h = 256 / rows;

  for (let row = -1; row <= rows; row++) {
    const offset = row % 2 === 0 ? 0 : w * 0.5;
    for (let col = -1; col <= cols + 1; col++) {
      const cx = col * w + offset;
      const cy = row * h;
      const grad = ctx.createRadialGradient(cx, cy + h * 0.3, 1, cx, cy + h * 0.5, w * 0.65);
      grad.addColorStop(0, 'rgb(215,215,215)');
      grad.addColorStop(0.75, 'rgb(145,145,145)');
      grad.addColorStop(1, 'rgb(70,70,70)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + h * 0.45, w * 0.5, h * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return heightCanvasToNormalTexture(c, 2.0, 2, 2, anisotropy);
}


