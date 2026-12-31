import React, { useEffect, useState } from "react";
import { Button, Input, Select, Progress, SearchField } from "glisse";
import {
  Upload,
  FolderPlus,
  Download,
  Archive,
  Clock3,
  Folder,
  Trash2,
  ChevronLeft,
  LockKeyhole,
  QrCode,
  Check,
  Ellipsis,
  HardDrive,
  FileCode2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { Room, Item } from "./main";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import json from "highlight.js/lib/languages/json";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import sql from "highlight.js/lib/languages/sql";
import bash from "highlight.js/lib/languages/bash";
import java from "highlight.js/lib/languages/java";
import cpp from "highlight.js/lib/languages/cpp";
import markdown from "highlight.js/lib/languages/markdown";
import "highlight.js/styles/github-dark.css";
import "./files.css";
for (let [language, definition] of Object.entries({
  javascript,
  typescript,
  python,
  json,
  css,
  xml,
  sql,
  bash,
  java,
  cpp,
  markdown,
}))
  hljs.registerLanguage(language, definition);
type Headers = { "X-Flux": string; "X-Session": string };
export function accessHeaders(key: string): Headers {
  return {
    "X-Flux": key,
    "X-Session": sessionStorage.getItem("pass:" + key) || "",
  };
}
export const durations = [
  { value: "0", label: "No file timer" },
  { value: "1", label: "1 minute" },
  { value: "15", label: "15 minutes" },
  { value: "60", label: "1 hour" },
  { value: "1440", label: "24 hours" },
  { value: "10080", label: "7 days" },
  { value: "43200", label: "30 days" },
];
export function bytes(n: number) {
  return n < 1024
    ? n + " B"
    : n < 1048576
      ? (n / 1024).toFixed(1) + " KB"
      : (n / 1048576).toFixed(2) + " MB";
}
const langs: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  json: "json",
  py: "python",
  css: "css",
  html: "xml",
  xml: "xml",
  svg: "xml",
  sql: "sql",
  sh: "bash",
  bash: "bash",
  java: "java",
  cpp: "cpp",
  c: "cpp",
  h: "cpp",
  md: "markdown",
  txt: "text",
  csv: "text",
  log: "text",
};
export function lang(x: Item) {
  let ext = x.name?.split(".").at(-1)?.toLowerCase() || "";
  return Object.hasOwn(langs, ext) ? langs[ext] : null;
}
export function CodeView({ url, item }: { url: string; item: Item }) {
  let [html, render] = useState(""),
    [err, error] = useState(false);
  useEffect(() => {
    let active = true;
    fetch(url)
      .then((r) => r.blob())
      .then((b) => b.slice(0, 64000).text())
      .then((text) => {
        if (active) {
          let language = lang(item)!;
          render(
            language === "text"
              ? text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
              : hljs.highlight(text, { language, ignoreIllegals: true }).value,
          );
        }
      })
      .catch(() => error(true));
    return () => {
      active = false;
    };
  }, [url, item]);
  return (
    <section className="source">
      <small>
        {lang(item)} {(item.size || 0) > 64000 ? "· first 64 KB" : ""}
      </small>
      {err ? (
        "Cannot preview this file"
      ) : (
        <pre>
          <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      )}
    </section>
  );
}
export function postFile(
  body: FormData,
  headers: Headers,
  progress: (n: number) => void,
) {
  return new Promise<Item>((resolve, reject) => {
    let req = new XMLHttpRequest();
    req.open("POST", "/api/files");
    for (let [k, v] of Object.entries(headers)) req.setRequestHeader(k, v);
    req.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.min(0.99, e.loaded / e.total));
    };
    req.onload = () => {
      if (req.status === 200) {
        progress(1);
        resolve(JSON.parse(req.responseText));
      } else reject(Error("Upload rejected"));
    };
    req.onerror = () => reject(Error("Network error"));
    req.send(body);
  });
}
export function Transfer({ value }: { value: { name: string; n: number } }) {
  return (
    <div className="transfer">
      <span>{value.name}</span>
      <b>{Math.round(value.n * 100)}%</b>
      <Progress value={value.n} aria-label="Upload progress" />
    </div>
  );
}
export function Guard({
  room,
  headers,
  share,
}: {
  room: Room;
  headers: Headers;
  share: string;
}) {
  const [password, type] = useState(""),
    [msg, say] = useState(""),
    [qr, show] = useState(false),
    [edit, set] = useState(false);
  async function change(value: string) {
    let res = await fetch("/api/password", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ password: value }),
    }).catch(() => null);
    if (res?.ok) {
      say(value ? "Password saved. Guests must rejoin." : "Password removed.");
      type("");
      set(false);
    } else say("Unable to change password.");
  }
  let local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const link =
    local && room.lan ? share.replace(location.origin, room.lan) : share;
  return (
    <div className="guards">
      <div className="row">
        <Button icon={<QrCode />} onClick={() => show(!qr)}>
          {qr ? "Hide QR" : "QR invite"}
        </Button>
        {room.role === "owner" && (
          <Button icon={<LockKeyhole />} onClick={() => set(!edit)}>
            {room.protected ? "Manage password" : "Set password"}
          </Button>
        )}
      </div>
      {qr && (
        <div className="inviteQR">
          <QRCodeSVG value={link} size={164} marginSize={3} level="M" />
          <small>
            {local && !room.lan
              ? "Local preview only. Restart with Start-Flux-WiFi.cmd to invite a phone on the same Wi-Fi."
              : "Scan with your phone to join."}
          </small>
        </div>
      )}
      {edit && (
        <>
          <Input
            type="password"
            aria-label="New password"
            placeholder="8–128 characters"
            maxLength={128}
            value={password}
            onValueChange={type}
          />
          <small>
            Changing the password signs out all guests. Share it separately.
          </small>
          <div className="row">
            <Button
              disabled={password.length < 8}
              variant="filled"
              onClick={() => change(password)}
            >
              Save password
            </Button>
            {room.protected && (
              <Button destructive onClick={() => change("")}>
                Remove password
              </Button>
            )}
          </div>
        </>
      )}
      {msg && <small>{msg}</small>}
    </div>
  );
}
type Props = {
  list: Item[];
  room: Room;
  headers: Headers;
  can: boolean;
  show: (x: Item) => void;
  remove: (x: Item) => void;
  download: (x: Item) => Promise<void>;
  info: (x: Item) => React.ReactNode;
  upload: () => void;
  folder: string;
  choose: (f: string) => void;
  minutes: string;
  timer: (s: string) => void;
};
export function Library({
  list,
  room,
  headers,
  can,
  show,
  remove,
  download,
  info,
  upload,
  folder,
  choose,
  minutes,
  timer,
}: Props) {
  let [q, search] = useState(""),
    [picked, pick] = useState<string[]>([]),
    [newFolder, creating] = useState(false),
    [name, rename] = useState(""),
    [focus, manage] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [settings, tune] = useState(false);
  let totals = [0, 0, 0, 0],
    size = 0;
  for (let x of list) {
    size += x.size!;
    totals[
      x.kind === "image"
        ? 0
        : x.mime?.startsWith("video/")
          ? 1
          : lang(x)
            ? 2
            : 3
    ] += x.size!;
  }
  let folders = (room.folders || []).map((value) => ({ value, label: value }));
  let shown = list
    .filter(
      (i) =>
        (folder === "*" || (i.folder || "") === folder) &&
        i.name!.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => (b.created || 0) - (a.created || 0));
  const chosen = shown.filter((i) => picked.includes(i.file!));
  const item = list.find((x) => x.file === focus);
  async function send(path: string, data: object, method = "POST") {
    let res = await fetch("/api/" + path, {
      method,
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw Error();
    return res;
  }
  async function add() {
    try {
      let d = await (await send("folders", { name })).json();
      choose(d.name);
      creating(false);
      rename("");
      say("");
      search("");
    } catch {
      say("Cannot create folder. Try another name.");
    }
  }
  async function patch(data: object) {
    try {
      await send("files/" + focus, data, "PATCH");
      say("Changes saved");
      manage("");
    } catch {
      say("File unavailable or locked.");
    }
  }
  async function archive() {
    wait(true);
    say("");
    try {
      let res = await send("archive", {
          ids: (chosen.length ? chosen : shown).map((i) => i.file),
        }),
        a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "Flux-files.zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch {
      say("Download failed. Check that the files are still available.");
    } finally {
      wait(false);
    }
  }
  function expires(x: Item) {
    let t = Math.min(x.until || Infinity, room.expires || Infinity);
    return Number.isFinite(t)
      ? "Expires " + new Date(t).toLocaleString()
      : "No expiry";
  }
  if (item)
    return (
      <div className="vault">
        <button className="returnFiles" onClick={() => manage("")}>
          <ChevronLeft size={17} /> All files
        </button>
        <div className="filelink">{info(item)}</div>
        <small>{expires(item)}</small>
        {can && !item.locked && (
          <>
            <label>
              Move to folder
              <Select
                aria-label="Move file"
                value={item.folder || ""}
                items={[{ value: "", label: "Unfiled" }, ...folders]}
                onValueChange={(folder) => patch({ folder })}
              />
            </label>
            <label>
              Change expiry
              <Select
                aria-label="Change expiry"
                value="keep"
                items={[{ value: "keep", label: "Keep current" }, ...durations]}
                onValueChange={(v) => {
                  if (v !== "keep") patch({ minutes: +v });
                }}
              />
            </label>
            <small>
              Timers start immediately. Expired files are deleted for everyone.
            </small>
            <Button destructive icon={<Trash2 />} onClick={() => remove(item)}>
              Remove file
            </Button>
          </>
        )}
        {msg && <small>{msg}</small>}
      </div>
    );
  return (
    <div className="vault">
      <div className="usage">
        <div className="row">
          <b>
            <HardDrive size={17} /> Room storage
          </b>
          <strong>{bytes(size)}</strong>
        </div>
        <div className="meter">
          {totals.map((n, i) => (
            <i key={i} style={{ width: (size ? (n / size) * 100 : 0) + "%" }} />
          ))}
        </div>
        <div className="legend">
          {["Images", "Video", "Code & text", "Other"].map((s, i) => (
            <span key={s}>
              {s} <b>{bytes(totals[i])}</b>
            </span>
          ))}
        </div>
      </div>
      {can && (
        <>
          <div className="vaultActions">
            <Button variant="filled" icon={<Upload />} onClick={upload}>
              Upload files
            </Button>
            <Button
              aria-label="Upload expiry"
              icon={<Clock3 />}
              onClick={() => tune(!settings)}
            >
              {minutes === "0"
                ? "Expiry"
                : durations.find((v) => v.value === minutes)?.label}
            </Button>
            <Button
              aria-label="New file folder"
              icon={<FolderPlus />}
              onClick={() => creating(!newFolder)}
            />
          </div>
          {settings && (
            <>
              <label>
                Next batch
                <Select
                  aria-label="Upload timer"
                  items={durations}
                  value={minutes}
                  onValueChange={timer}
                />
              </label>
              <small>
                This timer applies to the next batch only. Expired uploads are
                deleted for everyone.
              </small>
            </>
          )}
          {newFolder && (
            <div className="row">
              <Input
                aria-label="File folder name"
                placeholder="Folder name"
                maxLength={48}
                value={name}
                onValueChange={rename}
              />
              <Button disabled={!name.trim()} onClick={add}>
                Create folder
              </Button>
            </div>
          )}
        </>
      )}
      <div className="vaultFilters">
        <SearchField
          aria-label="Search files"
          placeholder="Find files"
          value={q}
          onValueChange={search}
        />
        <Select
          aria-label="File folder"
          items={[
            { value: "*", label: "All files" },
            { value: "", label: "Unfiled" },
            ...folders,
          ]}
          value={folder}
          onValueChange={(f) => {
            choose(f);
            pick([]);
            search("");
          }}
        />
      </div>
      <div className="row">
        <small>{shown.length} files · 25 MB each</small>
        <Button
          loading={busy}
          disabled={!shown.length}
          icon={<Archive />}
          onClick={archive}
        >
          {chosen.length
            ? "ZIP selected (" + chosen.length + ")"
            : "Download ZIP"}
        </Button>
      </div>
      {room.expires > 0 && (
        <small>
          Room and all files expire {new Date(room.expires).toLocaleString()}
        </small>
      )}
      {msg && <small role="status">{msg}</small>}
      <div className="fileRows">
        {!shown.length && (
          <div className="noFiles">
            <FolderPlus size={28} />
            <strong>{q ? "No matching files" : "No files here yet"}</strong>
            <small>
              {q
                ? "Try a different filename."
                : "Files shared on this board will appear here."}
            </small>
          </div>
        )}
        {shown.map((x) => (
          <div className="fileRow" key={x.file}>
            <input
              type="checkbox"
              aria-label={"Select " + x.name}
              checked={picked.includes(x.file!)}
              onChange={(e) =>
                pick(
                  e.target.checked
                    ? [...picked, x.file!]
                    : picked.filter((k) => k !== x.file),
                )
              }
            />
            <button className="filelink" onClick={() => show(x)}>
              {info(x)}
            </button>
            <Button
              icon={<Download />}
              aria-label={"Download " + x.name}
              onClick={() => download(x).catch(() => say("File unavailable"))}
            />
            <Button
              icon={<Ellipsis />}
              aria-label={"Details " + x.name}
              onClick={() => {
                say("");
                manage(x.file!);
              }}
            />
            {x.folder || x.until ? (
              <small>
                {[x.folder, x.until ? expires(x) : null]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
