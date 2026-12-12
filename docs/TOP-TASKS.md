# Top tasks

Checked on 12 December 2026. The demo builds, typechecks, and lints with no errors. The tasks below are the gap between the demo and a real system. They follow the rules in [`prototype/SETUP-1.md`](../prototype/SETUP-1.md).

## The one rule

A writing signal is **advisory**. It never changes a grade, blocks a submission, or creates a misconduct finding. A person reviews it. The student can answer. The answer stays on the record.

Every task must keep this rule.

## Hosted stack

All services are hosted. No Docker, no local database, and no laptop server are part of the plan. The free stack is Vercel Hobby for Next.js, Supabase Free for Postgres, Auth, and Storage, with optional Resend and Sentry. Limits, risks, and steps are in [`HOSTING.md`](./HOSTING.md).

A daily Vercel Cron job must ping Supabase and purge expired records. This keeps the free database active and enforces retention.

## Priority 0 — security and privacy (do first)

| # | Task | Why it matters now | Where the demo stands | Next action |
| --- | --- | --- | --- | --- |
| 1 | Real authentication with server sessions | One shared password and a client-side role switch protect nothing. Anyone can sign in as any role. | `lib/store.ts` `signIn()` checks one constant. Session lives in `localStorage`. | Add Supabase Auth with `@supabase/ssr`. Store the session in an HTTP-only cookie. Delete `PASSWORD` from `lib/seed.ts`. |
| 2 | Move data to PostgreSQL | All records are in `localStorage`. A user can edit any record with browser tools, and data does not follow the user to another device. | `lib/store.ts` persists the whole demo state to one key. | Create the Prisma schema from SETUP-1 §4. Seed fictional data only. Remove the client store as the source of truth. |
| 3 | Server-side authorisation on every read and write | The app hides pages by role in the browser. It has no server check, so a direct API call would bypass it. | `components/shell.tsx` hides pages with `canAccess()`. | Add `requireUser()`, `requireRole()`, and `ownsCourse()` in `src/server/`. Start every action with them. Add 12 deny tests. |
| 4 | Enforce the advisory rule in the data model | A signal must stay explainable and must never touch a grade. | The UI shows reasons and a band. Nothing is stored with a rule version. | Store `score`, `band`, `reasons`, and `rule_version`. Keep signal writes separate from grade writes. |
| 5 | Privacy controls that actually work | The demo shows consent, retention, and audit screens. None of them enforce anything. | Toggles and retention set a value in local storage. Audit rows can be edited. | Make audit append-only. Add a daily purge route guarded by `CRON_SECRET`. Record a lawful basis per data type. |
| 6 | Data minimisation in the writing monitor | Education records are sensitive personal information under RA 10173. | Only event type, label, time, and paste character count are stored. Clipboard text is never read. | Keep it that way in the database. Add a payload size cap and a test that rejects pasted text. |

## Priority 1 — features that are missing

| # | Task | Why it matters | Next action |
| --- | --- | --- | --- |
| 7 | File attachments | The data model has `attachments`, but no screen uploads a file. | Add signed Supabase Storage uploads with type and size limits. Check the owner on every download. |
| 8 | A real isolated code runner | The terminal and runner are pattern-based simulations. They are safe but not real. | Pick a sandbox. Serve preview from a second origin with a strict CSP and `sandbox` without `allow-same-origin`. Record the choice as an ADR. |
| 9 | Email notices | Notifications are in-app only. | Add Resend for review notices. Off by default. Strip personal data from logs. |
| 10 | Tests and CI | A two-person team needs an automatic reviewer. | Add Vitest for signal rules and Playwright for sign-in, submit, review, replay, and export. Run lint, typecheck, and tests on every push. |
| 11 | Unsubmit before the deadline | The plan lists it; the demo has submit only. | Add a server action with a deadline and ownership check. |
| 12 | Session timeout and MFA for staff | A shared demo login has neither. | Add idle timeout and require MFA for Administrator and IT Staff. |

## Priority 2 — quality and accessibility

| # | Task | Why it matters | Next action |
| --- | --- | --- | --- |
| 13 | Keyboard and focus pass on modals and the editor | WCAG 2.2 AA needs full keyboard access and visible focus. | Trap focus in modals, restore focus on close, test at 390 px and 1280 px with axe. |
| 14 | Target size and contrast review | Small icon buttons and muted text can fail 2.5.8 and 1.4.3. | Check every icon button is at least 24 × 24 CSS px. Check contrast on muted labels and the periwinkle accent. |
| 15 | Error, empty, and slow states on every page | The demo has global error and not-found pages. Feature views need their own empty states. | Add empty states to each list when a filter returns no rows. Keep the seeded data path. |
| 16 | Rate limits and upload abuse controls | Public auth and file endpoints need limits. | Add per-IP and per-user limits at the route layer. Log blocks without personal data. |

## Fixed in this pass

- `/replay/[id]` now maps to the Replay Library for the breadcrumb, active navigation item, and role check. Before, a deep link fell back to "Overview".
- `.env.example` is now allowed by `.gitignore`. The old `.env*` rule would have hidden the template.
- Package name, README, and CSS header no longer say "scaffold" or "single-file prototype".
- Added the logo, favicon, Apple icon, maskable icons, web app manifest, and social preview image.
- Added the environment template and the feature inventory.
- Rewrote `.env.example` for hosted Vercel and Supabase keys only. No localhost values remain.
- Added [`HOSTING.md`](./HOSTING.md) with the free-tier stack, limits, deploy steps, backups, and fallback host.

## Order of work

1. Finish Phase 0: data inventory, access matrix, privacy impact outline, and the DPO review.
2. Do tasks 1–4 together. They share the same schema and session.
3. Add tests and CI (task 10) before adding features 7–9.
4. Do the accessibility pass (13–14) before the defense demo.
5. Keep the demo notice until real data replaces the seed.

Do not add proctoring, keystroke logging, clipboard capture, webcam, screen capture, or browser lock-down. Their absence is a feature. Say so in the defense.
