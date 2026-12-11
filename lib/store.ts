"use client";

import { useSyncExternalStore } from "react";
import { PASSWORD, STORAGE_KEY, seedState } from "./seed";
import type { DemoState, Draft, Role, Submission, User, WritingEvent } from "./types";
import { categoryLabel, computeSignal, d, downloadFile, fmtDT, getAssignment, getCourse, getSession, myAssignments, myCourses, nameOf, nowISO, reviewLabel, runSimulated, sanitizeHTML, studentSubmission, toCSV, uid, wordCount } from "./utils";

export type ModalSpec =
  | { kind: "course"; id: string }
  | { kind: "course-form"; id: string | null }
  | { kind: "assignment"; id: string }
  | { kind: "assignment-form"; id: string | null }
  | { kind: "case"; id: string }
  | { kind: "explain"; id: string }
  | { kind: "user"; id: string }
  | { kind: "user-new" }
  | { kind: "audit"; id: string }
  | { kind: "session"; id: string }
  | { kind: "session-demo"; id: string }
  | { kind: "rec-start" }
  | { kind: "rec-checkpoint" }
  | { kind: "doc-preview"; title: string; html: string }
  | { kind: "monitor-info" }
  | { kind: "monitor-off" }
  | { kind: "perm-summary" }
  | { kind: "about" }
  | { kind: "integration"; name: string }
  | { kind: "confirm"; title: string; sub?: string; body: string; confirmLabel?: string; danger?: boolean; action: () => void };

interface Toast {
  id: string;
  message: string;
  kind: string;
}

interface UIState {
  ready: boolean;
  search: string;
  notif: boolean;
  profile: boolean;
  sidebar: boolean;
  filters: Record<string, string>;
  modal: ModalSpec | null;
  toasts: Toast[];
  storageOK: boolean;
  passwordShown: boolean;
  loginError: string;
}

let S: DemoState = seedState();
let UI: UIState = {
  ready: false,
  search: "",
  notif: false,
  profile: false,
  sidebar: false,
  filters: {},
  modal: null,
  toasts: [],
  storageOK: true,
  passwordShown: false,
  loginError: "",
};
let version = 0;
const listeners = new Set<() => void>();

function emit() {
  version++;
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getState() {
  return S;
}
export function getUI() {
  return UI;
}
export function useDemo() {
  useSyncExternalStore(subscribe, () => version, () => -1);
  return { S, UI };
}

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
  } catch {
    UI = { ...UI, storageOK: false };
  }
}

/** Merge saved demo state into the current seed so new starter files still appear. */
export function loadState() {
  let loaded: DemoState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const seed = seedState();
    if (!raw) {
      loaded = seed;
    } else {
      const parsed = JSON.parse(raw) as DemoState;
      if (!parsed || !parsed.users || !parsed.courses) {
        loaded = seed;
      } else {
        const merged = Object.assign(seed, parsed, { ide: Object.assign(seed.ide, parsed.ide || {}) });
        Object.keys(seed.ide.files).forEach((k) => {
          const fresh = seed.ide.files[k];
          const saved = merged.ide.files[k];
          if (!saved) {
            merged.ide.files[k] = fresh;
            return;
          }
          fresh.tree.forEach((f) => {
            if (!Object.prototype.hasOwnProperty.call(saved.contents, f.path)) {
              saved.contents[f.path] = fresh.contents[f.path];
              saved.tree.push(f);
            }
          });
        });
        loaded = merged;
      }
    }
  } catch {
    UI = { ...UI, storageOK: false };
    loaded = seedState();
  }
  S = loaded;
  UI = { ...UI, ready: true };
  emit();
}

export function resetDemo() {
  const keepSession = S ? S.sessionUserId : null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    UI = { ...UI, storageOK: false };
  }
  S = seedState();
  S.sessionUserId = keepSession;
  persist();
  UI = { ...UI, search: "", notif: false, profile: false, filters: {}, modal: null };
  emit();
}

export function sessionUser() {
  if (!S || !S.sessionUserId) return null;
  return S.users.find((u) => u.id === S.sessionUserId) || null;
}

/* ---------- Toast + modal ---------- */
export function toast(message: string, kind?: string) {
  const id = uid("t");
  UI = { ...UI, toasts: [...UI.toasts, { id, message, kind: kind || "ok" }] };
  emit();
  setTimeout(() => {
    UI = { ...UI, toasts: UI.toasts.map((t) => (t.id === id ? { ...t, kind: (t.kind || "ok") + " fading" } : t)) };
    emit();
  }, 3400);
  setTimeout(() => {
    UI = { ...UI, toasts: UI.toasts.filter((t) => t.id !== id) };
    emit();
  }, 3700);
}
export function openModal(modal: ModalSpec) {
  UI = { ...UI, modal };
  emit();
}
export function closeModal() {
  UI = { ...UI, modal: null };
  emit();
}
export function confirmDialog(opts: { title: string; sub?: string; body: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void }) {
  openModal({
    kind: "confirm",
    title: opts.title,
    sub: opts.sub,
    body: opts.body,
    confirmLabel: opts.confirmLabel,
    danger: opts.danger,
    action: opts.onConfirm,
  });
}

/* ---------- Misc UI ---------- */
export function setSearch(q: string) {
  UI = { ...UI, search: q };
  emit();
}
export function toggleNotif() {
  UI = { ...UI, notif: !UI.notif, profile: false };
  emit();
}
export function toggleProfile() {
  UI = { ...UI, profile: !UI.profile, notif: false };
  emit();
}
export function setSidebar(open: boolean) {
  UI = { ...UI, sidebar: open };
  emit();
}
export function setFilter(key: string, value: string) {
  UI = { ...UI, filters: { ...UI.filters, [key]: value } };
  emit();
}
export function clearFilters() {
  UI = { ...UI, filters: {} };
  emit();
}

/* ---------- Audit + notifications ---------- */
export function addAudit(action: string, record: string, status?: string) {
  const user = sessionUser();
  S.audit.unshift({
    id: uid("e"),
    at: nowISO(),
    actorId: user ? user.id : "system",
    actorName: user ? user.name : "System",
    role: user ? user.role : "System",
    action,
    record,
    status: status || "Success",
  });
  persist();
}
export function notifyRole(roles: Role[], title: string, body: string, go?: { page: string; id?: string }) {
  S.notifications.unshift({ id: uid("n"), roles, title, body, at: nowISO(), read: false, go: go || null });
  persist();
}

/* ---------- Auth ---------- */
export function signIn(email: string, password: string): { ok?: boolean; error?: string; role?: Role } {
  const e = (email || "").trim().toLowerCase();
  const user = S.users.find((u) => u.email.toLowerCase() === e);
  if (!user) return { error: "No demo account uses that email address." };
  if (password !== PASSWORD) return { error: "That password does not match the demo password." };
  if (user.status === "Inactive") return { error: "This demo account is inactive. Ask an administrator to reactivate it." };
  S.sessionUserId = user.id;
  user.lastActive = "Just now";
  addAudit("Signed in", "Demo session", "Success");
  persist();
  UI = { ...UI, loginError: "", notif: false, profile: false };
  emit();
  toast("Signed in as " + user.name + " (" + user.role + ").", "ok");
  return { ok: true, role: user.role };
}
export function signOut() {
  addAudit("Signed out", "Demo session", "Success");
  S.sessionUserId = null;
  persist();
  UI = { ...UI, profile: false, notif: false, search: "", modal: null };
  emit();
  toast("Signed out. The demo data stays in this browser.", "ok");
}
export function setLoginError(msg: string) {
  UI = { ...UI, loginError: msg };
  emit();
}
export function togglePassword() {
  UI = { ...UI, passwordShown: !UI.passwordShown };
  emit();
}
export function markNotificationRead(id: string) {
  const n = S.notifications.find((x) => x.id === id);
  if (!n) return null;
  n.read = true;
  persist();
  UI = { ...UI, notif: false };
  emit();
  return n;
}

/* ---------- Courses / assignments writes ---------- */
export function saveCourse(id: string | null, data: Partial<{ code: string; title: string; section: string; dept: string; instructorId: string; term: string; ay: string; enrolled: number; description: string }>): string | null {
  if (!data.code || !data.code.trim()) return "Enter a course code.";
  if (!data.title || !data.title.trim()) return "Enter a course title.";
  if (id) {
    const c = getCourse(S, id);
    if (!c) return "Course not found.";
    Object.assign(c, data);
    addAudit("Updated course", c.code + " — " + c.title, "Saved");
    toast("Course updated in this browser.", "ok");
  } else {
    S.courses.push({
      id: uid("c"),
      code: data.code.trim(),
      title: data.title.trim(),
      section: (data.section || "").trim(),
      instructorId: data.instructorId || "u2",
      term: data.term || "2nd Semester",
      ay: data.ay || "2026–2027",
      dept: data.dept || "Computer Science",
      enrolled: Number(data.enrolled) || 0,
      status: "Active",
      description: data.description || "",
      studentIds: [],
      announcements: [],
    });
    addAudit("Created course", data.code + " — " + data.title, "Created");
    toast("Course created in this browser.", "ok");
  }
  persist();
  UI = { ...UI, modal: null };
  emit();
  return null;
}

export function saveAssignment(id: string | null, data: Partial<{ title: string; courseId: string; type: string; due: string; points: number; instructions: string; disclosure: string; monitor: boolean }>): string | null {
  if (!data.title || !data.title.trim()) return "Enter an assignment title.";
  if (!data.instructions || !data.instructions.trim()) return "Enter instructions.";
  if (id) {
    const a = getAssignment(S, id);
    if (!a) return "Assignment not found.";
    Object.assign(a, data);
    addAudit("Updated assignment", a.title, "Saved");
    toast("Assignment updated in this browser.", "ok");
  } else {
    S.assignments.push({
      id: uid("a"),
      title: data.title.trim(),
      courseId: data.courseId || S.courses[0].id,
      type: data.type || "Exercise",
      due: data.due ? new Date(data.due).toISOString() : nowISO(),
      status: "Open",
      monitor: data.monitor !== false,
      format: "Rich text document",
      points: Number(data.points) || 0,
      submissionCount: 0,
      instructions: data.instructions,
      disclosure: data.disclosure || "This assignment has an advisory writing-process monitor. A signal is advisory only.",
    });
    addAudit("Created assignment", data.title, "Created");
    toast("Assignment created in this browser.", "ok");
  }
  persist();
  UI = { ...UI, modal: null };
  emit();
  return null;
}

export function toggleUser(id: string) {
  const user = S.users.find((u) => u.id === id);
  if (!user) return;
  user.status = user.status === "Active" ? "Inactive" : "Active";
  addAudit(user.status === "Active" ? "Reactivated demo account" : "Deactivated demo account", user.name, "Saved");
  persist();
  emit();
  toast(user.name + " is now " + user.status + ".", "ok");
}

export function saveUser(id: string, data: { name: string; email: string; role: string; dept: string; status: string }): string | null {
  const user = S.users.find((u) => u.id === id);
  if (!user) return "User not found.";
  if (!data.name.trim() || !data.email.trim()) return "Enter a name and an email address.";
  Object.assign(user, data);
  addAudit("Updated demo account", user.name, "Saved");
  persist();
  UI = { ...UI, modal: null };
  emit();
  toast("Account updated in this browser.", "ok");
  return null;
}

export function createUser(data: { name: string; email: string; role: string; dept: string }): string | null {
  if (!data.name.trim() || !data.email.trim()) return "Enter a name and an email address.";
  S.users.push({ id: uid("u"), name: data.name, email: data.email, role: data.role as Role, dept: data.dept, status: "Active", lastActive: "Not yet signed in" });
  addAudit("Created demo account", data.name, "Created");
  persist();
  UI = { ...UI, modal: null };
  emit();
  toast("Demo account created. Its password is the shared demo password.", "ok");
  return null;
}

/* ---------- Integrity ---------- */
export function decideCase(id: string, status: string, note?: string) {
  const sub = S.submissions.find((s) => s.id === id);
  if (!sub) return;
  const user = sessionUser();
  sub.review = sub.review || { status: "none", note: "", history: [] };
  sub.review.status = status;
  if (note !== undefined) sub.review.note = note;
  sub.review.history.push({ at: nowISO(), status, note: note || "", by: user ? user.id : "system" });
  addAudit("Recorded review decision", "Advisory case — " + nameOf(S, sub.studentId) + " (" + id + ")", reviewLabel(status));
  persist();
  emit();
  UI = { ...UI, modal: null };
  toast("Review recorded. The student can see this decision.", "ok");
}

export function saveExplanation(id: string, text: string) {
  const sub = S.submissions.find((s) => s.id === id);
  if (!sub) return;
  sub.explanation = { text, at: nowISO() };
  sub.review = sub.review || { status: "none", note: "", history: [] };
  sub.review.status = "explanation-received";
  sub.review.history.push({ at: nowISO(), status: "explanation-received", note: "Student explanation received.", by: "System" });
  addAudit("Submitted student explanation", "Advisory case — " + (getAssignment(S, sub.assignmentId)?.title || ""), "Received");
  persist();
  UI = { ...UI, modal: null };
  emit();
  toast("Explanation saved. It is visible to your instructor.", "ok");
}

/* ---------- Writing ---------- */
export function draftKey(assignmentId: string, studentId: string) {
  return assignmentId + ":" + studentId;
}
export function currentWritingAssignment(pageId: string | null) {
  const user = sessionUser();
  if (!user) return null;
  return getAssignment(S, pageId) || myAssignments(S, user)[0] || null;
}
export function currentDraftEvents(a: { id: string } | null) {
  const user = sessionUser();
  if (!a || !user) return [];
  const sub = studentSubmission(S, a.id, user.id);
  if (sub) return sub.events;
  const dr = S.drafts[draftKey(a.id, user.id)];
  return (dr && dr.events) || [];
}
export function appendWritingEvent(a: { id: string } | null, type: string, label: string, chars?: number) {
  const user = sessionUser();
  if (!user || !a) return;
  const sub = studentSubmission(S, a.id, user.id);
  const evt: WritingEvent = { type, label, at: nowISO() };
  if (chars) evt.chars = chars;
  if (sub) {
    sub.events.push(evt);
    sub.updatedAt = evt.at;
  } else {
    const key = draftKey(a.id, user.id);
    if (!S.drafts[key]) S.drafts[key] = { title: "", html: "", savedAt: evt.at, events: [] };
    if (!S.drafts[key].events) S.drafts[key].events = [];
    S.drafts[key].events.push(evt);
  }
  persist();
}
export function saveDraft(assignmentId: string | null, data: { title: string; html: string }, silent?: boolean) {
  const user = sessionUser();
  const a = currentWritingAssignment(assignmentId);
  if (!user || !a) return;
  const key = draftKey(a.id, user.id);
  const prev = S.drafts[key];
  const html = sanitizeHTML(data.html);
  const title = data.title.trim() || (prev ? prev.title : "");
  S.drafts[key] = { title, html, savedAt: nowISO(), events: prev && prev.events ? prev.events : [] };
  S.drafts[key].events!.push({ type: prev ? "revise" : "save", label: prev ? "Draft saved after revision" : "Draft saved", at: nowISO() });
  persist();
  addAudit("Saved writing draft", a.title, "Saved");
  if (!silent) {
    toast("Draft saved in this browser (" + wordCount(html) + " words).", "ok");
    emit();
  }
}
export function recordPasteDemo(assignmentId: string | null, chars: number) {
  const a = currentWritingAssignment(assignmentId);
  if (!a) return;
  appendWritingEvent(a, "paste", "Large text insertion detected", chars);
  addAudit("Large text insertion detected", a.title + " draft", "Signal recorded");
  toast("Demo paste event recorded: ±" + chars.toLocaleString("en-PH") + " characters. This is an advisory signal, not a finding.", "warn");
  emit();
}
export function submitDraft(assignmentId: string | null, data: { title: string; html: string }) {
  const user = sessionUser();
  const a = currentWritingAssignment(assignmentId);
  if (!user || !a) return;
  const key = draftKey(a.id, user.id);
  const draft = S.drafts[key];
  const html = sanitizeHTML(data.html || (draft ? draft.html : ""));
  const title = (data.title || (draft && draft.title) || a.title).trim();
  const existing = studentSubmission(S, a.id, user.id);
  const at = nowISO();
  if (existing) {
    existing.title = title;
    existing.words = wordCount(html);
    existing.updatedAt = at;
    existing.submittedAt = at;
    existing.events.push({ type: "submit", label: "Submitted by student", at });
  } else {
    const events: WritingEvent[] = draft && draft.events ? draft.events.slice() : [];
    events.push({ type: "submit", label: "Submitted by student", at });
    S.submissions.push({
      id: uid("s"),
      assignmentId: a.id,
      studentId: user.id,
      title,
      words: wordCount(html),
      submittedAt: at,
      updatedAt: at,
      events,
      explanation: null,
      review: { status: "none", note: "", history: [] },
    });
  }
  addAudit("Submitted writing", a.title, "Submitted");
  persist();
  emit();
  toast("Demo submission saved in this browser. A signal does not change your grade.", "ok");
}

/* ---------- Exports ---------- */
export function exportAssignmentsCSV(assignmentId: string | null) {
  const user = sessionUser();
  if (!user) return;
  let scope = user.role === "Instructor" ? myAssignments(S, user) : S.assignments;
  if (assignmentId) scope = scope.filter((a) => a.id === assignmentId);
  const rows: unknown[][] = [];
  scope.forEach((a) => {
    const c = getCourse(S, a.courseId);
    const subs = S.submissions.filter((s) => s.assignmentId === a.id);
    if (!subs.length) rows.push([a.id, a.title, c ? c.code : "", a.type, a.due, a.status, a.submissionCount, "", "", "", "", "", ""]);
    subs.forEach((s) => {
      const sig = computeSignal(s.events);
      rows.push([a.id, a.title, c ? c.code : "", a.type, a.due, a.status, a.submissionCount, nameOf(S, s.studentId), s.title, s.words, sig.score, categoryLabel(sig.category), reviewLabel(s.review ? s.review.status : "none")]);
    });
  });
  downloadFile("provenance-submissions-" + (assignmentId || "all") + ".csv", toCSV([
    "Assignment ID", "Assignment", "Course", "Type", "Due (Asia/Manila)", "Deadline state", "Seeded submissions", "Student", "Document", "Words", "Advisory score (illustrative)", "Signal band", "Review state",
  ], rows));
  addAudit("Exported submissions CSV", assignmentId ? getAssignment(S, assignmentId)?.title || "" : "All assignments", "Downloaded");
  toast("CSV exported with " + rows.length + " rows. All values are demo data.", "ok");
}
export function exportIntegrityCSV() {
  const rows = S.submissions.map((s) => {
    const sig = computeSignal(s.events);
    const a = getAssignment(S, s.assignmentId);
    const c = a ? getCourse(S, a.courseId) : null;
    return [s.id, nameOf(S, s.studentId), a ? a.title : "", c ? c.code : "", sig.score, categoryLabel(sig.category), sig.pastes, sig.span, sig.revisions, s.explanation ? "Yes" : "No", reviewLabel(s.review ? s.review.status : "none"), s.review ? s.review.note : ""];
  });
  downloadFile("provenance-integrity-cases.csv", toCSV(["Case ID", "Student", "Assignment", "Course", "Advisory score", "Signal band", "Insertions", "Drafting window (min)", "Revision saves", "Explanation", "Review state", "Reviewer note"], rows));
  addAudit("Exported integrity report CSV", "All advisory cases", "Downloaded");
  toast("Integrity CSV exported (" + rows.length + " cases).", "ok");
}
export function exportAuditCSV() {
  downloadFile("provenance-audit-log.csv", toCSV(["Event ID", "Date and time (Asia/Manila)", "Actor", "Role", "Action", "Record", "Status"], S.audit.map((e) => [e.id, fmtDT(e.at), e.actorName, e.role, e.action, e.record, e.status])));
  toast("Audit CSV exported. This history is local demo data, not tamper-proof.", "ok");
}

/* ---------- Replay copies ---------- */
export function saveReplayCopy(sessionId: string, code: string) {
  S.copies[sessionId] = { code, at: nowISO() };
  persist();
  addAudit("Saved personal replay copy", getSession(S, sessionId)?.title || "", "Saved");
  emit();
  toast("Your personal copy is saved. The instructor's recording is unchanged.", "ok");
}
export function resetReplayCopy(sessionId: string) {
  delete S.copies[sessionId];
  persist();
  emit();
  toast("Personal copy removed. The view now uses the instructor snapshot.", "ok");
}

/* ---------- Replay progress ---------- */
export function saveReplayProgress(sessionId: string, step: number) {
  S.progress[sessionId] = { step, at: nowISO() };
  persist();
}

/* ---------- Recording (simulated) ---------- */
export function beginRecording(courseId: string, title: string) {
  S.recording = { courseId, title, startedAt: nowISO(), checkpoints: [] };
  persist();
  addAudit("Started simulated recording", title, "Recording");
  UI = { ...UI, modal: null };
  emit();
  toast("Recording started. Capture at least one checkpoint, then finish.", "ok");
}
export function addRecordingCheckpoint(data: { title: string; kind: string; note: string; code: string }) {
  if (!S.recording) return;
  const res = runSimulated(data.code, "Python");
  S.recording.checkpoints.push({ title: data.title, note: data.note || "Captured checkpoint.", kind: data.kind, code: data.code, output: res.output });
  persist();
  addAudit("Captured recording checkpoint", S.recording.title, "Saved");
  UI = { ...UI, modal: null };
  emit();
  toast("Checkpoint " + S.recording.checkpoints.length + " captured.", "ok");
}
export function addRecordingMarker(code: string) {
  if (!S.recording) return;
  S.recording.checkpoints.push({ title: "Explanation marker " + (S.recording.checkpoints.length + 1), note: "Instructor marker added during the demo recording.", kind: "Explanation", code, output: "" });
  persist();
  addAudit("Added explanation marker", S.recording.title, "Saved");
  emit();
  toast("Explanation marker added at step " + S.recording.checkpoints.length + ".", "ok");
}
export function finishRecording() {
  if (!S.recording) return;
  if (!S.recording.checkpoints.length) { toast("Capture at least one checkpoint before finishing.", "warn"); return; }
  const rec = S.recording;
  const user = sessionUser();
  const ms = Date.now() - d(rec.startedAt).getTime();
  const secs = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  S.sessions.unshift({ id: uid("ss"), title: rec.title, courseId: rec.courseId, instructorId: user ? user.id : "u2", duration: pad(Math.floor(secs / 60)) + ":" + pad(secs % 60), recordedAt: nowISO(), currentStep: rec.checkpoints.length - 1, checkpoints: rec.checkpoints });
  S.recording = null;
  persist();
  addAudit("Saved coding session recording", rec.title, "Saved");
  notifyRole(["Student"], "New replay session", "“" + rec.title + "” is available in your replay library.");
  emit();
  toast("Session saved with " + rec.checkpoints.length + " checkpoints.", "ok");
}
export function cancelRecording() {
  S.recording = null;
  persist();
  emit();
  toast("Recording discarded.", "warn");
}

export function setConsent(key: "writingMonitor" | "replayAnalytics" | "emailDigest", value: boolean) {
  S.prefs.consent[key] = value;
  persist();
  addAudit("Changed consent preference", key, value ? "Enabled" : "Disabled");
  emit();
  toast("Preference saved in this browser.", "ok");
}

/* ---------- Retention ---------- */
export function setRetention(value: string) {
  S.prefs.retention = value;
  persist();
  addAudit("Changed retention setting", "Privacy & Settings", value + " days");
  emit();
  toast("Retention preference set to " + value + " days. Not enforced in this prototype.", "ok");
}

/* ---------- IDE persistence ---------- */
export function persistCode(projectId: string, file: string, code: string) {
  const proj = S.ide.files[projectId];
  if (!proj) return;
  proj.contents[file] = code;
  persist();
}
export function setCode(projectId: string, file: string, code: string) {
  const proj = S.ide.files[projectId];
  if (!proj) return;
  proj.contents[file] = code;
  persist();
  emit();
}
export function setIdeProject(projectId: string) {
  if (!S.ide.files[projectId]) return;
  S.ide.project = projectId;
  persist();
  emit();
}
export function setIdeFile(projectId: string, file: string) {
  const proj = S.ide.files[projectId];
  if (!proj) return;
  proj.active = file;
  persist();
  emit();
}
export function setIdeLanguage(projectId: string, language: string) {
  const proj = S.ide.files[projectId];
  if (!proj) return;
  proj.language = language;
  persist();
  emit();
}
export function resetIdeProject(projectId: string) {
  const fresh = seedState().ide.files[projectId];
  if (!fresh) return;
  S.ide.files[projectId] = fresh;
  persist();
  emit();
}
export function saveCodeFile(projectId: string, file: string) {
  persistCode(projectId, file, S.ide.files[projectId]?.contents[file] || "");
  addAudit("Saved code file", file, "Saved");
  emit();
  toast("Code saved in this browser.", "ok");
}

export function demoDataSummary() {
  return { courses: S.courses.length, assignments: S.assignments.length, submissions: S.submissions.length };
}

export function assignmentFor(id: string) {
  return getAssignment(S, id);
}
export function courseFor(id: string) {
  return getCourse(S, id);
}
export function submissionFor(id: string) {
  return S.submissions.find((s) => s.id === id);
}
export function userFor(id: string) {
  return S.users.find((u) => u.id === id);
}
export function sessionsFor(user: User | null) {
  const ids = myCourses(S, user).map((c) => c.id);
  return S.sessions.filter((s) => ids.includes(s.courseId));
}
export function draftsFor(user: User | null) {
  return Object.entries(S.drafts).filter(([k]) => !user || k.split(":")[1] === user.id);
}
export function submissionList(): Submission[] {
  return S.submissions;
}
export function setSessionUserId(id: string | null) {
  S.sessionUserId = id;
  persist();
  emit();
}
export function editSubmissionEvents(id: string) {
  return S.submissions.find((s) => s.id === id)?.events || [];
}
export function saveDraftObject(key: string, draft: Draft) {
  S.drafts[key] = draft;
  persist();
}
export function timeOf(iso: string) {
  return new Date(iso).getTime();
}
export function dueDate(a: { due: string }) {
  return d(a.due);
}
export { computeSignal };
export function seedStateForReset() {
  return seedState();
}
