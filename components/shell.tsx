"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Mark, Icon } from "@/lib/icons";
import {
  markNotificationRead,
  openModal,
  setSearch,
  signOut,
  toggleNotif,
  toggleProfile,
  setSidebar,
  resetDemo,
  addAudit,
  toast,
  useDemo,
  confirmDialog,
} from "@/lib/store";
import { canAccess, fmtDT, initials, myAssignments, myCourses, NAV, notificationsFor, openCases, PAGE_TITLES, unreadCount } from "@/lib/utils";
import { ModalHost } from "./modals";
import { RoleChip } from "./blocks";
import type { DemoState } from "@/lib/types";

const ROUTE_VIEW: Record<string, string> = {
  "/overview": "overview",
  "/courses": "courses",
  "/assignments": "assignments",
  "/writing": "writing",
  "/coding": "coding",
  "/integrity": "integrity",
  "/sessions": "sessions",
  "/replay": "replay",
  "/reports": "reports",
  "/users": "users",
  "/access": "access",
  "/audit": "audit",
  "/activity": "activity",
  "/settings": "settings",
  "/security": "security",
  "/integrations": "integrations",
  "/system": "sysov",
};

type SearchResult = { kind: string; label: string; page: string; id: string };

function globalSearch(S: DemoState, q: string, user: DemoState["users"][number] | null): SearchResult[] {
  const term = q.trim().toLowerCase();
  const out: SearchResult[] = [];
  if (term.length < 2 || !user) return out;
  const canSeeDirectory = user.role === "Administrator" || user.role === "IT Staff";
  const courses = myCourses(S, user);
  const courseIds = courses.map((c) => c.id);
  const assignments = myAssignments(S, user);
  const assignmentIds = assignments.map((a) => a.id);
  courses.forEach((c) => {
    if ((c.code + " " + c.title + " " + c.section).toLowerCase().includes(term)) out.push({ kind: "Course", label: c.code + " · " + c.title, page: "courses", id: c.id });
  });
  assignments.forEach((a) => {
    if (a.title.toLowerCase().includes(term)) out.push({ kind: "Assignment", label: a.title, page: "assignments", id: a.id });
  });
  if (canSeeDirectory) {
    S.users.forEach((u) => {
      if ((u.name + " " + u.email).toLowerCase().includes(term))
        out.push({ kind: "Person", label: u.name + " · " + u.role, page: user.role === "IT Staff" ? "access" : "users", id: u.id });
    });
  }
  S.submissions.forEach((s) => {
    if (!assignmentIds.includes(s.assignmentId)) return;
    if (user.role === "Student" && s.studentId !== user.id) return;
    const name = S.users.find((u) => u.id === s.studentId)?.name || "Unknown user";
    if ((s.title + " " + name).toLowerCase().includes(term)) out.push({ kind: "Submission", label: s.title + " · " + name, page: canAccess(S, "integrity") ? "integrity" : "writing", id: s.id });
  });
  S.sessions.forEach((s) => {
    if (!courseIds.includes(s.courseId)) return;
    if (s.title.toLowerCase().includes(term)) out.push({ kind: "Session", label: s.title, page: canAccess(S, "replay") ? "replay" : "sessions", id: s.id });
  });
  return out.slice(0, 8);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { S, UI } = useDemo();
  const [activeResult, setActiveResult] = useState(0);
  const pathname = usePathname();
  const router = useRouter();
  const view = ROUTE_VIEW[pathname] || (pathname.startsWith("/replay/") ? "replay" : "overview");
  const user = S.users.find((u) => u.id === S.sessionUserId) || null;

  useEffect(() => {
    if (!UI.ready) return;
    if (!user) router.replace("/");
  }, [UI.ready, user, router]);

  useEffect(() => {
    setSidebar(false);
  }, [pathname]);

  if (!UI.ready || !user) return <div id="root" />;

  const unread = unreadCount(S, user);
  const navItems = NAV[user.role] || [];
  const cases = openCases(S);
  const notifs = notificationsFor(S, user);
  const results = globalSearch(S, UI.search, user);
  const activeIndex = results.length ? Math.min(activeResult, results.length - 1) : -1;
  const listOpen = !!UI.search.trim() && results.length > 0;
  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length) setActiveResult((i) => (Math.min(i, results.length - 1) + 1) % results.length);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) setActiveResult((i) => (Math.min(i, results.length - 1) - 1 + results.length) % results.length);
      return;
    }
    if (e.key === "Enter") {
      const hit = results[activeIndex];
      if (hit) {
        e.preventDefault();
        pick(hit);
      }
      return;
    }
    if (e.key === "Escape" && UI.search) {
      e.preventDefault();
      setSearch("");
      setActiveResult(0);
    }
  };

  const go = (page: string, id?: string) => {
    router.push(page === "sysov" ? "/system" : "/" + page);
    if (id) {
      if (page === "integrity") openModal({ kind: "case", id });
      if (page === "assignments") openModal({ kind: "assignment", id });
      if (page === "courses") openModal({ kind: "course", id });
    }
    window.scrollTo(0, 0);
  };

  const pick = (r: SearchResult) => {
    setSearch("");
    go(r.page, r.id);
  };

  return (
    <>
      <a className="skip" href="#main">Skip to main content</a>
      <div className="app">
        <aside className={"sidebar" + (UI.sidebar ? " open" : "")} id="sidebar" aria-label="Main navigation">
          <div className="side-brand">
            <div className="mark">
              <Mark />
            </div>
            <div>
              <div className="brand-name" style={{ fontSize: 16 }}>
                Provenance
              </div>
              <div className="brand-full" style={{ fontSize: 9.5 }}>
                Integrated Learning &amp; Integrity
              </div>
            </div>
          </div>
          <div className="demo-badge">
            <span className="dot" />
            DEMO ENVIRONMENT
          </div>
          <div className="nav-label">Workspace</div>
          <nav className="nav" aria-label="Primary">
            {navItems.map((n) => {
              const active = view === n[0];
              const count = n[0] === "integrity" && user.role === "Instructor" && cases.length ? <span className="count">{cases.length}</span> : null;
              return (
                <Link key={n[0]} className={"nav-item" + (active ? " active" : "")} href={n[0] === "sysov" ? "/system" : "/" + n[0]} aria-current={active ? "page" : undefined}>
                  <Icon name={n[2]} />
                  <span>{n[1]}</span>
                  {count}
                </Link>
              );
            })}
          </nav>
          {user.role === "Instructor" || user.role === "Student" ? (
            <div className="side-course">
              <div className="nav-label">Course context</div>
              {(user.role === "Student" ? S.courses.filter((c) => c.studentIds.includes(user.id)) : S.courses.filter((c) => c.instructorId === user.id))
                .slice(0, 3)
                .map((c) => (
                  <button key={c.id} className="nav-item" style={{ fontSize: 12 }} onClick={() => openModal({ kind: "course", id: c.id })}>
                    <span className="mono" style={{ color: "var(--brand-violet)", fontSize: 10.5 }}>
                      {c.code}
                    </span>
                    <span>{c.title}</span>
                  </button>
                ))}
              {S.courses.length === 0 ? <p style={{ fontSize: 11, color: "var(--muted)", padding: "2px 9px" }}>No courses yet.</p> : null}
            </div>
          ) : (
            <div className="side-course">
              <div className="nav-label">Demo data</div>
              <p style={{ fontSize: 10.5, color: "var(--muted)", padding: "0 9px 8px", lineHeight: 1.45 }}>
                Seeded sample records for Sample Philippine College of Information Technology. Nothing here is a real institutional record.
              </p>
            </div>
          )}
          <button className="side-user" onClick={toggleProfile} aria-haspopup="menu" aria-expanded={UI.profile}>
            <span className="avatar">{initials(user.name)}</span>
            <span className="who">
              <strong>{user.name}</strong>
              <span>{user.role}</span>
            </span>
            <Icon name="right" />
          </button>
        </aside>
        {UI.sidebar ? <button className="scrim" onClick={() => setSidebar(false)} aria-label="Close navigation" /> : null}
        <div className="main">
          <header className="topbar">
            <button className="icon-btn menu-btn" onClick={() => setSidebar(true)} aria-label="Open navigation" aria-controls="sidebar">
              <Icon name="menu" />
            </button>
            <div className="crumb">
              <strong>{PAGE_TITLES[view] || "Overview"}</strong>
              <span className="crumb-sep" aria-hidden="true">
                ·
              </span>
              <span className="nowrap role-tag">{user.role}</span>
            </div>
            <div className="search-wrap">
              <Icon name="search" />
              <label className="sr-only" htmlFor="global-search">
                Search courses, assignments, people and submissions
              </label>
              <input
                id="global-search"
                type="search"
                placeholder="Search courses, people, submissions"
                value={UI.search}
                autoComplete="off"
                role="combobox"
                aria-expanded={listOpen}
                aria-controls="search-results"
                aria-autocomplete="list"
                aria-activedescendant={listOpen && activeIndex >= 0 ? "sr-opt-" + activeIndex : undefined}
                onChange={(e) => { setSearch(e.target.value); setActiveResult(0); }}
                onKeyDown={onSearchKey}
              />
              {UI.search.trim() ? (
                <div className="search-results" id="search-results" role="listbox">
                  {results.length ? (
                    results.map((r, i) => (
                      <button key={r.kind + r.id} id={"sr-opt-" + i} className="sr-item" role="option" aria-selected={i === activeIndex} tabIndex={-1} onClick={() => pick(r)}>
                        <span className="k">{r.kind}</span>
                        <span className="t">{r.label}</span>
                      </button>
                    ))
                  ) : (
                    <div className="empty" style={{ padding: "18px 12px" }}>
                      <p>No records match “{UI.search}”. Try a course code, a name, or an assignment title.</p>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            <div style={{ position: "relative" }}>
              <button className="icon-btn" onClick={toggleNotif} aria-label={"Notifications (" + unread + " unread)"} aria-expanded={UI.notif}>
                <Icon name="bell" />
                {unread ? <span className="pip" /> : null}
              </button>
              {UI.notif ? (
                <div className="popover" role="region" aria-label="Notifications">
                  <div className="pop-head">
                    <h4>Notifications</h4>
                    <span className="chip neutral">{unread} unread</span>
                  </div>
                  {notifs.length ? (
                    notifs.map((n) => (
                      <button
                        key={n.id}
                        className={"notif-item " + (n.read ? "read" : "")}
                        onClick={() => {
                          const done = markNotificationRead(n.id);
                          if (!done) return;
                          if (done.go) go(done.go.page, done.go.id);
                        }}
                      >
                        <span className="dot" />
                        <span>
                          <strong>{n.title}</strong>
                          <p>{n.body}</p>
                          <time>{fmtDT(n.at)}</time>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="empty" style={{ padding: 22 }}>
                      <p>No notifications for this role.</p>
                    </div>
                  )}
                  <div style={{ padding: "8px 12px", fontSize: 10.5, color: "var(--muted)" }}>Demo notifications. All content is fictional.</div>
                </div>
              ) : null}
            </div>
            <div style={{ position: "relative" }}>
              <button
                className="icon-btn"
                onClick={toggleProfile}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={UI.profile}
                style={{ width: "auto", display: "inline-flex", alignItems: "center", gap: 7, padding: "3px 7px 3px 3px", border: "1px solid var(--line)" }}
              >
                <span className="avatar" style={{ width: 26, height: 26, fontSize: 10 }}>
                  {initials(user.name)}
                </span>
                <Icon name="right" />
              </button>
              {UI.profile ? <ProfileMenu /> : null}
            </div>
          </header>
          <main id="main" className="page" tabIndex={-1}>
            {canAccess(S, view) ? children : (
              <div className="banner warn">
                <Icon name="alert" />
                <div>
                  <strong>This area is not part of your role.</strong> Sign out and choose another demo account to see it. Your current role is {user.role}.
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
      <ModalHost />
      <div id="toast-region" className="toast-region" role="status" aria-live="polite" aria-atomic="false">
        {UI.toasts.map((t) => (
          <div key={t.id} className={"toast " + t.kind.replace(" fading", "")} style={{ opacity: t.kind.includes("fading") ? 0 : 1, transition: "opacity .2s" }}>
            <Icon name={t.kind.startsWith("err") || t.kind.startsWith("warn") ? "alert" : "check"} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function ProfileMenu() {
  const { S } = useDemo();
  const router = useRouter();
  const user = S.users.find((u) => u.id === S.sessionUserId);
  if (!user) return null;
  const settingsPage = user.role === "IT Staff" ? "/security" : user.role === "Student" ? "/activity" : user.role === "Instructor" ? "/reports" : "/settings";
  return (
    <div className="popover profile-menu" role="menu">
      <div className="who">
        <strong>{user.name}</strong>
        <span>{user.email}</span>
        <div style={{ marginTop: 6 }}>
          <RoleChip role={user.role} />
        </div>
      </div>
      <button className="menu-link" onClick={() => router.push(settingsPage)}>
        <Icon name="settings" />
        Role settings
      </button>
      <button
        className="menu-link"
        onClick={() =>
          confirmDialog({
            title: "Reset demo data?",
            sub: "This replaces every local change.",
            body: "All drafts, submissions, review decisions, recordings and settings in this browser return to the seeded demo dataset. This cannot be undone.",
            confirmLabel: "Reset demo data",
            danger: true,
            onConfirm: () => {
              resetDemo();
              addAudit("Reset demo data", "Local browser storage", "Restored");
              toast("Demo data restored to the seeded dataset.", "ok");
            },
          })
        }
      >
        <Icon name="refresh" />
        Reset demo data
      </button>
      <button className="menu-link" onClick={() => openModal({ kind: "about" })}>
        <Icon name="info" />
        About this demo
      </button>
      <button
        className="menu-link"
        onClick={() => {
          signOut();
          router.replace("/");
        }}
      >
        <Icon name="logout" />
        Sign out
      </button>
    </div>
  );
}
