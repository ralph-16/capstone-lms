"use client";

import { Icon } from "@/lib/icons";
import { exportAssignmentsCSV, openModal, setFilter, useDemo } from "@/lib/store";
import { TERM_LABEL } from "@/lib/seed";
import { computeSignal, fmtDate, myCourses } from "@/lib/utils";
import { BarChart, DistRows, EmptyState, Kpi, PageHead, SampleTag } from "@/components/blocks";

export function ReportsView() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const courses = myCourses(S, user);
  const courseIds = courses.map((c) => c.id);
  const assigns = S.assignments.filter((a) => courseIds.includes(a.courseId));
  const f = UI.filters;
  const scopeAssigns = f.course ? assigns.filter((a) => a.id === f.course) : assigns;
  const scope = S.submissions.filter((s) => scopeAssigns.some((a) => a.id === s.assignmentId));
  const bands = { low: 0, review: 0, elevated: 0 };
  scope.forEach((s) => { bands[computeSignal(s.events).category]++; });
  const outcomes = { none: 0, "needs-context": 0, "explanation-received": 0, cleared: 0, "follow-up": 0 } as Record<string, number>;
  S.submissions.forEach((s) => { outcomes[(s.review && s.review.status) || "none"]++; });
  const decided = outcomes.cleared + outcomes["follow-up"];

  return (
    <>
      <PageHead
        title="Reports"
        lede="Submission and advisory-signal summaries for your courses. Every figure comes from seeded demo data."
        actions={<button className="btn primary" onClick={() => exportAssignmentsCSV(null)}><Icon name="download" />Export CSV</button>}
        eyebrow="Instructor reports"
      />
      <div className="toolbar card" style={{ borderRadius: "var(--r-md)", marginBottom: 14 }}>
        <select className="select" id="f-report-course" value={f.course || ""} onChange={(e) => setFilter("course", e.target.value)} aria-label="Filter by assignment">
          <option value="">All assignments</option>
          {assigns.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
        <span className="chip neutral">{TERM_LABEL}</span>
        <SampleTag />
      </div>
      <div className="grid g4">
        <Kpi label="Submissions" value={scope.length} foot="Seeded records in scope" />
        <Kpi label="Average words" value={scope.length ? Math.round(scope.reduce((n, s) => n + s.words, 0) / scope.length) : 0} foot="Across selected submissions" />
        <Kpi label="Signals raised" value={bands.review + bands.elevated} foot="Review suggested or elevated" />
        <Kpi label="Avg. verification" value="2.4 days" foot="Sample value only, not measured" cls="warn" />
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}><h3>Advisory signal distribution</h3><SampleTag /></div>
          <div style={{ marginTop: 10 }}>
            <BarChart
              rows={[
                { label: "Low signal", short: "Low", value: bands.low, color: "#94A3B8" },
                { label: "Review suggested", short: "Review", value: bands.review, color: "#8A5A10" },
                { label: "Elevated signal", short: "Elevated", value: bands.elevated, color: "#2563EB" },
              ]}
              opts={{ label: "Advisory signal distribution", note: "Counts of submissions by advisory band. Sample data." }}
            />
          </div>
          <p className="fine">Bands come from the documented demo rules. They are not AI-detection results.</p>
        </section>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between" }}><h3>Review outcomes</h3><SampleTag /></div>
          <div style={{ marginTop: 12 }}>
            <DistRows rows={[
              { label: "No review yet", value: outcomes.none, color: "#94A3B8" },
              { label: "Needs context", value: outcomes["needs-context"], color: "#8A5A10" },
              { label: "Explanation received", value: outcomes["explanation-received"], color: "#2E5C8A" },
              { label: "Cleared", value: outcomes.cleared, color: "#146B49" },
              { label: "Follow-up required", value: outcomes["follow-up"], color: "#B42318" },
            ]} />
          </div>
          <p className="fine">{decided ? "Clear rate among decided cases: " + Math.round((outcomes.cleared / decided) * 100) + "%. " : ""}Sample data, all courses.</p>
        </section>
      </div>
      <section className="card flush" style={{ marginTop: 14 }}>
        <div style={{ padding: "13px 15px" }}><h3>Per-assignment summary</h3><p className="card-sub">Submissions, signals and review state</p></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Assignment</th><th>Course</th><th>Due</th><th>Seeded submissions</th><th>Signals</th><th>Cleared</th><th></th></tr></thead>
            <tbody>
              {scopeAssigns.length ? scopeAssigns.map((a) => {
                const c = S.courses.find((x) => x.id === a.courseId);
                const subs = S.submissions.filter((s) => s.assignmentId === a.id);
                const sig = subs.filter((s) => computeSignal(s.events).category !== "low").length;
                const cleared = subs.filter((s) => s.review && s.review.status === "cleared").length;
                return (
                  <tr key={a.id}>
                    <td><button className="linkbtn" onClick={() => openModal({ kind: "assignment", id: a.id })}>{a.title}</button></td>
                    <td><span className="mono" style={{ fontSize: 11 }}>{c ? c.code : ""}</span></td>
                    <td className="tnum">{fmtDate(a.due)}</td>
                    <td><span className="mono">{a.submissionCount}</span></td>
                    <td><span className="mono">{sig}</span></td>
                    <td><span className="mono">{cleared}</span></td>
                    <td><button className="btn sm" onClick={() => openModal({ kind: "assignment", id: a.id })}>Open</button></td>
                  </tr>
                );
              }) : <tr><td colSpan={7}><EmptyState title="No assignments in scope" msg="Clear the filter to see all assignments." /></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
      </section>
      <p className="fine" style={{ marginTop: 12 }}>“Seeded submissions” is the number set on each assignment record, not a live count. Exports and all figures reflect fictional demo data.</p>
    </>
  );
}
