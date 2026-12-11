"use client";

import { Icon } from "@/lib/icons";
import { clearFilters, exportIntegrityCSV, openModal, setFilter, useDemo } from "@/lib/store";
import { computeSignal, fmtDT, myCourses, nameOf, plural, reviewLabel } from "@/lib/utils";
import { CategoryChip, EmptyState, Kpi, PageHead, PersonCell, ReviewChip } from "@/components/blocks";

export function IntegrityView() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const isAdmin = user.role === "Administrator";
  let scope = S.submissions.slice();
  if (!isAdmin) {
    const ids = myCourses(S, user).map((c) => c.id);
    scope = S.submissions.filter((s) => {
      const a = S.assignments.find((x) => x.id === s.assignmentId);
      return a && ids.includes(a.courseId);
    });
  }
  const f = UI.filters;
  const q = (f.q || "").toLowerCase();
  const list = scope
    .filter((s) => {
      const sig = computeSignal(s.events);
      const st = s.review ? s.review.status : "none";
      if (q && !(s.title + " " + nameOf(S, s.studentId)).toLowerCase().includes(q)) return false;
      if (f.band && sig.category !== f.band) return false;
      if (f.review && st !== f.review) return false;
      if (f.explained === "yes" && !s.explanation) return false;
      if (f.explained === "no" && s.explanation) return false;
      return true;
    })
    .sort((a, b) => computeSignal(b.events).score - computeSignal(a.events).score);

  const all = scope.map((s) => ({ s, sig: computeSignal(s.events) }));
  const elevated = all.filter((x) => x.sig.category === "elevated").length;
  const review = all.filter((x) => x.sig.category === "review").length;
  const cleared = all.filter((x) => x.s.review && x.s.review.status === "cleared").length;
  const decided = all.filter((x) => x.s.review && (x.s.review.status === "cleared" || x.s.review.status === "follow-up")).length;
  const pending = all.filter((x) => x.sig.category !== "low" && (!x.s.review || x.s.review.status === "none")).length;

  return (
    <>
      <PageHead
        title={isAdmin ? "Integrity reports" : "Integrity review"}
        lede={"Advisory writing-process signals across " + (isAdmin ? "the institution" : "your courses") + ". Every case is human-reviewed. No signal changes a grade."}
        actions={
          <>
            {isAdmin ? <button className="btn" onClick={exportIntegrityCSV}><Icon name="download" />Export CSV</button> : null}
            <button className="btn" onClick={() => openModal({ kind: "monitor-info" })}><Icon name="info" />How signals work</button>
          </>
        }
        eyebrow={isAdmin ? "Administrator reports" : "Review queue"}
      />
      <div className="grid g4">
        <Kpi label="Elevated signals" value={elevated} foot="Score 60 and above" cls={elevated ? "warn" : ""} />
        <Kpi label="Review suggested" value={review} foot="Score 30 to 59" />
        <Kpi label="Awaiting review" value={pending} foot="No review recorded yet" cls={pending ? "warn" : ""} />
        <Kpi label="Clear rate" value={decided ? Math.round((cleared / decided) * 100) + "%" : "—"} foot={cleared + " of " + decided + " decided cases"} />
      </div>
      <div className="banner neutral" style={{ marginTop: 14 }}>
        <Icon name="shield" />
        <div><strong>Advisory only.</strong> Scores come from transparent demo rules (large insertions, drafting window, revision count). They are not AI-detection results and are not evidence of misconduct.</div>
      </div>
      <div className="toolbar card" style={{ borderRadius: "var(--r-md)", marginBottom: 14 }}>
        <input className="input grow" id="f-int-q" placeholder="Search student or document title" value={f.q || ""} onChange={(e) => setFilter("q", e.target.value)} aria-label="Search cases" />
        <select className="select" id="f-int-band" value={f.band || ""} onChange={(e) => setFilter("band", e.target.value)} aria-label="Filter by signal band">
          <option value="">Any signal band</option>
          <option value="low">Low signal</option>
          <option value="review">Review suggested</option>
          <option value="elevated">Elevated signal</option>
        </select>
        <select className="select" id="f-int-review" value={f.review || ""} onChange={(e) => setFilter("review", e.target.value)} aria-label="Filter by review state">
          <option value="">Any review state</option>
          {["none", "needs-context", "explanation-received", "cleared", "follow-up"].map((k) => <option key={k} value={k}>{reviewLabel(k)}</option>)}
        </select>
        <select className="select" id="f-int-expl" value={f.explained || ""} onChange={(e) => setFilter("explained", e.target.value)} aria-label="Filter by student explanation">
          <option value="">Explanation: any</option>
          <option value="yes">Explanation received</option>
          <option value="no">No explanation</option>
        </select>
        {q || f.band || f.review || f.explained ? <button className="btn sm" onClick={clearFilters}>Clear</button> : null}
      </div>
      {list.length ? (
        <section className="card flush">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Document</th><th>Advisory signal</th><th>Explanation</th><th>Review</th><th></th></tr></thead>
              <tbody>
                {list.map((s) => {
                  const sig = computeSignal(s.events);
                  const a = S.assignments.find((x) => x.id === s.assignmentId);
                  const c = a ? S.courses.find((x) => x.id === a.courseId) : null;
                  return (
                    <tr key={s.id}>
                      <td><PersonCell S={S} userId={s.studentId} sub={c ? c.code : ""} /></td>
                      <td>
                        <button className="linkbtn" onClick={() => openModal({ kind: "case", id: s.id })}>{s.title}</button>
                        <div style={{ fontSize: 10.5, color: "var(--muted)" }}>{a ? a.title : ""}</div>
                      </td>
                      <td><CategoryChip category={sig.category} /><div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>{sig.score}/100 advisory</div></td>
                      <td>{s.explanation ? <span className="chip info"><span className="dot" />Received</span> : <span className="chip neutral">None</span>}</td>
                      <td><ReviewChip status={s.review ? s.review.status : "none"} /></td>
                      <td><button className="btn sm" onClick={() => openModal({ kind: "case", id: s.id })}>Review</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="scroll-cue">Scroll the table sideways to see all columns.</div>
        </section>
      ) : (
        <div className="card">
          <EmptyState title="No cases match these filters" msg="Try clearing one filter. Low-signal submissions do not need review." action={<button className="btn sm" onClick={clearFilters}>Clear filters</button>} />
        </div>
      )}
      <p className="fine" style={{ marginTop: 12 }}>Demo activity history and scores are stored locally in this browser. They are sample records, not institutional findings.</p>
    </>
  );
}
