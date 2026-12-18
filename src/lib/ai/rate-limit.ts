import 'server-only';

import { ApiError } from '@/lib/api/errors';

const requests = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const LIMIT = 5;

export function checkInsightRateLimit(userId: string) {
  const now = Date.now();
  const recent = (requests.get(userId) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LIMIT) throw new ApiError('AI_RATE_LIMITED');
  recent.push(now);
  requests.set(userId, recent);
}
