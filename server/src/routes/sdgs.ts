import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { SDG_LIST, SDG_MAP } from '../data/sdgs.js';
import { ENVIRONMENTAL_FACTORS } from '../services/impactEngine.js';

export const sdgsRouter = Router();

sdgsRouter.get('/', async (_req, res) => {
  try {
    const dbSdgs = await prisma.sDG.findMany({ orderBy: { number: 'asc' } });
    if (dbSdgs.length === 17) {
      res.json(dbSdgs);
      return;
    }
  } catch {
    // Fall back to static official SDG reference dataset if DB is not initialized yet
  }
  res.json(SDG_LIST);
});

sdgsRouter.get('/:id', async (req, res) => {
  const num = Number(req.params.id);
  if (!Number.isInteger(num) || num < 1 || num > 17) {
    res.status(400).json({ error: 'SDG number must be between 1 and 17.' });
    return;
  }
  try {
    const dbSdg = await prisma.sDG.findUnique({ where: { number: num } });
    if (dbSdg) {
      res.json(dbSdg);
      return;
    }
  } catch {
    // Fall back to static reference
  }
  const sdg = SDG_MAP.get(num);
  if (!sdg) {
    res.status(404).json({ error: 'SDG not found.' });
    return;
  }
  res.json(sdg);
});

sdgsRouter.get('/:id/activities', async (req, res) => {
  const num = Number(req.params.id);
  if (!Number.isInteger(num) || num < 1 || num > 17) {
    res.status(400).json({ error: 'SDG number must be between 1 and 17.' });
    return;
  }
  const matchingFactors = ENVIRONMENTAL_FACTORS.filter((f) => f.sdgNumbers.includes(num));
  try {
    const recentActivities = await prisma.activity.findMany({
      where: {
        isPublic: true,
        status: 'accepted',
        user: { publicActivity: true },
        sdgLinks: { some: { sdgNumber: num } },
      },
      select: {
        id: true,
        title: true,
        category: true,
        quantity: true,
        unit: true,
        performedAt: true,
        isDemo: true,
      },
      orderBy: { performedAt: 'desc' },
      take: 10,
    });
    res.json({ sdgNumber: num, supportedActions: matchingFactors, recentActivities });
  } catch {
    res.json({ sdgNumber: num, supportedActions: matchingFactors, recentActivities: [] });
  }
});
