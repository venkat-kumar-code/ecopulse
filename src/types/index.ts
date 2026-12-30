export interface UserProfile {
  id: string;
  email: string;
  phone?: string | null;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  timezone: string;
  interests: string[];
  ecoPoints: number;
  isDemo: boolean;
  publicProfile: boolean;
  publicActivity: boolean;
  notifyDailyAction: boolean;
  notifyWeeklyReport: boolean;
  onboardingDone: boolean;
  level: {
    name: string;
    minPoints: number;
    nextPoints: number | null;
  };
}

export interface ImpactRecord {
  id: string;
  inputQuantity: number;
  unit: string;
  factorValue: number;
  factorUnit: string;
  co2eKgSaved: number;
  waterLitresSaved: number;
  wasteKgAvoided: number;
  kwhSaved: number;
  factorSource: string;
  factorVersion: string;
  assumptions: string;
  isEstimate: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  category: string;
  quantity: number;
  unit: string;
  baseline: string;
  isPublic: boolean;
  isDemo: boolean;
  performedAt: string;
  impactRecord?: ImpactRecord | null;
  sdgLinks?: { sdgNumber: number }[];
  community?: { id: string; name: string } | null;
}

export interface CommunityItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  creatorId?: string | null;
  isPublic: boolean;
  isDemo: boolean;
  memberCount: number;
  activityCount: number;
  isMember: boolean;
  impact: {
    co2eKgSaved: number;
    waterLitresSaved: number;
    wasteKgAvoided: number;
  };
}

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  category: string;
  targetCount: number;
  endDate: string;
  rewardPoints: number;
  isDemo: boolean;
  participantCount: number;
  community?: { id: string; name: string } | null;
  myParticipation?: {
    progress: number;
    completed: boolean;
    joinedAt: string;
  } | null;
}

export interface SDGInfo {
  number: number;
  title: string;
  color: string;
  shortDesc: string;
  simpleExplanation: string;
  whyItMatters: string;
  globalChallenges: string[];
  realWorldProblems: string[];
  individualActions: string[];
  communityActions: string[];
  relatedGoals: number[];
}

export interface EnvironmentalFactorInfo {
  key: string;
  category: string;
  label: string;
  unit: string;
  baseline: string;
  co2eKgPerUnit: number;
  waterLitresPerUnit: number;
  wasteKgPerUnit: number;
  kwhPerUnit: number;
  ecoPointsPerUnit: number;
  source: string;
  version: string;
  assumptions: string;
  sdgNumbers: number[];
}
