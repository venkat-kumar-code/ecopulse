export interface FactorDefinition {
  key: string;
  category: 'transport' | 'water' | 'waste' | 'energy' | 'food' | 'nature';
  label: string;
  unit: string;
  baseline: string;
  co2eKgPerUnit: number;
  waterLitresPerUnit: number;
  wasteKgPerUnit: number;
  kwhPerUnit: number;
  ecoPointsPerUnit: number;
  maxQuantityPerLog: number;
  source: string;
  version: string;
  assumptions: string;
  sdgNumbers: number[];
}

/**
 * Published, conservative, illustrative environmental conversion factors.
 * Every factor stores its source, version, unit, and assumptions so estimates
 * remain transparent and auditable.
 */
export const ENVIRONMENTAL_FACTORS: FactorDefinition[] = [
  {
    key: 'bike_vs_car',
    category: 'transport',
    label: 'Cycling instead of petrol car',
    unit: 'km',
    baseline: 'Average petrol passenger car (~0.17 kg CO2e/km)',
    co2eKgPerUnit: 0.17,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 6,
    maxQuantityPerLog: 200,
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (average petrol car)',
    version: '2024.1',
    assumptions: 'Assumes cycling replaces a solo petrol passenger car trip; zero tailpipe emissions for cycling.',
    sdgNumbers: [3, 11, 13],
  },
  {
    key: 'bike_vs_motorbike',
    category: 'transport',
    label: 'Cycling instead of petrol motorbike',
    unit: 'km',
    baseline: 'Average petrol motorcycle (~0.113 kg CO2e/km)',
    co2eKgPerUnit: 0.113,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 5,
    maxQuantityPerLog: 200,
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (average motorbike)',
    version: '2024.1',
    assumptions: 'Assumes cycling replaces a solo petrol motorcycle/scooter trip.',
    sdgNumbers: [3, 11, 13],
  },
  {
    key: 'walk_vs_car',
    category: 'transport',
    label: 'Walking instead of driving',
    unit: 'km',
    baseline: 'Average petrol passenger car (~0.17 kg CO2e/km)',
    co2eKgPerUnit: 0.17,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 7,
    maxQuantityPerLog: 50,
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (average petrol car)',
    version: '2024.1',
    assumptions: 'Assumes walking replaces a short petrol car journey.',
    sdgNumbers: [3, 11, 13],
  },
  {
    key: 'public_transit_vs_car',
    category: 'transport',
    label: 'Public transit instead of driving',
    unit: 'km',
    baseline: 'Petrol car (0.17) minus local bus/rail (~0.07 kg CO2e/km)',
    co2eKgPerUnit: 0.10,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 4,
    maxQuantityPerLog: 300,
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (car vs local bus/rail)',
    version: '2024.1',
    assumptions: 'Net difference between average petrol car and average public bus/rail passenger-km.',
    sdgNumbers: [9, 11, 13],
  },
  {
    key: 'shorter_shower',
    category: 'water',
    label: 'Shorter shower (minutes saved)',
    unit: 'minutes',
    baseline: 'Standard 9 L/min showerhead with electric/gas water heating',
    co2eKgPerUnit: 0.06,
    waterLitresPerUnit: 9,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0.15,
    ecoPointsPerUnit: 4,
    maxQuantityPerLog: 30,
    source: 'US EPA WaterSense (average showerhead flow ~9 L/min)',
    version: '2024.1',
    assumptions: 'Assumes 9 litres per minute saved and conservative water-heating energy reduction.',
    sdgNumbers: [6, 12],
  },
  {
    key: 'water_saved_litres',
    category: 'water',
    label: 'Direct water conservation',
    unit: 'litres',
    baseline: 'Municipal tap water supply',
    co2eKgPerUnit: 0.0003,
    waterLitresPerUnit: 1,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 1,
    maxQuantityPerLog: 1000,
    source: 'Water UK / EPA municipal water treatment energy intensity',
    version: '2024.1',
    assumptions: 'Direct litres saved; excludes hot-water heating unless specified.',
    sdgNumbers: [6, 12],
  },
  {
    key: 'avoided_plastic_bag',
    category: 'waste',
    label: 'Avoided single-use plastic bags',
    unit: 'items',
    baseline: 'Single-use HDPE grocery bag (~0.006 kg plastic, ~0.03 kg CO2e)',
    co2eKgPerUnit: 0.03,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0.006,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 4,
    maxQuantityPerLog: 100,
    source: 'UNEP / Danish EPA Life Cycle Assessment of Grocery Carrier Bags',
    version: '2024.1',
    assumptions: 'Assumes 6g HDPE bag avoided per item using an existing reusable bag.',
    sdgNumbers: [12, 14],
  },
  {
    key: 'reusable_bottle_or_cup',
    category: 'waste',
    label: 'Reusable bottle or cup instead of disposable',
    unit: 'items',
    baseline: 'Single-use PET bottle / lined paper cup (~0.025 kg waste, ~0.08 kg CO2e)',
    co2eKgPerUnit: 0.08,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0.025,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 6,
    maxQuantityPerLog: 50,
    source: 'US EPA WARM / UNEP Single-Use Plastic Alternatives',
    version: '2024.1',
    assumptions: 'Assumes an existing reusable bottle/cup replaces a single-use container.',
    sdgNumbers: [12, 14],
  },
  {
    key: 'recycling_kg',
    category: 'waste',
    label: 'Sorted recycling (paper, glass, metal)',
    unit: 'kg',
    baseline: 'Mixed municipal recyclables diverted from landfill',
    co2eKgPerUnit: 0.45,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 1,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 8,
    maxQuantityPerLog: 100,
    source: 'US EPA WARM Model (conservative mixed recyclables factor)',
    version: '2024.1',
    assumptions: 'Conservative blended factor for clean household paper, cardboard, and containers.',
    sdgNumbers: [11, 12, 15],
  },
  {
    key: 'electricity_saved_kwh',
    category: 'energy',
    label: 'Electricity conserved',
    unit: 'kWh',
    baseline: 'Global average electricity grid (~0.436 kg CO2e/kWh)',
    co2eKgPerUnit: 0.436,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0,
    kwhPerUnit: 1,
    ecoPointsPerUnit: 8,
    maxQuantityPerLog: 200,
    source: 'IEA Global Electricity Emission Factor',
    version: '2024.1',
    assumptions: 'Uses IEA global average grid intensity; actual grid intensity varies by region.',
    sdgNumbers: [7, 13],
  },
  {
    key: 'plant_forward_meal',
    category: 'food',
    label: 'Plant-forward meal instead of beef-heavy meal',
    unit: 'meals',
    baseline: 'Average meat-heavy meal (~2.5 kg CO2e) vs plant-based (~0.7 kg CO2e)',
    co2eKgPerUnit: 1.8,
    waterLitresPerUnit: 150,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 12,
    maxQuantityPerLog: 21,
    source: 'Poore & Nemecek (2018), Science / Our World in Data',
    version: '2024.1',
    assumptions: 'Conservative difference between a ruminant-meat meal and a plant-forward meal.',
    sdgNumbers: [2, 12, 13, 15],
  },
  {
    key: 'tree_planted',
    category: 'nature',
    label: 'Tree planted & maintained',
    unit: 'trees',
    baseline: 'Young sapling annual sequestration estimate (~10 kg CO2e/yr once established)',
    co2eKgPerUnit: 10,
    waterLitresPerUnit: 0,
    wasteKgPerUnit: 0,
    kwhPerUnit: 0,
    ecoPointsPerUnit: 25,
    maxQuantityPerLog: 50,
    source: 'US Forest Service / Arbor Day Foundation (conservative early-year average)',
    version: '2024.1',
    assumptions: 'Estimated multi-year average sequestration per surviving sapling; not immediate.',
    sdgNumbers: [13, 15],
  },
];

export const FACTOR_BY_KEY = new Map<string, FactorDefinition>(
  ENVIRONMENTAL_FACTORS.map((f) => [f.key, f])
);

export interface ImpactCalculationResult {
  factorKey: string | null;
  category: string;
  inputQuantity: number;
  unit: string;
  co2eKgSaved: number;
  waterLitresSaved: number;
  wasteKgAvoided: number;
  kwhSaved: number;
  ecoPoints: number;
  sdgNumbers: number[];
  factorSource: string;
  factorVersion: string;
  assumptions: string;
  estimateAvailable: boolean;
}

/**
 * Matches free-text category/title/unit to a known factor key if factorKey is not explicitly provided.
 */
export function resolveFactorKey(category: string, title: string, unit: string): string | null {
  const text = `${category} ${title} ${unit}`.toLowerCase();
  if (text.includes('motorbike') || text.includes('motorcycle') || text.includes('scooter')) {
    return 'bike_vs_motorbike';
  }
  if (text.includes('bike') || text.includes('cycl')) {
    return 'bike_vs_car';
  }
  if (text.includes('walk')) {
    return 'walk_vs_car';
  }
  if (text.includes('transit') || text.includes('bus') || text.includes('train') || text.includes('metro')) {
    return 'public_transit_vs_car';
  }
  if (text.includes('shower')) {
    return 'shorter_shower';
  }
  if (text.includes('water') || text.includes('litre') || text.includes('liter')) {
    return 'water_saved_litres';
  }
  if (text.includes('bag')) {
    return 'avoided_plastic_bag';
  }
  if (text.includes('bottle') || text.includes('cup') || text.includes('plastic')) {
    return 'reusable_bottle_or_cup';
  }
  if (text.includes('recycl') || text.includes('paper') || text.includes('compost')) {
    return 'recycling_kg';
  }
  if (text.includes('electric') || text.includes('light') || text.includes('kwh') || text.includes('energy')) {
    return 'electricity_saved_kwh';
  }
  if (text.includes('meal') || text.includes('plant') || text.includes('vegan') || text.includes('vegetarian')) {
    return 'plant_forward_meal';
  }
  if (text.includes('tree') || text.includes('plant')) {
    return 'tree_planted';
  }
  return null;
}

/**
 * Server-side environmental impact and EcoPoints calculator.
 * Never trusts client-supplied CO2e or EcoPoints values.
 */
export function calculateActivityImpact(params: {
  factorKey?: string | null;
  category: string;
  title: string;
  quantity: number;
  unit: string;
}): ImpactCalculationResult {
  const safeQty = Math.max(0, Number.isFinite(params.quantity) ? params.quantity : 0);
  const resolvedKey =
    (params.factorKey && FACTOR_BY_KEY.has(params.factorKey) ? params.factorKey : null) ??
    resolveFactorKey(params.category, params.title, params.unit);

  const factor = resolvedKey ? FACTOR_BY_KEY.get(resolvedKey) : undefined;

  if (!factor) {
    // Factor cannot be confidently established: mark estimate as unavailable rather than inventing a value
    return {
      factorKey: null,
      category: params.category || 'general',
      inputQuantity: safeQty,
      unit: params.unit,
      co2eKgSaved: 0,
      waterLitresSaved: 0,
      wasteKgAvoided: 0,
      kwhSaved: 0,
      ecoPoints: Math.min(25, Math.max(5, Math.round(safeQty * 2))),
      sdgNumbers: [12, 13],
      factorSource: 'Unavailable — no verified factor matched this activity',
      factorVersion: 'N/A',
      assumptions: 'Impact estimate marked unavailable rather than inventing an unverified value.',
      estimateAvailable: false,
    };
  }

  const cappedQty = Math.min(safeQty, factor.maxQuantityPerLog);
  const round2 = (n: number) => Math.round(n * 100) / 100;

  // Cap single-log EcoPoints at 150 to prevent point farming
  const rawPoints = Math.round(cappedQty * factor.ecoPointsPerUnit);
  const ecoPoints = Math.min(150, Math.max(5, rawPoints));

  return {
    factorKey: factor.key,
    category: factor.category,
    inputQuantity: safeQty,
    unit: factor.unit,
    co2eKgSaved: round2(cappedQty * factor.co2eKgPerUnit),
    waterLitresSaved: round2(cappedQty * factor.waterLitresPerUnit),
    wasteKgAvoided: round2(cappedQty * factor.wasteKgPerUnit),
    kwhSaved: round2(cappedQty * factor.kwhPerUnit),
    ecoPoints,
    sdgNumbers: factor.sdgNumbers,
    factorSource: factor.source,
    factorVersion: factor.version,
    assumptions: factor.assumptions,
    estimateAvailable: true,
  };
}

export function getLevelForPoints(points: number): { name: string; minPoints: number; nextPoints: number | null } {
  if (points >= 1500) return { name: 'Planet Protector', minPoints: 1500, nextPoints: null };
  if (points >= 700) return { name: 'Eco Warrior', minPoints: 700, nextPoints: 1500 };
  if (points >= 300) return { name: 'Green Explorer', minPoints: 300, nextPoints: 700 };
  if (points >= 100) return { name: 'Sprout', minPoints: 100, nextPoints: 300 };
  return { name: 'Seedling', minPoints: 0, nextPoints: 100 };
}
