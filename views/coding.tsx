"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/lib/icons";
import { confirmDialog, resetIdeProject, saveCodeFile, setCode, setIdeFile, setIdeLanguage, setIdeProject, toast, useDemo } from "@/lib/store";
import { getCourse, myAssignments, runSimulated } from "@/lib/utils";
import { PageHead } from "@/components/blocks";

type TermLine = { type: "cmd" | "out" | "err" | "dim"; text: string };

const SNIPPETS: Record<string, { prefix: string; label: string; code: string }[]> = {
  Python: [
    { prefix: "def", label: "def function", code: "def function_name(args):\n    pass" },
    { prefix: "for", label: "for loop", code: "for item in items:\n    print(item)" },
    { prefix: "class", label: "class with init", code: "class ClassName:\n    def __init__(self):\n        pass" },
    { prefix: "if", label: "if statement", code: "if condition:\n    pass" },
    { prefix: "while", label: "while loop", code: "while condition:\n    pass" },
    { prefix: "print", label: "print call", code: 'print("value")' },
  ],
  JavaScript: [
    { prefix: "fun", label: "function", code: "function name(args) {\n  // body\n}" },
    { prefix: "con", label: "console.log", code: 'console.log("value");' },
    { prefix: "for", label: "for…of loop", code: "for (const item of items) {\n  console.log(item);\n}" },
    { prefix: "if", label: "if statement", code: "if (condition) {\n  \n}" },
    { prefix: "aro", label: "arrow function", code: "const name = (args) => {\n  \n};" },
  ],
};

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
  out += esc(src.slice(last));
  return out + "\n";
}

function practiceChecks(code: string, file: string) {
  if (file === "main.py") {
    return [
      { label: "Queue class exists", ok: /class\s+Queue/.test(code) },
      { label: "enqueue and dequeue defined", ok: /def\s+enqueue/.test(code) && /def\s+dequeue/.test(code) },
      { label: "Two values printed", ok: (code.match(/print\s*\(/g) || []).length >= 2 },
    ];
  }
  return [
    { label: "Validation function present", ok: /function\s+validate|const\s+validate/.test(code) },
    { label: "Email pattern used", ok: /isEmail/.test(code) },
    { label: "Result logged", ok: /console\.log/.test(code) },
  ];
}

function webPreviewDoc(contents: Record<string, string>): string {
  const html = contents["index.html"];
  if (html == null) return "";
  const css = contents["styles.css"];
  const js = contents["app.js"] != null ? contents["app.js"] : contents["script.js"];
  let doc = String(html);
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; font-src data:; form-action \'none\'; base-uri \'none\'">';
  doc = /<head[^>]*>/i.test(doc) ? doc.replace(/<head[^>]*>/i, (mm) => mm + "\n" + csp) : csp + "\n" + doc;
  if (css && doc.indexOf("styles.css") === -1) {
    const styleTag = "<style>\n" + css + "\n</style>";
    doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, styleTag + "\n</head>") : styleTag + "\n" + doc;
  }
  if (js && doc.indexOf("app.js") === -1 && doc.indexOf("script.js") === -1) {
    const scriptTag = "<script>\n" + js + "\n<\/script>";
    doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, scriptTag + "\n</body>") : doc + "\n" + scriptTag;
  }
  return doc;
}

export function CodingView() {
  const { S } = useDemo();
  const user = S.users.find((u) => u.id === S.sessionUserId)!;
  const proj = S.ide.files[S.ide.project] || S.ide.files.p2;
  const [termTab, setTermTab] = useState("Terminal");
  const [termLog, setTermLog] = useState<TermLine[]>([]);
  const [lastRun, setLastRun] = useState("");
  const [running, setRunning] = useState(false);
  const [pvPhone, setPvPhone] = useState(false);
  const [pvDoc, setPvDoc] = useState(() => webPreviewDoc(proj.contents));
  const [snippetItems, setSnippetItems] = useState<{ prefix: string; label: string; code: string }[]>([]);
  const [snippetIndex, setSnippetIndex] = useState(0);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const runTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const code = proj.contents[proj.active] || "";
  const lang = proj.language === "Python" ? "python" : "javascript";
  const assign = myAssignments(S, user).find((a) => a.courseId === "c2") || myAssignments(S, user)[0];
  const course = assign ? getCourse(S, assign.courseId) : null;
  const checks = practiceChecks(code, proj.active);

  const syncFromTextarea = () => {
    const ta = taRef.current;
    if (!ta) return;
    setCode(S.ide.project, proj.active, ta.value);
  };

  const previewActive = proj.language === "JavaScript" && proj.contents["index.html"] != null;
  useEffect(() => {
    if (!previewActive) return;
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => setPvDoc(webPreviewDoc(proj.contents)), 700);
    return () => { if (previewTimer.current) clearTimeout(previewTimer.current); };
  }, [proj.contents, proj.language, proj.active, previewActive]);

  const gutter = code.split("\n").map((_, i) => i + 1).join("\n");

  const doRun = () => {
    if (running) return;
    syncFromTextarea();
    setTermTab("Output");
    setRunning(true);
    setTermLog((l) => [...l, { type: "cmd", text: (proj.language === "Python" ? "python " : "node ") + proj.active }]);
    if (runTimer.current) clearTimeout(runTimer.current);
    runTimer.current = setTimeout(() => {
      const res = runSimulated(proj.contents[proj.active] || "", proj.language);
      setLastRun((res.output || "(no output)") + "\n" + (res.note ? "\n" + res.note : ""));
      setRunning(false);
      setTermLog((l) => [...l, { type: "out", text: res.output || "(no output)" }, ...(res.note ? [{ type: "dim" as const, text: res.note }] : [])]);
      setPvDoc(webPreviewDoc(proj.contents));
      toast(res.recognized ? "Run finished (simulated output)." : "The demo runner cannot execute this code.", res.recognized ? "ok" : "warn");
    }, 650);
  };

  const doStop = () => {
    if (runTimer.current) { clearTimeout(runTimer.current); runTimer.current = null; }
    setRunning(false);
    toast("Run stopped (simulated).", "warn");
  };

  const doSave = () => {
    syncFromTextarea();
    saveCodeFile(S.ide.project, proj.active);
  };

  const doReset = () => {
    const pid = S.ide.project;
    confirmDialog({
      title: "Reset this project?",
      sub: "Your edits to these files are replaced.",
      body: "The starter files return to their seeded contents. This cannot be undone.",
      confirmLabel: "Reset project",
      danger: true,
      onConfirm: () => {
        resetIdeProject(pid);
        setTermLog([]);
        setLastRun("");
        toast("Project reset to the starter files.", "ok");
      },
    });
  };

  const chooseProject = (id: string) => {
    setIdeProject(id);
    setTermLog([]);
    setLastRun("");
  };

  const chooseFile = (path: string) => {
    setIdeFile(S.ide.project, path);
  };

  const insertSnippet = (index: number) => {
    const ta = taRef.current;
    const s = snippetItems[index];
    if (!ta || !s) return;
    const start = ta.selectionStart, end = ta.selectionEnd;
    const before = ta.value.slice(0, start);
    let wordStart = before.search(/[A-Za-z_]+$/);
    if (wordStart === -1) wordStart = before.length;
    const lineStart = before.lastIndexOf("\n") + 1;
    const indent = (before.slice(lineStart, wordStart).match(/^[ \t]*/) || [""])[0];
    const body = s.code.split("\n").map((line, i) => (i === 0 ? line : indent + line)).join("\n");
    ta.value = ta.value.slice(0, wordStart) + body + ta.value.slice(end);
    setCode(S.ide.project, proj.active, ta.value);
    setSnippetItems([]);
    const caret = wordStart + body.length;
    ta.focus();
    ta.setSelectionRange(caret, caret);
  };

  const onEditorKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    if (e.key === "Tab") {
      e.preventDefault();
      const start = ta.selectionStart;
      ta.value = ta.value.slice(0, start) + "  " + ta.value.slice(ta.selectionEnd);
      ta.setSelectionRange(start + 2, start + 2);
      setCode(S.ide.project, proj.active, ta.value);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === " ") {
      e.preventDefault();
      const list = SNIPPETS[proj.language] || [];
      setSnippetItems(list);
      setSnippetIndex(0);
      return;
    }
    if (snippetItems.length) {
      if (e.key === "ArrowDown") { e.preventDefault(); setSnippetIndex((i) => Math.min(snippetItems.length - 1, i + 1)); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setSnippetIndex((i) => Math.max(0, i - 1)); return; }
      if (e.key === "Enter") { e.preventDefault(); insertSnippet(snippetIndex); return; }
      if (e.key === "Escape") { e.preventDefault(); setSnippetItems([]); return; }
    }
  };

  const termBody = () => {
    if (termTab === "Output") {
      return lastRun ? lastRun : <span className="dim">No run yet. Press Run to use the simulated runner.</span>;
    }
    if (termTab === "Problems") {
      return (
        <>
          {checks.map((c) => (
            <div key={c.label} className={c.ok ? "out" : "dim"}>{c.ok ? "✓ " : "• "}{c.label}{c.ok ? "" : " — not detected"}</div>
          ))}
          <div className="dim">Local practice feedback only. This is not automated grading.</div>
        </>
      );
    }
    if (!termLog.length) {
      return <><span className="dim">Provenance simulated terminal. Type </span><span className="cmd">help</span><span className="dim"> for the command list.{"\n"}No code is executed in this browser.</span></>;
    }
    return termLog.map((l, i) => (
      <div key={i} className={l.type === "cmd" ? "cmd" : l.type === "err" ? "errl" : l.type === "dim" ? "dim" : "out"}>{l.type === "cmd" ? "$ " + l.text : l.text}</div>
    ));
  };

  const runTerminal = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    setTermTab("Terminal");
    const lines: TermLine[] = [{ type: "cmd", text: cmd }];
    const parts = cmd.split(/\s+/);
    const head = parts[0].toLowerCase();
    if (head === "help") {
      lines.push({ type: "out", text: "Commands in this simulated terminal:" });
      lines.push({ type: "dim", text: "  help            show this list" });
      lines.push({ type: "dim", text: "  clear           clear the terminal" });
      lines.push({ type: "dim", text: "  ls              list files in the open project" });
      lines.push({ type: "dim", text: "  pwd             show the demo working directory" });
      lines.push({ type: "dim", text: "  python main.py  run the Python starter (predefined output)" });
      lines.push({ type: "dim", text: "  node app.js     run the JavaScript starter (predefined output)" });
      lines.push({ type: "dim", text: "No code is executed. Output comes from the safe demo runner." });
    } else if (head === "clear") {
      setTermLog([]);
      return;
    } else if (head === "ls") {
      lines.push({ type: "out", text: proj.tree.map((f) => f.path).join("  ") });
    } else if (head === "pwd") {
      lines.push({ type: "out", text: "/home/student/provenance-demo (simulated)" });
    } else if ((head === "python" && parts[1] === "main.py") || (head === "node" && parts[1] === "app.js")) {
      const p = S.ide.files[head === "python" ? "p1" : "p2"];
      const res = runSimulated(p.contents[parts[1]] || "", p.language);
      lines.push({ type: "out", text: res.output || "(no output)" });
      if (res.note) lines.push({ type: "dim", text: res.note });
    } else if (head === "python" || head === "node" || head === "npm") {
      lines.push({ type: "err", text: "The demo runner only supports the included starters: python main.py and node app.js." });
      lines.push({ type: "dim", text: "Arbitrary files are not executed in this browser prototype." });
    } else {
      lines.push({ type: "err", text: "Command not recognised: " + cmd });
      lines.push({ type: "dim", text: "Type help for the supported command list." });
    }
    setTermLog((l) => [...l, ...lines]);
  };

  const previewFiles = ["index.html", "styles.css", "app.js"].filter((f) => proj.contents[f] != null);

  return (
    <>
      <PageHead
        title="Coding lab"
        lede="A browser editor with a simulated terminal. Nothing you type is executed as real code."
        actions={
          <>
            <button className="btn" onClick={doReset}><Icon name="refresh" />Reset project</button>
            <button className="btn primary" onClick={doRun}><Icon name="run" />Run</button>
          </>
        }
        eyebrow={course ? course.code + " · " + (assign ? assign.title : "Practice") : "Practice"}
      />
      <div className="banner neutral"><Icon name="terminal" /><div><strong>Simulated runner.</strong> The demo recognises the seeded starter programs and common literal print statements. It does not execute arbitrary code and is not a secure sandbox.</div></div>
      <div className="ide">
        <aside className="ide-side" aria-label="Project files">
          <h4>Project</h4>
          <select className="select" style={{ fontSize: 11.5, padding: "4px 26px 4px 7px", marginBottom: 8 }} value={S.ide.project} onChange={(e) => chooseProject(e.target.value)} aria-label="Choose project">
            {Object.keys(S.ide.files).map((k) => <option key={k} value={k}>{S.ide.files[k].name}</option>)}
          </select>
          {proj.tree.map((f) => (
            <button key={f.path} className="tree-item" onClick={() => chooseFile(f.path)} aria-current={proj.active === f.path}><Icon name="file" />{f.path}</button>
          ))}
          <h4 style={{ marginTop: 12 }}>Task brief</h4>
          <div className="task-card" style={{ boxShadow: "none", background: "var(--surface-soft)" }}>
            <h4>{proj.language === "Python" ? "Queue practice" : "Form validation practice"}</h4>
            <p>{proj.language === "Python" ? "Build a queue with enqueue and dequeue, then print the two removed names." : "Validate the seeded record, then log the number of errors found."}</p>
            <ul className="check-list">
              {checks.map((c) => (
                <li key={c.label} className={c.ok ? "ok" : ""}><Icon name={c.ok ? "check" : "info"} /><span>{c.label}</span></li>
              ))}
            </ul>
            <p className="fine" style={{ marginTop: 8 }}>Local practice feedback, not automated grading.</p>
          </div>
        </aside>
        <div className="ide-main">
          <div className="ide-work">
            <div className="editor-shell">
              <div className="editor-bar">
                <span className="file"><Icon name="file" />{proj.active}</span>
                <label className="sr-only" htmlFor="ide-language">Editor language</label>
                <select id="ide-language" value={proj.language} onChange={(e) => setIdeLanguage(S.ide.project, e.target.value)}>
                  <option value="Python">Python</option>
                  <option value="JavaScript">JavaScript</option>
                </select>
                <span className="spacer" />
                <button className="btn sm" style={{ background: "#1B2130", borderColor: "#2A3245", color: "#DCE3F2" }} onClick={doSave}><Icon name="save" />Save</button>
                <button className="btn sm primary" onClick={doRun}><Icon name="run" />Run</button>
                <button className="btn sm" style={{ background: "#1B2130", borderColor: "#2A3245", color: "#DCE3F2" }} onClick={doStop}><Icon name="stop" />Stop</button>
                <span id="ide-status" className={"chip " + (running ? "warn" : "success")} style={{ fontSize: 10 }}>{running ? "Running…" : "Idle"}</span>
              </div>
              <div className="editor-body">
                <div className="gutter" id="code-gutter" aria-hidden="true">{gutter}</div>
                <div className="code-wrap">
                  <pre className="code-hl" aria-hidden="true"><code id="code-hl" dangerouslySetInnerHTML={{ __html: highlight(code) }} /></pre>
                  <label className="sr-only" htmlFor="code-editor">Code editor</label>
                  <textarea
                    ref={taRef}
                    className="code-input"
                    id="code-editor"
                    spellCheck={false}
                    autoComplete="off"
                    data-lang={proj.language}
                    aria-describedby="ide-hint"
                    defaultValue={code}
                    key={S.ide.project + ":" + proj.active}
                    onKeyDown={onEditorKey}
                    onInput={() => syncFromTextarea()}
                  />
                  <div className={"snippet-panel" + (snippetItems.length ? " open" : "")} id="snippet-panel" role="listbox" aria-label="Snippet suggestions">
                    {snippetItems.map((s, i) => (
                      <div key={s.prefix + i} className={"sn" + (i === snippetIndex ? " sel" : "")} role="option" aria-selected={i === snippetIndex} onClick={() => insertSnippet(i)}>
                        <span>{s.code.split("\n")[0]}</span><small>{s.label}</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <aside className="ide-preview" aria-label="Live web view">
              <div className="preview-head">
                <span className="t"><Icon name="eye" />Live preview</span>
                <span className="files">{previewFiles.map((f) => <span key={f} className="pf"><Icon name="file" />{f}</span>)}</span>
                <span className="spacer" />
                <button className={"pbtn" + (pvPhone ? "" : " on")} onClick={() => setPvPhone(false)} aria-pressed={!pvPhone}><Icon name="monitor" />Desktop</button>
                <button className={"pbtn" + (pvPhone ? " on" : "")} onClick={() => setPvPhone(true)} aria-pressed={pvPhone}><Icon name="mobile" />Phone</button>
                <button className="pbtn" onClick={() => setPvDoc(webPreviewDoc(proj.contents))} title="Rebuild the preview now"><Icon name="refresh" />Refresh</button>
              </div>
              {proj.language !== "JavaScript" || proj.contents["index.html"] == null ? (
                <div className="preview-empty">
                  <Icon name="info" />
                  <div>
                    <strong>The live preview shows HTML, CSS and JavaScript projects.</strong>
                    <p>This project is {proj.language}. The editor and terminal still work. Open the JavaScript project to see a real page.</p>
                    <button className="btn sm" style={{ background: "#1B2130", borderColor: "#2A3245", color: "#DCE3F2" }} onClick={() => chooseProject("p2")}>Open the JavaScript project</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className={"preview-stage" + (pvPhone ? " phone" : "")}>
                    <iframe className="preview-frame" id="ide-preview" title="Live web view of the project" sandbox="allow-scripts allow-forms allow-modals" referrerPolicy="no-referrer" srcDoc={previewActive ? pvDoc : ""} />
                  </div>
                  <p className="preview-note">Live build of your files in a sandboxed frame. No network, no cookies, no access to this app. Press Run to refresh it.</p>
                </>
              )}
            </aside>
            <div className="ide-console">
              <div className="term">
                <div className="term-tabs" role="tablist" aria-label="Output panel">
                  {["Terminal", "Output", "Problems"].map((t) => (
                    <button key={t} role="tab" aria-selected={termTab === t} onClick={() => setTermTab(t)}>{t}</button>
                  ))}
                  <span className="right"><Icon name="terminal" />Simulated</span>
                </div>
                <div className="term-body" id="term-body" tabIndex={0} aria-live="polite">{termBody()}</div>
                <form className="term-input" id="term-form" autoComplete="off" onSubmit={(e) => { e.preventDefault(); const inp = e.currentTarget.querySelector("input"); if (inp) { runTerminal(inp.value); inp.value = ""; } }}>
                  <span aria-hidden="true">$</span>
                  <label className="sr-only" htmlFor="term-cmd">Terminal command</label>
                  <input id="term-cmd" placeholder="help · python main.py · node app.js · clear" autoComplete="off" />
                </form>
              </div>
              <p className="fine" id="ide-hint">Tab inserts two spaces. Press Ctrl+Space for snippets. The terminal is simulated. The live preview renders index.html, styles.css and app.js in a sandboxed frame, and updates 0.7 s after you stop typing.</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
