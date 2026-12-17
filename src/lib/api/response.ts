import 'server-only';

import { ZodError } from 'zod';

import { ApiError } from './errors';

import type { ApiResponse } from '@/types/api.types';

function json<T>(body: ApiResponse<T>, status: number) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export function success<T>(data: T, status: number) {
  return json({ success: true, data }, status);
}

export function failure(cause: unknown) {
  const error =
    cause instanceof ApiError
      ? cause
      : new ApiError(cause instanceof ZodError ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR');

  return json(
    { success: false, error: { code: error.code, message: error.message } },
    error.status,
  );
}
