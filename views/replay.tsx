"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/lib/icons";
import { addAudit, resetReplayCopy, saveReplayCopy, saveReplayProgress, setFilter, toast, useDemo } from "@/lib/store";
import { fmtDate, fmtTime, getCourse, getSession, getUser, initials, myCourses, nameOf, plural, replayClock, replayCueIndex, replayCues, replayDuration, replayFileName, replayStepAt, replayStepStart, runSimulated } from "@/lib/utils";
import { EmptyState, PageHead, ProgressBar } from "@/components/blocks";
import type { Session } from "@/lib/types";

function highlight(code: string): string {
  const src = String(code || "");
  const re = /(#[^\n]*|\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|class|return|if|else|elif|for|while|in|not|and|or|None|True|False|const|let|var|function|new|import|from|as|true|false|null|this|typeof|print)\b|\b(\d+)\b/g;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let out = "", last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    out += esc(src.slice(last, m.index));
    if (m[1]) out += '<span class="tok-c">' + esc(m[0]) + "</span>";
    else if (m[2]) out += '<span class="tok-s">' + esc(m[0]) + "</span>";
    else if (m[3]) out += '<span class="' + (m[3] === "print" ? "tok-f" : "tok-k") + '">' + esc(m[0]) + "</span>";
    else if (m[4]) out += '<span class="tok-n">' + esc(m[0]) + "</span>";
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last)) + "\n";
}

function ReplayThumb({ s }: { s: Session }) {
  const widths = [64, 48, 71, 40, 57];
  return (
    <div className="rl-thumb" aria-hidden="true">
      {widths.map((w, i) => (
        <div key={i} className="line"><span className="ln">{i + 1}</span><i style={{ width: w + "%" }} /></div>
      ))}
      <span className="play"><Icon name="play" /></span>
      <span className="dur">{s.duration}</span>
    </div>
  );
}

export function ReplayLibraryView() {
  const { S, UI } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const mine = myCourses(S, user);
  const scope = mine.map((c) => c.id);
  const all = S.sessions.filter((s) => scope.includes(s.courseId));
  const courseId = UI.filters.rlCourse || "all";
  const sort = UI.filters.rlSort || "recent";
  const sessions = all.filter((s) => courseId === "all" || s.courseId === courseId).slice();
  sessions.sort((a, b) => {
    if (sort === "title") return a.title.localeCompare(b.title);
    if (sort === "steps") return b.checkpoints.length - a.checkpoints.length;
    return new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime();
  });
  const resume: Session | undefined = all.filter((s) => {
    const p = S.progress[s.id];
    return p && s.checkpoints.length && p.step + 1 < s.checkpoints.length;
  }).sort((a, b) => (S.progress[b.id].step || 0) - (S.progress[a.id].step || 0))[0];
  const rp = resume ? S.progress[resume.id] : null;
  const rpct = resume && rp ? Math.round(((rp.step + 1) / resume.checkpoints.length) * 100) : 0;
  const rc = resume ? getCourse(S, resume.courseId) : null;

  return (
    <>
      <PageHead title="Replay library" lede="Open a recorded session in a player with a timeline, subtitles and a code stage. Each step is a snapshot, not a video." eyebrow="Student learning" />
      {resume ? (
        <section className="rl-continue">
          <ReplayThumb s={resume} />
          <div>
            <span className="chip info"><Icon name="play" />Continue watching</span>
            <h3 style={{ marginTop: 7 }}>{resume.title}</h3>
            <p className="card-sub">{rc ? rc.code : ""} · step {(rp?.step || 0) + 1} of {resume.checkpoints.length} · {rpct}% complete</p>
            <div style={{ marginTop: 9 }}><ProgressBar pct={rpct} /></div>
          </div>
          <Link className="btn primary" href={"/replay/" + resume.id}><Icon name="play" />Resume</Link>
        </section>
      ) : null}
      <div className="rl-toolbar">
        <label className="sr-only" htmlFor="rl-course">Filter by course</label>
        <select className="select" id="rl-course" value={courseId} onChange={(e) => setFilter("rlCourse", e.target.value)}>
          <option value="all">All my courses</option>
          {mine.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
        </select>
        <label className="sr-only" htmlFor="rl-sort">Sort sessions</label>
        <select className="select" id="rl-sort" value={sort} onChange={(e) => setFilter("rlSort", e.target.value)}>
          <option value="recent">Newest first</option>
          <option value="title">Title A–Z</option>
          <option value="steps">Most steps</option>
        </select>
        <span className="count">{plural(sessions.length, "session")}</span>
      </div>
      {sessions.length ? (
        <div className="rl-grid">
          {sessions.map((s) => {
            const c = getCourse(S, s.courseId);
            const inst = getUser(S, s.instructorId);
            const prog = S.progress[s.id];
            const pct = prog ? Math.round(((prog.step + 1) / s.checkpoints.length) * 100) : 0;
            return (
              <section key={s.id} className="card rl-card">
                <ReplayThumb s={s} />
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="chip violet">{c ? c.code : ""}</span>
                  <span className="chip neutral">{plural(s.checkpoints.length, "step")}</span>
                </div>
                <h3>{s.title}</h3>
                <p className="who">{inst ? inst.name : ""} · recorded {fmtDate(s.recordedAt)}</p>
                <div className="bar"><ProgressBar pct={pct} /></div>
                <div className="resume">
                  <span>{prog ? "Step " + (prog.step + 1) + " of " + s.checkpoints.length + " · " + pct + "%" : "Not started"}</span>
                  <Link className={"btn sm" + (prog ? "" : " primary")} href={"/replay/" + s.id}><Icon name="play" />{prog ? "Resume" : "Start"}</Link>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card"><EmptyState title="No sessions for this filter" msg="Choose another course to see its recordings." /></div>
      )}
      <p className="fine" style={{ marginTop: 14 }}>Recordings are simulated local records. Progress and personal copies stay in this browser.</p>
    </>
  );
}

export function ReplayPlayerView({ id }: { id: string }) {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId) || null;
  const s = getSession(S, id);
  const inScope = s ? myCourses(S, user).some((c) => c.id === s.courseId) : false;
  if (!s || !inScope) {
    return (
      <>
        <PageHead title="Replay" lede="Session not found." />
        <div className="card"><EmptyState title="Session not found" msg="Return to the library and choose a session." action={<Link className="btn sm" href="/replay"><Icon name="back" />Back to library</Link>} /></div>
      </>
    );
  }
  const c = getCourse(S, s.courseId);
  return (
    <>
      <PageHead
        title={s.title}
        lede={(c ? c.code + " · " + c.title : "") + " · recorded by " + nameOf(S, s.instructorId) + " · " + fmtDate(s.recordedAt)}
        actions={<><Link className="btn" href="/replay"><Icon name="back" />Library</Link><PlayerStepLabel id={s.id} /></>}
        eyebrow="Replay"
      />
      <ReplayPlayer sessionId={s.id} />
      <p className="fine" style={{ marginTop: 12 }}>This player uses code snapshots, subtitles and step markers. There is no video or audio, and playback timing is simulated. Your personal copy never changes the instructor’s recording.</p>
    </>
  );
}

function PlayerStepLabel({ id }: { id: string }) {
  const { S } = useDemo();
  const s = getSession(S, id);
  const step = s ? Math.max(0, Math.min((S.progress[id] || { step: 0 }).step || 0, s.checkpoints.length - 1)) : 0;
  if (!s) return null;
  return <span className="chip info" id="rp-step-label">Step {step + 1} of {s.checkpoints.length}</span>;
}

export function ReplayPreview({ sessionId }: { sessionId: Session["id"] }) {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId) || null;
  const s = getSession(S, sessionId);
  const inScope = s ? myCourses(S, user).some((c) => c.id === s.courseId) : false;
  if (!s || !inScope) return null;
  const cp = s.checkpoints[0];
  return (
    <div className="player" style={{ boxShadow: "none" }}>
      <div className="player-head"><div><h3 style={{ fontSize: 14 }}>{s.title}</h3><p className="card-sub">{plural(s.checkpoints.length, "checkpoint")} · read-only preview</p></div><span className="chip neutral">Preview</span></div>
      <div className="ckpt" style={{ borderTop: 0 }}>
        <h4>Step 1 of {s.checkpoints.length}: {cp.title}</h4>
        <p>{cp.note}</p>
        <div className="code-view"><pre dangerouslySetInnerHTML={{ __html: highlight(cp.code || "") }} /></div>
      </div>
      <div className="ckpt"><p style={{ fontSize: 11.5, color: "var(--muted)" }}>The player, subtitles, timeline and personal copy are in the student Replay Library.</p></div>
    </div>
  );
}

function ReplayPlayer({ sessionId }: { sessionId: string }) {
  const { S } = useDemo();
  const s = getSession(S, sessionId);
  const [t, setT] = useState(() => {
    if (!s) return 0;
    const prog = S.progress[s.id];
    const step = Math.max(0, Math.min(prog?.step || 0, s.checkpoints.length - 1));
    return replayStepStart(s, step) + 0.001;
  });
  const [playing, setPlaying] = useState(false);
  const [cc, setCc] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [copyText, setCopyText] = useState(() => {
    if (!s) return "";
    const prog = S.progress[s.id];
    const step = Math.max(0, Math.min(prog?.step || 0, s.checkpoints.length - 1));
    const cp0 = s.checkpoints[step] || s.checkpoints[0];
    const copy0 = S.copies[s.id];
    return copy0 ? copy0.code : cp0.code;
  });
  const [output, setOutput] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const dragging = useRef(false);
  const seekRef = useRef<HTMLDivElement>(null);

  const dur = s ? Math.max(1, replayDuration(s)) : 1;

  const seek = useCallback((nt: number) => setT(Math.max(0, Math.min(dur, nt || 0))), [dur]);
  const jumpTo = (st: number) => {
    if (!s) return;
    const i = Math.max(0, Math.min(s.checkpoints.length - 1, Math.round(st)));
    seek(replayStepStart(s, i) + 0.001);
    saveReplayProgress(s.id, i);
  };
  const seekFromPointer = (clientX: number) => {
    const el = seekRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return;
    seek(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * dur);
  };

  useEffect(() => {
    if (!s || !playing) return;
    timer.current = setInterval(() => {
      setT((prev) => {
        const next = Math.min(dur, prev + 0.1 * speed);
        if (next >= dur) {
          setPlaying(false);
          toast("Replay reached the end. Press play to watch again.", "ok");
        }
        return next;
      });
    }, 100);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [playing, speed, dur, s]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!s) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
      if (e.key === "ArrowLeft") seek(t - 5);
      if (e.key === "ArrowRight") seek(t + 5);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s, t, seek]);

  if (!s) return null;
  const step = replayStepAt(s, t);
  const cp = s.checkpoints[step] || s.checkpoints[0];
  const copy = S.copies[s.id];
  const pct = (t / dur) * 100;
  const title = cp?.title || "";

  const out = cp.output || runSimulated(cp.code || "", "python").output || "No output recorded for this step.";

  return (
    <div className="replay">
      <div className="rp-col">
        <div className="vp">
          <div className="vp-bar">
            <span className="who"><span className="av">{initials(nameOf(S, s.instructorId))}</span><b>{nameOf(S, s.instructorId)}</b></span>
            <span style={{ color: "#78849B" }}>·</span>
            <span>{plural(s.checkpoints.length, "step")} · {s.duration}</span>
            <span className="spacer" />
            <span className="vp-tag"><Icon name="play" />Code replay</span>
          </div>
          <div className="vp-stage" id="rp-stage">
            <div className="vp-file"><Icon name="file" /><span>{replayFileName(s)}</span><span className="snap">snapshot {step + 1} of {s.checkpoints.length}</span></div>
            <div className="vp-code">
              <pre className="ln" aria-hidden="true">{cp.code.split("\n").map((_, i) => i + 1).join("\n")}</pre>
              <pre className="src"><code dangerouslySetInnerHTML={{ __html: highlight(cp.code || "") }} /></pre>
            </div>
          </div>
          <div className="vp-cc">
            <span className="cc-tag">CC</span>
            <div id="rp-cc-body">
              {cc ? <p>{replayCues(s, step)[replayCueIndex(s, step, t)] || ""}</p> : <p className="dim">Subtitles are off. Press CC to show the step note as captions.</p>}
            </div>
          </div>
          <div className="vp-ctrl">
            <div
              ref={seekRef}
              className="vp-seek"
              id="rp-seek"
              role="slider"
              tabIndex={0}
              aria-label="Replay position"
              aria-valuemin={0}
              aria-valuemax={Math.round(dur)}
              aria-valuenow={Math.round(t)}
              aria-valuetext={replayClock(t) + " of " + s.duration}
              onPointerDown={(e) => { if ((e.target as HTMLElement).closest(".tick")) return; dragging.current = true; seekFromPointer(e.clientX); }}
              onPointerMove={(e) => { if (dragging.current) seekFromPointer(e.clientX); }}
              onPointerUp={() => { dragging.current = false; }}
              onKeyDown={(e) => { if (e.key === "ArrowLeft") seek(t - 5); if (e.key === "ArrowRight") seek(t + 5); }}
            >
              <div className="track">
                <span className="fill" id="rp-fill" style={{ width: pct.toFixed(3) + "%" }} />
                {s.checkpoints.map((c2, i) => (
                  <button key={i} className={"tick " + (i === step ? "current" : i < step ? "done" : "")} style={{ left: (i / s.checkpoints.length * 100).toFixed(2) + "%" }} onClick={() => jumpTo(i)} title={replayClock(replayStepStart(s, i)) + " · " + c2.title} aria-label={"Step " + (i + 1) + ": " + c2.title} />
                ))}
                <i className="knob" id="rp-knob" style={{ left: pct.toFixed(3) + "%" }} />
              </div>
            </div>
            <div className="vp-row">
              <button className="vp-btn big" id="rp-play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} title="Play or pause (space)">{playing ? <Icon name="pause" /> : <Icon name="play" />}</button>
              <button className="vp-btn" onClick={() => seek(t - 10)} aria-label="Back 10 seconds" title="Back 10 seconds"><Icon name="back10" /><span className="vp-num">10</span></button>
              <button className="vp-btn" onClick={() => seek(t + 10)} aria-label="Forward 10 seconds" title="Forward 10 seconds"><Icon name="fwd10" /><span className="vp-num">10</span></button>
              <button className="vp-btn" onClick={() => jumpTo(step - 1)} aria-label="Previous step" title="Previous step"><Icon name="left" /></button>
              <button className="vp-btn" onClick={() => jumpTo(step + 1)} aria-label="Next step" title="Next step"><Icon name="right" /></button>
              <span className="vp-time"><b id="rp-now">{replayClock(t)}</b> / {replayClock(dur)}</span>
              <span className="spacer" />
              <button className={"vp-btn" + (cc ? " on" : "")} id="rp-cc" onClick={() => setCc((v) => !v)} aria-pressed={cc} title="Show or hide subtitles">CC</button>
              <label className="sr-only" htmlFor="rp-speed">Playback speed</label>
              <select id="rp-speed" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value) || 1)}>
                {[0.5, 1, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
              </select>
              <button className="vp-btn" onClick={() => { jumpTo(s.currentStep); toast("Jumped to the instructor’s current checkpoint.", "ok"); }} title="Jump to the instructor’s current point"><Icon name="bolt" />Instructor</button>
            </div>
            <p className="vp-hint">Space plays or pauses. Left and right arrow keys move 5 seconds. Subtitles follow the step note.</p>
          </div>
        </div>
        <section className="card">
          <div id="rp-note">
            <div className="row" style={{ justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
              <div><span className="eyebrow">Step {step + 1} of {s.checkpoints.length}</span><h3 style={{ marginTop: 2 }}>{title}</h3></div>
              <span className={"chip " + (cp.kind === "Code edit" ? "info" : cp.kind === "Run output" ? "success" : cp.kind === "Instructor note" ? "warn" : "violet")}>{cp.kind}</span>
            </div>
            <p style={{ fontSize: 12.5, color: "var(--ink-soft)", lineHeight: 1.55, marginTop: 6 }}>{cp.note}</p>
            <p className="fine">Instructor snapshot — read only. Recorded {fmtTime(s.recordedAt)} in the demo timeline.</p>
          </div>
        </section>
        <section className="card">
          <div id="rp-out">
            <div className="row" style={{ justifyContent: "space-between" }}><h3 style={{ fontSize: 14 }}>Output at this step</h3><span className="chip neutral">Recorded</span></div>
            <div className="code-view" style={{ marginTop: 8 }}><pre className="dim">{out}</pre></div>
            <p className="fine">Recorded with the snapshot through the simulated runner. Nothing was executed.</p>
          </div>
        </section>
        <section className="card">
          <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
            <div><h3 style={{ fontSize: 14 }}>Your personal copy</h3><p className="card-sub">Saved in this browser. The recording is not changed.</p></div>
            <span className={"chip " + (copy ? "info" : "neutral")}>{copy ? "Copy saved " + fmtTime(copy.at) : "Using instructor snapshot"}</span>
          </div>
          <textarea className="textarea mono" id="rp-copy" rows={7} style={{ marginTop: 9, fontSize: 11.5 }} aria-label="Your personal copy of this step" value={copyText} onChange={(e) => setCopyText(e.target.value)} />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn sm" onClick={() => saveReplayCopy(s.id, copyText)}><Icon name="save" />Save my copy</button>
            <button className="btn sm" onClick={() => { const res = runSimulated(copyText, /function|console\.log|const /.test(copyText) ? "JavaScript" : "Python"); setOutput(res.output + (res.note ? "\n\n" + res.note : "")); addAudit("Ran personal replay copy", s.title, "Simulated"); }}><Icon name="run" />Run my copy</button>
            <button className="btn sm ghost" onClick={() => { resetReplayCopy(s.id); setCopyText(cp.code); }}><Icon name="refresh" />Use instructor version</button>
          </div>
          <pre id="rp-output" className="code-view" style={{ marginTop: 8, color: "#A9D6B4", fontSize: 11.5 }} aria-live="polite">{output}</pre>
        </section>
      </div>
      <div className="rp-col">
        <section className="card">
          <h3>Timeline</h3><p className="card-sub">Every checkpoint with its time. Click one to jump there.</p>
          <ul className="timeline" style={{ marginTop: 10 }}>
            {s.checkpoints.map((c2, i) => (
              <li key={i} className={i === step ? "blue" : ""} data-rp-step={i}>
                <button className="linkbtn" style={{ textAlign: "left", fontSize: 11.5, color: i === step ? "var(--brand-blue)" : "var(--ink)" }} onClick={() => jumpTo(i)}>{c2.title}</button>
                <span className="m">{c2.kind}{i === s.currentStep ? " · instructor point" : ""}</span>
                <time>{replayClock(replayStepStart(s, i))}</time>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h3>Session progress</h3>
          <div id="rp-progress">
            <ProgressBar pct={Math.round(((step + 1) / s.checkpoints.length) * 100)} />
            <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 5 }}>{step + 1} of {s.checkpoints.length} checkpoints viewed. Progress is saved in this browser.</p>
          </div>
          <p className="fine">Playing to the end does not mark the session complete for your instructor. This is a local learning aid.</p>
        </section>
      </div>
    </div>
  );
}

export function ReplayPlayerPage({ id }: { id: string }) {
  return <ReplayPlayerView id={id} />;
}
