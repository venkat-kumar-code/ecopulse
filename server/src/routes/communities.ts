import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, optionalAuth, type AuthedRequest } from '../middleware/auth.js';

export const communitiesRouter = Router();

const createCommunitySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(''),
  country: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isPublic: z.boolean().default(true),
});

communitiesRouter.get('/', optionalAuth, async (req: AuthedRequest, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  try {
    const communities = await prisma.community.findMany({
      where: {
        isPublic: true,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { city: { contains: search, mode: 'insensitive' } },
                { country: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { memberships: true, activities: true } },
        memberships: req.user
          ? { where: { userId: req.user.sub }, select: { id: true, role: true } }
          : false,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const enriched = await Promise.all(
      communities.map(async (c) => {
        const agg = await prisma.impactRecord.aggregate({
          where: { activity: { communityId: c.id, status: 'accepted' } },
          _sum: { co2eKgSaved: true, waterLitresSaved: true, wasteKgAvoided: true },
        });
        return {
          ...c,
          memberCount: c._count.memberships,
          activityCount: c._count.activities,
          isMember: Array.isArray(c.memberships) && c.memberships.length > 0,
          impact: {
            co2eKgSaved: Math.round((agg._sum.co2eKgSaved ?? 0) * 10) / 10,
            waterLitresSaved: Math.round(agg._sum.waterLitresSaved ?? 0),
            wasteKgAvoided: Math.round((agg._sum.wasteKgAvoided ?? 0) * 10) / 10,
          },
        };
      })
    );

    res.json(enriched);
  } catch {
    res.status(503).json({ error: 'Community service is unavailable.' });
  }
});

communitiesRouter.post('/', authenticate, async (req: AuthedRequest, res) => {
  const input = createCommunitySchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Provide a valid community name and details.' });
    return;
  }
  try {
    const baseSlug = input.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const slug = `${baseSlug || 'community'}-${Math.random().toString(36).slice(2, 6)}`;

    const community = await prisma.community.create({
      data: {
        ...input.data,
        slug,
        creatorId: req.user!.sub,
        memberships: {
          create: { userId: req.user!.sub, role: 'admin' },
        },
      },
    });
    res.status(201).json(community);
  } catch {
    res.status(503).json({ error: 'Could not create community.' });
  }
});

communitiesRouter.get('/:id', optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const community = await prisma.community.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: { select: { memberships: true, activities: true } },
        challenges: { orderBy: { endDate: 'asc' }, take: 5 },
        reports: { orderBy: { createdAt: 'desc' }, take: 3 },
      },
    });
    if (!community) {
      res.status(404).json({ error: 'Community not found.' });
      return;
    }
    if (!community.isPublic) {
      if (!req.user) {
        res.status(403).json({ error: 'This community is private.' });
        return;
      }
      const member = await prisma.membership.findUnique({
        where: { userId_communityId: { userId: req.user.sub, communityId: community.id } },
      });
      if (!member) {
        res.status(403).json({ error: 'This community is private.' });
        return;
      }
    }

    const recentFeed = await prisma.activity.findMany({
      where: { communityId: community.id, isPublic: true, status: 'accepted', user: { publicActivity: true } },
      include: {
        user: { select: { id: true, name: true, username: true } },
        impactRecord: { select: { co2eKgSaved: true, waterLitresSaved: true, wasteKgAvoided: true } },
      },
      orderBy: { performedAt: 'desc' },
      take: 15,
    });

    res.json({ ...community, recentFeed });
  } catch {
    res.status(503).json({ error: 'Could not load community.' });
  }
});

communitiesRouter.post('/:id/join', authenticate, async (req: AuthedRequest, res) => {
  try {
    const communityId = String(req.params.id);
    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community || !community.isPublic) {
      res.status(404).json({ error: 'Public community not found.' });
      return;
    }
    await prisma.membership.upsert({
      where: { userId_communityId: { userId: req.user!.sub, communityId } },
      update: {},
      create: { userId: req.user!.sub, communityId, role: 'member' },
    });
    res.json({ joined: true });
  } catch {
    res.status(503).json({ error: 'Could not join community.' });
  }
});

communitiesRouter.delete('/:id/leave', authenticate, async (req: AuthedRequest, res) => {
  try {
    const communityId = String(req.params.id);
    await prisma.membership.deleteMany({
      where: { userId: req.user!.sub, communityId },
    });
    res.json({ left: true });
  } catch {
    res.status(503).json({ error: 'Could not leave community.' });
  }
});

communitiesRouter.get('/:id/impact', async (req, res) => {
  try {
    const communityId = String(req.params.id);
    const [memberCount, activityCount, agg, contributors] = await Promise.all([
      prisma.membership.count({ where: { communityId } }),
      prisma.activity.count({ where: { communityId, status: 'accepted' } }),
      prisma.impactRecord.aggregate({
        where: { activity: { communityId, status: 'accepted' } },
        _sum: { co2eKgSaved: true, waterLitresSaved: true, wasteKgAvoided: true, kwhSaved: true },
      }),
      prisma.activity.findMany({
        where: { communityId, status: 'accepted' },
        distinct: ['userId'],
        select: { userId: true },
      }),
    ]);

    const co2 = Math.round((agg._sum.co2eKgSaved ?? 0) * 100) / 100;
    const water = Math.round(agg._sum.waterLitresSaved ?? 0);
    const waste = Math.round((agg._sum.wasteKgAvoided ?? 0) * 100) / 100;

    const milestones = [
      { label: 'First 100 sustainable activities', achieved: activityCount >= 100, current: activityCount, target: 100 },
      { label: '1,000 kg estimated CO₂ avoided', achieved: co2 >= 1000, current: co2, target: 1000 },
      { label: '10,000 litres of water saved', achieved: water >= 10000, current: water, target: 10000 },
    ];

    res.json({
      memberCount,
      activeContributors: contributors.length,
      totalActivities: activityCount,
      co2eKgSaved: co2,
      waterLitresSaved: water,
      wasteKgAvoided: waste,
      kwhSaved: Math.round((agg._sum.kwhSaved ?? 0) * 100) / 100,
      milestones,
    });
  } catch {
    res.status(503).json({ error: 'Community impact unavailable.' });
  }
});

communitiesRouter.get('/:id/members', authenticate, async (req, res) => {
  try {
    const members = await prisma.membership.findMany({
      where: { communityId: String(req.params.id), user: { publicProfile: true } },
      include: {
        user: { select: { id: true, name: true, username: true, city: true, country: true, ecoPoints: true } },
      },
      orderBy: { joinedAt: 'asc' },
      take: 100,
    });
    res.json(members);
  } catch {
    res.status(503).json({ error: 'Could not load members.' });
  }
});
