import 'server-only';

import { queryParams, readMutation } from '@/lib/api/request';
import { insightsRequestSchema } from '@/lib/validations/insights';
import { noQuerySchema } from '@/lib/validations/review';

export async function readInsightsRequest(request: Request) {
  noQuerySchema.parse(queryParams(request));
  insightsRequestSchema.parse(await readMutation(request));
}
