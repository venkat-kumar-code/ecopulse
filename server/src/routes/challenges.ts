import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, optionalAuth, type AuthedRequest } from '../middleware/auth.js';

export const challengesRouter = Router();

const createChallengeSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(5).max(400),
  category: z.enum(['all', 'transport', 'water', 'waste', 'energy', 'food', 'nature']).default('all'),
  targetCount: z.number().int().min(1).max(1000),
  endDate: z.string().datetime(),
  rewardPoints: z.number().int().min(10).max(500).default(50),
  communityId: z.string().optional(),
});

challengesRouter.get('/', optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const challenges = await prisma.challenge.findMany({
      include: {
        community: { select: { id: true, name: true } },
        _count: { select: { participants: true } },
        participants: req.user
          ? { where: { userId: req.user.sub }, select: { progress: true, completed: true, joinedAt: true } }
          : false,
      },
      orderBy: { endDate: 'asc' },
    });

    res.json(
      challenges.map((c) => ({
        ...c,
        participantCount: c._count.participants,
        myParticipation: Array.isArray(c.participants) ? c.participants[0] ?? null : null,
      }))
    );
  } catch {
    res.status(503).json({ error: 'Challenges service unavailable.' });
  }
});

challengesRouter.post('/', authenticate, async (req: AuthedRequest, res) => {
  const input = createChallengeSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Provide valid challenge details.' });
    return;
  }
  try {
    const challenge = await prisma.challenge.create({
      data: {
        title: input.data.title,
        description: input.data.description,
        category: input.data.category,
        targetCount: input.data.targetCount,
        endDate: new Date(input.data.endDate),
        rewardPoints: input.data.rewardPoints,
        communityId: input.data.communityId ?? null,
      },
    });
    res.status(201).json(challenge);
  } catch {
    res.status(503).json({ error: 'Could not create challenge.' });
  }
});

challengesRouter.post('/:id/join', authenticate, async (req: AuthedRequest, res) => {
  try {
    const challengeId = String(req.params.id);
    const challenge = await prisma.challenge.findUnique({ where: { id: challengeId } });
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }
    const participant = await prisma.challengeParticipant.upsert({
      where: { challengeId_userId: { challengeId, userId: req.user!.sub } },
      update: {},
      create: { challengeId, userId: req.user!.sub },
    });
    res.status(201).json(participant);
  } catch {
    res.status(503).json({ error: 'Could not join challenge.' });
  }
});

challengesRouter.get('/:id/progress', authenticate, async (req: AuthedRequest, res) => {
  try {
    const participant = await prisma.challengeParticipant.findUnique({
      where: {
        challengeId_userId: {
          challengeId: String(req.params.id),
          userId: req.user!.sub,
        },
      },
      include: { challenge: true },
    });
    if (!participant) {
      res.status(404).json({ error: 'You have not joined this challenge.' });
      return;
    }
    res.json(participant);
  } catch {
    res.status(503).json({ error: 'Could not load challenge progress.' });
  }
});
