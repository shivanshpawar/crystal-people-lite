# Crystal People (Lite)

An employee performance management prototype for the Crystal Group developer hiring assignment.

## Project Status

| Milestone                                            | Status    |
| ---------------------------------------------------- | --------- |
| Step 1 — Project Foundation                          | Completed |
| Step 2 — Database and Seed Data                      | Completed |
| Step 3 — Authentication and Role-Based Authorization | Completed |

The current application provides email/password authentication, cookie-based sessions, protected manager and employee workspaces, and a PostgreSQL database containing fictional employee profiles and monthly performance reviews. The workspaces display authenticated profile information and demonstrate role-based access.

## Technology Stack

- Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4
- Supabase PostgreSQL, Supabase Auth, `@supabase/supabase-js` and `@supabase/ssr`
- Zod for login input validation
- Node.js 24.x, pnpm 10.34.9 and Git
- ESLint and Prettier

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

The script provisions one manager and twenty employees with confirmed authentication accounts and corresponding profiles. Existing accounts are reused; their passwords are not automatically reset. If using an existing database, use its actual account passwords for verification.

The secret key is exclusively for local provisioning. Never expose it to browser code, commit it, or include it in an application deployment. Both local environment files must remain untracked.

### 5. Seed and verify performance records

In the Supabase SQL Editor, execute the contents of these files in order:

1. `supabase/seed.sql`
2. `supabase/verify.sql`

The first file creates fictional monthly reviews; the second inspects database integrity and configuration. Existing monthly reviews are not overwritten by the seed script.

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

## Demonstration Accounts

| Role     | Email                               | Password                          |
| -------- | ----------------------------------- | --------------------------------- |
| Manager  | `manager@crystalpeople.example`     | Value of `DEMO_MANAGER_PASSWORD`  |
| Employee | `employee001@crystalpeople.example` | Value of `DEMO_EMPLOYEE_PASSWORD` |
| Employee | `employee002@crystalpeople.example` | Value of `DEMO_EMPLOYEE_PASSWORD` |

Employee accounts follow the pattern `employee001@crystalpeople.example` through `employee020@crystalpeople.example`. Use the passwords chosen during local provisioning. These are fictional accounts, not actual company email addresses.

## Application Routes

| Route       | Anonymous user       | Manager                | Employee                |
| ----------- | -------------------- | ---------------------- | ----------------------- |
| `/`         | Redirect to `/login` | Redirect to `/manager` | Redirect to `/employee` |
| `/login`    | Login form           | Redirect to `/manager` | Redirect to `/employee` |
| `/manager`  | Redirect to `/login` | Manager workspace      | Redirect to `/employee` |
| `/employee` | Redirect to `/login` | Redirect to `/manager` | Employee workspace      |

Both protected workspaces display the signed-in user's profile and provide a sign-out action.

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

`src/proxy.ts` refreshes sessions on matched application routes. Server-side authentication utilities verify identity using `getUser()` and retrieve the user's role from the protected `profiles` table. Protected pages enforce role requirements independently of Proxy and the shared dashboard layout.

Roles are not trusted from browser state or client input. Login errors do not disclose whether an account exists, and role redirects use predefined destinations. Normal application requests use the publishable key and the authenticated user's session, preserving RLS enforcement.

Logout clears the current session using Supabase's local sign-out scope. Previously issued access tokens may remain valid until expiration.

## Verification

### Database tests

```powershell
pnpm db:verify
```

All 15 database verification checks passed during Step 2. The suite covers anonymous access restrictions, manager and employee authentication, profile and review visibility, cross-employee isolation, role escalation, unauthorized review mutations, duplicate reviews and invalid ratings.

### Authentication tests

Keep the application running in one terminal with `pnpm dev`. In a second terminal, run:

```powershell
pnpm auth:verify
```

Expected success marker:

```text
===== AUTH VERIFICATION PASSED =====
```

The automated suite covers 14 checks: anonymous route redirects, login page availability, invalid credentials, manager and employee identity and database roles, employee isolation from the manager profile, and local SDK session termination.

The suite does not exercise authenticated browser cookies or the login form itself. To inspect these behaviors, use a normal browser window for the manager and a private window for an employee:

1. Visit `/`, `/manager` and `/employee` while signed out; confirm redirection to `/login`.
2. Submit incorrect credentials and confirm a generic error.
3. Sign in as each role and confirm the appropriate workspace and profile.
4. Refresh each workspace and confirm session persistence.
5. Attempt to access the other role's route and `/login`; confirm redirection to the correct workspace.
6. Sign out in one window, revisit its protected route and confirm access is denied. Verify the separate session remains authenticated.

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

| Command              | Purpose                                              |
| -------------------- | ---------------------------------------------------- |
| `pnpm dev`           | Start the development server                         |
| `pnpm build`         | Create a production build                            |
| `pnpm start`         | Serve a production build                             |
| `pnpm lint`          | Run ESLint                                           |
| `pnpm typecheck`     | Run TypeScript checks                                |
| `pnpm format`        | Apply Prettier formatting                            |
| `pnpm format:check`  | Check formatting                                     |
| `pnpm db:seed-users` | Provision fictional accounts and profiles            |
| `pnpm db:verify`     | Verify database authorization and constraints        |
| `pnpm auth:verify`   | Verify authentication and anonymous route protection |

## Project Structure

Key implementation files and directories:

```text
src/
  app/
    (auth)/login/             # Login page and Server Action
    (dashboard)/             # Protected layout and role-specific pages
    page.tsx                 # Authentication-aware entry point
  components/auth/           # Login form and logout button
  lib/
    auth/                    # Session, roles and logout utilities
    supabase/                # Typed clients, configuration and session refresh
    validations/auth.ts      # Login validation schema
  types/database.types.ts    # Generated PostgreSQL types
  proxy.ts                   # Next.js request proxy
scripts/
  seed-users.mjs
  verify-database.mjs
  verify-auth.mjs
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

This is an evaluation prototype, not an official Crystal Group production application. All employee information and performance records are fictional. The authorization model assumes one manager responsible for all employees. Demonstration employees share a password for provisioning convenience; this is not a production credential-management practice.

The current workspaces demonstrate authentication and profile access. Database insertion permissions do not by themselves establish a working review-submission interface. Automated authentication checks are not a substitute for browser tests or a comprehensive security assessment.

Keep confidential assignment documents, environment secrets and privileged credentials out of version control.

## Author

Shivansh Pawar
