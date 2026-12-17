import { withApi } from '@/lib/api/auth';
import { queryParams } from '@/lib/api/request';
import { getOverview } from '@/lib/services/overview.service';
import { overviewQuerySchema } from '@/lib/validations/review';

export function GET(request: Request) {
  return withApi('manager', ({ supabase }) => {
    const { month } = overviewQuerySchema.parse(queryParams(request));
    return getOverview(supabase, month);
  });
}
