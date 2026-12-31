# Crystal People (Lite)

![Crystal People](public/brand/horizontal-white.svg)

I built Crystal People (Lite) for the Crystal Group developer hiring assignment. It is a small employee performance review app with separate manager and employee workspaces, monthly ratings, review history and optional AI coaching.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [DemoAccess](#demo-access)
- [Features](#features)
- [Technology](#technology)
- [Architecture](#architecture)
- [Local setup](#local-setup)
- [API](#api)
- [Security](#security)
- [Verification](#verification)
- [Deployment](#deployment)
- [Scope](#scope)
- [Documentation](#documentation)

## Overview

Managers review a monthly employee cycle, find employees, see review history and submit ratings. Employees see their own review status, feedback, ratings and historical trend.

The app uses a Supabase PostgreSQL database with role-based access, row-level security and a small Next.js server layer. Crystal Insights is optional and makes a Gemini request only when a user asks for coaching.

## Screenshots

### Manager dashboard

![Manager dashboard showing review progress, pending reviews, and monthly ratings](docs/screenshots/manager-dashboard.png)

### Monthly review

![Monthly review form with category ratings and sample manager feedback](docs/screenshots/monthly-review.png)

### Crystal Insights

![Employee workspace showing a performance trend and AI coaching based on six reviews](docs/screenshots/crystal-insights.png)

All screenshots use fictional demo data.

## Demo Access

Use the following accounts to explore both workspaces.

| Role | Email | Password |
| --- | --- | --- |
| Manager | `manager@crystalpeople.example` | `20d39eb7cdcd545a` |
| Employee | `employee001@crystalpeople.example` | `1d8e7067252b218d` |

> These are shared demonstration accounts containing fictional data only.

## Features

### Manager workspace

- Monthly overview with completion, pending queue, average ratings and a six-month trend.
- Employee directory with name/code search, department and review status filters.
- Employee performance history and monthly review submission.
- Responsive navigation, including fixed bottom navigation on small screens.

### Employee workspace

- Current review status, latest review, manager feedback and six-month performance trend.
- Read-only review history scoped to the signed-in employee.
- Profile panel, responsive navigation and sign out.

### Crystal Insights

The manager can request coaching for an employee; an employee can request coaching based on their own history. The server computes deterministic analytics and asks Google Gemini for structured JSON. Zod validates the response and its evidence months. Generation is on demand and the result is kept temporarily in React state. It is not saved to PostgreSQL or browser storage.

The configured provider is Google Gemini, model `gemini-3.1-flash-lite`, through `@google/genai` 3.11.1. Insights are advisory and need human review. See [Architecture and Security](docs/ARCHITECTURE.md#crystal-insights) for privacy boundaries and limitations.

## Technology

- Next.js 16 App Router, React 19 and TypeScript
- Tailwind CSS 4
- Supabase Auth, PostgreSQL, SSR and Row Level Security
- Zod for request and AI response validation
- Google Gemini through the server-side `@google/genai` SDK
- Node.js 24.x and pnpm 10.34.9

## Architecture

Pages and Route Handlers share server-side services. Supabase verifies sessions and applies database policies. Gemini is called only from the server after an explicit insight request.

```mermaid
flowchart TB
  Browser[Browser]

  subgraph NextApp[Next.js App Router]
    Pages[Role workspaces and Server Components]
    Requests[Route Handlers and Server Actions]
    Services[Shared server services]
    Pages --> Services
    Requests --> Services
  end

  Supabase[Supabase Auth and PostgreSQL RLS]
  Gemini[Gemini 3.1 Flash-Lite]

  Browser -->|Open workspace| Pages
  Browser -->|Same-origin request| Requests
  Services -->|Session-scoped data access| Supabase
  Supabase --> Services
  Services -->|Explicit insight request| Gemini
  Gemini --> Services
  Pages -->|Rendered workspace| Browser
  Requests -->|JSON response| Browser
```

## Local setup

### Requirements

- Node.js 24.x
- pnpm 10.34.9
- Git
- A Supabase project

### Install

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path -LiteralPath .env.local)) {
  Copy-Item -LiteralPath .env.example -Destination .env.local
}
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. For Crystal Insights, also set `GEMINI_API_KEY` and `GEMINI_MODEL`. Keep the Gemini key server-side and never add a `NEXT_PUBLIC_` prefix. Locally, `APP_ORIGIN` defaults to `http://localhost:3000`.

### Initialize Supabase

Use a fresh Supabase project. Run `supabase/schema.sql` in the Supabase SQL Editor to create the tables, constraints, functions, triggers, grants and RLS policies. Enable email/password authentication, disable public registration and anonymous sign-in, and set the local Site URL to `http://localhost:3000`.

To provision the fictional manager and employees, create `.env.seed.local` with a Supabase secret key and distinct manager and employee passwords of at least 12 characters. Then run:

```dotenv
SUPABASE_SECRET_KEY=YOUR_SUPABASE_SECRET_KEY
DEMO_MANAGER_PASSWORD=YOUR_MANAGER_PASSWORD
DEMO_EMPLOYEE_PASSWORD=YOUR_EMPLOYEE_PASSWORD
```

```powershell
pnpm db:seed-users
```

In the SQL Editor, run `supabase/seed.sql`, then `supabase/verify.sql`. Verify from the project root:

```powershell
pnpm db:verify
```

Keep `.env.local` and `.env.seed.local` out of version control. The secret key is used only by local account provisioning and opt-in review cleanup.

### Start

```powershell
pnpm dev
```

`pnpm dev` runs Next.js Webpack development mode with Fast Refresh. Open `http://localhost:3000`. Anonymous visitors go to `/login`. On this Windows checkout, development has hit an `EPERM` file-rename issue. Use `pnpm dev:stable` as a local production-mode fallback; it builds and serves a snapshot, so rebuild after changes. For details, see [Verification](docs/VERIFICATION.md#windows-development-note).

| Command           | Purpose                                     |
| ----------------- | ------------------------------------------- |
| `pnpm dev`        | Webpack development mode with Fast Refresh  |
| `pnpm dev:stable` | Build and serve a local production snapshot |
| `pnpm build`      | Create a production build                   |
| `pnpm start`      | Serve an existing production build          |

### Demonstration accounts

The provisioning script creates `manager@crystalpeople.example` and `employee001@crystalpeople.example` through `employee020@crystalpeople.example`. Use the passwords configured in `.env.seed.local`. Do not reuse these demonstration credentials for real accounts.

## API

All endpoints use authenticated Supabase SSR sessions. Responses are JSON and `private, no-store`. Full request and response examples are in [API documentation](docs/API.md).

| Method and route                                    | Access                            |
| --------------------------------------------------- | --------------------------------- |
| `GET /api/me`                                       | Authenticated manager or employee |
| `GET /api/manager/overview`                         | Manager                           |
| `GET /api/manager/employees`                        | Manager                           |
| `GET /api/manager/employees/{employeeId}/reviews`   | Manager                           |
| `POST /api/manager/reviews`                         | Manager                           |
| `GET /api/employee/reviews`                         | Employee                          |
| `POST /api/manager/employees/{employeeId}/insights` | Manager                           |
| `POST /api/employee/insights`                       | Employee                          |

## Security

- The server verifies sessions and reads roles from the protected `profiles` table.
- PostgreSQL RLS restricts employees to their own records and managers to authorized review work.
- Review writes validate the body, require a trusted origin and rely on the database's unique constraint.
- Gemini credentials stay server-side. The app sends bounded review evidence and omits profile and authentication fields.
- API responses are not cached. Raw database errors and authentication tokens are not returned.

## Verification

The latest completed audit on 18 December 2026 had **191 successful test executions**, zero failures and nine skipped mutation-dependent checks. The AI browser tests ran the same five scenarios with both a local provider fixture and live Gemini; those are separate executions, not unique test cases.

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

The earlier baseline before Crystal Insights had 165 passes: 15 database, 14 authentication, 63 API and 73 frontend checks. See [Verification](docs/VERIFICATION.md) for commands, mutation-test cleanup and audit details.

## Deployment

Deploy the Next.js project through Vercel and connect it to the intended Supabase project. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the exact HTTPS `APP_ORIGIN`. Add `GEMINI_API_KEY` and `GEMINI_MODEL` to enable Crystal Insights. Do not add Supabase secret keys to the application deployment.

Update Supabase Auth URL settings for the deployed domain. See [Deployment](docs/DEPLOYMENT.md) for the Vercel steps and environment configuration. No production URL is listed because none has been verified in this repository.

## Scope

This is an evaluation prototype using fictional employee information. It assumes one manager responsible for the employee group. Reviews cannot be drafted, edited or deleted. Crystal Insights is coaching support, not an employment decision system; its rate limiter is local to each server instance. The current browser audit covers Chrome viewports, not every browser or physical device, and is not a formal accessibility certification.

## Documentation

- [Architecture and Security](docs/ARCHITECTURE.md)
- [REST API](docs/API.md)
- [Verification](docs/VERIFICATION.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Crystal People Design System](docs/design/Crystal-People-Design-System.md)

## Author

Shivansh Pawar

## License

[MIT](LICENSE) © 2026 [Shivansh Pawar](https://github.com/ShivanshPawar).
