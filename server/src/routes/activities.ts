import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, type AuthedRequest } from '../middleware/auth.js';
import { calculateActivityImpact } from '../services/impactEngine.js';
import { evaluateBadgesAndChallenges } from '../services/gamificationService.js';

export const activitiesRouter = Router();

const createActivitySchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).optional(),
  category: z.enum(['transport', 'water', 'waste', 'energy', 'food', 'nature']).default('transport'),
  quantity: z.number().finite().positive().max(10000),
  unit: z.string().trim().min(1).max(30),
  factorKey: z.string().trim().max(80).nullable().optional(),
  communityId: z.string().trim().nullable().optional(),
  isPublic: z.boolean().optional(),
  performedAt: z.string().datetime().optional(),
});

const updateActivitySchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(400).optional(),
  isPublic: z.boolean().optional(),
});

activitiesRouter.get('/', authenticate, async (req: AuthedRequest, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const category = typeof req.query.category === 'string' && req.query.category !== 'all' ? req.query.category : undefined;

  try {
    const where = {
      userId: req.user!.sub,
      ...(category ? { category } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.activity.findMany({
        where,
        include: { impactRecord: true, sdgLinks: true, community: { select: { id: true, name: true } } },
        orderBy: { performedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.activity.count({ where }),
    ]);

    res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch {
    res.status(503).json({ error: 'Activity service is unavailable.' });
  }
});

activitiesRouter.post('/', authenticate, async (req: AuthedRequest, res) => {
  const input = createActivitySchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Provide a valid activity title, category, quantity, and unit.' });
    return;
  }

  try {
    // Simple duplicate guard: prevent identical title + quantity within 2 minutes
    const twoMinsAgo = new Date(Date.now() - 2 * 60 * 1000);
    const duplicate = await prisma.activity.findFirst({
      where: {
        userId: req.user!.sub,
        title: input.data.title,
        quantity: input.data.quantity,
        createdAt: { gte: twoMinsAgo },
      },
    });
    if (duplicate) {
      res.status(409).json({ error: 'This identical activity was just logged. Wait a moment before logging it again.' });
      return;
    }

    const impact = calculateActivityImpact({
      factorKey: input.data.factorKey,
      category: input.data.category,
      title: input.data.title,
      quantity: input.data.quantity,
      unit: input.data.unit,
    });

    const factorRow = impact.factorKey
      ? await prisma.environmentalFactor.findUnique({ where: { key: impact.factorKey } })
      : null;

    // Verify membership if communityId is supplied
    let verifiedCommunityId: string | null = null;
    if (input.data.communityId) {
      const membership = await prisma.membership.findUnique({
        where: { userId_communityId: { userId: req.user!.sub, communityId: input.data.communityId } },
      });
      if (membership) verifiedCommunityId = input.data.communityId;
    }

    const created = await prisma.$transaction(async (tx) => {
      const activity = await tx.activity.create({
        data: {
          userId: req.user!.sub,
          communityId: verifiedCommunityId,
          category: impact.category,
          title: input.data.title,
          description: input.data.description ?? '',
          quantity: input.data.quantity,
          unit: impact.unit,
          baseline: factorRow?.baseline ?? '',
          isPublic: input.data.isPublic ?? true,
          performedAt: input.data.performedAt ? new Date(input.data.performedAt) : new Date(),
          impactRecord: {
            create: {
              factorId: factorRow?.id ?? null,
              inputQuantity: impact.inputQuantity,
              unit: impact.unit,
              factorValue: factorRow?.co2eKgPerUnit ?? 0,
              factorUnit: 'kg CO2e/unit',
              co2eKgSaved: impact.co2eKgSaved,
              waterLitresSaved: impact.waterLitresSaved,
              wasteKgAvoided: impact.wasteKgAvoided,
              kwhSaved: impact.kwhSaved,
              factorSource: impact.factorSource,
              factorVersion: impact.factorVersion,
              assumptions: impact.assumptions,
              isEstimate: true,
            },
          },
          sdgLinks: {
            create: impact.sdgNumbers.map((sdgNumber) => ({ sdgNumber })),
          },
        },
        include: { impactRecord: true, sdgLinks: true },
      });

      await tx.user.update({
        where: { id: req.user!.sub },
        data: { ecoPoints: { increment: impact.ecoPoints } },
      });

      await tx.ecoPointTransaction.create({
        data: {
          userId: req.user!.sub,
          activityId: activity.id,
          points: impact.ecoPoints,
          reason: `Logged: ${input.data.title}`,
        },
      });

      return activity;
    });

    const { newlyEarnedBadges } = await evaluateBadgesAndChallenges(req.user!.sub, impact.category);

    res.status(201).json({
      activity: created,
      ecoPointsAwarded: impact.ecoPoints,
      newlyEarnedBadges,
      estimateAvailable: impact.estimateAvailable,
    });
  } catch {
    res.status(503).json({ error: 'Activity could not be saved.' });
  }
});

activitiesRouter.get('/:id', authenticate, async (req: AuthedRequest, res) => {
  try {
    const activity = await prisma.activity.findFirst({
      where: { id: String(req.params.id), userId: req.user!.sub },
      include: { impactRecord: true, sdgLinks: true },
    });
    if (!activity) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    res.json(activity);
  } catch {
    res.status(503).json({ error: 'Activity service is unavailable.' });
  }
});

activitiesRouter.patch('/:id', authenticate, async (req: AuthedRequest, res) => {
  const input = updateActivitySchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }
  try {
    const existing = await prisma.activity.findFirst({
      where: { id: String(req.params.id), userId: req.user!.sub },
    });
    if (!existing) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    const updated = await prisma.activity.update({
      where: { id: existing.id },
      data: input.data,
      include: { impactRecord: true, sdgLinks: true },
    });
    res.json(updated);
  } catch {
    res.status(503).json({ error: 'Could not update activity.' });
  }
});

activitiesRouter.delete('/:id', authenticate, async (req: AuthedRequest, res) => {
  try {
    const existing = await prisma.activity.findFirst({
      where: { id: String(req.params.id), userId: req.user!.sub },
    });
    if (!existing) {
      res.status(404).json({ error: 'Activity not found.' });
      return;
    }
    await prisma.activity.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch {
    res.status(503).json({ error: 'Could not delete activity.' });
  }
});
