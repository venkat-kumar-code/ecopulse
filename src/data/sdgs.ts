import type { SDGInfo, EnvironmentalFactorInfo } from '../types';
import { SDG_LIST } from '../../server/src/data/sdgs';
import { ENVIRONMENTAL_FACTORS } from '../../server/src/services/impactEngine';

export const OFFICIAL_SDGS: SDGInfo[] = SDG_LIST;
export const CLIENT_FACTORS: EnvironmentalFactorInfo[] = ENVIRONMENTAL_FACTORS;

export const DAILY_SDG_ACTIONS = [
  { id: 'bottle', title: 'Carry a reusable water bottle', sdg: 12, category: 'waste', quantity: 1, unit: 'items', factorKey: 'reusable_bottle_or_cup' },
  { id: 'walk', title: 'Walk instead of driving for a short trip', sdg: 11, category: 'transport', quantity: 2, unit: 'km', factorKey: 'walk_vs_car' },
  { id: 'lights', title: 'Switch off unnecessary lights & standby loads', sdg: 7, category: 'energy', quantity: 1, unit: 'kWh', factorKey: 'electricity_saved_kwh' },
  { id: 'recycle', title: 'Separate clean recyclable paper or glass', sdg: 12, category: 'waste', quantity: 1, unit: 'kg', factorKey: 'recycling_kg' },
  { id: 'shower', title: 'Take a shorter 5-minute shower', sdg: 6, category: 'water', quantity: 4, unit: 'minutes', factorKey: 'shorter_shower' },
];

export interface QuizQuestion {
  id: string;
  sdg: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const SDG_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    sdg: 13,
    difficulty: 'Beginner',
    question: 'Which everyday transport swap most directly reduces urban tailpipe CO₂ emissions?',
    options: [
      'Cycling or walking instead of a solo petrol car trip',
      'Keeping car windows rolled down on highways',
      'Driving faster to spend less time on the road',
      'Using disposable coffee cups in transit',
    ],
    correctIndex: 0,
    explanation: 'Cycling and walking have zero tailpipe emissions and directly replace fossil-fuel passenger vehicle trips (SDG 11 & SDG 13).',
  },
  {
    id: 'q2',
    sdg: 6,
    difficulty: 'Beginner',
    question: 'Roughly how much water can a standard 9 L/min showerhead save when you shorten a shower by 4 minutes?',
    options: ['About 4 litres', 'About 15 litres', 'About 36 litres', 'About 200 litres'],
    correctIndex: 2,
    explanation: 'At ~9 litres per minute, saving 4 minutes conserves roughly 36 litres of treated freshwater plus water-heating energy (SDG 6).',
  },
  {
    id: 'q3',
    sdg: 12,
    difficulty: 'Intermediate',
    question: 'Why does refusing single-use plastic bags and bottles also support SDG 14 (Life Below Water)?',
    options: [
      'Plastic bags dissolve into ocean nutrients',
      'Preventing plastic waste on land reduces plastic runoff into rivers and oceans',
      'Single-use plastics only affect mountain ecosystems',
      'Reusable bottles create more marine litter',
    ],
    correctIndex: 1,
    explanation: 'Most marine plastic originates on land. Avoiding single-use items stops waste before it can enter watersheds and oceans.',
  },
  {
    id: 'q4',
    sdg: 7,
    difficulty: 'Intermediate',
    question: 'Which UN Sustainable Development Goal focuses specifically on Affordable and Clean Energy?',
    options: ['SDG 3', 'SDG 7', 'SDG 11', 'SDG 15'],
    correctIndex: 1,
    explanation: 'SDG 7 is "Affordable and Clean Energy" — expanding renewable energy and improving energy efficiency.',
  },
  {
    id: 'q5',
    sdg: 2,
    difficulty: 'Advanced',
    question: 'Approximately what share of global food produced for human consumption is lost or wasted?',
    options: ['Around 5%', 'Around 10%', 'Around one-third', 'Over 75%'],
    correctIndex: 2,
    explanation: 'According to FAO/UN estimates, roughly one-third of all food produced globally is lost or wasted, making meal planning and composting impactful for SDG 2 and SDG 12.',
  },
  {
    id: 'q6',
    sdg: 17,
    difficulty: 'Beginner',
    question: 'What is the core focus of SDG 17?',
    options: [
      'Marine biodiversity only',
      'Partnerships for the Goals — working together across communities and nations',
      'Urban rail systems',
      'Industrial mining',
    ],
    correctIndex: 1,
    explanation: 'SDG 17 emphasizes global and local partnerships so communities, institutions, and individuals can achieve shared sustainability goals.',
  },
];
