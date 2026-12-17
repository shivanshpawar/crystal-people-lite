import { withApi } from '@/lib/api/auth';
import { queryParams, readMutation } from '@/lib/api/request';
import { getEmployee } from '@/lib/services/employee.service';
import { createReview } from '@/lib/services/review.service';
import { createReviewSchema, noQuerySchema } from '@/lib/validations/review';

export function POST(request: Request) {
  return withApi(
    'manager',
    async ({ supabase, profile }) => {
      noQuerySchema.parse(queryParams(request));
      const input = createReviewSchema.parse(await readMutation(request));
      await getEmployee(supabase, input.employeeId);
      return createReview(supabase, profile.id, input);
    },
    201,
  );
}
