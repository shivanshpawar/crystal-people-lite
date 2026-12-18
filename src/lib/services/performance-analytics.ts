import { roundedRatio } from '@/lib/performance';

import type { InsightCriterion, PerformanceAnalytics } from '@/types/insights.types';
import type { Review } from '@/types/api.types';

export const MAX_REVIEWS = 6;
const criteria: InsightCriterion[] = ['outputQuality', 'attendance', 'teamwork'];

function scoreTotal(review: Review) {
  return review.outputQuality + review.attendance + review.teamwork;
}

function average(values: number[]) {
  return values.length
    ? roundedRatio(
        values.reduce((sum, value) => sum + value, 0),
        values.length,
      )
    : null;
}

function consecutiveMonths(first: string, second: string) {
  const date = new Date(`${first}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - 1);
  return date.toISOString().slice(0, 7) === second;
}

export function analyzePerformance(reviews: Review[]): PerformanceAnalytics {
  const sorted = [...reviews].sort((a, b) => b.reviewMonth.localeCompare(a.reviewMonth));
  const bounded = sorted.slice(0, MAX_REVIEWS);
  const chronological = [...bounded].reverse();
  const reviewCount = sorted.length;

  if (!bounded.length) {
    return {
      reviewCount,
      analyzedReviewCount: 0,
      reviewPeriod: null,
      latestOverall: null,
      averageOverall: null,
      averageOutputQuality: null,
      averageAttendance: null,
      averageTeamwork: null,
      latestCriteria: null,
      criterionAverages: null,
      historical: [],
      change: null,
      strongestCriteria: [],
      weakestCriteria: [],
      limitedHistory: false,
    };
  }

  const latest = bounded[0];
  const previous = bounded[1];
  const criterionAverages = {
    outputQuality: average(bounded.map((review) => review.outputQuality))!,
    attendance: average(bounded.map((review) => review.attendance))!,
    teamwork: average(bounded.map((review) => review.teamwork))!,
  };
  const max = Math.max(...Object.values(criterionAverages));
  const min = Math.min(...Object.values(criterionAverages));

  return {
    reviewCount,
    analyzedReviewCount: bounded.length,
    reviewPeriod: {
      from: chronological[0].reviewMonth,
      to: latest.reviewMonth,
    },
    latestOverall: latest.overallRating,
    // Round once, as in the manager overview. Individual overall ratings are already rounded.
    averageOverall: roundedRatio(
      bounded.reduce((sum, review) => sum + scoreTotal(review), 0),
      bounded.length * 3,
    ),
    averageOutputQuality: criterionAverages.outputQuality,
    averageAttendance: criterionAverages.attendance,
    averageTeamwork: criterionAverages.teamwork,
    latestCriteria: {
      outputQuality: latest.outputQuality,
      attendance: latest.attendance,
      teamwork: latest.teamwork,
    },
    criterionAverages,
    historical: chronological.map((review) => ({
      month: review.reviewMonth,
      outputQuality: review.outputQuality,
      attendance: review.attendance,
      teamwork: review.teamwork,
      overallRating: review.overallRating,
    })),
    change: previous
      ? {
          overall: roundedRatio(scoreTotal(latest) - scoreTotal(previous), 3),
          outputQuality: latest.outputQuality - previous.outputQuality,
          attendance: latest.attendance - previous.attendance,
          teamwork: latest.teamwork - previous.teamwork,
          consecutiveCalendarMonths: consecutiveMonths(latest.reviewMonth, previous.reviewMonth),
        }
      : null,
    strongestCriteria: criteria.filter((criterion) => criterionAverages[criterion] === max),
    weakestCriteria: criteria.filter((criterion) => criterionAverages[criterion] === min),
    limitedHistory: reviewCount > MAX_REVIEWS,
  };
}
