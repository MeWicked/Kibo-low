import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { attachMultiplayerServer } from './server/multiplayerServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

let cachedAiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

const TTS_CACHE_MAX = 140;
const ttsCache = new Map<string, Buffer>();

function getCachedTts(key: string): Buffer | undefined {
  const hit = ttsCache.get(key);
  if (!hit) return undefined;
  // Refresh LRU recency
  ttsCache.delete(key);
  ttsCache.set(key, hit);
  return hit;
}

function setCachedTts(key: string, audio: Buffer) {
  if (ttsCache.size >= TTS_CACHE_MAX) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, audio);
}

function sanitizeTtsText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length === 0 || cleaned.length > 320) return null;
  return cleaned;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  const httpServer = http.createServer(app);
  const multiplayerStats = attachMultiplayerServer(httpServer);

  app.get('/api/multiplayer/stats', (_req, res) => {
    res.json(multiplayerStats.getStats());
  });

  app.post('/api/tts', async (req, res) => {
    const text = sanitizeTtsText(req.body?.text);
    if (!text) {
      res.status(400).json({ error: 'Texto inválido para narración.' });
      return;
    }

    const lang = req.body?.lang === 'en-US' ? 'en-US' : 'es-ES';
    const cacheKey = `${lang}:${text}`;
    const cached = getCachedTts(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(cached);
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'TTS_UNAVAILABLE' });
      return;
    }

    try {
      const stylePrompt =
        lang === 'en-US'
          ? 'Cheerful, warm, bright, natural childlike friendly companion speaking clearly for kids'
          : 'Voz infantil alegre, cálida, dulce, simpática y natural en español claro para niños';

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'TTS_EMPTY_RESPONSE' });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      setCachedTts(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(wavBuffer);
    } catch {
      res.status(502).json({ error: 'TTS_GENERATION_FAILED' });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(indexPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`KiboWorld server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KiboWorld server:', err);
  process.exit(1);
});
