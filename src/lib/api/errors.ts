import 'server-only';

const errors = {
  VALIDATION_ERROR: [400, 'Invalid request.'],
  UNAUTHENTICATED: [401, 'Authentication required.'],
  FORBIDDEN: [403, 'Access denied.'],
  INVALID_ORIGIN: [403, 'A trusted request origin is required.'],
  EMPLOYEE_NOT_FOUND: [404, 'Employee not found.'],
  DUPLICATE_REVIEW: [409, 'This employee already has a review for that month.'],
  PAYLOAD_TOO_LARGE: [413, 'Request body is too large.'],
  UNSUPPORTED_MEDIA_TYPE: [415, 'Expected an application/json request.'],
  INTERNAL_ERROR: [500, 'Unable to process the request.'],
  UPSTREAM_ERROR: [502, 'Unable to reach the authentication or data service.'],
} as const;

export class ApiError extends Error {
  readonly status: number;

  constructor(readonly code: keyof typeof errors) {
    const [status, message] = errors[code];
    super(message);
    this.status = status;
  }
}

export function databaseError({ code }: { code: string }) {
  if (code === 'PGRST301' || code === 'PGRST303') return new ApiError('UNAUTHENTICATED');
  if (code === '42501') return new ApiError('FORBIDDEN');
  return new ApiError('UPSTREAM_ERROR');
}
