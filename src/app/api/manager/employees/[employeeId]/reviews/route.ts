import { withApi } from '@/lib/api/auth';
import { queryParams } from '@/lib/api/request';
import { getEmployeeHistory } from '@/lib/services/employee.service';
import { employeeIdSchema, noQuerySchema } from '@/lib/validations/review';

export function GET(request: Request, { params }: { params: Promise<{ employeeId: string }> }) {
  return withApi('manager', async ({ supabase }) => {
    noQuerySchema.parse(queryParams(request));
    const { employeeId } = await params;
    return getEmployeeHistory(supabase, employeeIdSchema.parse(employeeId));
  });
}
