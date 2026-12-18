export type PageQuery = Record<string, string | string[] | undefined>;

export function roundedRatio(numerator: number, denominator: number) {
  return Math.round((numerator * 100) / denominator) / 100;
}

export function monthFor(value: PageQuery[string], current: string) {
  return typeof value === 'string' &&
    /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value) &&
    value <= current
    ? value
    : current;
}

export function monthLabel(month: string, short = false) {
  return new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: short ? 'short' : 'long',
    year: short ? undefined : 'numeric',
  });
}

export function submittedAt(timestamp: string) {
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp)) + ' IST'
  );
}

export function rating(value: number | null) {
  return value === null ? '—' : Number(value.toFixed(2)) + ' / 5';
}

export function reviewLink(month: string, employeeId?: string) {
  return '/manager/reviews/new?month=' + month + (employeeId ? '&employeeId=' + employeeId : '');
}

export function employeeLink(id: string, month: string) {
  return '/manager/employees/' + id + '?month=' + month;
}

export const categories = [
  { key: 'outputQuality', label: 'Output quality', color: 'var(--cp-chart-quality)' },
  { key: 'attendance', label: 'Attendance', color: 'var(--cp-chart-attendance)' },
  { key: 'teamwork', label: 'Teamwork', color: 'var(--cp-chart-teamwork)' },
] as const;
