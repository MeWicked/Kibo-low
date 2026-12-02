import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitCompareArrows,
  Globe2,
  ListOrdered,
  Rocket,
  Search,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  PLANET_COMPARE_CHALLENGES,
  PLANET_ORDER_CHALLENGES,
  PLANETS_DATA,
  PlanetData,
  PlanetScienceChallenge,
} from '../../data/gameContent';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { AccessibilitySettings, Difficulty, PetCustomization, PetReaction } from '../../types/game';
import { pickRandomExercises, shuffleArray } from '../../utils/exerciseGenerators';
import { soundEngine, speakText } from '../../utils/soundEffects';
import { CelebrationBurst } from '../ui/CelebrationBurst';
import { DifficultySelector, ToyButton } from '../ui/ToyButton';

interface Props {
  customization: PetCustomization;
  accessibility: AccessibilitySettings;
  muted: boolean;
  unlockedLevels: Difficulty[];
  onCompleteLesson: (starsEarned: number, xpEarned: number, completedDifficulty: Difficulty) => void;
  onBack: () => void;
}

// ==========================================
// NOISE & PROCEDURAL PLANETARY HELPERS
// ==========================================
function hash2(ix: number, iy: number, seed: number): number {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, freqX: number, freqY: number, seed: number): number {
  const x = ((u % 1) + 1) % 1 * freqX;
  const y = Math.max(0, Math.min(0.9999, v)) * freqY;
  const x0 = Math.floor(x) % freqX;
  const x1 = (x0 + 1) % freqX;
  const y0 = Math.floor(y);
  const y1 = Math.min(freqY, y0 + 1);
  const tx = x - Math.floor(x);
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x1, y0, seed);
  const n01 = hash2(x0, y1, seed);
  const n11 = hash2(x1, y1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileFbm(u: number, v: number, baseFx: number, baseFy: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFx;
  let fy = baseFy;
  for (let o = 0; o < octaves; o++) {
    sum += amp * tileNoise(u, v, fx, fy, seed + o * 97);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * c),
    Math.round(a[1] + (b[1] - a[1]) * c),
    Math.round(a[2] + (b[2] - a[2]) * c),
  ];
}

interface PlanetTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
}

function stampCraters(
  diffCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  seed: number,
  rimTint: string,
  basinTint: string
) {
  for (let i = 0; i < count; i++) {
    const cx = hash2(i, 1, seed) * w;
    const cy = (0.1 + hash2(i, 2, seed) * 0.8) * h;
    const r = (0.015 + Math.pow(hash2(i, 3, seed), 2.1) * 0.065) * h;

    // Wrap across left/right edges so no seam appears
    for (const ox of [-w, 0, w]) {
      const px = cx + ox;
      if (px + r * 2 < 0 || px - r * 2 > w) continue;

      const gradD = diffCtx.createRadialGradient(px, cy, r * 0.15, px, cy, r);
      gradD.addColorStop(0, basinTint);
      gradD.addColorStop(0.75, basinTint);
      gradD.addColorStop(0.92, rimTint);
      gradD.addColorStop(1, 'rgba(0,0,0,0)');
      diffCtx.fillStyle = gradD;
      diffCtx.beginPath();
      diffCtx.arc(px, cy, r, 0, Math.PI * 2);
      diffCtx.fill();

      const gradB = bumpCtx.createRadialGradient(px, cy, r * 0.1, px, cy, r);
      gradB.addColorStop(0, 'rgba(35,35,35,0.85)');
      gradB.addColorStop(0.76, 'rgba(65,65,65,0.75)');
      gradB.addColorStop(0.92, 'rgba(235,235,235,0.85)');
      gradB.addColorStop(1, 'rgba(128,128,128,0)');
      bumpCtx.fillStyle = gradB;
      bumpCtx.beginPath();
      bumpCtx.arc(px, cy, r, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  }
}

function createPlanetTextureBundle(planet: PlanetData, anisotropy = 4): PlanetTextureBundle {
  const w = 1024;
  const h = 512;

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = w;
  diffCanvas.height = h;
  const diffCtx = diffCanvas.getContext('2d')!;
  const diffImg = diffCtx.createImageData(w, h);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(w, h);

  const needRough = planet.id === 'earth';
  const roughCanvas = needRough ? document.createElement('canvas') : null;
  if (roughCanvas) {
    roughCanvas.width = w;
    roughCanvas.height = h;
  }
  const roughCtx = roughCanvas ? roughCanvas.getContext('2d')! : null;
  const roughImg = roughCtx ? roughCtx.createImageData(w, h) : null;

  const d = diffImg.data;
  const b = bumpImg.data;
  const rData = roughImg ? roughImg.data : null;

  // Color palettes per planet
  const darkSlate = hexToRgb('#57534e');
  const lightRegolith = hexToRgb('#d6d3d1');
  const midGrey = hexToRgb('#94908b');

  const venusDeep = hexToRgb('#b45309');
  const venusMid = hexToRgb('#eab308');
  const venusCream = hexToRgb('#fef08a');

  const deepOcean = hexToRgb('#0c3b7a');
  const shelfOcean = hexToRgb('#0284c7');
  const forest = hexToRgb('#15803d');
  const savanna = hexToRgb('#65a30d');
  const desert = hexToRgb('#d9b066');
  const mountain = hexToRgb('#78716c');
  const snow = hexToRgb('#f8fafc');

  const marsDark = hexToRgb('#6d2817');
  const marsRust = hexToRgb('#c2410c');
  const marsOchre = hexToRgb('#ea8c4f');

  const jupCream = hexToRgb('#fef3c7');
  const jupOchre = hexToRgb('#d97706');
  const jupRust = hexToRgb('#9a3412');
  const jupSlate = hexToRgb('#78716c');

  const satGold = hexToRgb('#eab308');
  const satCream = hexToRgb('#fef9c3');
  const satTaupe = hexToRgb('#b48a5a');

  const uraCyan = hexToRgb('#22d3ee');
  const uraPale = hexToRgb('#a5f3fc');
  const uraDeep = hexToRgb('#0891b2');

  const nepDeep = hexToRgb('#1e3a8a');
  const nepMid = hexToRgb('#2563eb');
  const nepBright = hexToRgb('#60a5fa');

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const lat = (v - 0.5) * Math.PI; // -pi/2 to pi/2
    const absLat = Math.abs(v - 0.5) * 2; // 0 equator -> 1 poles

    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      let col: [number, number, number] = [180, 180, 180];
      let bumpVal = 128;
      let roughVal = 180;

      if (planet.id === 'mercury') {
        const maria = tileFbm(u, v, 5, 3, 4, 11);
        const micro = tileFbm(u, v, 24, 12, 3, 37);
        const base = mixRgb(darkSlate, midGrey, maria);
        col = mixRgb(base, lightRegolith, Math.max(0, (micro - 0.45) * 1.4));
        bumpVal = Math.round(70 + micro * 130);
      } else if (planet.id === 'venus') {
        const swirl = tileFbm(u + Math.sin(v * Math.PI * 2) * 0.08, v, 6, 4, 4, 21);
        const chev = Math.sin((v * 9 + Math.cos(u * Math.PI * 2) * 0.35 + swirl * 2.2) * Math.PI) * 0.5 + 0.5;
        const base = mixRgb(venusDeep, venusMid, chev);
        col = mixRgb(base, venusCream, Math.max(0, swirl - 0.32) * 1.25);
        bumpVal = Math.round(105 + chev * 45 + swirl * 30);
      } else if (planet.id === 'earth') {
        // Multi-octave continents mask weighted away from open Pacific band
        const n1 = tileFbm(u, v, 4, 3, 5, 73);
        const n2 = tileFbm(u * 1.5 + 0.2, v, 8, 5, 4, 91);
        // Sculpt recognizable major landmasses subtly
        const americas = Math.exp(-Math.pow((u - 0.25) / 0.11, 2) - Math.pow((v - 0.45) / 0.28, 2)) * 0.22;
        const eurasia = Math.exp(-Math.pow((u - 0.68) / 0.18, 2) - Math.pow((v - 0.36) / 0.22, 2)) * 0.25;
        const africa = Math.exp(-Math.pow((u - 0.55) / 0.08, 2) - Math.pow((v - 0.55) / 0.16, 2)) * 0.2;
        const elev = n1 * 0.72 + n2 * 0.28 + americas + eurasia + africa - absLat * 0.08;

        const iceThreshold = 0.87 - n2 * 0.09;
        if (absLat > iceThreshold) {
          col = snow;
          bumpVal = 175;
          roughVal = 175;
        } else if (elev < 0.56) {
          // Ocean with bright coastal turquoise shelf
          const shallow = Math.max(0, (elev - 0.48) / 0.08);
          col = mixRgb(deepOcean, shelfOcean, shallow * 0.9);
          bumpVal = 100;
          roughVal = 52; // Shiny ocean
        } else {
          // Land: desert belts around tropics, lush forests mid-lat, mountains high
          const landAlt = (elev - 0.56) / 0.44;
          const aridBelt = Math.exp(-Math.pow((absLat - 0.28) / 0.14, 2)) * (0.4 + n2 * 0.6);
          let land = mixRgb(forest, savanna, n2);
          land = mixRgb(land, desert, Math.min(1, aridBelt * 1.15));
          if (landAlt > 0.46) {
            land = mixRgb(land, mountain, (landAlt - 0.46) * 2.1);
          }
          if (landAlt > 0.72) {
            land = mixRgb(land, snow, (landAlt - 0.72) * 3.2);
          }
          col = land;
          bumpVal = Math.round(135 + landAlt * 115);
          roughVal = 215; // Matte continents
        }
      } else if (planet.id === 'mars') {
        const reg = tileFbm(u, v, 6, 4, 5, 113);
        const detail = tileFbm(u, v, 18, 10, 3, 149);
        // Dark basalt Syrtis Major basin + bright Tharsis highlands
        let base = mixRgb(marsDark, marsRust, Math.min(1, reg * 1.35));
        base = mixRgb(base, marsOchre, Math.max(0, (detail - 0.45) * 1.4));
        // Valles Marineris giant canyon scar across equator
        const canyonDist = Math.abs(v - 0.53 - Math.sin(u * 18) * 0.015);
        if (u > 0.32 && u < 0.54 && canyonDist < 0.025) {
          const depth = 1 - canyonDist / 0.025;
          base = mixRgb(base, [62, 20, 12], depth * 0.85);
          bumpVal = Math.round(65 - depth * 45);
        } else {
          bumpVal = Math.round(100 + reg * 90 + detail * 45);
        }
        // Polar ice caps
        if (absLat > 0.88 - detail * 0.06) {
          base = mixRgb(base, snow, 0.92);
          bumpVal = 195;
        }
        col = base;
      } else if (planet.id === 'jupiter') {
        const turb = tileFbm(u, v, 10, 6, 4, 205);
        const fine = tileFbm(u, v, 24, 12, 3, 219);
        const yWarp = v + (turb - 0.5) * 0.045 + Math.sin(u * Math.PI * 16 + turb * 5) * 0.009;
        const bandPhase = Math.sin(yWarp * Math.PI * 15);
        const subBand = Math.cos(yWarp * Math.PI * 31);
        let c = bandPhase > 0 ? mixRgb(jupCream, jupOchre, bandPhase * 0.8) : mixRgb(jupCream, jupRust, -bandPhase * 0.9);
        c = mixRgb(c, jupOchre, Math.max(0, subBand) * 0.35);
        if (absLat > 0.72) {
          c = mixRgb(c, jupSlate, (absLat - 0.72) / 0.28 * 0.7);
        }
        // Great Red Spot at u ~ 0.62, v ~ 0.60
        const du = ((u - 0.62 + 1.5) % 1) - 0.5;
        const dv = v - 0.6;
        const grsR = Math.sqrt((du * du) / (0.062 * 0.062) + (dv * dv) / (0.045 * 0.045));
        if (grsR < 1.2) {
          const swirlAngle = Math.atan2(dv, du) + grsR * 4.5;
          const ringMix = 0.5 + 0.5 * Math.sin(swirlAngle * 2);
          const spotCol = mixRgb([185, 42, 28], [244, 118, 72], ringMix);
          const blend = Math.max(0, 1 - grsR / 1.15);
          c = mixRgb(c, spotCol, Math.min(1, blend * 1.25));
        }
        col = mixRgb(c, jupCream, Math.max(0, fine - 0.65) * 0.6);
        bumpVal = Math.round(120 + bandPhase * 15 + fine * 18);
      } else if (planet.id === 'saturn') {
        const turb = tileFbm(u, v, 8, 5, 3, 307);
        const yWarp = v + (turb - 0.5) * 0.018;
        const band = Math.sin(yWarp * Math.PI * 18) * 0.5 + 0.5;
        const micro = Math.cos(yWarp * Math.PI * 42) * 0.5 + 0.5;
        let c = mixRgb(satTaupe, satGold, band);
        c = mixRgb(c, satCream, micro * 0.45);
        if (absLat > 0.78) {
          c = mixRgb(c, [148, 163, 184], (absLat - 0.78) / 0.22 * 0.55);
        }
        col = c;
        bumpVal = Math.round(122 + band * 14);
      } else if (planet.id === 'uranus') {
        const soft = tileFbm(u, v, 6, 4, 3, 401);
        const band = Math.sin((v + soft * 0.02) * Math.PI * 10) * 0.5 + 0.5;
        let c = mixRgb(uraDeep, uraCyan, band * 0.75 + 0.2);
        c = mixRgb(c, uraPale, Math.max(0, absLat - 0.5) * 0.85);
        col = c;
        bumpVal = Math.round(124 + band * 8);
      } else if (planet.id === 'neptune') {
        const turb = tileFbm(u, v, 10, 6, 4, 503);
        const band = Math.sin((v + (turb - 0.5) * 0.03) * Math.PI * 12) * 0.5 + 0.5;
        let c = mixRgb(nepDeep, nepMid, band);
        // High-altitude white methane cirrus streaks
        const streak = tileFbm(u * 2.2, v, 12, 18, 3, 557);
        if (streak > 0.67 && absLat < 0.72) {
          c = mixRgb(c, [224, 242, 254], (streak - 0.67) * 2.6);
        }
        // Great Dark Spot
        const du = ((u - 0.42 + 1.5) % 1) - 0.5;
        const dv = v - 0.58;
        const gdsR = Math.sqrt((du * du) / (0.055 * 0.055) + (dv * dv) / (0.04 * 0.04));
        if (gdsR < 1.0) {
          c = mixRgb(c, [18, 32, 92], (1 - gdsR) * 0.85);
        }
        col = mixRgb(c, nepBright, Math.max(0, turb - 0.62) * 0.7);
        bumpVal = Math.round(122 + band * 12 + (streak > 0.67 ? 20 : 0));
      }

      // Subtle pole flattening illumination
      const poleShade = 1 - Math.pow(absLat, 3.2) * 0.08 * (planet.id === 'earth' ? 0 : 1);
      d[idx] = Math.min(255, Math.round(col[0] * poleShade));
      d[idx + 1] = Math.min(255, Math.round(col[1] * poleShade));
      d[idx + 2] = Math.min(255, Math.round(col[2] * poleShade));
      d[idx + 3] = 255;

      b[idx] = bumpVal;
      b[idx + 1] = bumpVal;
      b[idx + 2] = bumpVal;
      b[idx + 3] = 255;

      if (rData) {
        rData[idx] = roughVal;
        rData[idx + 1] = roughVal;
        rData[idx + 2] = roughVal;
        rData[idx + 3] = 255;
      }
    }
  }

  diffCtx.putImageData(diffImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  if (roughCtx && roughImg) roughCtx.putImageData(roughImg, 0, 0);

  // Stamp realistic impact craters onto Mercury & Mars
  if (planet.id === 'mercury') {
    stampCraters(diffCtx, bumpCtx, w, h, 85, 701, 'rgba(226,232,240,0.45)', 'rgba(55,52,49,0.55)');
  } else if (planet.id === 'mars') {
    stampCraters(diffCtx, bumpCtx, w, h, 42, 809, 'rgba(251,146,60,0.35)', 'rgba(92,28,14,0.45)');
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.anisotropy = anisotropy;

  let roughnessMap: THREE.CanvasTexture | undefined;
  if (roughCanvas) {
    roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.anisotropy = anisotropy;
  }

  // Earth or Venus translucent 3D cloud layer
  let cloudMap: THREE.CanvasTexture | undefined;
  if (planet.id === 'earth' || planet.id === 'venus') {
    const cw = 512;
    const ch = 256;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = cw;
    cCanvas.height = ch;
    const cCtx = cCanvas.getContext('2d')!;
    const cImg = cCtx.createImageData(cw, ch);
    const cd = cImg.data;
    const isVenus = planet.id === 'venus';
    for (let y = 0; y < ch; y++) {
      const v = y / (ch - 1);
      for (let x = 0; x < cw; x++) {
        const u = x / cw;
        const idx = (y * cw + x) * 4;
        const n = tileFbm(u + Math.sin(v * 6) * 0.04, v, 8, 5, 4, isVenus ? 901 : 991);
        const alpha = isVenus
          ? Math.max(0, Math.min(1, (n - 0.32) * 1.45)) * 185
          : Math.max(0, Math.min(1, (n - 0.49) * 2.9)) * 235;
        cd[idx] = isVenus ? 254 : 255;
        cd[idx + 1] = isVenus ? 240 : 255;
        cd[idx + 2] = isVenus ? 185 : 255;
        cd[idx + 3] = Math.round(alpha);
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    cloudMap = new THREE.CanvasTexture(cCanvas);
    cloudMap.colorSpace = THREE.SRGBColorSpace;
    cloudMap.wrapS = THREE.RepeatWrapping;
    cloudMap.anisotropy = anisotropy;
  }

  return { map, bumpMap, roughnessMap, cloudMap };
}

function createRadialRingTexture(
  variant: 'saturn' | 'uranus' | 'neptune',
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(512, 16);
  const d = img.data;

  for (let x = 0; x < 512; x++) {
    const t = x / 511; // 0 inner -> 1 outer
    let r = 230;
    let g = 210;
    let b = 175;
    let a = 0;

    if (variant === 'saturn') {
      const micro = 0.85 + 0.15 * Math.sin(t * 210) * Math.cos(t * 95);
      // C-ring (faint inner), B-ring (dense warm gold), Cassini gap (0.61-0.67), A-ring, Encke gap (0.87-0.89)
      if (t < 0.05) {
        a = 0;
      } else if (t < 0.22) {
        r = 168; g = 148; b = 122;
        a = Math.round(75 * micro);
      } else if (t < 0.61) {
        r = 248; g = 228; b = 172;
        a = Math.round(230 * micro);
      } else if (t < 0.665) {
        // Cassini Division!
        r = 70; g = 60; b = 50;
        a = 18;
      } else if (t < 0.865) {
        r = 228; g = 205; b = 162;
        a = Math.round(178 * micro);
      } else if (t < 0.885) {
        // Encke gap
        a = 22;
      } else if (t < 0.96) {
        r = 215; g = 195; b = 158;
        a = Math.round(145 * micro);
      } else {
        a = 0;
      }
    } else if (variant === 'uranus') {
      r = 165; g = 243; b = 252;
      const ringBands =
        (t > 0.18 && t < 0.22 ? 0.42 : 0) +
        (t > 0.44 && t < 0.5 ? 0.55 : 0) +
        (t > 0.74 && t < 0.82 ? 0.72 : 0);
      a = Math.round(ringBands * 170);
    } else {
      r = 147; g = 197; b = 253;
      const band = t > 0.35 && t < 0.46 ? 0.35 : t > 0.72 && t < 0.81 ? 0.48 : 0;
      a = Math.round(band * 140);
    }

    for (let y = 0; y < 16; y++) {
      const idx = (y * 512 + x) * 4;
      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
      d[idx + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createRadialRingGeometry(innerRadius: number, outerRadius: number, thetaSegments = 96): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, thetaSegments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  const span = outerRadius - innerRadius || 1;
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radialU = THREE.MathUtils.clamp((v3.length() - innerRadius) / span, 0, 1);
    uv.setXY(i, radialU, 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function createSunTexture(anisotropy = 4): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const deepOrange = hexToRgb('#ea580c');
  const brightGold = hexToRgb('#fbbf24');
  const hotWhite = hexToRgb('#fef9c3');

  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const cell = tileFbm(u, v, 14, 8, 4, 601);
      let col = mixRgb(deepOrange, brightGold, cell * 1.2);
      if (cell > 0.64) col = mixRgb(col, hotWhite, (cell - 0.64) * 2.5);
      d[idx] = col[0];
      d[idx + 1] = col[1];
      d[idx + 2] = col[2];
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createGlowSpriteTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.38, midHex);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMilkyWayTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const bandCenter = 0.5 + Math.sin(u * Math.PI * 2) * 0.14;
      const dist = Math.abs(v - bandCenter);
      const milky = Math.exp(-Math.pow(dist / 0.13, 2));
      const dust = tileFbm(u, v, 10, 6, 4, 177);
      const glow = milky * (0.45 + dust * 0.8);
      d[idx] = Math.min(255, Math.round(7 + glow * 42));
      d[idx + 1] = Math.min(255, Math.round(11 + glow * 38));
      d[idx + 2] = Math.min(255, Math.round(28 + glow * 78));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==========================================
// 2D TEXTURED & SHAPED PLANET CARD EMBLEM
// ==========================================
function renderPlanetEmblemDataUrl(planet: PlanetData): string {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;

  const isSaturn = planet.id === 'saturn';
  const isJupiter = planet.id === 'jupiter';
  const isUranus = planet.id === 'uranus';
  const isNeptune = planet.id === 'neptune';

  // Radius & oblate shape per planet
  const rx = isSaturn ? 31 : isJupiter ? 40 : isUranus ? 34 : isNeptune ? 35 : 37;
  const ry = isSaturn ? 26.5 : isJupiter ? 35.5 : isUranus ? 34 : isNeptune ? 35 : 37;

  const drawRingHalf = (front: boolean) => {
    if (!isSaturn && !isUranus && !isNeptune) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (isSaturn) {
      ctx.rotate(-0.32);
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 17, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(253, 224, 130, 0.86)';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 14.5, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(120, 90, 45, 0.65)';
      ctx.stroke();
    } else if (isUranus) {
      // Sideways ~98 deg vertical ring
      ctx.rotate(1.36);
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 13, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.72)';
      ctx.stroke();
    } else if (isNeptune) {
      ctx.rotate(-0.35);
      ctx.beginPath();
      ctx.ellipse(0, 0, 51, 13, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
      ctx.stroke();
    }
    ctx.restore();
  };

  // Atmospheric outer halo for Earth/Venus/Jupiter/Neptune/Uranus
  if (planet.id === 'earth' || planet.id === 'neptune' || planet.id === 'uranus' || planet.id === 'venus') {
    const haloCol =
      planet.id === 'earth'
        ? 'rgba(56, 189, 248, 0.45)'
        : planet.id === 'venus'
          ? 'rgba(251, 191, 36, 0.35)'
          : planet.id === 'uranus'
            ? 'rgba(103, 232, 249, 0.35)'
            : 'rgba(96, 165, 250, 0.4)';
    const halo = ctx.createRadialGradient(cx, cy, rx * 0.78, cx, cy, rx * 1.24);
    halo.addColorStop(0, haloCol);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, rx * 1.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Back ring half
  drawRingHalf(false);

  // Planet body clipped inside oblate/spherical path
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, isSaturn ? -0.18 : 0, 0, Math.PI * 2);
  ctx.clip();

  if (planet.id === 'mercury') {
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, s, s);
    // Darker basalt plains
    ctx.fillStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.beginPath();
    ctx.arc(cx - 12, cy + 8, 19, 0, Math.PI * 2);
    ctx.arc(cx + 15, cy - 10, 14, 0, Math.PI * 2);
    ctx.fill();
    // Craters with sunlit rims
    const craters = [
      [cx - 12, cy - 10, 8],
      [cx + 10, cy + 12, 7],
      [cx + 2, cy - 2, 5.5],
      [cx - 18, cy + 14, 4.5],
      [cx + 18, cy - 12, 4.5],
    ];
    craters.forEach(([x, y, r]) => {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x - 0.6, y - 0.6, r, Math.PI * 0.9, Math.PI * 1.85);
      ctx.stroke();
    });
  } else if (planet.id === 'venus') {
    const vg = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    vg.addColorStop(0, '#fde68a');
    vg.addColorStop(0.35, '#f59e0b');
    vg.addColorStop(0.65, '#d97706');
    vg.addColorStop(1, '#fde047');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.65)';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - rx - 4, cy + i * 11);
      ctx.quadraticCurveTo(cx, cy + i * 11 + (i % 2 === 0 ? -9 : 9), cx + rx + 4, cy + i * 11);
      ctx.stroke();
    }
  } else if (planet.id === 'earth') {
    const eg = ctx.createRadialGradient(cx - 12, cy - 12, 6, cx, cy, rx);
    eg.addColorStop(0, '#38bdf8');
    eg.addColorStop(0.6, '#1d4ed8');
    eg.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = eg;
    ctx.fillRect(0, 0, s, s);
    // Continents
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(cx - 14, cy - 6, 13, 18, -0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 15, cy - 2, 15, 13, 0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, cy + 16, 9, 8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Desert touch
    ctx.fillStyle = '#d9b066';
    ctx.beginPath();
    ctx.ellipse(cx + 14, cy - 2, 7, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Polar caps & swirling clouds
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - rx, cy - ry, rx * 2, 7);
    ctx.fillRect(cx - rx, cy + ry - 7, rx * 2, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy - 14, 18, 4.5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, cy + 7, 16, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.id === 'mars') {
    const mg = ctx.createRadialGradient(cx - 10, cy - 10, 6, cx, cy, rx);
    mg.addColorStop(0, '#fb923c');
    mg.addColorStop(0.6, '#c2410c');
    mg.addColorStop(1, '#7c2d12');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, s, s);
    // Dark basalt region + Valles Marineris scar
    ctx.fillStyle = 'rgba(67, 20, 7, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + 11, cy + 5, 13, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(67, 20, 7, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 2);
    ctx.quadraticCurveTo(cx - 4, cy + 6, cx + 10, cy + 1);
    ctx.stroke();
    // Polar white ice cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(cx, cy - ry + 3, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.id === 'jupiter') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, s, s);
    const stripes = [
      { y: -26, h: 9, c: '#78716c' },
      { y: -15, h: 10, c: '#b45309' },
      { y: -2, h: 7, c: '#f59e0b' },
      { y: 8, h: 11, c: '#9a3412' },
      { y: 22, h: 9, c: '#b45309' },
    ];
    stripes.forEach((st) => {
      ctx.fillStyle = st.c;
      ctx.fillRect(cx - rx - 4, cy + st.y, rx * 2 + 8, st.h);
    });
    // Great Red Spot
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy + 12, 9.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (planet.id === 'saturn') {
    const sg = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    sg.addColorStop(0, '#cbd5e1');
    sg.addColorStop(0.2, '#fde68a');
    sg.addColorStop(0.45, '#eab308');
    sg.addColorStop(0.65, '#fef3c7');
    sg.addColorStop(0.85, '#ca8a04');
    sg.addColorStop(1, '#a16207');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, s, s);
  } else if (planet.id === 'uranus') {
    const ug = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    ug.addColorStop(0, '#0891b2');
    ug.addColorStop(0.5, '#22d3ee');
    ug.addColorStop(1, '#a5f3fc');
    ctx.fillStyle = ug;
    ctx.fillRect(0, 0, s, s);
  } else if (planet.id === 'neptune') {
    const ng = ctx.createRadialGradient(cx - 10, cy - 10, 5, cx, cy, rx);
    ng.addColorStop(0, '#60a5fa');
    ng.addColorStop(0.55, '#2563eb');
    ng.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, s, s);
    // White methane cirrus streaks & Great Dark Spot
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy + 6, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 9);
    ctx.lineTo(cx + 12, cy - 11);
    ctx.moveTo(cx - 4, cy + 16);
    ctx.lineTo(cx + 22, cy + 14);
    ctx.stroke();
  }

  // Spherical 3D shadow terminator + specular rim highlight
  const shade = ctx.createRadialGradient(cx - rx * 0.38, cy - ry * 0.38, rx * 0.25, cx + rx * 0.15, cy + ry * 0.15, rx * 1.18);
  shade.addColorStop(0, 'rgba(255,255,255,0.28)');
  shade.addColorStop(0.45, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(2, 6, 23, 0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, s, s);
  ctx.restore();

  // Front ring half
  drawRingHalf(true);

  // Tiny orbiting Moon accent for Earth emblem
  if (planet.id === 'earth') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx + 43, cy - 30, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return c.toDataURL();
}

const PlanetEmblem: React.FC<{ planet: PlanetData; size?: number }> = React.memo(({ planet, size = 54 }) => {
  const src = useMemo(() => renderPlanetEmblemDataUrl(planet), [planet]);
  return (
    <img
      src={src}
      alt={planet.nameEs}
      width={size}
      height={size}
      draggable={false}
      className="select-none pointer-events-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]"
      style={{ width: size, height: size }}
    />
  );
});

type PlanetMode = 'explore' | 'quiz' | 'order' | 'compare';

export const Planets3DGame: React.FC<Props> = ({
  customization,
  accessibility,
  muted,
  unlockedLevels,
  onCompleteLesson,
  onBack,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<PlanetMode>('explore');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [roundSeed, setRoundSeed] = useState(0);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData>(PLANETS_DATA[2]);
  const [inspectingPlanetId, setInspectingPlanetId] = useState<string | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const [reaction, setReaction] = useState<PetReaction>('idle');
  const [petMsg, setPetMsg] = useState(
    '¡Traje de astronauta listo! Toca cualquier planeta o usa la lupa 🔍 para inspeccionarlo en 3D.'
  );
  const [streak, setStreak] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [burstLabel, setBurstLabel] = useState('¡Genial!');

  const quizDeck = useMemo((): PlanetScienceChallenge[] => {
    if (mode === 'quiz') {
      const bank = PLANETS_DATA.flatMap((p) => [
        {
          id: `pq_${p.id}_e`,
          difficulty: 'easy' as Difficulty,
          promptEs: p.clueEasy,
          targetPlanetId: p.id,
          hintEs: p.typeEs,
        },
        {
          id: `pq_${p.id}_m`,
          difficulty: 'medium' as Difficulty,
          promptEs: p.clueMedium,
          targetPlanetId: p.id,
          hintEs: p.typeEs,
        },
        {
          id: `pq_${p.id}_h`,
          difficulty: 'hard' as Difficulty,
          promptEs: p.clueHard,
          targetPlanetId: p.id,
          hintEs: p.typeEs,
        },
      ]);
      const filtered = bank.filter((b) => b.difficulty === difficulty);
      const extra = shuffleArray(bank.filter((b) => b.difficulty !== difficulty)).slice(0, 2);
      return pickRandomExercises([...filtered, ...extra], 10);
    }
    if (mode === 'order') {
      const filtered = PLANET_ORDER_CHALLENGES.filter((c) => c.difficulty === difficulty);
      return pickRandomExercises(filtered.length >= 4 ? filtered : PLANET_ORDER_CHALLENGES, 10);
    }
    if (mode === 'compare') {
      const filtered = PLANET_COMPARE_CHALLENGES.filter((c) => c.difficulty === difficulty);
      return pickRandomExercises(filtered.length >= 4 ? filtered : PLANET_COMPARE_CHALLENGES, 10);
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, difficulty, roundSeed]);

  const currentChallenge = quizDeck[quizIndex] ?? quizDeck[0];

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const selectedIdRef = useRef(selectedPlanet.id);
  selectedIdRef.current = selectedPlanet.id;
  const inspectIdRef = useRef<string | null>(inspectingPlanetId);
  inspectIdRef.current = inspectingPlanetId;
  const zoomScaleRef = useRef(1.0);
  const calmRef = useRef(accessibility.calmMotion);
  calmRef.current = accessibility.calmMotion;

  const inspectPlanet = (planet: PlanetData, speakFact = false) => {
    soundEngine.playUiClick();
    setSelectedPlanet(planet);
    setInspectingPlanetId(planet.id);
    zoomScaleRef.current = 1.0;
    setReaction('admire');
    setPetMsg(`🔍 Inspeccionando ${planet.nameEs}: ${planet.funFactEs}`);
    if (speakFact || (mode === 'explore' && accessibility.autoVoice)) {
      speakText(`${planet.nameEs}. ${planet.funFactEs}`, 'es-ES', muted);
    }
  };

  const resetSolarView = () => {
    soundEngine.playUiClick();
    setInspectingPlanetId(null);
    zoomScaleRef.current = 1.0;
  };

  const stepInspectedPlanet = (dir: -1 | 1) => {
    const curIdx = PLANETS_DATA.findIndex((p) => p.id === (inspectingPlanetId ?? selectedPlanet.id));
    const nextIdx = (curIdx + dir + PLANETS_DATA.length) % PLANETS_DATA.length;
    inspectPlanet(PLANETS_DATA[nextIdx], mode === 'explore');
  };

  const handleSelectPlanetRef = useRef<(planet: PlanetData) => void>(() => {});
  handleSelectPlanetRef.current = (planet: PlanetData) => {
    setSelectedPlanet(planet);
    if (mode === 'explore') {
      inspectPlanet(planet, accessibility.autoVoice);
    } else if (!quizDone && currentChallenge) {
      if (planet.id === currentChallenge.targetPlanetId) {
        soundEngine.playExerciseSuccess();
        setReaction('excited');
        setStreak((s) => s + 1);
        setBurstLabel(`¡${planet.nameEs}! ⭐`);
        setBurstKey((k) => k + 1);
        if (quizIndex + 1 < quizDeck.length) {
          setPetMsg(`¡Correcto! Era ${planet.nameEs}. ¡Siguiente reto espacial!`);
          setQuizIndex((q) => q + 1);
        } else {
          const bonus = difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22;
          soundEngine.playRoundComplete();
          if (difficulty === 'easy') {
            window.setTimeout(() => soundEngine.playUnlock(), 420);
          }
          setQuizDone(true);
          setReaction('dance');
          setPetMsg(
            difficulty === 'easy'
              ? '¡10 Retos Espaciales completados! ¡Desbloqueaste Medio y Difícil!'
              : '¡Eres un astronauta experto del Sistema Solar!'
          );
          onCompleteLesson(bonus, bonus * 2, difficulty);
        }
      } else {
        setStreak(0);
        soundEngine.playGentleOops();
        setReaction('worried');
        setPetMsg(`Ese es ${planet.nameEs}. Pista: ${currentChallenge.hintEs}`);
      }
    }
  };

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

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050816);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.08, 300);
    camera.position.set(0, 14, 24);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    let pmrem: THREE.PMREMGenerator | null = null;
    let envRt: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRt.texture;
      scene.environmentIntensity = 0.25;
    }

    // Lighting
    scene.add(new THREE.AmbientLight(0x94a3b8, 0.38));
    scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x0f172a, 0.35));
    const sunPoint = new THREE.PointLight(0xfff4d6, 4.4, 140, 0.42);
    sunPoint.castShadow = !isSoftwareGl;
    sunPoint.shadow.mapSize.set(1024, 1024);
    sunPoint.shadow.bias = -0.002;
    scene.add(sunPoint);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Milky Way sky dome
    const skyTex = createMilkyWayTexture();
    textures.push(skyTex);
    const skyGeo = new THREE.SphereGeometry(125, 32, 24);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
    geometries.push(skyGeo);
    materials.push(skyMat);
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Multicolor Starfield
    const starCount = 260;
    const starGeo = new THREE.SphereGeometry(0.085, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    geometries.push(starGeo);
    materials.push(starMat);
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    const starColor = new THREE.Color();
    const starPalette = [0xfef9c3, 0xe0f2fe, 0xffffff, 0xfde68a, 0xfbcfe8];
    for (let i = 0; i < starCount; i++) {
      const theta = hash2(i, 11, 44) * Math.PI * 2;
      const phi = Math.acos(2 * hash2(i, 12, 44) - 1);
      const r = 52 + hash2(i, 13, 44) * 55;
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      dummy.scale.setScalar(0.55 + hash2(i, 14, 44) * 1.45);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
      starColor.setHex(starPalette[i % starPalette.length]);
      stars.setColorAt(i, starColor);
    }
    stars.computeBoundingSphere();
    scene.add(stars);

    // Sun with granulation texture + corona sprites
    const sunTex = createSunTexture(maxAniso);
    const sunGlowTex = createGlowSpriteTexture('rgba(255,248,195,0.9)', 'rgba(251,146,60,0.45)');
    textures.push(sunTex, sunGlowTex);
    const sunGeo = new THREE.SphereGeometry(2.05, 40, 32);
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
    geometries.push(sunGeo);
    materials.push(sunMat);
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sunMesh);

    const coronaMat = new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0xfdba74,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(coronaMat);
    const corona = new THREE.Sprite(coronaMat);
    corona.scale.set(7.8, 7.8, 1);
    sunMesh.add(corona);

    // Asteroid Belt between Mars (7.8) and Jupiter (12.0)
    const astCount = 150;
    const astGeo = new THREE.DodecahedronGeometry(0.085, 0);
    const astPos = astGeo.attributes.position;
    for (let i = 0; i < astPos.count; i++) {
      const vx = astPos.getX(i);
      const vy = astPos.getY(i);
      const vz = astPos.getZ(i);
      const f = 0.78 + hash2(i, 3, 99) * 0.48;
      astPos.setXYZ(i, vx * f, vy * f * 0.75, vz * f);
    }
    astGeo.computeVertexNormals();
    const astMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92, metalness: 0.08 });
    geometries.push(astGeo);
    materials.push(astMat);
    const asteroidBelt = new THREE.InstancedMesh(astGeo, astMat, astCount);
    const astData: { r: number; angle: number; speed: number; y: number; sx: number; sy: number; sz: number; rot: number }[] = [];
    for (let i = 0; i < astCount; i++) {
      const r = 9.35 + hash2(i, 1, 77) * 1.25;
      const angle = hash2(i, 2, 77) * Math.PI * 2;
      const y = (hash2(i, 3, 77) - 0.5) * 0.45;
      const s = 0.55 + hash2(i, 4, 77) * 1.1;
      astData.push({
        r,
        angle,
        speed: 0.16 + hash2(i, 5, 77) * 0.08,
        y,
        sx: s * (0.8 + hash2(i, 6, 77) * 0.5),
        sy: s * (0.7 + hash2(i, 7, 77) * 0.4),
        sz: s * (0.8 + hash2(i, 8, 77) * 0.5),
        rot: hash2(i, 9, 77) * Math.PI * 2,
      });
      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      dummy.rotation.set(i, i * 0.7, 0);
      dummy.scale.set(astData[i].sx, astData[i].sy, astData[i].sz);
      dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, dummy.matrix);
    }
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);

    // Prebuild shared ring textures & moon geo
    const satRingTex = createRadialRingTexture('saturn', maxAniso);
    const uraRingTex = createRadialRingTexture('uranus', maxAniso);
    const nepRingTex = createRadialRingTexture('neptune', maxAniso);
    textures.push(satRingTex, uraRingTex, nepRingTex);

    const moonGeo = new THREE.SphereGeometry(0.11, 16, 14);
    const moonPhobosGeo = new THREE.DodecahedronGeometry(0.065, 0);
    const moonPhobosPos = moonPhobosGeo.attributes.position;
    for (let i = 0; i < moonPhobosPos.count; i++) {
      const f = 0.75 + hash2(i, 5, 31) * 0.5;
      moonPhobosPos.setXYZ(
        i,
        moonPhobosPos.getX(i) * f * 1.25,
        moonPhobosPos.getY(i) * f * 0.78,
        moonPhobosPos.getZ(i) * f
      );
    }
    moonPhobosGeo.computeVertexNormals();
    geometries.push(moonGeo, moonPhobosGeo);

    interface PlanetRig {
      data: PlanetData;
      group: THREE.Group;
      tiltGroup: THREE.Group;
      mesh: THREE.Mesh;
      clouds?: THREE.Mesh;
      moons: { pivot: THREE.Group; speed: number }[];
      angle: number;
      spinSpeed: number;
    }

    const planetRigs: PlanetRig[] = [];
    const clickables: THREE.Object3D[] = [];

    PLANETS_DATA.forEach((p, idx) => {
      // Faint orbit ring
      const orbitGeo = new THREE.RingGeometry(p.orbitRadius - 0.032, p.orbitRadius + 0.032, 96);
      const orbitMat = new THREE.MeshBasicMaterial({
        color: 0x334155,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      geometries.push(orbitGeo);
      materials.push(orbitMat);
      const orbit = new THREE.Mesh(orbitGeo, orbitMat);
      orbit.rotation.x = Math.PI / 2;
      scene.add(orbit);

      const pg = new THREE.Group();
      const tiltGroup = new THREE.Group();

      // Authentic axial tilts
      const axialTilts: Record<string, number> = {
        mercury: 0.03,
        venus: 0.05,
        earth: 0.41, // 23.4 deg
        mars: 0.44, // 25.2 deg
        jupiter: 0.05,
        saturn: 0.466, // 26.7 deg
        uranus: 1.707, // 97.8 deg sideways!
        neptune: 0.494, // 28.3 deg
      };
      tiltGroup.rotation.z = axialTilts[p.id] ?? 0.2;
      pg.add(tiltGroup);

      const bundle = createPlanetTextureBundle(p, maxAniso);
      textures.push(bundle.map, bundle.bumpMap);
      if (bundle.roughnessMap) textures.push(bundle.roughnessMap);
      if (bundle.cloudMap) textures.push(bundle.cloudMap);

      const sphereGeo = new THREE.SphereGeometry(p.radius, 48, 36);
      // Sculpt Mars Olympus Mons volcanic bulge slightly on surface for close-up inspection
      if (p.id === 'mars') {
        const posAttr = sphereGeo.attributes.position;
        const monsDir = new THREE.Vector3(0.75, 0.34, 0.56).normalize();
        const tmp = new THREE.Vector3();
        for (let i = 0; i < posAttr.count; i++) {
          tmp.fromBufferAttribute(posAttr, i).normalize();
          const dot = tmp.dot(monsDir);
          if (dot > 0.93) {
            const bulge = 1 + ((dot - 0.93) / 0.07) * 0.075;
            posAttr.setXYZ(i, posAttr.getX(i) * bulge, posAttr.getY(i) * bulge, posAttr.getZ(i) * bulge);
          }
        }
        sphereGeo.computeVertexNormals();
      }
      geometries.push(sphereGeo);

      const mat = new THREE.MeshStandardMaterial({
        map: bundle.map,
        bumpMap: bundle.bumpMap,
        bumpScale:
          p.id === 'mars'
            ? 0.055
            : p.id === 'mercury'
              ? 0.048
              : p.id === 'earth'
                ? 0.032
                : 0.012,
        roughnessMap: bundle.roughnessMap ?? null,
        roughness: p.id === 'mercury' || p.id === 'mars' ? 0.92 : p.id === 'earth' ? 1.0 : 0.56,
        metalness: 0.02,
      });
      materials.push(mat);

      const mesh = new THREE.Mesh(sphereGeo, mat);
      // Oblate spheroids for rapidly rotating gas giants Jupiter & Saturn
      if (p.id === 'jupiter') mesh.scale.set(1.045, 0.925, 1.045);
      if (p.id === 'saturn') mesh.scale.set(1.06, 0.89, 1.06);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.planet = p;
      tiltGroup.add(mesh);
      clickables.push(mesh);

      // Cloud shell for Earth & Venus
      let clouds: THREE.Mesh | undefined;
      if (bundle.cloudMap) {
        const cloudGeo = new THREE.SphereGeometry(p.radius * 1.028, 40, 30);
        const cloudMat = new THREE.MeshStandardMaterial({
          map: bundle.cloudMap,
          transparent: true,
          depthWrite: false,
          roughness: 0.9,
        });
        geometries.push(cloudGeo);
        materials.push(cloudMat);
        clouds = new THREE.Mesh(cloudGeo, cloudMat);
        tiltGroup.add(clouds);
      }

      // Soft translucent atmosphere rim glow for planets with atmospheres
      const atmoColors: Record<string, number> = {
        venus: 0xfde047,
        earth: 0x38bdf8,
        mars: 0xfb923c,
        uranus: 0x67e8f9,
        neptune: 0x60a5fa,
      };
      if (atmoColors[p.id]) {
        const atmoGeo = new THREE.SphereGeometry(p.radius * 1.08, 32, 24);
        const atmoMat = new THREE.MeshBasicMaterial({
          color: atmoColors[p.id],
          transparent: true,
          opacity: p.id === 'mars' ? 0.1 : 0.16,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        geometries.push(atmoGeo);
        materials.push(atmoMat);
        tiltGroup.add(new THREE.Mesh(atmoGeo, atmoMat));
      }

      // Rings with crisp radial UV mapping (Saturn rich multi-band, Uranus vertical ice ring, Neptune thin ring)
      if (p.id === 'saturn' || p.id === 'uranus' || p.id === 'neptune') {
        const innerMul = p.id === 'saturn' ? 1.32 : p.id === 'uranus' ? 1.48 : 1.55;
        const outerMul = p.id === 'saturn' ? 2.38 : p.id === 'uranus' ? 1.92 : 1.95;
        const ringGeo = createRadialRingGeometry(p.radius * innerMul, p.radius * outerMul, 96);
        const ringMat = new THREE.MeshStandardMaterial({
          map: p.id === 'saturn' ? satRingTex : p.id === 'uranus' ? uraRingTex : nepRingTex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: p.id === 'saturn' ? 0.96 : 0.72,
          roughness: 0.65,
          depthWrite: false,
        });
        geometries.push(ringGeo);
        materials.push(ringMat);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.receiveShadow = true;
        ring.userData.planet = p;
        tiltGroup.add(ring);
        clickables.push(ring);
      }

      // Moons orbiting key planets
      const moons: { pivot: THREE.Group; speed: number }[] = [];
      const addMoon = (orbitDist: number, scale: number, hexColor: number, speed: number, inclination: number, isAsteroid = false, startAngle = 0) => {
        const pivot = new THREE.Group();
        pivot.rotation.z = inclination;
        pivot.rotation.y = startAngle;
        const mMat = new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.9 });
        materials.push(mMat);
        const mMesh = new THREE.Mesh(isAsteroid ? moonPhobosGeo : moonGeo, mMat);
        mMesh.scale.setScalar(scale);
        mMesh.position.set(orbitDist, 0, 0);
        mMesh.castShadow = true;
        mMesh.receiveShadow = true;
        pivot.add(mMesh);
        pg.add(pivot);
        moons.push({ pivot, speed });
      };

      if (p.id === 'earth') {
        addMoon(p.radius * 2.1, 1.35, 0xd4d4d8, 1.25, 0.12, false, 0.6);
      } else if (p.id === 'mars') {
        addMoon(p.radius * 1.75, 1.0, 0xa8a29e, 1.9, 0.08, true, 0.2);
        addMoon(p.radius * 2.35, 0.75, 0x78716c, 1.15, -0.15, true, 2.4);
      } else if (p.id === 'jupiter') {
        addMoon(p.radius * 1.75, 1.05, 0xfef08a, 1.75, 0.03, false, 0.0); // Io
        addMoon(p.radius * 2.2, 0.95, 0xe2e8f0, 1.2, 0.04, false, 2.1); // Europa
        addMoon(p.radius * 2.7, 1.35, 0xa8a29e, 0.75, -0.02, false, 4.3); // Ganymede
      } else if (p.id === 'saturn') {
        addMoon(p.radius * 2.85, 1.4, 0xfbbf24, 0.7, 0.42, false, 1.1); // Titan
      } else if (p.id === 'uranus') {
        addMoon(p.radius * 2.4, 0.8, 0xcbd5e1, 1.1, 1.65, false, 0.7);
      } else if (p.id === 'neptune') {
        addMoon(p.radius * 2.45, 1.1, 0xfecdd3, -0.95, 0.45, false, 2.0); // Triton retrograde!
      }

      // Selection Halo
      const haloGeo = new THREE.RingGeometry(p.radius * 1.28, p.radius * 1.44, 48);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      geometries.push(haloGeo);
      materials.push(haloMat);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.name = 'halo';
      halo.visible = false;
      pg.add(halo);

      scene.add(pg);
      planetRigs.push({
        data: p,
        group: pg,
        tiltGroup,
        mesh,
        clouds,
        moons,
        angle: idx * 0.85,
        spinSpeed: p.id === 'venus' ? -0.35 : p.id === 'jupiter' || p.id === 'saturn' ? 1.35 : 0.85,
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let yaw = 0.35;
    let pitch = 0.46;
    let dragging = false;
    let moved = 0;
    let lx = 0;
    let ly = 0;
    let lastPinchDist = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lx = e.clientX;
      ly = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      moved += Math.abs(dx) + Math.abs(dy);
      lx = e.clientX;
      ly = e.clientY;
      if (moved > 5) {
        yaw -= dx * 0.0065;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.0048, -0.65, 1.35);
      }
    };
    const onUp = (e: PointerEvent) => {
      const wasClick = moved < 8;
      dragging = false;
      if (!wasClick) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0 && hits[0].object.userData.planet) {
        handleSelectPlanetRef.current(hits[0].object.userData.planet as PlanetData);
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomScaleRef.current = THREE.MathUtils.clamp(
        zoomScaleRef.current * (1 + e.deltaY * 0.0011),
        0.52,
        2.1
      );
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (lastPinchDist > 0) {
          zoomScaleRef.current = THREE.MathUtils.clamp(
            zoomScaleRef.current * (lastPinchDist / dist),
            0.52,
            2.1
          );
        }
        lastPinchDist = dist;
      }
    };
    const onTouchEnd = () => {
      lastPinchDist = 0;
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd);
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

    // Pre-allocated vectors for smooth camera tracking
    const currentLook = new THREE.Vector3(0, 0, 0);
    const desiredLook = new THREE.Vector3(0, 0, 0);
    let currentDist = 28;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.06);
      const speedScale = calmRef.current ? 0.14 : inspectIdRef.current ? 0.18 : 0.44;

      sunMesh.rotation.y += dt * 0.15;

      // Orbit Asteroid Belt
      for (let i = 0; i < astCount; i++) {
        const a = astData[i];
        a.angle += a.speed * dt * speedScale;
        dummy.position.set(Math.cos(a.angle) * a.r, a.y, Math.sin(a.angle) * a.r);
        dummy.rotation.set(a.rot + a.angle * 2, a.angle * 3, a.rot);
        dummy.scale.set(a.sx, a.sy, a.sz);
        dummy.updateMatrix();
        asteroidBelt.setMatrixAt(i, dummy.matrix);
      }
      asteroidBelt.instanceMatrix.needsUpdate = true;

      let inspectedRig: PlanetRig | null = null;
      planetRigs.forEach((pm) => {
        pm.angle += pm.data.orbitSpeed * dt * speedScale;
        pm.group.position.set(
          Math.cos(pm.angle) * pm.data.orbitRadius,
          0,
          Math.sin(pm.angle) * pm.data.orbitRadius
        );
        pm.mesh.rotation.y += dt * pm.spinSpeed;
        if (pm.clouds) pm.clouds.rotation.y += dt * pm.spinSpeed * 1.18;

        pm.moons.forEach((m) => {
          m.pivot.rotation.y += dt * m.speed * (calmRef.current ? 0.35 : 0.85);
        });

        const halo = pm.group.getObjectByName('halo');
        if (halo) {
          halo.visible =
            pm.data.id === inspectIdRef.current ||
            (modeRef.current === 'explore' && pm.data.id === selectedIdRef.current);
        }

        if (pm.data.id === inspectIdRef.current) {
          inspectedRig = pm;
        }
      });

      // Smoothly transition camera target & zoom between Solar System and Inspected Planet
      let targetDist = 28 * zoomScaleRef.current;
      if (inspectedRig) {
        const rig = inspectedRig as PlanetRig;
        desiredLook.copy(rig.group.position);
        const ringPad = rig.data.hasRings ? 1.5 : 1.0;
        targetDist = (rig.data.radius * 3.8 * ringPad + 1.1) * zoomScaleRef.current;
      } else {
        desiredLook.set(0, 0, 0);
      }

      const dampLambda = 6.5;
      currentLook.x = THREE.MathUtils.damp(currentLook.x, desiredLook.x, dampLambda, dt);
      currentLook.y = THREE.MathUtils.damp(currentLook.y, desiredLook.y, dampLambda, dt);
      currentLook.z = THREE.MathUtils.damp(currentLook.z, desiredLook.z, dampLambda, dt);
      currentDist = THREE.MathUtils.damp(currentDist, targetDist, dampLambda, dt);

      camera.position.set(
        currentLook.x + Math.sin(yaw) * Math.cos(pitch) * currentDist,
        currentLook.y + Math.sin(pitch) * currentDist,
        currentLook.z + Math.cos(yaw) * Math.cos(pitch) * currentDist
      );
      camera.lookAt(currentLook);

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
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
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      if (envRt) envRt.dispose();
      if (pmrem) pmrem.dispose();
      renderer.dispose();
      if (el.parentNode === container) container.removeChild(el);
    };
  }, []);

  const switchMode = (nextMode: PlanetMode, msg: string) => {
    setMode(nextMode);
    setQuizIndex(0);
    setQuizDone(false);
    setRoundSeed((s) => s + 1);
    setPetMsg(msg);
    if (nextMode !== 'explore') {
      setInspectingPlanetId(null);
      zoomScaleRef.current = 1.0;
    }
  };

  const inspectedPlanet = useMemo(
    () => PLANETS_DATA.find((p) => p.id === inspectingPlanetId) ?? null,
    [inspectingPlanetId]
  );

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-indigo-950 via-slate-900 to-purple-950 text-white p-4 sm:p-6 flex flex-col">
      <CelebrationBurst
        triggerKey={burstKey}
        label={burstLabel}
        streak={streak}
        calmMotion={accessibility.calmMotion}
      />
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 mb-4">
        <ToyButton color="white" size="md" onClick={onBack}>
          <ArrowLeft className="w-5 h-5 text-indigo-600" />
          Volver al Parque 3D
        </ToyButton>

        <div className="flex flex-wrap items-center gap-2">
          <ToyButton
            color={mode === 'explore' ? 'indigo' : 'slate'}
            size="sm"
            onClick={() => switchMode('explore', '¡Toca cualquier planeta para inspeccionarlo de cerca!')}
          >
            <Compass className="w-4 h-4" />
            Explorar 3D
          </ToyButton>
          <ToyButton
            color={mode === 'quiz' ? 'amber' : 'slate'}
            size="sm"
            onClick={() => switchMode('quiz', '¡10 Pistas Espaciales aleatorias! Usa 🔍 para inspeccionar sin responder.')}
          >
            <Rocket className="w-4 h-4" />
            Pistas (10)
          </ToyButton>
          <ToyButton
            color={mode === 'order' ? 'emerald' : 'slate'}
            size="sm"
            onClick={() => switchMode('order', '¡10 Retos de Órbitas desde el Sol!')}
          >
            <ListOrdered className="w-4 h-4" />
            Órbitas (10)
          </ToyButton>
          <ToyButton
            color={mode === 'compare' ? 'rose' : 'slate'}
            size="sm"
            onClick={() => switchMode('compare', '¡10 Récords del Sistema Solar!')}
          >
            <GitCompareArrows className="w-4 h-4" />
            Récords (10)
          </ToyButton>
        </div>

        {mode !== 'explore' && (
          <DifficultySelector
            value={difficulty}
            unlockedLevels={unlockedLevels}
            onLockedClick={(lvl) => {
              setReaction('thinking');
              setPetMsg(
                `El nivel ${lvl === 'medium' ? 'Medio' : 'Difícil'} está bloqueado. ¡Completa primero el nivel Fácil!`
              );
            }}
            onChange={(lvl) => {
              setDifficulty(lvl);
              setQuizIndex(0);
              setQuizDone(false);
              setRoundSeed((s) => s + 1);
            }}
          />
        )}
      </div>

      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative h-[340px] sm:h-[430px] rounded-3xl overflow-hidden border-4 border-indigo-400/60 bg-slate-950 shadow-xl">
            <div ref={mountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

            {/* Top-left Camera / Inspection Bar (solid opaque surface — no backdrop-blur over WebGL) */}
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="bg-slate-900 border-2 border-indigo-400/60 rounded-2xl px-3.5 py-2 text-xs font-extrabold text-indigo-100 shadow-lg pointer-events-auto flex items-center gap-2">
                <Search className="w-4 h-4 text-sky-300 shrink-0" />
                {inspectedPlanet ? (
                  <span>
                    Inspeccionando: <strong className="text-amber-300">{inspectedPlanet.nameEs}</strong> · Arrastra para rotar 360°
                  </span>
                ) : (
                  <span>Arrastra para orbitar · Rueda para zoom · Toca un planeta</span>
                )}
              </div>

              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  title="Acercar"
                  onClick={() => {
                    soundEngine.playUiClick();
                    zoomScaleRef.current = THREE.MathUtils.clamp(zoomScaleRef.current * 0.78, 0.52, 2.1);
                  }}
                  className="bg-slate-900 hover:bg-slate-800 border-2 border-indigo-400/60 rounded-xl p-2 text-indigo-100 shadow-md cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Alejar"
                  onClick={() => {
                    soundEngine.playUiClick();
                    zoomScaleRef.current = THREE.MathUtils.clamp(zoomScaleRef.current * 1.25, 0.52, 2.1);
                  }}
                  className="bg-slate-900 hover:bg-slate-800 border-2 border-indigo-400/60 rounded-xl p-2 text-indigo-100 shadow-md cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                {inspectedPlanet ? (
                  <>
                    <button
                      type="button"
                      title="Planeta anterior"
                      onClick={() => stepInspectedPlanet(-1)}
                      className="bg-slate-900 hover:bg-slate-800 border-2 border-indigo-400/60 rounded-xl p-2 text-indigo-100 shadow-md cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Planeta siguiente"
                      onClick={() => stepInspectedPlanet(1)}
                      className="bg-slate-900 hover:bg-slate-800 border-2 border-indigo-400/60 rounded-xl p-2 text-indigo-100 shadow-md cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <ToyButton color="sky" size="sm" onClick={resetSolarView}>
                      <Globe2 className="w-4 h-4" />
                      Ver Sistema Solar
                    </ToyButton>
                  </>
                ) : (
                  <ToyButton
                    color="indigo"
                    size="sm"
                    onClick={() => inspectPlanet(selectedPlanet, mode === 'explore')}
                  >
                    <Search className="w-4 h-4" />
                    Inspeccionar {selectedPlanet.nameEs}
                  </ToyButton>
                )}
              </div>
            </div>
          </div>

          {/* Textured & Shaped Planet Option Cards */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {PLANETS_DATA.map((p) => {
              const isHighlighted =
                p.id === inspectingPlanetId || (selectedPlanet.id === p.id && mode === 'explore');
              return (
                <div
                  key={p.id}
                  onClick={() => handleSelectPlanetRef.current(p)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectPlanetRef.current(p);
                    }
                  }}
                  className={`relative p-2 pt-3 rounded-2xl border-2 border-b-[5px] flex flex-col items-center gap-1 transition-all active:border-b-2 active:translate-y-[3px] cursor-pointer select-none ${
                    isHighlighted
                      ? 'bg-indigo-600 border-amber-300 shadow-lg'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-950'
                  }`}
                >
                  <button
                    type="button"
                    title={`Inspeccionar ${p.nameEs} en 3D`}
                    onClick={(e) => {
                      e.stopPropagation();
                      inspectPlanet(p, mode === 'explore');
                    }}
                    className={`absolute top-1 right-1 w-6 h-6 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      inspectingPlanetId === p.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-950/75 hover:bg-sky-500 text-sky-200 hover:text-white'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                  <PlanetEmblem planet={p} size={52} />
                  <span className="text-xs font-extrabold truncate max-w-full">{p.nameEs}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white text-slate-900 rounded-3xl border-3 border-b-[6px] border-indigo-300 p-5 flex flex-col items-center justify-between gap-4 shadow-xl">
          <div className="w-full flex flex-col items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-100 border-2 border-indigo-300 text-indigo-900 text-xs font-black tracking-wide">
              👩‍🚀 Modo Astronauta Espacial
            </span>
            <KiboCompanionWidget
              customization={customization}
              reaction={reaction}
              calmMotion={accessibility.calmMotion}
              message={petMsg}
              size="sm"
              astronautSuit={true}
              onTapPet={() => {
                soundEngine.playPetGiggle();
                setReaction('happy');
              }}
            />
          </div>

          {mode === 'explore' ? (
            <div className="w-full bg-indigo-50 border-2 border-b-4 border-indigo-200 rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-2xl font-extrabold text-indigo-950">{selectedPlanet.nameEs}</h3>
                <div className="flex items-center gap-1.5">
                  <ToyButton
                    color="sky"
                    size="sm"
                    onClick={() =>
                      inspectingPlanetId === selectedPlanet.id
                        ? resetSolarView()
                        : inspectPlanet(selectedPlanet, false)
                    }
                    title={inspectingPlanetId === selectedPlanet.id ? 'Vista general' : 'Acercar en 3D'}
                  >
                    <Search className="w-4 h-4" />
                  </ToyButton>
                  <ToyButton
                    color="indigo"
                    size="sm"
                    onClick={() =>
                      speakText(`${selectedPlanet.nameEs}. ${selectedPlanet.funFactEs}`, 'es-ES', muted)
                    }
                    title="Escuchar dato"
                  >
                    <Volume2 className="w-4 h-4" />
                  </ToyButton>
                </div>
              </div>
              <p className="text-xs font-extrabold text-indigo-700">
                {selectedPlanet.typeEs} · {selectedPlanet.moons}{' '}
                {selectedPlanet.moons === 1 ? 'luna' : 'lunas'}
                {accessibility.bilingualHints ? ` · EN: ${selectedPlanet.nameEn}` : ''}
              </p>
              <p className="text-sm font-bold text-slate-700 leading-relaxed">
                {selectedPlanet.funFactEs}
              </p>
            </div>
          ) : quizDone ? (
            <div className="w-full bg-amber-50 border-2 border-b-4 border-amber-300 rounded-2xl p-5 text-center flex flex-col items-center gap-3">
              <Trophy className="w-12 h-12 text-amber-500" />
              <h3 className="text-2xl font-extrabold text-slate-900">¡10 Retos Cumplidos!</h3>
              <div className="inline-flex items-center gap-2 font-extrabold text-amber-700">
                <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                +{difficulty === 'hard' ? 40 : difficulty === 'medium' ? 30 : 22} ⭐ · +
                {difficulty === 'hard' ? 15 : difficulty === 'medium' ? 10 : 6} 💎
              </div>
              {difficulty === 'easy' && (
                <ToyButton
                  color="rose"
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setDifficulty('hard');
                    setQuizIndex(0);
                    setQuizDone(false);
                    setRoundSeed((s) => s + 1);
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                  ¡Probar Nivel Difícil!
                </ToyButton>
              )}
              <ToyButton
                color="indigo"
                size="md"
                className="w-full"
                onClick={() => {
                  setQuizIndex(0);
                  setQuizDone(false);
                  setRoundSeed((s) => s + 1);
                }}
              >
                10 Retos Nuevos
              </ToyButton>
            </div>
          ) : currentChallenge ? (
            <div className="w-full bg-amber-50 border-2 border-b-4 border-amber-300 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-extrabold text-amber-800">
                <span>
                  Reto {quizIndex + 1} / {quizDeck.length}
                </span>
                <ToyButton
                  color="amber"
                  size="sm"
                  onClick={() => speakText(currentChallenge.promptEs, 'es-ES', muted)}
                >
                  <Volume2 className="w-4 h-4" />
                </ToyButton>
              </div>
              <p className="text-base font-extrabold text-slate-900 leading-snug">
                {currentChallenge.promptEs}
              </p>
              <p className="text-xs font-bold text-slate-600">
                Toca el planeta correcto en la escena 3D o en las tarjetas de abajo (usa 🔍 para acercarlo primero).
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
