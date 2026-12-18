'use client';

import { useEffect, useState } from 'react';
import type { ApiResponse, CreateReviewInput, InsightsResult, Review } from '@/types/api.types';

const messages: Record<number, string> = {
  400: 'Check the employee, month, ratings and feedback and try again.',
  401: 'Your session has expired. Sign in again.',
  403: 'Access denied. Check your account and the site address.',
  404: 'This employee is no longer available. Choose another employee.',
  409: 'A review already exists for this employee and month.',
  413: 'The request is too large. Shorten your feedback and try again.',
  415: 'The review format was rejected. Reload the page and try again.',
  429: 'Insight generation is temporarily limited. Try again later.',
  500: 'Something went wrong. Try again in a moment.',
  502: 'The performance service is unavailable. Please try again.',
  503: 'Crystal Insights is not configured. Contact an administrator.',
  504: 'Insight generation timed out. Please try again.',
};

export class RequestError extends Error {
  constructor(readonly status: number) {
    super(messages[status] ?? 'Unable to connect. Check your connection and try again.');
  }
}

let redirecting = false;

export function hideWorkspace() {
  const workspace = document.getElementById('workspace');
  // Modal dialogs live in the browser's top layer, above their hidden parent.
  workspace
    ?.querySelectorAll<HTMLDialogElement>('dialog[open]')
    .forEach((dialog) => dialog.close());
  workspace?.setAttribute('hidden', '');
}

export function leaveWorkspace() {
  if (redirecting) return;
  redirecting = true;
  hideWorkspace();
  window.location.replace('/login');
}

async function request<T>(url: string, options: RequestInit, expected: number): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      mode: 'same-origin',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new RequestError(0);
  }
  if (response.status === 401) leaveWorkspace();
  const result: ApiResponse<T> | null = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(response.status);
  if (response.status !== expected || result?.success !== true || !result.data)
    throw new RequestError(502);
  return result.data;
}

export function getData<T>(url: string, signal: AbortSignal) {
  return request<T>(url, { signal }, 200);
}

export function submitReview(input: CreateReviewInput) {
  return request<Review>(
    '/api/manager/reviews',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    201,
  );
}

export function generateInsights(url: string) {
  return request<InsightsResult>(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    },
    200,
  );
}

export function useData<T>(url: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    url: string;
    attempt: number;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    getData<T>(url, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ url, attempt, data });
      },
      (error) => {
        if (!controller.signal.aborted)
          setResult({
            url,
            attempt,
            error: error instanceof RequestError ? error.message : messages[502],
          });
      },
    );
    return () => controller.abort();
  }, [url, attempt]);
  const current = result?.url === url && result.attempt === attempt ? result : null;
  return {
    data: current?.data,
    error: current?.error,
    loading: !!url && !current,
    retry: () => setAttempt((n) => n + 1),
  };
}
