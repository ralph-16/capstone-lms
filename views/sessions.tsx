"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/lib/icons";
import { addRecordingMarker, cancelRecording, confirmDialog, finishRecording, openModal, useDemo } from "@/lib/store";
import { fmtDate, getCourse, myCourses, pad2, plural } from "@/lib/utils";
import { EmptyState, PageHead } from "@/components/blocks";

function recElapsed(startedAt: string) {
  const total = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
  return pad2(Math.floor(total / 60)) + ":" + pad2(total % 60);
}

export function SessionsView() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const courses = myCourses(S, user);
  const courseIds = courses.map((c) => c.id);
  const list = S.sessions.filter((s) => courseIds.includes(s.courseId) && s.instructorId === user.id);
  const rec = S.recording || null;
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!rec) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [rec?.startedAt]);

  const activeCode = () => {
    const proj = S.ide.files[S.ide.project] || S.ide.files.p2;
    return proj ? proj.contents[proj.active] || "" : "";
  };

  return (
    <>
      <PageHead
        title="Coding sessions"
        lede="Recorded walkthroughs you can replay with your class. This prototype captures code snapshots and teaching markers only."
        actions={!rec ? <button className="btn primary" onClick={() => openModal({ kind: "rec-start" })}><Icon name="play" />Start simulated recording</button> : null}
        eyebrow="Instructor tools"
      />
      {rec ? (
        <div className="rec-bar" role="status">
          <span className="rec-dot" aria-hidden="true" />
          <strong>Recording (simulated)</strong>
          <span className="mono" id="rec-elapsed">{recElapsed(rec.startedAt)}</span>
          <span style={{ color: "#9AA6BB" }}>{(getCourse(S, rec.courseId) || { code: "" }).code} · {rec.title}</span>
          <span className="spacer" />
          <span className="chip neutral" style={{ background: "#242A38", borderColor: "#333B4D", color: "#DCE3F2" }}>{plural(rec.checkpoints.length, "checkpoint")}</span>
          <button className="btn sm" onClick={() => openModal({ kind: "rec-checkpoint" })}><Icon name="plus" />Capture checkpoint</button>
          <button className="btn sm" onClick={() => addRecordingMarker(activeCode())}><Icon name="info" />Add explanation marker</button>
          <button className="btn sm" onClick={finishRecording}><Icon name="check" />Finish &amp; save</button>
          <button className="btn sm ghost" style={{ color: "#C9D3E4" }} onClick={() => confirmDialog({ title: "Cancel this recording?", body: "Captured checkpoints in this recording will be discarded.", confirmLabel: "Discard recording", danger: true, onConfirm: cancelRecording })}>Cancel</button>
        </div>
      ) : null}
      <div className="banner neutral"><Icon name="info" /><div><strong>No video, webcam, microphone, or screen capture.</strong> A recording here is a list of code snapshots and markers. Students replay it as a step-through, not as a video.</div></div>
      <div className="grid g2">
        {list.map((s) => {
          const c = getCourse(S, s.courseId);
          return (
            <section key={s.id} className="card">
              <div className="row" style={{ justifyContent: "space-between" }}><span className="chip violet">{c ? c.code : ""}</span><span className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>{s.duration}</span></div>
              <h3 style={{ marginTop: 8 }}>{s.title}</h3>
              <p className="card-sub">{plural(s.checkpoints.length, "checkpoint")} · recorded {fmtDate(s.recordedAt)} · instructor current point: step {s.currentStep + 1}</p>
              <div className="row" style={{ marginTop: 10, gap: 6 }}>
                <button className="btn sm" onClick={() => openModal({ kind: "session", id: s.id })}><Icon name="list" />View checkpoints</button>
                <button className="btn sm" onClick={() => openModal({ kind: "session-demo", id: s.id })}>Preview player</button>
              </div>
            </section>
          );
        })}
        {list.length ? null : <div className="card"><EmptyState title="No sessions yet" msg="Start a simulated recording and capture at least one checkpoint." /></div>}
      </div>
      <section className="card" style={{ marginTop: 14 }}>
        <h3>What a recording contains</h3>
        <div className="grid g3" style={{ marginTop: 10 }}>
          <div className="notice-card"><h4><Icon name="code" />Code snapshots</h4><p>The editor text at each checkpoint, stored with the step title.</p></div>
          <div className="notice-card"><h4><Icon name="info" />Teaching markers</h4><p>Short notes and explanation markers that appear on the replay timeline.</p></div>
          <div className="notice-card"><h4><Icon name="terminal" />Run output</h4><p>The simulated runner output recorded with the snapshot. Never executed code.</p></div>
        </div>
        <p className="fine">Recordings stay in this browser. They are not uploaded and are not encrypted in this prototype.</p>
        <p className="fine" style={{ marginTop: 6 }}>Students open these recordings from the <Link className="linkbtn" href="/replay">Replay Library</Link>.</p>
      </section>
    </>
  );
}
