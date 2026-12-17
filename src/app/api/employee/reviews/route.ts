import { withApi } from '@/lib/api/auth';
import { queryParams } from '@/lib/api/request';
import { getEmployeePerformance } from '@/lib/services/review.service';
import { noQuerySchema } from '@/lib/validations/review';

export function GET(request: Request) {
  return withApi('employee', ({ supabase, profile }) => {
    noQuerySchema.parse(queryParams(request));
    return getEmployeePerformance(supabase, profile);
  });
}
