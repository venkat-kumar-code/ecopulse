import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, getJwtSecret, signAuthToken, type AuthedRequest } from '../middleware/auth.js';
import { getLevelForPoints } from '../services/impactEngine.js';

export const authRouter = Router();
export const usersRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  country: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/).optional(),
  country: z.string().trim().max(80).nullable().optional(),
  region: z.string().trim().max(80).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  timezone: z.string().trim().max(64).optional(),
  interests: z.array(z.string().trim().max(60)).max(12).optional(),
  publicProfile: z.boolean().optional(),
  publicActivity: z.boolean().optional(),
  notifyDailyAction: z.boolean().optional(),
  notifyWeeklyReport: z.boolean().optional(),
  onboardingDone: z.boolean().optional(),
});

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
  username: true,
  avatarUrl: true,
  country: true,
  region: true,
  city: true,
  timezone: true,
  interests: true,
  ecoPoints: true,
  isDemo: true,
  publicProfile: true,
  publicActivity: true,
  notifyDailyAction: true,
  notifyWeeklyReport: true,
  onboardingDone: true,
  createdAt: true,
};

authRouter.post('/register', async (req, res) => {
  const input = registerSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Enter a valid name, email, and password (at least 8 characters).' });
    return;
  }
  if (!getJwtSecret()) {
    res.status(503).json({ error: 'Authentication is not configured on this server (missing JWT_SECRET).' });
    return;
  }
  try {
    const passwordHash = await bcrypt.hash(input.data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: input.data.email.toLowerCase(),
        name: input.data.name,
        passwordHash,
        country: input.data.country || null,
        region: input.data.region || null,
        city: input.data.city || null,
      },
      select: safeUserSelect,
    });
    const token = signAuthToken(user.id, user.email);
    res.status(201).json({ user: { ...user, level: getLevelForPoints(user.ecoPoints) }, token });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    res.status(503).json({ error: 'Account could not be created. Check the database connection.' });
  }
});

authRouter.post('/login', async (req, res) => {
  const input = loginSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Enter a valid email and password.' });
    return;
  }
  if (!getJwtSecret()) {
    res.status(503).json({ error: 'Authentication is not configured on this server (missing JWT_SECRET).' });
    return;
  }
  try {
    const user = await prisma.user.findUnique({ where: { email: input.data.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(input.data.password, user.passwordHash))) {
      res.status(401).json({ error: 'Email or password was not recognized.' });
      return;
    }
    const token = signAuthToken(user.id, user.email);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        username: user.username,
        country: user.country,
        region: user.region,
        city: user.city,
        timezone: user.timezone,
        interests: user.interests,
        ecoPoints: user.ecoPoints,
        isDemo: user.isDemo,
        publicProfile: user.publicProfile,
        publicActivity: user.publicActivity,
        notifyDailyAction: user.notifyDailyAction,
        notifyWeeklyReport: user.notifyWeeklyReport,
        onboardingDone: user.onboardingDone,
        level: getLevelForPoints(user.ecoPoints),
      },
      token,
    });
  } catch {
    res.status(503).json({ error: 'Sign in is unavailable. Check the database connection.' });
  }
});

authRouter.post('/logout', (_req, res) => {
  res.json({ ok: true });
});

usersRouter.get('/me', authenticate, async (req: AuthedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: safeUserSelect,
    });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ ...user, level: getLevelForPoints(user.ecoPoints) });
  } catch {
    res.status(503).json({ error: 'Profile service is unavailable.' });
  }
});

usersRouter.patch('/me', authenticate, async (req: AuthedRequest, res) => {
  const input = updateProfileSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Invalid profile update fields.', details: input.error.flatten() });
    return;
  }
  try {
    const user = await prisma.user.update({
      where: { id: req.user!.sub },
      data: input.data,
      select: safeUserSelect,
    });
    res.json({ ...user, level: getLevelForPoints(user.ecoPoints) });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }
    res.status(503).json({ error: 'Could not update profile.' });
  }
});

usersRouter.delete('/me', authenticate, async (req: AuthedRequest, res) => {
  try {
    await prisma.user.delete({ where: { id: req.user!.sub } });
    res.json({ deleted: true });
  } catch {
    res.status(503).json({ error: 'Could not delete account.' });
  }
});

usersRouter.get('/me/badges', authenticate, async (req: AuthedRequest, res) => {
  try {
    const earned = await prisma.userBadge.findMany({
      where: { userId: req.user!.sub },
      include: { badge: true },
      orderBy: { earnedAt: 'desc' },
    });
    res.json(earned);
  } catch {
    res.status(503).json({ error: 'Could not load badges.' });
  }
});
