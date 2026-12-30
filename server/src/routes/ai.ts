import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate, optionalAuth, type AuthedRequest } from '../middleware/auth.js';
import { calculateActivityImpact } from '../services/impactEngine.js';
import {
  analyzeActivityWithGemini,
  coachWithGemini,
  explainSdgWithGemini,
  generateCommunityReportWithGemini,
  isGeminiConfigured,
} from '../services/geminiService.js';

export const aiRouter = Router();

aiRouter.post('/analyze', authenticate, async (req: AuthedRequest, res) => {
  const input = z.object({ text: z.string().trim().min(3).max(500) }).safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Describe your sustainable activity (3–500 characters).' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'AI activity analysis is not configured. Add GEMINI_API_KEY to the server .env file.',
      code: 'GEMINI_UNCONFIGURED',
    });
    return;
  }
  try {
    const parsed = await analyzeActivityWithGemini(input.data.text);
    const previewImpact =
      parsed.quantity && parsed.quantity > 0
        ? calculateActivityImpact({
            factorKey: parsed.factorKey,
            category: parsed.category,
            title: parsed.activity,
            quantity: parsed.quantity,
            unit: parsed.unit,
          })
        : null;

    res.json({ parsed, previewImpact });
  } catch {
    res.status(502).json({ error: 'Could not analyze activity with Gemini right now. You can still log it manually.' });
  }
});

aiRouter.post('/coach', authenticate, async (req: AuthedRequest, res) => {
  const input = z.object({ message: z.string().trim().min(2).max(2000) }).safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Enter a message between 2 and 2000 characters.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'AI Eco Coach is not configured. Add GEMINI_API_KEY to the server .env file.',
      code: 'GEMINI_UNCONFIGURED',
    });
    return;
  }
  try {
    const recent = await prisma.activity.findMany({
      where: { userId: req.user!.sub },
      orderBy: { performedAt: 'desc' },
      take: 8,
      select: { title: true, category: true, quantity: true, unit: true, performedAt: true },
    });
    const summary = recent
      .map((a) => `${a.title} (${a.quantity} ${a.unit}, ${a.category})`)
      .join('; ');
    const response = await coachWithGemini(input.data.message, summary);
    res.json(response);
  } catch {
    res.status(502).json({ error: 'The AI Eco Coach could not respond right now. Please try again.' });
  }
});

aiRouter.post('/sdg-explain', optionalAuth, async (req, res) => {
  const input = z
    .object({
      question: z.string().trim().min(3).max(500),
      goalNumber: z.number().int().min(1).max(17).optional(),
    })
    .safeParse(req.body);

  if (!input.success) {
    res.status(400).json({ error: 'Enter a question about the Sustainable Development Goals.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'AI SDG Explainer is not configured. Add GEMINI_API_KEY to the server .env file.',
      code: 'GEMINI_UNCONFIGURED',
    });
    return;
  }
  try {
    const answer = await explainSdgWithGemini(input.data.question, input.data.goalNumber);
    res.json(answer);
  } catch {
    res.status(502).json({ error: 'The AI SDG Explainer could not respond right now.' });
  }
});

aiRouter.post('/community-report', authenticate, async (req: AuthedRequest, res) => {
  const input = z.object({ communityId: z.string().min(1) }).safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Provide a valid communityId.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'AI Community Storytelling is not configured. Add GEMINI_API_KEY to the server .env file.',
      code: 'GEMINI_UNCONFIGURED',
    });
    return;
  }
  try {
    const community = await prisma.community.findUnique({
      where: { id: input.data.communityId },
      include: { _count: { select: { memberships: true } } },
    });
    if (!community) {
      res.status(404).json({ error: 'Community not found.' });
      return;
    }

    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const activities = await prisma.activity.findMany({
      where: { communityId: community.id, status: 'accepted', performedAt: { gte: weekAgo } },
      include: { impactRecord: true },
    });

    const catCounts: Record<string, number> = {};
    let co2eKgSaved = 0;
    let waterLitresSaved = 0;
    let wasteKgAvoided = 0;

    for (const a of activities) {
      catCounts[a.category] = (catCounts[a.category] ?? 0) + 1;
      co2eKgSaved += a.impactRecord?.co2eKgSaved ?? 0;
      waterLitresSaved += a.impactRecord?.waterLitresSaved ?? 0;
      wasteKgAvoided += a.impactRecord?.wasteKgAvoided ?? 0;
    }
    const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'general sustainability';

    const report = await generateCommunityReportWithGemini({
      communityName: community.name,
      totalActivities: activities.length,
      co2eKgSaved: Math.round(co2eKgSaved * 100) / 100,
      waterLitresSaved: Math.round(waterLitresSaved),
      wasteKgAvoided: Math.round(wasteKgAvoided * 100) / 100,
      topCategory,
      memberCount: community._count.memberships,
    });

    const saved = await prisma.weeklyReport.create({
      data: {
        communityId: community.id,
        userId: req.user!.sub,
        periodStart: weekAgo,
        periodEnd: new Date(),
        title: report.title,
        summary: report.summary,
        highlights: report.highlights,
        isEstimate: true,
        isDemo: community.isDemo,
      },
    });

    res.status(201).json({ ...saved, disclaimer: report.disclaimer });
  } catch {
    res.status(502).json({ error: 'Could not generate community report right now.' });
  }
});
