import { readInsightsRequest } from '@/lib/api/insights';
import { withApi } from '@/lib/api/auth';
import { checkInsightRateLimit } from '@/lib/ai/rate-limit';
import { getEmployeePerformance } from '@/lib/services/review.service';
import { generateInsights } from '@/lib/services/insights';

export function POST(request: Request) {
  return withApi('employee', async ({ supabase, profile }) => {
    await readInsightsRequest(request);
    checkInsightRateLimit(profile.id);
    const { reviews } = await getEmployeePerformance(supabase, profile);
    return generateInsights(reviews, 'employee');
  });
}
