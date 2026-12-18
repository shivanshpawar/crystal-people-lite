import 'server-only';

// Login, refresh and logout all run on the server. Use the same flags for each
// cookie chunk and derive transport security from the configured app origin.
export function sessionCookieOptions() {
  const origin = new URL(process.env.APP_ORIGIN || 'http://localhost:3000');
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: origin.protocol === 'https:',
  };
}
