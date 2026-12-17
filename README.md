# Crystal People (Lite)

An employee performance management prototype for the Crystal Group developer hiring assignment.

## Project status

Step 1 provides the foundation page and development tooling. The planned application will
support monthly reviews, role-based dashboards, ratings, feedback history and AI-assisted
development insights.

## Technology stack

- Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4
- Supabase PostgreSQL, Supabase Auth, Zod and Google Gemini are planned for later steps.

## Local development

Use Node.js 24.x, pnpm 10.34.9 and Git. Run these commands from the project root in PowerShell.

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path -LiteralPath .env.local)) {
  Copy-Item -LiteralPath .env.example -Destination .env.local
}
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The foundation page runs without credentials.

Keep local values in `.env.local`. Only the Supabase URL and publishable key belong in
`NEXT_PUBLIC_*` variables. Keep privileged Supabase keys and `GEMINI_API_KEY` server-side.
The `GEMINI_MODEL` setting is provisional until AI integration.

## Quality checks

```powershell
pnpm lint
pnpm exec eslint . --max-warnings 0
pnpm typecheck
pnpm format:check
pnpm build
```

Use `pnpm format` to apply Prettier and `pnpm start` to serve a production build.

### ESLint compatibility

ESLint 9.39.5 is [end of life](https://eslint.org/version-support/). It is retained temporarily
because the installed versions of `eslint-plugin-import`, `eslint-plugin-jsx-a11y` and
`eslint-plugin-react` exclude ESLint 10 from their peer ranges. Revisit the upgrade when
all three support ESLint 10, then rerun the strict lint check.

## Assignment scope

This prototype is for evaluation only. Use fictional employee data and keep confidential
assignment documents out of version control.

## Database Setup

Crystal People uses Supabase PostgreSQL with two application
tables: `profiles` and `reviews`.

### Provisioning

1. Create a Supabase project.
2. Configure `.env.local`.
3. Execute `supabase/schema.sql` in the Supabase SQL Editor.
4. Configure `.env.seed.local` with local provisioning credentials.
5. Run `pnpm db:seed-users`.
6. Execute `supabase/seed.sql` in the SQL Editor.
7. Execute `supabase/verify.sql`.
8. Run `pnpm db:verify`.

### Database Security

- Row Level Security is enabled on both application tables.
- Managers can view employee records and create reviews.
- Employees can only view their own profiles and reviews.
- Employees cannot modify roles or performance records.
- Duplicate monthly reviews are prevented by a unique constraint.
- Performance scores are constrained to integers between 1 and 5.

Privileged Supabase credentials are used only for local
database provisioning and must never be committed or deployed.

All seeded employee profiles and performance records are fictional.
