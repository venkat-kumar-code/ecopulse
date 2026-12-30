import { prisma } from '../config/prisma.js';

/** Configurable recovery grace window in hours (24–48h recommended). */
export const DEFAULT_RECOVERY_WINDOW_HOURS = 36;

export interface StreakState {
  status: 'active' | 'grace_period' | 'broken';
  currentStreak: number;
  longestStreak: number;
  growthStage: number; // 0 when no active/grace streak, 1..7 during progression
  completedToday: boolean;
  recoveryWindowHours: number;
  lastActivityDate: string | null;
  recoveryDeadlineAt: string | null;
}

function getLocalDayKey(date: Date, timezone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone || 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Authoritative timestamp-based streak evaluator supporting timezone day boundaries,
 * duplicate same-day activities, and a configurable 24–48h recovery grace window.
 */
export function evaluateStreakState(
  dates: Date[],
  timezone = 'UTC',
  now: Date = new Date(),
  recoveryWindowHours = DEFAULT_RECOVERY_WINDOW_HOURS
): StreakState {
  if (dates.length === 0) {
    return {
      status: 'broken',
      currentStreak: 0,
      longestStreak: 0,
      growthStage: 0,
      completedToday: false,
      recoveryWindowHours,
      lastActivityDate: null,
      recoveryDeadlineAt: null,
    };
  }

  const uniqueDays = Array.from(new Set(dates.map((d) => getLocalDayKey(d, timezone)))).sort().reverse();
  const latestTimestamp = Math.max(...dates.map((d) => d.getTime()));
  const lastDayKey = uniqueDays[0];
  const todayKey = getLocalDayKey(now, timezone);
  const yesterdayKey = getLocalDayKey(new Date(now.getTime() - 86400000), timezone);

  // Compute longest streak across full history
  const ascDays = [...uniqueDays].reverse();
  let longest = 1;
  let running = 1;
  for (let i = 1; i < ascDays.length; i++) {
    const prev = new Date(`${ascDays[i - 1]}T00:00:00Z`);
    const curr = new Date(`${ascDays[i]}T00:00:00Z`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      running++;
      if (running > longest) longest = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  // Count consecutive days ending at the most recent logged day
  let chain = 1;
  let cursor = new Date(`${lastDayKey}T00:00:00Z`);
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(cursor.getTime() - 86400000);
    const prevStr = prev.toISOString().slice(0, 10);
    if (uniqueDays[i] === prevStr) {
      chain++;
      cursor = prev;
    } else {
      break;
    }
  }

  const completedToday = lastDayKey === todayKey;
  if (completedToday || lastDayKey === yesterdayKey) {
    return {
      status: 'active',
      currentStreak: chain,
      longestStreak: longest,
      growthStage: Math.min(7, Math.max(1, ((chain - 1) % 7) + 1)),
      completedToday,
      recoveryWindowHours,
      lastActivityDate: lastDayKey,
      recoveryDeadlineAt: null,
    };
  }

  // Check if user is within the configurable grace window from their last activity deadline
  const missedDeadlineMs = latestTimestamp + 24 * 3600 * 1000;
  const recoveryDeadlineMs = missedDeadlineMs + recoveryWindowHours * 3600 * 1000;
  if (now.getTime() <= recoveryDeadlineMs) {
    return {
      status: 'grace_period',
      currentStreak: chain,
      longestStreak: longest,
      growthStage: Math.min(7, Math.max(1, ((chain - 1) % 7) + 1)),
      completedToday: false,
      recoveryWindowHours,
      lastActivityDate: lastDayKey,
      recoveryDeadlineAt: new Date(recoveryDeadlineMs).toISOString(),
    };
  }

  return {
    status: 'broken',
    currentStreak: 0,
    longestStreak: longest,
    growthStage: 0,
    completedToday: false,
    recoveryWindowHours,
    lastActivityDate: lastDayKey,
    recoveryDeadlineAt: null,
  };
}

export function computeStreak(dates: Date[], timezone = 'UTC'): number {
  return evaluateStreakState(dates, timezone).currentStreak;
}

export async function evaluateBadgesAndChallenges(userId: string, activityCategory: string): Promise<{
  newlyEarnedBadges: string[];
}> {
  const [user, activities, allBadges, existingUserBadges, activeParticipations] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { ecoPoints: true } }),
    prisma.activity.findMany({
      where: { userId, status: 'accepted' },
      include: { impactRecord: true },
    }),
    prisma.badge.findMany(),
    prisma.userBadge.findMany({ where: { userId }, select: { badgeId: true } }),
    prisma.challengeParticipant.findMany({
      where: { userId, completed: false },
      include: { challenge: true },
    }),
  ]);

  const earnedIds = new Set(existingUserBadges.map((b) => b.badgeId));
  const totalActivities = activities.length;
  const transportCount = activities.filter((a) => a.category === 'transport').length;
  const wasteCount = activities.filter((a) => a.category === 'waste').length;
  const energyCount = activities.filter((a) => a.category === 'energy').length;
  const waterLitres = activities.reduce((sum, a) => sum + (a.impactRecord?.waterLitresSaved ?? 0), 0);
  const ecoPoints = user?.ecoPoints ?? 0;

  const newlyEarnedBadges: string[] = [];

  for (const badge of allBadges) {
    if (earnedIds.has(badge.id)) continue;
    let qualified = false;
    switch (badge.requirementType) {
      case 'activities':
        qualified = totalActivities >= badge.requirementValue;
        break;
      case 'transport_activities':
        qualified = transportCount >= badge.requirementValue;
        break;
      case 'water_litres':
        qualified = waterLitres >= badge.requirementValue;
        break;
      case 'waste_activities':
        qualified = wasteCount >= badge.requirementValue;
        break;
      case 'energy_activities':
        qualified = energyCount >= badge.requirementValue;
        break;
      case 'eco_points':
        qualified = ecoPoints >= badge.requirementValue;
        break;
    }
    if (qualified) {
      await prisma.userBadge.create({ data: { userId, badgeId: badge.id } });
      await prisma.notification.create({
        data: {
          userId,
          type: 'badge',
          title: `Badge Unlocked: ${badge.name}`,
          body: badge.description,
        },
      });
      newlyEarnedBadges.push(badge.name);
    }
  }

  // Update active challenge progress
  for (const part of activeParticipations) {
    const ch = part.challenge;
    if (ch.endDate < new Date()) continue;
    if (ch.category !== 'all' && ch.category !== activityCategory) continue;

    const nextProgress = part.progress + 1;
    const completed = nextProgress >= ch.targetCount;

    await prisma.challengeParticipant.update({
      where: { id: part.id },
      data: {
        progress: nextProgress,
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    if (completed) {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { ecoPoints: { increment: ch.rewardPoints } },
        }),
        prisma.ecoPointTransaction.create({
          data: {
            userId,
            points: ch.rewardPoints,
            reason: `Completed challenge: ${ch.title}`,
          },
        }),
        prisma.notification.create({
          data: {
            userId,
            type: 'challenge',
            title: `Challenge Completed: ${ch.title}`,
            body: `You earned +${ch.rewardPoints} EcoPoints!`,
          },
        }),
      ]);
    }
  }

  return { newlyEarnedBadges };
}
