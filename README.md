# Crystal People (Lite)

An employee performance management prototype for the Crystal Group developer hiring assignment.

## Project Status

| Milestone                                            | Status    |
| ---------------------------------------------------- | --------- |
| Step 1 — Project Foundation                          | Completed |
| Step 2 — Database and Seed Data                      | Completed |
| Step 3 — Authentication and Role-Based Authorization | Completed |
| Step 4 — Backend REST API                            | Completed |
| Step 5 — Manager frontend                            | Completed |
| Step 6 — Employee frontend                           | Completed |

Managers can track a review cycle, find employees, read feedback and submit monthly performance reviews. Employees can check their own current review status, ratings, feedback and history. The application uses verified Supabase sessions, server-side role checks and PostgreSQL Row Level Security.

## Technology Stack

- Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4
- Supabase PostgreSQL, Supabase Auth, `@supabase/supabase-js` and `@supabase/ssr`
- Zod for login, API query and review validation
- Node.js 24.x, pnpm 10.34.9 and Git
- Locally served Inter from `@fontsource-variable/inter` and SVG charts
- ESLint, Prettier and `playwright-core` with installed Google Chrome for browser tests

## Local Setup

### 1. Install dependencies

Clone the repository, open its root directory and run the following commands in PowerShell. Node.js 24.x, pnpm 10.34.9, Git and a Supabase account are required.

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile

if (-not (Test-Path -LiteralPath .env.local)) {
  Copy-Item -LiteralPath .env.example -Destination .env.local
}
```

### 2. Configure Supabase

Create a fresh project in the [Supabase Dashboard](https://supabase.com/dashboard). Obtain the project URL and publishable key from its connection/API settings. Set these values in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Replace the placeholders with values from your own project. Other entries in `.env.example`, including Gemini settings, are not required for the implemented functionality.

In Supabase Authentication settings, enable email/password authentication, disable public user registration and anonymous sign-ins, and set the development Site URL to `http://localhost:3000`. Keep built-in authentication rate limits enabled.

### 3. Initialize the database

Open the Supabase SQL Editor, copy the contents of `supabase/schema.sql` into a new query and execute it. This initializes the tables, constraints, indexes, helper functions, triggers, grants and Row Level Security policies.

Use a fresh database. Do not blindly rerun the schema against an existing database containing records.

### 4. Provision demonstration accounts

Create `.env.seed.local` in the repository root with the following values:

```dotenv
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
DEMO_MANAGER_PASSWORD=YOUR_MANAGER_PASSWORD
DEMO_EMPLOYEE_PASSWORD=YOUR_EMPLOYEE_PASSWORD
```

Choose distinct manager and employee passwords of at least 12 characters. Replace all placeholders before running:

```powershell
pnpm db:seed-users
```

The script provisions one manager and twenty employees with confirmed authentication accounts and corresponding profiles. Existing accounts retain their passwords. If using an existing database, use its actual account passwords for verification.

The secret key is used only by local provisioning and opt-in test cleanup. Keep it out of the application, browser code, commits and deployment settings. Both local environment files must remain untracked.

### 5. Seed and verify performance records

In the Supabase SQL Editor, execute the contents of these files in order:

1. `supabase/seed.sql`
2. `supabase/verify.sql`

The first file creates fictional monthly reviews. The second inspects database integrity and configuration. The seed script preserves existing monthly reviews.

From the repository root, run:

```powershell
pnpm db:verify
```

Expected success marker:

```text
===== DATABASE VERIFICATION PASSED =====
```

### 6. Start the application

```powershell
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Unauthenticated users are redirected to `/login`. A configured Supabase project is required.

Review submissions trust `http://localhost:3000` by default. For a different origin, set the server-only `APP_ORIGIN` in `.env.local` to the exact browser origin, including protocol and any non-default port. Restart Next.js after changing it. The incoming `Host` must match the configured authority.

## Demonstration Accounts

| Role     | Email                               | Password                          |
| -------- | ----------------------------------- | --------------------------------- |
| Manager  | `manager@crystalpeople.example`     | Value of `DEMO_MANAGER_PASSWORD`  |
| Employee | `employee001@crystalpeople.example` | Value of `DEMO_EMPLOYEE_PASSWORD` |
| Employee | `employee002@crystalpeople.example` | Value of `DEMO_EMPLOYEE_PASSWORD` |

Fictional employee accounts run from `employee001@crystalpeople.example` through `employee020@crystalpeople.example`. Use the passwords chosen during local provisioning.

## Application Routes

| Route                             | Anonymous user       | Manager                | Employee                |
| --------------------------------- | -------------------- | ---------------------- | ----------------------- |
| `/`                               | Redirect to `/login` | Redirect to `/manager` | Redirect to `/employee` |
| `/login`                          | Login form           | Redirect to `/manager` | Redirect to `/employee` |
| `/manager`                        | Redirect to `/login` | Review cycle overview  | Redirect to `/employee` |
| `/manager/employees`              | Redirect to `/login` | Employee directory     | Redirect to `/employee` |
| `/manager/employees/[employeeId]` | Redirect to `/login` | Employee performance   | Redirect to `/employee` |
| `/manager/reviews`                | Redirect to `/login` | Monthly review queue   | Redirect to `/employee` |
| `/manager/reviews/new`            | Redirect to `/login` | Review form            | Redirect to `/employee` |
| `/employee`                       | Redirect to `/login` | Redirect to `/manager` | Employee workspace      |

In either workspace, select the profile at the bottom of the sidebar to see the signed-in identity and **Sign out**. The avatar opens the same panel when the sidebar is collapsed. Press Escape to close the profile, then Escape again to close an open mobile drawer.

When a tab becomes visible or a cached page is restored, the workspace hides its contents and closes open dialogs while it verifies the session. A connection failure offers a retry. A missing or changed identity returns through the sign-in route to resolve access again.

### Manager walkthrough

1. Sign in as the fictional manager. Compare the current completion rate, pending queue and category averages with the previous month. The six-month chart exposes scores on hover, touch or keyboard focus. Missing ratings leave gaps.
2. Open **Employees**. Search by name or employee code and combine department and review status filters. Open a name for the latest or selected review, dated feedback and expandable monthly history.
3. Open **Reviews** for a queue with pending employees first. Use **View review** for completed entries or **Start review** to preselect an employee and month. Rate output quality, attendance and teamwork to preview the overall score, then enter feedback. **Submit review** creates an immutable record and opens its detail page. Use the automated opt-in below to test submission without changing the seeded baseline.

All manager views accept `month=YYYY-MM` up to the current month in Asia/Kolkata. Lists also accept `search`, `department` and `status=pending|completed`. The form accepts `employeeId` as a UUID. Server Components load the initial authorized data from the existing services. Interactive filters and form requests use the same-origin API. No employee records are saved to local storage.

### Employee walkthrough

1. Sign in as an employee and open **My performance**. The profile shows the employee code, department and designation. Current review status follows the calendar month in Asia/Kolkata. The latest overall rating shows the month it belongs to, even when this month's review is pending.
2. Check **Latest review** for the three category ratings, manager feedback and submission time in IST. The chart covers six calendar months and leaves unrated periods empty.
3. Choose **Review history** and expand a month using the keyboard or pointer. The history is read-only. The server derives the employee ID from the authenticated session. Both the service query and database policies restrict reviews to that employee.

### Visual system

The [Crystal People Design System](docs/design/Crystal-People-Design-System.md) and [V2 handoff](docs/design/FRONTEND-HANDOFF.md) define the light palette, typography and composition. [Global styles](src/app/globals.css) expose Tailwind tokens and shared controls. [Crystal People Brand Assets](public/brand/) supply the sign-in logo, sidebar wordmark, compact symbol, favicons, Apple icon, share image and manifest. Interface icons live in `public/icons/`.

Desktop navigation collapses to an icon rail. Smaller screens use a modal drawer. Employee rows become cards below 768px. The interface includes keyboard controls, focus styles, reduced-motion rules, error recovery and text labels for status and chart values.

## REST API

Use a signed-in Supabase SSR cookie session. API routes verify the session and load the role from `profiles`. They return JSON with `Cache-Control: private, no-store`. Shared TypeScript contracts live in [src/types/api.types.ts](src/types/api.types.ts).

| Method and path                                   | Access              | Parameters and response data                                                                                                 |
| ------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/me`                                     | Manager or employee | Returns `id`, `fullName`, `employeeCode`, `department`, `jobTitle` and `role`.                                               |
| `GET /api/manager/overview`                       | Manager             | Optional `month`. Returns completion metrics, rating averages, `pendingEmployees` and a six-month `trend`.                   |
| `GET /api/manager/employees`                      | Manager             | Optional `month`, `search`, `department` and `status`. Returns `month`, `totalEmployees`, filtered `count` and `employees`.  |
| `GET /api/manager/employees/{employeeId}/reviews` | Manager             | Employee UUID in the path. Returns `employee` and `reviews`, newest month first.                                             |
| `POST /api/manager/reviews`                       | Manager             | Creates one monthly review. Returns the created review with HTTP 201.                                                        |
| `GET /api/employee/reviews`                       | Employee            | No parameters. Returns the signed-in `employee`, `latestReview` or `null`, newest-first `reviews` and chronological `trend`. |

Use `YYYY-MM` for months. The default is the current month in Asia/Kolkata. Unknown or repeated query keys return HTTP 400. For example, a signed-in manager can request the following filtered directory.

```http
GET /api/manager/employees?month=2026-12&search=emp&department=Quality&status=completed
```

The directory is ordered by employee code. Search matches part of a name or code, and department matches the full department name. Both ignore case. Status is `completed` when a review exists for that month and `pending` otherwise. Each employee has a `review` summary with ID, month, individual scores and overall rating, or `null` for pending employees.

The overview reports `totalEmployees`, `completedReviews`, `pendingReviews`, `completionPercentage` and averages for the selected month. Completion is zero for an empty directory. The trend includes the preceding five months and the selected month, oldest first. Each point contains `month`, `averageOverallRating`, `averageOutputQuality`, `averageAttendance` and `averageTeamwork`. Averages are `null` when there are no submissions. The employee trend contains only submitted months and their scores.

### Submit a review

Send JSON from the trusted application origin using a manager session. Substitute a real employee UUID from the directory and an unused current or previous month. The following request and response use illustrative identifiers.

```http
POST /api/manager/reviews
Origin: http://localhost:3000
Content-Type: application/json

{
  "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
  "reviewMonth": "2026-12",
  "outputQuality": 4,
  "attendance": 5,
  "teamwork": 4,
  "comment": "Consistently delivers reliable work and supports colleagues."
}
```

The body is limited to 16 KiB. All six fields are required. Scores must be integers from 1 through 5. The trimmed comment must contain 1–2,000 characters. Future submissions and extra fields are rejected. The server derives the manager ID from the verified session and stores the first day of the month. PostgreSQL enforces uniqueness for each employee and month. Reviews cannot be edited or deleted through the API.

```json
{
  "success": true,
  "data": {
    "id": "63b9381c-b36c-43df-ae75-47240b01b1a9",
    "employeeId": "ab30a207-15f0-44ab-b905-7f143f38ad49",
    "reviewMonth": "2026-12",
    "outputQuality": 4,
    "attendance": 5,
    "teamwork": 4,
    "overallRating": 4.33,
    "comment": "Consistently delivers reliable work and supports colleagues.",
    "createdAt": "2026-12-12T09:00:00+00:00",
    "updatedAt": "2026-12-12T09:00:00+00:00"
  }
}
```

Overall rating is the arithmetic mean of the three scores. Aggregates use the original scores and round once to two decimal places. PostgreSQL stores only the individual ratings.

### API errors

For example, a repeat submission returns HTTP 409 with this body.

```json
{
  "success": false,
  "error": {
    "code": "DUPLICATE_REVIEW",
    "message": "This employee already has a review for that month."
  }
}
```

| HTTP | Error code                    | Cause                                                                |
| ---- | ----------------------------- | -------------------------------------------------------------------- |
| 400  | `VALIDATION_ERROR`            | Invalid path ID, query, JSON or fields                               |
| 401  | `UNAUTHENTICATED`             | Missing or invalid session                                           |
| 403  | `FORBIDDEN`, `INVALID_ORIGIN` | Insufficient access, invalid profile, or missing or untrusted origin |
| 404  | `EMPLOYEE_NOT_FOUND`          | Target is missing or is not an employee                              |
| 409  | `DUPLICATE_REVIEW`            | Employee already reviewed for that month                             |
| 413  | `PAYLOAD_TOO_LARGE`           | Request exceeds 16 KiB                                               |
| 415  | `UNSUPPORTED_MEDIA_TYPE`      | Content type is not `application/json`                               |
| 500  | `INTERNAL_ERROR`              | Unexpected application error                                         |
| 502  | `UPSTREAM_ERROR`              | Authentication or data service failure                               |

## Database Design

The application uses two public PostgreSQL tables linked to Supabase Auth identities.

| Table      | Purpose                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| `profiles` | User ID, full name, unique employee code, role, department, job title and creation timestamp                |
| `reviews`  | Employee and manager references, review month, output quality, attendance, teamwork, comment and timestamps |

Each profile references `auth.users`. Each review references two profiles: the reviewed employee and the reviewing manager.

Database constraints enforce unique employee codes, valid roles, valid participant relationships, one review per employee per month, review dates normalized to the first day of the month, integer ratings from 1 to 5, and nonempty comments of at most 2,000 characters. A trigger validates participant roles.

### Initial Seed Dataset

| Record                          | Count |
| ------------------------------- | ----: |
| Managers                        |     1 |
| Employees                       |    20 |
| Authentication accounts         |    21 |
| Monthly review periods          |     6 |
| Total reviews                   |   112 |
| Current-month completed reviews |    12 |
| Current-month pending reviews   |     8 |

These counts describe the initial seed state. Verification assertions that depend on these counts should be run against the unchanged fictional dataset.

### Database Authorization

| Operation                | Manager                                    | Employee |
| ------------------------ | ------------------------------------------ | -------- |
| Read own profile         | Allowed                                    | Allowed  |
| Read employee profiles   | Allowed                                    | Own only |
| Read performance reviews | All                                        | Own only |
| Insert reviews           | Allowed, subject to constraints and policy | Denied   |
| Update or delete reviews | Denied                                     | Denied   |
| Modify profiles or roles | Denied                                     | Denied   |

Anonymous access to both tables is denied. These permissions describe database access, not the availability of application review-management interfaces.

Row Level Security and restricted grants enforce access independently of the application. Private authorization and participant-validation functions use restricted execution permissions and fixed search paths. The participant-validation trigger uses `SECURITY DEFINER` so integrity checks do not depend on the caller's profile visibility.

## Authentication and Authorization

Supabase Auth verifies credentials. Next.js Server Actions handle login and logout, and Zod validates login input on the server. Typed Supabase SSR clients manage cookie-based sessions.

Server Actions and Proxy set session cookies with `HttpOnly` and `SameSite=Lax`. Configure `APP_ORIGIN` with the actual HTTPS origin to set `Secure`. The local default uses HTTP on localhost. Client components access protected data through server-rendered pages or same-origin requests and do not read session tokens. After changing the cookie policy, sign out and back in to replace older cookies.

`src/proxy.ts` refreshes sessions on matched application routes. Server-side authentication utilities verify identity using `getUser()` and retrieve the user's role from the protected `profiles` table. Protected pages enforce role requirements independently of Proxy and the shared dashboard layout.

Roles are not trusted from browser state or client input. Login errors do not disclose whether an account exists, and role redirects use predefined destinations. Normal application requests use the publishable key and the authenticated user's session, preserving RLS enforcement.

Logout clears the current session using Supabase's local sign-out scope. Previously issued access tokens may remain valid until expiration.

## Verification

### Frontend audit results

On 18 December 2026, **165 checks passed** across the four suites below using the seeded fictional project and a local Next.js production build. These counts use one full run per suite. Neither opt-in run had failures or skips.

| Suite                            | Passed |
| -------------------------------- | -----: |
| Database and RLS                 |  15/15 |
| Authentication                   |  14/14 |
| REST API with temporary creation |  63/63 |
| Chrome with temporary submission |  73/73 |

The API and browser runs each created one temporary review and removed it by its exact ID and marker. After each cleanup the original history and overview matched, and database verification confirmed 112 reviews. December 2026 returned to 12 completed and 8 pending reviews out of 20 employees. The separate checks without write permission skip five API checks and four browser checks.

Formatting, strict lint, TypeScript and the production build passed. Both roles signed in and out on the local development and production servers. At 125% and 150% Chrome zoom, the sidebar and header dividers aligned in both sidebar states for each role.

### Database tests

```powershell
pnpm db:verify
```

The suite covers anonymous access restrictions, manager and employee authentication, profile and review visibility, cross-employee isolation, role escalation, unauthorized review mutations, duplicate reviews and invalid ratings.

### Authentication tests

Keep the application running in one terminal with `pnpm dev`. In a second terminal, run:

```powershell
pnpm auth:verify
```

Expected success marker:

```text
===== AUTH VERIFICATION PASSED =====
```

The suite covers anonymous route redirects, login page availability, invalid credentials, manager and employee identity, database roles, employee isolation from the manager profile and local SDK session termination. The separate browser suite exercises the sign-in form, cookie persistence and sign-out across tabs.

### API tests

Run a local server with `pnpm dev` or `pnpm build` followed by `pnpm start`. In another terminal, run the verifier against the seeded fictional project. It defaults to the local application on port 3000. For another loopback address, set `TEST_APP_URL` to match the application's `APP_ORIGIN`.

```powershell
pnpm api:verify
```

The verifier signs in one manager and two employees using the publishable key and demo passwords. Independent cookie jars carry the sessions through HTTP requests and accept refreshed cookies. Checks cover access controls, response fields, private caching, search and filters, ratings, history, validation and duplicate handling. Negative submission tests use an existing employee-month where possible. By default the five temporary review checks are skipped.

To run the full suite, first confirm the app and verification shell use the same fictional test project with the original seed data. Obtain permission to create and remove one marked review. The local verifier requires `SUPABASE_SECRET_KEY` only for cleanup. Enable writes for this run only.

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

The test checks that EMP013 has no review for the current month, creates one through the manager API, verifies visibility and metrics, then removes the exact marked record in a `finally` block. Cleanup matches the review ID, employee ID, manager ID, normalized month and a random test marker. The verifier checks that history and metrics return to their initial state. If the process is interrupted, check the test project before rerunning. The database suite still expects 112 seeded reviews.

### Browser tests

Install Google Chrome locally. The browser suite launches it headlessly through `playwright-core`. Run against the original seeded data in its initial review month. Use the production build to avoid development overlays in the screenshots.

```powershell
# Terminal 1
pnpm build
pnpm start

# Terminal 2
pnpm frontend:verify
```

The default suite blocks live review creation and skips four checks that require a temporary submission. It signs in a manager and two employees through the UI. Checks compare rendered results to authenticated API responses, exercise filters, charts, history and form validation, and verify route restrictions, account switching and logout across tabs. Intercepted requests exercise empty prior reviews, retry, slow submissions, network loss and error handling.

Chrome measures sidebar and header positions, checks keyboard focus and profile interactions, and captures the login and both workspaces at widths of 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels. Local screenshots in `artifacts/frontend/audit/` include fictional personnel information and are ignored by Git.

To include a real browser submission, obtain permission for one temporary review and its cleanup in the fictional test project. Run separately from the API mutation test. Match `TEST_APP_URL` and `APP_ORIGIN` if using a custom loopback address. The browser suite checks the unused EMP013 month, HTTP 201, updated views and employee isolation. The same local Node cleanup helper removes only the marked review and the suite compares the restored history and overview with their original values.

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

### Quality checks

```powershell
pnpm lint
pnpm exec eslint . --max-warnings 0
pnpm typecheck
pnpm format:check
pnpm build
```

To serve the production build locally, stop the development server and run `pnpm start`. Use `pnpm format` to apply Prettier formatting.

ESLint 9.39.5 is [end of life](https://eslint.org/version-support/) and is retained temporarily because the installed versions of `eslint-plugin-import`, `eslint-plugin-jsx-a11y` and `eslint-plugin-react` exclude ESLint 10 from their peer ranges.

## Available Scripts

| Command                | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `pnpm dev`             | Start the development server                         |
| `pnpm build`           | Create a production build                            |
| `pnpm start`           | Serve a production build                             |
| `pnpm lint`            | Run ESLint                                           |
| `pnpm typecheck`       | Run TypeScript checks                                |
| `pnpm format`          | Apply Prettier formatting                            |
| `pnpm format:check`    | Check formatting                                     |
| `pnpm db:seed-users`   | Provision fictional accounts and profiles            |
| `pnpm db:verify`       | Verify database authorization and constraints        |
| `pnpm auth:verify`     | Verify authentication and anonymous route protection |
| `pnpm api:verify`      | Test REST endpoints with independent SSR sessions    |
| `pnpm frontend:verify` | Exercise login and both workspaces in Chrome         |

## Project Structure

Key implementation files and directories:

```text
src/
  app/
    (auth)/login/             # Login page and Server Action
    (dashboard)/             # Protected layout and role-specific pages
    api/                     # Authenticated REST Route Handlers
    page.tsx                 # Authentication-aware entry point
  components/
    auth/                    # Login form and logout button
    employee/                # Personal dashboard, history and navigation
    manager/                 # Navigation, filters, reviews, chart and shared controls
    ui/                      # Shared workspace shell, profile, logos and icons
  lib/
    api/                     # Browser client, JSON responses, request checks and authorization
    performance.ts           # Review dates, links and display formatting
    auth/                    # Session, roles and logout utilities
    services/                # Employee directory, overview and review queries
    supabase/                # Typed clients, configuration and session refresh
    validations/             # Login and review validation schemas
  types/api.types.ts         # Shared API contracts
  types/database.types.ts    # Generated PostgreSQL types
  proxy.ts                   # Next.js request proxy
scripts/
  seed-users.mjs
  verify-database.mjs
  verify-auth.mjs
  verify-api.mjs
  verify-frontend.mjs
  workspace-checks.mjs       # Shared layout and employee browser checks
  review-fixture.mjs         # Opt-in cleanup for the two verification scripts
docs/design/                 # Design system, handoff and reference images
public/                      # Brand assets and interface icons
supabase/
  schema.sql
  seed.sql
  verify.sql
.env.example
```

### Regenerating Database Types

The generated types describe the public database schema. After changing that schema, authenticate with the Supabase CLI and regenerate the types from your project:

```powershell
pnpm dlx supabase login
$ProjectRef = "YOUR_PROJECT_REF"
pnpm dlx supabase gen types typescript --project-id $ProjectRef --schema public |
  Set-Content -Encoding utf8 src/types/database.types.ts
```

## Scope and Limitations

This evaluation prototype uses fictional employee information and performance records. The authorization model assumes one manager responsible for all employees. The shared employee password is only for demonstration accounts in an isolated project.

Reviews have no draft, update or delete workflow. The directory is designed for the small fictional dataset. Browser verification targets desktop Chrome at multiple viewport sizes. Physical mobile devices, other browsers and formal WCAG conformance are outside this verification.

Keep confidential assignment documents, environment secrets and privileged credentials out of version control.

## Author

Shivansh Pawar
