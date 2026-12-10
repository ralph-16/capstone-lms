# SETUP-2.md — Provenance on Python and Django

This is the same system as SETUP-1.md, built on Python instead of TypeScript.
Same features, same rules, same phases. Only the server changes.

Read SETUP-1.md first. It explains the system, the roles, the data inventory, and the privacy rules.
This file repeats only what Django changes.

Checked: December 2026.

---

## 0. Read this before you commit

Your team said two things:

1. JavaScript and TypeScript are your strongest languages.
2. Your adviser does not require Python.

With those answers, **SETUP-1 (Next.js + TypeScript) is the lower-risk choice.**
A switch to Django is not a small edit. For a JS-first team it costs about **2 to 4 extra weeks**:
new framework, new template language, new test tools, new deploy, new debugging habits.
That is a whole phase of your calendar.

Use this file when one of these becomes true:

- The adviser or the school asks for Python.
- Your school hosts Python and will not host Node.
- You want Django admin to do user and role management for free (this is the strongest reason).
- The team changes and the new member is a Python developer.

Decide in Phase 0. Do not decide in Week 8.

**Also true:** about 60 % of the work is browser code that does not care about the server.
The writing editor, the code stage, the replay player, the timeline, and the subtitles are all plain
JavaScript in both plans. Your JS skill transfers. Only the server half changes.

---

## 1. What actually changes

| Part | SETUP-1 (Next.js) | SETUP-2 (Django) |
| --- | --- | --- |
| Server language | TypeScript | Python 3.15 |
| Rendering | React Server Components | Django templates, server-rendered HTML |
| Small interactions | React state | HTMX + a little vanilla JS |
| Big interactions | React components | The prototype's vanilla JS, moved almost as-is |
| Database access | Prisma | Django ORM |
| Migrations | Prisma Migrate | `manage.py makemigrations` / `migrate` |
| Auth | Supabase Auth | `django.contrib.auth` with a custom user model |
| User and role admin | Build it yourself | Django admin, with limits |
| Validation | Zod | Django forms and model fields |
| Tests | Vitest + Playwright | pytest-django + Playwright for Python |
| Deploy | Vercel | Fly.io or Render, one container |
| Types across the stack | Yes, one language | No, Python and JS are separate |
| Free user admin | No | Yes |

The last two rows are the whole trade: you lose one language, you gain a working admin.

---

## 2. Stack

| Layer | Choice | Version (Dec 2026) | Note |
| --- | --- | --- | --- |
| Language | Python | 3.15.2 | Django 6.1 supports 3.12 to 3.15. |
| Framework | Django | 6.1.x | Current line. 5.2 LTS is an option if you want support until April 2028. |
| Database | PostgreSQL | 19.x (18.x if the host lags) | Same schema as SETUP-1. |
| DB driver | psycopg | 3.x | Use `psycopg[binary]`. |
| Interactivity | HTMX | 2.x | For partial page updates without a JS framework. |
| Big UI pieces | Vanilla JS modules in `static/js/` | — | The player and the editor come from the prototype. |
| Styling | The prototype's CSS custom properties | — | Copy the `<style>` tokens into `static/css/`. |
| Files | `django-storages` + `boto3` to Cloudflare R2 | current | Private bucket, pre-signed URLs. |
| Static files | WhiteNoise | current | No separate CDN needed. |
| Server | Gunicorn + Uvicorn worker | current | One process type for both sync and async views. |
| Tests | pytest, pytest-django, Playwright for Python, axe | current | Same test goals as SETUP-1. |
| Lint and format | Ruff (lint and format) | current | One tool, fast. |
| Types | mypy + django-stubs (optional) | current | Worth it if you like type checks. |
| Errors | Sentry SDK for Python | current | Scrub personal data before sending. |
| Email | Django SMTP backend via Resend | current | Optional, off by default. |
| Background work | `manage.py` command + system cron | — | No Celery, no Redis. Retention purge only needs a daily run. |
| Host | Fly.io or Render, one Docker image | — | Plus managed Postgres. |

Do not add: Celery, Redis, Channels, DRF, a separate React app, Kubernetes.
Each one is another service to keep alive during the defence.

DRF is not needed because the server renders HTML. The only JSON endpoints are the replay player
and the editor autosave. A plain Django view that returns `JsonResponse` is enough.

---

## 3. Architecture

```
Browser
   |  HTTPS, session cookie
   v
Django (Gunicorn in one container)
   |-- Views: read with request.user, scoped querysets
   |-- Forms: validate every write
   |-- JSON views: replay payload, autosave, upload URL
   |-- Admin: users, roles, terms, courses. Never essay text.
   |
   +--> PostgreSQL        all records, audit, consents
   +--> R2 private bucket attachments
   +--> cron (daily)      retention purge, digest
```

Rules, same as SETUP-1:

1. The browser never touches the database.
2. Every view starts with `login_required`, then a role check, then a scope check on the queryset.
3. Deny by default.
4. The audit table is append-only. No `update`, no `delete` from app code.
5. Student drafts and personal copies never appear in the admin, reports, or search.

---

## 4. Data model in Django

Same tables as SETUP-1 §4. Django gives you `id`, `created_at`, and `updated_at` for free if you write
a small base model.

Apps:

| App | Models |
| --- | --- |
| `accounts` | User (custom), Consent, Term |
| `teaching` | Course, Enrollment, Announcement, Assignment |
| `writing` | Submission, SubmissionEvent, SignalScore, Draft |
| `review` | ReviewCase, CaseEvent, Explanation |
| `replay` | Recording, Checkpoint, ReplayProgress, PersonalCopy |
| `lab` | Project, ProjectFile (the coding lab; the web view builds a page from these rows) |
| `governance` | AuditEvent, RetentionPolicy, Notification, Integration |

Start with a custom user model. Doing it later is painful.

```python
# apps/accounts/models.py
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "administrator", "Administrator"
        INSTRUCTOR = "instructor", "Instructor"
        STUDENT = "student", "Student"
        IT = "it_staff", "IT Staff"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    department = models.CharField(max_length=120, blank=True)
    last_seen_at = models.DateTimeField(null=True, blank=True)
```

```python
# apps/writing/models.py
class SubmissionEvent(models.Model):
    class Type(models.TextChoices):
        OPEN = "open", "Draft opened"
        SAVE = "save", "Draft saved"
        REVISE = "revise", "Revision saved"
        PASTE = "paste", "Large insertion"
        SUBMIT = "submit", "Submitted"

    submission = models.ForeignKey(Submission, on_delete=models.RESTRICT, related_name="events")
    type = models.CharField(max_length=10, choices=Type.choices)
    chars = models.PositiveIntegerField(null=True, blank=True)
    at = models.DateTimeField()
    meta = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["at"]
        indexes = [models.Index(fields=["submission", "at"])]
```

Rules that carry over:

- `chars`, never clipboard text.
- Store `reasons` and `rule_version` on `SignalScore`.
- `starts_at_seconds` on every `Checkpoint`, so step lengths are free.
- `timestamptz` (Django `DateTimeField` with `USE_TZ = True`). Show `Asia/Manila`.
- `on_delete=RESTRICT` for anything that carries evidence.

---

## 5. Auth and permissions

This is where Django saves the most time.

**What you get free:** password hashing (Argon2), login and logout views, session cookies,
password reset, CSRF protection, permission checks, and a working admin.

**What you must still write:**

```python
# apps/accounts/permissions.py
from functools import wraps
from django.core.exceptions import PermissionDenied


def role_required(*roles):
    def outer(view):
        @wraps(view)
        def inner(request, *args, **kwargs):
            if request.user.role not in roles:
                raise PermissionDenied
            return view(request, *args, **kwargs)
        return inner
    return outer
```

And scope every queryset:

```python
def visible_courses(user):
    if user.role == User.Role.INSTRUCTOR:
        return Course.objects.filter(instructor=user)
    if user.role == User.Role.STUDENT:
        return Course.objects.filter(enrollments__student=user)
    return Course.objects.all()  # administrator and IT, read-only
```

Test three cases for every screen: own record, another student's record, another instructor's course.
The middle one must be a 403 or a 404.

**Django admin is the biggest privacy risk in this plan.** By default it shows every model to every
staff user. Therefore:

- `is_staff` only for the Administrator and IT demo accounts.
- Register only `User`, `Term`, `Course`, `Enrollment`, `Assignment`, `RetentionPolicy`.
- Never register `Submission`, `SubmissionEvent`, `SignalScore`, `Explanation`, or `PersonalCopy`.
- Log admin changes with `LogEntry`, and also write your own `AuditEvent` for role changes.

Settings to set from day one:

```python
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 31536000
X_FRAME_OPTIONS = "DENY"
USE_TZ = True
TIME_ZONE = "Asia/Manila"
```

Run `python manage.py check --deploy` in CI. It catches most of these.

---

## 6. Local setup

### Prerequisites

- Python 3.15, `uv` (fast installer) or `pip`
- Docker (local Postgres) or a managed Postgres URL
- Node.js 26 only for Playwright and for the browser tests (`npx playwright` is optional here)

### Commands

```bash
git clone https://github.com/ralph-16/capstone-lms.git
cd capstone-lms
mkdir -p server && cd server

python3.15 -m venv .venv
source .venv/bin/activate
pip install "django==6.1.*" "psycopg[binary]" django-storages boto3 whitenoise \
            gunicorn "uvicorn[standard]" python-dotenv dj-database-url sentry-sdk
pip install -D pytest pytest-django pytest-playwright ruff mypy django-stubs

django-admin startproject config .
python manage.py startapp accounts apps/accounts   # repeat per app
# ... write models, then:
python manage.py makemigrations
python manage.py migrate
python manage.py loaddata demo_seed.json           # fictional data only
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000

ruff check . && ruff format --check . && mypy . && pytest && python manage.py check --deploy
```

### Repo layout

```
capstone-lms/
  index.html                  # prototype, untouched
  docs/                       # SETUP-1.md, SETUP-2.md, ADRs, privacy notes
  server/
    manage.py
    config/
      settings/base.py  dev.py  prod.py
      urls.py  wsgi.py  asgi.py
    apps/
      accounts/ teaching/ writing/ review/ replay/ governance/
    templates/                # base.html, per app
    static/css/tokens.css     # from the prototype
    static/js/player.js       # from the prototype
    static/js/editor.js
    tests/unit/  tests/e2e/
    Dockerfile  fly.toml
  .github/workflows/ci.yml
```

### Environment variables

Same names as SETUP-1, plus:

| Name | What it is |
| --- | --- |
| `DJANGO_SECRET_KEY` | 50+ random characters, server only |
| `DJANGO_DEBUG` | `False` everywhere except your laptop |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames |
| `DATABASE_URL` | `postgres://...` |
| `R2_*` | Same as SETUP-1 |
| `SENTRY_DSN` | Errors |

Never commit `.env`. Add `.env.example`.

### Deploy

One Dockerfile, one container:

```dockerfile
FROM python:3.15-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python manage.py collectstatic --noinput
CMD ["gunicorn", "config.wsgi", "--bind", "0.0.0.0:8000", "--workers", "2"]
```

Fly.io and Render both accept this. Run migrations as a release command, not on boot of every worker.
Set the retention purge as a scheduled job:

```
python manage.py purge_expired --dry-run   # in the first month, always dry first
python manage.py purge_expired
```

---

## 7. Port map: prototype to Django

| Prototype piece | Django home |
| --- | --- |
| `loginView`, `signIn` | `accounts` login view + Django auth |
| `overviewView` per role | `accounts` dashboard view, role switch in the template |
| `coursesView`, `assignmentsView` | `teaching` list and detail views |
| `writingView`, `recordPasteDemo`, `saveDraft` | `writing` editor page + `POST /api/events` |
| `computeSignal` | `apps/writing/signal.py`, pure functions, same tests |
| `integrityView`, `caseModal`, `decideCase` | `review` list, detail, and two POST views |
| `sessionsView`, `checkpointModal` | `replay` recording views |
| `replayPlayerMarkup`, `replayPaint`, `tickReplay` | `static/js/player.js`, fed by `GET /api/replay/<id>` |
| `webPreviewDoc`, `refreshWebPreview`, `schedulePreviewRefresh` | `lab` app: `GET /preview/<project_id>/` on the preview host, plus a small `static/js/preview.js` for the 700 ms refresh |
| `reportsView`, `exportCSV` | `reports` views + `StreamingHttpResponse` for CSV |
| `auditView` | `governance` read-only table with filters |
| `settingsView`, `securityView` | `governance` forms for retention and consent |
| `usersView` | `accounts` user list, or Django admin for the first build |

The replay player is the largest single port. It is already framework-free JavaScript with an ID-based
paint function. Move it to `static/js/player.js`, change `S.*` reads to `fetch('/api/replay/<id>')` once,
and keep the rest. Do not rewrite it in a framework.

---

## 8. Phases

Same nine phases and the same "done when" tests as SETUP-1 §7. This table adds the Django work and the
extra time for a JS-first team.

| Phase | Extra Django work | Extra weeks |
| --- | --- | --- |
| 0 Requirements | None. Add one ADR: "Django over Next.js, because..." | 0 |
| 1 Foundations | Project layout, settings split, Docker, CI, admin lock-down | +1 |
| 2 Roles and users | Django admin plus a scoped user list. Much less work than SETUP-1 | −1 |
| 3 Courses and submissions | Models, forms, template inheritance, HTMX filters | +0.5 |
| 4 Writing workspace | Editor JS + JSON endpoint, CSRF token in fetch, signal tests in pytest | +0.5 |
| 5 Review workflow | Forms, POST-redirect-GET, case history, admin stays out | 0 |
| 6 Sessions and replay | Player port, JSON view, coding lab with the web preview host, progress and copy endpoints | +1 |
| 7 Reports and retention | CSV response, management command, cron on the host | 0 |
| 8 Hardening | `check --deploy`, permissions matrix tests, axe with Playwright | +0.5 |
| 9 Pilot and defence | Second deploy target to test, restore drill | 0 |

Net: about **+2.5 weeks**, and that assumes the team learns Django templates and HTMX quickly.
Phase 6 costs more now, because the coding lab needs its own preview host. If nobody has used Django
before, plan **+3.5 to +5 weeks**.

Things that will cost you a day each if you do not plan for them:

- Forgetting `USE_TZ` and showing dates eight hours off.
- Missing `{% csrf_token %}` on a fetch POST, then debugging a 403.
- Using `request.GET` filters without scoping the queryset, and leaking another course's rows.
- Registering a sensitive model in admin "just to check data", then leaving it in production.
- N+1 queries on the instructor review list. Use `select_related` and `prefetch_related` from the start.
- Saving uploads to local disk, then losing them when the container restarts.

---

## 9. Risk controls on Django

SETUP-1 §10 explains the four risks and the general controls. This section gives the Django version of each one.

| # | Risk | Django control | Artifact |
| --- | --- | --- | --- |
| R1 | Real code execution | Rented microVM only. Never `subprocess` on the app host | `docs/adr/0009-code-execution.md` |
| R2 | Permission mistakes | Scoped selectors, `get_object_or_404` on the scoped set, pytest matrix | `apps/*/selectors.py`, `tests/authz/` |
| R3 | Privacy approval | Same six-document pack. Keep essays out of admin | `docs/privacy/` |
| R4 | Time | Same cut list, plus the +2 week Django cost | `docs/scope.md` |

### 9.1 R1 — Code execution

Same decision as SETUP-1: keep the simulated runner unless a real runner is graded.

If you need one, the options work from Python too:

- **Vercel Sandbox** has a Python SDK. Same Hobby limits: 5 CPU-hours a month, 45 min max session, 4 vCPU.
- **Piston** is a single container with an HTTP API. Call it with `httpx`.
- **Judge0** needs four services. Too heavy here.

Rules that matter more in Django, because the app server is one process:

1. Never call `subprocess`, `exec`, or `eval` on student code in a view. Not even "just for Python".
2. Call the sandbox over HTTP with a short timeout. Treat a timeout as a failed run, not a crash.
3. Rate limit the run view with `django-ratelimit` or a simple cache counter. One run per student per 10 s.
4. Keep the sandbox credentials in the server environment only. Never in a template.
5. Audit every run: `AuditEvent(action="Ran code", record=project.name, status=exit_code)`.
6. Fall back to the simulated runner when the quota is gone. The student must still see output.

The coding lab's web view runs student HTML and JavaScript in the browser. Django can host it, but the
rules change from the prototype, because the app has a real session cookie now:

1. Serve the preview page from a second host, `preview.<domain>`. The view reads `ProjectFile` rows, joins
   them into one document, and returns it with `Content-Type: text/html; charset=utf-8`.
2. Send a strict CSP header on that response. Do not rely on a `meta` tag only. The policy is in
   SETUP-1 §10.1, rule 3.
3. Embed it with `sandbox="allow-scripts allow-forms allow-modals"`. No `allow-same-origin`. Add
   `frame-ancestors` to the CSP, so only the app host can embed it.
4. Keep `X_FRAME_OPTIONS = "DENY"` and Django's `SecurityMiddleware` headers on the app host. Add
   `frame-src https://preview.<domain>` to the app CSP.
5. Scope the view with a selector: the student must own the project, or the instructor must own the course.
   Anything else is `get_object_or_404` on the scoped queryset.
6. Never render student files in a Django template. No `|safe`. The preview view returns the built page
   itself. Nothing else goes in that response, and no cookie is set for the preview host.
7. Test it in Phase 8 with the same four abuse cases as SETUP-1: `fetch`, `top.location`, `window.open`, loop.

### 9.2 R2 — Permission mistakes

Django gives you one good habit and one bad one. The good one: querysets. The bad one: `Model.objects.get(pk=...)`.

Use a selector per record type, and never query the model directly in a view:

```python
# apps/writing/selectors.py
def visible_submissions(user):
    qs = Submission.objects.all()
    if user.role == User.Role.STUDENT:
        return qs.filter(student=user)
    if user.role == User.Role.INSTRUCTOR:
        return qs.filter(assignment__course__instructor=user)
    return qs.none()  # administrator and IT: counts only, never essay text
```

```python
# apps/writing/views.py
def submission_detail(request, pk):
    submission = get_object_or_404(visible_submissions(request.user), pk=pk)
    ...
```

`get_object_or_404` on the scoped set gives the right answer for free: 404 when the row is not yours, 404 when it does not exist. The two cases look the same to the caller, which is what you want.

Generate the tests from the same matrix file as SETUP-1 §10.2:

```python
# tests/authz/test_matrix.py
import pytest
from tests.matrix import load_matrix

@pytest.mark.django_db
@pytest.mark.parametrize("cell", load_matrix(), ids=lambda c: f"{c['actor']}-{c['method']}-{c['route']}")
def test_access_matrix(client, cell, seeded_users):
    client.force_login(seeded_users[cell["actor"]])
    response = client.open(cell["url"], method=cell["method"], data=cell.get("data"))
    assert response.status_code == cell["expect"]
```

Add three Django-only tests:

```python
def test_sensitive_models_are_not_in_admin():
    for model in (Submission, SubmissionEvent, SignalScore, Explanation, PersonalCopy):
        assert model not in admin.site._registry

def test_admin_requires_staff(client, seeded_users):
    client.force_login(seeded_users["student_a"])
    assert client.get("/admin/").status_code in (302, 403)

def test_review_list_has_no_n_plus_one(django_assert_num_queries, client, seeded_users):
    client.force_login(seeded_users["instructor_own"])
    with django_assert_num_queries(6):  # adjust once, then keep it fixed
        client.get("/integrity/")
```

Also run `python manage.py check --deploy` in CI. It catches the cookie and HTTPS settings that are easy to forget.

### 9.3 R3 — Privacy approval

The pack is the same six documents as SETUP-1 §10.3. Django adds two traps:

1. **Admin history.** `LogEntry` stores a text copy of the object. If a submission is ever in admin, its text lands in the log table. Keep essays out of admin, and check `LogEntry` in the retention purge.
2. **Error pages.** `DEBUG = True` shows settings and SQL. It must be `False` on any host that holds real data, and `ALLOWED_HOSTS` must be set.

Everything else is the same: inventory, PIA, notice, consent form, retention schedule, vendor list, breach plan. The DPO signs before real data goes in.

### 9.4 R4 — Time

The cut list is the same as SETUP-1 §10.4. Two Django-specific notes:

- The +2 weeks is already inside the phase table in §8. Do not spend it twice.
- Django admin saves about a week in Phase 2. Spend that week on the access matrix, not on new features.

Add these tasks to the phase list:

- [ ] Phase 0: draft the privacy pack, write the first 12 matrix rows, record the code-execution ADR.
- [ ] Phase 1: add `selectors.py` for every model, the pytest matrix harness, and the admin registry test.
- [ ] Phase 2: prove the admin lock-down with a test before adding any user screen.
- [ ] Phase 8: run the full matrix, the `check --deploy` gate, and the sandbox abuse test.

## 10. Which file do we build?

For your team, on today's answers: **build SETUP-1.**
Keep this file as the fallback. Keep both files in `docs/` so the decision is visible at the defence.

If you pick Django, pick it for a reason you can say out loud, for example:

> "The school's server hosts Python, and Django admin gave us user and role management in week two,
> so we spent our time on the integrity workflow instead."

That is a real engineering reason. "We wanted something different" is not.

Either way, these do not change:

- One application, one database, one private bucket.
- Advisory-only signals with a human decision.
- The same privacy rules, retention days, and audit trail.
- The prototype stays as the no-server fallback for the defence room.

---

## 11. Sources

- Django release and support table: https://www.djangoproject.com/download/
- Django 6.1 on PyPI: https://pypi.org/project/django
- Python 3.15 releases: https://www.python.org/doc/versions
- Django deployment checklist: https://docs.djangoproject.com/en/stable/howto/deployment/checklist/
- pydantic (not needed here, but current): https://pypi.org/project/pydantic
- Sandbox limits for real code runs: https://gvisor.dev/docs · https://docs.docker.com/ai/sandboxes/security/isolation/
- The rest of the sources are in SETUP-1.md §12.
- Vercel Sandbox limits: https://vercel.com/docs/sandbox/pricing
- OWASP authorization regression testing: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Regression_Testing_Cheat_Sheet.html
- OWASP IDOR prevention: https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html
- NPC PIA guidelines (Circular 2026-01): https://privacy.gov.ph/wp-content/uploads/2026/11/24-Nov-2026-Circular-Updated-Guidelines-on-the-Conduct-of-PIA-newspaper-pub.pdf
- NPC consent guidelines (Circular 2023-04): https://privacy.gov.ph/wp-content/uploads/2023/11/NPC-Circular-No.-2023-04_Guidelines-on-Consent_07Nov2023.pdf
