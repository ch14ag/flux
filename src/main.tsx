import {
  bytes,
  Library,
  accessHeaders,
  lang,
  CodeView,
  postFile,
  Transfer,
  Guard,
} from "./Files";
import { Avatar, currentAvatar } from "./Avatar";
import { useSocial } from "./Social";
import type { Peer } from "./voice";
import { MessageCircle } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import { Glass, Button, Toolbar, Modal, Input, Switch, Select } from "glisse";
import { Stage, Layer, Line } from "react-konva";
import {
  MousePointer2,
  Hand,
  Pencil,
  StickyNote,
  Type,
  Square,
  Circle,
  Upload,
  FolderOpen,
  Undo2,
  Redo2,
  Plus,
  Minus,
  Maximize,
  ChevronDown,
  Users,
  Link2,
  Download,
  FileText,
  Trash2,
  PenLine,
  X,
  Check,
  LockKeyhole,
  Clock3,
  Eye,
  FileVideo,
  FileImage,
  ArrowUpRight,
  Copy,
} from "lucide-react";
import "./style.css";
import { Assistant } from "./Assistant";
import { Sparkles } from "lucide-react";
import { Home } from "./Home";
import { BoardAction, forget } from "./BoardAction";
import "./studio.css";
import { Breeze } from "./Scenery";
import { Power, Keyboard, ContactRound, DoorOpen } from "lucide-react";
import { Commands, Mini, Background, defaults, surface } from "./CanvasExtras";
import {
  Map as MapIcon,
  Palette,
  RotateCw,
  Lock,
  Unlock,
  Group,
  Ungroup,
  Command,
  Scaling,
  House,
  Minus as Smaller,
} from "lucide-react";
type Point = { x: number; y: number };
export type Item = Point & {
  folder?: string;
  until?: number;
  created?: number;
  id: string;
  kind: string;
  w: number;
  h: number;
  angle?: number;
  group?: string;
  locked?: boolean;
  font?: number;
  weight?: number;
  color?: string;
  tag?: string;
  text?: string;
  file?: string;
  name?: string;
  mime?: string;
  by?: string;
  size?: number;
  points?: number[];
};
export type Room = {
  folders?: string[];
  protected?: boolean;
  lan?: string;
  id: string;
  name: string;
  role: string;
  edit?: string;
  view?: string;
  expires: number;
  items: Item[];
};
const invite = location.hash.slice(1);
const key: string = sessionStorage.getItem("room:" + location.search) || "";
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
const sock = io({ autoConnect: false });
const root = createRoot(document.getElementById("root")!);
function go(k: string) {
  const path = "?board=" + uid();
  sessionStorage.setItem("room:" + path, k);
  location.assign("/" + path);
}
function home() {
  location.assign("/");
}
function log(action: string, name: string) {
  let history = JSON.parse(localStorage.fluxActivity || "[]");
  localStorage.fluxActivity = JSON.stringify(
    [{ action, name, key, time: Date.now() }, ...history].slice(0, 80),
  );
}
async function create(
  name: string,
  temporary = false,
  example = false,
  password = "",
) {
  let res = await fetch("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, temporary, example, password }),
  });
  if (!res.ok) throw Error("Could not create room");
  return (await res.json()).key;
}
let guest: string =
  localStorage.fluxName || "Guest " + Math.floor(100 + Math.random() * 900);
window.onhashchange = () => location.reload();
const headers = accessHeaders(key);
const files = new Map<string, Promise<string>>();
function urlFor(x: Item) {
  let id = x.file!;
  if (!files.has(id))
    files.set(
      id,
      fetch("/api/files/" + id, { headers })
        .then(async (r) => {
          if (!r.ok) throw Error("File unavailable");
          return URL.createObjectURL(
            new Blob([await r.arrayBuffer()], { type: x.mime }),
          );
        })
        .catch((e) => {
          files.delete(id);
          throw e;
        }),
    );
  return files.get(id)!;
}
async function download(x: Item) {
  let a = document.createElement("a");
  a.href = await urlFor(x);
  a.download = x.name!;
  a.click();
}
function Media({ item: x }: { item: Item }) {
  let [url, set] = useState("");
  useEffect(() => {
    set("");
    urlFor(x).then(set, () => set("error"));
  }, [x.file]);
  if (!url || url === "error")
    return <span>{url ? "File unavailable" : "Loading…"}</span>;
  if (x.kind === "image")
    return <img draggable={false} alt={x.name} src={url} />;
  if (x.mime === "application/pdf") return <iframe title={x.name} src={url} />;
  if (x.mime?.startsWith("video/")) return <video controls src={url} />;
  if (lang(x)) return <CodeView url={url} item={x} />;
  return <p>Download to open this file.</p>;
}
function FileInfo({ x }: { x: Item }) {
  let Icon =
    x.kind === "image"
      ? FileImage
      : x.mime?.startsWith("video/")
        ? FileVideo
        : FileText;
  return (
    <>
      <span className={"doc " + (x.mime === "application/pdf" ? "pdf" : "")}>
        <Icon size={25} />
      </span>
      <span className="details">
        <b>{x.name}</b>
        <small>
          {bytes(x.size!)} · {x.by}
        </small>
      </span>
    </>
  );
}
const colors = [
  "#ffdf83",
  "#ff9fb4",
  "#c4afff",
  "#96d8ff",
  "#9ceacb",
  "#ffffff",
  "#15182c",
];
function ObjectFace({ x }: { x: Item }) {
  switch (x.kind) {
    case "image":
      return <Media item={x} />;
    case "file":
      return (
        <>
          <FileInfo x={x} />
          <Download size={19} data-down="true" />
        </>
      );
    case "palette":
      return (
        <>
          {[
            "#292554",
            "#5442a5",
            "#9165ee",
            "#d79dfb",
            "#ff99bb",
            "#ffca88",
          ].map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </>
      );
    case "note":
      return (
        <>
          <small>{x.tag || "Note"}</small>
          <div>{x.text}</div>
        </>
      );
    case "text":
    case "title":
      return x.text;
    case "stars":
      return (
        <svg
          viewBox="0 0 66 64"
          fill="none"
          stroke="#bda1ff"
          strokeWidth="3"
          strokeLinejoin="round"
        >
          <path d="M26 9 Q27 32 46 32 Q28 34 26 56 Q23 34 5 32 Q24 29 26 9Z M54 1 Q54 13 64 13 Q54 15 54 26 Q52 14 44 13 Q53 12 54 1Z" />
        </svg>
      );
    case "underline":
      return (
        <svg viewBox="0 0 293 24">
          <path
            d="M3 18Q125 -3 289 8 Q166 9 97 21"
            stroke="#b79aff"
            strokeLinecap="round"
            strokeWidth="4"
            fill="none"
          />
        </svg>
      );
    case "arrow":
      return (
        <svg
          viewBox="0 0 176 90"
          fill="none"
          stroke="#e6dfff"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3.4"
        >
          <path d="M6 3C15 80 96 91 168 34 M139 36L170 31L161 60" />
        </svg>
      );
  }
}
const actions = [
  ["select", "Select (V)", MousePointer2],
  ["pan", "Pan (H)", Hand],
  ["pen", "Draw (P)", Pencil],
  ["note", "Sticky note (N)", StickyNote],
  ["text", "Text (T)", Type],
  ["rect", "Rectangle (R)", Square],
  ["ellipse", "Ellipse (O)", Circle],
  ["upload", "Upload files (U)", Upload],
] as const;
let last = 0;
function App() {
  const [aiPdf, setAiPdf] = useState("");
  function assist(pdf = "") {
    setAiPdf(pdf);
    open("Flux AI");
  }
  const [folder, chooseFolder] = useState("*"),
    [minutes, timerExpiry] = useState("0"),
    [transfer, progress] = useState({ name: "", n: 0 }),
    [password, pass] = useState("");
  const [room, setRoom] = useState<Room>(),
    [items, setItems] = useState<Item[]>([]),
    [online, connect] = useState(false),
    [error, fail] = useState(""),
    [peers, people] = useState<Peer[]>([]),
    [cursors, move] = useState<Record<string, Point>>({});
  const [tool, pick] = useState("select"),
    [selected, select] = useState(""),
    [draft, draw] = useState<Item>(),
    [panel, open] = useState(""),
    [editing, edit] = useState<Item>(),
    [message, say] = useState(""),
    [color, tint] = useState(colors[2]),
    [link, choose] = useState("edit"),
    [name, rename] = useState(""),
    [temp, toggle] = useState(false),
    [who, user] = useState(guest),
    [busy, loading] = useState(false),
    [drop, hover] = useState(false);
  const [{ w, h }, resize] = useState({ w: innerWidth, h: innerHeight });
  const [cam, setCam] = useState({ x: 0, y: 0, z: 1 });
  const drag = useRef<any>(null),
    space = useRef(false),
    timer = useRef<number>(0),
    input = useRef<HTMLInputElement>(null);
  const [more, multi] = useState<string[]>([]),
    [mini, mapOn] = useState(localStorage.fluxMap === "on"),
    [bg, setBg] = useState(defaults);
  function mapToggle() {
    localStorage.fluxMap = mini ? "off" : "on";
    mapOn(!mini);
  }
  const background = (v: typeof defaults) => {
    localStorage.setItem("bg:" + room?.id, JSON.stringify(v));
    setBg(v);
  };
  useEffect(() => {
    if (!selected) {
      multi([]);
      setExtend(false);
    }
  }, [selected]);
  type Change = { before?: Item; after?: Item };
  const past = useRef<Change[][]>([]),
    future = useRef<Change[][]>([]);
  const [extend, setExtend] = useState(false);
  let batch: Change[] | undefined;
  let chosen = items.find((x) => x.id === selected),
    readOnly = room?.role === "viewer",
    can = online && !readOnly;
  const selectedItems = chosen
    ? items.filter(
        (i) =>
          i.id === selected ||
          more.includes(i.id) ||
          (chosen.group && i.group === chosen.group),
      )
    : [];
  const locked = selectedItems.some((i) => i.locked);
  let list = items.filter((i) => i.file);
  function toast(t: string) {
    say(t);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => say(""), 2700);
  }
  const social = useSocial({
    sock,
    peers,
    cam,
    setCam,
    w,
    h,
    items,
    panel,
    open,
    can,
    toast,
    reset: (arr) => {
      past.current = [];
      future.current = [];
      setItems(arr);
      select("");
      drag.current = null;
      draw(undefined);
      fit(arr);
    },
    selected,
    select,
    mode,
  });
  function fit(all = items) {
    let min = (k: "x" | "y") => Math.min(...all.map((i) => i[k])),
      max = (k: "x" | "y", d: "w" | "h") =>
        Math.max(...all.map((i) => i[k] + i[d]));
    let width = max("x", "w") - min("x"),
      height = max("y", "h") - min("y");
    let z = all.length
      ? Math.max(
          0.03,
          Math.min(
            (innerWidth - (innerWidth > 930 ? 192 : 54)) / width,
            (innerHeight - 210) / height,
            1.12,
          ),
        )
      : 1;
    setCam({
      x: innerWidth / 2 - (all.length ? min("x") + width / 2 : 0) * z,
      y: innerHeight / 2 - (all.length ? min("y") + height / 2 : 0) * z,
      z,
    });
  }
  function apply(x: Item, del = false) {
    setItems((old) => {
      let a = old.filter((i) => i.id !== x.id);
      return del ? a : [...a, x];
    });
  }
  useEffect(() => {
    let first = true;
    let ownerLinks: string[] | undefined;
    sock.on("folders", (folders) =>
      setRoom((old) => old && { ...old, folders }),
    );
    sock.on("guard", (value) =>
      setRoom((old) => old && { ...old, protected: value }),
    );
    sock.on("rejoin", () => {
      sessionStorage.removeItem("pass:" + key);
      location.replace("/#" + key);
    });
    sock.auth = {
      pass: headers["X-Session"],
      avatar: currentAvatar(),
      name: guest,
      key,
    };
    sock.on("ready", (r: Room) => {
      setRoom(r);
      ownerLinks = r.role === "owner" ? [r.edit!, r.view!] : undefined;
      setItems(r.items);
      connect(true);
      fail("");
      if (first) {
        fit(r.items);
        setBg(
          JSON.parse(localStorage.getItem("bg:" + r.id) || "null") || defaults,
        );
        first = false;
      }
      document.title = r.name + " · Flux";
      log("Opened", r.name);
      remember(
        { visit: key, name: localStorage.fluxName || guest },
        headers["X-Session"],
      );
      let recent = JSON.parse(localStorage.fluxRooms || "[]");
      localStorage.fluxRooms = JSON.stringify(
        [
          {
            name: r.name,
            key,
            time: Date.now(),
            role: r.role,
            expires: r.expires,
          },
          ...recent.filter((v: any) => v.key !== key),
        ].slice(0, 100),
      );
      if (r.role === "owner") {
        localStorage.fluxLast = key;
      }
    });
    sock.on("update", (x: Item, del: boolean) => {
      apply(x, del);
      if (del && x.file) {
        for (let stack of [past, future])
          stack.current = stack.current.filter(
            (group) =>
              !group.some((c) => c.before?.id === x.id || c.after?.id === x.id),
          );
        files.get(x.file)?.then((u) => URL.revokeObjectURL(u));
        files.delete(x.file);
      }
    });
    sock.on("people", people);
    sock.on("cursor", (p) => move((old) => ({ ...old, [p.id]: p })));
    sock.on("ended", () => {
      if (ownerLinks) {
        forget(ownerLinks);
        sessionStorage.removeItem("room:" + location.search);
        location.replace("/");
      } else {
        forget([key]);
        fail("The owner ended this session. Ask for a new invite to rejoin.");
      }
    });
    sock.on("deleted", () => {
      forget([key]);
      fail("The owner deleted this board.");
    });
    sock.on("expired", () => fail("This temporary room has expired."));
    sock.on("connect_error", (e) => {
      if (e.message === "Room password required") location.replace("/#" + key);
      else fail(e.message);
    });
    sock.on("disconnect", () => {
      connect(false);
      people([]);
    });
    sock.connect();

    let prevW = w,
      prevH = h;
    let size = () => {
      let dx = (innerWidth - prevW) / 2,
        dy = (innerHeight - prevH) / 2;
      const ratio = innerWidth / prevW;
      prevW = innerWidth;
      prevH = innerHeight;
      resize({ w: prevW, h: prevH });
      setCam((c) =>
        ratio < 0.75
          ? {
              x: c.x * ratio,
              y: innerHeight / 2 + (c.y - innerHeight / 2 + dy) * ratio,
              z: Math.max(0.03, c.z * ratio),
            }
          : { ...c, x: c.x + dx, y: c.y + dy },
      );
    };
    window.addEventListener("resize", size);
    window.onhashchange = () => location.reload();
    return () => {
      window.removeEventListener("resize", size);
      sock.removeAllListeners();
      sock.disconnect();
    };
  }, []);
  function commit(x: Item, del = false, record = true) {
    if (!can) return;
    if (record && (!x.file || !del)) {
      if (!batch) {
        batch = [];
        past.current.push(batch);
        if (past.current.length > 150) past.current.shift();
        queueMicrotask(() => {
          batch = undefined;
        });
      }
      batch.push({
        before: items.find((i) => i.id === x.id),
        after: del ? undefined : x,
      });
      future.current = [];
    }
    apply(x, del);
    if (record && (!batch || batch.length === 1))
      log(del ? "Deleted " + x.kind : "Edited " + x.kind, room!.name);
    sock.emit("change", { ...x, del }, (ok: boolean) => {
      if (!ok) {
        toast("Edit failed. Refreshing board…");
        sock.disconnect().connect();
      }
    });
  }
  function undo(redo = false) {
    lastClick.current.time = -1000;
    if (!can) return;
    let a = redo ? future : past,
      b = redo ? past : future,
      c = a.current.pop();
    if (!c) return;
    for (let event of c) {
      let x = redo ? event.after : event.before,
        other = redo ? event.before : event.after;
      commit((x || other)!, !x, false);
    }
    b.current.push(c);
    select("");
  }
  function removeSelection() {
    if (locked || !chosen) return;
    if (selectedItems.length > 1 && selectedItems.some((i) => i.file)) {
      toast("Ungroup files before deleting them");
      return;
    }
    selectedItems.forEach(remove);
  }
  function remove(x: Item) {
    if (x.locked) {
      toast("Unlock this item first");
      return;
    }
    if (x.file) {
      edit(x);
      open("Delete file");
    } else {
      commit(x, true);
      select("");
    }
  }
  function duplicate() {
    if (!can || locked) return;
    let group = selectedItems.length > 1 ? uid() : "";
    let copies = selectedItems.map((i) => ({
      ...i,
      id: uid(),
      group,
      x: i.x + 32,
      y: i.y + 32,
    }));
    copies.forEach((x) => commit(x, false, !x.file));
    if (copies.length) {
      multi([]);
      select(copies[0].id);
    }
  }
  function transform(scale: number, angle: number) {
    if (locked || !chosen) return;
    let cx = chosen.x + chosen.w / 2,
      cy = chosen.y + chosen.h / 2;
    let a = (angle * Math.PI) / 180;
    selectedItems.forEach((i) => {
      let dx = (i.x + i.w / 2 - cx) * scale,
        dy = (i.y + i.h / 2 - cy) * scale;
      let w = Math.min(5000, Math.max(1, i.w * scale)),
        h = Math.min(5000, Math.max(1, i.h * scale));
      commit({
        ...i,
        w,
        h,
        x: cx + dx * Math.cos(a) - dy * Math.sin(a) - w / 2,
        y: cy + dy * Math.cos(a) + dx * Math.sin(a) - h / 2,
        angle: ((i.angle || 0) + angle) % 360,
        font: (i.font || (i.kind === "title" ? 76 : 29)) * scale,
        points: i.points?.map((n) => n * scale),
      });
    });
  }
  function grouping() {
    lastClick.current.time = -1000;
    setExtend(false);
    let group = chosen?.group ? "" : uid();
    selectedItems.forEach((i) => commit({ ...i, group }));
    multi([]);
  }
  function mode(k: string) {
    select("");
    if (k === "upload") input.current?.click();
    else pick(k);
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (panel || social.studio || social.slide >= 0) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("Commands");
        return;
      }
      if (e.code === "Space") {
        space.current = true;
        return;
      }
      if (e.key === "Escape") {
        social.point(false);
        social.follow("");
        sock.emit("ink", null);
        select("");
        pick("select");
        drag.current = null;
        draw(undefined);
        return;
      }
      if (!can) return;
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "d" && chosen) {
          e.preventDefault();
          duplicate();
          return;
        }
        if (
          e.key.toLowerCase() === "g" &&
          selectedItems.length > 1 &&
          !locked
        ) {
          e.preventDefault();
          grouping();
          return;
        }
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          undo(e.shiftKey);
        }
        return;
      }
      let i = "vhpntrou".indexOf(e.key.toLowerCase());
      if (i >= 0) mode(actions[i][0]);
      if (chosen && ["Delete", "Backspace"].includes(e.key)) removeSelection();
    }
    function up() {
      space.current = false;
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", up);
    };
  });
  function world(x: number, y: number) {
    return { x: (x - cam.x) / cam.z, y: (y - cam.y) / cam.z };
  }
  function zoom(z: number, x = w / 2, y = h / 2) {
    let p = world(x, y);
    z = Math.max(0.03, Math.min(5, z));
    setCam({ x: x - p.x * z, y: y - p.y * z, z });
  }
  function show(x: Item) {
    edit(x);
    open(x.file ? "Preview" : x.kind === "note" ? "Sticky note" : "Edit text");
  }
  function start(e: React.PointerEvent) {
    if (e.button === 2 || social.slide >= 0 || social.laser) return;
    social.follow("");
    let p = world(e.clientX, e.clientY);
    let target = e.target as Element;
    if (drag.current) return;
    let obj = items.find(
      (i) =>
        i.id === target.closest("[data-object]")?.getAttribute("data-object"),
    );
    if (tool === "select" && !obj)
      obj = items.findLast(
        (i) =>
          i.kind === "stroke" &&
          p.x >= i.x - 6 &&
          p.x <= i.x + i.w + 6 &&
          p.y >= i.y - 6 &&
          p.y <= i.y + i.h + 6,
      );
    if (obj?.file && target.closest("[data-down]")) {
      download(obj).catch(() => toast("Download failed"));
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    let action =
      space.current || e.button === 1 || tool === "pan" ? "pan" : tool;
    if (action === "select") {
      if (obj && (e.shiftKey || extend) && chosen && can) {
        multi((m) =>
          m.includes(obj!.id)
            ? m.filter((id) => id !== obj!.id)
            : [...m, obj!.id],
        );
        return;
      }
      let keep = obj && selectedItems.some((i) => i.id === obj!.id);
      if (!keep) {
        multi([]);
        select(obj?.id || "");
      }
      if (obj && (obj.locked || (keep && locked))) {
        if (obj.file) show(obj);
        return;
      }
      if (keep && obj) obj = chosen;
      action = obj ? (can ? "move" : "inspect") : "pan";
    }
    if (!can && action !== "inspect") action = "pan";
    if (action === "note" || action === "text") {
      let note = action === "note";
      show({
        kind: action,
        x: p.x - 100,
        y: p.y - 60,
        w: note ? 215 : 280,
        h: note ? 184 : 108,
        color: note ? "#ffdf83" : "#ffffff",
        text: "",
        id: uid(),
      });
      pick("select");
      return;
    }
    drag.current = {
      action,
      pointer: e.pointerId,
      p,
      obj,
      cam,
      x: e.clientX,
      y: e.clientY,
      id: uid(),
    };
    if (action === "pen") addInk(drag.current, e);
  }
  function addInk(d: any, e: React.PointerEvent) {
    // Give Konva a new points array so every movement invalidates the line.
    const points: number[] = d.points?.slice() ?? [d.p.x, d.p.y];
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const sample of [...samples, e.nativeEvent]) {
      const { x, y } = world(sample.clientX, sample.clientY);
      if (points.at(-2) === x && points.at(-1) === y) continue;
      // Keep long strokes within the room's point budget without freezing the tip.
      if (points.length >= 6000)
        points.splice(
          2,
          5996,
          ...points.slice(2, -2).filter((_, i) => i % 4 < 2),
        );
      points.push(x, y);
    }
    if (points.length === 2) points.push(d.p.x, d.p.y);
    d.points = points;
    const stroke: Item = {
      id: d.id,
      kind: "stroke",
      color,
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      points,
    };
    d.stroke = stroke;
    if (e.type === "pointerup") return;
    draw(stroke);
    if (!d.sent || performance.now() - d.sent >= 16) {
      d.sent = performance.now();
      sock.emit("ink", { points, color });
    }
  }
  function motion(e: React.PointerEvent) {
    let p = world(e.clientX, e.clientY);
    if (performance.now() - last > 34) {
      last = performance.now();
      if (social.laser || social.slide >= 0) {
        social.shine((old) => ({ ...old, self: p }));
        sock.emit("ray", p);
      } else sock.volatile.emit("cursor", p);
    }
    let d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    if (d.action === "pen") return addInk(d, e);
    let dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) < 3 && !d.moved) return;
    d.moved = true;
    if (d.action === "pan")
      setCam({ ...cam, x: d.cam.x + dx, y: d.cam.y + dy });
    else if (d.action === "move")
      draw({ ...d.obj, x: d.obj.x + dx / cam.z, y: d.obj.y + dy / cam.z });
    else if (["rect", "ellipse"].includes(d.action)) {
      draw({
        kind: d.action,
        id: d.id,
        color,
        x: Math.min(p.x, d.p.x),
        y: Math.min(p.y, d.p.y),
        w: Math.abs(p.x - d.p.x),
        h: Math.abs(p.y - d.p.y),
      });
    }
  }
  function end(e: React.PointerEvent) {
    let d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (d.action === "pen") addInk(d, e);
    drag.current = null;
    if (d.action === "pen") sock.emit("ink", null);
    if (!d.moved && d.obj && ["move", "inspect"].includes(d.action)) {
      if (d.obj.file && !extend) show(d.obj);
      else if (
        can &&
        d.obj.text &&
        lastClick.current.id === d.obj.id &&
        performance.now() - lastClick.current.time < 400
      )
        show(d.obj);
      lastClick.current = { id: d.obj.id, time: performance.now() };
    }
    const finalDraft: Item | undefined = d.stroke ?? draft;
    if (finalDraft) {
      let x = finalDraft;
      if (d.action === "pen") {
        let xs = x.points!.filter((_, i) => i % 2 === 0),
          ys = x.points!.filter((_, i) => i % 2);
        let a = Math.min(...xs),
          b = Math.min(...ys);
        x = {
          ...x,
          x: a,
          y: b,
          w: Math.max(...xs) - a,
          h: Math.max(...ys) - b,
          points: x.points!.map((v, i) => v - (i % 2 ? b : a)),
        };
      }
      if (
        d.action === "move" &&
        selectedItems.length > 1 &&
        selected === x.id
      ) {
        for (let i of selectedItems)
          if (i.id !== x.id)
            commit({ ...i, x: i.x + x.x - d.obj.x, y: i.y + x.y - d.obj.y });
      }
      commit(x);
      if (d.action !== "pen") {
        select(x.id);
        pick("select");
      }
      draw(undefined);
    }
  }
  const lastClick = useRef({ id: "", time: 0 });
  async function upload(fs: FileList | null, p = world(w / 2, h / 2)) {
    if (!can || !fs || busy) return;
    let index = 0;
    loading(true);
    try {
      for (let f of Array.from(fs)) {
        if (f.size > 25 * 1024 * 1024) {
          toast("Maximum file size is 25 MB");
          continue;
        }
        let body = new FormData();
        body.append("file", f);
        body.append("x", String(p.x - 135 + index * 32));
        body.append("y", String(p.y - 42 + index * 48));
        body.append("by", who);
        index++;
        body.append("folder", folder === "*" ? "" : folder);
        body.append("minutes", minutes);
        let name = index + "/" + fs.length + " · " + f.name;
        progress({ name, n: 0 });
        const result = await postFile(body, headers, (n) =>
          progress({ name, n }),
        );
        select(result.id);
        log("Uploaded " + f.name, room!.name);
      }
    } catch {
      toast("Upload failed");
    } finally {
      loading(false);
      timerExpiry("0");
      if (input.current) input.current.value = "";
    }
  }
  let objects = draft
    ? [...items.filter((i) => i.id !== draft.id), draft]
    : items;
  if (
    draft &&
    chosen &&
    draft.id === chosen.id &&
    drag.current?.action === "move"
  )
    objects = objects.map((i) =>
      i.id !== draft.id && selectedItems.includes(i)
        ? { ...i, x: i.x + draft.x - chosen.x, y: i.y + draft.y - chosen.y }
        : i,
    );
  let share =
    (room?.lan || location.origin) +
    location.pathname +
    "#" +
    (room?.role === "owner" ? (link === "edit" ? room.edit : room.view) : key);
  if (error || !room)
    return (
      <main className="center">
        {error || "Opening Flux…"}
        {error && (
          <Button
            onClick={() => {
              home();
            }}
          >
            Return home
          </Button>
        )}
      </main>
    );
  return (
    <>
      <main
        data-glisse-backdrop=""
        className={"board " + (social.laser ? "pointing" : tool)}
        style={surface(bg, cam)}
        onWheel={(e) => {
          if (social.slide < 0) {
            social.follow("");
            zoom(cam.z * Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          hover(can);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) hover(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          hover(false);
          upload(e.dataTransfer.files, world(e.clientX, e.clientY));
        }}
        onPointerDown={start}
        onPointerMove={motion}
        onPointerUp={end}
        onPointerLeave={() => {
          social.shine((old) => {
            let a = { ...old };
            delete a.self;
            return a;
          });
          sock.emit("ray", null);
        }}
        onPointerCancel={() => {
          sock.emit("ink", null);
          draw(undefined);
          drag.current = null;
        }}
      >
        <Breeze scene={bg.type} board />
        <div
          className="world"
          style={{
            transform:
              "translate(" + cam.x + "px," + cam.y + "px) scale(" + cam.z + ")",
          }}
        >
          {objects.map((x) => (
            <div
              key={x.id}
              data-object={x.id}
              className={
                "object " +
                x.kind +
                (selectedItems.some((i) => i.id === x.id) ? " chosen" : "")
              }
              style={{
                left: x.x,
                top: x.y,
                fontSize: x.font,
                borderWidth: ["ellipse", "rect"].includes(x.kind)
                  ? x.weight
                  : undefined,
                width: x.w,
                height: x.h,
                transform: "rotate(" + (x.angle || 0) + "deg)",
                backgroundColor: x.kind === "note" ? x.color : undefined,
                color:
                  x.kind === "note"
                    ? x.color === "#15182c"
                      ? "white"
                      : "#222032"
                    : x.color,
              }}
            >
              <ObjectFace x={x} />
            </div>
          ))}
        </div>
        <div className="lines">
          <Stage
            width={w}
            height={h}
            x={cam.x}
            y={cam.y}
            scaleX={cam.z}
            scaleY={cam.z}
          >
            <Layer listening={false}>
              {objects
                .filter((x) => x.kind === "stroke")
                .map((x) => (
                  <Line
                    key={x.id}
                    points={x.points!}
                    x={
                      drag.current?.action === "pen" && x === draft
                        ? 0
                        : x.x + x.w / 2
                    }
                    y={
                      drag.current?.action === "pen" && x === draft
                        ? 0
                        : x.y + x.h / 2
                    }
                    stroke={x.color}
                    strokeWidth={x.weight || 4}
                    rotation={x.angle || 0}
                    offsetX={
                      x === draft && drag.current?.action === "pen"
                        ? 0
                        : x.w / 2
                    }
                    offsetY={
                      x === draft && drag.current?.action === "pen"
                        ? 0
                        : x.h / 2
                    }
                    lineJoin="round"
                    lineCap="round"
                  />
                ))}
            </Layer>
          </Stage>
        </div>
        {social.overlays}
        {peers
          .filter((p) => p.id !== sock.id && cursors[p.id])
          .map((p) => (
            <div
              className="cursor"
              key={p.id}
              style={{
                left: cam.x + cursors[p.id].x * cam.z,
                top: cam.y + cursors[p.id].y * cam.z,
              }}
            >
              <MousePointer2 fill="#8664fc" />
              <b>
                <Avatar value={p.avatar} size={21} />
                {p.name}
              </b>
            </div>
          ))}
      </main>
      <input
        hidden
        multiple
        type="file"
        ref={input}
        onChange={(e) => upload(e.target.files)}
      />
      {social.floating}
      {social.slide < 0 && (
        <>
          {social.toolbar}
          <header>
            <Glass className="brand">
              <strong
                role="link"
                aria-label="Home"
                tabIndex={0}
                onClick={home}
                onKeyDown={(e) => {
                  if (e.key === "Enter") home();
                }}
              >
                <img src="/flux.svg" width="78" alt="Flux" />
              </strong>
              <button onClick={() => open("Boards")}>
                {room.name}
                <ChevronDown size={16} />
              </button>
            </Glass>
            <div className="right">
              <Button
                icon={<FolderOpen />}
                size="lg"
                aria-label="Shared files"
                onClick={() => open("Shared files")}
              >
                <span className="label">Files</span>
              </Button>
              <Glass className="presence">
                <button onClick={() => open("People")}>
                  <i className={online ? "green" : ""} />
                  <span className="label">
                    {online ? (readOnly ? "Viewing" : "Live") : "Offline"}
                  </span>
                  <Avatar value={social.avatar} size={33} />
                  {peers.length > 1 ? "+" + (peers.length - 1) : ""}
                </button>
              </Glass>
              <Button
                variant="filled"
                size="lg"
                icon={<Users />}
                onClick={() => open("Share board")}
              >
                Share
              </Button>
            </div>
          </header>
          <div className="aiEntry">
            <Button
              aria-label="Flux AI"
              icon={<Sparkles />}
              size="lg"
              onClick={() => assist()}
            >
              <span>Flux AI</span>
            </Button>
          </div>
          <div className="extras">
            <Toolbar
              aria-label="Workspace tools"
              items={[
                [
                  {
                    label: "Commands",
                    icon: <Command />,
                    onSelect: () => open("Commands"),
                  },
                  {
                    label: "Background",
                    icon: <Palette />,
                    onSelect: () => open("Background"),
                  },
                  {
                    label: "Minimap",
                    icon: <MapIcon />,
                    pressed: mini,
                    onSelect: mapToggle,
                  },
                ],
              ]}
            />
          </div>
          {mini && <Mini items={objects} cam={cam} w={w} h={h} go={setCam} />}
          <Glass className="tools" role="group" aria-label="Canvas tools">
            {actions
              .filter(([k]) => !readOnly || ["pan", "select"].includes(k))
              .map(([k, label, Icon]) => (
                <button
                  key={k}
                  title={label}
                  aria-label={label}
                  aria-pressed={tool === k}
                  onClick={() => {
                    social.point(false);
                    mode(k);
                  }}
                >
                  <Icon size={20} />
                </button>
              ))}
          </Glass>
          <div className="history">
            <Toolbar
              aria-label="Edit history"
              items={[
                [
                  {
                    label: "Undo",
                    icon: <Undo2 />,
                    disabled: !past.current.length || !can,
                    onSelect: () => undo(),
                  },
                  {
                    label: "Redo",
                    icon: <Redo2 />,
                    disabled: !future.current.length || !can,
                    onSelect: () => undo(true),
                  },
                ],
              ]}
            />
          </div>
          <Glass className="zoom">
            <button aria-label="Zoom out" onClick={() => zoom(cam.z / 1.2)}>
              <Minus />
            </button>
            <button onClick={() => zoom(1)}>{Math.round(cam.z * 100)}%</button>
            <button aria-label="Zoom in" onClick={() => zoom(cam.z * 1.2)}>
              <Plus />
            </button>
            <button aria-label="Fit board" onClick={() => fit()}>
              <Maximize />
            </button>
          </Glass>
          {(chosen || ["rect", "ellipse", "pen"].includes(tool)) && can && (
            <Glass className="context">
              {chosen && (
                <button
                  aria-label="Comment"
                  onClick={() => social.threadFor(chosen.id)}
                >
                  <MessageCircle />
                </button>
              )}
              {chosen && (
                <button
                  title={locked ? "Unlock" : "Lock"}
                  aria-label={locked ? "Unlock" : "Lock"}
                  onClick={() =>
                    selectedItems.forEach((i) =>
                      commit({ ...i, locked: !locked }),
                    )
                  }
                >
                  {locked ? <Unlock /> : <Lock />}
                </button>
              )}
              {!locked && (
                <>
                  {chosen && (
                    <>
                      <button
                        title="Shrink"
                        aria-label="Shrink"
                        onClick={() => transform(0.9, 0)}
                      >
                        <Minus />
                      </button>
                      <button
                        title="Enlarge"
                        aria-label="Enlarge"
                        onClick={() => transform(1.1, 0)}
                      >
                        <Plus />
                      </button>
                      <button
                        title="Rotate 15°"
                        aria-label="Rotate"
                        onClick={() => transform(1, 15)}
                      >
                        <RotateCw />
                      </button>
                      <button
                        title="Select multiple"
                        aria-pressed={extend}
                        aria-label="Select multiple"
                        onClick={() => setExtend(!extend)}
                      >
                        <Scaling />
                      </button>
                      {
                        <button
                          title="Duplicate"
                          aria-label="Duplicate"
                          onClick={duplicate}
                        >
                          <Copy />
                        </button>
                      }
                      {(chosen.group || selectedItems.length > 1) && (
                        <button
                          aria-label={chosen.group ? "Ungroup" : "Group"}
                          onClick={grouping}
                        >
                          {chosen.group ? <Ungroup /> : <Group />}
                          {chosen.group ? "Ungroup" : "Group"}
                        </button>
                      )}
                      {["stroke", "ellipse", "rect"].includes(chosen.kind) && (
                        <input
                          aria-label="Line width"
                          type="range"
                          min="1"
                          max="16"
                          value={chosen.weight || 4}
                          onChange={(e) =>
                            commit({ ...chosen, weight: +e.target.value })
                          }
                        />
                      )}
                    </>
                  )}
                  {chosen?.text && (
                    <button onClick={() => show(chosen)}>
                      <PenLine size={18} /> Edit
                    </button>
                  )}
                  {(!chosen ||
                    [
                      "note",
                      "text",
                      "title",
                      "ellipse",
                      "rect",
                      "stroke",
                    ].includes(chosen.kind)) && (
                    <Swatches
                      value={chosen?.color || color}
                      set={(c) =>
                        chosen ? commit({ ...chosen, color: c }) : tint(c)
                      }
                    />
                  )}
                  {chosen && (
                    <button aria-label="Delete" onClick={removeSelection}>
                      <Trash2 size={18} />
                    </button>
                  )}
                </>
              )}
            </Glass>
          )}
        </>
      )}
      {!items.length && (
        <div className="empty">
          <div className="emptyIcon">
            <MousePointer2 />
          </div>
          <strong>{room.name}</strong>
          {readOnly
            ? "This board is empty"
            : "Drop a file or choose a tool to start"}
        </div>
      )}
      {(message || busy || drop) && (
        <div className="toast">
          {drop ? (
            "Drop to share"
          ) : busy ? (
            <Transfer value={transfer} />
          ) : (
            message
          )}
        </div>
      )}
      <Modal
        open={!!panel}
        onOpenChange={(v) => {
          if (!v) {
            open("");
            pass("");
            timerExpiry("0");
            chooseFolder("*");
          }
        }}
        title={<span className="inkTitle">{panel}</span>}
        size="lg"
      >
        <div className="content" key={panel} data-panel={panel}>
          {social.body}
          {panel === "Flux AI" && (
            <Assistant
              items={items}
              selection={selectedItems}
              messages={social.messages}
              headers={headers}
              fileUrl={urlFor}
              uid={uid}
              can={can}
              pdf={aiPdf}
              apply={(next) => {
                if (!can) return;
                next.forEach((x) => commit(x));
                open("");
                mode("select");
                fit(next);
                toast("Board updated · Ctrl Z to undo");
              }}
            />
          )}
          {panel === "Commands" && (
            <Commands
              list={[
                ...actions
                  .filter(([k]) => can || k === "select" || k === "pan")
                  .map(
                    ([k, label]) =>
                      [
                        label,
                        () => {
                          open("");
                          mode(k);
                        },
                      ] as [string, () => void],
                  ),
                ["Go home", home],
                ["Flux AI", () => assist()],
                [
                  "Fit board",
                  () => {
                    open("");
                    fit();
                  },
                ],
                ["Background", () => open("Background")],
                [
                  "Toggle minimap",
                  () => {
                    open("");
                    mapToggle();
                  },
                ],
                ["Share", () => open("Share board")],
                ["Shared files", () => open("Shared files")],
                ["People", () => open("People")],
                ["Room chat", () => social.threadFor("")],
                ["Voice room", () => open("Voice room")],
                ["Slides", () => open("Slides")],
                ["Version history", () => open("Version history")],
                [
                  "Customize avatar",
                  () => {
                    open("");
                    social.custom(true);
                  },
                ],
                ["New board", () => open("New board")],
              ]}
            />
          )}
          {panel === "Background" && <Background bg={bg} set={background} />}
          {panel === "End board" && room.role === "owner" && (
            <BoardAction
              token={key}
              name={room.name}
              action="end"
              cancel={() => open("Boards")}
              done={() => location.replace("/")}
            />
          )}
          {panel === "Boards" && (
            <>
              <Button
                variant="filled"
                icon={<Plus />}
                onClick={() => open("New board")}
              >
                New board
              </Button>
              <Button icon={<House />} onClick={home}>
                Home and templates
              </Button>
              <Button icon={<Keyboard />} onClick={() => open("Commands")}>
                Commands · Ctrl K
              </Button>
              <small>
                Shift-click objects to select several. Ctrl G groups them. Ctrl
                D duplicates them.
              </small>
              <Button icon={<ContactRound />} onClick={() => open("People")}>
                People and display name
              </Button>
              {room.role === "owner" ? (
                <Button
                  icon={<Power />}
                  style={{ color: "#ffaebe" }}
                  onClick={() => open("End board")}
                >
                  End board
                </Button>
              ) : (
                <Button icon={<DoorOpen />} onClick={home}>
                  Leave board
                </Button>
              )}
              <small>Recent boards on this device</small>
              {JSON.parse(localStorage.fluxRooms || "[]")
                .filter((v: any) => !v.expires || v.expires > Date.now())
                .map((v: any) => (
                  <button className="row" key={v.key} onClick={() => go(v.key)}>
                    {v.name}
                    <small>{v.role}</small>
                    {v.key === key ? <Check /> : <ArrowUpRight />}
                  </button>
                ))}
            </>
          )}
          {panel === "New board" && (
            <>
              <Input
                aria-label="Board name"
                placeholder="Board name"
                maxLength={50}
                value={name}
                onValueChange={rename}
              />
              <Input
                type="password"
                aria-label="Room password"
                placeholder="Optional password · 8+ characters"
                maxLength={128}
                value={password}
                onValueChange={pass}
              />
              {password && password.length < 8 && (
                <small>Use at least 8 characters.</small>
              )}
              <label className="row">
                <Clock3 /> Delete board and files after 24h{" "}
                <Switch
                  aria-label="Temporary room"
                  checked={temp}
                  onCheckedChange={toggle}
                />
              </label>
              <Button
                variant="filled"
                onClick={async () => {
                  try {
                    go(await create(name.trim(), temp, false, password));
                    pass("");
                  } catch {
                    toast("Could not create board");
                  }
                }}
              >
                Create board
              </Button>
            </>
          )}
          {panel === "People" && (
            <>
              <Input
                aria-label="Display name"
                value={who}
                maxLength={30}
                onValueChange={user}
              />
              <Button
                variant="filled"
                onClick={() => {
                  localStorage.fluxName = who.trim() || guest;
                  remember({ name: localStorage.fluxName });
                  user(localStorage.fluxName);
                  sock.auth = {
                    pass: headers["X-Session"],
                    avatar: currentAvatar(),
                    key,
                    name: localStorage.fluxName,
                  };
                  sock.emit("name", localStorage.fluxName);
                  open("");
                }}
              >
                Save display name
              </Button>
              <button
                className="peer"
                onClick={() => {
                  open("");
                  social.custom(true);
                }}
              >
                <Avatar value={social.avatar} /> Customize avatar
              </button>
              <small>In this room</small>
              {social.roster}
            </>
          )}
          {panel === "Share board" && (
            <>
              <div className="row">
                <LockKeyhole />
                {room.protected
                  ? "Link and password required to "
                  : "Anyone with this link can "}
                {room.role === "owner"
                  ? link === "edit"
                    ? "edit"
                    : "view"
                  : readOnly
                    ? "view"
                    : "edit"}
                .
              </div>
              {room.role === "owner" && (
                <Select
                  aria-label="Link permission"
                  value={link}
                  onValueChange={choose}
                  items={[
                    { value: "view", label: "Can view" },
                    { value: "edit", label: "Can edit" },
                  ]}
                />
              )}
              <input
                readOnly
                aria-label="Invitation link"
                value={share}
                onFocus={(e) => e.target.select()}
              />
              <Button
                variant="filled"
                icon={<Link2 />}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(share);
                    open("");
                    toast("Link copied");
                  } catch {
                    document
                      .querySelector<HTMLInputElement>(
                        '[aria-label="Invitation link"]',
                      )
                      ?.select();
                  }
                }}
              >
                Copy link
              </Button>
              <Guard headers={headers} room={room} share={share} />
              {room.expires > 0 && (
                <small>Expires {new Date(room.expires).toLocaleString()}</small>
              )}
              {!room.lan &&
                ["localhost", "127.0.0.1"].includes(location.hostname) && (
                  <small>
                    This server is local. Links work on this computer.
                  </small>
                )}
            </>
          )}
          {panel === "Shared files" && (
            <>
              {busy && <Transfer value={transfer} />}
              {message && <small>{message}</small>}
              <Library
                list={list}
                room={room}
                headers={headers}
                can={can}
                show={show}
                remove={remove}
                download={download}
                info={(x) => <FileInfo x={x} />}
                upload={() => input.current?.click()}
                folder={folder}
                choose={chooseFolder}
                minutes={minutes}
                timer={timerExpiry}
              />
            </>
          )}
          {panel === "Preview" && editing && (
            <>
              <button
                className="returnFiles"
                onClick={() => open("Shared files")}
              >
                ← Shared files
              </button>
              <div className="preview">
                <Media item={editing} />
              </div>
              {editing.mime === "application/pdf" && (
                <Button
                  icon={<Sparkles />}
                  onClick={() => assist(editing.file)}
                >
                  Ask this PDF
                </Button>
              )}
              <div className="row">
                <FileInfo x={editing} />
              </div>
              <Button
                variant="filled"
                icon={<Download />}
                onClick={() => download(editing)}
              >
                Download
              </Button>
            </>
          )}
          {panel === "Delete file" && editing && (
            <>
              <p>Remove {editing.name} for everyone? This cannot be undone.</p>
              <Button
                destructive
                onClick={() => {
                  commit(editing, true);
                  select("");
                  open("");
                }}
              >
                Delete permanently
              </Button>
            </>
          )}
          {["Sticky note", "Edit text"].includes(panel) && editing && (
            <>
              <textarea
                autoFocus
                aria-label="Content"
                placeholder="Write something…"
                value={editing.text}
                maxLength={
                  editing.kind === "title"
                    ? 22
                    : editing.kind === "note"
                      ? Math.max(
                          editing.w >= 408 ? 360 : 85,
                          editing.text?.length || 0,
                        )
                      : 125
                }
                onChange={(e) => edit({ ...editing, text: e.target.value })}
              />
              <Swatches
                value={editing.color!}
                set={(color) => edit({ ...editing, color })}
              />
              <Button
                variant="filled"
                disabled={!editing.text?.trim()}
                onClick={() => {
                  commit(editing);
                  open("");
                  select("");
                }}
              >
                Save
              </Button>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
function Swatches({ value, set }: { value: string; set: (s: string) => void }) {
  return (
    <div className="swatches">
      {colors.map((c) => (
        <button
          key={c}
          aria-label={c}
          style={{ background: c }}
          className={c === value ? "active" : ""}
          onClick={() => set(c)}
        />
      ))}
    </div>
  );
}
import { remember, restoreDevice } from "./device";
restoreDevice().then(() => {
  guest = localStorage.fluxName || guest;
  if (key && !invite) root.render(<App />);
  else root.render(<Home invite={invite} enter={go} />);
});
