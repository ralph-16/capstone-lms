import { SIG, TZ } from "./seed";
import type { Assignment, DemoState, Role, Session, Submission, User, WritingEvent } from "./types";

export const DATE_FMT = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: TZ });
export const DATE_FMT_SHORT = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: TZ });
export const TIME_FMT = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit", timeZone: TZ });
export const DT_FMT = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });

export function d(iso: string) {
  return new Date(iso);
}
export function fmtDate(iso: string) {
  return DATE_FMT.format(d(iso));
}
export function fmtDateShort(iso: string) {
  return DATE_FMT_SHORT.format(d(iso));
}
export function fmtTime(iso: string) {
  return TIME_FMT.format(d(iso));
}
export function fmtDT(iso: string) {
  return DT_FMT.format(d(iso));
}
export function nowISO() {
  return new Date().toISOString();
}

const MANILA_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Manila wall clock as "YYYY-MM-DDTHH:mm" for <input type="datetime-local">. */
export function toManilaInput(iso: string) {
  const parts = MANILA_PARTS.formatToParts(d(iso));
  const part = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  return part("year") + "-" + part("month") + "-" + part("day") + "T" + part("hour") + ":" + part("minute");
}

/** Read a Manila wall clock from <input type="datetime-local"> and return an ISO time. Manila has no daylight saving, so +08:00 is fixed. */
export function fromManilaInput(value: string) {
  const v = String(value || "").trim();
  if (!v) return "";
  const t = new Date((v.length === 16 ? v + ":00" : v) + "+08:00");
  return isNaN(t.getTime()) ? "" : t.toISOString();
}
export function minutesBetween(a: string, b: string) {
  return Math.round((d(b).getTime() - d(a).getTime()) / 60000);
}
export function durationLabel(mins: number) {
  if (mins < 60) return mins + " min";
  const h = Math.floor(mins / 60), m = mins % 60;
  return h + " h" + (m ? " " + m + " min" : "");
}
export function plural(n: number, word: string) {
  return n + " " + word + (n === 1 ? "" : "s");
}
export function initials(name: string) {
  return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}
export function uid(prefix: string) {
  return prefix + "-" + Math.random().toString(36).slice(2, 8);
}
export function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function getCourse(S: DemoState, id?: string | null) {
  return S.courses.find((c) => c.id === id);
}
export function getAssignment(S: DemoState, id?: string | null) {
  return S.assignments.find((a) => a.id === id);
}
export function getUser(S: DemoState, id?: string | null) {
  return S.users.find((u) => u.id === id);
}
export function getSession(S: DemoState, id?: string | null) {
  return S.sessions.find((s) => s.id === id);
}
export function getSubmission(S: DemoState, id?: string | null) {
  return S.submissions.find((s) => s.id === id);
}
export function nameOf(S: DemoState, id?: string | null) {
  const u = getUser(S, id);
  return u ? u.name : "Unknown user";
}

export function sessionUser(S: DemoState): User | null {
  if (!S || !S.sessionUserId) return null;
  return S.users.find((u) => u.id === S.sessionUserId) || null;
}

export interface Signal {
  score: number;
  category: "elevated" | "review" | "low";
  reasons: { label: string; detail: string }[];
  span: number;
  revisions: number;
  pastes: number;
  pasteChars: number;
}

/** Deterministic demo rules. Never a detector; documented in the monitor panel. */
export function computeSignal(events: WritingEvent[] | undefined): Signal {
  const list = (events || []).slice().sort((a, b) => d(a.at).getTime() - d(b.at).getTime());
  let score = SIG.base;
  const reasons: Signal["reasons"] = [];
  const pastes = list.filter((e) => e.type === "paste");
  const pasteChars = pastes.reduce((n, e) => n + (e.chars || 0), 0);
  if (pastes.length) {
    score += Math.min(SIG.pasteCap, pastes.length * SIG.paste);
    reasons.push({
      label: plural(pastes.length, "large text insertion") + " (" + pasteChars.toLocaleString("en-PH") + " characters)",
      detail: "Inserted through paste into the writing workspace.",
    });
  }
  const span = list.length > 1 ? minutesBetween(list[0].at, list[list.length - 1].at) : 0;
  if (span > 0 && span < SIG.shortWindowMin) {
    score += SIG.shortWindow;
    reasons.push({ label: "Short drafting window in the recorded timeline (" + span + " min)", detail: "The first and last recorded events are close together." });
  }
  const revisions = list.filter((e) => e.type === "revise").length;
  if (revisions < SIG.minRevisions) {
    score += SIG.fewRevisions;
    reasons.push({ label: "Limited revision activity (" + plural(revisions, "revision save") + ")", detail: "Few saved revisions between the first draft and submission." });
  }
  score = Math.max(0, Math.min(100, score));
  return { score, category: score >= 60 ? "elevated" : score >= 30 ? "review" : "low", reasons, span, revisions, pastes: pastes.length, pasteChars };
}

export function categoryLabel(cat: string) {
  if (cat === "elevated") return "Elevated signal";
  if (cat === "review") return "Review suggested";
  return "Low signal";
}
export function reviewLabel(status?: string) {
  const map: Record<string, string> = {
    none: "No review yet",
    pending: "Awaiting review",
    "needs-context": "Needs context",
    "explanation-received": "Explanation received",
    cleared: "Cleared",
    "follow-up": "Follow-up required",
  };
  return map[status || "none"] || "Awaiting review";
}
export function categoryTone(cat: string) {
  if (cat === "elevated") return "violet";
  if (cat === "review") return "warn";
  return "neutral";
}
export function reviewTone(status?: string) {
  const map: Record<string, string> = {
    cleared: "success",
    "explanation-received": "info",
    "needs-context": "warn",
    "follow-up": "danger",
    none: "neutral",
    pending: "neutral",
  };
  return map[status || "none"] || "neutral";
}

export function studentSubmission(S: DemoState, assignmentId: string, studentId?: string | null) {
  return S.submissions.find((s) => s.assignmentId === assignmentId && s.studentId === studentId);
}

export function dueState(S: DemoState, a: Assignment, studentId?: string | null) {
  const sub = studentSubmission(S, a.id, studentId);
  if (sub && sub.submittedAt) return { key: "submitted", label: "Submitted", chip: "success" };
  const diff = (d(a.due).getTime() - Date.now()) / 3600000;
  if (a.status === "Closed" || diff < 0) return { key: "closed", label: "Closed", chip: "neutral" };
  if (diff <= 48) return { key: "soon", label: "Due soon", chip: "warn" };
  return { key: "open", label: "Open", chip: "info" };
}

export function myCourses(S: DemoState, user: User | null) {
  if (!user) return [];
  if (user.role === "Student") return S.courses.filter((c) => (c.studentIds || []).includes(user.id));
  if (user.role === "Instructor") return S.courses.filter((c) => c.instructorId === user.id);
  return S.courses.slice();
}

export function myAssignments(S: DemoState, user: User | null) {
  const ids = myCourses(S, user).map((c) => c.id);
  return S.assignments.filter((a) => ids.includes(a.courseId));
}

export function openCases(S: DemoState) {
  return S.submissions.filter((s) => {
    const sig = computeSignal(s.events);
    return sig.category !== "low" && (!s.review || s.review.status !== "cleared");
  });
}

export function notificationsFor(S: DemoState, user: User | null) {
  if (!user) return [];
  return S.notifications.filter((n) => (n.roles || []).includes(user.role as Role));
}
export function unreadCount(S: DemoState, user: User | null) {
  return notificationsFor(S, user).filter((n) => !n.read).length;
}

export function wordCount(html: string) {
  const text = String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").trim();
  if (!text) return 0;
  return text.split(/\s+/).length;
}

const ALLOWED = new Set(["B", "STRONG", "I", "EM", "U", "P", "BR", "DIV", "H2", "H3", "UL", "OL", "LI"]);
/** Allowlist sanitiser: keeps basic formatting only, strips everything else. */
export function sanitizeHTML(html: string) {
  if (typeof document === "undefined") return String(html || "");
  try {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html || "");
    (function walk(node: Node) {
      const kids = Array.prototype.slice.call(node.childNodes) as Node[];
      kids.forEach((child) => {
        if (child.nodeType === 1) {
          const el = child as HTMLElement;
          if (!ALLOWED.has(el.tagName)) {
            node.replaceChild(document.createTextNode(el.textContent || ""), el);
            return;
          }
          Array.from(el.attributes).forEach((attr) => el.removeAttribute(attr.name));
          walk(el);
        } else if (child.nodeType === 8) {
          node.removeChild(child);
        }
      });
    })(tpl.content);
    return tpl.innerHTML;
  } catch {
    const div = document.createElement("div");
    div.textContent = String(html || "");
    return div.innerHTML;
  }
}

export function downloadFile(name: string, text: string, type?: string) {
  const blob = new Blob([text], { type: type || "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function csvCell(v: unknown) {
  const s = String(v == null ? "" : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function toCSV(headers: string[], rows: unknown[][]) {
  return [headers.map(csvCell).join(",")].concat(rows.map((r) => r.map(csvCell).join(","))).join("\r\n");
}

export const NAV: Record<string, [string, string, string][]> = {
  Administrator: [
    ["overview", "Overview", "grid"],
    ["courses", "Courses", "book"],
    ["users", "Users & Roles", "users"],
    ["integrity", "Integrity Reports", "shield"],
    ["activity", "Institution Activity", "activity"],
    ["audit", "Audit Log", "list"],
    ["settings", "Privacy & Settings", "settings"],
  ],
  Instructor: [
    ["overview", "Overview", "grid"],
    ["courses", "My Courses", "book"],
    ["assignments", "Assignments", "clipboard"],
    ["integrity", "Integrity Review", "shield"],
    ["sessions", "Coding Sessions", "code"],
    ["reports", "Reports", "chart"],
  ],
  Student: [
    ["overview", "Overview", "grid"],
    ["courses", "My Courses", "book"],
    ["assignments", "My Assignments", "clipboard"],
    ["writing", "Writing Workspace", "pen"],
    ["coding", "Coding Lab", "code"],
    ["replay", "Replay Library", "play"],
    ["activity", "My Activity", "activity"],
  ],
  "IT Staff": [
    ["sysov", "System Overview", "grid"],
    ["access", "Users & Access", "users"],
    ["audit", "Audit Log", "list"],
    ["integrations", "Integrations", "plug"],
    ["security", "Security Settings", "lock"],
  ],
};
export const PAGE_TITLES: Record<string, string> = {
  overview: "Overview",
  courses: "My Courses",
  assignments: "Assignments",
  users: "Users & Roles",
  integrity: "Integrity Review",
  activity: "Institution Activity",
  audit: "Audit Log",
  settings: "Privacy & Settings",
  sessions: "Coding Sessions",
  reports: "Reports",
  writing: "Writing Workspace",
  coding: "Coding Lab",
  replay: "Replay Library",
  sysov: "System Overview",
  access: "Users & Access",
  integrations: "Integrations",
  security: "Security Settings",
};
export function canAccess(S: DemoState, page: string) {
  const user = sessionUser(S);
  if (!user) return false;
  return (NAV[user.role] || []).some((n) => n[0] === page);
}
export function replayDuration(s: Session) {
  const parts = String(s.duration || "0:00").split(":");
  return Math.max(1, (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0));
}
export function replayClock(sec: number) {
  const total = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(total / 60), r = total % 60;
  return m + ":" + (r < 10 ? "0" : "") + r;
}
export function replayStepStart(s: Session, step: number) {
  return (step / Math.max(1, s.checkpoints.length)) * replayDuration(s);
}
export function replayStepAt(s: Session, t: number) {
  const dur = replayDuration(s);
  const i = Math.floor(((Number(t) || 0) / dur) * s.checkpoints.length);
  return Math.max(0, Math.min(s.checkpoints.length - 1, i));
}
export function replayLang(s: Session) {
  return s.courseId === "c2" ? "javascript" : "python";
}
export function replayFileName(s: Session) {
  return replayLang(s) === "javascript" ? "app.js" : "main.py";
}
export function replayCues(s: Session, step: number) {
  const cp = s.checkpoints[step] || s.checkpoints[0] || { note: "" };
  const text = String(cp.note || "").trim();
  if (!text) return ["No note recorded for this step."];
  const parts = text.match(/[^.!?]+[.!?]+[”’"']?|[^.!?]+$/g) || [text];
  const cues = parts.map((p) => p.trim()).filter(Boolean);
  return cues.length ? cues : [text];
}
export function replayCueIndex(s: Session, step: number, t: number) {
  const cues = replayCues(s, step);
  if (cues.length < 2) return 0;
  const span = replayDuration(s) / s.checkpoints.length;
  const i = Math.floor((((Number(t) || 0) - replayStepStart(s, step)) / span) * cues.length);
  return Math.max(0, Math.min(cues.length - 1, i));
}

export interface SimResult {
  output: string;
  recognized: boolean;
  note: string;
}
/** Simulated runner: safe, pattern-based; never executes code. */
export function runSimulated(code: string, ...[_lang]: [lang?: string]): SimResult {
  void _lang;
  const src = String(code || "");
  try {
    if (/class\s+Queue/.test(src) && /def\s+enqueue/.test(src)) {
      return { output: "Jamie\nSam", recognized: true, note: "Queue starter recognised. Output is predefined for this demo." };
    }
    if (/function\s+validate|const\s+validate/.test(src)) {
      return { output: "Errors found: 0\nValidation finished", recognized: true, note: "Validation starter recognised. Output is predefined for this demo." };
    }
    const outs: string[] = [];
    let m: RegExpExecArray | null;
    const rePy = /print\(\s*(["'])([\s\S]*?)\1\s*\)/g;
    while ((m = rePy.exec(src)) !== null) outs.push(m[2]);
    const reJs = /console\.log\(\s*(["'])([\s\S]*?)\1\s*\)/g;
    while ((m = reJs.exec(src)) !== null) outs.push(m[2]);
    if (outs.length) {
      return { output: outs.join("\n"), recognized: true, note: "Literal print statements read by the demo runner. Nothing was executed." };
    }
  } catch {
    return { output: "", recognized: false, note: "" };
  }
  return {
    output: "The demo runner does not execute arbitrary code.\nTry the included sample task, or add a literal print statement such as print(\"hello\").",
    recognized: false,
    note: "No recognised pattern.",
  };
}

export function submissionStudent(s: Submission) {
  return s.studentId;
}
