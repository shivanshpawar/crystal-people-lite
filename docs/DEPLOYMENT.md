# Deployment

## Current status

This document describes how to deploy Crystal People (Lite). It does not claim that a production deployment or custom domain has been completed. No verified production URL is recorded in this repository.

## Vercel project

1. Push the repository to a Git provider and import it into Vercel.
2. Set the project root to the directory containing `package.json` and `pnpm-lock.yaml`.
3. Keep the detected Next.js framework, install and build settings. The project uses Next.js 16.5.3, pnpm 10.34.9 and Node.js 24.x as declared in `package.json`.
4. Add the environment variables below to the appropriate Vercel environment before deploying.
5. Deploy and verify the new deployment from its assigned domain.

The application uses standard Next.js App Router features and does not require a custom server, Express service, Prisma or a separate backend.

## Environment variables

Set these in Vercel Project Settings under **Environment Variables**:

| Variable                               | Required             | Purpose                                                                   |
| -------------------------------------- | -------------------- | ------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes                  | Supabase project URL                                                      |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes                  | Browser-safe key used with authenticated SSR sessions and RLS             |
| `APP_ORIGIN`                           | Yes in production    | Exact trusted HTTPS origin of the application                             |
| `GEMINI_API_KEY`                       | For Crystal Insights | Server-only Google Gemini API key                                         |
| `GEMINI_MODEL`                         | For Crystal Insights | Model identifier; the repository configuration is `gemini-3.1-flash-lite` |

Do not prefix Gemini values with `NEXT_PUBLIC_`. Do not add `SUPABASE_SECRET_KEY` to Vercel. That key is reserved for local provisioning and opt-in verification cleanup and is not used by application requests.

Configure variables for Production and, if needed, Preview. A variable change applies only to new deployments, so redeploy after changing values.

## Supabase configuration

Use the Supabase project whose schema and fictional or production data the application is intended to serve. Do not run `schema.sql` or `seed.sql` against an existing database without reviewing their effects.

In Supabase Authentication URL Configuration:

- Set the Site URL to the production HTTPS origin.
- Add the production origin and any required authentication redirect paths to the allowed redirect URLs.
- Add a narrowly scoped Vercel preview pattern only if previews are used.

The application disables public registration and anonymous sign-in. Provision authorized accounts through the approved process; do not use the fictional demonstration passwords for real users.

## Trusted origin and preview deployments

`APP_ORIGIN` must be the exact browser origin, including `https://` and any non-default port, with no path. The request checks also require the incoming `Host` to match the configured origin. This protects cookie-authenticated review and insight mutations from cross-origin requests.

Set the production value to the actual production domain. If testing a Preview deployment, configure its `APP_ORIGIN` to match the exact preview host used for testing, then redeploy that preview. A mismatch can cause same-origin mutations to return `403 INVALID_ORIGIN`. When adding a custom domain, update `APP_ORIGIN` and Supabase's Site URL and allowed URLs together.

## Post-deployment checks

- Confirm the deployment is the intended Production environment and serves over HTTPS.
- Sign in with an authorized manager and employee account.
- Confirm each role sees only its permitted workspace and records.
- Check read-only reviews and dashboards.
- Generate Crystal Insights explicitly with non-sensitive, appropriate review data. Confirm `GEMINI_API_KEY` and `GEMINI_MODEL` are set for that deployment if generation is unavailable.
- Inspect Vercel runtime logs and the API response code for provider or configuration errors.
- Use a disposable project and explicit write authorization for any production-like review submission test.

Crystal Insights sends the audience, calculated metrics, review months, ratings and up to 500 characters of each comment to Google. Redaction does not guarantee that free-text comments are anonymous. The feature is advisory, nonpersistent and subject to an instance-local rate limit; see [Architecture and Security](ARCHITECTURE.md#crystal-insights).

For more details, see [Vercel's Next.js deployment guide](https://vercel.com/docs/frameworks/full-stack/nextjs), [Vercel environment variables](https://vercel.com/docs/environment-variables) and [Supabase Auth redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls).
