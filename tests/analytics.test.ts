import assert from 'node:assert/strict';
import test from 'node:test';

import { analyzePerformance } from '@/lib/services/performance-analytics';

import type { Review } from '@/types/api.types';

function review(
  month: string,
  outputQuality: number,
  attendance: number,
  teamwork: number,
): Review {
  const overallRating = Math.round(((outputQuality + attendance + teamwork) / 3) * 100) / 100;
  return {
    id: `review-${month}`,
    employeeId: 'employee',
    reviewMonth: month,
    outputQuality,
    attendance,
    teamwork,
    overallRating,
    comment: `Comment ${month}`,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

test('empty history preserves null metrics without fabricated zeros', () => {
  const analytics = analyzePerformance([]);
  assert.equal(analytics.analyzedReviewCount, 0);
  assert.equal(analytics.latestOverall, null);
  assert.equal(analytics.averageOverall, null);
  assert.deepEqual(analytics.historical, []);
});

test('single review is valid but has no historical change', () => {
  const analytics = analyzePerformance([review('2026-05', 4, 3, 5)]);
  assert.equal(analytics.reviewCount, 1);
  assert.equal(analytics.latestOverall, 4);
  assert.equal(analytics.averageOverall, 4);
  assert.equal(analytics.change, null);
});

test('multiple unsorted reviews produce deterministic averages and change', () => {
  const analytics = analyzePerformance([
    review('2026-03', 5, 4, 3),
    review('2026-01', 3, 3, 3),
    review('2026-02', 4, 4, 4),
  ]);

  assert.equal(analytics.latestOverall, 4);
  assert.equal(analytics.averageOverall, 3.67);
  assert.equal(analytics.averageOutputQuality, 4);
  assert.equal(analytics.averageAttendance, 3.67);
  assert.equal(analytics.averageTeamwork, 3.33);
  assert.equal(analytics.change?.overall, 0);
  assert.equal(analytics.change?.consecutiveCalendarMonths, true);
  assert.deepEqual(
    analytics.historical.map((item) => item.month),
    ['2026-01', '2026-02', '2026-03'],
  );
});

test('average and change round only after combining the original ratings', () => {
  const analytics = analyzePerformance([
    review('2026-03', 5, 4, 4),
    review('2026-02', 4, 4, 3),
    review('2026-01', 4, 4, 3),
  ]);
  assert.equal(analytics.averageOverall, 3.89);
  assert.equal(analytics.change?.overall, 0.67);
  assert.equal(
    analyzePerformance([review('2026-03', 4, 4, 4), review('2026-02', 4, 4, 3)]).averageOverall,
    3.83,
  );
});

test('nonconsecutive available reviews are not described as consecutive', () => {
  const analytics = analyzePerformance([review('2026-03', 5, 5, 5), review('2026-01', 3, 3, 3)]);
  assert.equal(analytics.change?.consecutiveCalendarMonths, false);
});

test('ties identify all strongest and weakest criteria', () => {
  const analytics = analyzePerformance([review('2026-03', 5, 5, 5), review('2026-02', 4, 4, 4)]);
  assert.deepEqual(analytics.strongestCriteria, ['outputQuality', 'attendance', 'teamwork']);
  assert.deepEqual(analytics.weakestCriteria, ['outputQuality', 'attendance', 'teamwork']);
});

test('history is bounded to six most recent available reviews', () => {
  const analytics = analyzePerformance([
    review('2026-07', 5, 5, 5),
    review('2026-06', 5, 5, 5),
    review('2026-05', 5, 5, 5),
    review('2026-04', 5, 5, 5),
    review('2026-03', 5, 5, 5),
    review('2026-02', 5, 5, 5),
    review('2026-01', 5, 5, 5),
  ]);
  assert.equal(analytics.reviewCount, 7);
  assert.equal(analytics.analyzedReviewCount, 6);
  assert.equal(analytics.reviewPeriod?.from, '2026-02');
  assert.equal(analytics.limitedHistory, true);
});
