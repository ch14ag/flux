import React, { useEffect, useRef, useState } from "react";
import { Button, Select, Switch, Input } from "glisse";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDown,
  Workflow,
  NotebookPen,
  LayoutGrid,
  FileSearch,
  AlignLeft,
  Sparkles,
  Copy,
  Cpu,
  Plus,
  Undo2,
} from "lucide-react";
import {
  actions,
  arrange,
  bounds,
  flowLines,
  makeOutput,
  palette,
  passages,
  readInk,
  type Passage,
  type Tool,
} from "./assist";
import type { Item } from "./main";
import "./assistant.css";
const icons = [Workflow, AlignLeft, NotebookPen, LayoutGrid, FileSearch];
const labels = [
  "Turn a prompt into connected steps",
  "Find key points in notes and chat",
  "Read pen strokes or an image",
  "Arrange items by topic, type or colour",
  "Get answers with page excerpts",
];
type Props = {
  items: Item[];
  selection: Item[];
  messages: { body: string }[];
  headers: Record<string, string>;
  fileUrl: (i: Item) => Promise<string>;
  uid: () => string;
  apply: (items: Item[]) => void;
  can: boolean;
  pdf?: string;
};
export function Assistant({
  items,
  selection,
  messages,
  headers,
  fileUrl,
  uid,
  apply,
  can,
  pdf,
}: Props) {
  const [tool, pick] = useState<Tool | "">(pdf ? "Ask PDF" : ""),
    [prompt, ask] = useState(""),
    [result, write] = useState(""),
    [busy, status] = useState(""),
    [err, error] = useState(""),
    [refs, cite] = useState<Passage[]>([]),
    [layout, plan] = useState<Item[]>([]),
    [chat, include] = useState(false),
    [subset, scope] = useState(selection.length > 0),
    [sort, order] = useState("topic"),
    [hint, info] = useState(""),
    [installed, available] = useState<boolean>(),
    [copied, copy] = useState(false);
  const photos = items.filter((i) => i.kind === "image"),
    docs = items.filter((i) => i.mime === "application/pdf");
  const [doc, choose] = useState(
      pdf ||
        selection.find((i) => i.mime === "application/pdf")?.file ||
        docs[0]?.file ||
        "",
    ),
    [photo, image] = useState(
      selection.find((i) => i.kind === "image")?.file || "",
    );
  const controller = useRef<AbortController | null>(null),
    snapshot = useRef<Item[]>([]);
  const active = subset ? selection : items,
    strokes = active.filter((i) => i.kind === "stroke");
  useEffect(() => {
    fetch("/api/ai", { headers })
      .then((r) => r.json())
      .then((v) => available(v.installed))
      .catch(() => available(false));
    return () => controller.current?.abort();
  }, []);
  function clear() {
    controller.current?.abort();
    status("");
    write("");
    error("");
    cite([]);
    plan([]);
    info("");
    copy(false);
  }
  function switchTo(t: Tool | "") {
    clear();
    pick(t);
    ask("");
  }
  const local = tool === "Handwriting" || tool === "Organize";
  async function generate() {
    clear();
    const c = new AbortController();
    controller.current = c;
    const signal = c.signal;
    function progress(s: string) {
      if (!signal.aborted) status(s);
    }
    progress("Preparing…");
    try {
      if (tool === "Organize") {
        snapshot.current = items;
        plan(arrange(items, active, sort));
        return;
      }
      if (tool === "Handwriting") {
        let img = photos.find((i) => i.file === photo);
        const data = await readInk(
          strokes,
          img ? await fileUrl(img) : "",
          progress,
        );
        if (!signal.aborted) {
          write(data.text.slice(0, 1800));
          info(
            "OCR confidence " +
              data.confidence +
              "% · Check spelling before adding.",
          );
        }
        return;
      }
      let content = "";
      if (tool === "Summarize") {
        const text = [
          ...active.map((i) => i.text).filter(Boolean),
          ...(chat ? messages.map((m) => m.body) : []),
        ];
        if (!text.length)
          throw Error("Add some notes or include chat messages first.");
        content = text.join("\n");
        if (content.length > 6000) {
          content = content.slice(0, 6000);
          info("Using the first 6,000 characters.");
        }
      }
      if (tool === "Ask PDF") {
        const file = docs.find((i) => i.file === doc);
        if (!file) throw Error("Upload a PDF in Files first.");
        let hits = await passages(
          await fileUrl(file),
          prompt,
          progress,
          signal,
        );
        if (signal.aborted) return;
        cite(hits);
        content = hits.map((h) => "Page " + h.page + ": " + h.body).join("\n");
      }
      if (tool === "Flowchart" && /→|->/.test(prompt)) {
        write(flowLines(prompt).join("\n"));
        return;
      }
      progress("Thinking on this computer…");
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          task:
            tool === "Flowchart"
              ? "flow"
              : tool === "Ask PDF"
                ? "pdf"
                : "summary",
          question: prompt.trim(),
          content,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Unable to generate an answer.");
      let answer = data.text as string;
      if (tool === "Flowchart") {
        answer = flowLines(answer)
          .map((t) => t.slice(0, 56))
          .join("\n");
        if (flowLines(answer).length < 2)
          throw Error(
            "Try a more specific process or separate your steps with →.",
          );
      }
      if (!answer) throw Error("No output. Please try again.");
      write(answer);
    } catch (e) {
      if (!signal.aborted)
        error(
          e instanceof Error ? e.message : "Unable to complete the request.",
        );
    } finally {
      if (!signal.aborted) status("");
    }
  }
  function insert() {
    if (!tool || !can) return;
    if (
      layout.length &&
      layout.some(
        (i) =>
          snapshot.current.find((s) => s.id === i.id) !==
          items.find((s) => s.id === i.id),
      )
    ) {
      error("Someone changed the board. Preview the layout again.");
      return;
    }
    if (tool === "Ask PDF" && !docs.some((i) => i.file === doc)) {
      error("This PDF is no longer on the board.");
      return;
    }
    const output = layout.length
      ? layout
      : makeOutput(tool, result, items, uid);
    if (!layout.length && output.length + items.length > 800) {
      error("This would exceed the board limit of 800 objects.");
      return;
    }
    if (output.length) apply(output);
  }
  const box = layout.length ? bounds(layout) : null;
  const ready = !!result.trim() || layout.length > 0;
  const Icon = icons[actions.indexOf(tool as Tool)] || Sparkles;
  return (
    <div className="assistant" key={tool}>
      {!tool ? (
        <>
          <div className="aiCover">
            <div>
              <Sparkles /> Flux AI
            </div>
            <p>Work with your canvas</p>
            <small>
              <Cpu size={14} />{" "}
              {installed === false
                ? "Model setup needed · local tools available"
                : "Local processing · no API key"}
            </small>
          </div>
          {actions.map((t, i) => {
            let Glyph = icons[i];
            return (
              <button key={t} className="aiOption" onClick={() => switchTo(t)}>
                <i style={{ color: palette[i] }}>
                  <Glyph />
                </i>
                <span>
                  {t}
                  <small>{labels[i]}</small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            );
          })}
          {installed === false && (
            <small>Run Setup-AI.cmd for generation and PDF answers.</small>
          )}
        </>
      ) : (
        <>
          <div className="aiHeading">
            <button aria-label="All AI tools" onClick={() => switchTo("")}>
              <ArrowLeft size={18} />
            </button>
            <Icon size={20} />
            {tool}
          </div>
          <fieldset disabled={!!busy}>
            {tool === "Ask PDF" && (
              <>
                {docs.length ? (
                  <Select
                    aria-label="PDF document"
                    items={docs.map((i) => ({
                      label: i.name!,
                      value: i.file!,
                    }))}
                    value={doc}
                    onValueChange={(v) => {
                      choose(v);
                      clear();
                    }}
                  />
                ) : (
                  <small>Add a PDF through Files, then come back here.</small>
                )}
              </>
            )}
            {tool === "Handwriting" && (
              <>
                <Select
                  aria-label="Handwriting source"
                  items={[
                    { value: "", label: "Canvas pen strokes" },
                    ...photos.map((i) => ({ label: i.name!, value: i.file! })),
                  ]}
                  value={photo}
                  onValueChange={(v) => {
                    image(v);
                    clear();
                  }}
                />
                <small>
                  {photo
                    ? "Reads printed text and clear handwriting."
                    : strokes.length +
                      " strokes · English block letters work best."}
                </small>
              </>
            )}
            {tool === "Organize" && (
              <>
                <Select
                  aria-label="Arrange by"
                  items={[
                    { value: "topic", label: "Group related words" },
                    { value: "type", label: "Group by object type" },
                    { value: "colour", label: "Group by colour" },
                  ]}
                  value={sort}
                  onValueChange={(v) => {
                    order(v);
                    clear();
                  }}
                />
                <small>
                  Locked items and freehand drawings stay in place. Groups move
                  together.
                </small>
              </>
            )}
            {selection.length > 0 &&
              tool !== "Flowchart" &&
              tool !== "Ask PDF" &&
              !(tool === "Handwriting" && photo) && (
                <label className="row">
                  Only selected items ({selection.length})
                  <Switch
                    aria-label="Only selected items"
                    checked={subset}
                    onCheckedChange={(v) => {
                      scope(v);
                      clear();
                    }}
                  />
                </label>
              )}
            {tool === "Summarize" && (
              <>
                <small>
                  {active.filter((i) => i.text).length} text items ·{" "}
                  {messages.length} room messages
                </small>
                <label className="row">
                  Include chat and comments
                  <Switch
                    aria-label="Include chat"
                    checked={chat}
                    onCheckedChange={(v) => {
                      include(v);
                      clear();
                    }}
                  />
                </label>
              </>
            )}
            {(tool === "Flowchart" || tool === "Ask PDF") && (
              <textarea
                aria-label="Prompt"
                value={prompt}
                maxLength={600}
                onChange={(e) => {
                  ask(e.target.value);
                  clear();
                }}
                placeholder={
                  tool === "Flowchart"
                    ? "Describe a process, for example launching a website. Or type Draft → Review → Publish"
                    : "What are the key deliverables?"
                }
              />
            )}
          </fieldset>
          {busy ? (
            <div role="status" className="row">
              <small>{busy}</small>
              <Button size="sm" onClick={clear}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant={ready ? "glass" : "filled"}
              icon={<Sparkles />}
              onClick={generate}
              disabled={
                ((tool === "Flowchart" || tool === "Ask PDF") &&
                  !prompt.trim()) ||
                (tool === "Ask PDF" && !docs.length)
              }
            >
              {ready
                ? "Regenerate"
                : tool === "Organize"
                  ? "Preview layout"
                  : tool === "Handwriting"
                    ? "Read handwriting"
                    : tool === "Ask PDF"
                      ? "Ask question"
                      : tool === "Summarize"
                        ? "Generate summary"
                        : "Generate flowchart"}
            </Button>
          )}
          {err && <small role="alert">{err}</small>}
          {box && (
            <>
              <svg
                className="layoutPreview"
                aria-label="Layout preview"
                viewBox={[box.l - 10, box.t - 10, box.w + 20, box.h + 20].join(
                  " ",
                )}
              >
                {layout.map((i) => (
                  <rect
                    key={i.id}
                    x={i.x}
                    y={i.y}
                    width={i.w}
                    height={i.h}
                    fill={i.color || "#826ac7"}
                    rx={8}
                    transform={
                      "rotate(" +
                      (i.angle || 0) +
                      " " +
                      (i.x + i.w / 2) +
                      " " +
                      (i.y + i.h / 2) +
                      ")"
                    }
                  />
                ))}
              </svg>
              <small>
                {layout.length} items will move. Ctrl Z undoes the layout.
              </small>
            </>
          )}
          {(result || hint) && !busy && (
            <>
              {hint && <small>{hint}</small>}
              {tool === "Flowchart" && (
                <div className="flowPeek">
                  {flowLines(result).map((s, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <ArrowDown size={14} />}
                      <span style={{ background: palette[i % 5] }}>{s}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
              <textarea
                aria-label="Editable result"
                className="answer"
                value={result}
                onChange={(e) => {
                  write(e.target.value);
                  copy(false);
                }}
                maxLength={1800}
              />
              {tool === "Flowchart" && (
                <small>
                  One step per line · up to 10 steps, 56 characters each.
                </small>
              )}
            </>
          )}
          {refs.map((r, i) => (
            <details key={i}>
              <summary>Page {r.page} · source excerpt</summary>
              <p>{r.body}</p>
            </details>
          ))}
          {ready && (
            <div className="row">
              {result && (
                <Button
                  icon={<Copy />}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(result);
                      copy(true);
                    } catch {
                      error("Select the result and copy it manually.");
                    }
                  }}
                >
                  {copied ? "Copied" : "Copy"}
                </Button>
              )}
              {can ? (
                <Button
                  variant="filled"
                  icon={<Plus />}
                  disabled={
                    tool === "Flowchart" && flowLines(result).length < 2
                  }
                  onClick={insert}
                >
                  {box ? "Apply layout" : "Add to board"}
                </Button>
              ) : (
                <small>View only</small>
              )}
            </div>
          )}
          {!local && (
            <small>Generated locally. Review details before sharing.</small>
          )}
        </>
      )}
    </div>
  );
}
