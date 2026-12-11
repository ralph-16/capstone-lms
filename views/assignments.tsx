"use client";

import { Icon } from "@/lib/icons";
import { clearFilters, exportAssignmentsCSV, openModal, setFilter, useDemo } from "@/lib/store";
import { dueState, fmtDate, fmtTime, myAssignments, myCourses } from "@/lib/utils";
import { EmptyState, PageHead } from "@/components/blocks";

export function AssignmentsView() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const f = UI.filters;
  const q = (f.q || "").toLowerCase();
  const scope = myAssignments(S, user);
  const courseIds = myCourses(S, user).map((c) => c.id);
  const list = scope.filter((a) => {
    if (q && !(a.title + " " + a.type).toLowerCase().includes(q)) return false;
    if (f.course && a.courseId !== f.course) return false;
    if (f.type && a.type !== f.type) return false;
    if (f.monitor === "on" && !a.monitor) return false;
    if (f.monitor === "off" && a.monitor) return false;
    if (f.status && dueState(S, a, S.sessionUserId).key !== f.status) return false;
    return true;
  });
  const types = Array.from(new Set(scope.map((a) => a.type)));
  const courses = S.courses.filter((c) => courseIds.includes(c.id));

  return (
    <>
      <PageHead
        title={user.role === "Student" ? "My assignments" : "Assignments"}
        lede={user.role === "Student" ? "All work set for your enrolled courses." : "Set work, monitor settings, and submissions for your courses."}
        actions={
          user.role === "Instructor" ? (
            <>
              <button className="btn" onClick={() => exportAssignmentsCSV(null)}><Icon name="download" />Export CSV</button>
              <button className="btn primary" onClick={() => openModal({ kind: "assignment-form", id: null })}><Icon name="plus" />New assignment</button>
            </>
          ) : null
        }
        eyebrow={user.role === "Student" ? "Student work" : "Coursework"}
      />
      <div className="toolbar card" style={{ borderRadius: "var(--r-md)", marginBottom: 14 }}>
        <input className="input grow" id="f-assign-q" placeholder="Search assignments" value={f.q || ""} onChange={(e) => setFilter("q", e.target.value)} aria-label="Search assignments" />
        <select className="select" id="f-assign-course" value={f.course || ""} onChange={(e) => setFilter("course", e.target.value)} aria-label="Filter by course">
          <option value="">All courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
        </select>
        <select className="select" id="f-assign-type" value={f.type || ""} onChange={(e) => setFilter("type", e.target.value)} aria-label="Filter by type">
          <option value="">Any type</option>
          {types.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="select" id="f-assign-status" value={f.status || ""} onChange={(e) => setFilter("status", e.target.value)} aria-label="Filter by deadline state">
          <option value="">Any deadline state</option>
          <option value="open">Open</option>
          <option value="soon">Due soon</option>
          <option value="submitted">Submitted</option>
          <option value="closed">Closed</option>
        </select>
        <select className="select" id="f-assign-monitor" value={f.monitor || ""} onChange={(e) => setFilter("monitor", e.target.value)} aria-label="Filter by monitor setting">
          <option value="">Monitor: any</option>
          <option value="on">Monitor on</option>
          <option value="off">Monitor off</option>
        </select>
        {q || f.course || f.type || f.status || f.monitor ? <button className="btn sm" onClick={clearFilters}>Clear</button> : null}
      </div>
      {list.length ? (
        <section className="card flush">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Assignment</th><th>Course</th><th>Type</th><th>Due</th><th>Monitor</th><th>{user.role === "Student" ? "Your state" : "Submissions"}</th><th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((a) => {
                  const c = S.courses.find((x) => x.id === a.courseId);
                  const st = dueState(S, a, S.sessionUserId);
                  return (
                    <tr key={a.id}>
                      <td><button className="linkbtn" onClick={() => openModal({ kind: "assignment", id: a.id })}>{a.title}</button></td>
                      <td><span className="mono" style={{ fontSize: 11 }}>{c ? c.code : ""}</span></td>
                      <td>{a.type}</td>
                      <td className="tnum"><span className="nowrap">{fmtDate(a.due)}</span><div style={{ fontSize: 10.5, color: "var(--muted)" }}>{fmtTime(a.due)}</div></td>
                      <td>{a.monitor ? <span className="chip info" title="Advisory writing-process monitor enabled"><span className="dot" />Advisory on</span> : <span className="chip neutral">Off</span>}</td>
                      <td>
                        {user.role === "Student" ? (
                          <span className={"chip " + st.chip}><span className="dot" />{st.label}</span>
                        ) : (
                          <><span className="mono">{a.submissionCount}</span> <span style={{ fontSize: 10.5, color: "var(--muted)" }}>seeded</span></>
                        )}
                      </td>
                      <td><button className="btn sm" onClick={() => openModal({ kind: "assignment", id: a.id })}>{user.role === "Student" ? "Open" : "View"}</button></td>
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
          <EmptyState title="No assignments match these filters" msg="Try clearing one filter, or search a different assignment title." action={<button className="btn sm" onClick={clearFilters}>Clear filters</button>} />
        </div>
      )}
    </>
  );
}
