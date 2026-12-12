# Feature inventory

Every feature in the system plan, its status in the demo, where it lives, and the production step. Status values:

- **Demo** — works in the browser with seeded data.
- **Partial** — works, but a rule or a screen is missing.
- **Missing** — not built.

## 1. Identity and access

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Sign in and sign out | Demo | `components/login.tsx`, `lib/store.ts` | Supabase Auth with cookie sessions |
| Demo role chooser | Demo | `components/login.tsx` | Remove from production |
| Role-based navigation | Demo | `lib/utils.ts` `NAV`, `components/shell.tsx` | Mirror the same table on the server |
| Client route guard for a wrong role | Demo | `components/shell.tsx` | Replace with a server 403 check |
| Global search, scoped by role | Demo | `components/shell.tsx` | Server query with the same scope rules |
| User directory, create, edit, deactivate | Demo | `views/admin.tsx` | Server actions plus audit events |
| Session timeout, MFA, password reset | Missing | — | Supabase Auth settings |
| Institution single sign-on | Missing | — | Optional SAML or OIDC later |

## 2. Courses and teaching

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Course list, detail, filters | Demo | `views/courses.tsx`, `components/modals.tsx` | Database read scoped by role |
| Course create and edit | Demo | `components/modals.tsx` | Server action with Zod validation |
| Announcements | Demo | `views/courses.tsx` | Author and publish actions |
| Enrolment roster | Partial | Seeded `studentIds` only | Enrolment table and an add/remove screen |
| Assignment list, detail, states | Demo | `views/assignments.tsx` | Database read with the due date from the server |
| Assignment create and edit | Demo | `components/modals.tsx` | Server action, audit every change |
| Due dates in Asia/Manila | Demo | `lib/utils.ts` | Store `timestamptz`, display in the same zone |
| Unsubmit before the deadline | Missing | — | Server action with deadline and owner check |
| File attachments | Missing | — | Private Supabase Storage bucket with signed URLs |

## 3. Writing workspace

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Rich text draft editor | Demo | `views/writing.tsx` | Keep the editor, save to the server |
| Draft save and revision save | Demo | `lib/store.ts` `saveDraft()` | `submission_events` rows |
| Paste notice with character count | Demo | `lib/store.ts` `recordPasteDemo()` | Same, with a payload cap |
| Submit and update a submission | Demo | `lib/store.ts` `submitDraft()` | Server action with idempotency |
| Autosave | Partial | Manual save and a keyboard shortcut | Debounced server save with conflict handling |
| Consent off state that stops monitoring | Partial | Toggle exists; the editor always records | Block event writes when consent is withdrawn |
| Attachment upload from the editor | Missing | — | Pre-signed upload |

## 4. Advisory signal

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Deterministic score and band | Demo | `lib/utils.ts` `computeSignal()` | Pure function in `src/lib/signal.ts` |
| Reason list in plain words | Demo | `lib/utils.ts`, `components/modals.tsx` | Same strings for student and instructor |
| Student-facing monitor panel | Demo | `components/modals.tsx` | Read the stored signal |
| Rule version stored with the score | Missing | — | `signal_scores.rule_version` |
| Band edge tests | Missing | — | Vitest cases for each rule and edge |
| Signal never changes a grade | Demo | No grade data exists | Enforce by schema separation |

## 5. Integrity review

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Case list with filters | Demo | `views/integrity.tsx` | Scoped query per instructor |
| Case detail with event timeline | Demo | `components/modals.tsx` | Read-only event list |
| Ask the student for context | Demo | `components/modals.tsx` | Case event plus notification |
| Student explanation | Demo | `components/modals.tsx`, `lib/store.ts` | Explanation table, append-only |
| Clear, escalate, or ask again | Demo | `lib/store.ts` `decideCase()` | Server action, instructor role only |
| Append-only case history | Partial | History array is mutable in local storage | Database trigger or write-only policy |
| Advisory-only banner on every case screen | Demo | `views/integrity.tsx`, modals | Keep |

## 6. Coding lab

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Project and file tree | Demo | `views/coding.tsx`, `lib/seed.ts` | `projects`, `project_files` tables |
| Editor with language switch | Demo | `views/coding.tsx` | Keep, save per file |
| Terminal, output, and problems tabs | Demo | `views/coding.tsx` | Same UI, real runner adapter |
| Simulated runner | Demo | `lib/utils.ts` `runSimulated()` | Sandbox service with time and memory caps |
| Live web preview | Partial | Sandboxed frame built from project files | Serve from the preview origin with a strict CSP |
| Save, reset, and checkpoint capture | Demo | `lib/store.ts` | Server actions with ownership checks |
| Real code execution | Missing | — | Decide the sandbox and record an ADR |

## 7. Coding sessions and replay

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Session list per course | Demo | `views/sessions.tsx` | Database read scoped by course |
| Start, checkpoint, finish recording | Demo | `lib/store.ts` | Server actions; store `starts_at_seconds` |
| Publish and notify students | Demo | `lib/store.ts` `finishRecording()` | Publish action plus optional email |
| Replay library | Demo | `views/replay.tsx` | Same, scoped to enrolled courses |
| Player with timeline, subtitles, speed, keys | Demo | `views/replay.tsx` | Store the checkpoint clock |
| Progress save and resume | Demo | `lib/store.ts` | `replay_progress` per student |
| Personal copy | Demo | `lib/store.ts` | `personal_copies`, never visible to staff |
| Recorded video or audio | Missing | — | Not required. The checkpoint player is the design. |

## 8. Reports and exports

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Instructor report for own courses | Demo | `views/reports.tsx` | Scoped queries and counts only |
| Administrator institution report | Demo | `views/reports.tsx` | Counts only, no essay text |
| CSV export of submissions | Demo | `lib/store.ts` | Route handler, audit each export |
| CSV export of integrity cases | Demo | `lib/store.ts` | Same |
| CSV export of the audit log | Demo | `lib/store.ts` | Same, admin only |
| Scheduled or emailed reports | Missing | — | Optional, after the cron job exists |

## 9. Governance and settings

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Audit log with filters | Demo | `views/admin.tsx` | Append-only table, no update or delete |
| Consent toggles | Demo | `views/admin.tsx`, `lib/store.ts` | `consents` rows with policy version |
| Retention setting | Partial | `views/admin.tsx` | Policy table plus a daily purge job |
| Security settings | Partial | `views/admin.tsx` | Real cookie, TLS, and session settings |
| Integrations health | Demo | `views/admin.tsx` | Integration records and health checks |
| System overview | Demo | `views/overview.tsx` | Server health, no essay text |
| Notifications | Demo | `components/shell.tsx` | Per-user rows plus optional email |
| Student activity timeline | Demo | `views/admin.tsx` | Own records only |

## 10. Platform and delivery

| Feature | Status | Where | Production step |
| --- | --- | --- | --- |
| Next.js App Router app | Demo | `app/` | Same |
| Error and not-found pages | Demo | `app/error.tsx`, `app/not-found.tsx` | Keep, add Sentry |
| Hosted environment template | Added | `.env.example` | Set keys in Vercel for Production and Preview |
| Hosted deployment plan | Added | `docs/HOSTING.md` | Deploy on Vercel Hobby with Supabase Free |
| Daily keep-alive and purge job | Missing | — | Vercel Cron route with `CRON_SECRET` |
| Weekly database backup | Missing | — | Export from Supabase; test a restore |
| Logo, favicon, Apple icon, manifest | Added | `public/brand/`, `app/icon.svg`, `app/manifest.ts` | Keep |
| Social preview image | Added | `app/opengraph-image.png` | Keep |
| Typecheck, lint, build | Demo | `package.json` | Add to CI |
| Unit, integration, and browser tests | Missing | — | Vitest and Playwright |
| Accessibility audit | Partial | Skip link, labels, live regions exist | axe at 390 px and 1280 px, keyboard pass |
| Backups and restore drill | Missing | — | Weekly Supabase export; restore once before the defense |
| Rate limiting | Missing | — | Route-level limits |

## Deliberately not built

No proctoring, no keystroke logging, no clipboard capture, no webcam, no screen capture, and no browser lock-down. The system records saved revisions and paste sizes only. The signal asks a person to look at evidence. It does not judge honesty.
