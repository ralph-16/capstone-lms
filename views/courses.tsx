"use client";

import { Icon } from "@/lib/icons";
import { openModal, setFilter, clearFilters, useDemo } from "@/lib/store";
import { INSTITUTION, TERM_LABEL } from "@/lib/seed";
import { myCourses } from "@/lib/utils";
import { CourseCard, EmptyState, PageHead } from "@/components/blocks";

export function CoursesView() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const f = UI.filters;
  const q = (f.q || "").toLowerCase();
  const all = myCourses(S, user);
  const list = all.filter((c) => {
    if (q && !(c.code + " " + c.title + " " + c.section).toLowerCase().includes(q)) return false;
    if (f.section && c.section !== f.section) return false;
    if (f.status && c.status !== f.status) return false;
    if (f.dept && c.dept !== f.dept) return false;
    return true;
  });
  const sections = Array.from(new Set(all.map((c) => c.section)));
  const depts = Array.from(new Set(all.map((c) => c.dept)));

  return (
    <>
      <PageHead
        title={user.role === "Student" ? "My courses" : "Course catalogue"}
        lede={user.role === "Student" ? "Your enrolled sections for " + TERM_LABEL + "." : "Courses assigned to you and the sections they cover."}
        actions={user.role === "Instructor" || user.role === "Administrator" ? <button className="btn primary" onClick={() => openModal({ kind: "course-form", id: null })}><Icon name="plus" />New course</button> : null}
        eyebrow={INSTITUTION}
      />
      <div className="toolbar card" style={{ borderRadius: "var(--r-md)", marginBottom: 14 }}>
        <input className="input grow" id="f-course-q" placeholder="Search course code, title or section" value={f.q || ""} onChange={(e) => setFilter("q", e.target.value)} aria-label="Search courses" />
        <select className="select" id="f-course-section" value={f.section || ""} onChange={(e) => setFilter("section", e.target.value)} aria-label="Filter by section">
          <option value="">All sections</option>
          {sections.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="select" id="f-course-dept" value={f.dept || ""} onChange={(e) => setFilter("dept", e.target.value)} aria-label="Filter by department">
          <option value="">All departments</option>
          {depts.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="select" id="f-course-status" value={f.status || ""} onChange={(e) => setFilter("status", e.target.value)} aria-label="Filter by status">
          <option value="">Any status</option>
          <option>Active</option>
          <option>Archived</option>
        </select>
        {q || f.section || f.dept || f.status ? <button className="btn sm" onClick={clearFilters}>Clear</button> : null}
      </div>
      {list.length ? (
        <div className="grid g3">
          {list.map((c) => <CourseCard key={c.id} S={S} course={c} />)}
        </div>
      ) : (
        <div className="card">
          <EmptyState title="No courses match these filters" msg="Try clearing one filter or searching a different course code." action={<button className="btn sm" onClick={clearFilters}>Clear filters</button>} />
        </div>
      )}
    </>
  );
}
