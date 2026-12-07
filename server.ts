import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (retries > 0 && (status === 503 || status === 429)) {
      await new Promise((r) => setTimeout(r, 1200));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

function getReadableErrorMessage(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string };
  const status = err?.status && err.status >= 400 ? err.status : 500;
  let message = err?.message || 'Unable to reach AI services right now. Please try again.';
  if (message.startsWith('{')) {
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
    } catch {
      // keep original message
    }
  }
  return { status, message };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.post('/api/gemini/lesson-plan', async (req: Request, res: Response) => {
    const { subject, grade, topic } = req.body ?? {};
    if (!subject || !grade || !topic) {
      res.status(400).json({ error: 'Subject, grade, and topic are required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Generate a concise, practical lesson plan for a South African ${grade} student.
Subject: ${subject}.
Topic: ${topic}.
Include: Learning objectives, key concepts, a 45-minute structure, and 3 practice questions suitable for CAPS/IEB curriculum.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );
      res.json({ text: response.text || "I'm sorry, I couldn't generate a lesson plan at this moment." });
    } catch (error: unknown) {
      const { status, message } = getReadableErrorMessage(error);
      console.error('Error generating lesson plan:', status, message);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/gemini/chat', async (req: Request, res: Response) => {
    const { history, message } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'A message is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The Study Buddy is offline because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const chatWithHistory = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction:
            "You are 'TutorConnect AI', a helpful and encouraging South African tutor. You are expert in the CAPS and IEB curricula. Assist students with their homework and explain complex concepts simply. Use South African English and occasional local references to make the student feel at home.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
        history: Array.isArray(history) && history.length > 0 ? history : undefined,
      });

      const result = await withRetry(() => chatWithHistory.sendMessage({ message }));
      res.json({ text: result.text || "I'm sorry, I'm having trouble thinking right now." });
    } catch (error: unknown) {
      const { status, message: readable } = getReadableErrorMessage(error);
      console.error('Error in AI tutor chat:', status, readable);
      res.status(status).json({ error: readable });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
