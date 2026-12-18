import assert from 'node:assert/strict';
import test from 'node:test';

import { generateGeminiInsights } from '@/lib/ai/gemini';
import { checkInsightRateLimit } from '@/lib/ai/rate-limit';
import { ApiError } from '@/lib/api/errors';
import { failure } from '@/lib/api/response';
import { analyzePerformance } from '@/lib/services/performance-analytics';

const evidence = {
  reviewMonth: '2026-02',
  outputQuality: 4,
  attendance: 4,
  teamwork: 4,
  overallRating: 4,
  comment: 'Reliable work.',
};
const analytics = analyzePerformance([
  { ...evidence, id: 'review', employeeId: 'employee', createdAt: '', updatedAt: '' },
]);

// Exercise the SDK and the server adapter without reading real credentials or sending traffic.
for (const [label, fetchResponse, status, code] of [
  [
    'deadline',
    async () => {
      throw new DOMException('Aborted', 'AbortError');
    },
    504,
    'AI_TIMEOUT',
  ],
  [
    'quota',
    async () => Response.json({ error: { message: 'private detail' } }, { status: 429 }),
    429,
    'AI_RATE_LIMITED',
  ],
  [
    'invalid model JSON',
    async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: 'private detail' }] } }] }),
    502,
    'AI_INVALID_OUTPUT',
  ],
  [
    'invalid structure',
    async () => Response.json({ candidates: [{ content: { parts: [{ text: '{}' }] } }] }),
    502,
    'AI_INVALID_OUTPUT',
  ],
  [
    'connection loss',
    async () => {
      throw new TypeError('private detail');
    },
    502,
    'AI_UNAVAILABLE',
  ],
] as const) {
  test('provider ' + label + ' returns a safe private error', async (t) => {
    const env = process.env;
    process.env = { ...env, GEMINI_API_KEY: 'test-only', GEMINI_MODEL: 'test-model' };
    t.after(() => {
      process.env = env;
    });
    const request = t.mock.method(globalThis, 'fetch', fetchResponse);
    await assert.rejects(generateGeminiInsights(analytics, [evidence], 'employee'), (error) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.code, code);
      const response = failure(error);
      assert.equal(response.status, status);
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
      assert.doesNotMatch(error.message, /private detail|test-only/);
      return true;
    });
    assert.equal(request.mock.callCount(), 1);
  });
}

test('the sixth request is limited per user until the rolling minute expires', (t) => {
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  for (let i = 0; i < 5; i++) checkInsightRateLimit('first');
  now += 59_999;
  assert.throws(() => checkInsightRateLimit('first'), { code: 'AI_RATE_LIMITED', status: 429 });
  assert.doesNotThrow(() => checkInsightRateLimit('second'));
  now += 1;
  assert.doesNotThrow(() => checkInsightRateLimit('first'));
});
