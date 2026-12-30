import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { getLevelForPoints } from '../services/impactEngine.js';

export const leaderboardRouter = Router();

leaderboardRouter.get('/', async (req, res) => {
  const period = req.query.period === 'weekly' ? 'weekly' : req.query.period === 'monthly' ? 'monthly' : 'all';
  try {
    if (period === 'all') {
      const users = await prisma.user.findMany({
        where: { publicProfile: true },
        orderBy: { ecoPoints: 'desc' },
        take: 25,
        select: { id: true, name: true, username: true, city: true, country: true, ecoPoints: true, isDemo: true },
      });
      res.json(
        users.map((u, idx) => ({
          rank: idx + 1,
          ...u,
          level: getLevelForPoints(u.ecoPoints).name,
        }))
      );
      return;
    }

    const days = period === 'weekly' ? 7 : 30;
    const since = new Date(Date.now() - days * 86400000);
    const txSums = await prisma.ecoPointTransaction.groupBy({
      by: ['userId'],
      where: { createdAt: { gte: since } },
      _sum: { points: true },
      orderBy: { _sum: { points: 'desc' } },
      take: 25,
    });

    const userIds = txSums.map((t) => t.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds }, publicProfile: true },
      select: { id: true, name: true, username: true, city: true, country: true, ecoPoints: true, isDemo: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const ranked = txSums
      .map((t) => {
        const u = userMap.get(t.userId);
        if (!u) return null;
        const pts = t._sum.points ?? 0;
        return {
          ...u,
          periodPoints: pts,
          level: getLevelForPoints(u.ecoPoints).name,
        };
      })
      .filter(Boolean)
      .map((entry, idx) => ({ rank: idx + 1, ...entry }));

    res.json(ranked);
  } catch {
    res.status(503).json({ error: 'Leaderboard unavailable.' });
  }
});

leaderboardRouter.get('/community/:id', async (req, res) => {
  try {
    const members = await prisma.membership.findMany({
      where: { communityId: String(req.params.id), user: { publicProfile: true } },
      include: {
        user: { select: { id: true, name: true, username: true, city: true, country: true, ecoPoints: true, isDemo: true } },
      },
    });
    const sorted = members
      .map((m) => m.user)
      .sort((a, b) => b.ecoPoints - a.ecoPoints)
      .slice(0, 25)
      .map((u, idx) => ({
        rank: idx + 1,
        ...u,
        level: getLevelForPoints(u.ecoPoints).name,
      }));
    res.json(sorted);
  } catch {
    res.status(503).json({ error: 'Community leaderboard unavailable.' });
  }
});
