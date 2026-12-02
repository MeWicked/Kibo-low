import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eraser,
  Eye,
  EyeOff,
  FlipHorizontal2,
  PaintBucket,
  Paintbrush,
  Rainbow,
  Save,
  Shapes,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { AccessibilitySettings, PetCustomization, PetReaction, SavedArtwork } from '../../types/game';
import { soundEngine, speakText } from '../../utils/soundEffects';
import { isCanvasBlank, validateArtworkTitle } from '../../utils/validation';
import { CelebrationBurst } from '../ui/CelebrationBurst';
import { ToyButton } from '../ui/ToyButton';

interface Props {
  customization: PetCustomization;
  accessibility: AccessibilitySettings;
  artworks: SavedArtwork[];
  onSaveArtwork: (title: string, dataUrl: string) => void;
  onEarnAcademyBonus?: (starsEarned: number, gemsEarned: number) => void;
  onBack: () => void;
}

const PALETTE = [
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#4ADE80',
  '#22C55E',
  '#06B6D4',
  '#38BDF8',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#FB7185',
  '#A16207',
  '#CBD5E1',
  '#64748B',
  '#1E293B',
  '#FFFFFF',
];

const STICKERS = [
  '⭐',
  '🚀',
  '🪐',
  '❤️',
  '🌈',
  '🦄',
  '🦖',
  '🍎',
  '🌸',
  '🎨',
  '🐱',
  '👑',
  '💎',
  '🦋',
  '⚽',
  '🎸',
  '🦜',
  '🍦',
];

type BgId = 'white' | 'sky' | 'space' | 'grid';
type ToolId = 'brush' | 'rainbow' | 'spray' | 'fill' | 'shape' | 'sticker' | 'eraser';
type ShapeKind = 'star' | 'heart' | 'circle' | 'triangle' | 'square' | 'diamond';

interface GuidedLesson {
  id: string;
  title: string;
  emoji: string;
  steps: {
    instructionEs: string;
    drawStep: (ctx: CanvasRenderingContext2D, cx: number, cy: number) => void;
  }[];
}

const GUIDED_LESSONS: GuidedLesson[] = [
  {
    id: 'neko',
    title: 'Gato Neko',
    emoji: '🐱',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja un círculo grande y suave para la cabeza del gatito.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx, cy - 35, 86, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 2: Agrega dos orejitas triangulares arriba de la cabeza.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 72, cy - 82);
          ctx.lineTo(cx - 88, cy - 165);
          ctx.lineTo(cx - 22, cy - 115);
          ctx.moveTo(cx + 72, cy - 82);
          ctx.lineTo(cx + 88, cy - 165);
          ctx.lineTo(cx + 22, cy - 115);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Dibuja el cuerpito ovalado abajo con sus dos patitas.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy + 108, 68, 72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx - 34, cy + 172, 20, 0, Math.PI * 2);
          ctx.arc(cx + 34, cy + 172, 20, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 4: Traza la carita feliz: ojitos, nariz triangular, boca ":3" y bigotes.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx - 30, cy - 42, 11, 0, Math.PI * 2);
          ctx.arc(cx + 30, cy - 42, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, cy - 22);
          ctx.lineTo(cx - 10, cy - 32);
          ctx.lineTo(cx + 10, cy - 32);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx - 12, cy - 12, 12, 0, Math.PI);
          ctx.arc(cx + 12, cy - 12, 12, 0, Math.PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - 58, cy - 30);
          ctx.lineTo(cx - 105, cy - 38);
          ctx.moveTo(cx - 58, cy - 18);
          ctx.lineTo(cx - 105, cy - 14);
          ctx.moveTo(cx + 58, cy - 30);
          ctx.lineTo(cx + 105, cy - 38);
          ctx.moveTo(cx + 58, cy - 18);
          ctx.lineTo(cx + 105, cy - 14);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Añade la cola curvada de gato, el cascabel y rayitas de tigre!',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx + 62, cy + 125);
          ctx.bezierCurveTo(cx + 145, cy + 110, cx + 150, cy + 10, cx + 105, cy + 25);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy + 48, 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, cy - 115);
          ctx.lineTo(cx, cy - 90);
          ctx.moveTo(cx - 16, cy - 110);
          ctx.lineTo(cx - 12, cy - 88);
          ctx.moveTo(cx + 16, cy - 110);
          ctx.lineTo(cx + 12, cy - 88);
          ctx.stroke();
        },
      },
    ],
  },
  {
    id: 'lumi',
    title: 'Lumi Loro',
    emoji: '🦜',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja la cabeza redonda de Lumi Loro en el centro.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx, cy - 55, 62, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 2: Dibuja su pico curvo y su penacho de plumas arriba.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx + 42, cy - 68);
          ctx.quadraticCurveTo(cx + 112, cy - 60, cx + 82, cy - 18);
          ctx.quadraticCurveTo(cx + 62, cy - 38, cx + 44, cy - 40);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 115);
          ctx.quadraticCurveTo(cx - 32, cy - 165, cx - 55, cy - 145);
          ctx.moveTo(cx + 4, cy - 116);
          ctx.quadraticCurveTo(cx - 8, cy - 175, cx - 28, cy - 162);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Dibuja su cuerpo esbelto ovalado con la gema en el pecho.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy + 68, 52, 78, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, cy + 32);
          ctx.lineTo(cx + 18, cy + 58);
          ctx.lineTo(cx, cy + 84);
          ctx.lineTo(cx - 18, cy + 58);
          ctx.closePath();
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 4: Añade ojito brillante, sus dos alas desplegadas y patitas.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx + 16, cy - 64, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cx - 86, cy + 52, 46, 20, -0.35, 0, Math.PI * 2);
          ctx.ellipse(cx + 86, cy + 52, 46, 20, 0.35, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx - 22, cy + 144);
          ctx.lineTo(cx - 22, cy + 178);
          ctx.moveTo(cx + 22, cy + 144);
          ctx.lineTo(cx + 22, cy + 178);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Termina con sus plumas largas de cola abajo!',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 18, cy + 140);
          ctx.lineTo(cx - 48, cy + 215);
          ctx.moveTo(cx, cy + 146);
          ctx.lineTo(cx, cy + 228);
          ctx.moveTo(cx + 18, cy + 140);
          ctx.lineTo(cx + 42, cy + 212);
          ctx.stroke();
        },
      },
    ],
  },
  {
    id: 'rocket',
    title: 'Cohete',
    emoji: '🚀',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja el cuerpo puntiagudo del cohete.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 165);
          ctx.quadraticCurveTo(cx + 78, cy - 35, cx + 56, cy + 92);
          ctx.lineTo(cx - 56, cy + 92);
          ctx.quadraticCurveTo(cx - 78, cy - 35, cx, cy - 165);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 2: Dibuja la punta superior y la ventana redonda espacial.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 46, cy - 75);
          ctx.lineTo(cx + 46, cy - 75);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy - 10, 34, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Agrega las dos aletas laterales para volar estable.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 56, cy + 35);
          ctx.lineTo(cx - 112, cy + 125);
          ctx.lineTo(cx - 52, cy + 92);
          ctx.moveTo(cx + 56, cy + 35);
          ctx.lineTo(cx + 112, cy + 125);
          ctx.lineTo(cx + 52, cy + 92);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 4: ¡Dibuja las llamas de fuego saliendo del propulsor!',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 34, cy + 92);
          ctx.lineTo(cx - 24, cy + 158);
          ctx.lineTo(cx, cy + 125);
          ctx.lineTo(cx + 24, cy + 165);
          ctx.lineTo(cx + 34, cy + 92);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Decora el espacio alrededor con estrellas y un mini planeta!',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx - 165, cy - 85, 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + 165, cy - 95, 16, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
    ],
  },
  {
    id: 'dino',
    title: 'Dinosaurio',
    emoji: '🦕',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja un óvalo grande para el cuerpo del dinosaurio.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx + 15, cy + 55, 105, 68, 0, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 2: Saca un cuello largo y curvo hacia arriba con su cabecita.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 75, cy + 25);
          ctx.quadraticCurveTo(cx - 115, cy - 90, cx - 105, cy - 135);
          ctx.arc(cx - 125, cy - 135, 34, 0, Math.PI * 1.4, true);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Dibuja la cola larga hacia el otro lado y sus cuatro patas.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx + 115, cy + 40);
          ctx.quadraticCurveTo(cx + 195, cy + 65, cx + 210, cy + 95);
          ctx.quadraticCurveTo(cx + 155, cy + 105, cx + 100, cy + 95);
          ctx.stroke();
          ctx.strokeRect(cx - 58, cy + 115, 32, 62);
          ctx.strokeRect(cx + 42, cy + 115, 32, 62);
        },
      },
      {
        instructionEs: 'Paso 4: Añade ojito alegre, sonrisa y manchitas en el lomo.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx - 128, cy - 142, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx - 5, cy + 38, 16, 0, Math.PI * 2);
          ctx.arc(cx + 48, cy + 45, 22, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Pon triángulos suaves en el cuello y hojitas para que coma!',
        drawStep: (ctx, cx, cy) => {
          for (let i = 0; i < 4; i++) {
            const py = cy - 110 + i * 32;
            ctx.beginPath();
            ctx.moveTo(cx - 88, py);
            ctx.lineTo(cx - 64, py + 12);
            ctx.lineTo(cx - 86, py + 24);
            ctx.stroke();
          }
        },
      },
    ],
  },
  {
    id: 'robot',
    title: 'Robot Amigo',
    emoji: '🤖',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja una cabeza cuadrada con esquinas suaves.',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 72, cy - 145, 144, 102);
        },
      },
      {
        instructionEs: 'Paso 2: Agrega antena arriba y dos ojos luminosos.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 145);
          ctx.lineTo(cx, cy - 182);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy - 190, 12, 0, Math.PI * 2);
          ctx.arc(cx - 32, cy - 102, 16, 0, Math.PI * 2);
          ctx.arc(cx + 32, cy - 102, 16, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Dibuja el torso rectangular con un corazón o pantalla en el centro.',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 86, cy - 30, 172, 138);
          ctx.strokeRect(cx - 46, cy - 2, 92, 62);
        },
      },
      {
        instructionEs: 'Paso 4: Dibuja los brazos articulados con pinzas.',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 140, cy - 14, 52, 28);
          ctx.strokeRect(cx + 88, cy - 14, 52, 28);
        },
      },
      {
        instructionEs: 'Paso 5: ¡Añade piernas y botones de colores en el pecho!',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 56, cy + 110, 40, 68);
          ctx.strokeRect(cx + 16, cy + 110, 40, 68);
        },
      },
    ],
  },
  {
    id: 'butterfly',
    title: 'Mariposa',
    emoji: '🦋',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja el cuerpo delgado en el centro y su cabecita.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy + 10, 18, 95, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy - 102, 24, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 2: Dibuja dos alas grandes superiores simétricas.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx - 105, cy - 45, 92, 65, -0.35, 0, Math.PI * 2);
          ctx.ellipse(cx + 105, cy - 45, 92, 65, 0.35, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Dibuja dos alas redondeadas abajo.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx - 82, cy + 68, 66, 54, 0.35, 0, Math.PI * 2);
          ctx.ellipse(cx + 82, cy + 68, 66, 54, -0.35, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 4: Añade antenitas curvas con puntas redondas.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 124);
          ctx.quadraticCurveTo(cx - 48, cy - 175, cx - 64, cy - 165);
          ctx.moveTo(cx + 10, cy - 124);
          ctx.quadraticCurveTo(cx + 48, cy - 175, cx + 64, cy - 165);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Decora las alas con círculos y corazones de colores!',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx - 115, cy - 52, 24, 0, Math.PI * 2);
          ctx.arc(cx + 115, cy - 52, 24, 0, Math.PI * 2);
          ctx.arc(cx - 82, cy + 72, 18, 0, Math.PI * 2);
          ctx.arc(cx + 82, cy + 72, 18, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
    ],
  },
  {
    id: 'saturn',
    title: 'Planeta Saturno',
    emoji: '🪐',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja una esfera grande para el planeta.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx, cy, 92, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 2: Dibuja el anillo gigante inclinado rodeando a Saturno.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 188, 46, -0.22, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 3: Dibuja un segundo anillo brillante paralelo.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 162, 34, -0.22, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 4: Añade franjas de nubes y una carita kawaii opcional.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 75, cy - 35);
          ctx.quadraticCurveTo(cx, cy - 22, cx + 75, cy - 35);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Agrega lunas flotantes y estrellas luminosas!',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx - 175, cy - 115, 22, 0, Math.PI * 2);
          ctx.arc(cx + 180, cy + 95, 16, 0, Math.PI * 2);
          ctx.stroke();
        },
      },
    ],
  },
  {
    id: 'castle',
    title: 'Castillo',
    emoji: '🏰',
    steps: [
      {
        instructionEs: 'Paso 1: Dibuja el muro rectangular grande del centro.',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 110, cy - 10, 220, 145);
        },
      },
      {
        instructionEs: 'Paso 2: Agrega dos torres altas a la izquierda y derecha.',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 165, cy - 85, 55, 220);
          ctx.strokeRect(cx + 110, cy - 85, 55, 220);
        },
      },
      {
        instructionEs: 'Paso 3: Pon techos triangulares puntiagudos y banderas arriba.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.moveTo(cx - 172, cy - 85);
          ctx.lineTo(cx - 137, cy - 155);
          ctx.lineTo(cx - 102, cy - 85);
          ctx.moveTo(cx + 102, cy - 85);
          ctx.lineTo(cx + 137, cy - 155);
          ctx.lineTo(cx + 172, cy - 85);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 4: Dibuja la gran puerta arqueada de madera.',
        drawStep: (ctx, cx, cy) => {
          ctx.beginPath();
          ctx.arc(cx, cy + 135, 42, Math.PI, 0);
          ctx.stroke();
        },
      },
      {
        instructionEs: 'Paso 5: ¡Termina con la torre central, ventanas y nubes!',
        drawStep: (ctx, cx, cy) => {
          ctx.strokeRect(cx - 42, cy - 95, 84, 85);
          ctx.beginPath();
          ctx.moveTo(cx - 48, cy - 95);
          ctx.lineTo(cx, cy - 165);
          ctx.lineTo(cx + 48, cy - 95);
          ctx.stroke();
        },
      },
    ],
  },
];

function paintCanvasBackground(ctx: CanvasRenderingContext2D, w: number, h: number, bg: BgId) {
  if (bg === 'sky') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#BAE6FD');
    g.addColorStop(0.72, '#E0F2FE');
    g.addColorStop(1, '#BBF7D0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (bg === 'space') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0F172A');
    g.addColorStop(1, '#312E81');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FEF08A';
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.arc((i * 173 + 29) % w, (i * 97 + 19) % h, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (bg === 'grid') {
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(startX)));
  const y0 = Math.max(0, Math.min(h - 1, Math.floor(startY)));
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const startIdx = (y0 * w + x0) * 4;
  const tr = d[startIdx];
  const tg = d[startIdx + 1];
  const tb = d[startIdx + 2];
  const [fr, fg, fb] = hexToRgb(fillHex);
  if (Math.abs(tr - fr) < 8 && Math.abs(tg - fg) < 8 && Math.abs(tb - fb) < 8) return;

  const visited = new Uint8Array(w * h);
  const stack: number[] = [x0 + y0 * w];
  const tol = 36;

  while (stack.length > 0) {
    const p = stack.pop()!;
    if (visited[p]) continue;
    const i = p * 4;
    if (
      Math.abs(d[i] - tr) > tol ||
      Math.abs(d[i + 1] - tg) > tol ||
      Math.abs(d[i + 2] - tb) > tol
    ) {
      continue;
    }
    visited[p] = 1;
    d[i] = fr;
    d[i + 1] = fg;
    d[i + 2] = fb;
    d[i + 3] = 255;

    const px = p % w;
    const py = (p - px) / w;
    if (px > 0) stack.push(p - 1);
    if (px < w - 1) stack.push(p + 1);
    if (py > 0) stack.push(p - w);
    if (py < h - 1) stack.push(p + w);
  }
  ctx.putImageData(img, 0, 0);
}

export const CreativeStudioGame: React.FC<Props> = ({
  customization,
  accessibility,
  artworks,
  onSaveArtwork,
  onEarnAcademyBonus,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const guideCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [studioMode, setStudioMode] = useState<'guided' | 'free'>('guided');
  const [lessonId, setLessonId] = useState<string>('neko');
  const [stepIdx, setStepIdx] = useState(0);
  const [showGuide, setShowGuide] = useState(true);

  const [bgId, setBgId] = useState<BgId>('white');
  const [tool, setTool] = useState<ToolId>('brush');
  const [shapeKind, setShapeKind] = useState<ShapeKind>('star');
  const [mirrorMode, setMirrorMode] = useState(false);
  const [color, setColor] = useState('#3B82F6');
  const [brushSize, setBrushSize] = useState(12);
  const [activeSticker, setActiveSticker] = useState('⭐');
  const [artTitle, setArtTitle] = useState('Mi Dibujo Paso a Paso');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [reaction, setReaction] = useState<PetReaction>('idle');
  const [petMsg, setPetMsg] = useState(
    '¡Elige qué quieres dibujar y sigue las líneas guía paso a paso!'
  );
  const [burstKey, setBurstKey] = useState(0);
  const [burstLabel, setBurstLabel] = useState('¡Obra Guardada! +15 ⭐ +6 💎');

  const undoStackRef = useRef<ImageData[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hueRef = useRef(0);

  const activeLesson = GUIDED_LESSONS.find((l) => l.id === lessonId) ?? GUIDED_LESSONS[0];
  const currentGuideStep = activeLesson.steps[stepIdx] ?? activeLesson.steps[0];

  const pushUndoSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    undoStackRef.current = [...undoStackRef.current.slice(-14), snap];
    setUndoCount(undoStackRef.current.length);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || undoStackRef.current.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const last = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    setUndoCount(undoStackRef.current.length);
    ctx.putImageData(last, 0, 0);
    soundEngine.playPop();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    paintCanvasBackground(ctx, canvas.width, canvas.height, bgId);
    undoStackRef.current = [];
    setUndoCount(0);
  }, [bgId]);

  useEffect(() => {
    const gCanvas = guideCanvasRef.current;
    if (!gCanvas) return;
    const ctx = gCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, gCanvas.width, gCanvas.height);
    if (studioMode !== 'guided' || !showGuide) return;

    const cx = gCanvas.width / 2;
    const cy = gCanvas.height / 2;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    activeLesson.steps.forEach((st, idx) => {
      if (idx > stepIdx) return;
      ctx.save();
      if (idx < stepIdx) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 8]);
      }
      st.drawStep(ctx, cx, cy);
      ctx.restore();
    });
    ctx.restore();
  }, [studioMode, activeLesson, stepIdx, showGuide]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const drawShapeAt = (ctx: CanvasRenderingContext2D, px: number, py: number, size: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (shapeKind === 'circle') {
      ctx.arc(px, py, size, 0, Math.PI * 2);
    } else if (shapeKind === 'square') {
      ctx.rect(px - size, py - size, size * 2, size * 2);
    } else if (shapeKind === 'triangle') {
      ctx.moveTo(px, py - size);
      ctx.lineTo(px + size, py + size * 0.85);
      ctx.lineTo(px - size, py + size * 0.85);
      ctx.closePath();
    } else if (shapeKind === 'diamond') {
      ctx.moveTo(px, py - size * 1.15);
      ctx.lineTo(px + size * 0.85, py);
      ctx.lineTo(px, py + size * 1.15);
      ctx.lineTo(px - size * 0.85, py);
      ctx.closePath();
    } else if (shapeKind === 'star') {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? size : size * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = px + Math.cos(a) * r;
        const y = py + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    } else {
      const s = size * 0.9;
      ctx.moveTo(px, py + s * 0.45);
      ctx.bezierCurveTo(px - s * 1.2, py - s * 0.3, px - s * 0.5, py - s * 1.1, px, py - s * 0.3);
      ctx.bezierCurveTo(px + s * 0.5, py - s * 1.1, px + s * 1.2, py - s * 0.3, px, py + s * 0.45);
    }
    ctx.fill();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const pt = getCoords(e);
    pushUndoSnapshot();

    if (tool === 'fill') {
      soundEngine.playPop();
      floodFillCanvas(ctx, pt.x, pt.y, color);
      setReaction('happy');
      return;
    }

    if (tool === 'sticker') {
      soundEngine.playPop();
      ctx.font = `${brushSize * 3 + 26}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeSticker, pt.x, pt.y);
      if (mirrorMode) ctx.fillText(activeSticker, canvas.width - pt.x, pt.y);
      setReaction('happy');
      return;
    }

    if (tool === 'shape') {
      soundEngine.playPop();
      const size = brushSize * 2.1 + 16;
      drawShapeAt(ctx, pt.x, pt.y, size);
      if (mirrorMode) drawShapeAt(ctx, canvas.width - pt.x, pt.y, size);
      setReaction('happy');
      return;
    }

    isDrawingRef.current = true;
    lastPointRef.current = pt;

    if (tool === 'spray') {
      ctx.fillStyle = color;
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * brushSize * 1.8;
        ctx.beginPath();
        ctx.arc(pt.x + Math.cos(ang) * rad, pt.y + Math.sin(ang) * rad, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    const strokeCol =
      tool === 'eraser'
        ? bgId === 'space'
          ? '#0F172A'
          : '#FFFFFF'
        : tool === 'rainbow'
        ? `hsl(${hueRef.current}, 92%, 55%)`
        : color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = strokeCol;
    ctx.fill();
    if (mirrorMode) {
      ctx.beginPath();
      ctx.arc(canvas.width - pt.x, pt.y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || tool === 'sticker' || tool === 'shape' || tool === 'fill') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const pt = getCoords(e);
    const prev = lastPointRef.current ?? pt;

    if (tool === 'spray') {
      ctx.fillStyle = color;
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * brushSize * 1.8;
        ctx.beginPath();
        ctx.arc(pt.x + Math.cos(ang) * rad, pt.y + Math.sin(ang) * rad, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPointRef.current = pt;
      return;
    }

    hueRef.current = (hueRef.current + 6) % 360;
    const strokeCol =
      tool === 'eraser'
        ? bgId === 'space'
          ? '#0F172A'
          : '#FFFFFF'
        : tool === 'rainbow'
        ? `hsl(${hueRef.current}, 92%, 55%)`
        : color;

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    if (mirrorMode) {
      ctx.beginPath();
      ctx.moveTo(canvas.width - prev.x, prev.y);
      ctx.lineTo(canvas.width - pt.x, pt.y);
      ctx.stroke();
    }
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    pushUndoSnapshot();
    const ctx = canvas.getContext('2d')!;
    paintCanvasBackground(ctx, canvas.width, canvas.height, bgId);
    soundEngine.playUiClick();
    setPetMsg('¡Lienzo limpio y listo!');
  };

  const handleCompleteGuided = () => {
    soundEngine.playRoundComplete();
    window.setTimeout(() => soundEngine.playUnlock(), 420);
    setReaction('dance');
    setBurstLabel('¡Maestro Dibujante! +12 ⭐ +10 💎');
    setBurstKey((k) => k + 1);
    onEarnAcademyBonus?.(12, 10);
    setPetMsg(`¡Terminaste tu ${activeLesson.title} paso a paso! ¡Ahora guárdalo o pinta el fondo!`);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const titleCheck = validateArtworkTitle(artTitle);
    if (!titleCheck.valid) {
      soundEngine.playGentleOops();
      setTitleError(titleCheck.error ?? 'Título inválido');
      setReaction('oops');
      return;
    }
    if (isCanvasBlank(canvas)) {
      soundEngine.playGentleOops();
      setTitleError('¡Dibuja algo en el lienzo antes de guardar!');
      setReaction('thinking');
      return;
    }
    setTitleError(null);
    const dataUrl = canvas.toDataURL('image/png');
    onSaveArtwork(titleCheck.sanitized, dataUrl);
    soundEngine.playRoundComplete();
    setReaction('excited');
    setBurstLabel('¡Obra Guardada! +15 ⭐ +6 💎');
    setBurstKey((k) => k + 1);
    setPetMsg('¡Obra guardada en tu galería! +15 Estrellas y +6 Gemas.');
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-amber-200 via-pink-50 to-sky-100 p-4 sm:p-6 flex flex-col">
      <CelebrationBurst
        triggerKey={burstKey}
        label={burstLabel}
        calmMotion={accessibility.calmMotion}
      />
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 mb-3">
        <ToyButton color="white" size="md" onClick={onBack}>
          <ArrowLeft className="w-5 h-5 text-amber-600" />
          Volver al Parque 3D
        </ToyButton>

        <div className="flex flex-wrap gap-2">
          <ToyButton
            color={studioMode === 'guided' ? 'sky' : 'white'}
            size="md"
            onClick={() => setStudioMode('guided')}
          >
            <BookOpen className="w-4 h-4" />
            Academia Paso a Paso
          </ToyButton>
          <ToyButton
            color={studioMode === 'free' ? 'purple' : 'white'}
            size="md"
            onClick={() => setStudioMode('free')}
          >
            <Sparkles className="w-4 h-4" />
            Estudio Libre
          </ToyButton>
        </div>

        <ToyButton color="emerald" size="md" onClick={handleSave}>
          <Save className="w-5 h-5" />
          Guardar (+15 ⭐ +6 💎)
        </ToyButton>
      </div>

      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 bg-white rounded-3xl border-3 border-b-[6px] border-amber-300 p-4 shadow-lg flex flex-col gap-3">
          <div className="flex justify-center">
            <KiboCompanionWidget
              customization={customization}
              reaction={reaction}
              calmMotion={accessibility.calmMotion}
              message={petMsg}
              size="sm"
              onTapPet={() => {
                soundEngine.playPetGiggle();
                setReaction('happy');
              }}
            />
          </div>

          {studioMode === 'guided' && (
            <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-3 flex flex-col gap-2">
              <div className="text-xs font-extrabold text-sky-900">¿Qué quieres aprender a dibujar?</div>
              <div className="grid grid-cols-4 gap-1.5">
                {GUIDED_LESSONS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setLessonId(l.id);
                      setStepIdx(0);
                      setShowGuide(true);
                      setArtTitle(l.title);
                      setPetMsg(`¡Vamos a dibujar ${l.title} paso a paso!`);
                    }}
                    className={`py-1.5 px-1 rounded-xl border-2 text-xs font-extrabold cursor-pointer flex flex-col items-center ${
                      lessonId === l.id
                        ? 'bg-sky-500 border-sky-700 text-white'
                        : 'bg-white border-sky-200 text-slate-800'
                    }`}
                  >
                    <span className="text-lg">{l.emoji}</span>
                    <span className="truncate max-w-full text-[10px]">{l.title}</span>
                  </button>
                ))}
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-sky-200 text-xs font-extrabold text-slate-800">
                <div className="text-sky-700 mb-0.5">
                  Paso {stepIdx + 1} / {activeLesson.steps.length}
                </div>
                {currentGuideStep.instructionEs}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <ToyButton
                  color="white"
                  size="sm"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Ant.
                </ToyButton>
                {stepIdx + 1 < activeLesson.steps.length ? (
                  <ToyButton
                    color="sky"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      soundEngine.playExerciseSuccess();
                      const next = stepIdx + 1;
                      setStepIdx(next);
                      speakText(activeLesson.steps[next].instructionEs, 'es-ES', false);
                    }}
                  >
                    Siguiente Paso
                    <ArrowRight className="w-3.5 h-3.5" />
                  </ToyButton>
                ) : (
                  <ToyButton
                    color="emerald"
                    size="sm"
                    className="flex-1"
                    onClick={handleCompleteGuided}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    ¡Terminé (+10 💎)!
                  </ToyButton>
                )}
                <ToyButton
                  color="amber"
                  size="sm"
                  onClick={() => setShowGuide((g) => !g)}
                  title="Mostrar/ocultar guía"
                >
                  {showGuide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </ToyButton>
              </div>
            </div>
          )}

          {/* Background Selector */}
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'white', label: 'Blanco' },
                { id: 'sky', label: 'Cielo' },
                { id: 'space', label: 'Espacio' },
                { id: 'grid', label: 'Cuadros' },
              ] as { id: BgId; label: string }[]
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setBgId(b.id);
                }}
                className={`py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                  bgId === b.id
                    ? 'bg-amber-400 border-amber-600 text-slate-950'
                    : 'bg-slate-50 border-slate-300 text-slate-700'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Expanded Tools */}
          <div className="grid grid-cols-4 gap-1.5">
            <ToyButton color={tool === 'brush' ? 'sky' : 'slate'} size="sm" onClick={() => setTool('brush')}>
              <Paintbrush className="w-3.5 h-3.5" />
              Pincel
            </ToyButton>
            <ToyButton color={tool === 'rainbow' ? 'purple' : 'slate'} size="sm" onClick={() => setTool('rainbow')}>
              <Rainbow className="w-3.5 h-3.5" />
              Arcoíris
            </ToyButton>
            <ToyButton color={tool === 'spray' ? 'amber' : 'slate'} size="sm" onClick={() => setTool('spray')}>
              <Wand2 className="w-3.5 h-3.5" />
              Spray
            </ToyButton>
            <ToyButton color={tool === 'fill' ? 'emerald' : 'slate'} size="sm" onClick={() => setTool('fill')}>
              <PaintBucket className="w-3.5 h-3.5" />
              Relleno
            </ToyButton>
            <ToyButton color={tool === 'shape' ? 'indigo' : 'slate'} size="sm" onClick={() => setTool('shape')}>
              <Shapes className="w-3.5 h-3.5" />
              Formas
            </ToyButton>
            <ToyButton color={tool === 'sticker' ? 'rose' : 'slate'} size="sm" onClick={() => setTool('sticker')}>
              <Sparkles className="w-3.5 h-3.5" />
              Sticker
            </ToyButton>
            <ToyButton color={tool === 'eraser' ? 'rose' : 'slate'} size="sm" onClick={() => setTool('eraser')}>
              <Eraser className="w-3.5 h-3.5" />
              Borrar
            </ToyButton>
            <ToyButton
              color={mirrorMode ? 'emerald' : 'white'}
              size="sm"
              onClick={() => setMirrorMode((m) => !m)}
              title="Dibujo en Espejo"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              Espejo
            </ToyButton>
          </div>

          {tool === 'shape' && (
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'star', label: '⭐ Estrella' },
                  { id: 'heart', label: '❤️ Corazón' },
                  { id: 'circle', label: '⚪ Círculo' },
                  { id: 'triangle', label: '🔺 Triángulo' },
                  { id: 'square', label: '🟦 Cuadro' },
                  { id: 'diamond', label: '💎 Rombo' },
                ] as { id: ShapeKind; label: string }[]
              ).map((s) => (
                <ToyButton
                  key={s.id}
                  color={shapeKind === s.id ? 'amber' : 'white'}
                  size="sm"
                  onClick={() => setShapeKind(s.id)}
                >
                  {s.label}
                </ToyButton>
              ))}
            </div>
          )}

          {tool === 'sticker' ? (
            <div className="grid grid-cols-6 gap-1.5">
              {STICKERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActiveSticker(s);
                  }}
                  className={`h-9 rounded-xl text-xl flex items-center justify-center cursor-pointer border-2 ${
                    activeSticker === s ? 'bg-purple-100 border-purple-500' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-8 gap-1.5">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setColor(c);
                    if (tool === 'eraser') setTool('brush');
                  }}
                  style={{ backgroundColor: c }}
                  className={`h-8 rounded-lg border-2 cursor-pointer ${
                    color === c && tool !== 'eraser' ? 'border-slate-900 scale-110 shadow' : 'border-slate-300'
                  }`}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs font-extrabold text-slate-600 mb-1">
              <span>Tamaño</span>
              <span>{brushSize}px</span>
            </div>
            <input
              type="range"
              min={4}
              max={34}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              maxLength={28}
              value={artTitle}
              onChange={(e) => {
                const val = e.target.value;
                setArtTitle(val);
                const check = validateArtworkTitle(val);
                setTitleError(check.valid ? null : check.error ?? null);
              }}
              placeholder="Título de tu obra"
              className={`flex-1 px-3 py-2 rounded-xl border-2 text-sm font-bold text-slate-800 focus:outline-none ${
                titleError ? 'border-rose-500' : 'border-slate-200 focus:border-amber-400'
              }`}
            />
            <ToyButton
              color="white"
              size="sm"
              disabled={undoCount === 0}
              onClick={handleUndo}
              title="Deshacer"
            >
              <Undo2 className="w-4 h-4" />
            </ToyButton>
            <ToyButton color="rose" size="sm" onClick={handleClear} title="Limpiar">
              <Trash2 className="w-4 h-4" />
            </ToyButton>
          </div>
          {titleError && <p className="text-xs font-extrabold text-rose-600">{titleError}</p>}
        </div>

        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative bg-white rounded-3xl border-3 border-b-[6px] border-amber-300 p-3 shadow-lg">
            <div className="relative w-full">
              <canvas
                ref={canvasRef}
                width={760}
                height={460}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="w-full h-auto rounded-2xl border-2 border-slate-200 touch-none cursor-crosshair bg-white block"
              />
              <canvas
                ref={guideCanvasRef}
                width={760}
                height={460}
                className="pointer-events-none absolute inset-0 w-full h-full rounded-2xl"
              />
            </div>
          </div>

          {artworks.length > 0 && (
            <div className="bg-white rounded-3xl border-3 border-b-[6px] border-amber-300 p-4 shadow-lg">
              <h3 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                Tu Galería de Arte ({artworks.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {artworks.slice(0, 4).map((art) => (
                  <div
                    key={art.id}
                    className="rounded-2xl border-2 border-slate-200 overflow-hidden bg-slate-50 shadow-sm"
                  >
                    <img
                      src={art.dataUrl}
                      alt={art.title}
                      className="w-full h-24 object-cover bg-white"
                    />
                    <div className="px-2.5 py-1.5 text-xs font-extrabold text-slate-800 truncate">
                      {art.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
