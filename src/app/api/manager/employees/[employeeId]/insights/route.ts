import { readInsightsRequest } from '@/lib/api/insights';
import { withApi } from '@/lib/api/auth';
import { checkInsightRateLimit } from '@/lib/ai/rate-limit';
import { getEmployeeHistory } from '@/lib/services/employee.service';
import { generateInsights } from '@/lib/services/insights';
import { employeeIdSchema } from '@/lib/validations/review';

export function POST(request: Request, { params }: { params: Promise<{ employeeId: string }> }) {
  return withApi('manager', async ({ supabase, profile }) => {
    await readInsightsRequest(request);
    const employeeId = employeeIdSchema.parse((await params).employeeId);
    checkInsightRateLimit(profile.id);
    const { reviews } = await getEmployeeHistory(supabase, employeeId);
    return generateInsights(reviews, 'manager');
  });
}
