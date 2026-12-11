export type Role = "Administrator" | "Instructor" | "Student" | "IT Staff";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  dept: string;
  status: string;
  lastActive: string;
  demo?: boolean;
}

export interface Announcement {
  title: string;
  body: string;
  at: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  section: string;
  instructorId: string;
  term: string;
  ay: string;
  dept: string;
  enrolled: number;
  status: string;
  description: string;
  studentIds: string[];
  announcements: Announcement[];
}

export interface Assignment {
  id: string;
  title: string;
  courseId: string;
  type: string;
  due: string;
  status: string;
  monitor: boolean;
  format: string;
  points: number;
  submissionCount: number;
  instructions: string;
  disclosure: string;
}

export interface WritingEvent {
  type: string;
  label: string;
  at: string;
  chars?: number;
}

export interface ReviewHistory {
  at: string;
  status: string;
  note: string;
  by: string;
}

export interface Review {
  status: string;
  note: string;
  history: ReviewHistory[];
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  title: string;
  words: number;
  submittedAt: string;
  updatedAt: string;
  events: WritingEvent[];
  explanation: { text: string; at: string } | null;
  review: Review;
}

export interface Checkpoint {
  title: string;
  kind: string;
  note: string;
  code: string;
  output: string;
}

export interface Session {
  id: string;
  title: string;
  courseId: string;
  instructorId: string;
  duration: string;
  recordedAt: string;
  currentStep: number;
  checkpoints: Checkpoint[];
}

export interface Notification {
  id: string;
  roles: Role[];
  title: string;
  body: string;
  at: string;
  read: boolean;
  go: { page: string; id?: string } | null;
}

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  role: string;
  action: string;
  record: string;
  status: string;
}

export interface Draft {
  title: string;
  html: string;
  savedAt: string | null;
  events?: WritingEvent[];
}

export interface Project {
  name: string;
  language: string;
  active: string;
  tree: { path: string }[];
  contents: Record<string, string>;
}

export interface IdeState {
  project: string;
  file: string;
  language: string;
  files: Record<string, Project>;
}

export interface Preferences {
  retention: string;
  remember: boolean;
  consent: { writingMonitor: boolean; replayAnalytics: boolean; emailDigest: boolean };
  reducedMotion: boolean;
}

export interface Recording {
  courseId: string;
  title: string;
  startedAt: string;
  checkpoints: Checkpoint[];
}

export interface DemoState {
  users: User[];
  courses: Course[];
  assignments: Assignment[];
  submissions: Submission[];
  sessions: Session[];
  notifications: Notification[];
  audit: AuditEntry[];
  drafts: Record<string, Draft>;
  progress: Record<string, { step: number; at: string }>;
  copies: Record<string, { code: string; at: string }>;
  prefs: Preferences;
  ide: IdeState;
  recording?: Recording | null;
  sessionUserId?: string | null;
}
