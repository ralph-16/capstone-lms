"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/lib/icons";
import { confirmDialog, openModal, recordPasteDemo, saveDraft, submitDraft, toast, useDemo } from "@/lib/store";
import { computeSignal, dueState, fmtDate, fmtDT, fmtDateShort, fmtTime, getCourse, myAssignments, plural, sanitizeHTML, studentSubmission, wordCount } from "@/lib/utils";
import { CategoryChip, EmptyState, PageHead, ReviewChip } from "@/components/blocks";
import { draftKey } from "@/lib/store";

const SAMPLE_PASTE = "In this section I explain how I tested the program and what I changed after the first attempt. I compared the printed output with the expected order and corrected the pointer assignment.";

export function WritingView({ assignmentId }: { assignmentId?: string }) {
  const { S } = useDemo();
  const router = useRouter();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const mine = myAssignments(S, user);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    const loadKey = assignmentId || "__first";
    if (el && el.dataset.loaded !== loadKey) {
      el.dataset.loaded = loadKey;
      const first = mine[0];
      const a = (assignmentId && mine.find((x) => x.id === assignmentId)) || first;
      if (!a) return;
      const sub = studentSubmission(S, a.id, user.id);
      const dr = S.drafts[draftKey(a.id, user.id)];
      const html = dr ? dr.html : sub ? "<p>" + sub.title + "</p>" : "";
      el.innerHTML = sanitizeHTML(html || "");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, [S, user, mine, assignmentId]);

  if (!mine.length) {
    return (
      <>
        <PageHead title="Writing workspace" lede="No assignments are available to you." />
        <div className="card"><EmptyState title="No assignments yet" msg="Ask your instructor to enrol you in a course." /></div>
      </>
    );
  }

  const a = (assignmentId && mine.find((x) => x.id === assignmentId)) || mine[0];
  const course = getCourse(S, a.courseId);
  const existingSub = studentSubmission(S, a.id, user.id);
  const key = draftKey(a.id, user.id);
  const draft = S.drafts[key];
  const events = existingSub ? existingSub.events : draft && draft.events ? draft.events : [];
  const sig = computeSignal(events);
  const review = existingSub && existingSub.review ? existingSub.review : null;

  const readDoc = () => ({
    title: (document.getElementById("doc-title") as HTMLInputElement | null)?.value.trim() || "",
    html: sanitizeHTML(bodyRef.current?.innerHTML || ""),
  });

  const doSave = (silent?: boolean) => {
    const doc = readDoc();
    saveDraft(a.id, doc, silent);
  };

  const doPasteDemo = () => {
    doSave(true);
    const el = bodyRef.current;
    if (el) {
      const p = document.createElement("p");
      p.textContent = SAMPLE_PASTE;
      el.appendChild(p);
    }
    saveDraft(a.id, readDoc(), true);
    recordPasteDemo(a.id, SAMPLE_PASTE.length);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const doPreview = () => {
    const doc = readDoc();
    openModal({ kind: "doc-preview", title: doc.title || "Untitled", html: doc.html });
  };

  const doSubmit = () => {
    const doc = readDoc();
    const words = wordCount(doc.html);
    if (words < 40) {
      toast("Add at least 40 words before submitting this demo copy.", "warn");
      return;
    }
    confirmDialog({
      title: "Submit this writing?",
      sub: (doc.title || "Untitled") + " · " + plural(words, "word"),
      body: "Your draft is saved with the recorded drafting events. You can still add an explanation after submission. A signal never blocks a submission and never changes a grade.",
      confirmLabel: "Submit demo copy",
      onConfirm: () => {
        doSave(true);
        submitDraft(a.id, readDoc());
      },
    });
  };

  const fmt = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    bodyRef.current?.focus();
  };

  return (
    <>
      <PageHead
        title="Writing workspace"
        lede="Draft, save, and submit writing. The process monitor shows you every event it records."
        actions={
          <>
            <select className="select" style={{ minWidth: 240 }} aria-label="Choose assignment" value={a.id} onChange={(e) => router.push("/writing?assignment=" + e.target.value)}>
              {mine.map((x) => {
                const c = getCourse(S, x.courseId);
                return <option key={x.id} value={x.id}>{c ? c.code : ""} · {x.title}</option>;
              })}
            </select>
            {existingSub ? <span className="chip success"><span className="dot" />Submitted</span> : <span className="chip info"><span className="dot" />Draft</span>}
          </>
        }
        eyebrow={course ? course.code + " · " + course.title : ""}
      />
      <div className="ws">
        <div className="stack">
          <div className="doc-shell">
            <div className="doc-toolbar" role="toolbar" aria-label="Formatting">
              <button onClick={() => fmt("bold")} aria-label="Bold" title="Bold"><strong>B</strong></button>
              <button onClick={() => fmt("italic")} aria-label="Italic" title="Italic"><em>I</em></button>
              <button onClick={() => fmt("underline")} aria-label="Underline" title="Underline"><u>U</u></button>
              <span className="sep" />
              <button onClick={() => fmt("formatBlock", "h2")} aria-label="Heading" title="Heading">H2</button>
              <button onClick={() => fmt("insertUnorderedList")} aria-label="Bulleted list" title="Bulleted list">•</button>
              <button onClick={() => fmt("insertOrderedList")} aria-label="Numbered list" title="Numbered list">1.</button>
              <span className="sep" />
              <button onClick={() => fmt("undo")} aria-label="Undo" title="Undo"><Icon name="back" /></button>
              <button onClick={() => fmt("redo")} aria-label="Redo" title="Redo"><Icon name="arrow" /></button>
              <span className="save-state" id="save-state"><span className="dot" />{draft?.savedAt ? "Saved " + fmtTime(draft.savedAt) : "Not saved yet"}</span>
            </div>
            <div className="doc-canvas">
              <label className="sr-only" htmlFor="doc-title">Document title</label>
              <ContentTitle key={a.id} initial={draft?.title || (existingSub ? existingSub.title : "")} />
              <div ref={bodyRef} className="doc-body" id="doc-body" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Document body" data-ph="Start writing here, or use “Try sample paste event” to see the monitor work." />
            </div>
            <div className="doc-foot">
              <WordCount bodyRef={bodyRef} />
              <span className="row" style={{ gap: 8 }}>
                <button className="btn sm" onClick={doPreview}><Icon name="eye" />Preview</button>
                <button className="btn sm" onClick={() => doSave()}><Icon name="save" />Save draft</button>
                <button className="btn sm primary" onClick={doSubmit}><Icon name="check" />{existingSub ? "Resubmit demo copy" : "Submit"}</button>
              </span>
            </div>
          </div>
          <section className="card">
            <h3>Assignment context</h3>
            <div className="meta-grid" style={{ marginTop: 9 }}>
              <div><div className="k">Course</div><div className="v">{course ? course.code : ""}</div></div>
              <div><div className="k">Due</div><div className="v">{fmtDate(a.due)}</div></div>
              <div><div className="k">State</div><div className="v">{dueState(S, a, user.id).label}</div></div>
              <div><div className="k">Monitor</div><div className="v">{a.monitor ? "Advisory on" : "Off"}</div></div>
            </div>
            <p style={{ fontSize: 12, color: "var(--ink-soft)", marginTop: 10, lineHeight: 1.55 }}>{a.instructions}</p>
            <p className="fine">{a.disclosure}</p>
          </section>
        </div>
        <div className="stack">
          <section className="card signal">
            <div className="signal-head"><div><h3>Advisory integrity signal</h3><p className="card-sub">Illustrative only — not a detector</p></div><CategoryChip category={sig.category} /></div>
            <div className="gauge"><div className="num">{sig.score}</div><div className="lab">out of 100<br />advisory indicator</div><div style={{ marginLeft: "auto" }}><button className="btn sm" onClick={() => openModal({ kind: "monitor-info" })}><Icon name="info" />How this works</button></div></div>
            {sig.reasons.length ? (
              <ul className="reasons">{sig.reasons.map((r) => <li key={r.label}>{r.label}</li>)}</ul>
            ) : (
              <p style={{ fontSize: 11.5, color: "var(--ink-soft)" }}>No signals recorded. The score stays at the low baseline while drafting activity is normal.</p>
            )}
            <p className="fine">This is a simulated advisory signal, not proof of AI use or misconduct. Human review is required.</p>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              <button className="btn sm" onClick={doPasteDemo}>Try sample paste event</button>
              {a.monitor ? <button className="btn sm ghost" onClick={() => openModal({ kind: "monitor-off" })}>Monitor details</button> : null}
            </div>
          </section>
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between" }}><h3>Drafting timeline</h3><span className="chip neutral">{events.length} events</span></div>
            {events.length ? (
              <ul className="timeline" style={{ marginTop: 10 }}>
                {events.slice().reverse().map((e, i) => (
                  <li key={i} className={e.type === "paste" ? "amber" : e.type === "submit" ? "blue" : ""}>
                    <span className="t">{e.label}</span>
                    {e.chars ? <span className="m">±{e.chars.toLocaleString("en-PH")} characters inserted</span> : null}
                    <time>{fmtTime(e.at)} · {fmtDateShort(e.at)}</time>
                  </li>
                ))}
              </ul>
            ) : <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8 }}>No events yet. Save the draft to start a timeline.</p>}
          </section>
          <section className="card">
            <h3>Student explanation</h3>
            {!existingSub ? <p className="card-sub" style={{ marginTop: 3 }}>Only available with a submitted record. Submit a demo copy, or open the seeded submission.</p> : null}
            {review && review.status !== "none" ? (
              <div style={{ marginTop: 8 }}>
                <div className="row" style={{ justifyContent: "space-between" }}><ReviewChip status={review.status} /><span style={{ fontSize: 10.5, color: "var(--muted)" }}>Instructor review</span></div>
                {existingSub?.explanation ? (
                  <p style={{ fontSize: 11.5, color: "var(--ink-soft)", marginTop: 8, lineHeight: 1.5, background: "var(--surface-soft)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 10px" }}>
                    {existingSub.explanation.text}
                    <span className="mono" style={{ display: "block", fontSize: 10, color: "var(--muted)", marginTop: 5 }}>{fmtDT(existingSub.explanation.at)}</span>
                  </p>
                ) : null}
                {review.note ? <p className="fine" style={{ marginTop: 8 }}><strong>Reviewer note:</strong> {review.note}</p> : null}
                {existingSub ? <button className="btn sm" style={{ marginTop: 9 }} onClick={() => openModal({ kind: "explain", id: existingSub.id })}>{existingSub.explanation ? "Update explanation" : "Add explanation"}</button> : null}
              </div>
            ) : existingSub?.explanation ? (
              <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8 }}>Your explanation is with the instructor.</p>
            ) : existingSub ? (
              <button className="btn sm" style={{ marginTop: 9 }} onClick={() => openModal({ kind: "explain", id: existingSub.id })}>Add explanation</button>
            ) : null}
            <p className="fine">An explanation is your account of your process. It is not a confession and it does not change a grade.</p>
          </section>
        </div>
      </div>
    </>
  );
}

function ContentTitle({ initial }: { initial: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.value = initial;
  }, [initial]);
  return <input ref={ref} className="doc-title" id="doc-title" placeholder="Document title" defaultValue={initial} />;
}

function WordCount({ bodyRef }: { bodyRef: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || !ref.current) return;
    const span = ref.current;
    const update = () => { span.textContent = plural(wordCount(el.innerHTML), "word"); };
    update();
    el.addEventListener("input", update);
    return () => el.removeEventListener("input", update);
  }, [bodyRef]);
  return <span id="word-count" ref={ref}>0 words</span>;
}
