import 'server-only';

import { generateGeminiInsights } from '@/lib/ai/gemini';
import { generateInsightsCore } from '@/lib/services/insights-core';

import type { InsightAudience } from '@/types/insights.types';
import type { Review } from '@/types/api.types';

export function generateInsights(reviews: Review[], audience: InsightAudience) {
  return generateInsightsCore(reviews, audience, generateGeminiInsights);
}
