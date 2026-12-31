import { remember } from "./device";
import {
  Breeze,
  scenes,
  paper,
  source,
  MotionSetting,
  motionEnabled,
} from "./Scenery";
import { flushSync } from "react-dom";
import { accessHeaders } from "./Files";
import { BoardAction } from "./BoardAction";
import { Avatar, Studio, currentAvatar } from "./Avatar";
import React, { useState, useEffect } from "react";
import { Button, Input, Modal, Select, Switch, SearchField } from "glisse";
import {
  Star,
  History,
  Folder,
  Plus,
  UserRound,
  Search,
  ArrowUpRight,
  LayoutGrid,
  List,
  Image as Landscape,
  ChevronRight,
  FolderInput,
  Settings2,
  Check,
  ChevronDown,
  Trash2,
} from "lucide-react";
import "./home.css";
const templates = [
  "Brainstorm",
  "Mind map",
  "Kanban",
  "Wireframe",
  "Cosmic Drift",
];
type Recent = {
  name: string;
  key: string;
  role: string;
  expires: number;
  time?: number;
  template?: string;
};
const recent = (): Recent[] =>
  JSON.parse(localStorage.fluxRooms || "[]").filter(
    (r: Recent) => !r.expires || r.expires > Date.now(),
  );
function Thumb({ name }: { name: string }) {
  if (name === templates[4])
    return <img src="/twilight.jpg" className="skycard" alt="" />;
  const c = ["#ffce74", "#b5a2ff", "#85dbca", "#ff99be", "#88c5ff"];
  return (
    <svg viewBox="0 0 230 112" className="thumb" aria-hidden="true">
      {name === templates[0] && (
        <>
          {[
            [51, 27, -10],
            [96, 15, 5],
            [144, 27, 10],
            [71, 64, 6],
            [124, 61, -8],
          ].map(([x, y, a], i) => (
            <g
              key={i}
              transform={
                "translate(" + x + " " + y + ") rotate(" + a + " 18 18)"
              }
            >
              <rect width="37" height="36" rx="3" fill={c[i]} />
              <path
                d="M7 10h19M7 16h23M7 22h13"
                stroke="#292342"
                opacity=".42"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          ))}
        </>
      )}
      {name === templates[1] && (
        <>
          {[
            [26, 19],
            [159, 19],
            [26, 74],
            [159, 74],
          ].map(([x, y], i) => (
            <g key={i}>
              <path
                d={
                  "M115 56 C" +
                  (x + 22) +
                  " 56 115 " +
                  (y + 9) +
                  " " +
                  (x + 22) +
                  " " +
                  (y + 9)
                }
                fill="none"
                stroke={c[i]}
                strokeWidth="2"
              />
              <rect x={x} y={y} width="45" height="19" rx="6" fill={c[i]} />
            </g>
          ))}
          <rect x="85" y="42" width="60" height="28" rx="9" fill="#ac90ff" />
        </>
      )}
      {name === templates[2] &&
        [44, 94, 144].map((x, i) => (
          <g key={i}>
            <rect x={x} y="17" width="43" height="79" rx="6" fill="#ffffff13" />
            <rect x={x + 4} y="22" width="35" height="6" rx="3" fill={c[i]} />
            {Array.from({ length: [3, 2, 1][i] }, (_, k) => (
              <rect
                x={x + 4}
                y={34 + k * 20}
                key={k}
                width="35"
                height="16"
                rx="3"
                fill={c[i]}
                opacity=".78"
              />
            ))}
          </g>
        ))}
      {name === templates[3] && (
        <g stroke="#8ebefa" fill="none" strokeWidth="2">
          <rect x="47" y="16" width="136" height="81" rx="6" />
          <path d="M47 32H183M56 24h15m65 0h8m6 0h8m6 0h8M58 47h40M58 55h33M58 63h38" />
          <path d="M114 42h58v44h-58zM114 42l58 44m0-44l-58 44" opacity=".75" />
          <rect x="58" y="74" width="31" height="10" rx="3" fill="#8ebefa" />
        </g>
      )}
    </svg>
  );
}
function Preview({ r }: { r: Recent }) {
  let [items, set] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/preview", { headers: accessHeaders(r.key) })
      .then((v) => (v.ok ? v.json() : null))
      .then((d) => set(d?.items || []))
      .catch(() => {});
  }, [r.key]);
  if (!items.length) return <LayoutGrid size={31} opacity=".45" />;
  let x = Math.min(...items.map((i) => i.x)),
    y = Math.min(...items.map((i) => i.y)),
    w = Math.max(...items.map((i) => i.x + i.w)) - x,
    h = Math.max(...items.map((i) => i.y + i.h)) - y;
  return (
    <svg viewBox={[x, y, w, h].join(" ")} className="previewboard">
      {items.map((i, k) => (
        <rect
          key={k}
          x={i.x}
          y={i.y}
          width={i.w}
          height={i.h}
          rx={10}
          transform={
            "rotate(" +
            (i.angle || 0) +
            " " +
            (i.x + i.w / 2) +
            " " +
            (i.y + i.h / 2) +
            ")"
          }
          fill={
            ["ellipse", "rect"].includes(i.kind) ? "none" : i.color || "#a986fa"
          }
          stroke={i.color}
          strokeWidth={4}
        />
      ))}
    </svg>
  );
}
export function Home({
  invite,
  enter,
}: {
  invite: string;
  enter: (k: string) => void;
}) {
  const [password, pass] = useState("");
  const [highlight, setHighlight] = useState("Create room");
  function menuItem(label: string) {
    return {
      "data-highlighted": highlight === label,
      onPointerEnter: () => setHighlight(label),
      onFocus: () => setHighlight(label),
    };
  }
  const [avatar, wear] = useState(currentAvatar),
    [studio, custom] = useState(false);
  const profile = (
    <button
      type="button"
      className="editface"
      title="Customize avatar"
      aria-label="Customize avatar"
      onClick={() => custom(true)}
    >
      <Avatar value={avatar} size={46} />
      <Settings2 />
    </button>
  );
  const [name, setName] = useState<string>(
      /^Guest \d+$/.test(localStorage.fluxName)
        ? ""
        : localStorage.fluxName || "",
    ),
    [tab, tabTo] = useState("Home"),
    [dialog, show] = useState(invite ? "Join room" : ""),
    [code, setCode] = useState(invite),
    [template, pick] = useState("Blank"),
    [title, rename] = useState(""),
    [temporary, toggle] = useState(false),
    [busy, wait] = useState(false),
    [msg, error] = useState(""),
    [query, search] = useState(""),
    [folder, folderName] = useState(""),
    [target, choose] = useState(""),
    [folders, setFolders] = useState<string[]>(
      JSON.parse(localStorage.fluxFolders || "[]"),
    ),
    [prefs, setPrefs] = useState<
      Record<string, { star?: boolean; folder?: string }>
    >(JSON.parse(localStorage.fluxPrefs || "{}"));
  const [list, view] = useState(localStorage.fluxLayout === "list");
  const [scene, changeScene] = useState(
    source(localStorage.fluxScene) !== undefined
      ? localStorage.fluxScene
      : "Meadow",
  );
  const boards = recent(),
    home = tab === "Home",
    group = tab.startsWith("folder:"),
    heading = group ? tab.slice(7) : tab;
  const selectedBoard = boards.find((r) => r.key === target);
  useEffect(() => {
    const refresh = () => setPrefs(JSON.parse(localStorage.fluxPrefs || "{}"));
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  const shown = boards.filter((r) =>
    tab === "Favourites"
      ? prefs[r.key]?.star
      : group
        ? prefs[r.key]?.folder === heading
        : true,
  );
  function pref(k: string, val: object) {
    let p = { ...prefs, [k]: { ...prefs[k], ...val } };
    setPrefs(p);
    localStorage.fluxPrefs = JSON.stringify(p);
  }
  function modal(t: string) {
    pass("");
    error("");
    show(t);
  }
  function start(t = "Blank") {
    pick(t);
    rename(t === "Blank" ? "" : t);
    modal("Create room");
  }
  function nav(t: string) {
    if (!motionEnabled() || !document.startViewTransition) tabTo(t);
    else document.startViewTransition(() => flushSync(() => tabTo(t)));
  }
  function save() {
    if (!name.trim()) {
      error("Enter your name to continue.");
      return false;
    }
    localStorage.fluxName = name.trim();
    return true;
  }
  async function submit() {
    if (!save()) return;
    wait(true);
    error("");
    try {
      if (dialog === "Join room") {
        const token = code.trim().split("#").pop()!;
        if (!/^[a-f0-9]{52}$/.test(token)) {
          error("Invalid or expired invite. Check the link and try again.");
          return;
        }
        const response = await fetch("/api/join", {
          method: "POST",
          headers: {
            ...accessHeaders(token),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ password }),
        });
        if (!response.ok) {
          error(
            response.status === 401
              ? "Enter the correct room password."
              : response.status === 429
                ? "Try again in a minute."
                : "Invalid or expired invite. Check the link and try again.",
          );
          return;
        }
        let data = await response.json();
        if (data.pass) sessionStorage.setItem("pass:" + token, data.pass);
        enter(token);
      } else {
        if (password && password.length < 8) {
          error("Use at least 8 characters for the password.");
          return;
        }
        const r = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name:
              title.trim() ||
              (template === "Blank" ? "Untitled board" : template),
            temporary,
            password,
            template,
            example: template === "Cosmic Drift",
          }),
        });
        if (!r.ok) throw Error();
        const { key } = await r.json();
        if (group) pref(key, { folder: heading });
        enter(key);
      }
    } catch {
      error("Could not reach Flux. Try again.");
    } finally {
      wait(false);
    }
  }
  function reopen(k: string) {
    if (!name.trim()) {
      setCode(k);
      modal("Join room");
      return;
    }
    save();
    fetch("/api/preview", { headers: accessHeaders(k) })
      .then((r) => {
        if (r.status === 401) {
          setCode(k);
          modal("Join room");
        } else enter(k);
      })
      .catch(() => enter(k));
  }
  useEffect(() => {
    function hot(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search("");
        modal("Search workspace");
      }
    }
    window.addEventListener("keydown", hot);
    return () => window.removeEventListener("keydown", hot);
  }, []);
  const names = (
    <Input
      size="lg"
      icon={<UserRound />}
      aria-label="Your name"
      placeholder="Enter your name"
      onBlur={() => {
        if (name.trim() && name.trim() !== localStorage.fluxName) {
          localStorage.fluxName = name.trim();
          remember({ name: name.trim() });
        }
      }}
      maxLength={30}
      value={name}
      onValueChange={(s) => {
        error("");
        setName(s);
      }}
    />
  );
  const actions = [
    { label: "Create room", run: () => start() },
    { label: "Join room", run: () => modal("Join room") },
    ...templates.map((t) => ({ label: "New " + t, run: () => start(t) })),
    ...boards.map((r) => ({ label: r.name, run: () => reopen(r.key) })),
  ].filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="workspace" data-scene={scene}>
      {studio && (
        <Studio value={avatar} done={wear} close={() => custom(false)} />
      )}
      <section className="desk" key={tab}>
        {home && (
          <section className="hero">
            {source(scene) && (
              <div className="sceneLayer" key={scene}>
                <img
                  className="panorama"
                  data-glisse-backdrop=""
                  src={source(scene)}
                  alt=""
                />
                <Breeze scene={scene} />
              </div>
            )}
            <div className="motes" aria-hidden="true">
              {Array.from({ length: 22 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 31) % 97) + "%",
                    top: ((i * 67) % 87) + 8 + "%",
                    animationDelay: -i * 0.73 + "s",
                  }}
                />
              ))}
            </div>
            <div className="skyTop">
              <div className="identity">
                {profile}
                {names}
              </div>
              <div className="skyActions">
                <button
                  title="Search boards · Ctrl K"
                  aria-label="Search workspace"
                  onClick={() => {
                    search("");
                    modal("Search workspace");
                  }}
                >
                  <Search />
                </button>
                <button
                  title="Wallpaper"
                  aria-label="Change wallpaper"
                  onClick={() => modal("Wallpaper")}
                >
                  <Landscape />
                </button>
                <button
                  title="Profile"
                  aria-label="Profile"
                  onClick={() => modal("Profile")}
                >
                  <Settings2 />
                </button>
              </div>
            </div>
            <div className="titleMenu">
              <h1>
                <img src="/flux.svg" alt="Flux" />
              </h1>
              <nav aria-label="Start">
                <button {...menuItem("Create room")} onClick={() => start()}>
                  Create room
                </button>
                <button
                  {...menuItem("Join room")}
                  onClick={() => modal("Join room")}
                >
                  Join room
                </button>
                <button
                  {...menuItem("My boards")}
                  onClick={() => nav("Recent")}
                >
                  My boards
                </button>
                <button
                  {...menuItem("Templates")}
                  onClick={() =>
                    document.querySelector(".wrap")?.scrollIntoView()
                  }
                >
                  Templates
                </button>
              </nav>
            </div>
            <button
              className="down"
              aria-label="Browse workspace"
              onClick={() => document.querySelector(".wrap")?.scrollIntoView()}
            >
              <ChevronDown />
            </button>
          </section>
        )}
        <div className="wrap">
          <div className="shelf">
            <button
              aria-label="Home"
              onClick={() =>
                home
                  ? document.querySelector(".desk")?.scrollTo(0, 0)
                  : nav("Home")
              }
            >
              <img src="/flux.svg" alt="" />
            </button>
            {["Recent", "Favourites", "Activity"].map((t) => (
              <button key={t} aria-current={tab === t} onClick={() => nav(t)}>
                {t}
              </button>
            ))}
            <button
              aria-label="Search boards"
              onClick={() => {
                search("");
                modal("Search workspace");
              }}
            >
              <Search />
            </button>
          </div>
          <div className="folderStrip">
            <button
              aria-label="New folder"
              onClick={() => {
                folderName("");
                modal("New folder");
              }}
            >
              <Plus />
              New folder
            </button>
            {folders.map((f) => (
              <button
                key={f}
                aria-current={tab === "folder:" + f}
                onClick={() => nav("folder:" + f)}
              >
                <Folder />
                {f}
              </button>
            ))}
          </div>
          {home && (
            <>
              <h2>Start with a template</h2>
              <div className="kits">
                {templates.map((t, i) => (
                  <button
                    key={t}
                    className={"kit kit" + i}
                    onClick={() => start(t)}
                  >
                    <div>
                      <Thumb name={t} />
                    </div>
                    <span>
                      {t}
                      <ArrowUpRight />
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          <h2 className="libraryTitle">
            <span>{home ? "Recent boards" : heading}</span>
            {tab !== "Activity" && shown.length > 0 && (
              <div className="layoutSwitch">
                {[LayoutGrid, List].map((Icon, i) => (
                  <button
                    key={i}
                    aria-label={i ? "List view" : "Grid view"}
                    aria-pressed={list === !!i}
                    onClick={() => {
                      view(!!i);
                      localStorage.fluxLayout = i ? "list" : "grid";
                    }}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            )}
            {home ? (
              boards.length > 0 && (
                <button className="viewAll" onClick={() => nav("Recent")}>
                  View all <ChevronRight />
                </button>
              )
            ) : (
              <Button variant="filled" icon={<Plus />} onClick={() => start()}>
                Create room
              </Button>
            )}
          </h2>
          {tab === "Activity" ? (
            <div>
              {JSON.parse(localStorage.fluxActivity || "[]")
                .filter((a: any) => boards.some((r) => r.key === a.key))
                .map((a: any, i: number) => (
                  <button
                    className="event"
                    key={i}
                    onClick={() => reopen(a.key)}
                  >
                    <History /> {a.action} · {a.name}
                    <small>{new Date(a.time).toLocaleString()}</small>
                  </button>
                ))}
              {!localStorage.fluxActivity &&
                "Open a board to see activity here."}
            </div>
          ) : (
            <div className={list ? "cards list" : "cards"}>
              {shown.slice(0, home ? 6 : undefined).map((r) => (
                <article key={r.key}>
                  <button
                    className="boardpic"
                    aria-label={"Open " + r.name}
                    onClick={() => reopen(r.key)}
                  >
                    <Preview r={r} />
                  </button>
                  <div>
                    <button onClick={() => reopen(r.key)}>{r.name}</button>
                    <button
                      aria-label={"Favourite " + r.name}
                      aria-pressed={!!prefs[r.key]?.star}
                      onClick={() => pref(r.key, { star: !prefs[r.key]?.star })}
                    >
                      <Star fill={prefs[r.key]?.star ? "#ffd477" : "none"} />
                    </button>
                    <button
                      aria-label="Move to folder"
                      onClick={() => {
                        choose(r.key);
                        modal("Move to folder");
                      }}
                    >
                      <FolderInput />
                    </button>
                    <button
                      className="removeBoard"
                      title={
                        r.role === "owner"
                          ? "Delete board"
                          : "Remove from Recents"
                      }
                      aria-label={
                        (r.role === "owner"
                          ? "Delete board "
                          : "Remove from Recents ") + r.name
                      }
                      onClick={() => {
                        choose(r.key);
                        modal(
                          r.role === "owner" ? "Delete board" : "Remove board",
                        );
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <small>
                    {r.role} ·{" "}
                    {r.time
                      ? new Date(r.time).toLocaleDateString()
                      : "Saved board"}{" "}
                    {prefs[r.key]?.folder && " · " + prefs[r.key].folder}
                  </small>
                </article>
              ))}
              {!shown.length && (
                <button
                  className="zero"
                  onClick={() =>
                    tab === "Favourites" ? nav("Recent") : start()
                  }
                >
                  {tab === "Favourites" ? <Star /> : <Plus />}
                  {tab === "Favourites"
                    ? "Star a recent board to save it here"
                    : "Create your first board"}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
      <Modal
        open={!!dialog}
        onOpenChange={(v) => {
          if (!v) modal("");
        }}
        title={<span className="inkTitle">{dialog}</span>}
        size="lg"
      >
        <div
          className="content"
          key={dialog || "closed"}
          data-panel={dialog}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !busy &&
              e.target instanceof HTMLInputElement
            ) {
              if (dialog === "Join room" || dialog === "Create room") submit();
              if (dialog === "Search workspace") actions[0]?.run();
            }
          }}
        >
          {dialog === "Wallpaper" ? (
            <>
              <MotionSetting />
              <div className="scenes">
                {scenes.map((s) => (
                  <button
                    key={s}
                    aria-pressed={scene === s}
                    onClick={() => {
                      localStorage.fluxScene = s;
                      changeScene(s);
                      modal("");
                    }}
                  >
                    <div
                      style={{
                        backgroundImage: paper(s),
                      }}
                    />
                    <span>
                      {s}
                      {scene === s && <Check size={16} />}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : dialog === "Delete board" || dialog === "Remove board" ? (
            selectedBoard ? (
              <BoardAction
                token={target}
                name={selectedBoard.name}
                action={selectedBoard.role === "owner" ? "delete" : "remove"}
                cancel={() => modal("")}
                done={() => {
                  setPrefs(JSON.parse(localStorage.fluxPrefs || "{}"));
                  modal("");
                }}
              />
            ) : (
              <small>Board unavailable</small>
            )
          ) : dialog === "Search workspace" ? (
            <>
              <SearchField
                aria-label="Search workspace"
                placeholder="Find boards and actions"
                value={query}
                onValueChange={search}
              />
              {actions.map((a, i) => (
                <button className="row" key={i} onClick={a.run}>
                  {a.label}
                  <ArrowUpRight />
                </button>
              ))}
              {!actions.length && "No matches"}
            </>
          ) : dialog === "New folder" ? (
            <>
              <Input
                aria-label="Folder name"
                placeholder="Folder name"
                maxLength={32}
                value={folder}
                onValueChange={folderName}
              />
              <Button
                variant="filled"
                disabled={!folder.trim() || folders.includes(folder.trim())}
                onClick={() => {
                  let a = [...folders, folder.trim()];
                  setFolders(a);
                  localStorage.fluxFolders = JSON.stringify(a);
                  folderName("");
                  modal("");
                }}
              >
                Add folder
              </Button>
            </>
          ) : dialog === "Move to folder" ? (
            <>
              {["", ...folders].map((f) => (
                <button
                  key={f}
                  className="row"
                  onClick={() => {
                    pref(target, { folder: f });
                    modal("");
                  }}
                >
                  {f || "No folder"}
                  {(prefs[target]?.folder || "") === f && <Check />}
                </button>
              ))}
              <Button onClick={() => modal("New folder")}>New folder</Button>
            </>
          ) : (
            <>
              <div className="guestBook">
                <span>
                  {dialog === "Profile" ? "Your profile" : "Your name"}
                </span>
                <div className="identity">
                  {profile}
                  {names}
                </div>
              </div>
              {dialog === "Create room" && (
                <>
                  <Input
                    placeholder="Name your board"
                    aria-label="Room name"
                    maxLength={50}
                    value={title}
                    onValueChange={rename}
                  />
                  <Select
                    aria-label="Template"
                    items={["Blank", ...templates].map((value) => ({
                      value,
                      label: value,
                    }))}
                    value={template}
                    onValueChange={pick}
                  />
                  <label className="row">
                    Delete after 24 hours
                    <Switch
                      aria-label="Temporary room"
                      checked={temporary}
                      onCheckedChange={toggle}
                    />
                  </label>
                </>
              )}
              {dialog === "Join room" && (
                <Input
                  placeholder="Paste invite link or room code"
                  aria-label="Room link or code"
                  value={code}
                  onValueChange={setCode}
                />
              )}
              {["Create room", "Join room"].includes(dialog) && (
                <Input
                  aria-label="Room password"
                  type="password"
                  placeholder={
                    dialog === "Create room"
                      ? "Optional password · 8+ characters"
                      : "Password if required"
                  }
                  value={password}
                  onValueChange={pass}
                  maxLength={128}
                />
              )}
              {msg && <span role="alert">{msg}</span>}
              <Button
                variant="filled"
                loading={busy}
                onClick={() => {
                  if (dialog === "Profile") {
                    if (save()) {
                      remember({ name: localStorage.fluxName });
                      modal("");
                    }
                  } else submit();
                }}
              >
                {dialog === "Profile"
                  ? "Save name"
                  : dialog === "Join room"
                    ? "Enter room"
                    : "Create board"}
              </Button>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
