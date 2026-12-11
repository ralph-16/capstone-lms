import type { ReactNode } from "react";
import { Icon } from "@/lib/icons";
import { openModal } from "@/lib/store";
import type { Assignment, Course, DemoState } from "@/lib/types";
import { fmtDate, fmtTime, initials, nameOf, plural, dueState, studentSubmission, computeSignal, getUser } from "@/lib/utils";

export function PageHead({ title, lede, actions, eyebrow }: { title: ReactNode; lede?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <h1>{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

export function Kpi({ label, value, foot, cls }: { label: string; value: ReactNode; foot?: ReactNode; cls?: string }) {
  return (
    <div className="card kpi">
      <span className="lab">{label}</span>
      <span className="val">{value}</span>
      {foot ? <span className={"foot " + (cls || "")}>{foot}</span> : null}
    </div>
  );
}

export function EmptyState({ title, msg, action }: { title: string; msg: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <Icon name="search" />
      <strong>{title}</strong>
      <p>{msg}</p>
      {action || null}
    </div>
  );
}

export function SampleTag() {
  return (
    <span className="chip neutral" title="Fictional sample data for this prototype">
      Sample data
    </span>
  );
}

export function Avatar({ user, className }: { user?: { name: string } | null; className?: string }) {
  return (
    <span className={"avatar " + (className || "")} aria-hidden="true">
      {initials(user ? user.name : "?")}
    </span>
  );
}

export function PersonCell({ S, userId, sub }: { S: DemoState; userId: string; sub?: string }) {
  const u = getUser(S, userId);
  return (
    <div className="row" style={{ gap: 7, flexWrap: "nowrap" }}>
      <Avatar user={u} />
      <div style={{ minWidth: 0 }}>
        <div className="strong" style={{ fontSize: 12.5, whiteSpace: "nowrap" }}>
          {u ? u.name : "Unknown"}
        </div>
        {sub ? <div style={{ fontSize: 10.5, color: "var(--muted)" }}>{sub}</div> : null}
      </div>
    </div>
  );
}

export function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="progress">
      <i style={{ width: Math.max(0, Math.min(100, pct)) + "%" }} />
    </div>
  );
}

export function Chip({ tone, children, dot, title }: { tone: string; children: ReactNode; dot?: boolean; title?: string }) {
  return (
    <span className={"chip " + tone} title={title}>
      {dot ? <span className="dot" /> : null}
      {children}
    </span>
  );
}

export function CategoryChip({ category }: { category: string }) {
  const tone = category === "elevated" ? "violet" : category === "review" ? "warn" : "neutral";
  const label = category === "elevated" ? "Elevated signal" : category === "review" ? "Review suggested" : "Low signal";
  return (
    <span className={"chip " + tone}>
      <span className="dot" />
      {label}
    </span>
  );
}

export function ReviewChip({ status }: { status: string }) {
  const map: Record<string, string> = { cleared: "success", "explanation-received": "info", "needs-context": "warn", "follow-up": "danger", none: "neutral", pending: "neutral" };
  const labels: Record<string, string> = { none: "No review yet", pending: "Awaiting review", "needs-context": "Needs context", "explanation-received": "Explanation received", cleared: "Cleared", "follow-up": "Follow-up required" };
  return (
    <span className={"chip " + (map[status] || "neutral")}>
      <span className="dot" />
      {labels[status] || "Awaiting review"}
    </span>
  );
}

export function RoleChip({ role }: { role: string }) {
  const cls = role === "Administrator" ? "solid" : role === "Instructor" ? "violet" : role === "Student" ? "info" : "neutral";
  return <span className={"chip " + cls}>{role}</span>;
}

export function AssignmentStatusChip({ S, assignment }: { S: DemoState; assignment: Assignment }) {
  const st = dueState(S, assignment, S.sessionUserId);
  return (
    <span className={"chip " + st.chip}>
      <span className="dot" />
      {st.label}
    </span>
  );
}

export function CourseCard({ S, course }: { S: DemoState; course: Course }) {
  const inst = getUser(S, course.instructorId);
  const subs = S.assignments.filter((a) => a.courseId === course.id).length;
  return (
    <button className="course-card" onClick={() => openModal({ kind: "course", id: course.id })}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="code">{course.code}</span>
        {course.status === "Active" ? (
          <span className="chip success">
            <span className="dot" />
            Active
          </span>
        ) : (
          <span className="chip neutral">
            <span className="dot" />
            {course.status}
          </span>
        )}
      </div>
      <h3>{course.title}</h3>
      <div className="meta">
        <span>{course.section}</span>
        <span>{course.dept}</span>
        <span>{plural(subs, "assignment")}</span>
      </div>
      <div className="foot">
        <span className="avatar" style={{ width: 22, height: 22, fontSize: 9 }}>
          {initials(inst ? inst.name : "?")}
        </span>
        <span>{inst ? inst.name : "Unassigned"}</span>
        <span className="spacer" />
        <span>{course.enrolled} enrolled</span>
      </div>
    </button>
  );
}

export function LineChart({ points, labels, opts }: { points: number[]; labels: string[]; opts?: { height?: number; series?: string; label?: string } }) {
  const w = 520;
  const h = (opts && opts.height) || 150;
  const padX = 26;
  const padY = 18;
  const max = Math.max.apply(null, points) * 1.15 || 1;
  const stepX = (w - padX * 2) / Math.max(1, points.length - 1);
  const coords = points.map((v, i) => [padX + i * stepX, h - padY - (v / max) * (h - padY * 2)]);
  const line = coords.map((c, i) => (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1)).join(" ");
  const area = line + " L" + coords[coords.length - 1][0].toFixed(1) + " " + (h - padY) + " L" + coords[0][0].toFixed(1) + " " + (h - padY) + " Z";
  return (
    <>
      <svg className="chart" viewBox={"0 0 " + w + " " + h} role="img" aria-label={(opts && opts.label) || "Sample trend chart"}>
        {[0, 0.5, 1].map((f) => {
          const y = padY + f * (h - padY * 2);
          return <line key={f} className="grid-l" x1={padX} x2={w - padX} y1={y} y2={y} />;
        })}
        <path d={area} fill="rgba(33,99,233,.08)" />
        <path d={line} fill="none" stroke="#2163E9" strokeWidth="2" strokeLinejoin="round" />
        {coords.map((c, i) => (
          <circle key={i} cx={c[0].toFixed(1)} cy={c[1].toFixed(1)} r="2.6" fill="#2163E9">
            <title>{labels[i] + ": " + points[i] + " events"}</title>
          </circle>
        ))}
        <line className="axis" x1={padX} x2={w - padX} y1={h - padY} y2={h - padY} />
        {labels.map((l, i) => {
          if (i % 2 && labels.length > 5) return null;
          return (
            <text key={i} x={(padX + i * stepX).toFixed(1)} y={h - 4} textAnchor="middle">
              {l}
            </text>
          );
        })}
      </svg>
      <div className="legend">
        <span>
          <i style={{ background: "#2163E9" }} />
          {(opts && opts.series) || "Weekly events"}
        </span>
        <span style={{ color: "var(--muted)" }}>Hover a point for its value. Sample data.</span>
      </div>
    </>
  );
}

export function BarChart({ rows, opts }: { rows: { label: string; value: number; color?: string; short?: string }[]; opts?: { height?: number; label?: string; note?: string } }) {
  const w = 520;
  const h = (opts && opts.height) || 160;
  const padX = 26;
  const padY = 20;
  const max = Math.max.apply(null, rows.map((r) => r.value)) * 1.15 || 1;
  const bw = ((w - padX * 2) / rows.length) * 0.52;
  const stepX = (w - padX * 2) / rows.length;
  return (
    <>
      <svg className="chart" viewBox={"0 0 " + w + " " + h} role="img" aria-label={(opts && opts.label) || "Sample bar chart"}>
        <line className="axis" x1={padX} x2={w - padX} y1={h - padY} y2={h - padY} />
        {rows.map((r, i) => {
          const bh = (r.value / max) * (h - padY * 2);
          const x = padX + i * stepX + (stepX - bw) / 2;
          return (
            <g key={i}>
              <rect x={x.toFixed(1)} y={(h - padY - bh).toFixed(1)} width={bw.toFixed(1)} height={Math.max(1, bh).toFixed(1)} rx="3" fill={r.color || "#6879DE"}>
                <title>{r.label + ": " + r.value}</title>
              </rect>
              <text x={(x + bw / 2).toFixed(1)} y={h - padY + 12} textAnchor="middle">
                {r.short || r.label}
              </text>
              <text x={(x + bw / 2).toFixed(1)} y={(h - padY - bh - 5).toFixed(1)} textAnchor="middle" style={{ fill: "#424956", fontWeight: 600 }}>
                {r.value}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="legend">
        <span style={{ color: "var(--muted)" }}>{(opts && opts.note) || "Sample counts from seeded demo data."}</span>
      </div>
    </>
  );
}

export function DistRows({ rows }: { rows: { label: string; value: number; color?: string }[] }) {
  const total = rows.reduce((n, r) => n + r.value, 0) || 1;
  return (
    <div className="dist">
      {rows.map((r) => {
        const pct = Math.round((r.value / total) * 100);
        return (
          <div className="dist-row" key={r.label}>
            <span>{r.label}</span>
            <span className="track">
              <i style={{ width: pct + "%", background: r.color || "#6879DE" }} />
            </span>
            <span className="num">{r.value}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ScrollCue() {
  return <div className="scroll-cue">Scroll the table sideways to see all columns.</div>;
}

export function studentSub(S: DemoState, a: Assignment, studentId: string) {
  return studentSubmission(S, a.id, studentId);
}
export function signalFor(events: DemoState["submissions"][number]["events"]) {
  return computeSignal(events);
}
export function learnerName(S: DemoState, id: string) {
  return nameOf(S, id);
}
export function dueLabel(S: DemoState, a: Assignment) {
  return dueState(S, a, S.sessionUserId).label;
}
export function shortDue(a: Assignment) {
  return fmtDate(a.due);
}
export function dueTime(a: Assignment) {
  return fmtTime(a.due);
}
