import 'server-only';

import { ApiError as GeminiApiError, GoogleGenAI } from '@google/genai';
import { z } from 'zod';

import { ApiError } from '@/lib/api/errors';
import { buildInsightsPrompt } from '@/lib/ai/insights-prompt';
import { InsightsOutputError, insightsSchema, parseInsightsOutput } from '@/lib/ai/insights-schema';

import type {
  InsightAudience,
  InsightEvidence,
  PerformanceAnalytics,
} from '@/types/insights.types';

function providerError(error: unknown) {
  if (error instanceof GeminiApiError) {
    if (error.status === 429) return new ApiError('AI_RATE_LIMITED');
    if (error.status === 408 || error.status === 504) return new ApiError('AI_TIMEOUT');
    if (error.status === 401 || error.status === 403) {
      return new ApiError('AI_NOT_CONFIGURED');
    }
  }
  if (
    error instanceof DOMException &&
    (error.name === 'AbortError' || error.name === 'TimeoutError')
  ) {
    return new ApiError('AI_TIMEOUT');
  }
  if (error instanceof Error && /timed?\s*out|timeout/i.test(error.message)) {
    return new ApiError('AI_TIMEOUT');
  }
  return new ApiError('AI_UNAVAILABLE');
}

export async function generateGeminiInsights(
  analytics: PerformanceAnalytics,
  evidence: InsightEvidence[],
  audience: InsightAudience,
) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();
  if (!apiKey || !model) throw new ApiError('AI_NOT_CONFIGURED');

  const prompt = buildInsightsPrompt(analytics, evidence, audience);
  const responseJsonSchema = z.toJSONSchema(insightsSchema);
  delete responseJsonSchema.$schema;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: prompt.contents,
      config: {
        systemInstruction: prompt.systemInstruction,
        responseMimeType: 'application/json',
        responseJsonSchema,
        temperature: 0.2,
        maxOutputTokens: 1800,
        httpOptions: {
          timeout: 15000,
          retryOptions: { attempts: 1 },
        },
      },
    });
    if (!response.text) throw new ApiError('AI_INVALID_OUTPUT');
    return parseInsightsOutput(
      response.text,
      evidence.map((review) => review.reviewMonth),
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (
      error instanceof z.ZodError ||
      error instanceof SyntaxError ||
      error instanceof InsightsOutputError
    ) {
      throw new ApiError('AI_INVALID_OUTPUT');
    }
    throw providerError(error);
  }
}
