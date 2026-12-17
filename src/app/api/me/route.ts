import { withApi } from '@/lib/api/auth';
import { queryParams } from '@/lib/api/request';
import { noQuerySchema } from '@/lib/validations/review';

export function GET(request: Request) {
  return withApi('authenticated', ({ profile }) => {
    noQuerySchema.parse(queryParams(request));
    return profile;
  });
}
