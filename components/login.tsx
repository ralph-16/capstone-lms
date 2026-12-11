"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mark, Icon } from "@/lib/icons";
import { PASSWORD, INSTITUTION } from "@/lib/seed";
import { loadState, setLoginError, signIn, togglePassword, useDemo } from "@/lib/store";

export function LoginPage() {
  const { S, UI } = useDemo();
  const router = useRouter();
  const [email, setEmail] = useState("student@provenance.demo");
  const [password, setPassword] = useState(PASSWORD);
  const [remember, setRemember] = useState(true);

  const target = (role?: string) => (role === "IT Staff" ? "/system" : "/overview");

  useEffect(() => {
    loadState();
  }, []);

  useEffect(() => {
    if (!UI.ready) return;
    if (S.sessionUserId) router.replace("/overview");
  }, [UI.ready, S.sessionUserId, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = signIn(email, password);
    if (res.error) {
      setLoginError(res.error);
      return;
    }
    router.push(target(res.role));
  };

  const roles: [string, string][] = [
    ["Administrator", "admin@provenance.demo"],
    ["Instructor", "instructor@provenance.demo"],
    ["Student", "student@provenance.demo"],
    ["IT Staff", "itstaff@provenance.demo"],
  ];

  return (
    <div className="login">
      <section className="login-left">
        <div className="brand-row">
          <div className="mark">
            <Mark />
          </div>
          <div>
            <div className="brand-name">Provenance</div>
            <div className="brand-full">Integrated Learning and Integrity Platform</div>
          </div>
        </div>
        <div className="login-hero">
          <h1>
            Your work.
            <br />
            Your process.
            <br />
            Your proof.
          </h1>
          <p>Provenance brings courses, writing review, and interactive coding replay together in one academic workspace.</p>
          <ul className="hero-points">
            <li>
              <Icon name="pen" />
              <span>Draft and submit writing with an advisory process monitor you can see and answer.</span>
            </li>
            <li>
              <Icon name="code" />
              <span>Practise in a browser coding space with a safe simulated terminal.</span>
            </li>
            <li>
              <Icon name="play" />
              <span>Replay recorded coding sessions step by step, at your own pace.</span>
            </li>
          </ul>
        </div>
        <p className="login-foot">
          Demonstration only. {INSTITUTION} is a fictional institution. All accounts, courses and records are sample data stored locally in this browser. This is not institutional single sign-on.
        </p>
      </section>
      <section className="login-right">
        <div className="login-card">
          <h2>Sign in</h2>
          <p className="login-sub">Choose a demo role, or use the sample credentials.</p>
          <div className="demo-roles" role="group" aria-label="Demo account chooser">
            {roles.map((r) => (
              <button
                key={r[0]}
                type="button"
                className="role-btn"
                onClick={() => {
                  const res = signIn(r[1], PASSWORD);
                  if (res.error) setLoginError(res.error);
                  else router.push(target(res.role));
                }}
              >
                <strong>{r[0]}</strong>
                <span>{r[1]}</span>
              </button>
            ))}
          </div>
          <div className="divider-label">or sign in manually</div>
          <form id="login-form" noValidate onSubmit={submit}>
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input className="input" id="login-email" name="email" type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setLoginError(""); }} aria-describedby="email-error" />
              <div id="email-error" className="err" hidden={!UI.loginError}>
                {UI.loginError}
              </div>
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="pw-wrap">
                <input
                  className="input"
                  id="login-password"
                  name="password"
                  type={UI.passwordShown ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby="password-error"
                />
                <button type="button" className="pw-toggle" onClick={togglePassword} aria-label={UI.passwordShown ? "Hide password" : "Show password"} aria-pressed={UI.passwordShown}>
                  {UI.passwordShown ? "Hide" : "Show"}
                </button>
              </div>
              <div id="password-error" className="err" hidden />
            </div>
            <label className="check" style={{ marginBottom: 14 }}>
              <input type="checkbox" id="remember-demo" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span>Remember this demo session in the browser. This is a local preference only.</span>
            </label>
            <button className="btn primary" type="submit" style={{ width: "100%", padding: 10 }}>
              Sign in
            </button>
          </form>
          <details style={{ marginTop: 16 }}>
            <summary style={{ fontSize: 11.5, color: "var(--brand-blue)", cursor: "pointer", fontWeight: 600 }}>Show demo credentials</summary>
            <div className="mono" style={{ fontSize: 11, color: "var(--ink-soft)", marginTop: 8, lineHeight: 1.9, background: "var(--surface-soft)", border: "1px solid var(--line)", borderRadius: 8, padding: "9px 11px" }}>
              admin@provenance.demo
              <br />
              instructor@provenance.demo
              <br />
              student@provenance.demo
              <br />
              itstaff@provenance.demo
              <br />
              <span style={{ color: "var(--muted)" }}>one password for all: {PASSWORD}</span>
            </div>
          </details>
          <p className="demo-note">
            <Icon name="info" />
            <span>Demonstration only. Simulated authentication with seeded accounts — not a secure production sign-in.</span>
          </p>
        </div>
      </section>
    </div>
  );
}
