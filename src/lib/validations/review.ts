import { z } from 'zod';

import type { CreateReviewInput } from '@/types/api.types';

const kolkata = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
});

export function currentMonth() {
  return kolkata.format(new Date());
}

export const employeeIdSchema = z.uuid();
const monthSchema = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);
const rating = z.number().int().min(1).max(5);

export const noQuerySchema = z.strictObject({});
export const overviewQuerySchema = z.strictObject({
  month: monthSchema.default(currentMonth),
});
export const directoryQuerySchema = overviewQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  department: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['completed', 'pending']).optional(),
});
export type DirectoryQuery = z.infer<typeof directoryQuerySchema>;

export const createReviewSchema = z.strictObject({
  employeeId: employeeIdSchema,
  reviewMonth: monthSchema.refine((month) => month <= currentMonth()),
  outputQuality: rating,
  attendance: rating,
  teamwork: rating,
  // PostgreSQL char_length counts Unicode code points, not UTF-16 code units.
  comment: z
    .string()
    .trim()
    .min(1)
    .refine(
      (text) => !text.includes('\0') && text.isWellFormed() && Array.from(text).length <= 2000,
    ),
}) satisfies z.ZodType<CreateReviewInput>;
