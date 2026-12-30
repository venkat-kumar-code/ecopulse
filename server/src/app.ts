import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { prisma } from './config/prisma.js';
import { getJwtSecret } from './middleware/auth.js';
import { isGeminiConfigured } from './services/geminiService.js';
import { ENVIRONMENTAL_FACTORS } from './services/impactEngine.js';
import { authRouter, usersRouter } from './routes/auth.js';
import { activitiesRouter } from './routes/activities.js';
import { dashboardRouter, publicStatsRouter } from './routes/dashboard.js';
import { communitiesRouter } from './routes/communities.js';
import { challengesRouter } from './routes/challenges.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { sdgsRouter } from './routes/sdgs.js';
import { badgesRouter, notificationsRouter } from './routes/badges.js';
import { aiRouter } from './routes/ai.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down and try again shortly.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter);

  app.get('/api/health', async (_req, res) => {
    let database: 'connected' | 'unavailable' = 'unavailable';
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'unavailable';
    }

    const status = database === 'connected' ? 'ok' : 'degraded';
    res.status(database === 'connected' ? 200 : 503).json({
      status,
      database,
      aiConfigured: isGeminiConfigured(),
      authConfigured: Boolean(getJwtSecret()),
    });
  });

  app.get('/api/factors', (_req, res) => {
    res.json(ENVIRONMENTAL_FACTORS);
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/activities', activitiesRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/public', publicStatsRouter);
  app.use('/api/communities', communitiesRouter);
  app.use('/api/challenges', challengesRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/sdgs', sdgsRouter);
  app.use('/api/badges', badgesRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/ai', aiRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled API error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
