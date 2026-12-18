import 'server-only';

import { employeesWithReviews } from './employee.service';
import { roundedRatio } from '@/lib/performance';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ManagerOverview, RatingAverages, Ratings } from '@/types/api.types';
import type { Database } from '@/types/database.types';

function averages(reviews: Ratings[]): RatingAverages {
  const count = reviews.length;
  let quality = 0;
  let attendance = 0;
  let teamwork = 0;
  for (const review of reviews) {
    quality += review.outputQuality;
    attendance += review.attendance;
    teamwork += review.teamwork;
  }
  // Average the original scores so rounding an individual review cannot skew the trend.
  return {
    averageOverallRating: count ? roundedRatio(quality + attendance + teamwork, count * 3) : null,
    averageOutputQuality: count ? roundedRatio(quality, count) : null,
    averageAttendance: count ? roundedRatio(attendance, count) : null,
    averageTeamwork: count ? roundedRatio(teamwork, count) : null,
  };
}

export async function getOverview(
  supabase: SupabaseClient<Database>,
  month: string,
): Promise<ManagerOverview> {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(`${month}-01T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - 5 + index);
    return date.toISOString().slice(0, 7);
  });

  const rows = await employeesWithReviews(supabase, months[0], month);
  const reviews = rows.flatMap((row) => row.reviews);
  const pendingEmployees = rows
    .filter((row) => !row.reviews.some((review) => review.reviewMonth === month))
    .map((row) => row.employee);
  const completedReviews = rows.length - pendingEmployees.length;
  const trend = months.map((period) => ({
    month: period,
    ...averages(reviews.filter((review) => review.reviewMonth === period)),
  }));

  return {
    ...trend[trend.length - 1],
    totalEmployees: rows.length,
    completedReviews,
    pendingReviews: pendingEmployees.length,
    completionPercentage: rows.length ? roundedRatio(completedReviews * 100, rows.length) : 0,
    pendingEmployees,
    trend,
  };
}
