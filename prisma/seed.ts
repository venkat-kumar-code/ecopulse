import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { SDG_LIST } from '../server/src/data/sdgs.js';
import { ENVIRONMENTAL_FACTORS, calculateActivityImpact } from '../server/src/services/impactEngine.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding EcoPulse database...');

  // 1. Seed all 17 UN SDGs
  for (const sdg of SDG_LIST) {
    await prisma.sDG.upsert({
      where: { number: sdg.number },
      update: {
        title: sdg.title,
        shortDesc: sdg.shortDesc,
        simpleExplanation: sdg.simpleExplanation,
        whyItMatters: sdg.whyItMatters,
        globalChallenges: sdg.globalChallenges,
        realWorldProblems: sdg.realWorldProblems,
        individualActions: sdg.individualActions,
        communityActions: sdg.communityActions,
        relatedGoals: sdg.relatedGoals,
        color: sdg.color,
      },
      create: {
        number: sdg.number,
        title: sdg.title,
        shortDesc: sdg.shortDesc,
        simpleExplanation: sdg.simpleExplanation,
        whyItMatters: sdg.whyItMatters,
        globalChallenges: sdg.globalChallenges,
        realWorldProblems: sdg.realWorldProblems,
        individualActions: sdg.individualActions,
        communityActions: sdg.communityActions,
        relatedGoals: sdg.relatedGoals,
        color: sdg.color,
      },
    });
  }

  // 2. Seed Environmental Factors
  for (const factor of ENVIRONMENTAL_FACTORS) {
    await prisma.environmentalFactor.upsert({
      where: { key: factor.key },
      update: {
        category: factor.category,
        label: factor.label,
        unit: factor.unit,
        baseline: factor.baseline,
        co2eKgPerUnit: factor.co2eKgPerUnit,
        waterLitresPerUnit: factor.waterLitresPerUnit,
        wasteKgPerUnit: factor.wasteKgPerUnit,
        kwhPerUnit: factor.kwhPerUnit,
        ecoPointsPerUnit: factor.ecoPointsPerUnit,
        source: factor.source,
        version: factor.version,
        assumptions: factor.assumptions,
        sdgNumbers: factor.sdgNumbers,
        active: true,
      },
      create: {
        key: factor.key,
        category: factor.category,
        label: factor.label,
        unit: factor.unit,
        baseline: factor.baseline,
        co2eKgPerUnit: factor.co2eKgPerUnit,
        waterLitresPerUnit: factor.waterLitresPerUnit,
        wasteKgPerUnit: factor.wasteKgPerUnit,
        kwhPerUnit: factor.kwhPerUnit,
        ecoPointsPerUnit: factor.ecoPointsPerUnit,
        source: factor.source,
        version: factor.version,
        assumptions: factor.assumptions,
        sdgNumbers: factor.sdgNumbers,
        active: true,
      },
    });
  }

  // 3. Seed Badges
  const badges = [
    { key: 'first_step', name: 'First Step', description: 'Logged your very first sustainable action.', icon: 'Sprout', requirementType: 'activities', requirementValue: 1 },
    { key: 'green_commuter', name: 'Green Commuter', description: 'Completed 10 sustainable transport activities.', icon: 'Bike', requirementType: 'transport_activities', requirementValue: 10 },
    { key: 'water_guardian', name: 'Water Guardian', description: 'Conserved at least 500 litres of water.', icon: 'Droplets', requirementType: 'water_litres', requirementValue: 500 },
    { key: 'plastic_fighter', name: 'Plastic Fighter', description: 'Avoided at least 25 single-use plastic items or 2 kg waste.', icon: 'Recycle', requirementType: 'waste_activities', requirementValue: 5 },
    { key: 'energy_saver', name: 'Energy Saver', description: 'Completed 5 energy conservation actions.', icon: 'Zap', requirementType: 'energy_activities', requirementValue: 5 },
    { key: 'planet_protector', name: 'Planet Protector', description: 'Earned 1,000 EcoPoints through consistent action.', icon: 'Award', requirementType: 'eco_points', requirementValue: 1000 },
  ];

  for (const b of badges) {
    await prisma.badge.upsert({
      where: { key: b.key },
      update: b,
      create: b,
    });
  }

  // 4. Seed Demo Users (clearly flagged isDemo: true)
  const demoPass = await bcrypt.hash('EcoPulseDemo2026!', 10);
  const jordan = await prisma.user.upsert({
    where: { email: 'jordan.demo@ecopulse.local' },
    update: {},
    create: {
      email: 'jordan.demo@ecopulse.local',
      passwordHash: demoPass,
      name: 'Jordan Davis',
      username: 'jordan_demo',
      country: 'United States',
      region: 'Texas',
      city: 'Austin',
      interests: ['Sustainable Commuting', 'Zero Waste', 'Climate Action'],
      ecoPoints: 340,
      isDemo: true,
      onboardingDone: true,
    },
  });

  const maya = await prisma.user.upsert({
    where: { email: 'maya.demo@ecopulse.local' },
    update: {},
    create: {
      email: 'maya.demo@ecopulse.local',
      passwordHash: demoPass,
      name: 'Maya Rao',
      username: 'maya_demo',
      country: 'India',
      region: 'Karnataka',
      city: 'Bengaluru',
      interests: ['Water Conservation', 'Urban Trees'],
      ecoPoints: 520,
      isDemo: true,
      onboardingDone: true,
    },
  });

  // 5. Seed Demo Communities with city-level coordinates
  const communities = [
    {
      slug: 'austin-green-riders',
      name: 'Austin Green Riders (Sample)',
      description: 'Neighborhood commuters choosing bikes, walking, and transit around Austin.',
      country: 'United States',
      region: 'Texas',
      city: 'Austin',
      latitude: 30.2672,
      longitude: -97.7431,
      creatorId: jordan.id,
      isDemo: true,
    },
    {
      slug: 'bengaluru-lake-guardians',
      name: 'Bengaluru Lake Guardians (Sample)',
      description: 'Students and residents conserving water and keeping neighborhood lakes clean.',
      country: 'India',
      region: 'Karnataka',
      city: 'Bengaluru',
      latitude: 12.9716,
      longitude: 77.5946,
      creatorId: maya.id,
      isDemo: true,
    },
    {
      slug: 'amsterdam-circular-hub',
      name: 'Amsterdam Circular Hub (Sample)',
      description: 'Zero-waste households sharing repair skills and reducing single-use plastics.',
      country: 'Netherlands',
      region: 'North Holland',
      city: 'Amsterdam',
      latitude: 52.3676,
      longitude: 4.9041,
      creatorId: jordan.id,
      isDemo: true,
    },
    {
      slug: 'melbourne-solar-neighbors',
      name: 'Melbourne Solar Neighbors (Sample)',
      description: 'Households cutting peak electricity demand and planting native street trees.',
      country: 'Australia',
      region: 'Victoria',
      city: 'Melbourne',
      latitude: -37.8136,
      longitude: 144.9631,
      creatorId: maya.id,
      isDemo: true,
    },
  ];

  const createdCommunities = [];
  for (const c of communities) {
    const comm = await prisma.community.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    createdCommunities.push(comm);
    await prisma.membership.upsert({
      where: { userId_communityId: { userId: c.creatorId, communityId: comm.id } },
      update: {},
      create: { userId: c.creatorId, communityId: comm.id, role: 'admin' },
    });
  }

  // 6. Seed Global Challenges
  const existingChallenges = await prisma.challenge.count({ where: { isDemo: true } });
  if (existingChallenges === 0) {
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await prisma.challenge.createMany({
      data: [
        {
          title: 'Plastic-Free Week',
          description: 'Avoid single-use plastic bags, bottles, or cups across 7 sustainable actions.',
          category: 'waste',
          targetCount: 7,
          metricType: 'activities',
          endDate: nextMonth,
          rewardPoints: 80,
          isDemo: true,
        },
        {
          title: 'Green Commuter',
          description: 'Complete 5 cycling, walking, or public transit trips instead of driving.',
          category: 'transport',
          targetCount: 5,
          metricType: 'activities',
          endDate: nextMonth,
          rewardPoints: 75,
          isDemo: true,
        },
        {
          title: 'Water Guardian',
          description: 'Complete 5 water-saving activities such as shorter showers or leak fixes.',
          category: 'water',
          targetCount: 5,
          metricType: 'activities',
          endDate: nextMonth,
          rewardPoints: 70,
          isDemo: true,
        },
        {
          title: 'Energy Saver',
          description: 'Log 5 electricity-saving actions by switching off unused loads.',
          category: 'energy',
          targetCount: 5,
          metricType: 'activities',
          endDate: nextMonth,
          rewardPoints: 65,
          isDemo: true,
        },
        {
          title: 'Community Champion',
          description: 'Complete 10 sustainable activities across any category to grow your community ripple.',
          category: 'all',
          targetCount: 10,
          metricType: 'activities',
          endDate: nextMonth,
          rewardPoints: 120,
          communityId: createdCommunities[0].id,
          isDemo: true,
        },
      ],
    });
  }

  // 7. Seed Demo Activities if none exist
  const existingDemoActivities = await prisma.activity.count({ where: { isDemo: true } });
  if (existingDemoActivities === 0) {
    const sampleLogs = [
      { userId: jordan.id, communityId: createdCommunities[0].id, factorKey: 'bike_vs_car', category: 'transport', title: 'Cycled to campus', quantity: 6, unit: 'km', daysAgo: 0 },
      { userId: jordan.id, communityId: createdCommunities[0].id, factorKey: 'shorter_shower', category: 'water', title: '5-minute morning shower', quantity: 5, unit: 'minutes', daysAgo: 1 },
      { userId: jordan.id, communityId: createdCommunities[0].id, factorKey: 'reusable_bottle_or_cup', category: 'waste', title: 'Used reusable coffee cup', quantity: 2, unit: 'items', daysAgo: 2 },
      { userId: jordan.id, communityId: createdCommunities[0].id, factorKey: 'plant_forward_meal', category: 'food', title: 'Plant-forward lunch', quantity: 1, unit: 'meals', daysAgo: 3 },
      { userId: maya.id, communityId: createdCommunities[1].id, factorKey: 'public_transit_vs_car', category: 'transport', title: 'Metro commute', quantity: 12, unit: 'km', daysAgo: 0 },
      { userId: maya.id, communityId: createdCommunities[1].id, factorKey: 'recycling_kg', category: 'waste', title: 'Sorted paper & glass recycling', quantity: 3, unit: 'kg', daysAgo: 1 },
      { userId: maya.id, communityId: createdCommunities[1].id, factorKey: 'tree_planted', category: 'nature', title: 'Planted native neem sapling', quantity: 1, unit: 'trees', daysAgo: 4 },
    ];

    for (const log of sampleLogs) {
      const impact = calculateActivityImpact({
        factorKey: log.factorKey,
        category: log.category,
        title: log.title,
        quantity: log.quantity,
        unit: log.unit,
      });
      const factorRow = impact.factorKey
        ? await prisma.environmentalFactor.findUnique({ where: { key: impact.factorKey } })
        : null;
      const performedAt = new Date(Date.now() - log.daysAgo * 86400000);

      await prisma.activity.create({
        data: {
          userId: log.userId,
          communityId: log.communityId,
          category: impact.category,
          title: log.title,
          quantity: log.quantity,
          unit: impact.unit,
          baseline: factorRow?.baseline ?? '',
          isDemo: true,
          performedAt,
          impactRecord: {
            create: {
              factorId: factorRow?.id ?? null,
              inputQuantity: log.quantity,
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
            create: impact.sdgNumbers.map((n) => ({ sdgNumber: n })),
          },
        },
      });
    }
  }

  console.log('EcoPulse seed complete.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
