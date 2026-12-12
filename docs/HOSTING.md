# Hosting plan

Checked on 12 December 2026. Free tiers change. Re-check every limit before launch.

**Nothing runs on a laptop.** No Docker, no local database, no local email server, and no laptop web server. GitHub holds the code. Vercel builds and serves it. Supabase holds the database, sign-in, and files.

## Chosen stack

| Layer | Service | Free plan | Why this one |
| --- | --- | --- | --- |
| Code and CI | GitHub Free | Unlimited public repos; 2,000 Actions minutes per month on private repos | The repo already exists. Actions can run checks and backups. |
| Hosting | Vercel Hobby | 100 GB fast data transfer, 1M function invocations, 4 active CPU-hours, 100 deployments per day, 45-minute build limit | First-class Next.js 16 support. Git push deploys. Cron is included. |
| Database | Supabase Free | 500 MB database, shared CPU, 500 MB RAM | Same project also gives auth and file storage. One dashboard, one bill. |
| Sign-in | Supabase Auth | 50,000 monthly active users | Password hashing, sessions, reset, and email confirmation are already built. |
| Files | Supabase Storage | 1 GB, 50 MB per upload | Private bucket with signed URLs. No extra service. |
| Email (optional) | Resend Free | 3,000 emails per month, 100 per day | Simple API. In-app notices stay the default. |
| Errors (optional) | Sentry Developer | 5,000 errors per month, 1 user, 30-day retention | Enough for a capstone pilot. |
| Live preview | Sandpack | Free, client-side | Runs HTML, CSS, and JS in a separate-origin frame. No server to host. |

A credit card is not needed for Vercel Hobby, Supabase Free, or Sentry Developer. Resend may ask for one at signup. A custom email domain is the only likely paid item.

## Architecture

```
Browser
  |  HTTPS
  v
Vercel Hobby (Next.js 16)
  |-- Server Components and Server Actions
  |-- Route Handlers for CSV, uploads, and the daily job
  |
  +--> Supabase Postgres   records, audit, consents
  +--> Supabase Auth       cookie session
  +--> Supabase Storage    private attachments
  +--> Resend              optional review notices
  +--> Sentry              optional error reports

Vercel Cron (daily) -> /api/cron/maintenance
  |-- ping the database so the free project stays active
  +-- purge expired drafts, events, and replay progress
```

Rules:

1. The browser never talks to the database or storage with a secret key.
2. Every server action starts with `requireUser()`, then `requireRole()`, then an owner or course check.
3. The audit table is append-only.
4. A writing signal stays advisory. It never changes a grade.

## Free-tier limits that matter

| Limit | Value | Effect |
| --- | --- | --- |
| Vercel bandwidth | 100 GB per month | A small capstone uses a few GB. Large replay video would use more. |
| Vercel function time | 300 seconds maximum | Enough for CSV and normal pages. Not enough for long code runs. |
| Vercel cron | Once per day on Hobby | The purge and keep-alive run daily at a fixed hour. |
| Vercel use | Non-commercial, personal use only | A school capstone is normally non-commercial. If the school sells access, move to Pro. |
| Supabase database | 500 MB | Plenty for text, events, and records. Keep files in Storage, not in the database. |
| Supabase idle pause | After 7 days of low activity; manual restore | The daily cron ping reduces this risk. It does not remove it. Know how to restore. |
| Supabase backups | None on Free | Export the database every week from the dashboard. |
| Supabase storage | 1 GB total, 50 MB per file | Set the same limits in the upload action. |
| Resend | 3,000 per month, 100 per day | Keep email optional. In-app notifications do not use this quota. |
| Sentry | 5,000 errors per month, 1 user | Enough for one team account. |

If Vercel pauses a Hobby team for overuse, it does not resume by itself. Watch the usage page in the last week before the defense.

## Deploy without a local setup

### 1. GitHub

1. Create a GitHub repository, for example `capstone-lms`.
2. Push this project to the `main` branch.
3. Keep `.env.example` in the repo. Never commit a real `.env` file.

### 2. Supabase

1. Create a project at <https://supabase.com>. Choose the Singapore region for lower latency from the Philippines.
2. Save the database password in a password manager.
3. Go to **Project Settings -> API** and copy:
   - Project URL
   - Publishable key (`sb_publishable_...`)
   - Secret key (`sb_secret_...`)
4. Go to **Connect** and copy both connection strings:
   - **Transaction pooler**, port 6543. Use it for `DATABASE_URL`.
   - **Session pooler**, port 5432. Use it for `DIRECT_URL`.
   The direct database host is IPv6-only on the Free plan. Use the pooler.
5. Go to **Storage** and create a private bucket named `provenance-private`.
6. Go to **Authentication -> URL Configuration** and set:
   - Site URL: your Vercel production URL.
   - Redirect URLs: `https://<your-app>.vercel.app/**`.
   You can update these after the first deploy, when Vercel gives you the URL.

### 3. Vercel

1. Go to <https://vercel.com> and choose **Add New -> Project**.
2. Import the GitHub repository. Keep the detected Next.js settings.
3. Add every key from `.env.example` under **Environment Variables**. Add each one to Production and Preview.
4. Set `NEXT_PUBLIC_APP_URL` to the production URL. If you do not know it yet, use the expected `https://<project>.vercel.app` value now.
5. Deploy.
6. After the first deploy, confirm the URL. If it differs, change `NEXT_PUBLIC_APP_URL` and redeploy. Public values are fixed at build time.

### 4. Database schema and seed

Run migrations from a GitHub Actions job, not from a laptop:

```yaml
name: migrate
on:
  workflow_dispatch:
jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npx prisma migrate deploy
        env:
          DATABASE_URL: ${{ secrets.DIRECT_URL }}
```

Add `DIRECT_URL` as a repository secret. Run the workflow by hand after each schema change. Seed fictional data only. Never load real student records into a demo.

### 5. Daily job

Add this file when the database code is ready:

```json
{
  "crons": [
    { "path": "/api/cron/maintenance", "schedule": "0 18 * * *" }
  ]
}
```

`0 18 * * *` is 02:00 in Asia/Manila. The route must:

1. Check `Authorization: Bearer <CRON_SECRET>`.
2. Run `SELECT 1` against Supabase. This is the keep-alive ping.
3. Delete expired drafts, events, replay progress, and personal copies.
4. Write one audit row for the run.
5. Return JSON.

Vercel Hobby allows one run per day. Do not schedule it more often.

### 6. Email (optional)

1. Create a Resend account and an API key.
2. To send to other people, add and verify a domain you own.
3. Until then, use `onboarding@resend.dev`. It sends only to the email address on the Resend account.
4. Set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel.
5. Keep email off by default. In-app notifications are the main path.

### 7. Error reports (optional)

1. Create a Sentry project for Next.js.
2. Set `NEXT_PUBLIC_SENTRY_DSN` in Vercel.
3. For readable stack traces, also set `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, and `SENTRY_PROJECT`.
4. Remove names, email addresses, essay text, and replay code before sending events.

## Backups

Supabase Free has no automatic backups.

- **Weekly:** Supabase dashboard -> **Database -> Backups** -> export a dump. Store it in your team drive.
- **Optional:** a GitHub Actions job can run `supabase db dump` and upload the file as an artifact for 30 days. Use the session pooler URL. Test the restore once before the defense.

A backup you never restored is not a backup. Do one restore drill into a second Supabase project.

## What stays simulated

- **Code runner:** the terminal and runner stay pattern-based in Capstone 1. Real untrusted code needs a paid sandbox or a self-hosted Piston server. The public Piston API no longer accepts coursework. Do not run arbitrary code inside Vercel functions.
- **Live web preview:** Sandpack runs in the browser. CodeSandbox no longer actively maintains it, but it works. Fallback: a second Vercel project on its own subdomain, embedded with a strict `sandbox` attribute.
- **Replay:** a checkpoint player, not video. This keeps bandwidth inside the free tier.

## Fallback host

Netlify Free is the backup if Vercel is unavailable. It supports Next.js 16 App Router and Server Actions, does not sleep, and has scheduled functions. Its 300 monthly credits are thin, so move only if needed.

Do not use Render Free for this app. The service sleeps after 15 minutes and has no free cron. Do not use Cloudflare Workers Free without accepting the 10 ms CPU limit.

## Launch checklist

- [ ] GitHub repo is connected to Vercel.
- [ ] Supabase project is in Singapore.
- [ ] `DATABASE_URL` uses the transaction pooler on port 6543.
- [ ] `DIRECT_URL` uses the session pooler on port 5432.
- [ ] Auth Site URL and redirect URLs use the Vercel domain.
- [ ] The storage bucket is private.
- [ ] Every key in `.env.example` is set in Vercel, or marked optional.
- [ ] The schema migration ran.
- [ ] The daily cron returns 200 with the secret and 401 without it.
- [ ] A weekly backup is on the calendar.
- [ ] The demo notice is visible.
- [ ] A second person signs in as each role and sees only their pages.

## Sources

- Vercel Hobby plan: <https://vercel.com/docs/plans/hobby>
- Vercel limits: <https://vercel.com/docs/limits>
- Vercel cron limits: <https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing>
- Vercel fair use: <https://vercel.com/docs/limits/fair-use-guidelines>
- Supabase pricing: <https://supabase.com/pricing>
- Supabase free pause: <https://supabase.com/docs/guides/platform/free-project-pausing>
- Supabase connections: <https://supabase.com/docs/guides/database/connecting-to-postgres>
- Supabase API keys: <https://supabase.com/docs/guides/getting-started/api-keys>
- Resend pricing: <https://resend.com/pricing>
- Resend quotas: <https://resend.com/docs/knowledge-base/account-quotas-and-limits>
- Resend test sender: <https://resend.com/docs/knowledge-base/403-error-resend-dev-domain>
- Sentry pricing: <https://sentry.io/pricing>
- Sandpack FAQ: <https://sandpack.codesandbox.io/docs/resources/faq>
- Netlify Next.js: <https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview>
