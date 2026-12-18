'use client';

import { useRef, useState } from 'react';

import { generateInsights, RequestError } from '@/lib/api/client';
import { Icon } from '@/components/ui/artwork';

import { InsightsContent } from './insights-content';

import type { InsightsResult } from '@/types/api.types';

type State = {
  status: 'idle' | 'loading' | 'success' | 'error';
  data?: InsightsResult;
  error?: string;
};

export function InsightsPanel({
  endpoint,
  reviewCount,
}: {
  endpoint: string;
  reviewCount: number;
}) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const pending = useRef(false);

  async function handleGenerate() {
    if (pending.current) return;
    pending.current = true;
    setState((current) => ({ ...current, status: 'loading', error: undefined }));
    try {
      const data = await generateInsights(endpoint);
      setState({ status: 'success', data });
    } catch (error) {
      setState((current) => ({
        status: 'error',
        data: current.data,
        error:
          error instanceof RequestError
            ? error.message
            : 'Unable to connect. Check your connection and try again.',
      }));
    } finally {
      pending.current = false;
    }
  }

  if (reviewCount === 0) {
    return (
      <section className="panel section-pad" aria-labelledby="crystal-insights-heading">
        <div className="flex flex-wrap items-center gap-3">
          <Icon name="crystal-ai-fractured-spark" className="size-6" />
          <h2 id="crystal-insights-heading" className="subheading">
            Crystal Insights
          </h2>
          <span className="badge bg-ai-bg text-ai">AI-powered</span>
        </div>
        <p className="mt-2 text-muted-foreground">
          Insights will be available after a performance review is submitted.
        </p>
      </section>
    );
  }

  const loading = state.status === 'loading';

  return (
    <section className="panel section-pad" aria-labelledby="crystal-insights-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Icon name="crystal-ai-fractured-spark" className="size-6" />
            <h2 id="crystal-insights-heading" className="subheading">
              Crystal Insights
            </h2>
            <span className="badge bg-ai-bg text-ai">AI-powered</span>
          </div>
          <p className="mt-2 text-muted-foreground">
            Turn available performance reviews into actionable development coaching.
          </p>
        </div>
        <button type="button" className="button" disabled={loading} onClick={handleGenerate}>
          {loading
            ? 'Generating insights…'
            : state.data
              ? 'Regenerate insights'
              : 'Generate insights'}
        </button>
      </div>

      {loading && (
        <div role="status" aria-live="polite" className="mt-6 space-y-3">
          <span className="sr-only">Generating Crystal Insights</span>
          <div className="skeleton h-5 w-2/5" />
          <div className="skeleton h-24 w-full" />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
            <div className="skeleton h-24" />
          </div>
        </div>
      )}

      {state.error && (
        <div role="alert" className="feedback mt-5">
          {state.error}
        </div>
      )}

      {state.data && <InsightsContent result={state.data} />}

      {state.status === 'idle' && (
        <p className="mt-5 text-sm text-muted-foreground">
          Based on available performance review history. AI output is development support, not a
          verified employee assessment.
        </p>
      )}
    </section>
  );
}
