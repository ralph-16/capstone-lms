"use client";

import Link from "next/link";
import { Icon } from "@/lib/icons";
import { addAudit, confirmDialog, exportAuditCSV, openModal, persist, resetDemo, setFilter, clearFilters, toggleUser, toast, useDemo, setRetention, setConsent } from "@/lib/store";
import { INSTITUTION, TERM_LABEL } from "@/lib/seed";
import { computeSignal, d, fmtDate, fmtDateShort, fmtDT, fmtTime, myCourses, nameOf, plural, reviewLabel } from "@/lib/utils";
import { BarChart, CategoryChip, EmptyState, Kpi, LineChart, PageHead, PersonCell, ProgressBar, ReviewChip, RoleChip, SampleTag } from "@/components/blocks";
import type { DemoState } from "@/lib/types";

export function UsersView({ isIT }: { isIT: boolean }) {
  const { S, UI } = useDemo();
  const f = UI.filters;
  const q = (f.q || "").toLowerCase();
  const list = S.users.filter((u) => {
    if (q && !(u.name + " " + u.email + " " + u.dept).toLowerCase().includes(q)) return false;
    if (f.role && u.role !== f.role) return false;
    if (f.status && u.status !== f.status) return false;
    return true;
  });
  return (
    <>
      <PageHead
        title={isIT ? "Users & access" : "Users & roles"}
        lede={isIT ? "Directory, account status, and role assignment for the demo environment." : "Add people, change roles, and manage account status. Every change is recorded in the demo audit history."}
        actions={
          <>
            <button className="btn" onClick={() => openModal({ kind: "perm-summary" })}><Icon name="shield" />Role permissions</button>
            <button className="btn primary" onClick={() => openModal({ kind: "user-new" })}><Icon name="plus" />Add user</button>
          </>
        }
        eyebrow={isIT ? "IT staff" : "Administration"}
      />
      <div className="grid g4">
        <Kpi label="Total accounts" value={S.users.length} foot="Seeded demo people" />
        <Kpi label="Students" value={S.users.filter((u) => u.role === "Student").length} foot="Across 4 programs" />
        <Kpi label="Instructors" value={S.users.filter((u) => u.role === "Instructor").length} foot="Teaching accounts" />
        <Kpi label="Inactive" value={S.users.filter((u) => u.status !== "Active").length} foot="Cannot sign in while inactive" />
      </div>
      <div className="toolbar card" style={{ borderRadius: "var(--r-md)", margin: "14px 0" }}>
        <input className="input grow" id="f-user-q" placeholder="Search name, email or department" value={f.q || ""} onChange={(e) => setFilter("q", e.target.value)} aria-label="Search users" />
        <select className="select" id="f-user-role" value={f.role || ""} onChange={(e) => setFilter("role", e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option>
          {["Administrator", "Instructor", "Student", "IT Staff"].map((r) => <option key={r}>{r}</option>)}
        </select>
        <select className="select" id="f-user-status" value={f.status || ""} onChange={(e) => setFilter("status", e.target.value)} aria-label="Filter by status">
          <option value="">Any status</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        {q || f.role || f.status ? <button className="btn sm" onClick={clearFilters}>Clear</button> : null}
      </div>
      {list.length ? (
        <section className="card flush">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Person</th><th>Role</th><th>Department</th><th>Status</th><th>Last active</th><th>Actions</th></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td><PersonCell S={S} userId={u.id} sub={u.email} /></td>
                    <td><RoleChip role={u.role} /></td>
                    <td>{u.dept}</td>
                    <td>{u.status === "Active" ? <span className="chip success"><span className="dot" />Active</span> : <span className="chip neutral"><span className="dot" />Inactive</span>}</td>
                    <td className="tnum"><span style={{ fontSize: 11.5, color: "var(--muted)" }}>{u.lastActive}</span></td>
                    <td>
                      <div className="row" style={{ gap: 5, flexWrap: "nowrap" }}>
                        <button className="btn sm" onClick={() => openModal({ kind: "user", id: u.id })}>View</button>
                        <button className="btn sm" onClick={() => toggleUserConfirmed(S, u.id)}>{u.status === "Active" ? "Deactivate" : "Reactivate"}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
        </section>
      ) : (
        <div className="card"><EmptyState title="No people match these filters" msg="Try a different name, role, or status." action={<button className="btn sm" onClick={clearFilters}>Clear filters</button>} /></div>
      )}
      <p className="fine" style={{ marginTop: 12 }}>People and emails are fictional. Accounts exist only in this browser.</p>
    </>
  );
}

function toggleUserConfirmed(S: DemoState, id: string) {
  const u = S.users.find((x) => x.id === id);
  if (!u) return;
  if (u.id === S.sessionUserId) {
    toast("You cannot deactivate the account you are signed in with.", "warn");
    return;
  }
  const activating = u.status !== "Active";
  confirmDialog({
    title: (activating ? "Reactivate " : "Deactivate ") + u.name + "?",
    body: activating ? "The account can sign in again in this demo." : "The account keeps its records but cannot sign in to this demo while inactive.",
    confirmLabel: activating ? "Reactivate account" : "Deactivate account",
    danger: !activating,
    onConfirm: () => toggleUser(id),
  });
}

export function AuditView() {
  const { S, UI } = useDemo();
  const f = UI.filters;
  const q = (f.q || "").toLowerCase();
  const list = S.audit.filter((e) => {
    if (q && !(e.actorName + " " + e.action + " " + e.record).toLowerCase().includes(q)) return false;
    if (f.role && e.role !== f.role) return false;
    if (f.status && e.status !== f.status) return false;
    return true;
  });
  const statuses = Array.from(new Set(S.audit.map((e) => e.status)));
  return (
    <>
      <PageHead
        title="Audit log"
        lede="Demo activity history — local browser data; not a tamper-proof audit service."
        actions={<button className="btn" onClick={exportAuditCSV}><Icon name="download" />Export CSV</button>}
        eyebrow="Activity history"
      />
      <div className="banner neutral"><Icon name="info" /><div><strong>This history is append-oriented in the demo only.</strong> Records live in localStorage and can be changed by anyone with access to this browser. Do not treat them as evidentiary.</div></div>
      <div className="toolbar card" style={{ borderRadius: "var(--r-md)", marginBottom: 14 }}>
        <input className="input grow" id="f-audit-q" placeholder="Search actor, action or record" value={f.q || ""} onChange={(e) => setFilter("q", e.target.value)} aria-label="Search audit events" />
        <select className="select" id="f-audit-role" value={f.role || ""} onChange={(e) => setFilter("role", e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option>
          {["Administrator", "Instructor", "Student", "IT Staff", "System"].map((r) => <option key={r}>{r}</option>)}
        </select>
        <select className="select" id="f-audit-status" value={f.status || ""} onChange={(e) => setFilter("status", e.target.value)} aria-label="Filter by status">
          <option value="">Any status</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        {q || f.role || f.status ? <button className="btn sm" onClick={clearFilters}>Clear</button> : null}
      </div>
      {list.length ? (
        <section className="card flush">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Actor</th><th>Role</th><th>Action</th><th>Affected record</th><th>Date and time</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {list.slice(0, 60).map((e) => (
                  <tr key={e.id}>
                    <td><span className="strong">{e.actorName}</span></td>
                    <td><RoleChip role={e.role} /></td>
                    <td>{e.action}</td>
                    <td><span style={{ color: "var(--ink-soft)" }}>{e.record}</span></td>
                    <td className="tnum">{fmtDT(e.at)}</td>
                    <td><span className={"chip " + (/success|submitted|saved|created|received|cleared/i.test(e.status) ? "success" : /needs|follow/i.test(e.status) ? "warn" : "neutral")}><span className="dot" />{e.status}</span></td>
                    <td><button className="btn sm" onClick={() => openModal({ kind: "audit", id: e.id })}>Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
        </section>
      ) : (
        <div className="card"><EmptyState title="No events match these filters" msg="Try a different search term or clear the role filter." action={<button className="btn sm" onClick={clearFilters}>Clear filters</button>} /></div>
      )}
      <p className="fine" style={{ marginTop: 10 }}>Showing {Math.min(60, list.length)} of {list.length} matching events. New demo actions are added to the top of this list.</p>
    </>
  );
}

export function ActivityView() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  if (user.role === "Student") return <StudentActivity />;
  const f = UI.filters;
  const courses = S.courses.filter((c) => !f.dept || c.dept === f.dept);
  const depts = Array.from(new Set(S.courses.map((c) => c.dept)));
  const totalEnrolled = courses.reduce((n, c) => n + c.enrolled, 0);
  const subs = S.submissions.length;
  const cleared = S.submissions.filter((s) => s.review && s.review.status === "cleared").length;
  const decided = S.submissions.filter((s) => s.review && (s.review.status === "cleared" || s.review.status === "follow-up")).length;
  return (
    <>
      <PageHead
        title="Institution activity"
        lede={"Term-level summaries for " + TERM_LABEL + ". All figures are seeded sample data."}
        actions={
          <>
            <select className="select" value={f.dept || ""} onChange={(e) => setFilter("dept", e.target.value)} aria-label="Filter by department" id="f-act-dept">
              <option value="">All departments</option>
              {depts.map((d) => <option key={d}>{d}</option>)}
            </select>
            <Link className="btn" href="/audit"><Icon name="list" />Audit log</Link>
          </>
        }
        eyebrow="Administrator reporting"
      />
      <div className="grid g4">
        <Kpi label="Courses" value={courses.length} foot="Active in scope" />
        <Kpi label="Enrolments" value={totalEnrolled} foot="Seeded counts per section" />
        <Kpi label="Submissions" value={subs} foot="Writing records seeded" />
        <Kpi label="Clear rate" value={decided ? Math.round((cleared / decided) * 100) + "%" : "—"} foot={cleared + " of " + decided + " decided cases"} />
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}><h3>Learning events per week</h3><SampleTag /></div>
          <LineChart points={[84, 96, 88, 121, 132, 118, 146, 158]} labels={["Oct 20", "Oct 27", "Nov 3", "Nov 10", "Nov 17", "Nov 24", "Dec 1", "Dec 8"]} opts={{ series: "Weekly events", label: "Sample weekly learning events" }} />
          <p className="fine">Sample series for the proposal. Not measured institutional activity.</p>
        </section>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}><h3>Enrolments by department</h3><SampleTag /></div>
          <BarChart
            rows={depts.map((dept) => {
              const n = S.courses.filter((c) => c.dept === dept).reduce((x, c) => x + c.enrolled, 0);
              return { label: dept, short: dept.split(" ").pop() || dept, value: n, color: "#6879DE" };
            })}
            opts={{ label: "Enrolments by department", note: "Sum of seeded section counts." }}
          />
        </section>
      </div>
      <section className="card flush" style={{ marginTop: 14 }}>
        <div style={{ padding: "13px 15px" }}><h3>Course enrolments</h3><p className="card-sub">Sample counts, not live enrolment records</p></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Course</th><th>Section</th><th>Instructor</th><th>Enrolled</th><th>Assignments</th><th>Cases</th></tr></thead>
            <tbody>
              {courses.length ? courses.map((c) => {
                const assigns = S.assignments.filter((a) => a.courseId === c.id);
                const cases = S.submissions.filter((s) => {
                  const a = S.assignments.find((x) => x.id === s.assignmentId);
                  return a && a.courseId === c.id && computeSignal(s.events).category !== "low";
                }).length;
                return (
                  <tr key={c.id}>
                    <td><button className="linkbtn" onClick={() => openModal({ kind: "course", id: c.id })}>{c.code} · {c.title}</button></td>
                    <td>{c.section}</td>
                    <td>{nameOf(S, c.instructorId)}</td>
                    <td>
                      <div style={{ minWidth: 110 }}>
                        <ProgressBar pct={Math.min(100, Math.round((c.enrolled / 40) * 100))} />
                        <span style={{ fontSize: 10.5, color: "var(--muted)" }}>{c.enrolled} students</span>
                      </div>
                    </td>
                    <td><span className="mono">{assigns.length}</span></td>
                    <td><span className="mono">{cases}</span></td>
                  </tr>
                );
              }) : <tr><td colSpan={6}><EmptyState title="No courses in this department" msg="Choose another department filter." /></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
      </section>
    </>
  );
}

function StudentActivity() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const draftKeys = Object.keys(S.drafts).filter((k) => k.split(":")[1] === user.id);
  const subs = S.submissions.filter((s) => s.studentId === user.id);
  const explanations = subs.filter((s) => s.explanation);
  const courseIds = myCourses(S, user).map((c) => c.id);
  const replays = S.sessions.filter((s) => courseIds.includes(s.courseId));
  const events: { at: string; label: string; detail: string; kind: string }[] = [];
  const seen: Record<string, boolean> = {};
  const push = (e: { at: string; label: string; detail: string; kind: string }) => {
    const key = e.at + "|" + e.label + "|" + e.detail;
    if (seen[key]) return;
    seen[key] = true;
    events.push(e);
  };
  subs.forEach((s) => {
    const a = S.assignments.find((x) => x.id === s.assignmentId);
    s.events.forEach((e) => push({ at: e.at, label: e.label, detail: (a ? a.title : "") + (e.chars ? " · ±" + e.chars.toLocaleString("en-PH") + " characters" : ""), kind: e.type }));
  });
  draftKeys.forEach((k) => {
    const dr = S.drafts[k];
    const a = S.assignments.find((x) => x.id === k.split(":")[0]);
    ((dr && dr.events) || []).forEach((e) => push({ at: e.at, label: e.label, detail: a ? a.title : "", kind: e.type }));
  });
  explanations.forEach((s) => {
    const a = S.assignments.find((x) => x.id === s.assignmentId);
    if (s.explanation) push({ at: s.explanation.at, label: "Submitted an explanation", detail: a ? a.title : "", kind: "explain" });
  });
  replays.forEach((s) => {
    const p = S.progress[s.id];
    if (!p) return;
    push({ at: p.at || s.recordedAt, label: "Replay progress saved", detail: s.title + " · step " + ((p.step || 0) + 1) + " of " + s.checkpoints.length, kind: "replay" });
  });
  events.sort((a, b) => d(b.at).getTime() - d(a.at).getTime());

  return (
    <>
      <PageHead
        title="My activity"
        lede="Your drafts, submissions, explanations and replay progress in this browser. Only you see these records."
        actions={<Link className="btn" href="/writing"><Icon name="pen" />Continue writing</Link>}
        eyebrow="Student learning"
      />
      <div className="grid g4">
        <Kpi label="Drafts saved" value={draftKeys.length} foot="Stored in this browser" />
        <Kpi label="Submissions" value={subs.length} foot="Demo submissions only" />
        <Kpi label="Explanations" value={explanations.length} foot="Shared with your instructor" />
        <Kpi label="Replays started" value={replays.filter((s) => S.progress[s.id]).length} foot="Progress kept per session" />
      </div>
      <div className="grid g-split" style={{ marginTop: 14 }}>
        <div className="stack">
          <section className="card flush">
            <div style={{ padding: "13px 15px" }}><h3>Recent work</h3><p className="card-sub">Your seeded and local submissions</p></div>
            {subs.length ? subs.map((s) => {
              const a = S.assignments.find((x) => x.id === s.assignmentId);
              const c = a ? S.courses.find((x) => x.id === a.courseId) : null;
              return (
                <Link key={s.id} className="list-row" href="/writing">
                  <span className="body"><strong>{s.title}</strong><span>{(a ? a.title : "") + " · " + plural(s.words, "word")}{c ? " · " + c.code : ""}</span></span>
                  <span className="right"><CategoryChip category={computeSignal(s.events).category} /><ReviewChip status={s.review ? s.review.status : "none"} /></span>
                </Link>
              );
            }) : <div style={{ padding: 14 }}><EmptyState title="No submissions yet" msg="Open an assignment in the writing workspace to submit a demo copy." /></div>}
          </section>
          <section className="card">
            <h3>Replay progress</h3><p className="card-sub">Resume any session where you stopped</p>
            <div className="stack" style={{ marginTop: 10 }}>
              {replays.map((s) => {
                const p = S.progress[s.id];
                const pct = p ? Math.round(((p.step + 1) / s.checkpoints.length) * 100) : 0;
                return (
                  <Link key={s.id} className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 9 }} href={"/replay/" + s.id}>
                    <span className="body"><strong>{s.title}</strong><span>{p ? "Step " + (p.step + 1) + " of " + s.checkpoints.length : "Not started"}</span><span style={{ display: "block", marginTop: 5 }}><ProgressBar pct={pct} /></span></span>
                    <span className="right"><Icon name="play" /></span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}><h3>Timeline</h3><span className="chip neutral">{events.length} events</span></div>
          {events.length ? (
            <ul className="timeline" style={{ marginTop: 10 }}>
              {events.slice(0, 14).map((e, i) => (
                <li key={i} className={e.kind === "paste" ? "amber" : e.kind === "submit" || e.kind === "replay" ? "blue" : ""}>
                  <span className="t">{e.label}</span><span className="m">{e.detail}</span><time>{fmtTime(e.at)} · {fmtDateShort(e.at)}</time>
                </li>
              ))}
            </ul>
          ) : <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8 }}>No activity recorded yet. Save a draft to start the timeline.</p>}
          <p className="fine">Timeline entries come from events recorded inside the writing workspace and replay player. Nothing outside this prototype is tracked.</p>
        </section>
      </div>
    </>
  );
}

export function SettingsView() {
  const { S, UI } = useDemo();
  const retention = S.prefs.retention;
  return (
    <>
      <PageHead
        title="Privacy & settings"
        lede={"Proposed privacy controls for " + INSTITUTION + ". These are interface settings in a local prototype, not enforced policy."}
        actions={<Link className="btn" href="/audit"><Icon name="list" />Audit log</Link>}
        eyebrow="Administrator"
      />
      <div className="banner warn"><Icon name="alert" /><div><strong>Prototype limits.</strong> Encryption, retention enforcement, consent management, breach response, and access control below are design requirements only. This app provides no production security or legal compliance.</div></div>
      <div className="grid g-split">
        <div className="stack">
          <section className="card">
            <h3>Privacy overview</h3><p className="card-sub">Proposed policy areas, written for review</p>
            <div className="grid g2" style={{ marginTop: 11 }}>
              <div className="notice-card"><h4><Icon name="shield" />Data minimisation</h4><p>Collect writing-process events and session checkpoints only. No clipboard contents, webcam, microphone, or screen capture.</p></div>
              <div className="notice-card"><h4><Icon name="info" />Notice and consent</h4><p>Students see the monitor disclosure before writing. Monitoring can be turned off per assignment.</p></div>
              <div className="notice-card"><h4><Icon name="clock" />Retention</h4><p>Advisory cases and drafts would expire on a fixed schedule. Retention is illustrative here and not enforced.</p></div>
              <div className="notice-card"><h4><Icon name="lock" />Access control</h4><p>Role-based access in the interface. Production needs server-side authorisation and least-privilege review.</p></div>
              <div className="notice-card"><h4><Icon name="alert" />Incident response</h4><p>A written breach procedure and notification path, reviewed with the Data Protection Officer.</p></div>
              <div className="notice-card"><h4><Icon name="users" />DPO responsibilities</h4><p>Institution-appointed Data Protection Officer oversees notices, requests, and incident handling.</p></div>
            </div>
          </section>
          <section className="card">
            <h3>Consent and notice</h3><p className="card-sub">Toggles save to this browser only</p>
            <ConsentRow settingKey="writingMonitor" title="Advisory writing monitor default" desc="Turn advisory monitoring on by default for new assignments. Notice text still shows to students." />
            <ConsentRow settingKey="replayAnalytics" title="Replay learning analytics" desc="Record replay progress so students can resume a session." />
            <ConsentRow settingKey="emailDigest" title="Demo email digest" desc="Show a digest preference in the interface. No email is sent from this prototype." />
            <p className="fine">Production consent needs an auditable record, an age and capacity policy, and a withdrawal path.</p>
          </section>
          <section className="card">
            <h3>Retention</h3><p className="card-sub">Illustrative selection — no deletion runs in this prototype</p>
            <div className="field" style={{ marginTop: 10 }}>
              <label htmlFor="retention-select">Retention period for advisory cases and drafts</label>
              <select className="select" id="retention-select" value={retention} onChange={(e) => setRetention(e.target.value)} style={{ maxWidth: 230 }}>
                {["30", "90", "180"].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
              <span className="hint">Currently set to {retention} days. This value is stored as a preference; records are not deleted automatically.</span>
            </div>
          </section>
        </div>
        <div className="stack">
          <section className="card">
            <h3>Security status</h3><p className="card-sub">Design requirements, not active controls</p>
            <div className="stack" style={{ marginTop: 10 }}>
              {[
                ["Transport encryption", "TLS in transit for a production deployment."],
                ["Storage encryption", "Encryption at rest for submissions and cases."],
                ["Role access", "Least-privilege roles, reviewed each term."],
                ["Audit history", "Central, append-only audit service with retention."],
                ["Incident response", "Documented breach procedure and contact path."],
              ].map(([t, p]) => (
                <div className="statuscard" key={t}><Icon name="lock" /><div><strong>{t}</strong><p>{p}</p><span className="tag">Design requirement / not active in this browser demo</span></div></div>
              ))}
            </div>
          </section>
          <section className="card">
            <h3>Data Protection Officer</h3>
            <div className="statuscard" style={{ marginTop: 10 }}><Icon name="users" /><div><strong>Institution-appointed Data Protection Officer</strong><p>Contact details are not shown in this prototype. Use the institution’s published privacy contact in a production deployment.</p></div></div>
            <p className="fine">Review against the Data Privacy Act of 2012 (Republic Act No. 10173) and the institution’s own policies before any production use. This prototype gives no legal advice and claims no compliance.</p>
          </section>
          <section className="card">
            <h3>Demo data</h3>
            <p style={{ fontSize: 11.5, color: "var(--muted)", lineHeight: 1.5, margin: "6px 0 10px" }}>All records are fictional and stored in this browser. You can restore the seeded dataset at any time.</p>
            <button className="btn" onClick={askReset}><Icon name="refresh" />Reset demo data</button>
            <p className="fine">Storage status: {UI.storageOK ? "localStorage available; changes persist on this browser." : "localStorage unavailable; changes last for this session only."}</p>
          </section>
        </div>
      </div>
    </>
  );
}

export function askReset() {
  confirmDialog({
    title: "Reset demo data?",
    sub: "This replaces every local change.",
    body: "All drafts, submissions, review decisions, recordings and settings in this browser return to the seeded demo dataset. This cannot be undone.",
    confirmLabel: "Reset demo data",
    danger: true,
    onConfirm: () => {
      resetDemo();
      addAudit("Reset demo data", "Local browser storage", "Restored");
      toast("Demo data restored to the seeded dataset.", "ok");
    },
  });
}

function ConsentRow({ settingKey, title, desc }: { settingKey: "writingMonitor" | "replayAnalytics" | "emailDigest"; title: string; desc: string }) {
  const { S } = useDemo();
  return (
    <div className="setting-row">
      <div className="txt"><strong>{title}</strong><p>{desc}</p></div>
      <label className="switch">
        <input
          type="checkbox"
          checked={S.prefs.consent[settingKey]}
          onChange={(e) => setConsent(settingKey, e.target.checked)}
        />
        <span className="track" /><span className="sr-only">{title}</span>
      </label>
    </div>
  );
}

export function SecurityView() {
  const { S } = useDemo();
  return (
    <>
      <PageHead
        title="Security settings"
        lede="Technical controls and demonstration limits for the demo environment."
        actions={<Link className="btn" href="/audit"><Icon name="list" />Audit log</Link>}
        eyebrow="IT staff"
      />
      <div className="banner warn"><Icon name="alert" /><div><strong>Nothing on this page is active infrastructure.</strong> The app runs in your browser with no server, no encryption service, and no access control beyond the interface.</div></div>
      <div className="grid g3">
        {[
          ["Transport encryption", "TLS 1.3 between client and server", "Design requirement / not active"],
          ["Storage encryption", "Encryption at rest for drafts and cases", "Design requirement / not active"],
          ["Sign-in", "Institutional SSO with MFA", "Demo password only"],
          ["Access control", "Role-based authorisation enforced on the server", "Interface only"],
          ["Audit history", "Central append-only log with retention", "Local browser list"],
          ["Backups", "Daily encrypted backups with restore tests", "Not in this prototype"],
        ].map(([t, p, tag]) => (
          <div className="statuscard" key={t}><Icon name="lock" /><div><strong>{t}</strong><p>{p}</p><span className="tag">{tag}</span></div></div>
        ))}
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <section className="card">
          <h3>Access control summary</h3><p className="card-sub">Enforced in the interface for this demo</p>
          <div className="stack" style={{ marginTop: 10 }}>
            <div className="statuscard"><Icon name="users" /><div><strong>Administrator</strong><p>Institution reports, users and roles, privacy settings, audit.</p></div></div>
            <div className="statuscard"><Icon name="book" /><div><strong>Instructor</strong><p>Own courses, assignments, review queue, recordings, reports.</p></div></div>
            <div className="statuscard"><Icon name="pen" /><div><strong>Student</strong><p>Own courses, own drafts and submissions, replay, personal copies.</p></div></div>
            <div className="statuscard"><Icon name="terminal" /><div><strong>IT Staff</strong><p>System overview, access, integrations, security settings, audit.</p></div></div>
          </div>
          <button className="btn sm" style={{ marginTop: 10 }} onClick={() => openModal({ kind: "perm-summary" })}>View full permission matrix</button>
        </section>
        <section className="card">
          <h3>Retention and storage</h3>
          <div className="field" style={{ marginTop: 10 }}>
            <label htmlFor="retention-select-it">Retention setting</label>
            <select className="select" id="retention-select-it" defaultValue={S.prefs.retention} style={{ maxWidth: 220 }} onChange={(e) => setRetention(e.target.value)}>
              {["30", "90", "180"].map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
            <span className="hint">Illustrative only. No scheduled deletion runs in this app.</span>
          </div>
          <div className="statuscard" style={{ marginTop: 6 }}><Icon name="info" /><div><strong>Where data lives</strong><p>All demo records sit in localStorage for this browser profile. Clearing site data removes them. Another browser sees a fresh seed.</p></div></div>
          <div className="row" style={{ marginTop: 12 }}><button className="btn" onClick={askReset}><Icon name="refresh" />Reset demo data</button></div>
        </section>
      </div>
      <p className="fine" style={{ marginTop: 12 }}>Review against the Data Privacy Act of 2012 (Republic Act No. 10173) and institutional policy before production use. No legal advice is given and no compliance is claimed.</p>
    </>
  );
}

export function IntegrationsView() {
  const rows = [
    ["Institutional SSO (SAML / OIDC)", "Single sign-on for staff and students", "Not in this prototype", "Demo sign-in uses seeded accounts and a shared demo password."],
    ["LTI 1.3 launch", "Link external tools into assignments", "Not in this prototype", "A launch status row is shown on assignment records only as a proposal note."],
    ["Student information system", "Import enrolments and sections", "Not in this prototype", "Course and roster counts are seeded."],
    ["Email and notifications", "Send case and deadline notices", "Not in this prototype", "Notifications appear only inside this demo."],
    ["Central audit service", "Append-only audit with retention", "Not in this prototype", "Audit events live in localStorage."],
    ["Code execution service", "Isolated container runner", "Not in this prototype", "The coding lab uses a safe, deterministic simulated runner."],
  ];
  return (
    <>
      <PageHead
        title="Integrations"
        lede="Planned connectors and their demo status. Nothing is connected."
        actions={<Link className="btn" href="/audit"><Icon name="list" />Audit log</Link>}
        eyebrow="IT staff"
      />
      <div className="banner neutral"><Icon name="plug" /><div><strong>Demo status — not connected.</strong> No third-party service is called. No API keys are stored.</div></div>
      <section className="card flush">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Integration</th><th>Purpose</th><th>Status</th><th>Notes</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]}>
                  <td><span className="strong">{r[0]}</span></td>
                  <td>{r[1]}</td>
                  <td><span className="chip neutral"><span className="dot" />{r[2]}</span></td>
                  <td><span style={{ fontSize: 11.5, color: "var(--muted)" }}>{r[3]}</span></td>
                  <td><button className="btn sm" onClick={() => openModal({ kind: "integration", name: r[0] })}>Details</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
      </section>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <section className="card">
          <h3>Not in this prototype</h3><p className="card-sub">Deliberately out of scope for the first prototype</p>
          <ul className="reasons" style={{ marginTop: 9 }}>
            {["Automated code or SQL grading", "Git integration", "Full SQL and network lab simulators", "Real LTI 1.3 integration", "Institutional SSO", "Integrity monitoring for non-technical coursework"].map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
        <section className="card">
          <h3>Demo environment</h3>
          <div className="statuscard" style={{ marginTop: 10 }}><Icon name="info" /><div><strong>Front-end only</strong><p>No backend and no network requests for core behaviour. Fonts are served from this app.</p></div></div>
          <div className="statuscard" style={{ marginTop: 8 }}><Icon name="terminal" /><div><strong>Simulated services</strong><p>The terminal, code runner and replay player are deterministic demos. They never execute arbitrary code.</p></div></div>
        </section>
      </div>
    </>
  );
}
