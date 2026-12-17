import 'server-only';

import { ApiError, databaseError } from '@/lib/api/errors';

import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateReviewInput,
  Profile,
  EmployeePerformance,
  Review,
  ReviewSummary,
} from '@/types/api.types';
import type { Database } from '@/types/database.types';

export const SUMMARY_FIELDS =
  'id,reviewMonth:review_month,outputQuality:output_quality,attendance,teamwork';
const REVIEW_FIELDS = `${SUMMARY_FIELDS},employeeId:employee_id,comment,createdAt:created_at,updatedAt:updated_at`;

export function roundedRatio(numerator: number, denominator: number) {
  return Math.round((numerator * 100) / denominator) / 100;
}

export function formatReview<T extends Omit<ReviewSummary, 'overallRating'>>(row: T) {
  return {
    ...row,
    reviewMonth: row.reviewMonth.slice(0, 7),
    overallRating: roundedRatio(row.outputQuality + row.attendance + row.teamwork, 3),
  };
}

export async function listReviews(
  supabase: SupabaseClient<Database>,
  employeeId: string,
): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(REVIEW_FIELDS)
    .eq('employee_id', employeeId)
    .order('review_month', { ascending: false });

  if (error) throw databaseError(error);
  return data.map(formatReview);
}

export async function getEmployeePerformance(
  supabase: SupabaseClient<Database>,
  employee: Profile,
): Promise<EmployeePerformance> {
  const reviews = await listReviews(supabase, employee.id);
  return {
    employee,
    latestReview: reviews[0] ?? null,
    reviews,
    trend: reviews
      .map(({ reviewMonth, outputQuality, attendance, teamwork, overallRating }) => ({
        month: reviewMonth,
        outputQuality,
        attendance,
        teamwork,
        overallRating,
      }))
      .reverse(),
  };
}

export async function createReview(
  supabase: SupabaseClient<Database>,
  managerId: string,
  input: CreateReviewInput,
): Promise<Review> {
  const { data, error } = await supabase
    .from('reviews')
    .insert({
      employee_id: input.employeeId,
      manager_id: managerId,
      review_month: `${input.reviewMonth}-01`,
      output_quality: input.outputQuality,
      attendance: input.attendance,
      teamwork: input.teamwork,
      comment: input.comment,
    })
    .select(REVIEW_FIELDS)
    .single();

  // The database arbitrates concurrent submissions for the same employee and month.
  if (error?.code === '23505') throw new ApiError('DUPLICATE_REVIEW');
  if (error?.code === '23503' || error?.code === '23514') throw new ApiError('VALIDATION_ERROR');
  if (error) throw databaseError(error);
  return formatReview(data);
}
