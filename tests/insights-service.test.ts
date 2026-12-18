import assert from 'node:assert/strict';
import test from 'node:test';

import { generateInsightsCore } from '@/lib/services/insights-core';

import type { CrystalInsights } from '@/types/insights.types';
import type { Review } from '@/types/api.types';

const review: Review = {
  id: 'review',
  employeeId: 'employee',
  reviewMonth: '2026-02',
  outputQuality: 4,
  attendance: 4,
  teamwork: 4,
  overallRating: 4,
  comment: 'Reliable work.',
  createdAt: '2026-02-01T00:00:00Z',
  updatedAt: '2026-02-01T00:00:00Z',
};

const insights: CrystalInsights = {
  summary: 'The available evidence supports a consistent performance summary.',
  trendInterpretation: 'A single review does not establish a trend.',
  strengths: [
    {
      title: 'Reliable delivery',
      explanation: 'The supplied ratings support this strength.',
      evidenceMonths: ['2026-02'],
    },
    {
      title: 'Team support',
      explanation: 'The supplied ratings support this strength.',
      evidenceMonths: ['2026-02'],
    },
  ],
  developmentAreas: [
    {
      title: 'Planning',
      explanation: 'The supplied evidence indicates an opportunity.',
      evidenceMonths: ['2026-02'],
      recommendedAction: 'Use weekly milestones.',
    },
    {
      title: 'Feedback',
      explanation: 'The supplied evidence indicates an opportunity.',
      evidenceMonths: ['2026-02'],
      recommendedAction: 'Request a focused check-in.',
    },
  ],
  developmentPlan: {
    days30: ['Set weekly priorities.', 'Document blockers.'],
    days60: ['Review progress.', 'Adjust priorities.'],
    days90: ['Reflect on progress.', 'Set the next goal.'],
  },
  recommendations: ['Use the evidence in coaching.', 'Review progress periodically.'],
  limitations: ['Only one review is available.'],
};

test('no review history does not invoke a provider', async () => {
  let calls = 0;
  const result = await generateInsightsCore([], 'employee', async () => {
    calls += 1;
    return insights;
  });
  assert.equal(calls, 0);
  assert.equal(result.insufficientData, true);
  assert.equal(result.insights, null);
});

test('mocked provider response is returned with deterministic analytics', async () => {
  let calls = 0;
  const result = await generateInsightsCore([review], 'manager', async (_analytics, evidence) => {
    calls += 1;
    assert.equal(evidence.length, 1);
    assert.equal(evidence[0].reviewMonth, '2026-02');
    return insights;
  });
  assert.equal(calls, 1);
  assert.equal(result.insufficientData, false);
  assert.equal(result.insights, insights);
  assert.equal(result.analytics.latestOverall, 4);
});

test('repeated generation invokes the provider for each explicit request', async () => {
  let calls = 0;
  const provider = async () => {
    calls += 1;
    return insights;
  };
  await generateInsightsCore([review], 'employee', provider);
  await generateInsightsCore([review], 'employee', provider);
  assert.equal(calls, 2);
});

test('only the six latest months and the allowed evidence fields reach the provider', async () => {
  const reviews = Array.from({ length: 7 }, (_, i) => ({
    ...review,
    reviewMonth: '2026-0' + (i + 1),
    comment: i === 0 ? 'Out of range' : review.comment,
  }));
  await generateInsightsCore(reviews, 'employee', async (analytics, evidence, audience) => {
    assert.equal(audience, 'employee');
    assert.equal(evidence.length, 6);
    assert.deepEqual(
      evidence.map((item) => item.reviewMonth),
      analytics.historical.map((item) => item.month).reverse(),
    );
    for (const entry of evidence) {
      assert.deepEqual(Object.keys(entry).sort(), [
        'attendance',
        'comment',
        'outputQuality',
        'overallRating',
        'reviewMonth',
        'teamwork',
      ]);
      assert.equal(entry.comment, review.comment);
    }
    return insights;
  });
});
