export type InsightAudience = 'manager' | 'employee';

export type InsightCriterion = 'outputQuality' | 'attendance' | 'teamwork';

export type InsightEvidence = {
  reviewMonth: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  overallRating: number;
  comment: string;
};

export type PerformanceAnalytics = {
  reviewCount: number;
  analyzedReviewCount: number;
  reviewPeriod: { from: string; to: string } | null;
  latestOverall: number | null;
  averageOverall: number | null;
  averageOutputQuality: number | null;
  averageAttendance: number | null;
  averageTeamwork: number | null;
  latestCriteria: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
  } | null;
  criterionAverages: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
  } | null;
  historical: {
    month: string;
    outputQuality: number;
    attendance: number;
    teamwork: number;
    overallRating: number;
  }[];
  change: {
    overall: number;
    outputQuality: number;
    attendance: number;
    teamwork: number;
    consecutiveCalendarMonths: boolean;
  } | null;
  strongestCriteria: InsightCriterion[];
  weakestCriteria: InsightCriterion[];
  limitedHistory: boolean;
};

export type CrystalInsights = {
  summary: string;
  trendInterpretation: string;
  strengths: {
    title: string;
    explanation: string;
    evidenceMonths: string[];
  }[];
  developmentAreas: {
    title: string;
    explanation: string;
    evidenceMonths: string[];
    recommendedAction: string;
  }[];
  developmentPlan: {
    days30: string[];
    days60: string[];
    days90: string[];
  };
  recommendations: string[];
  limitations: string[];
};

export type InsightsResult = {
  audience: InsightAudience;
  generatedAt: string;
  insufficientData: boolean;
  analytics: PerformanceAnalytics;
  insights: CrystalInsights | null;
};
