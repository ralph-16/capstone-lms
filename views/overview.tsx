"use client";

import Link from "next/link";
import { Icon } from "@/lib/icons";
import { openModal, useDemo } from "@/lib/store";
import { INSTITUTION, TERM_LABEL } from "@/lib/seed";
import { computeSignal, d, fmtDate, fmtTime, myAssignments, myCourses, nameOf, openCases, plural, studentSubmission, fmtDateShort } from "@/lib/utils";
import { CategoryChip, CourseCard, DistRows, EmptyState, Kpi, LineChart, PageHead, PersonCell, SampleTag } from "@/components/blocks";

export function OverviewView() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId);
  if (!user) return null;
  if (user.role === "Administrator") return <AdminOverview />;
  if (user.role === "Instructor") return <InstructorOverview />;
  if (user.role === "Student") return <StudentOverview />;
  return <SystemOverview />;
}

function AdminOverview() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const enrolments = S.courses.reduce((n, c) => n + c.enrolled, 0);
  const cases = openCases(S);
  const decided = S.submissions.filter((s) => s.review && (s.review.status === "cleared" || s.review.status === "follow-up"));
  const cleared = S.submissions.filter((s) => s.review && s.review.status === "cleared").length;
  const byOutcome = { "No review yet": 0, "Needs context": 0, "Explanation received": 0, Cleared: 0, "Follow-up required": 0 };
  S.submissions.forEach((s) => {
    const st = s.review ? s.review.status : "none";
    if (st === "cleared") byOutcome.Cleared++;
    else if (st === "follow-up") byOutcome["Follow-up required"]++;
    else if (st === "needs-context") byOutcome["Needs context"]++;
    else if (st === "explanation-received") byOutcome["Explanation received"]++;
    else byOutcome["No review yet"]++;
  });

  return (
    <>
      <PageHead
        title={"Good morning, " + user.name.split(" ")[0] + "."}
        lede={<>Institution overview for <strong>{TERM_LABEL}</strong> at {INSTITUTION}.</>}
        actions={
          <>
            <Link className="btn" href="/users"><Icon name="users" />Users &amp; roles</Link>
            <Link className="btn primary" href="/activity"><Icon name="chart" />Institution report</Link>
          </>
        }
        eyebrow="Administrator overview"
      />
      {!UI.storageOK ? <div className="banner warn"><Icon name="alert" /><div><strong>Browser storage is unavailable.</strong> Changes will last only for this page session.</div></div> : null}
      <div className="grid g4">
        <Kpi label="Active courses" value={S.courses.filter((c) => c.status === "Active").length} foot="Across 4 departments" />
        <Kpi label="Enrolments" value={enrolments} foot="Seeded sections, sample counts" />
        <Kpi label="Assignments" value={S.assignments.length} foot={plural(S.submissions.length, "submission") + " seeded"} />
        <Kpi label="Cases to review" value={cases.length} foot="Advisory signals, human review only" cls={cases.length ? "warn" : ""} />
      </div>
      <div className="grid g-split" style={{ marginTop: 14 }}>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div><h3>Institution activity</h3><p className="card-sub">Learning events per week, seeded sample data</p></div>
            <SampleTag />
          </div>
          <div style={{ marginTop: 10 }}>
            <LineChart points={[84, 96, 88, 121, 132, 118, 146, 158]} labels={["Oct 20", "Oct 27", "Nov 3", "Nov 10", "Nov 17", "Nov 24", "Dec 1", "Dec 8"]} opts={{ series: "Learning events", label: "Sample weekly learning events" }} />
          </div>
        </section>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div><h3>Advisory case outcomes</h3><p className="card-sub">All submissions with a monitor setting</p></div>
            <SampleTag />
          </div>
          <div style={{ marginTop: 12 }}>
            <DistRows rows={[
              { label: "Cleared after review", value: byOutcome.Cleared, color: "#23865B" },
              { label: "Follow-up required", value: byOutcome["Follow-up required"], color: "#C44747" },
              { label: "Explanation received", value: byOutcome["Explanation received"], color: "#3E6FC7" },
              { label: "Needs context", value: byOutcome["Needs context"], color: "#B97818" },
              { label: "No review yet", value: byOutcome["No review yet"], color: "#B6BECA" },
            ]} />
          </div>
          <p className="fine">Counts cover the 8 seeded submissions. {decided.length ? "Clear rate among decided cases: " + Math.round((cleared / decided.length) * 100) + "%. " : ""} Sample data only — not an institutional measure.</p>
          <Link className="btn sm" href="/integrity" style={{ marginTop: 10 }}>Open integrity reports</Link>
        </section>
      </div>
      <div className="grid g-split" style={{ marginTop: 14 }}>
        <section className="card flush">
          <div className="row" style={{ justifyContent: "space-between", padding: "13px 15px" }}>
            <div><h3>Recent activity</h3><p className="card-sub">Append-oriented demo history</p></div>
            <Link className="linkbtn" href="/audit">View audit log →</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Actor</th><th>Action</th><th>Record</th><th>When</th></tr></thead>
              <tbody>
                {S.audit.slice(0, 5).map((e) => (
                  <tr key={e.id}>
                    <td><PersonCell S={S} userId={e.actorId} sub={e.role} /></td>
                    <td>{e.action}</td>
                    <td style={{ color: "var(--ink-soft)" }}>{e.record}</td>
                    <td className="tnum">{fmtTime(e.at)}<div style={{ fontSize: 10, color: "var(--muted)" }}>{fmtDateShort(e.at)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
        </section>
        <div className="stack">
          <section className="card">
            <h3>Quick links</h3>
            <div className="stack" style={{ marginTop: 9 }}>
              <Link className="btn" href="/courses" style={{ justifyContent: "flex-start" }}><Icon name="book" />Course catalogue</Link>
              <Link className="btn" href="/users" style={{ justifyContent: "flex-start" }}><Icon name="users" />Users &amp; role oversight</Link>
              <Link className="btn" href="/settings" style={{ justifyContent: "flex-start" }}><Icon name="lock" />Privacy &amp; settings</Link>
            </div>
          </section>
          <section className="card">
            <h3>Demo boundary</h3>
            <p className="card-sub" style={{ marginTop: 4 }}>This prototype covers identity, courses and assignments, advisory writing review, the coding lab with simulated runner, session replay, reports, audit and privacy settings.</p>
            <p className="fine" style={{ marginTop: 8 }}>Not in this prototype: automated grading, Git integration, LTI 1.3, institutional SSO, and network/SQL lab simulators.</p>
          </section>
        </div>
      </div>
    </>
  );
}

function InstructorOverview() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const courses = myCourses(S, user);
  const courseIds = courses.map((c) => c.id);
  const assigns = S.assignments.filter((a) => courseIds.includes(a.courseId));
  const subs = S.submissions.filter((s) => {
    const a = S.assignments.find((x) => x.id === s.assignmentId);
    return a && courseIds.includes(a.courseId);
  });
  const queue = subs
    .filter((s) => {
      const sig = computeSignal(s.events);
      return sig.category !== "low" && (!s.review || s.review.status !== "cleared");
    })
    .sort((a, b) => d(b.updatedAt).getTime() - d(a.updatedAt).getTime());
  const sessions = S.sessions.filter((s) => courseIds.includes(s.courseId));
  const upcoming = assigns.slice().sort((a, b) => d(a.due).getTime() - d(b.due).getTime()).slice(0, 4);

  return (
    <>
      <PageHead
        title={"Good morning, " + user.name.split(" ")[0] + "."}
        lede={"Your teaching workspace for " + TERM_LABEL + "."}
        actions={
          <>
            <button className="btn" onClick={() => openModal({ kind: "assignment-form", id: null })}><Icon name="plus" />New assignment</button>
            <Link className="btn primary" href="/integrity"><Icon name="shield" />Review queue</Link>
          </>
        }
        eyebrow="Instructor overview"
      />
      <div className="grid g4">
        <Kpi label="My courses" value={courses.length} foot={courses.map((c) => c.code).join(" · ")} />
        <Kpi label="Active assignments" value={assigns.length} foot={plural(subs.length, "seeded submission")} />
        <Kpi label="To review" value={queue.length} foot="Advisory signals or explanations" cls={queue.length ? "warn" : ""} />
        <Kpi label="Coding sessions" value={sessions.length} foot="Replay checkpoints available" />
      </div>
      <div className="grid g-split" style={{ marginTop: 14 }}>
        <section className="card flush">
          <div className="row" style={{ justifyContent: "space-between", padding: "13px 15px" }}>
            <div><h3>Needs your attention</h3><p className="card-sub">Advisory signals and student explanations</p></div>
            <Link className="linkbtn" href="/integrity">Open queue →</Link>
          </div>
          {queue.length ? queue.slice(0, 5).map((s) => {
            const a = S.assignments.find((x) => x.id === s.assignmentId);
            const sig = computeSignal(s.events);
            return (
              <button key={s.id} className="list-row" onClick={() => openModal({ kind: "case", id: s.id })}>
                <span className="avatar" aria-hidden="true">{nameOf(S, s.studentId).split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
                <span className="body"><strong>{s.title}</strong><span>{nameOf(S, s.studentId)} · {a ? a.title : ""}</span></span>
                <span className="right"><CategoryChip category={sig.category} /><span style={{ fontSize: 10.5, color: "var(--muted)" }}>{s.explanation ? "Explanation received" : "No explanation yet"}</span></span>
              </button>
            );
          }) : <EmptyState title="Nothing needs review" msg="No advisory signals are waiting. New signals appear here after a submission." />}
        </section>
        <div className="stack">
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between" }}><h3>Upcoming due dates</h3><SampleTag /></div>
            <div className="stack" style={{ marginTop: 10 }}>
              {upcoming.map((a) => {
                const c = S.courses.find((x) => x.id === a.courseId);
                return (
                  <button key={a.id} className="list-row" style={{ padding: "8px 0", border: 0 }} onClick={() => openModal({ kind: "assignment", id: a.id })}>
                    <span className="body"><strong>{a.title}</strong><span>{c ? c.code : ""} · {fmtDate(a.due)}</span></span>
                    <span className="right"><span className={"chip " + (a.status === "Closed" ? "neutral" : a.status === "Due soon" ? "warn" : "info")}>{a.status}</span></span>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="card">
            <h3>Recent coding activity</h3>
            <div className="stack" style={{ marginTop: 8 }}>
              {sessions.map((s) => (
                <button key={s.id} className="list-row" style={{ padding: "8px 0", border: 0 }} onClick={() => openModal({ kind: "session", id: s.id })}>
                  <span className="body"><strong>{s.title}</strong><span>{(S.courses.find((c) => c.id === s.courseId) || { code: "" }).code} · {plural(s.checkpoints.length, "checkpoint")}</span></span>
                  <span className="right mono" style={{ fontSize: 10.5, color: "var(--muted)" }}>{s.duration}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function StudentOverview() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const courses = myCourses(S, user);
  const assigns = myAssignments(S, user);
  const draftKey = Object.keys(S.drafts).find((k) => k.split(":")[1] === user.id);
  const draft = draftKey ? S.drafts[draftKey] : null;
  const draftAssign = draftKey ? S.assignments.find((a) => a.id === draftKey.split(":")[0]) : null;
  const upcoming = assigns
    .filter((a) => !studentSubmission(S, a.id, user.id) && a.status !== "Closed")
    .sort((a, b) => d(a.due).getTime() - d(b.due).getTime())
    .slice(0, 3);
  const progressKeys = Object.keys(S.progress);
  const resumeId = progressKeys[0];
  const resume = resumeId ? S.sessions.find((s) => s.id === resumeId) : S.sessions[0];
  const myCases = S.submissions.filter((s) => s.studentId === user.id && s.review && s.review.status !== "none" && s.review.status !== "cleared");

  return (
    <>
      <PageHead
        title={"Hi " + user.name.split(" ")[0] + "."}
        lede={"You are enrolled in " + plural(courses.length, "course") + " for " + TERM_LABEL + "."}
        actions={
          <>
            <Link className="btn" href="/writing"><Icon name="pen" />Continue writing</Link>
            <Link className="btn primary" href="/coding"><Icon name="code" />Open coding lab</Link>
          </>
        }
        eyebrow="Student overview"
      />
      <div className="grid g-split">
        <div className="stack">
          <section className="card" style={{ background: "linear-gradient(180deg,#FFFFFF 0%,#FAFBFF 100%)" }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div><h3>Continue learning</h3><p className="card-sub">Pick up where you left off</p></div>
              {draft ? <span className="chip info"><span className="dot" />Draft saved {fmtTime(draft.savedAt || new Date().toISOString())}</span> : null}
            </div>
            <div className="stack" style={{ marginTop: 11 }}>
              {draft ? (
                <Link className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 10 }} href="/writing">
                  <span style={{ color: "var(--brand-blue)" }}><Icon name="pen" /></span>
                  <span className="body"><strong>{draft.title}</strong><span>{draftAssign ? draftAssign.title : ""} · {plural(draft.html.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length, "word")}</span></span>
                  <span className="right"><Icon name="right" /></span>
                </Link>
              ) : null}
              <Link className="list-row" style={{ border: "1px solid var(--line)", borderRadius: 10 }} href="/replay">
                <span style={{ color: "var(--brand-blue)" }}><Icon name="play" /></span>
                <span className="body"><strong>Resume replay: {resume ? resume.title : "Replay library"}</strong><span>{resume ? "Step " + ((S.progress[resume.id] || { step: 0 }).step + 1) + " of " + resume.checkpoints.length : "Open the library"}</span></span>
                <span className="right"><Icon name="right" /></span>
              </Link>
            </div>
          </section>
          <div className="grid g2">
            {courses.map((c) => <CourseCard key={c.id} S={S} course={c} />)}
          </div>
        </div>
        <div className="stack">
          <section className="card flush">
            <div style={{ padding: "13px 15px" }}><h3>Upcoming work</h3><p className="card-sub">Due dates in Asia/Manila</p></div>
            {upcoming.length ? upcoming.map((a) => (
              <button key={a.id} className="list-row" onClick={() => openModal({ kind: "assignment", id: a.id })}>
                <span className="body"><strong>{a.title}</strong><span>{fmtDate(a.due)} · {a.type}</span></span>
                <span className="right"><span className={"chip " + (a.status === "Due soon" ? "warn" : "info")}>{a.status}</span></span>
              </button>
            )) : <EmptyState title="No open work" msg="Every open assignment has a submission." />}
          </section>
          {myCases.length ? (
            <section className="card" style={{ borderColor: "#D9E6FC", background: "#F7FAFF" }}>
              <h3 style={{ display: "flex", gap: 7, alignItems: "center" }}><Icon name="info" />Advisory signal on your work</h3>
              <p style={{ fontSize: 11.5, color: "var(--ink-soft)", marginTop: 5, lineHeight: 1.5 }}>{myCases.length} of your submissions has an open advisory signal. A signal is not a grade and not a finding. You can read the reasons and add an explanation.</p>
              <Link className="btn sm" style={{ marginTop: 9 }} href="/writing">See the reasons</Link>
            </section>
          ) : (
            <section className="card">
              <h3 style={{ display: "flex", gap: 7, alignItems: "center" }}><Icon name="shield" />Writing process notice</h3>
              <p style={{ fontSize: 11.5, color: "var(--ink-soft)", marginTop: 5, lineHeight: 1.5 }}>Advisory monitoring is on for most writing assignments. It records drafting events only inside this editor. You can see every recorded event and the reasons for any signal.</p>
              <Link className="btn sm" style={{ marginTop: 9 }} href="/activity">My activity</Link>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function SystemOverview() {
  const { S } = useDemo();
  const active = S.users.filter((u) => u.status === "Active").length;
  const signins = S.audit.filter((e) => /Signed in/i.test(e.action));
  return (
    <>
      <PageHead
        title="System overview"
        lede={"Demonstration environment status for " + INSTITUTION + ". Every indicator on this page is simulated."}
        actions={
          <>
            <Link className="btn" href="/audit"><Icon name="list" />Audit log</Link>
            <Link className="btn primary" href="/security"><Icon name="lock" />Security settings</Link>
          </>
        }
        eyebrow="IT staff"
      />
      <div className="banner neutral"><Icon name="info" /><div><strong>Demo environment.</strong> Status cards describe design requirements, not live infrastructure. This app runs entirely in your browser and talks to no server.</div></div>
      <div className="grid g4">
        <Kpi label="Environment" value="Demo" foot="Static app, local browser storage" cls="warn" />
        <Kpi label="Demo users" value={active + " / " + S.users.length} foot="Active / total seeded accounts" />
        <Kpi label="Audit events" value={S.audit.length} foot="Local, append-oriented demo list" />
        <Kpi label="Integrations" value="0 live" foot="All connectors unconfigured" cls="warn" />
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <section className="card flush">
          <div style={{ padding: "13px 15px" }}><h3>Recent sign-ins</h3><p className="card-sub">Simulated authentication events</p></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>User</th><th>Result</th><th>When</th></tr></thead>
              <tbody>
                {signins.length ? signins.slice(0, 6).map((e) => (
                  <tr key={e.id}>
                    <td><PersonCell S={S} userId={e.actorId} sub={e.role} /></td>
                    <td><span className="chip success"><span className="dot" />{e.status}</span></td>
                    <td className="tnum">{fmtDate(e.at)}</td>
                  </tr>
                )) : <tr><td colSpan={3} className="muted">No sign-ins recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
        </section>
        <section className="card">
          <h3>Configuration shortcuts</h3>
          <div className="stack" style={{ marginTop: 9 }}>
            <Link className="btn" href="/access" style={{ justifyContent: "flex-start" }}><Icon name="users" />User access &amp; status</Link>
            <Link className="btn" href="/integrations" style={{ justifyContent: "flex-start" }}><Icon name="plug" />Integration status</Link>
            <Link className="btn" href="/security" style={{ justifyContent: "flex-start" }}><Icon name="lock" />Security demonstration settings</Link>
            <Link className="btn" href="/audit" style={{ justifyContent: "flex-start" }}><Icon name="list" />Append-oriented audit history</Link>
          </div>
        </section>
      </div>
    </>
  );
}

