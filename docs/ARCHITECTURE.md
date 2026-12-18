# Architecture and Security

## Application shape

Crystal People (Lite) is a Next.js App Router application. Server Components load authenticated page data directly through reusable services. Route Handlers provide JSON contracts for browser interactions and API consumers. The browser does not call Supabase directly for protected business data.

```mermaid
flowchart LR
  Browser[Browser UI]
  Next[Next.js App Router]
  Actions[Server Actions and Route Handlers]
  Services[Server-only services]
  SSR[Supabase SSR client]
  Auth[Supabase Auth]
  DB[(PostgreSQL with RLS)]
  AI[Google Gemini API]

  Browser --> Next
  Next --> Actions
  Actions --> Services
  Services --> SSR
  SSR --> Auth
  SSR --> DB
  Services -->|Explicit Generate insights action| AI
  AI --> Services
  Services --> Actions
  Actions --> Browser
```

## Main layers

- `src/app` contains the login, role-specific workspaces and Route Handlers.
- `src/components` contains the manager, employee, shared UI and insights panels.
- `src/lib/auth` verifies sessions and application roles.
- `src/lib/api` centralizes authorization, request checks and JSON responses.
- `src/lib/services` contains queries and calculations reusable by both Route Handlers and Server Components.
- `src/lib/supabase` creates typed server and browser clients and refreshes cookie sessions.
- `src/lib/ai` builds the Gemini prompt, validates structured output and limits requests.
- `src/types/database.types.ts` contains generated database types; `src/types/api.types.ts` contains shared API contracts.

## Data model

The application uses two public tables linked to Supabase Auth:

| Table      | Data                                                                                          |
| ---------- | --------------------------------------------------------------------------------------------- |
| `profiles` | Auth user ID, full name, unique employee code, role, department, job title and creation time  |
| `reviews`  | Employee and manager IDs, month, output quality, attendance, teamwork, comment and timestamps |

Database constraints enforce unique employee codes, valid roles, correct manager and employee participation, one review per employee per month, first-of-month review dates, integer ratings from 1 to 5 and nonempty comments up to 2,000 characters. A trigger validates review participants. Overall rating is calculated from the three stored ratings and is not stored separately.

The initial fictional seed has one manager, 20 employees, 21 authentication accounts and 112 reviews across six months. Those figures describe the original seed state; verification scripts that depend on them expect an unchanged test database.

## Authentication and authorization

Supabase Auth verifies email and password. Login and logout use Next.js Server Actions. Supabase SSR manages cookie sessions, while the Next.js Proxy refreshes sessions on matched routes.

Server authorization calls `getUser()` and loads the authoritative role from the protected `profiles` table. Page and API checks enforce roles independently. The application does not trust a role supplied by the browser. Normal application requests use the publishable key with the authenticated user's session, so PostgreSQL RLS remains active.

Session cookies use `HttpOnly` and `SameSite=Lax`. An HTTPS `APP_ORIGIN` enables the `Secure` cookie attribute. The local default is `http://localhost:3000`. Logout clears the local session; an already issued access token may remain valid until its expiry.

### Database access

RLS and restricted grants deny anonymous access. Managers can read employee profiles and reviews and insert reviews subject to policy and constraints. Employees can read only their own profile and reviews. Neither role can update or delete reviews or change profiles or roles through the application's grants.

Private helper functions use restricted execution permissions and fixed search paths. The review-participant trigger uses `SECURITY DEFINER` so integrity checks do not rely on caller visibility.

## Crystal Insights

### Generation flow

Crystal Insights is an on-demand coaching feature. The manager selects a target employee or an employee requests their own insights. The page does not call Gemini on load, and empty review history returns an insufficient-data result without a provider request.

Before generation, the service calculates deterministic performance analytics from up to the six most recent submitted reviews. This history is bounded by submitted reviews and may span calendar gaps. The output includes a summary, trend interpretation, strengths, development areas with evidence months, a 30/60/90-day plan, recommendations and limitations.

| Setting  | Value                                            |
| -------- | ------------------------------------------------ |
| Provider | Google Gemini                                    |
| Model    | Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`)  |
| SDK      | `@google/genai` 3.11.1                           |
| Output   | Structured JSON validated independently with Zod |
| Request  | One attempt with a 15-second timeout             |

The model identifier was checked against the local `GEMINI_MODEL` configuration and package lockfile. Both provider settings are server-only.

### Privacy and safety boundaries

Google receives the audience, numerical analytics, review months, ratings and up to 500 characters of each review comment. Profile and authentication fields are excluded. Redaction targets common email, employee/manager code and UUID formats, but free text can still identify someone or contain sensitive details. Provider processing and retention are separate from application storage.

Review comments are treated as untrusted evidence, separate from system instructions. The prompt prohibits employment decisions, ranking and sensitive inference. Zod validates the returned structure, field limits and list sizes; every cited evidence month must belong to the supplied history. These measures cannot guarantee factual accuracy or prevent every prompt-injection attempt.

Generated insights are advisory coaching for human review. They do not change ratings or reviews. Results live temporarily in React component state and are not stored in PostgreSQL or browser storage. Reloading the page clears them.

The limiter allows five requests per authenticated user in a rolling 60-second window. It counts requests before looking up review history and generation, including missing targets and provider failures. It is instance-local, resets on process restart, and does not coordinate across server instances. It is not a deployment-wide quota.

## Design references

- [Crystal People Design System](design/Crystal-People-Design-System.md)
- [Frontend handoff](design/FRONTEND-HANDOFF.md)
- [Original asset guide](design/Crystal-People-original-asset-guide.md)
