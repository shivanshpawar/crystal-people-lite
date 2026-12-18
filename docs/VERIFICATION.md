# Verification

## Latest completed audit — 18 December 2026

The latest audit completed with zero failed checks. It records **191 successful test executions**, not 191 unique test cases. Nine mutation-dependent checks were skipped. The two AI browser runs repeat the same five scenarios against different providers.

| Suite                                    |  Passed | Skipped |
| ---------------------------------------- | ------: | ------: |
| Database and RLS                         |      15 |       0 |
| Authentication                           |      14 |       0 |
| REST API regression                      |      58 |       5 |
| Frontend regression in Chrome            |      69 |       4 |
| Crystal Insights focused tests           |      25 |       0 |
| Crystal Insights browser, local provider |       5 |       0 |
| Crystal Insights browser, live Gemini    |       5 |       0 |
| **Total**                                | **191** |   **9** |

The latest API and frontend runs did not create, edit or delete reviews. Five API and four browser checks that require a temporary review were skipped.

The audit also passed lint, strict ESLint, TypeScript, Prettier, the production build and `git diff --check`. A scan of 29 production static files, including 21 JavaScript files, found no configured Gemini key or SDK markers.

## Earlier baseline

Before Crystal Insights, the 18 December 2026 baseline had 165 passing checks:

| Suite                                     |  Passed |
| ----------------------------------------- | ------: |
| Database and RLS                          |      15 |
| Authentication                            |      14 |
| REST API with temporary creation          |      63 |
| Chrome frontend with temporary submission |      73 |
| **Total**                                 | **165** |

The API and browser mutation runs each created one marked review and removed only that exact record. Both checks verified that the original history and overview were restored. The test database returned to its expected 112 seeded reviews.

## Commands

Use the configured fictional Supabase test project. The local server must be running for the HTTP and browser suites.

```powershell
pnpm test
pnpm db:verify
pnpm auth:verify
pnpm api:verify
pnpm frontend:verify
pnpm insights:verify
pnpm lint
pnpm exec eslint . --max-warnings 0
pnpm typecheck
pnpm format:check
pnpm build
git diff --check
```

`pnpm test` runs focused analytics, schema, prompt, service, provider-error and rate-limit tests without external Gemini calls.

`pnpm db:verify` checks database grants, constraints, RLS and seeded expectations. `pnpm auth:verify` exercises anonymous access, login behavior, roles and session handling. `pnpm api:verify` uses separate authenticated manager and employee cookie jars for actual HTTP Route Handlers. `pnpm frontend:verify` and `pnpm insights:verify` use installed Chrome through `playwright-core`.

## Mutation checks

The API and frontend verifiers skip positive review creation by default. Do not point them at production or a project with user data. To run the API write checks, first confirm the app and verifier use the fictional seeded project, ensure `.env.seed.local` contains the local-only cleanup credential, and enable writes for that run:

```powershell
pnpm db:verify
try {
  $env:API_TEST_WRITE = 'fictional'
  pnpm api:verify
} finally {
  $env:API_TEST_WRITE = $null
}
pnpm db:verify
```

The browser submission checks use the same opt-in flag and should run separately from the API submission check:

```powershell
pnpm db:verify
try {
  $env:API_TEST_WRITE = 'fictional'
  pnpm frontend:verify
} finally {
  $env:API_TEST_WRITE = $null
}
pnpm db:verify
```

Each verifier chooses an unused EMP013 month, creates a review through the application, and removes only the newly created record by its exact ID and marker. It then compares history and overview with their original values. The cleanup credential is used only in the local verifier, never by API authorization tests. Check the database before rerunning if a process is interrupted. The database suite expects the unchanged seed state.

## Browser coverage

Install Google Chrome. The frontend verifier signs in as a manager and two employees, checks that rendered data matches authenticated API responses, tests filters, charts, review history, form validation, role restrictions, account switching and sign-out. It also exercises network errors, retries and slow requests.

Viewport checks cover 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels. Screenshots are stored under `artifacts/frontend/audit/` and contain fictional personnel information.

## Crystal Insights checks

`pnpm test` covers empty history, rounding, evidence selection, adversarial comments, invalid evidence months, malformed output, provider timeout and quota errors, and per-user request limiting.

### Local provider fixture

Set these values in both PowerShell terminals before starting the app and verifier. The verifier starts a loopback fixture on port 3217.

```powershell
$env:GOOGLE_GEMINI_BASE_URL = 'http://127.0.0.1:3217'
$env:GEMINI_API_KEY = 'local-test-only'
$env:GEMINI_MODEL = 'local-test-model'
```

Start the app with `pnpm dev:stable`, then run `pnpm insights:verify` in the second terminal. This checks the SDK request shape and confirms that generation is on demand. The fixture does not verify Google credentials, model availability or live response quality.

### Live Gemini

For a live run, use fresh terminals without the local fixture overrides, configure the server-only `GEMINI_API_KEY` and `GEMINI_MODEL`, restart the app, then run `pnpm insights:verify`. This makes two real provider requests using fictional EMP013 and EMP001 review histories, sends the bounded review evidence to Google and consumes provider quota. It does not create reviews.

## Windows development note

On this Windows checkout, `pnpm dev` (Webpack development mode) has returned HTTP 500 after Node.js failed to rename files under `.next/dev/server` with `EPERM`. A fresh development cache reproduced the failure. Do not disable security software to work around it.

Use `pnpm dev:stable` to build and serve a local production snapshot. It runs `pnpm build` followed by `pnpm start` and does not provide Fast Refresh; rebuild after code changes. For a regular production build, run `pnpm build` once and then `pnpm start`.

## Tooling lifecycle note

ESLint 9.39.5 is outside its official support lifecycle and is retained temporarily because the installed `eslint-plugin-import`, `eslint-plugin-jsx-a11y` and `eslint-plugin-react` peer ranges exclude ESLint 10. Check their compatibility before upgrading [ESLint](https://eslint.org/version-support/).
