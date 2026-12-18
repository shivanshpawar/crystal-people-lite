import { z } from 'zod';

import type { CrystalInsights } from '@/types/insights.types';

const text = (max: number) => z.string().trim().min(1).max(max);
const evidenceMonth = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);

export class InsightsOutputError extends Error {}

export const insightsSchema = z.strictObject({
  summary: text(900),
  trendInterpretation: text(900),
  strengths: z
    .array(
      z.strictObject({
        title: text(120),
        explanation: text(900),
        evidenceMonths: z.array(evidenceMonth).min(1).max(6),
      }),
    )
    .min(2)
    .max(3),
  developmentAreas: z
    .array(
      z.strictObject({
        title: text(120),
        explanation: text(900),
        evidenceMonths: z.array(evidenceMonth).min(1).max(6),
        recommendedAction: text(500),
      }),
    )
    .min(2)
    .max(3),
  developmentPlan: z.strictObject({
    days30: z.array(text(300)).min(2).max(3),
    days60: z.array(text(300)).min(2).max(3),
    days90: z.array(text(300)).min(2).max(3),
  }),
  recommendations: z.array(text(500)).min(2).max(4),
  limitations: z.array(text(300)).min(1).max(3),
}) satisfies z.ZodType<CrystalInsights>;

export function parseInsightsOutput(textOutput: string, availableMonths: string[]) {
  const parsed = insightsSchema.parse(JSON.parse(textOutput));
  const months = new Set(availableMonths);
  const cited = [
    ...parsed.strengths.flatMap((item) => item.evidenceMonths),
    ...parsed.developmentAreas.flatMap((item) => item.evidenceMonths),
  ];
  if (cited.some((month) => !months.has(month))) {
    throw new InsightsOutputError('Evidence month is outside the supplied review history.');
  }
  return parsed;
}
