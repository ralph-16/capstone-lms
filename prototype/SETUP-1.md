# SETUP-1.md — Provenance: tech stack, setup, and build plan

> **Deployment note (December 2026).** The current plan uses hosted free tiers only. See [`docs/HOSTING.md`](../docs/HOSTING.md). The local Docker and laptop steps below are historical reference. Do not use them for the deployment plan.

This file turns the single-file prototype (`index.html`) into a real system plan.
It gives the stack, the data model, the setup steps, the phases, and the tasks.

The prototype answers "what does it look like". This file answers "what do we build, in what order, and why".

Checked: December 2026. Versions and free-tier limits change. Re-check them before Phase 1.

---

## 1. What the system must do

The prototype has four roles and one shared workspace.

| Role | Main needs |
| --- | --- |
| Student | See own courses and assignments. Write and submit work. Use the coding lab. Watch session replays. Answer an integrity question. See own activity. |
| Instructor | Manage own courses and assignments. Review student writing evidence. Record coding sessions. Read reports for own courses. |
| Administrator | Read institution reports. Manage users, roles, terms. Read the audit log. Set privacy and retention settings. |
| IT Staff | Read system status, accounts and integration health. Narrow support access. Change security settings. |

The one rule that shapes the whole design: **a writing signal is advisory**.
It never changes a grade, never blocks a submission, and never creates a finding.
A person reviews it. The student can answer. The answer stays on the record.

Features that exist in the prototype and stay in the real build:

1. Sign-in, sign-out, role-based navigation, global search.
2. Courses, enrollments, announcements, assignments, submission states.
3. Writing workspace: draft save, revision save, submit, a paste notice.
4. Advisory signal with a reason list, a band, and a plain explanation.
5. Integrity review: case list, evidence, ask the student, clear or escalate, history.
6. Coding lab: file tree, editor, simulated terminal, sandboxed web view, checkpoint capture.
7. Replay library: player with a timeline at the bottom, subtitles, personal copy.
8. Reports: counts, charts, CSV export.
9. Audit log, privacy settings, consent toggles, retention.
10. Demo notice and sample data labels until real data replaces them.

---

## 2. Recommended stack

One application. One database. One private bucket. No microservices.

| Layer | Choice | Version (Dec 2026) | Why |
| --- | --- | --- | --- |
| Framework | Next.js, App Router | 16.5.x (LTS line 16, supported to Oct 2027) | Server rendering and server actions in one codebase. One deploy. Strong default security for forms and data loading. |
| UI runtime | React | 19.x | Same model as the prototype's DOM code, but with components. |
| Language | TypeScript, `strict: true` | 7.0.x | Types stop a whole class of role and null bugs. Do not use 7.1 RC. |
| Styling | The prototype's CSS custom properties, in CSS Modules | — | The design tokens already exist. No new UI kit is needed. Tailwind is optional, not required. |
| Database | PostgreSQL, managed | 19.x (18.x is fine if the host lags) | Relational data with strong constraints. JSONB for event details and reason lists. |
| ORM | Prisma | 7.x | Typed queries, migrations, readable schema file. Prisma 8 was still RC; skip it. Alternative: Drizzle 0.45.x if the team prefers SQL. |
| Auth | Supabase Auth (`@supabase/ssr`) with cookie sessions | current | Password hashing, reset, and sessions are already solved. Never write your own crypto. |
| File storage | Cloudflare R2, private bucket, S3 API | current | Cheap egress. Uploads and downloads go through short-lived pre-signed URLs after a server check. |
| Validation | Zod | 4.x | One schema for form input, server action, and seed data. |
| Email (optional, Phase 6) | Resend | current | Only for "your work was reviewed" notices. Off by default. |
| Tests | Vitest + Playwright + `@axe-core/playwright` | current | Unit rules, real browser flows, accessibility checks. |
| Lint and format | ESLint (flat config) + Prettier | current | Same style for two people. |
| Errors | Sentry free tier | current | See server errors in the pilot. Strip personal data before sending. |
| Hosting | Vercel Hobby, plus managed Postgres | current | Push to deploy. No server to patch. |
| Repo | GitHub `capstone-lms`, one app | — | Already exists. `index.html` stays as the click-through demo. |

### Why not other choices

- **Laravel or Django:** both are good. They suit one language for the whole app.
  Pick them only if the team already knows them. The prototype is JavaScript, so the team is faster in JavaScript.
- **Firebase:** fine for chat apps. Weak for role rules across courses, joins, and an audit trail.
- **Microservices, GraphQL, Kubernetes:** too much work for a two-person capstone. They add failure points and no marks.
- **Own login table with bcrypt:** one small mistake becomes a security finding in the defense. Use a library.

### Free-tier limits to know before you choose a host

| Service | Free tier | Caveat |
| --- | --- | --- |
| Vercel Hobby | $0, generous | Function limit about 5 minutes. Read the plan terms for your use. |
| Supabase | 500 MB database, auth, storage | Projects pause after about one week idle. Paid starts at $25/month. |
| Neon | 1 GB, 100 compute hours/month | Compute sleeps after 5 idle minutes. First request is slower. |
| Render | Web service and Postgres | Free service sleeps after 15 minutes. Free Postgres expires after 30 days. Not for real data. |
| Railway | $5 monthly credit | Services sleep when out of credit. |
| Fly.io | Small credit, needs a card | More setup work. |
| Cloudflare R2 | Free storage tier, cheap egress | Needs a card. Keep the bucket private. |

Rule: free tiers are for the demo and the pilot. Before any real student data goes in, move to a paid plan with backups and a named owner.

---

## 3. Architecture

```
Browser (React)
   |  HTTPS, cookie session
   v
Next.js on Vercel
   |-- Server Components: read data with the user's role in hand
   |-- Server Actions: every write, validated with Zod, authorised first
   |-- Route Handlers: CSV export, upload URL, replay payload
   |
   +--> PostgreSQL (Supabase or Neon)   -- all records, audit, consents
   +--> R2 private bucket               -- attachments, replay artifacts
   +--> Cron job (daily)                -- retention purge, digest
```

Rules:

1. The browser never talks to the database. All reads and writes pass a server check.
2. Every server action starts with `requireUser()` then `requireRole()` then a scope check (`ownsCourse`, `ownsSubmission`).
3. Deny by default. Unknown route, unknown role, unknown record, or missing course membership means "no".
4. The audit log is append-only. No update, no delete, from the app.
5. Personal copies, drafts, and replay progress belong to one student. An instructor never sees them.

---

## 4. Data model

Start from this schema. It maps one-to-one to the prototype's objects.

### Identity and term

- `users` — id, auth_user_id (unique), email (unique, citext), name, role (`administrator | instructor | student | it_staff`), department, status, created_at, last_seen_at
- `terms` — id, label, academic_year, semester, starts_on, ends_on, is_current
- `consents` — id, user_id, purpose (`writing_monitor | replay_analytics | email_digest`), granted boolean, policy_version, granted_at, withdrawn_at

### Teaching

- `courses` — id, code, title, section, term_id, instructor_id, department, status, description, created_at
- `enrollments` — course_id, student_id, enrolled_at. Unique on (course_id, student_id)
- `announcements` — id, course_id, title, body, published_at, author_id
- `assignments` — id, course_id, title, type, due_at (timestamptz), state, monitor_enabled, format, points, instructions, disclosure_text
- `submissions` — id, assignment_id, student_id, title, body, word_count, submitted_at, updated_at. Unique on (assignment_id, student_id)
- `attachments` — id, owner_type, owner_id, object_key, mime, bytes, checksum, created_at

### Writing evidence (append-only)

- `submission_events` — id, submission_id, type (`open | save | revise | paste | submit`), label, chars int null, at timestamptz, meta jsonb

Rules for this table:

- No clipboard text. Only a character count.
- No keystroke-level records. Only whole saved revisions and whole pastes.
- The student can read every row about them, in the same words the instructor sees.

### Signal

- `signal_scores` — id, submission_id, score int, band (`low | review | elevated`), reasons jsonb, rule_version text, computed_at

Store `reasons` and `rule_version`. The same input must always give the same output, and an old score must stay explainable after the rules change.

### Review

- `review_cases` — id, submission_id, status (`none | needs_context | explanation_received | cleared | escalated`), assigned_to, opened_at, closed_at
- `case_events` — id, case_id, at, status, note, by_user_id, system boolean
- `explanations` — id, submission_id, student_id, text, submitted_at

### Coding sessions and replay

- `recordings` — id, course_id, instructor_id, title, duration_seconds, status (`draft | published`), recorded_at, published_at
- `checkpoints` — id, recording_id, position int, title, kind, note, code text, output text, starts_at_seconds. Unique on (recording_id, position)
- `replay_progress` — recording_id, student_id, position, seconds, updated_at. Unique on (recording_id, student_id)
- `personal_copies` — recording_id, student_id, code, updated_at. Unique on (recording_id, student_id)

The player needs `starts_at_seconds` on every checkpoint. The prototype computes it from the step count. The real system stores it, so a step can be any length.

### Coding lab (optional in Phase 5)

- `projects` — id, course_id, name, language
- `project_files` — id, project_id, path, contents. Unique on (project_id, path)
- `runs` — id, project_id, user_id, file_path, output, created_at (only if a real sandbox exists; see §9)

The web view needs no table. It builds a page from `project_files` at read time. Never store the built page.
The files are the source. One row per file keeps diffs, checkpoints, and the replay in step.

### Governance

- `audit_events` — id, at, actor_id, actor_role, action, record_type, record_id, status, ip_hash, user_agent_hash. No update, no delete.
- `retention_policies` — id, data_type, days, basis, owner, last_purge_at
- `notifications` — id, user_id, title, body, at, read, link_type, link_id
- `integrations` — id, name, status, scopes, connected_by, connected_at

### Indexes and constraints to write on day one

- Foreign keys with `ON DELETE RESTRICT` for records that carry evidence.
- `timestamptz` everywhere. Display in `Asia/Manila`.
- Index on `submission_events(submission_id, at)`, `replay_progress(student_id)`, `audit_events(at desc)`.
- Check `word_count >= 0`, `score between 0 and 100`, `position >= 0`.

---

## 5. Security and privacy (must hold in every phase)

Philippine law applies: RA 10173 (Data Privacy Act of 2012) and NPC issuances.
The NPC treats education information as sensitive personal information. Grades, rubrics, and teacher comments are included.

1. **Lawful basis first.** Name it per data type: contract or legal obligation for teaching records; consent for optional analytics. A line in the student handbook is not a substitute for consent.
2. **Notice before collection.** The assignment page says what is recorded, why, and for how long. The prototype's disclosure text is the model.
3. **Data minimisation.** Record saved revisions and paste sizes. Do not record clipboard contents, keystrokes, screen, webcam, or microphone.
4. **Proportionality.** A signal is a prompt for a person to look at evidence. It is not a score of honesty.
5. **Human decision.** Only an instructor changes a case status. The system never accuses, never auto-flags a grade, never blocks a submit.
6. **Right to answer.** The student can add an explanation at any time. It stays attached to the case.
7. **Access control.** Students see their own records. Instructors see their own courses. IT staff see accounts and health, not essay text. Administrators see reports and settings, not essay text.
8. **Audit.** Log who opened a case, who asked for context, who cleared or escalated, and when. Do not log essay text or replay payloads.
9. **Retention.** Set days per data type: drafts and events shorter than grades, replay progress shorter than submissions. Purge with a daily job. Log each purge.
10. **Breach plan.** Write it before the pilot. Notify the NPC and affected people within 72 hours when sensitive data may be exposed, then send the full report within 5 days.
11. **Vendors.** Keep a data processing agreement for hosting, database, storage, and email. Check where data is stored.
12. **No proctoring.** No webcam, no screen capture, no browser lock-down. Say this in the defence. It is a feature, not a gap.

The documents that prove these rules are in §10.3. The tests that prove the access rules are in §10.2.

---

## 6. Local setup

### Prerequisites

- Node.js 26 LTS, `pnpm` 10 (or npm 11)
- Docker Desktop (for local Postgres) or a Supabase project
- Git, and access to `github.com/ralph-16/capstone-lms`

### Commands

```bash
# 1. Clone
git clone https://github.com/ralph-16/capstone-lms.git
cd capstone-lms

# 2. App
pnpm create next-app@latest app --ts --app --eslint --src-dir --import-alias "@/*"
cd app
pnpm add prisma @prisma/client zod @supabase/supabase-js @supabase/ssr
pnpm add -D vitest @vitejs/plugin-react playwright @playwright/test @axe-core/playwright prettier
pnpm exec playwright install --with-deps

# 3. Database (local)
docker run --name provenance-db -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=provenance -p 5432:5432 -d postgres:19

# 4. Schema
npx prisma init --datasource-provider postgresql
# write models, then:
npx prisma migrate dev --name init
npx prisma db seed            # fictional demo data only

# 5. Run
pnpm dev                      # http://127.0.0.1:3000

# 6. Checks (run before every push)
pnpm lint && pnpm typecheck && pnpm test && pnpm exec playwright test
```

### Environment variables (`.env.local`, never committed)

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string, pooled |
| `DIRECT_URL` | Direct connection for migrations |
| `NEXT_PUBLIC_SUPABASE_URL` | Auth project URL (public) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth anon key (public, still protect with rules) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Never import into client code |
| `SESSION_SECRET` | Random 32+ bytes, server only |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Storage. Server only |
| `SENTRY_DSN` | Error reporting |
| `RESEND_API_KEY` | Optional email |
| `CRON_SECRET` | Protects the retention job |

Add `.env*` to `.gitignore` on day one. Add a `.env.example` with empty values.

### Repo layout

```
capstone-lms/
  index.html               # prototype demo, untouched
  docs/                    # SETUP-1.md, SETUP-2.md, ADRs, privacy notes
  app/
    src/app/               # routes, one folder per page
    src/components/        # shared UI, keep the prototype's tokens
    src/server/            # auth, authorisation, queries, actions
    src/lib/               # pure helpers: signal rules, dates, csv
    prisma/schema.prisma
    prisma/seed.ts
    tests/unit/            # vitest
    tests/e2e/             # playwright
  .github/workflows/ci.yml # lint, typecheck, test, e2e
```

### CI on every push

`lint` -> `typecheck` -> `unit` -> `prisma migrate diff` check -> `e2e` on a test database.
Block the merge when any step fails. Two people cannot review each other's memory, so the pipeline reviews the code.

---

## 7. Phases and tasks

Each phase ends with a demo, a short written note in `docs/`, and a tag in Git.
Rule: do not start the next phase until the current "done when" is true.

### Phase 0 — Requirements and decisions (1–2 weeks)

- [ ] Write the 12 user stories, one per feature, in "as a role, I want, so that" form.
- [ ] List every role and every screen it may open. This becomes the route table.
- [ ] Write the data inventory: what is collected, why, lawful basis, retention days, who reads it.
- [ ] Ask the school's data protection officer (DPO) to review the inventory. Get it in writing.
- [ ] Decide the scope line: what Capstone 1 shows and what Capstone 2 adds.
- [ ] Record 3 ADRs: stack, auth, host.
- [ ] Copy the prototype's disclosure text into the requirements.
- [ ] Draft the data inventory and the PIA outline in `docs/privacy/` (see §10.3).
- [ ] Write `docs/access-matrix.yaml` with the first 12 rows (see §10.2).
- [ ] Decide the code-execution path and record it as an ADR (see §10.1).

**Done when:** the DPO has the inventory, the scope line is written, and both members can explain the advisory-only rule without notes.

### Phase 1 — Foundations (1–2 weeks)

- [ ] Next.js app in the repo, strict TypeScript, ESLint, Prettier.
- [ ] CI workflow with lint and typecheck.
- [ ] Local Postgres in Docker, first migration, seed of fictional data.
- [ ] Sign-in, sign-out, session cookie, protected layout.
- [ ] `requireUser`, `requireRole`, `requireCourseAccess` helpers, plus unit tests for each.
- [ ] Error page, empty page, 404, and one toast pattern from the prototype.
- [ ] `.env.example`, `.gitignore`, short `README` with the run steps.
- [ ] Add the authorisation test harness that reads `docs/access-matrix.yaml`, plus the 12 deny tests.
- [ ] Add a test that fails when a route file has no row in the matrix.

**Done when:** a stranger can clone, run 4 commands, sign in as each demo role, and a wrong-role URL returns a 403 page, not a crash.

### Phase 2 — Identity, roles, directory (1 week)

- [ ] Users list, filters, create user, change role, deactivate.
- [ ] Role permission table in code, mirrored from the prototype's navigation.
- [ ] Audit every account change.
- [ ] Global search over courses and people, scoped by role.
- [ ] Seed: 1 admin, 3 instructors, 6 students, 1 IT staff.

**Done when:** a student account cannot open the user directory by URL, by search result, or by API call.

### Phase 3 — Courses, assignments, submissions (2 weeks)

- [ ] Courses list and detail, announcements, enrolment.
- [ ] Assignments list and detail, due dates in `Asia/Manila`, states.
- [ ] Student view: submit, unsubmit before the deadline, see status.
- [ ] Instructor view: submissions per assignment, filters.
- [ ] Attachment upload with a pre-signed URL, size and type limits.
- [ ] Authorisation tests: student A cannot read student B's submission.

**Done when:** both members can run a full term with two courses and 6 students without touching the database by hand.

### Phase 4 — Writing workspace and the advisory signal (2 weeks)

- [ ] Editor with autosave and revision save.
- [ ] `submission_events` writer: `open | save | revise | paste`, character count only.
- [ ] Never capture clipboard text. Add a code comment saying why.
- [ ] Signal rules as pure functions in `src/lib/signal.ts`, with tests for each rule and the band edges.
- [ ] Store score, band, reasons, and rule version.
- [ ] Student-facing monitor panel: same evidence, same words, plus the explain button.
- [ ] Consent toggle for the monitor, with a real off state.

**Done when:** the same events give the same score after a reload, and the student panel and the instructor panel show the same reason list.

### Phase 5 — Integrity review workflow (1–2 weeks)

- [ ] Case list with filters and bands.
- [ ] Case detail: submission, events timeline, reasons, limitations text.
- [ ] Ask the student for context, student answers, instructor clears or escalates.
- [ ] Case history with actor and time. Append-only.
- [ ] Audit every status change.
- [ ] An "advisory only" banner on every screen in this flow.
- [ ] Test: a student cannot change a case status.

**Done when:** a review can go from signal to cleared in under two minutes, and the log shows every step with a name and a time.

### Phase 6 — Coding sessions and replay (2–3 weeks)

- [ ] Coding lab: file tree, editor, terminal tabs (Terminal, Output, Problems), and a live preview panel beside the code.
- [ ] Web view: build the page from `index.html`, `styles.css`, and `app.js` in a sandboxed frame.
- [ ] Serve the frame from a second origin (`preview.<domain>`). Use a strict CSP and `sandbox` without `allow-same-origin`.
- [ ] Recording flow: create, add checkpoint from the lab, publish.
- [ ] Player: code stage, subtitles, timeline at the bottom, +-10 seconds, speed, keyboard.
- [ ] Store `starts_at_seconds` per checkpoint. Keep the simulated clock.
- [ ] Personal copy per student, separate from the recording.
- [ ] Progress save and resume.
- [ ] Notifications on publish, plus optional email.
- [ ] Port the prototype's player markup to React with the same classes.

**Done when:** a student opens a replay on a phone, scrubs the timeline with a thumb, and the code stage, subtitles, and step panel stay in sync.

### Phase 7 — Reports, settings, retention (2 weeks)

- [ ] Instructor report: own courses only. Administrator report: whole institution, counts only.
- [ ] CSV export through a route handler. Log the export in the audit trail.
- [ ] Privacy settings: retention per data type, consent overview.
- [ ] Daily cron: purge expired drafts, events, and replay progress. Log each run.
- [ ] IT staff pages: system status, accounts, integrations. No essay text.

**Done when:** setting retention to 30 days and running the job removes the right rows and nothing else.

### Phase 8 — Hardening (2 weeks)

- [ ] Playwright flows: sign in, submit, review, replay, export.
- [ ] axe checks on every page at 390 px and 1280 px.
- [ ] Keyboard-only pass: every action reachable, focus visible.
- [ ] WCAG 2.2 AA review, recorded in `docs/a11y.md`.
- [ ] Authorisation test suite: every route, every role, expecting deny.
- [ ] Rate limit sign-in and search. Add security headers (CSP, HSTS, frame options).
- [ ] Sentry with personal data scrubbed.
- [ ] Load check: 200 students, 1 term of events.
- [ ] Run the full access matrix and record the result in `docs/authz-report.md`.
- [ ] Abuse-test the sandbox if it is enabled: loop, fork bomb, huge output, network call, file write.
- [ ] Confirm the app falls back to the simulated runner when the sandbox quota is gone.
- [ ] Abuse-test the web view: a `fetch` call, a `top.location` write, a `window.open` loop, and an endless loop. Each must fail inside the frame only. The app tab must stay clean.

**Done when:** the deny matrix passes with zero unexpected allows, and no console errors appear in a full walk-through.

### Phase 9 — Pilot and defence (2 weeks)

- [ ] Pilot with one class, one assignment, written consent, and a way to opt out.
- [ ] Gather 5 student and 2 instructor interviews. Write the findings.
- [ ] Backup and restore test. Write the steps down.
- [ ] Privacy notice, retention notice, and breach plan published in `docs/`.
- [ ] Demo script: 8 minutes, one role switch, one case cleared, one replay.
- [ ] Keep `index.html` as the no-server fallback for the defence room.

**Done when:** the panel sees a working system, the privacy paper trail, and a test result page.

---

## 8. Order of work and time

| Weeks | Phase | Output |
| --- | --- | --- |
| 1–2 | 0 | Requirements, data inventory, ADRs |
| 3–4 | 1 | Running app, sign-in, CI |
| 5 | 2 | Users and roles |
| 6–7 | 3 | Courses, assignments, submissions |
| 8–9 | 4 | Writing workspace and signal |
| 10–11 | 5 | Review workflow |
| 12–14 | 6 | Sessions and replay |
| 15–16 | 7 | Reports, settings, retention |
| 17–18 | 8 | Hardening and tests |
| 19–20 | 9 | Pilot and defence |

Two people can run two phases in parallel only when the second one is read-only (for example Phase 7 reports while Phase 8 tests run). Otherwise work in series. A half-finished phase costs more than a late phase. The cut list and the buffer rule are in §10.4.

---

## 9. Things to consider

**The signal is the risky part, not the code.** A grade dispute can end up in front of a dean. Keep the reason list, the rule version, and the human decision. Never show a percentage as "likelihood of cheating". The band is a review hint, not a verdict.

**Do not build proctoring.** Webcam checks, screen capture, and lockdown browsers are what make these systems legally and ethically hard. The prototype already refuses them. Keep that and say why.

**The coding runner is simulated.** Do not claim execution. If you must run code in Phase 5 or later, use an isolated service (for example a container sandbox or a hosted judge). Never run student code on the app server. If time is short, keep the simulation and label it.

**The web view runs student HTML and JavaScript.** It is small code execution, not a screenshot. Keep it in a frame with a strict sandbox and a second origin. See §10.1.

**Replay is an event log, not video.** Storing video needs much more space, consent, and review. Snapshots plus notes are smaller, easier to check, and enough for teaching.

**Time zones and dates.** Store UTC, show `Asia/Manila`. Deadline bugs are the most common support ticket in school systems.

**Free tier traps.** Supabase pauses after a week idle. Render's free database dies after 30 days. Test on the plan you will defend on, and move to paid before real data.

**Consent must be real.** A checkbox that is pre-ticked is not consent. A student who says no must still finish the course. Keep the opt-out path short and visible.

**Data residency and vendors.** Check where the database and bucket store data. Keep the DPA or data processing agreement on file. If the school has no DPO, ask the registrar or the IT office who signs.

**Backups.** A daily dump to a second place, and one restore test. A backup you never restored is a guess.

**Accessibility is a requirement, not polish.** WCAG 2.2 AA. Students with screen readers and keyboard-only users must finish a submission.

**Two-person risk.** One shared branch is slow; long branches are worse. Small pull requests, one review each, CI green before merge.

**Scope creep.** The prototype has 17 pages. The real system does not need all of them in Capstone 1. Cut reports and integrations first, if time runs short.

**Demo safety.** Keep the demo account data fictional. Never copy real student work into the repo, a screenshot, or the defence slides.

---

## 10. Risk controls

Four risks decide whether this project ships. Each one gets a control, an artifact in the repo, an owner, and a check that runs without asking anyone.

| # | Risk | Control | Artifact | Check |
| --- | --- | --- | --- | --- |
| R1 | Real code execution harms the host or the school | Never execute on the app server. Simulated runner by default. A rented microVM only if a real runner is required. Student HTML runs only in a sandboxed frame on a second origin | `docs/adr/0009-code-execution.md` | Abuse test in Phase 8 |
| R2 | One wrong query shows another student's work | One access matrix, generated deny tests, scoped query helpers | `docs/access-matrix.yaml`, `tests/authz/` | CI job on every push |
| R3 | No privacy approval, so no real data | PIA pack started in Week 1, signed before the pilot | `docs/privacy/` | Signed page in the pack |
| R4 | The calendar runs out | Fixed dates, variable scope, a written cut list | `docs/scope.md` | Weekly burn check |

### 10.1 R1 — Real code execution

**Default: keep the simulated runner.** It is honest, it costs nothing, and it cannot hurt anyone. Say "simulated" on the screen, in the report, and at the defence.

If a real runner is a graded requirement, do not build it. Rent it.

| Option | What it is | Cost and limits | Fit for this project |
| --- | --- | --- | --- |
| **Vercel Sandbox** | One Firecracker microVM per run, in the same account as the app | Hobby: 5 CPU-hours and 420 GB-hours a month, 5,000 creations, 10 at once, 4 vCPU, 45 min max session, 5 min default timeout | **Best fit.** Same vendor, no server to run, real isolation |
| Judge0 CE, self-hosted | `isolate` in privileged Docker, plus API, workers, Postgres, Redis | Free, but four services and a cgroup v1 host | Too heavy for two people |
| Piston, self-hosted | `isolate` in one privileged container, MIT licence | Free, one container, needs cgroup v2 | OK only if the school insists on self-hosting |
| Hosted judge API | Someone else runs the code | Free tiers, then about €27 a month | Fine, but one more vendor to vet |

Rules if you turn it on:

1. One sandbox per run. Never reuse a sandbox between students.
2. Network `deny-all` unless the exercise needs a package. Then allow only the package host.
3. No secrets inside the sandbox. No database URL, no bucket key, no session cookie.
4. Limits: 5 s wall clock, 128 MB memory, 1 vCPU, 1 process. Kill on timeout.
5. Queue and rate limit: one run per student per 10 s, 20 per hour.
6. Store the output text only. Never store the sandbox filesystem.
7. Label the result "real run". Keep the simulated runner as the fallback when the quota is gone.
8. Audit every run: who, when, language, exit code, duration.
9. Test abuse in Phase 8: infinite loop, fork bomb, huge output, network call, write outside the work folder.
10. When the quota runs out, the feature must fall back to the simulated runner. It must not show an error.

Quota maths: a 5-second run on 1 vCPU is about 0.0014 CPU-hours. Five CPU-hours is about 3,500 runs a month. Enough for one class, not for the whole school. Say that in the report.

**The web view is a second execution surface.** It shows a page, so the browser runs the student's HTML, CSS, and JavaScript. It needs no server and no microVM. It also needs its own controls, because a frame on the app origin can reach the app session.

Keep the prototype's shape and add the server rules:

1. Put the frame on a second origin, for example `preview.example.edu`. Never on the app origin. If both share an origin, a frame with `allow-same-origin` can read the session cookie.
2. Set `sandbox="allow-scripts allow-forms allow-modals"`. Do not add `allow-same-origin`, `allow-top-navigation`, or `allow-popups`.
3. Send a strict CSP with the page: `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors https://app.example.edu`. The prototype uses this exact policy in a `meta` tag.
4. Keep the app's own CSP tight: `frame-src https://preview.example.edu`, and `X-Frame-Options: DENY` on every app page.
5. Serve the preview page through a `lab` route that checks course access first. A missing project or a wrong course returns 404.
6. Never put student HTML into the app template with `dangerouslySetInnerHTML` or a raw string. The frame is the only place for it.
7. No network from the frame. If an exercise needs an image, use a data URL. A fetched image is a request to another server, and it can leak the student's IP.
8. Rebuild the page on run, on file change, on the refresh button, and 700 ms after the last edit. Use a short timer, not a keystroke rebuild.
9. Label the frame "Sandboxed". The note under it says what it blocks: no network, no cookies, no access to the app.
10. Log one `audit_events` row when a project is run or previewed. Do not log the file contents.

A frame is not as strong as a microVM. A browser bug can still escape a sandbox. That risk is small and accepted for a page preview; keep the frame patched, and do not promise more than it gives.

### 10.2 R2 — Permission mistakes

One unscoped query is enough to leak an essay. The fix is not care. The fix is a matrix and generated tests.

**Step 1: write the matrix as data.** One row per route, actor, and expected result. Keep it in the repo, not in a spreadsheet.

```yaml
# docs/access-matrix.yaml (excerpt)
- route: /api/submissions/{id}
  method: GET
  actor: student_b
  owner: student_a
  expect: 404
- route: /api/submissions/{id}/events
  method: POST
  actor: student_b
  owner: student_a
  expect: 404
- route: /integrity
  method: GET
  actor: student_a
  expect: 403
```

**Step 2: generate one test per row.** The test reads the YAML, signs in as the actor, calls the route with the owner's id, and asserts the status. Adding a row adds a test. No new test code per feature.

**Step 3: force every route to have a row.** A test walks the route files and fails when one is missing from the matrix. This is what stops the leak that appears in Week 14.

**Step 4: one scoped helper per record type.** No page calls `findUnique({ where: { id } })` directly.

```ts
// src/server/access.ts
export async function submissionFor(user: User, id: string) {
  return prisma.submission.findFirst({
    where: { id, ...submissionScope(user) }, // student: own rows, instructor: own courses
  }); // null when not allowed
}
```

Rules that follow from OWASP guidance:

- Return **404** when the actor may not know the record exists. Return **403** only for "this area is not for your role".
- Test read, update, delete, export, download, and every id that appears in a body or a query string.
- Test the boring routes too: CSV export, replay JSON, attachment download, search.
- Test a deactivated user with a live session, and a signed-out user.

Minimum deny suite (12 cells):

| # | Actor | Action | Expected |
| --- | --- | --- | --- |
| 1 | Student A | Read own submission | 200 |
| 2 | Student A | Read student B's submission | 404 |
| 3 | Student A | Post an event to B's submission | 404 |
| 4 | Student A | Open the instructor review page | 403 |
| 5 | Instructor | Read own course submissions | 200 |
| 6 | Instructor | Read another instructor's course | 404 |
| 7 | Instructor | Change a case in another course | 404 |
| 8 | Student | Change a case status | 403 |
| 9 | Administrator | Read an essay body | 403 (counts only, by design) |
| 10 | IT staff | Read an essay body | 403 |
| 11 | Signed out | Open any protected route | Redirect to sign-in |
| 12 | Deactivated user | Use a live session | 401 and sign-out |

### 10.3 R3 — Privacy approval

The school owns the data. You prepare the pack. The DPO signs it. No signature means no real student data.

Six documents in `docs/privacy/`:

1. **Data inventory.** One row per data type: what it is, an example, why you collect it, the lawful basis, who may read it, where it is stored, how long you keep it, how you delete it.
2. **Privacy impact assessment (PIA).** The NPC requires a PIA before a new system processes personal data. The 2026 circular asks for the scope, the data flows, the risks, and the controls. The NPC form covers usage, retention, and disclosure. Use those headings.
3. **Privacy notice.** Student-facing, plain language. What is recorded, what is not, why, for how long, and how to ask a question.
4. **Consent form** for the optional parts (analytics, email digest). The NPC consent circular says the form must state that consent is the lawful basis, and it is separate from the notice. Refusal must be easy and must not affect the grade.
5. **Retention schedule and purge evidence.** Days per data type, plus the log line from each purge run.
6. **Vendor list and breach plan.** Host, database, storage, email, with a data processing agreement each. Breach plan: notify the NPC and affected people within 72 hours, full report within 5 days.

Timeline that fits the phases:

| Week | Action |
| --- | --- |
| 1 | Draft the inventory and the PIA outline. Use the prototype's screens as the data-flow picture |
| 2 | Send both to the DPO. Ask one question: may we pilot with one class? |
| 3 | Revise with their comments. Add the consent form and the notice |
| 4 | Get the signature. File it in `docs/privacy/APPROVAL.md` |
| 6 | If there is still no answer, run the pilot with fictional data and write that down |

Notes:

- A capstone pilot is small, but the school may already be registered with the NPC. Ask, do not assume.
- If the school has no DPO, the registrar or the IT head signs as the accountable person.
- The PIA belongs to the school. You write the draft and hand it over.
- Never put real student work in the repo, a screenshot, or the defence slides.

### 10.4 R4 — Time

Fixed dates. Variable scope. Write the cut list before you need it.

Cut in this order when a phase overruns:

| Order | Cut | Why it is safe |
| --- | --- | --- |
| 1 | Integrations page | Nobody grades it |
| 2 | Institution-wide reports | Instructor reports carry the demo |
| 3 | Email notifications | The in-app list is enough |
| 4 | Real code execution | The simulated runner is honest |
| 5 | Extra CSV exports | Keep one |
| 6 | IT staff pages | Merge into the admin view |
| 7 | Global search | Nice, not needed |

Never cut: sign-in, permissions, the advisory-only rule, the audit log, the privacy pack, the replay player. The player is the demo.

Rules that keep the calendar honest:

1. Keep 20 % of every phase empty. That is the buffer, not spare time.
2. If a phase overruns by 3 days, cut from the list. Do not borrow from the next phase.
3. Build one thin slice end to end before any polish: sign in, open a course, submit, instructor sees it.
4. Friday demo with working software only. Slides come in Phase 9.
5. One page of notes per week: what shipped, what slipped, what you cut.

## 11. Decisions to record (ADR list)

Write one short page per item in `docs/adr/`.

1. Next.js App Router over Laravel or Django.
2. Supabase Auth over a custom login table.
3. Prisma over raw SQL or Drizzle.
4. Private R2 bucket with pre-signed URLs over public files.
5. Signal rules as pure functions with a stored rule version.
6. Advisory-only policy with a human decision.
7. Retention days per data type.
8. Free-tier host for the pilot, paid host before real data.
9. Code execution: simulated runner, or a rented microVM. Never on the app server.
10. Access matrix as a data file, with generated deny tests.
11. Privacy pack owned by the school, signed before the pilot.

---

## 12. Sources

- Next.js releases and support: https://endoflife.date/nextjs · https://nextjs.org/blog/next-16
- Node.js release schedule: https://nodejs.org/en/about/previous-releases
- PostgreSQL versions: https://www.postgresql.org/support/versioning
- Next.js testing guides: https://nextjs.org/docs/app/guides/testing/playwright · https://nextjs.org/docs/app/guides/testing/vitest
- Prisma release status: https://www.prisma.io/docs/orm/release-status
- OWASP authorisation: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP session management: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- S3 pre-signed URLs: https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html
- R2 pre-signed URLs: https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- RA 10173 text: https://privacy.gov.ph/data-privacy-act
- NPC education sector advisory: https://privacy.gov.ph/wp-content/uploads/2023/05/DP-Council-Education-Sector-Advisory-No.-2020-1.pdf
- NPC breach reporting: https://privacy.gov.ph/exercising-breach-reporting-procedures
- NPC advisory on school records (2025-017): https://privacy.gov.ph/wp-content/uploads/2026/01/NPC-Advisory-Opinion-No.-2025-017_Redactedv2.pdf
- Vercel limits: https://vercel.com/docs/limits · Neon free plan: https://neon.com/faqs/free-plan-limits-and-quotas
- Supabase pricing: https://supabase.com/pricing · Render free services: https://render.com/docs/free
- Vercel Sandbox (microVM isolation, limits): https://vercel.com/docs/sandbox · https://vercel.com/docs/sandbox/pricing
- Judge0 and Piston compared: https://onlinecompiler.io/piston-vs-judge0
- OWASP authorization regression testing: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Regression_Testing_Cheat_Sheet.html
- OWASP authorization testing automation: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Testing_Automation_Cheat_Sheet.html
- OWASP IDOR prevention: https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html
- NPC PIA guidelines (Circular 2026-01): https://privacy.gov.ph/wp-content/uploads/2026/11/24-Nov-2026-Circular-Updated-Guidelines-on-the-Conduct-of-PIA-newspaper-pub.pdf
- NPC consent guidelines (Circular 2023-04): https://privacy.gov.ph/wp-content/uploads/2023/11/NPC-Circular-No.-2023-04_Guidelines-on-Consent_07Nov2023.pdf
- NPC PIA form: https://privacy.gov.ph/wp-content/uploads/2022/01/NPC_PIA_0618.pdf

---

*This is a plan, not legal advice. Before real student data goes in, get the school's data protection officer to approve the data inventory.*
