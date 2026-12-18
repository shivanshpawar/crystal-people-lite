import type { UserRole } from '@/lib/auth/roles';

export type { InsightsResult } from './insights.types';

export type ApiResponse<T> =
  { success: true; data: T } | { success: false; error: { code: string; message: string } };

export type Employee = {
  id: string;
  fullName: string;
  employeeCode: string;
  department: string;
  jobTitle: string;
};

export type Profile = Employee & { role: UserRole };

export type Ratings = {
  outputQuality: number;
  attendance: number;
  teamwork: number;
};

export type ReviewSummary = Ratings & {
  id: string;
  reviewMonth: string;
  overallRating: number;
};

export type Review = ReviewSummary & {
  employeeId: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateReviewInput = Ratings & {
  employeeId: string;
  reviewMonth: string;
  comment: string;
};

export type DirectoryEntry = Employee &
  ({ status: 'pending'; review: null } | { status: 'completed'; review: ReviewSummary });

export type EmployeeDirectory = {
  month: string;
  totalEmployees: number;
  count: number;
  employees: DirectoryEntry[];
};

export type EmployeeHistory = {
  employee: Employee;
  reviews: Review[];
};

export type EmployeePerformance = EmployeeHistory & {
  employee: Profile;
  latestReview: Review | null;
  trend: (Ratings & { month: string; overallRating: number })[];
};

export type RatingAverages = {
  averageOverallRating: number | null;
  averageOutputQuality: number | null;
  averageAttendance: number | null;
  averageTeamwork: number | null;
};

export type ManagerOverview = RatingAverages & {
  month: string;
  totalEmployees: number;
  completedReviews: number;
  pendingReviews: number;
  completionPercentage: number;
  pendingEmployees: Employee[];
  trend: (RatingAverages & { month: string })[];
};
