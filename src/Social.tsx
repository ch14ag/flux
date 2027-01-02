import React, { useEffect, useState, useRef } from "react";
import { Glass, Button, Input, Toolbar } from "glisse";
import {
  MessagesSquare,
  History,
  Presentation,
  Mic,
  MicOff,
  PhoneOff,
  ScanEye,
  MessageCircle,
  SmilePlus,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
  Plus,
  Send,
  Users,
  Play,
  MousePointer2,
  Radio,
  LocateFixed,
} from "lucide-react";
import { Avatar, Studio, currentAvatar } from "./Avatar";
import { useVoice, type Peer } from "./voice";
import type { Socket } from "socket.io-client";
type Pt = { x: number; y: number };
type Frame = Pt & { w: number; h: number };
type Cam = Pt & { z: number };
type Slide = Frame & { title: string; id: string };
type Msg = {
  id: string;
  time: number;
  name: string;
  body: string;
  avatar: number[];
  target: string;
};
type Version = { time: number; id: string; label: string; count: number };
type ObjectItem = Frame & {
  id: string;
  kind: string;
  text?: string;
  name?: string;
};
type SocialProps = {
  sock: Socket;
  peers: Peer[];
  cam: Cam;
  setCam: (c: Cam) => void;
  w: number;
  h: number;
  items: ObjectItem[];
  panel: string;
  open: (s: string) => void;
  can: boolean;
  toast: (s: string) => void;
  reset: (items: any[]) => void;
  selected: string;
  select: (s: string) => void;
  mode: (s: string) => void;
};
export function useSocial({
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
  reset,
  selected,
  select,
  mode,
}: SocialProps) {
  const [avatar, wear] = useState(currentAvatar),
    [studio, custom] = useState(false),
    [following, follow] = useState(""),
    [target, thread] = useState(""),
    [text, write] = useState(""),
    [title, label] = useState(""),
    [unread, notify] = useState(0),
    [restore, confirm] = useState(""),
    [slide, play] = useState(-1),
    [laser, point] = useState(false),
    [menu, popup] = useState(false),
    [fx, effect] = useState<any[]>([]);
  const [messages, chat] = useState<Msg[]>([]),
    [slides, deck] = useState<Slide[]>([]),
    [versions, history] = useState<Version[]>([]);
  const [inks, draw] = useState<
      Record<string, { points: number[]; color: string }>
    >({}),
    [rays, shine] = useState<Record<string, Pt>>({});
  const [voiceError, warn] = useState("");
  const voice = useVoice(sock, peers, (t) => {
    warn(t);
    toast(t);
  });
  const frame = {
    x: -cam.x / cam.z,
    y: -cam.y / cam.z,
    w: w / cam.z,
    h: h / cam.z,
  };
  function visit(v: Frame) {
    let z = Math.max(0.03, Math.min(5, w / v.w, h / v.h));
    setCam({
      x: w / 2 - (v.x + v.w / 2) * z,
      y: h / 2 - (v.y + v.h / 2) * z,
      z,
    });
  }
  const state = useRef({ following, panel, visit, target });
  state.current = { following, panel, visit, target };
  const prev = useRef<string | undefined>(undefined),
    bottom = useRef<HTMLDivElement>(null),
    before = useRef(cam),
    timers = useRef<Record<string, number>>({});
  function threadFor(id: string) {
    write("");
    thread(id);
    open(id ? "Comments" : "Room chat");
    notify(0);
    popup(false);
  }
  function present(i: number) {
    if (!slides.length) return;
    if (slide === -1) before.current = cam;
    let index = (i + slides.length) % slides.length;
    follow("");
    point(false);
    mode("select");
    play(index);
    visit(slides[index]);
    open("");
  }
  function stop() {
    play(-1);
    setCam(before.current);
  }
  function emit(type: string, v: any, after?: () => void) {
    sock.timeout(6000).emit(type, v, (err: any, ok: boolean) => {
      if (!err && ok) after?.();
      else toast("Could not save. Check your room access and connection.");
    });
  }
  useEffect(() => {
    function ephemeral(type: string, update: any) {
      return (id: string, data: any) => {
        let key = type + id;
        clearTimeout(timers.current[key]);
        let put = (d: any) =>
          update((old: any) => {
            let next = { ...old };
            if (d) next[id] = d;
            else delete next[id];
            return next;
          });
        put(data);
        if (data)
          timers.current[key] = window.setTimeout(
            () => put(null),
            type === "ink" ? 3500 : 950,
          );
      };
    }
    let handlers: Record<string, (...args: any[]) => void> = {
      social: (d) => {
        chat(d.messages);
        history(d.versions);
        deck(d.slides);
        let last = d.messages.at(-1);
        if (
          prev.current !== undefined &&
          last &&
          prev.current !== last.id &&
          (!["Room chat", "Comments"].includes(state.current.panel) ||
            last.target !== state.current.target)
        )
          notify((n) => n + 1);
        prev.current = last?.id || "";
      },
      resetBoard: (arr) => {
        reset(arr);
        toast("Board version restored");
      },
      versions: history,
      ink: ephemeral("ink", draw),
      ray: ephemeral("ray", shine),
      view: (id, v) => {
        if (state.current.following === id) state.current.visit(v);
      },
      emoji: (d) => {
        let id = Math.random();
        effect((a) => [...a.slice(-7), { ...d, id }]);
        setTimeout(() => effect((a) => a.filter((v) => v.id !== id)), 2350);
      },
    };
    for (let [n, f] of Object.entries(handlers)) sock.on(n, f);
    return () => {
      for (let [n, f] of Object.entries(handlers)) sock.off(n, f);
      Object.values(timers.current).forEach(clearTimeout);
    };
  }, []);
  useEffect(() => {
    if (sock.connected && !following) sock.emit("view", frame);
  }, [cam, w, h, peers, following]);
  useEffect(() => {
    if (following) {
      if (!peers.some((p) => p.id === following)) follow("");
      else sock.emit("requestView", following);
    }
  }, [following, peers]);
  useEffect(() => {
    if (slide < 0) return;
    if (!slides[slide]) {
      stop();
      return;
    }
    visit(slides[slide]);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") stop();
      if (e.key === "ArrowLeft") present(slide - 1);
      if (e.key === "ArrowRight") present(slide + 1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [slide, w, h, slides]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages, panel, target]);
  function send() {
    if (!text.trim()) return;
    emit("message", { body: text, target }, () => write(""));
  }
  const comments = items.filter((x) => messages.some((m) => m.target === x.id));
  const current = items.find((i) => i.id === target);
  const reactions = (
    <div className="reactions">
      {["🔥", "👏", "❤️", "😂", "👍", "🎉", "💡", "🚀"].map((icon) => (
        <button
          key={icon}
          aria-label={icon}
          onClick={() => {
            sock.emit("react", icon);
            popup(false);
          }}
        >
          {icon}
        </button>
      ))}
    </div>
  );
  const toolbar = (
    <>
      <div className="collab">
        <Toolbar
          aria-label="Collaboration"
          items={[
            [
              {
                label: "Room chat",
                icon: <MessagesSquare />,
                onSelect: () => threadFor(""),
              },
              {
                label: "Reactions",
                icon: <SmilePlus />,
                onSelect: () => popup(!menu),
              },
              {
                label: "Laser pointer",
                icon: <LocateFixed />,
                pressed: laser,
                onSelect: () => {
                  point(!laser);
                  mode("select");
                },
              },
              {
                label: "Voice room",
                icon: voice.muted ? <MicOff /> : <Mic />,
                pressed: voice.active,
                onSelect: () => open("Voice room"),
              },
              {
                label: "Version history",
                icon: <History />,
                onSelect: () => {
                  confirm("");
                  open("Version history");
                },
              },
              {
                label: "Slides",
                icon: <Presentation />,
                onSelect: () => {
                  label("");
                  open("Slides");
                },
              },
            ],
          ]}
        />
        {unread > 0 && <i>{unread}</i>}
        {menu && <Glass className="reactmenu">{reactions}</Glass>}
      </div>
      {following && (
        <Glass className="tracking">
          <button onClick={() => follow("")}>
            Following {peers.find((p) => p.id === following)?.name}
            <X size={17} />
          </button>
        </Glass>
      )}
      {voice.active && (
        <Glass className="calling">
          <button onClick={() => open("Voice room")}>
            Voice · {voice.connected + 1}
          </button>
          <button
            aria-label={voice.muted ? "Unmute" : "Mute"}
            onClick={voice.toggle}
          >
            {voice.muted ? <MicOff /> : <Mic />}
          </button>
          <button aria-label="Leave voice" onClick={voice.leave}>
            <PhoneOff />
          </button>
        </Glass>
      )}
    </>
  );
  const overlays = (
    <>
      {Object.entries(inks).map(([id, d]) => (
        <svg key={id} className="inkLive">
          <g
            transform={
              "translate(" + cam.x + " " + cam.y + ") scale(" + cam.z + ")"
            }
          >
            <polyline
              points={d.points.join(" ")}
              stroke={d.color}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>
      ))}
      {Object.entries(rays).map(([id, p]) => (
        <div
          className="laser"
          key={id}
          style={{ left: cam.x + p.x * cam.z, top: cam.y + p.y * cam.z }}
        />
      ))}
      {comments.map((i) => (
        <button
          className="threadPin"
          key={i.id}
          aria-label={"Comments on " + i.kind}
          style={{
            left: cam.x + (i.x + i.w) * cam.z,
            top: cam.y + i.y * cam.z,
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => threadFor(i.id)}
        >
          <MessageCircle size={13} />
          {messages.filter((m) => m.target === i.id).length}
        </button>
      ))}
    </>
  );
  const floating = (
    <>
      {studio && (
        <Studio
          value={avatar}
          done={(a) => {
            wear(a);
            sock.auth = { ...sock.auth, avatar: a };
            sock.emit("portrait", a);
          }}
          close={() => custom(false)}
        />
      )}
      <div className="fx">
        {fx.map((f) => (
          <div key={f.id}>
            <Avatar value={f.avatar} size={26} />
            {f.name} <strong>{f.icon}</strong>
          </div>
        ))}
      </div>
      {slide >= 0 && slides[slide] && (
        <Glass className="showbar">
          <button
            aria-label="Previous slide"
            onClick={() => present(slide - 1)}
          >
            <ChevronLeft />
          </button>
          {slide + 1}/{slides.length} · {slides[slide].title}
          <button aria-label="Next slide" onClick={() => present(slide + 1)}>
            <ChevronRight />
          </button>
          <button aria-label="End presentation" onClick={stop}>
            <X />
          </button>
        </Glass>
      )}
    </>
  );
  const roster = peers.map((p) => (
    <div className="peer" key={p.id}>
      <Avatar value={p.avatar} />
      <span>
        {p.name}
        {p.id === sock.id ? " (you)" : ""}
      </span>
      {p.voice && <Mic size={16} />}
      {p.id !== sock.id && (
        <Button
          size="sm"
          onClick={() => {
            follow(following === p.id ? "" : p.id);
            open("");
          }}
        >
          {following === p.id ? "Unfollow" : "Follow"}
        </Button>
      )}
    </div>
  ));
  let body: React.ReactNode = null;
  if (panel === "Voice room")
    body = (
      <>
        <small>
          Only people who join voice can hear you. Leave to stop your microphone.
        </small>
        {voiceError && <small role="alert">{voiceError}</small>}
        {roster}
        {voice.blocked && (
          <Button onClick={voice.listen}>Play incoming audio</Button>
        )}
        {voice.active ? (
          <>
            <span>{voice.connected} connected peers</span>
            {!voice.connected && !voiceError && (
              <small>{peers.some(p => p.id !== sock.id && p.voice)
                ? "Connecting audio…"
                : "Waiting for someone else to join voice."}</small>
            )}
            <Button onClick={voice.toggle}>
              {voice.muted ? "Unmute microphone" : "Mute microphone"}
            </Button>
            <Button destructive onClick={voice.leave}>
              Leave voice
            </Button>
          </>
        ) : (
          <Button
            variant="filled"
            icon={<Mic />}
            loading={voice.waiting}
            onClick={() => {
              warn("");
              voice.join();
            }}
          >
            Join voice
          </Button>
        )}
      </>
    );
  if (panel === "Room chat" || panel === "Comments")
    body = (
      <>
        {target ? (
          <button onClick={() => threadFor("")}>
            ← Room chat ·{" "}
            {current?.text ||
              current?.name ||
              current?.kind ||
              "Deleted object"}
          </button>
        ) : (
          <>
            <div className="row">
              <Button onClick={() => open("People")} icon={<Users />}>
                People
              </Button>
              <Button onClick={() => open("Voice room")} icon={<Mic />}>
                Voice room
              </Button>
            </div>
            {selected && (
              <Button onClick={() => threadFor(selected)}>
                Comment on selection
              </Button>
            )}
            {comments.length > 0 && (
              <div className="threads">
                {comments.map((i) => (
                  <button
                    key={i.id}
                    onClick={() => {
                      visit({
                        x: i.x - i.w,
                        y: i.y - i.h,
                        w: i.w * 3,
                        h: i.h * 3,
                      });
                      threadFor(i.id);
                    }}
                  >
                    <MessageCircle size={15} />
                    {(i.text || i.name || i.kind).slice(0, 26)}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <div className="chatlog">
          {!messages.some((m) => m.target === target) && (
            <small>
              {target
                ? "Start a thread on this object."
                : "Send the first message."}
            </small>
          )}
          {messages
            .filter((m) => m.target === target)
            .map((m) => (
              <div key={m.id}>
                <Avatar value={m.avatar} />
                <section>
                  <b>{m.name}</b>{" "}
                  <small>
                    {new Date(m.time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </small>
                  <p>{m.body}</p>
                </section>
              </div>
            ))}
          <div ref={bottom} />
        </div>
        {!target && reactions}
        <div
          className="compose"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) send();
          }}
        >
          <Input
            aria-label="Message"
            placeholder={target ? "Add a comment…" : "Message the room…"}
            value={text}
            onValueChange={write}
            maxLength={500}
          />
          <Button
            variant="filled"
            aria-label="Send"
            icon={<Send />}
            disabled={!text.trim() || (!!target && !current)}
            onClick={send}
          />
        </div>
      </>
    );
  if (panel === "Version history")
    body = (
      <>
        {can && (
          <>
            <Input
              aria-label="Version name"
              value={title}
              onValueChange={label}
              placeholder="Version name"
              maxLength={55}
            />
            <Button
              variant="filled"
              onClick={() => emit("capture", title, () => label(""))}
            >
              Save version
            </Button>
          </>
        )}
        <small>
          Up to 12 snapshots. Restoring keeps current files and locked objects.
        </small>
        <div className="versionlist">
          {versions.map((v) => (
            <div key={v.id} className="row">
              <span>
                {v.label}
                <small>
                  {new Date(v.time).toLocaleString()} · {v.count} items
                </small>
              </span>
              {can && (
                <Button
                  size="sm"
                  onClick={() => {
                    if (restore === v.id)
                      emit("restore", v.id, () => {
                        confirm("");
                        open("");
                      });
                    else confirm(v.id);
                  }}
                >
                  {restore === v.id ? "Confirm restore" : "Restore"}
                </Button>
              )}
            </div>
          ))}
        </div>
      </>
    );
  if (panel === "Slides")
    body = (
      <>
        <small>
          Pan and zoom to frame a slide. Others can follow you from People while
          you present.
        </small>
        {can && (
          <>
            <Input
              aria-label="Slide title"
              placeholder="Slide title"
              maxLength={48}
              value={title}
              onValueChange={label}
            />
            <Button
              icon={<Plus />}
              onClick={() =>
                emit("slide", { ...frame, title }, () => label(""))
              }
            >
              Add current view
            </Button>
          </>
        )}
        <div className="versionlist">
          {slides.map((v, i) => (
            <div key={v.id} className="row">
              <button
                onClick={() => {
                  visit(v);
                  open("");
                }}
              >
                {i + 1}. {v.title}
              </button>
              {can && (
                <Button
                  aria-label="Delete slide"
                  icon={<Trash2 />}
                  size="sm"
                  onClick={() => emit("slide", { remove: v.id })}
                />
              )}
            </div>
          ))}
        </div>
        <Button
          disabled={!slides.length}
          variant="filled"
          icon={<Play />}
          onClick={() => present(0)}
        >
          Present
        </Button>
      </>
    );
  return {
    body,
    messages,
    avatar,
    toolbar,
    overlays,
    floating,
    roster,
    custom,
    studio,
    follow,
    laser,
    point,
    shine,
    slide,
    threadFor,
  };
}
