import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate, type AuthedRequest } from '../middleware/auth.js';
import { computeStreak } from '../services/gamificationService.js';
import { getLevelForPoints } from '../services/impactEngine.js';

export const dashboardRouter = Router();
export const publicStatsRouter = Router();

publicStatsRouter.get('/stats', async (_req, res) => {
  try {
    const [realActivities, realUsers, realCommunities, realAgg] = await Promise.all([
      prisma.activity.count({ where: { isDemo: false } }),
      prisma.user.count({ where: { isDemo: false } }),
      prisma.community.count({ where: { isDemo: false, isPublic: true } }),
      prisma.impactRecord.aggregate({
        where: { activity: { isDemo: false } },
        _sum: { co2eKgSaved: true, waterLitresSaved: true, wasteKgAvoided: true },
      }),
    ]);

    const hasRealData = realActivities > 0;
    if (hasRealData) {
      res.json({
        isSample: false,
        totalActivities: realActivities,
        co2eKgSaved: Math.round((realAgg._sum.co2eKgSaved ?? 0) * 10) / 10,
        waterLitresSaved: Math.round(realAgg._sum.waterLitresSaved ?? 0),
        wasteKgAvoided: Math.round((realAgg._sum.wasteKgAvoided ?? 0) * 10) / 10,
        activeContributors: realUsers,
        communitiesCount: realCommunities,
      });
      return;
    }

    // Fall back to seeded demo aggregates, clearly labeled isSample: true
    const [demoActivities, demoUsers, demoCommunities, demoAgg] = await Promise.all([
      prisma.activity.count({ where: { isDemo: true } }),
      prisma.user.count({ where: { isDemo: true } }),
      prisma.community.count({ where: { isDemo: true, isPublic: true } }),
      prisma.impactRecord.aggregate({
        where: { activity: { isDemo: true } },
        _sum: { co2eKgSaved: true, waterLitresSaved: true, wasteKgAvoided: true },
      }),
    ]);

    res.json({
      isSample: true,
      totalActivities: demoActivities,
      co2eKgSaved: Math.round((demoAgg._sum.co2eKgSaved ?? 0) * 10) / 10,
      waterLitresSaved: Math.round(demoAgg._sum.waterLitresSaved ?? 0),
      wasteKgAvoided: Math.round((demoAgg._sum.wasteKgAvoided ?? 0) * 10) / 10,
      activeContributors: demoUsers,
      communitiesCount: demoCommunities,
    });
  } catch {
    res.json({
      isSample: true,
      databaseOffline: true,
      totalActivities: 0,
      co2eKgSaved: 0,
      waterLitresSaved: 0,
      wasteKgAvoided: 0,
      activeContributors: 0,
      communitiesCount: 0,
    });
  }
});

dashboardRouter.get('/', authenticate, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user!.sub;
    const [user, activities, completedChallenges, badgesCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, ecoPoints: true, timezone: true, city: true, country: true, isDemo: true },
      }),
      prisma.activity.findMany({
        where: { userId, status: 'accepted' },
        include: { impactRecord: true, sdgLinks: true },
        orderBy: { performedAt: 'desc' },
      }),
      prisma.challengeParticipant.count({ where: { userId, completed: true } }),
      prisma.userBadge.count({ where: { userId } }),
    ]);

    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const co2eKgSaved = activities.reduce((s, a) => s + (a.impactRecord?.co2eKgSaved ?? 0), 0);
    const waterLitresSaved = activities.reduce((s, a) => s + (a.impactRecord?.waterLitresSaved ?? 0), 0);
    const wasteKgAvoided = activities.reduce((s, a) => s + (a.impactRecord?.wasteKgAvoided ?? 0), 0);
    const kwhSaved = activities.reduce((s, a) => s + (a.impactRecord?.kwhSaved ?? 0), 0);
    const streak = computeStreak(activities.map((a) => a.performedAt), user.timezone);

    // EcoScore (0-100) derived from activities, streak, and badges
    const ecoScore = Math.min(
      100,
      Math.round(activities.length * 4 + streak * 5 + badgesCount * 6 + Math.min(30, co2eKgSaved))
    );

    res.json({
      user: { ...user, level: getLevelForPoints(user.ecoPoints) },
      stats: {
        ecoScore,
        ecoPoints: user.ecoPoints,
        co2eKgSaved: Math.round(co2eKgSaved * 100) / 100,
        waterLitresSaved: Math.round(waterLitresSaved),
        wasteKgAvoided: Math.round(wasteKgAvoided * 100) / 100,
        kwhSaved: Math.round(kwhSaved * 100) / 100,
        totalActivities: activities.length,
        streak,
        completedChallenges,
        badgesCount,
      },
      recentActivities: activities.slice(0, 6),
    });
  } catch {
    res.status(503).json({ error: 'Dashboard service is unavailable.' });
  }
});

dashboardRouter.get('/impact', authenticate, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user!.sub;
    const activities = await prisma.activity.findMany({
      where: { userId, status: 'accepted' },
      include: { impactRecord: true },
    });

    const byCategory: Record<string, { category: string; count: number; co2eKg: number; waterLitres: number }> = {};
    for (const a of activities) {
      if (!byCategory[a.category]) {
        byCategory[a.category] = { category: a.category, count: 0, co2eKg: 0, waterLitres: 0 };
      }
      byCategory[a.category].count += 1;
      byCategory[a.category].co2eKg += a.impactRecord?.co2eKgSaved ?? 0;
      byCategory[a.category].waterLitres += a.impactRecord?.waterLitresSaved ?? 0;
    }

    res.json({
      categories: Object.values(byCategory).map((c) => ({
        ...c,
        co2eKg: Math.round(c.co2eKg * 100) / 100,
        waterLitres: Math.round(c.waterLitres),
      })),
    });
  } catch {
    res.status(503).json({ error: 'Impact breakdown unavailable.' });
  }
});

dashboardRouter.get('/activity-chart', authenticate, async (req: AuthedRequest, res) => {
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 14));
  try {
    const since = new Date(Date.now() - (days - 1) * 86400000);
    const activities = await prisma.activity.findMany({
      where: { userId: req.user!.sub, status: 'accepted', performedAt: { gte: since } },
      include: { impactRecord: true },
      orderBy: { performedAt: 'asc' },
    });

    const buckets = new Map<string, { date: string; label: string; co2eKg: number; waterLitres: number; actions: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(since.getTime() + i * 86400000);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        date: key,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        co2eKg: 0,
        waterLitres: 0,
        actions: 0,
      });
    }

    for (const a of activities) {
      const key = a.performedAt.toISOString().slice(0, 10);
      const b = buckets.get(key);
      if (b) {
        b.actions += 1;
        b.co2eKg = Math.round((b.co2eKg + (a.impactRecord?.co2eKgSaved ?? 0)) * 100) / 100;
        b.waterLitres = Math.round(b.waterLitres + (a.impactRecord?.waterLitresSaved ?? 0));
      }
    }

    res.json(Array.from(buckets.values()));
  } catch {
    res.status(503).json({ error: 'Chart data unavailable.' });
  }
});
