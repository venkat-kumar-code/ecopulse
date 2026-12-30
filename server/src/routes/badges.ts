import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate, type AuthedRequest } from '../middleware/auth.js';

export const badgesRouter = Router();
export const notificationsRouter = Router();

badgesRouter.get('/', async (_req, res) => {
  try {
    const badges = await prisma.badge.findMany({ orderBy: { requirementValue: 'asc' } });
    res.json(badges);
  } catch {
    res.status(503).json({ error: 'Badges service unavailable.' });
  }
});

notificationsRouter.get('/', authenticate, async (req: AuthedRequest, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    res.json(notifications);
  } catch {
    res.status(503).json({ error: 'Notifications unavailable.' });
  }
});

notificationsRouter.patch('/:id/read', authenticate, async (req: AuthedRequest, res) => {
  try {
    await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.sub },
      data: { read: true },
    });
    res.json({ read: true });
  } catch {
    res.status(503).json({ error: 'Could not mark notification read.' });
  }
});
