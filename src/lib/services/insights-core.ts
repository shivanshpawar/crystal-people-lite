import { analyzePerformance, MAX_REVIEWS } from '@/lib/services/performance-analytics';

import type {
  CrystalInsights,
  InsightAudience,
  InsightEvidence,
  InsightsResult,
  PerformanceAnalytics,
} from '@/types/insights.types';
import type { Review } from '@/types/api.types';

export type InsightProvider = (
  analytics: PerformanceAnalytics,
  evidence: InsightEvidence[],
  audience: InsightAudience,
) => Promise<CrystalInsights>;

export async function generateInsightsCore(
  reviews: Review[],
  audience: InsightAudience,
  provider: InsightProvider,
): Promise<InsightsResult> {
  const analytics = analyzePerformance(reviews);
  const generatedAt = new Date().toISOString();
  if (!analytics.analyzedReviewCount) {
    return {
      audience,
      generatedAt,
      insufficientData: true,
      analytics,
      insights: null,
    };
  }

  const evidence: InsightEvidence[] = [...reviews]
    .sort((a, b) => b.reviewMonth.localeCompare(a.reviewMonth))
    .slice(0, MAX_REVIEWS)
    .map(({ reviewMonth, outputQuality, attendance, teamwork, overallRating, comment }) => ({
      reviewMonth,
      outputQuality,
      attendance,
      teamwork,
      overallRating,
      comment,
    }));
  const insights = await provider(analytics, evidence, audience);
  return {
    audience,
    generatedAt,
    insufficientData: false,
    analytics,
    insights,
  };
}
