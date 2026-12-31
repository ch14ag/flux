import type { Item } from "./main";
import { createWorker, PSM } from "tesseract.js";
export const actions = [
  "Flowchart",
  "Summarize",
  "Handwriting",
  "Organize",
  "Ask PDF",
] as const;
export type Tool = (typeof actions)[number];
export type Passage = { page: number; body: string };
export const palette = ["#c4afff", "#96d8ff", "#9ceacb", "#ffdf83", "#ff9fb4"];
export function bounds(group: Item[]) {
  let l = Infinity,
    t = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (let i of group) {
    const a = ((i.angle || 0) * Math.PI) / 180,
      dx = (Math.abs(i.w * Math.cos(a)) + Math.abs(i.h * Math.sin(a))) / 2,
      dy = (Math.abs(i.h * Math.cos(a)) + Math.abs(i.w * Math.sin(a))) / 2;
    let x = i.x + i.w / 2,
      y = i.y + i.h / 2;
    l = Math.min(l, x - dx);
    t = Math.min(t, y - dy);
    r = Math.max(r, x + dx);
    b = Math.max(b, y + dy);
  }
  return { l, t, w: Math.max(1, r - l), h: Math.max(1, b - t) };
}
const words = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .match(/[\p{L}\d]{3,}/gu)
      ?.filter(
        (w) =>
          ![
            "and",
            "the",
            "for",
            "from",
            "are",
            "this",
            "what",
            "when",
            "how",
            "that",
            "with",
            "which",
            "can",
            "does",
            "where",
            "you",
            "will",
            "about",
            "have",
            "into",
            "our",
          ].includes(w),
      ) || [],
  );
function similarity(a: Set<string>, b: Set<string>) {
  let score = 0;
  for (let w of a) if (b.has(w)) score++;
  return score / Math.sqrt(Math.max(1, a.size * b.size));
}
export function arrange(items: Item[], scope: Item[], by: string) {
  const locked = new Set(
    items.filter((x) => x.locked).map((x) => x.group || x.id),
  );
  const ids = new Set(scope.map((x) => x.group || x.id));
  const groups = new Map<string, Item[]>();
  for (let i of items) {
    let k = i.group || i.id;
    if (
      !ids.has(k) ||
      locked.has(k) ||
      (!i.group &&
        !["title", "note", "text", "file", "image", "rect", "ellipse"].includes(
          i.kind,
        ))
    )
      continue;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(i);
  }
  let blocks = [...groups.values()].map((group) => ({
    group,
    ...bounds(group),
    keys: words(group.map((i) => i.text || i.name || "").join(" ")),
  }));
  if (blocks.length < 2)
    throw Error(
      "Choose at least two unlocked notes, shapes, file cards or groups.",
    );
  if (blocks.flatMap((b) => b.group).length > 100)
    throw Error("Select up to 100 objects for one layout.");
  blocks.sort((a, b) =>
    by === "colour"
      ? (a.group[0].color || "").localeCompare(b.group[0].color || "")
      : by === "type"
        ? a.group[0].kind.localeCompare(b.group[0].kind)
        : a.t - b.t,
  );
  if (by === "topic")
    for (let n = 0; n < blocks.length - 1; n++) {
      let best = n + 1,
        score = 0;
      for (let j = n + 1; j < blocks.length; j++) {
        let s = similarity(blocks[n].keys, blocks[j].keys);
        if (s > score) {
          score = s;
          best = j;
        }
      }
      blocks.splice(n + 1, 0, ...blocks.splice(best, 1));
    }
  let cols = Math.ceil(Math.sqrt(blocks.length * 1.25)),
    space = 44;
  const source = bounds(blocks.flatMap((b) => b.group)),
    immobile = items.filter((i) => !groups.has(i.group || i.id));
  let y = source.t,
    output: Item[] = [];
  for (let start = 0; start < blocks.length; start += cols) {
    let row = blocks.slice(start, start + cols),
      x = source.l;
    for (let block of row) {
      for (let i of block.group)
        output.push({ ...i, x: i.x - block.l + x, y: i.y - block.t + y });
      x += block.w + space;
    }
    y += Math.max(...row.map((i) => i.h)) + space;
  }
  const target = bounds(output);
  if (immobile.length) {
    let fixed = bounds(immobile);
    if (
      target.l < fixed.l + fixed.w &&
      target.l + target.w > fixed.l &&
      target.t < fixed.t + fixed.h &&
      target.t + target.h > fixed.t
    )
      output = output.map((i) => ({
        ...i,
        x: i.x + fixed.l + fixed.w + 64 - target.l,
      }));
  }
  return output;
}
export function flowLines(text: string) {
  return text
    .split(/\n|→|->/)
    .map((s) =>
      s
        .replace(/^\s*(?:step\s*)?(?:\d+[).:\s-]+|[-*•]+\s*)/i, "")
        .replaceAll("**", "")
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 10);
}
export function makeOutput(
  tool: Tool,
  text: string,
  items: Item[],
  id: () => string,
) {
  let box = items.length ? bounds(items) : { l: -290, w: 0, t: -170 },
    x = box.l + box.w + 85,
    y = box.t;
  const all: Item[] = [];
  if (tool === "Flowchart") {
    let steps = flowLines(text),
      group = id();
    steps.forEach((step, j) => {
      let top = y + 168 * j;
      all.push({
        id: id(),
        group,
        x,
        y: top,
        w: 312,
        h: 120,
        kind: "note",
        color: palette[j % 5],
        tag: "Step " + (j + 1),
        font: 22,
        text: step.slice(0, 56),
      });
      if (j)
        all.push({
          id: id(),
          group,
          kind: "stroke",
          x: x + 146,
          y: top - 41,
          w: 20,
          h: 32,
          points: [10, 0, 10, 32, 0, 22, 10, 32, 20, 22],
          color: "#baa6ff",
          weight: 3,
        });
    });
  } else {
    const chunks =
      text.trim().match(/[\s\S]{1,360}(?:\s|$)|[\s\S]{1,360}/g) || [];
    chunks.forEach((s, i) =>
      all.push({
        id: id(),
        x: x + (i % 2) * 440,
        y: y + Math.floor(i / 2) * 380,
        w: 408,
        h: 352,
        font: 21,
        color: palette[i % 5],
        tag:
          tool === "Summarize"
            ? "Board summary"
            : tool === "Ask PDF"
              ? "PDF answer"
              : "Transcription",
        kind: "note",
        text: s.trim(),
      }),
    );
  }
  return all;
}
export async function readInk(
  strokes: Item[],
  image: string,
  progress: (s: string) => void,
) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d")!;
  if (image) {
    const img = new Image();
    img.src = image;
    await img.decode();
    let k = Math.min(2, 2000 / Math.max(img.width, img.height));
    canvas.width = img.width * k;
    canvas.height = img.height * k;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  } else {
    if (!strokes.length)
      throw Error("Draw a word with the pen or upload a photo first.");
    let b = bounds(strokes),
      k = Math.min(
        3,
        1600 / b.w,
        Math.max(72, Math.sqrt(strokes.length / 8) * 100) / b.h,
      );
    canvas.width = b.w * k + 32;
    canvas.height = b.h * k + 32;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(16, 16);
    ctx.scale(k, k);
    ctx.translate(-b.l, -b.t);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (let i of strokes) {
      ctx.save();
      ctx.translate(i.x + i.w / 2, i.y + i.h / 2);
      ctx.rotate(((i.angle || 0) * Math.PI) / 180);
      ctx.translate(-i.w / 2, -i.h / 2);
      ctx.lineWidth = Math.max(8 / k, i.weight || 4);
      ctx.beginPath();
      const p = i.points || [];
      for (let n = 0; n < p.length; n += 2) ctx.lineTo(p[n], p[n + 1]);
      ctx.stroke();
      ctx.restore();
    }
  }
  const worker = await createWorker("eng", 1, {
    workerPath: "/local-ai/worker.min.js",
    langPath: "/local-ai",
    corePath: "/local-ai/tesseract-core-lstm.wasm.js",
    workerBlobURL: false,
    logger: (m) => {
      if (m.status === "recognizing text")
        progress("Reading handwriting · " + Math.round(m.progress * 100) + "%");
    },
  });
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: image
        ? PSM.AUTO
        : strokes.length <= 10
          ? PSM.SINGLE_LINE
          : PSM.SINGLE_BLOCK,
    });
    const { data } = await worker.recognize(canvas);
    if (!data.text.trim())
      throw Error("No text detected. Try larger, separated block letters.");
    return { text: data.text.trim(), confidence: data.confidence };
  } finally {
    await worker.terminate();
  }
}
export async function passages(
  url: string,
  question: string,
  progress: (s: string) => void,
  signal: AbortSignal,
) {
  let path = "/local-ai/pdf.mjs";
  const pdf = await import(path);
  pdf.GlobalWorkerOptions.workerSrc = "/local-ai/pdf.worker.mjs";
  const task = pdf.getDocument({
    data: new Uint8Array(await (await fetch(url, { signal })).arrayBuffer()),
    isEvalSupported: false,
  });
  const doc = await task.promise;
  let hits: Passage[] = [],
    keys = words(question);
  try {
    for (let page = 1; page <= doc.numPages; page++) {
      signal.throwIfAborted();
      progress("Reading page " + page + " of " + doc.numPages);
      let sheet = await doc.getPage(page),
        text = (await sheet.getTextContent()).items
          .map((s: any) => s.str || "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      for (let i = 0; i < text.length; i += 840)
        hits.push({ page, body: text.slice(i, i + 1040) });
      sheet.cleanup();
    }
  } finally {
    await task.destroy();
  }
  if (!hits.length)
    throw Error(
      "No selectable text found. Choose a text PDF or use Handwriting for images.",
    );
  return hits
    .sort(
      (a, b) =>
        similarity(keys, words(b.body)) - similarity(keys, words(a.body)),
    )
    .slice(0, 4);
}
