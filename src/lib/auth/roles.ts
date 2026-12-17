export const ROLES = {
  MANAGER: 'manager',
  EMPLOYEE: 'employee',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export function isUserRole(value: unknown): value is UserRole {
  return value === ROLES.MANAGER || value === ROLES.EMPLOYEE;
}

export function getDashboardPath(role: UserRole): '/manager' | '/employee' {
  return role === ROLES.MANAGER ? '/manager' : '/employee';
}
