import 'server-only';

import { ApiError } from './errors';

const maxBytes = 16 * 1024;

export function queryParams(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = Object.fromEntries(params);
  if (Object.keys(query).length !== params.size) throw new ApiError('VALIDATION_ERROR');
  return query;
}

export async function readMutation(request: Request): Promise<unknown> {
  // Trust a configured origin, never the supplied Host or forwarding headers.
  const trusted = new URL(process.env.APP_ORIGIN || 'http://localhost:3000');
  if (
    !['http:', 'https:'].includes(trusted.protocol) ||
    request.headers.get('origin') !== trusted.origin ||
    request.headers.get('host') !== trusted.host
  ) {
    throw new ApiError('INVALID_ORIGIN');
  }

  const mediaType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') throw new ApiError('UNSUPPORTED_MEDIA_TYPE');
  if (Number(request.headers.get('content-length')) > maxBytes) {
    throw new ApiError('PAYLOAD_TOO_LARGE');
  }

  // Content-Length can be absent for streamed bodies. Count bytes before parsing.
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError('VALIDATION_ERROR');
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.length > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new ApiError('PAYLOAD_TOO_LARGE');
      }
      bytes.set(value, length);
      length += value.length;
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('VALIDATION_ERROR');
  } finally {
    reader.releaseLock();
  }
}
