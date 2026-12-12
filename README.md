# Provenance

Integrated learning and integrity platform for higher education. This repository holds the Capstone 1 demonstration: courses, advisory writing review, a coding lab, coding-session replay, reports, and governance screens.

All people, courses, and records are fictional sample data.

## Hosted only

Nothing runs on a laptop. No Docker, no local database, and no local email server.

| Layer | Service | Plan |
| --- | --- | --- |
| Code | GitHub | Free |
| Hosting | Vercel | Hobby |
| Database | Supabase Postgres | Free |
| Sign-in | Supabase Auth | Free |
| Files | Supabase Storage | Free |
| Email | Resend | Free, optional |
| Errors | Sentry | Developer, optional |

Full limits, risks, and steps: [`docs/HOSTING.md`](docs/HOSTING.md).

## Deploy

1. Push this repository to GitHub.
2. Create a Supabase project in Singapore. Copy the project URL, publishable key, secret key, and both pooler connection strings.
3. Import the repository into Vercel.
4. Add every key from [`.env.example`](.env.example) in Vercel Project Settings. Add them to Production and Preview.
5. Deploy. Then set the Supabase Auth Site URL and redirect URLs to the Vercel domain.
6. Add the daily maintenance route and `vercel.json` cron when the database code is ready.

Migrations run from a GitHub Actions job. See [`docs/HOSTING.md`](docs/HOSTING.md) section 4.

## Environment

The demo runs with no keys. The real build needs the keys in [`.env.example`](.env.example). Set them in Vercel, not in a committed file.

The public keys are:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SENTRY_DSN`
- `NEXT_PUBLIC_DEMO_MODE`

All other keys are server-only. Never put the Supabase secret key, database URLs, Resend key, or cron secret in a `NEXT_PUBLIC_` name.

## Demo accounts

The shared demo password is `Archive2026!`.

| Role | Email |
| --- | --- |
| Administrator | `admin@provenance.demo` |
| Instructor | `instructor@provenance.demo` |
| Student | `student@provenance.demo` |
| IT Staff | `itstaff@provenance.demo` |

The sign-in page also has a one-click role chooser. Remove it before real data goes in.

## What is real and what is simulated

- Drafts, submissions, review decisions, recordings, and settings are saved in browser storage in this demo.
- Sign-in is a local demo check, not institutional single sign-on.
- The coding terminal and runner are simulated. No code is executed.
- Replay is a checkpoint player, not recorded video.
- A writing signal is advisory only. It never changes a grade, blocks a submission, or creates a finding.
- A live HTML/CSS/JS preview can use Sandpack in the browser.

## Docs

- [`docs/HOSTING.md`](docs/HOSTING.md) — hosted stack, free tiers, deploy steps, backups.
- [`docs/TOP-TASKS.md`](docs/TOP-TASKS.md) — prioritized fixes and the path to production.
- [`docs/FEATURES.md`](docs/FEATURES.md) — every feature, its demo status, and the production step.
- [`docs/BRAND.md`](docs/BRAND.md) — logo concept, files, and usage.
- [`prototype/SETUP-1.md`](prototype/SETUP-1.md) — full data model, privacy rules, and phases.
- [`prototype/SETUP-2.md`](prototype/SETUP-2.md) — the Django alternative.

## Checks

The same checks run in GitHub Actions:

```bash
npm run typecheck
npm run lint
npm run build
```
