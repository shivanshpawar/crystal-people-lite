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
