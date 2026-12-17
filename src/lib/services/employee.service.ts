import 'server-only';

import { ApiError, databaseError } from '@/lib/api/errors';

import { formatReview, listReviews, SUMMARY_FIELDS } from './review.service';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { DirectoryQuery } from '@/lib/validations/review';
import type {
  DirectoryEntry,
  Employee,
  EmployeeDirectory,
  EmployeeHistory,
} from '@/types/api.types';
import type { Database } from '@/types/database.types';

export const PROFILE_FIELDS =
  'id,fullName:full_name,employeeCode:employee_code,department,jobTitle:job_title';

export async function getEmployee(
  supabase: SupabaseClient<Database>,
  employeeId: string,
): Promise<Employee> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_FIELDS)
    .eq('id', employeeId)
    .eq('role', 'employee')
    .maybeSingle();

  if (error) throw databaseError(error);
  if (!data) throw new ApiError('EMPLOYEE_NOT_FOUND');
  return data;
}

export async function getEmployeeHistory(
  supabase: SupabaseClient<Database>,
  employeeId: string,
): Promise<EmployeeHistory> {
  const employee = await getEmployee(supabase, employeeId);
  return { employee, reviews: await listReviews(supabase, employee.id) };
}

export async function employeesWithReviews(
  supabase: SupabaseClient<Database>,
  from: string,
  through: string,
) {
  // Filter the embedded reviews only. The left join keeps unreviewed employees.
  const { data, error } = await supabase
    .from('profiles')
    .select(`${PROFILE_FIELDS},reviews!reviews_employee_id_fkey(${SUMMARY_FIELDS})`)
    .eq('role', 'employee')
    .gte('reviews.review_month', `${from}-01`)
    .lte('reviews.review_month', `${through}-01`)
    .order('employee_code');

  if (error) throw databaseError(error);
  return data.map(({ reviews, ...employee }) => ({ employee, reviews: reviews.map(formatReview) }));
}

export async function getDirectory(
  supabase: SupabaseClient<Database>,
  { month, search, department, status }: DirectoryQuery,
): Promise<EmployeeDirectory> {
  const rows = await employeesWithReviews(supabase, month, month);
  const term = search?.toLowerCase();
  const employees: DirectoryEntry[] = [];

  // Literal matching keeps search text out of PostgREST filter expressions.
  for (const { employee, reviews } of rows) {
    if (department && department.toLowerCase() !== employee.department.toLowerCase()) continue;
    if (
      term &&
      !employee.fullName.toLowerCase().includes(term) &&
      !employee.employeeCode.toLowerCase().includes(term)
    )
      continue;
    const review = reviews[0];
    const entry: DirectoryEntry = review
      ? { ...employee, status: 'completed', review }
      : { ...employee, status: 'pending', review: null };
    if (!status || entry.status === status) employees.push(entry);
  }

  return { month, totalEmployees: rows.length, count: employees.length, employees };
}
