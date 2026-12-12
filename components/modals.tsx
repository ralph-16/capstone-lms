"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/lib/icons";
import { PASSWORD, INSTITUTION, TZ } from "@/lib/seed";
import { closeModal, createUser, decideCase, openModal, saveCourse, saveAssignment, saveExplanation, saveUser, toggleUser, toast, useDemo, beginRecording, addRecordingCheckpoint } from "@/lib/store";
import { ReplayPreview } from "@/views/replay";
import { computeSignal, durationLabel, fmtDT, fmtDate, fmtDateShort, fmtTime, fromManilaInput, initials, myCourses, nameOf, plural, reviewLabel, toManilaInput } from "@/lib/utils";
import { Avatar, CategoryChip, RoleChip } from "./blocks";

export function ModalHost() {
  const { S, UI } = useDemo();
  const panelRef = useRef<HTMLDivElement>(null);
  const isOpen = !!UI.modal;

  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
    panel.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusables();
      if (!list.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const current = document.activeElement;
      if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (current === first || current === panel)) {
        e.preventDefault();
        last.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [isOpen]);

  if (!UI.modal) return null;
  const m = UI.modal;
  let title = "", sub: string | undefined = "", wide = false, slim = false, body: React.ReactNode = null, foot: React.ReactNode = null;

  if (m.kind === "confirm") {
    title = m.title;
    sub = m.sub;
    slim = true;
    body = <p style={{ fontSize: 13, color: "var(--ink-soft)", lineHeight: 1.6 }}>{m.body}</p>;
    foot = (
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button
          className={"btn " + (m.danger ? "danger" : "primary")}
          id="confirm-yes"
          onClick={() => {
            const action = m.action;
            closeModal();
            action();
          }}
        >
          {m.confirmLabel || "Confirm"}
        </button>
      </>
    );
  } else if (m.kind === "course") {
    const c = S.courses.find((x) => x.id === m.id);
    if (!c) return null;
    const inst = S.users.find((u) => u.id === c.instructorId);
    const assigns = S.assignments.filter((a) => a.courseId === c.id);
    const sessions = S.sessions.filter((s) => s.courseId === c.id);
    const students = c.studentIds.map((id) => S.users.find((u) => u.id === id)).filter(Boolean) as { name: string; email: string; status: string }[];
    const user = S.users.find((u) => u.id === S.sessionUserId);
    const canEdit = user?.role === "Administrator" || (user?.role === "Instructor" && c.instructorId === user.id);
    title = c.code + " · " + c.title;
    sub = c.section + " · " + c.term + " " + c.ay + " · " + c.dept;
    wide = true;
    body = (
      <>
        <div className="meta-grid" style={{ marginBottom: 14 }}>
          <div><div className="k">Instructor</div><div className="v">{inst ? inst.name : "Unassigned"}</div></div>
          <div><div className="k">Enrolled</div><div className="v">{c.enrolled} students</div></div>
          <div><div className="k">Status</div><div className="v">{c.status}</div></div>
          <div><div className="k">Term</div><div className="v">{c.term} {c.ay}</div></div>
        </div>
        <p style={{ fontSize: 12.5, color: "var(--ink-soft)", lineHeight: 1.6 }}>{c.description}</p>
        <div className="section-head" style={{ marginTop: 16 }}><h2>Assignments</h2></div>
        {assigns.length ? assigns.map((a) => (
          <button key={a.id} className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 9, marginBottom: 6 }} onClick={() => openModal({ kind: "assignment", id: a.id })}>
            <span className="body"><strong>{a.title}</strong><span>{a.type} · due {fmtDate(a.due)}</span></span>
            <span className="right"><span className={"chip " + (a.monitor ? "info" : "neutral")}>{a.monitor ? "Advisory on" : "Off"}</span></span>
          </button>
        )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>No assignments yet.</p>}
        <div className="section-head" style={{ marginTop: 16 }}><h2>Coding sessions</h2></div>
        {sessions.length ? sessions.map((s) => (
          <div key={s.id} className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 9, marginBottom: 6 }}>
            <span className="body"><strong>{s.title}</strong><span>{plural(s.checkpoints.length, "checkpoint")} · {s.duration}</span></span>
            <span className="right"><button className="btn sm" onClick={() => closeModal()}>Replay</button></span>
          </div>
        )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>No recordings for this course.</p>}
        <div className="section-head" style={{ marginTop: 16 }}><h2>Announcements</h2></div>
        {c.announcements.length ? c.announcements.map((n) => (
          <div key={n.title} className="notice-card" style={{ marginBottom: 7 }}>
            <h4>{n.title}</h4><p>{n.body}</p>
            <p className="mono" style={{ fontSize: 10, marginTop: 5 }}>{fmtDT(n.at)}</p>
          </div>
        )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>No announcements.</p>}
        <div className="section-head" style={{ marginTop: 16 }}><h2>Enrolled students</h2><p>Sample subset of the seeded roster</p></div>
        {students.length ? students.map((s) => (
          <div key={s.email} className="list-row" style={{ padding: "7px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="avatar" style={{ width: 24, height: 24, fontSize: 9 }}>{initials(s.name)}</span>
            <span className="body"><strong>{s.name}</strong><span>{s.email}</span></span>
            <span className="right">{s.status}</span>
          </div>
        )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>Roster is not seeded for this course.</p>}
        <p className="fine" style={{ marginTop: 12 }}>Roster counts and names are fictional demo data. The full roster for {c.code} is not shown in this prototype.</p>
      </>
    );
    foot = (
      <>
        {canEdit ? <button className="btn" onClick={() => openModal({ kind: "course-form", id: c.id })}><Icon name="pen" />Edit course</button> : null}
        <button className="btn primary" onClick={closeModal}>Close</button>
      </>
    );
  } else if (m.kind === "course-form") {
    const c = m.id ? S.courses.find((x) => x.id === m.id) : null;
    wide = false;
    const form = CourseForm({ id: m.id });
    title = c ? "Edit course" : "New course";
    sub = "Course details are stored in this browser only.";
    body = form.body;
    foot = form.foot;
  } else if (m.kind === "assignment") {
    const a = S.assignments.find((x) => x.id === m.id);
    if (!a) return null;
    const c = S.courses.find((x) => x.id === a.courseId);
    const user = S.users.find((u) => u.id === S.sessionUserId)!;
    const subs = S.submissions.filter((s) => s.assignmentId === a.id);
    const mine = S.submissions.find((s) => s.assignmentId === a.id && s.studentId === user.id);
    const canEdit = user.role === "Instructor" && c && c.instructorId === user.id;
    title = a.title;
    sub = (c ? c.code + " · " + c.title : "") + " · " + a.type;
    wide = true;
    body = (
      <>
        <div className="row" style={{ gap: 7, marginBottom: 12 }}>
          <span className={"chip " + (a.monitor ? "info" : "neutral")}>{a.monitor ? "Advisory monitor on" : "Monitor off"}</span>
          <span className="chip neutral">{a.points} points</span>
          <span className="chip neutral">Due {fmtDate(a.due)}, {fmtTime(a.due)}</span>
        </div>
        <h4 style={{ fontSize: 13, marginBottom: 4 }}>Instructions</h4>
        <p style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-soft)" }}>{a.instructions}</p>
        <div className="meta-grid" style={{ marginTop: 14 }}>
          <div><div className="k">Accepted format</div><div className="v">{a.format}</div></div>
          <div><div className="k">Due (Asia/Manila)</div><div className="v">{fmtDT(a.due)}</div></div>
          <div><div className="k">Submissions</div><div className="v">{user.role === "Student" ? (mine ? "Submitted" : "Not submitted") : a.submissionCount + " seeded"}</div></div>
          <div><div className="k">Deadline state</div><div className="v">{a.status}</div></div>
        </div>
        <div className="notice-card" style={{ marginTop: 14 }}>
          <h4><Icon name="shield" />Advisory monitor disclosure</h4><p>{a.disclosure}</p>
        </div>
        <p className="fine">A signal never changes a grade, blocks a submission, or creates an automatic misconduct finding. Human review is required.</p>
        {user.role === "Instructor" ? (
          <>
            <div className="section-head" style={{ marginTop: 16 }}><h2>Submissions</h2><p>Seeded demo records for this assignment</p></div>
            {subs.length ? subs.map((s) => (
              <button key={s.id} className="list-row" style={{ padding: "8px 0" }} onClick={() => openModal({ kind: "case", id: s.id })}>
                <Avatar user={S.users.find((u) => u.id === s.studentId)} />
                <span className="body"><strong>{nameOf(S, s.studentId)}</strong><span>{s.title}</span></span>
                <span className="right"><CategoryChip category={computeSignal(s.events).category} /></span>
              </button>
            )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>No seeded submissions for this assignment.</p>}
          </>
        ) : null}
        {user.role === "Student" && mine ? (
          <>
            <div className="section-head" style={{ marginTop: 16 }}><h2>Your submission</h2></div>
            <p style={{ fontSize: 12.5 }}>{mine.title} · {mine.words} words · submitted {fmtDT(mine.submittedAt)}</p>
          </>
        ) : null}
      </>
    );
    foot = (
      <>
        {canEdit ? (
          <>
            <button className="btn" onClick={() => openModal({ kind: "assignment-form", id: a.id })}><Icon name="pen" />Edit</button>
            <button className="btn" onClick={() => import("@/lib/store").then((s) => s.exportAssignmentsCSV(a.id))}><Icon name="download" />CSV</button>
          </>
        ) : null}
        <button className="btn" onClick={closeModal}>Close</button>
      </>
    );
  } else if (m.kind === "assignment-form") {
    const form = AssignmentForm({ id: m.id });
    title = m.id ? "Edit assignment" : "New assignment";
    sub = "Monitor changes apply to this demo assignment only.";
    body = form.body;
    foot = form.foot;
  } else if (m.kind === "case") {
    const s = S.submissions.find((x) => x.id === m.id);
    if (!s) return null;

    const a = S.assignments.find((x) => x.id === s.assignmentId);
    const c = a ? S.courses.find((x) => x.id === a.courseId) : null;
    const student = S.users.find((u) => u.id === s.studentId);
    const user = S.users.find((u) => u.id === S.sessionUserId)!;
    const canReview = user.role === "Instructor" || user.role === "Administrator";
    title = s.title;
    sub = (student ? student.name : "Student") + " · " + (a ? a.title : "") + " · " + (c ? c.code : "");
    wide = true;
    body = <CaseBody submissionId={s.id} canReview={canReview} />;
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "explain") {
    const s = S.submissions.find((x) => x.id === m.id);
    if (!s) return null;
    title = "Add your explanation";
    sub = "You can describe what you did. The instructor sees this with the recorded events.";
    body = <ExplainBody id={s.id} />;
    foot = <button className="btn" onClick={closeModal}>Cancel</button>;
  } else if (m.kind === "about") {
    title = "About this demonstration";
    sub = "Provenance — Integrated Learning and Integrity Platform";
    body = (
      <>
        <p style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-soft)" }}>
          This is a front-end prototype of {INSTITUTION}, a fictional institution. All people, courses, submissions, signals, sessions and reports are sample data created for demonstration.
        </p>
        <ul className="reasons" style={{ marginTop: 12 }}>
          <li>Sign-in is simulated with seeded accounts. It is not institutional SSO.</li>
          <li>The advisory score comes from documented demo rules. It is not an AI detector and not proof of misconduct.</li>
          <li>Pasted-block detection is simulated in the browser. Clipboard contents are never stored.</li>
          <li>The coding terminal and runner are simulated. Arbitrary code is never executed.</li>
          <li>Session recordings are code snapshots and markers, not video, webcam, or microphone capture.</li>
          <li>Encryption, retention enforcement and compliance are design notes only, not active controls.</li>
          <li>Data is stored in this browser with localStorage. Clearing site data removes it.</li>
        </ul>
        <p className="fine">Review against the Data Privacy Act of 2012 (Republic Act No. 10173) and institutional policy before production use. This prototype gives no legal advice and claims no compliance.</p>
      </>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "monitor-info") {
    title = "How the advisory signal works";
    sub = "Deterministic demo rules — not a detector";
    body = (
      <>
        <ul className="reasons">
          <li><strong style={{ fontWeight: 600 }}>Large text insertions</strong><br /><span style={{ color: "var(--muted)" }}>Each recorded insertion adds to the score. Only the character count is stored.</span></li>
          <li><strong style={{ fontWeight: 600 }}>Short drafting window</strong><br /><span style={{ color: "var(--muted)" }}>First and last events close together in the recorded timeline.</span></li>
          <li><strong style={{ fontWeight: 600 }}>Limited revision activity</strong><br /><span style={{ color: "var(--muted)" }}>Fewer than three revision saves between the first draft and submission.</span></li>
        </ul>
        <p className="fine">The score bands are Low (0–29), Review suggested (30–59), and Elevated (60–100). A signal is advisory only. A person reviews it.</p>
      </>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "monitor-off") {
    title = "Monitor details for this assignment";
    sub = "What is recorded, and what is not";
    body = (
      <>
        <ul className="reasons">
          <li>Draft saves, revision saves, submissions, and large insertions inside this editor.</li>
          <li>Approximate character count of each large insertion — never the clipboard contents.</li>
          <li>No webcam, microphone, screen capture, keystroke logging, or tracking outside this page.</li>
        </ul>
        <p className="fine">You see the same evidence your instructor sees. You can add an explanation at any time.</p>
      </>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "perm-summary") {
    const roles = ["Administrator", "Instructor", "Student", "IT Staff"];
    const perms: [string, string[]][] = [
      ["View institution overview", ["Administrator"]],
      ["Manage courses and assignments", ["Administrator", "Instructor"]],
      ["Review advisory signals", ["Administrator", "Instructor"]],
      ["Write and submit own work", ["Student"]],
      ["Use coding lab and replay", ["Student", "Instructor"]],
      ["Manage users and roles", ["Administrator", "IT Staff"]],
      ["Read audit history", ["Administrator", "IT Staff"]],
      ["Change privacy and retention settings", ["Administrator", "IT Staff"]],
      ["Manage integrations", ["IT Staff"]],
    ];
    title = "Role permissions";
    sub = "What each seeded role can do in this prototype.";
    wide = true;
    body = (
      <>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Capability</th>{roles.map((r) => <th key={r}>{r}</th>)}</tr></thead>
            <tbody>
              {perms.map((p) => (
                <tr key={p[0]}>
                  <td className="strong">{p[0]}</td>
                  {roles.map((r) => (
                    <td key={r}>{p[1].includes(r) ? <span className="chip success"><span className="dot" />Allowed</span> : <span style={{ color: "var(--muted)", fontSize: 11.5 }}>—</span>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
        <p className="fine">Role checks are enforced in the interface of this prototype, not by a server. A production system needs server-side authorisation.</p>
      </>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "integration") {
    title = m.name;
    sub = "Demo status — not connected";
    body = (
      <>
        <div className="banner neutral"><Icon name="plug" /><div>This connector is a proposal item. No endpoint, key, or account is configured in this prototype.</div></div>
        <p style={{ fontSize: 12.5, color: "var(--ink-soft)", lineHeight: 1.6 }}>
          A production design would need a data-sharing agreement, a reviewed scope of fields, error handling, and an audit trail for each sync. These are out of scope for the first prototype.
        </p>
      </>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "session") {
    const s = S.sessions.find((x) => x.id === m.id);
    if (!s) return null;
    title = s.title;
    sub = plural(s.checkpoints.length, "checkpoint") + " · " + s.duration;
    wide = true;
    body = (
      <div className="stack">
        {s.checkpoints.map((cp, i) => (
          <div className="notice-card" key={i}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h4>Step {i + 1} · {cp.title}</h4>
              <span className={"chip " + (cp.kind === "Code edit" ? "info" : cp.kind === "Run output" ? "success" : cp.kind === "Instructor note" ? "warn" : "violet")}>{cp.kind}</span>
            </div>
            <p>{cp.note}</p>
            <p className="mono" style={{ fontSize: 10, marginTop: 5 }}>{i === s.currentStep ? "Instructor is here · " : ""}snapshot {i + 1} of {s.checkpoints.length}</p>
          </div>
        ))}
      </div>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "user") {
    const u = S.users.find((x) => x.id === m.id);
    if (!u) return null;
    const subs = S.submissions.filter((s) => s.studentId === u.id);
    const courses = u.role === "Student" ? myCourses(S, u) : S.courses.filter((c) => c.instructorId === u.id);
    title = u.name;
    sub = u.email + " · " + u.role;
    body = (
      <>
        <div className="meta-grid" style={{ marginBottom: 12 }}>
          <div><div className="k">Role</div><div className="v"><RoleChip role={u.role} /></div></div>
          <div><div className="k">Department</div><div className="v">{u.dept}</div></div>
          <div><div className="k">Status</div><div className="v">{u.status}</div></div>
          <div><div className="k">Last active</div><div className="v">{u.lastActive}</div></div>
        </div>
        <div className="section-head" style={{ marginTop: 6 }}><h3>Courses</h3></div>
        {courses.length ? courses.map((c) => (
          <div className="list-row" key={c.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="body"><strong>{c.code} · {c.title}</strong><span>{c.section}</span></span>
          </div>
        )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>No course links in the seed data.</p>}
        {u.role === "Student" ? (
          <>
            <div className="section-head"><h3>Submissions</h3></div>
            {subs.length ? subs.map((s) => (
              <div className="list-row" key={s.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                <span className="body"><strong>{s.title}</strong><span>{S.assignments.find((a) => a.id === s.assignmentId)?.title || ""} · {plural(s.words, "word")}</span></span>
                <span className="right"><CategoryChip category={computeSignal(s.events).category} /></span>
              </div>
            )) : <p style={{ fontSize: 12, color: "var(--muted)" }}>No submissions.</p>}
          </>
        ) : null}
        <div className="section-head"><h3>Edit account</h3><p>Changes are local and recorded in the audit history.</p></div>
        <UserForm id={u.id} />
        <p className="fine">Role changes take effect at the next sign-in. Permissions are summarised in the role permission panel.</p>
      </>
    );
    foot = (
      <>
        <button className="btn danger" onClick={() => toggleUser(u.id)}>{u.status === "Active" ? "Deactivate account" : "Reactivate account"}</button>
        <button className="btn primary" onClick={() => saveUser(u.id, readUserForm())}>Save changes</button>
      </>
    );
  } else if (m.kind === "user-new") {
    title = "Add a user";
    sub = "This creates a local demo account. No email is sent.";
    body = (
      <form id="newuser-form" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="field"><label htmlFor="nu-name">Display name</label><input className="input" id="nu-name" placeholder="Ana Reyes" required /></div>
        <div className="field"><label htmlFor="nu-email">Email address</label><input className="input" id="nu-email" placeholder="ana.reyes@provenance.demo" required /><span className="hint">Use the .demo domain to keep the demo consistent.</span></div>
        <div className="field-row two">
          <div className="field"><label htmlFor="nu-role">Role</label><select className="select" id="nu-role">{[ "Student", "Instructor", "Administrator", "IT Staff" ].map((r) => <option key={r}>{r}</option>)}</select></div>
          <div className="field"><label htmlFor="nu-dept">Department or program</label><input className="input" id="nu-dept" defaultValue="BS Information Technology" /></div>
        </div>
        <div id="newuser-err" className="err" hidden />
        <p className="fine">New accounts use the shared demo password {PASSWORD}. This is simulated authentication, not production security.</p>
      </form>
    );
    foot = (
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn primary" onClick={() => createUser(readNewUserForm())}>Create user</button>
      </>
    );
  } else if (m.kind === "rec-start") {
    title = "Start simulated recording";
    sub = "No video, webcam, microphone, or screen capture is started.";
    body = <RecStartBody />;
    foot = <button className="btn" onClick={closeModal}>Cancel</button>;
  } else if (m.kind === "rec-checkpoint") {
    title = "Capture checkpoint";
    sub = "Saves a code snapshot, a note, and simulated run output.";
    wide = true;
    body = <RecCheckpointBody />;
    foot = <button className="btn" onClick={closeModal}>Cancel</button>;
  } else if (m.kind === "doc-preview") {
    title = m.title || "Untitled";
    sub = "Read-only preview of your draft.";
    wide = true;
    body = <div className="doc-body" style={{ minHeight: 220 }} dangerouslySetInnerHTML={{ __html: m.html || "<p style=\"color:var(--muted)\">No content yet.</p>" }} />;
    foot = <button className="btn primary" onClick={closeModal}>Close preview</button>;
  } else if (m.kind === "session-demo") {
    const s2 = S.sessions.find((x) => x.id === m.id);
    if (!s2) return null;
    title = s2.title;
    sub = plural(s2.checkpoints.length, "checkpoint") + " · read-only player preview";
    wide = true;
    body = <ReplayPreview sessionId={s2.id} />;
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  } else if (m.kind === "audit") {
    const e = S.audit.find((x) => x.id === m.id);
    if (!e) return null;
    title = "Audit event";
    sub = e.action;
    body = (
      <>
        <dl className="kv">
          <dt>Actor</dt><dd>{e.actorName}</dd>
          <dt>Role</dt><dd>{e.role}</dd>
          <dt>Action</dt><dd>{e.action}</dd>
          <dt>Record</dt><dd>{e.record}</dd>
          <dt>Date and time</dt><dd>{fmtDT(e.at)} ({TZ})</dd>
          <dt>Status</dt><dd>{e.status}</dd>
          <dt>Event ID</dt><dd className="mono" style={{ fontSize: 11.5 }}>{e.id}</dd>
        </dl>
        <p className="fine">Stored locally in this browser. Not tamper-proof and not suitable as evidence.</p>
      </>
    );
    foot = <button className="btn primary" onClick={closeModal}>Close</button>;
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
      <div ref={panelRef} className={"modal" + (wide ? " wide" : "") + (slim ? " slim" : "")} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1}>
        <div className="modal-head">
          <div>
            <h2 id="modal-title">{title}</h2>
            {sub ? <p>{sub}</p> : null}
          </div>
          <button className="icon-btn" onClick={closeModal} aria-label="Close dialog"><Icon name="close" /></button>
        </div>
        <div className="modal-body">{body}</div>
        {foot ? <div className="modal-foot">{foot}</div> : null}
      </div>
    </div>
  );
}

function CourseForm({ id }: { id: string | null }) {
  const { S } = useDemo();
  const c = id ? S.courses.find((x) => x.id === id) : null;
  const instructors = S.users.filter((u) => u.role === "Instructor");
  const [values, setValues] = useState({
    code: c?.code || "",
    title: c?.title || "",
    section: c?.section || "",
    dept: c?.dept || "Computer Science",
    instructorId: c?.instructorId || instructors[0]?.id || "",
    term: c?.term || "2nd Semester",
    ay: c?.ay || "2026–2027",
    enrolled: String(c?.enrolled ?? 0),
    description: c?.description || "",
  });
  return {
    body: (
      <form id="course-form" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="field-row two">
          <div className="field"><label htmlFor="cf-code">Course code</label><input className="input" id="cf-code" value={values.code} onChange={(e) => setValues({ ...values, code: e.target.value })} placeholder="CS201" required /></div>
          <div className="field"><label htmlFor="cf-section">Section</label><input className="input" id="cf-section" value={values.section} onChange={(e) => setValues({ ...values, section: e.target.value })} placeholder="BSCS-2A" required /></div>
        </div>
        <div className="field"><label htmlFor="cf-title">Course title</label><input className="input" id="cf-title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} required /></div>
        <div className="field-row two">
          <div className="field"><label htmlFor="cf-dept">Department</label><select className="select" id="cf-dept" value={values.dept} onChange={(e) => setValues({ ...values, dept: e.target.value })}>{["Computer Science", "Information Technology", "Computer Networks", "Office of Academic Affairs"].map((d) => <option key={d}>{d}</option>)}</select></div>
          <div className="field"><label htmlFor="cf-inst">Instructor</label><select className="select" id="cf-inst" value={values.instructorId} onChange={(e) => setValues({ ...values, instructorId: e.target.value })}>{instructors.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        </div>
        <div className="field-row three">
          <div className="field"><label htmlFor="cf-term">Term</label><input className="input" id="cf-term" value={values.term} onChange={(e) => setValues({ ...values, term: e.target.value })} /></div>
          <div className="field"><label htmlFor="cf-ay">Academic year</label><input className="input" id="cf-ay" value={values.ay} onChange={(e) => setValues({ ...values, ay: e.target.value })} /></div>
          <div className="field"><label htmlFor="cf-enrolled">Enrolled count</label><input className="input" id="cf-enrolled" type="number" min="0" value={values.enrolled} onChange={(e) => setValues({ ...values, enrolled: e.target.value })} /></div>
        </div>
        <div className="field"><label htmlFor="cf-desc">Short description</label><textarea className="textarea" id="cf-desc" rows={3} value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} /></div>
        <div id="course-form-err" className="err" hidden />
      </form>
    ),
    foot: (
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn primary" onClick={() => {
          const err = saveCourse(id, { ...values, enrolled: Number(values.enrolled) || 0 });
          if (err) toast(err, "err");
        }}>{c ? "Save changes" : "Create course"}</button>
      </>
    ),
  };
}

function AssignmentForm({ id }: { id: string | null }) {
  const { S } = useDemo();
  const a = id ? S.assignments.find((x) => x.id === id) : null;
  const user = S.users.find((u) => u.id === S.sessionUserId);
  const courses = myCourses(S, user || null);
  const [values, setValues] = useState({
    title: a?.title || "",
    courseId: a?.courseId || courses[0]?.id || "",
    type: a?.type || "Reflection",
    due: a ? toManilaInput(a.due) : "",
    points: String(a?.points ?? 20),
    instructions: a?.instructions || "",
    disclosure: a?.disclosure || "This assignment has an advisory writing-process monitor. A signal is advisory only.",
    monitor: a ? a.monitor : true,
  });
  return {
    body: (
      <form id="assign-form" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="field"><label htmlFor="af-title">Title</label><input className="input" id="af-title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} required /></div>
        <div className="field-row two">
          <div className="field"><label htmlFor="af-course">Course</label><select className="select" id="af-course" value={values.courseId} onChange={(e) => setValues({ ...values, courseId: e.target.value })}>{courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}</select></div>
          <div className="field"><label htmlFor="af-type">Type</label><select className="select" id="af-type" value={values.type} onChange={(e) => setValues({ ...values, type: e.target.value })}>{["Reflection", "Exercise", "Short essay", "Lab report", "Design document"].map((t) => <option key={t}>{t}</option>)}</select></div>
        </div>
        <div className="field-row two">
          <div className="field"><label htmlFor="af-due">Due date and time</label><input className="input" id="af-due" type="datetime-local" value={values.due} onChange={(e) => setValues({ ...values, due: e.target.value })} required /><span className="hint">Stored and shown in Asia/Manila.</span></div>
          <div className="field"><label htmlFor="af-points">Points</label><input className="input" id="af-points" type="number" min="0" value={values.points} onChange={(e) => setValues({ ...values, points: e.target.value })} /></div>
        </div>
        <div className="field"><label htmlFor="af-inst">Instructions</label><textarea className="textarea" id="af-inst" rows={3} value={values.instructions} onChange={(e) => setValues({ ...values, instructions: e.target.value })} required /></div>
        <div className="field"><label htmlFor="af-disc">Student-facing monitor disclosure</label><textarea className="textarea" id="af-disc" rows={2} value={values.disclosure} onChange={(e) => setValues({ ...values, disclosure: e.target.value })} /><span className="hint">Shown to students before they write, when monitoring is on.</span></div>
        <div className="setting-row" style={{ borderTop: "1px solid var(--line)" }}>
          <div className="txt"><strong>Advisory writing-process monitor</strong><p>Records drafting events and large insertions inside the editor. Never changes a grade, never blocks submission, never creates an automatic finding.</p></div>
          <label className="switch"><input type="checkbox" checked={values.monitor} onChange={(e) => setValues({ ...values, monitor: e.target.checked })} /><span className="track" /><span className="sr-only">Enable advisory monitoring</span></label>
        </div>
        <div className="banner neutral" style={{ marginTop: 10 }}><Icon name="info" /><div>Notice is required before monitoring is enabled. Turning monitoring off keeps existing records but stops new events.</div></div>
        <div id="assign-form-err" className="err" hidden />
      </form>
    ),
    foot: (
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn primary" onClick={() => {
          const err = saveAssignment(id, { ...values, points: Number(values.points) || 0, due: values.due ? fromManilaInput(values.due) : "" });
          if (err) toast(err, "err");
        }}>{a ? "Save changes" : "Create assignment"}</button>
      </>
    ),
  };
}

function CaseBody({ submissionId, canReview }: { submissionId: string; canReview: boolean }) {
  const { S } = useDemo();
  const s = S.submissions.find((x) => x.id === submissionId)!;
  const sig = computeSignal(s.events);
  const review = s.review || { status: "none", note: "", history: [] };
  const [note, setNote] = useState(review.note || "");
  return (
    <>
      <div className="grid g2" style={{ gap: 14 }}>
        <section className="card" style={{ boxShadow: "none" }}>
          <div className="signal-head">
            <div><h3>Advisory signal</h3><p className="card-sub">Illustrative indicator, not a verdict</p></div>
            <CategoryChip category={sig.category} />
          </div>
          <div className="gauge"><div className="num">{sig.score}</div><div className="lab">out of 100<br />advisory indicator</div></div>
          {sig.reasons.length ? (
            <ul className="reasons">
              {sig.reasons.map((r) => <li key={r.label}><strong style={{ fontWeight: 600 }}>{r.label}</strong><br /><span style={{ color: "var(--muted)" }}>{r.detail}</span></li>)}
            </ul>
          ) : <p style={{ fontSize: 11.5, color: "var(--muted)" }}>No active reasons. Score is at the low baseline.</p>}
          <p className="fine">Simulated advisory signal. Not proof of AI use or misconduct. Human review required.</p>
        </section>
        <section className="card" style={{ boxShadow: "none" }}>
          <h3>Recorded events</h3><p className="card-sub">Only events inside the editor, and insert sizes — never clipboard contents</p>
          <ul className="timeline" style={{ marginTop: 10 }}>
            {s.events.map((e, i) => (
              <li key={i} className={e.type === "paste" ? "amber" : e.type === "submit" ? "blue" : ""}>
                <span className="t">{e.label}</span>
                {e.chars ? <span className="m">{e.chars.toLocaleString("en-PH")} characters</span> : null}
                <time>{fmtTime(e.at)} · {fmtDateShort(e.at)}</time>
              </li>
            ))}
          </ul>
          <p className="fine">Drafting window: {sig.span ? durationLabel(sig.span) : "single event"} · Revision saves: {sig.revisions} · Insertions: {sig.pastes}</p>
        </section>
      </div>
      <div className="section-head"><h2>Student explanation</h2><p>Written by the student</p></div>
      {s.explanation ? (
        <div className="notice-card" style={{ borderColor: "#D6E0EA", background: "#F5F8FC" }}>
          <p style={{ fontSize: 12.5, color: "var(--ink)" }}>{s.explanation.text}</p>
          <p className="fine">Submitted {fmtDT(s.explanation.at)}</p>
        </div>
      ) : (
        <div className="notice-card"><p>No explanation yet. The student can read the reasons above and add one from the writing workspace.</p></div>
      )}
      <div className="section-head"><h2>Instructor review</h2><p>{reviewLabel(review.status)}</p></div>
      {canReview ? (
        <>
          <div className="field">
            <label htmlFor="review-note">Reviewer note</label>
            <textarea className="textarea" id="review-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you check, and what is your reasoning? A note is required for Cleared and Follow-up required." />
            <span className="hint">The note is visible to the student. Keep the tone factual and supportive.</span>
          </div>
          <div className="row" style={{ gap: 6, marginTop: 10 }}>
            <button className="btn sm" onClick={() => decideCase(s.id, "needs-context", note)}><Icon name="clock" />Needs context</button>
            <button className="btn sm" onClick={() => decideCase(s.id, "explanation-received", note)}><Icon name="info" />Explanation received</button>
            <button className="btn sm" onClick={() => {
              if (note.trim().length < 10) { toast("Add a reviewer note of at least 10 characters before a final decision.", "warn"); return; }
              decideCase(s.id, "cleared", note);
            }}><Icon name="check" />Clear flag</button>
            <button className="btn sm" onClick={() => {
              if (note.trim().length < 10) { toast("Add a reviewer note of at least 10 characters before a final decision.", "warn"); return; }
              decideCase(s.id, "follow-up", note);
            }}><Icon name="alert" />Follow-up required</button>
          </div>
          <p className="fine">A review outcome is a record of a human conversation. It never changes a grade and never creates an automatic misconduct finding.</p>
        </>
      ) : <p style={{ fontSize: 12, color: "var(--muted)" }}>Only the course instructor or an administrator can record a review decision.</p>}
      {review.history.length ? (
        <>
          <div className="section-head" style={{ marginTop: 14 }}><h2>Decision history</h2></div>
          <ul className="timeline">
            {review.history.slice().reverse().map((h, i) => (
              <li key={i} className={h.status === "cleared" ? "blue" : h.status === "follow-up" ? "amber" : ""}>
                <span className="t">{reviewLabel(h.status)}</span>
                <span className="m">{h.note}</span>
                <time>{fmtDT(h.at)} · {h.by === "System" ? "System" : nameOf(S, h.by)}</time>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function ExplainBody({ id }: { id: string }) {
  const { S } = useDemo();
  const s = S.submissions.find((x) => x.id === id)!;
  const [text, setText] = useState(s.explanation ? s.explanation.text : "");
  return (
    <>
      <p style={{ fontSize: 12.5, color: "var(--ink-soft)", lineHeight: 1.55, marginBottom: 12 }}>
        An explanation is not a confession. It gives the reviewer the context the process data cannot show — for example, notes typed elsewhere, or help from a classmate.
      </p>
      <div className="field">
        <label htmlFor="explain-text">Your explanation</label>
        <textarea className="textarea" id="explain-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: I typed my outline in a notes app during a brownout, then pasted it back." />
      </div>
      <div id="explain-err" className="err" hidden />
      <p className="fine">Share only what you are comfortable sharing. The signal is advisory and does not change your grade.</p>
      <div className="row" style={{ marginTop: 10, gap: 6 }}>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn primary" onClick={() => {
          if (text.trim().length < 20) { toast("Write at least 20 characters so the instructor has context.", "warn"); return; }
          saveExplanation(id, text.trim());
        }}>Submit explanation</button>
      </div>
    </>
  );
}

function UserForm({ id }: { id: string }) {
  const { S } = useDemo();
  const u = S.users.find((x) => x.id === id)!;
  return (
    <form id="user-form" noValidate onSubmit={(e) => e.preventDefault()}>
      <div className="field-row two">
        <div className="field"><label htmlFor="uf-name">Display name</label><input className="input" id="uf-name" defaultValue={u.name} required /></div>
        <div className="field"><label htmlFor="uf-role">Role</label><select className="select" id="uf-role" defaultValue={u.role}>{["Administrator", "Instructor", "Student", "IT Staff"].map((r) => <option key={r}>{r}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="uf-dept">Department or program</label><input className="input" id="uf-dept" defaultValue={u.dept} /></div>
      <div className="field-row two">
        <div className="field"><label htmlFor="uf-status">Account status</label><select className="select" id="uf-status" defaultValue={u.status}><option>Active</option><option>Inactive</option></select></div>
        <div className="field"><label>Email (fixed in demo)</label><input className="input" defaultValue={u.email} disabled /></div>
      </div>
      <div id="user-form-err" className="err" hidden />
    </form>
  );
}

function fieldValue(id: string) {
  const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  return el ? el.value : "";
}
function readUserForm() {
  const u = document.getElementById("user-form");
  if (!u) return { name: "", email: "", role: "", dept: "", status: "" };
  return { name: fieldValue("uf-name"), email: fieldValue("uf-email"), role: fieldValue("uf-role"), dept: fieldValue("uf-dept"), status: fieldValue("uf-status") };
}
function readNewUserForm() {
  return { name: fieldValue("nu-name"), email: fieldValue("nu-email"), role: fieldValue("nu-role"), dept: fieldValue("nu-dept") };
}


function RecStartBody() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId);
  const courses = myCourses(S, user || null);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState(courses[0]?.id || "");
  return (
    <>
      <div className="field"><label htmlFor="rs-title">Session title</label><input className="input" id="rs-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Queue implementation walkthrough" /></div>
      <div className="field"><label htmlFor="rs-course">Course</label><select className="select" id="rs-course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>{courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}</select></div>
      <p className="fine">The recording captures code snapshots, notes and simulated output only. Students will find it in the Replay Library.</p>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn primary" onClick={() => { if (!title.trim()) { toast("Give the session a title first.", "warn"); return; } beginRecording(courseId, title.trim()); }}>Start recording</button>
      </div>
    </>
  );
}

function RecCheckpointBody() {
  const { S } = useDemo();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("Code edit");
  const [note, setNote] = useState("");
  const [code, setCode] = useState(() => {
    const proj = S.ide.files[S.ide.project] || S.ide.files.p2;
    return proj ? proj.contents[proj.active] || "" : "";
  });
  return (
    <>
      <div className="field-row two">
        <div className="field"><label htmlFor="rc-title">Step title</label><input className="input" id="rc-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add the enqueue method" /></div>
        <div className="field"><label htmlFor="rc-kind">Step type</label><select className="select" id="rc-kind" value={kind} onChange={(e) => setKind(e.target.value)}>{["Code edit", "Run output", "Instructor note", "Explanation"].map((k) => <option key={k}>{k}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="rc-note">Teaching note</label><textarea className="textarea" id="rc-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Explain what changed and why." /></div>
      <div className="field"><label htmlFor="rc-code">Code snapshot (prefilled from the open IDE file)</label><textarea className="textarea mono" id="rc-code" rows={8} value={code} onChange={(e) => setCode(e.target.value)} /></div>
      <p className="fine">Output is produced by the simulated runner, like the Coding Lab. No code is executed.</p>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn primary" onClick={() => { if (!title.trim()) { toast("Give the step a title first.", "warn"); return; } addRecordingCheckpoint({ title: title.trim(), kind, note: note.trim(), code }); }}>Capture checkpoint</button>
      </div>
    </>
  );
}
