import { withApi } from '@/lib/api/auth';
import { queryParams } from '@/lib/api/request';
import { getDirectory } from '@/lib/services/employee.service';
import { directoryQuerySchema } from '@/lib/validations/review';

export function GET(request: Request) {
  return withApi('manager', ({ supabase }) =>
    getDirectory(supabase, directoryQuerySchema.parse(queryParams(request))),
  );
}
