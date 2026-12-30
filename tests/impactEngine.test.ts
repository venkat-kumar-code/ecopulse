import { describe, expect, it } from 'vitest';
import { calculateActivityImpact, getLevelForPoints, resolveFactorKey } from '../server/src/services/impactEngine.js';

describe('Environmental Impact Engine', () => {
  it('calculates CO2e savings for cycling instead of a petrol car', () => {
    const res = calculateActivityImpact({
      factorKey: 'bike_vs_car',
      category: 'transport',
      title: 'Cycled to work',
      quantity: 10,
      unit: 'km',
    });
    expect(res.estimateAvailable).toBe(true);
    expect(res.co2eKgSaved).toBe(1.7);
    expect(res.sdgNumbers).toEqual([3, 11, 13]);
    expect(res.ecoPoints).toBe(60);
    expect(res.factorSource).toContain('DEFRA');
  });

  it('calculates water savings for shorter showers', () => {
    const res = calculateActivityImpact({
      category: 'water',
      title: 'Took a shorter shower',
      quantity: 5,
      unit: 'minutes',
    });
    expect(res.estimateAvailable).toBe(true);
    expect(res.waterLitresSaved).toBe(45);
    expect(res.sdgNumbers).toContain(6);
  });

  it('caps EcoPoints per single log to prevent point farming', () => {
    const res = calculateActivityImpact({
      factorKey: 'tree_planted',
      category: 'nature',
      title: 'Planted trees',
      quantity: 50,
      unit: 'trees',
    });
    expect(res.ecoPoints).toBe(150);
  });

  it('marks estimate as unavailable when no verified factor matches', () => {
    const res = calculateActivityImpact({
      category: 'general',
      title: 'Attended local eco webinar',
      quantity: 1,
      unit: 'session',
    });
    expect(res.estimateAvailable).toBe(false);
    expect(res.co2eKgSaved).toBe(0);
    expect(res.factorSource).toContain('Unavailable');
  });

  it('resolves factor keys from natural descriptions', () => {
    expect(resolveFactorKey('transport', 'Rode bike instead of motorbike', 'km')).toBe('bike_vs_motorbike');
    expect(resolveFactorKey('food', 'Had a plant-forward lunch', 'meals')).toBe('plant_forward_meal');
  });

  it('computes user levels accurately', () => {
    expect(getLevelForPoints(0).name).toBe('Seedling');
    expect(getLevelForPoints(100).name).toBe('Sprout');
    expect(getLevelForPoints(300).name).toBe('Green Explorer');
    expect(getLevelForPoints(700).name).toBe('Eco Warrior');
    expect(getLevelForPoints(1500).name).toBe('Planet Protector');
  });
});
