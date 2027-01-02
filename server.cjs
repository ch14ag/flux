const express = require("express"),
  app = express(),
  server = require("http").createServer(app);
const io = new (require("socket.io").Server)(server, {
  maxHttpBufferSize: 150000,
});
const { randomUUID: id, randomBytes } = require("crypto"),
  fs = require("fs"),
  multer = require("multer");
const token = () => randomBytes(26).toString("hex");
const sharing = require("./sharing.cjs");
const collab = require("./collab.cjs");
const voiceServers = require("./voice-servers.cjs");
const rooms = new Map(),
  env = process.env;
const startup = require("./startup.cjs");
const projectUrl = env.SUPABASE_URL?.trim().replace(
  /\/(rest|auth|storage)\/v1\/?$/,
  "",
);
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (serviceKey?.startsWith("sb_publishable_"))
  throw Error(
    "Flux startup: use a backend Supabase secret key, not a publishable key.",
  );
if (projectUrl && !/^https?:\/\/[^/?#@\s]+\/?$/i.test(projectUrl))
  throw Error(
    "Flux startup: SUPABASE_URL must be the project URL from Connect.",
  );
const cloud =
  projectUrl && serviceKey
    ? require("@supabase/supabase-js").createClient(projectUrl, serviceKey, {
        auth: { persistSession: false },
      })
    : null;
const hosted = env.FLUX_HOSTED === "1" || env.RENDER === "true";
if (hosted && !cloud) throw Error("Hosted Flux requires Supabase storage");
let db;
if (Boolean(projectUrl) !== Boolean(serviceKey))
  throw Error("Set both Supabase environment variables");
if (!cloud) {
  db = new (require("node:sqlite").DatabaseSync)(env.FLUX_DB || "flux.sqlite");
  db.exec(
    "CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,data TEXT);CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,data BLOB)",
  );
}
async function checked(q) {
  let { data, error } = await q;
  if (error) throw error;
  return data;
}
const bucket = cloud?.storage.from("flux");
async function save(r) {
  if (!cloud)
    return db
      .prepare("INSERT OR REPLACE INTO rooms VALUES(?,?)")
      .run(r.id, JSON.stringify(r));
  return checked(cloud.from("flux_rooms").upsert({ id: r.id, data: r }));
}
// Both file uploads and file copies run inside serial().
async function store(key, buf, room) {
  if (hosted) {
    let total = 0;
    for (const r of rooms.values()) {
      let bytes = 0;
      for (const item of r.items)
        if (item.file && !item.sample) bytes += item.size || 0;
      if (r === room && bytes + buf.length > 100 * 1024 ** 2)
        throw Error("Board storage full");
      total += bytes;
    }
    if (total + buf.length > 700 * 1024 ** 2)
      throw Error("Workspace storage full");
  }
  if (cloud) return checked(bucket.upload(key, buf));
  db.prepare("INSERT INTO files VALUES(?,?)").run(key, buf);
}
async function read(key) {
  if (cloud)
    return Buffer.from(
      await (await checked(bucket.download(key))).arrayBuffer(),
    );
  return Buffer.from(
    db.prepare("SELECT data FROM files WHERE id=?").get(key).data,
  );
}
async function remove(keys) {
  if (!keys.length) return;
  if (cloud) return checked(bucket.remove(keys));
  for (let k of keys) db.prepare("DELETE FROM files WHERE id=?").run(k);
}
let queue = Promise.resolve();
function serial(fn) {
  let p = queue.then(fn);
  queue = p.catch(console.error);
  return p;
}
const expired = (r) => r.expires && Date.now() >= r.expires;
function access(key) {
  if (typeof key !== "string" || key.length !== 52) return;
  for (let r of rooms.values())
    if (!expired(r)) {
      let role =
        r.owner === key
          ? "owner"
          : r.edit === key
            ? "editor"
            : r.view === key
              ? "viewer"
              : null;
      if (role) return { r, role };
    }
}
async function discard(r, event) {
  io.to(r.id).emit(event);
  io.in(r.id).disconnectSockets();
  await remove(r.items.filter((x) => x.file && !x.sample).map((x) => x.file));
  if (cloud) await checked(cloud.from("flux_rooms").delete().eq("id", r.id));
  else db.prepare("DELETE FROM rooms WHERE id=?").run(r.id);
  rooms.delete(r.id);
}
async function purge() {
  for (let r of rooms.values())
    if (expired(r)) {
      await discard(r, "expired");
    } else {
      for (const item of r.items.filter((x) => x.file && !sharing.alive(x))) {
        await change(r, item, true);
        if (!item.sample) await remove([item.file]);
      }
    }
}
function starter() {
  return [
    {
      kind: "title",
      x: -205,
      y: -278,
      w: 410,
      h: 86,
      text: "Cosmic Drift",
      color: "#f8f6ff",
    },
    { kind: "stars", x: 174, y: -270, w: 66, h: 64 },
    { kind: "underline", x: -147, y: -206, w: 293, h: 24 },
    {
      kind: "image",
      x: -243,
      y: -137,
      w: 486,
      h: 324,
      file: id(),
      sample: "drift.jpg",
      mime: "image/jpeg",
    },
    {
      kind: "note",
      x: -515,
      y: -173,
      w: 208,
      h: 184,
      color: "#ffdf83",
      angle: -6,
      text: "What if it felt like a dream?",
      tag: "Direction",
    },
    { kind: "arrow", x: -443, y: 45, w: 176, h: 90 },
    {
      kind: "note",
      x: 294,
      y: -113,
      w: 205,
      h: 182,
      color: "#c4afff",
      angle: 6,
      text: "Play with light & soft gradients",
      tag: "Explore",
    },
    { kind: "palette", x: -198, y: 222, w: 396, h: 56 },
    {
      kind: "file",
      x: 284,
      y: 125,
      w: 258,
      h: 82,
      file: id(),
      sample: "Creative brief.pdf",
      mime: "application/pdf",
    },
  ].map((x) => ({
    id: id(),
    ...x,
    ...(x.sample
      ? { name: x.sample, size: fs.statSync(x.sample).size, by: "Flux" }
      : {}),
  }));
}
app.use(express.static("public"), express.json({ limit: "40kb" }));
app.get("/healthz", (_, res) => res.sendStatus(200));

if (hosted) {
  // One server-wide budget for the free demo, including anonymous traffic.
  const limits = new Map();
  for (const [path, limit] of [
    ["/api/rooms", 30],
    ["/api/files", 20],
    ["/api/device", 600],
  ]) {
    app.post(path, (req, res, next) => {
      let bucket = limits.get(path);
      if (!bucket || bucket.until <= Date.now()) {
        bucket = { until: Date.now() + 60000, count: 0 };
        limits.set(path, bucket);
      }
      if (++bucket.count > limit)
        return res.set("Retry-After", "60").sendStatus(429);
      next();
    });
  }
}
require("./profiles.cjs")({ app, cloud, checked, db, access, secure: hosted });
app.post("/api/rooms", async (req, res) => {
  if (hosted && rooms.size >= 500)
    return res.status(503).send("Room limit reached");
  let { name, temporary, example } = req.body,
    r = {
      id: id(),
      name: String(name || "Untitled board").slice(0, 50),
      expires: temporary ? Date.now() + 86400000 : 0,
      guard: await sharing.protect(req.body.password),
      owner: token(),
      edit: token(),
      view: token(),
      items: example
        ? starter()
        : require("./templates.cjs")(req.body.template),
    };
  await save(r);
  rooms.set(r.id, r);
  res.json({ key: r.owner });
});
sharing.install({ app, io, access, save, serial, expired, change, read });
app.post("/api/board/:action", async (req, res) => {
  const {
    r,
    role,
    params: { action },
  } = req;
  if (role !== "owner") return res.sendStatus(403);
  if (!["end", "delete"].includes(action)) return res.sendStatus(400);
  await serial(async () => {
    if (expired(r)) return res.sendStatus(410);
    const links = [r.edit, r.view];
    if (action === "delete") {
      // Persist expiry first so cleanup can resume after a server interruption.
      await save({ ...r, expires: 1 });
      r.expires = 1;
      await discard(r, "deleted");
    } else {
      const patch = { edit: token(), view: token() };
      await save({ ...r, ...patch });
      Object.assign(r, patch);
      io.to(r.id).emit("ended");
      io.in(r.id).disconnectSockets();
    }
    res.json({ links, id: r.id });
  });
});
app.get("/api/preview", (req, res) =>
  res.json({
    name: req.r.name,
    items: req.r.items.map(({ x, y, w, h, color, kind, angle }) => ({
      x,
      y,
      w,
      h,
      color,
      kind,
      angle,
    })),
  }),
);
app.get("/api/files/:id", async (req, res) => {
  let x = req.r.items.find((x) => x.file === req.params.id);
  if (!x || !sharing.alive(x)) return res.sendStatus(404);
  res
    .set({
      "Content-Type": "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "attachment",
    })
    .send(x.sample ? fs.readFileSync(x.sample) : await read(x.file));
});
const coord = (v) => Math.min(1e6, Math.max(-1e6, Number(v) || 0));
async function change(r, x, del = false) {
  if (expired(r)) throw Error("Expired");
  let items = r.items.filter((i) => i.id !== x.id);
  if (!del) items.push(x);
  if (items.length > 800) throw Error("Full");
  let auto = !r.versions?.length || Date.now() - r.versions[0].time > 120000;
  let versions = auto ? collab.snapshot(r, "Automatic save") : r.versions;
  await save({ ...r, items, versions });
  r.versions = versions;
  if (auto) io.to(r.id).emit("versions", collab.history(r));
  r.items = items;
  io.to(r.id).emit("update", x, del);
}
app.post(
  "/api/files",
  (req, res, next) => (req.role === "viewer" ? res.sendStatus(403) : next()),
  multer({
    limits: { fileSize: 25 * 1024 * 1024, files: 1, fields: 6, fieldSize: 256 },
  }).single("file"),
  async (req, res) => {
    let f = req.file;
    if (!f) return res.sendStatus(400);
    let mime =
      /^(image\/(jpeg|png|webp|gif)|application\/pdf|video\/(webm|mp4|ogg))$/.test(
        f.mimetype,
      )
        ? f.mimetype
        : "application/octet-stream";
    let image = mime.startsWith("image");
    let x = {
      id: id(),
      folder: req.r.folders?.includes(req.body.folder) ? req.body.folder : "",
      until: sharing.expiry(req.body.minutes || 0, req.r),
      created: Date.now(),
      file: id(),
      kind: image ? "image" : "file",
      x: coord(req.body.x),
      y: coord(req.body.y),
      w: image ? 360 : 270,
      h: image ? 240 : 82,
      name: Buffer.from(f.originalname, "latin1").toString().slice(0, 140),
      size: f.size,
      mime,
      by: String(req.body.by || "Guest").slice(0, 30),
    };
    await serial(async () => {
      if (!sharing.allowed(req, req.get("X-Session")))
        throw Error("Access changed");
      await store(x.file, f.buffer, req.r);
      try {
        await change(req.r, x);
      } catch (e) {
        await remove([x.file]);
        throw e;
      }
    });
    res.json(x);
  },
);
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(400).send("Request failed");
});
const name = (v) =>
  String(v || "Guest")
    .trim()
    .slice(0, 30) || "Guest";
io.use((s, next) => {
  let a = access(s.handshake.auth.key);
  if (a && !sharing.allowed(a, s.handshake.auth.pass))
    return next(Error("Room password required"));
  if (!a) return next(Error("Invalid or expired link"));
  s.data = {
    ...a,
    avatar: collab.cleanAvatar(s.handshake.auth.avatar),
    name: name(s.handshake.auth.name),
  };
  next();
});
io.on("connection", (s) => {
  let { r, role } = s.data;
  s.join(r.id);
  s.on("voice-config", (reply) => {
    if (typeof reply === "function" && !expired(r))
      reply(voiceServers(process.env, s.id));
  });
  s.emit("ready", {
    id: r.id,
    name: r.name,
    role,
    expires: r.expires,
    protected: !!r.guard,
    folders: r.folders || [],
    lan: process.env.FLUX_LAN || "",
    items: r.items.filter(sharing.alive),
    ...(role === "owner" ? { edit: r.edit, view: r.view } : {}),
  });
  function people() {
    io.to(r.id).emit(
      "people",
      [...(io.sockets.adapter.rooms.get(r.id) || [])].map((key) => ({
        id: key,
        name: io.sockets.sockets.get(key).data.name,
        avatar: io.sockets.sockets.get(key).data.avatar,
        voice: !!io.sockets.sockets.get(key).data.voice,
      })),
    );
  }
  collab.attach({ s, io, r, role, people, expired, serial, save, coord });
  people();
  s.on("disconnect", people);
  s.on("name", (v) => {
    s.data.name = name(v);
    people();
  });
  s.on("cursor", (p) => {
    if (!expired(r))
      s.to(r.id).volatile.emit("cursor", {
        id: s.id,
        x: coord(p?.x),
        y: coord(p?.y),
      });
  });
  s.on("change", (v, ack) => {
    if (typeof ack !== "function") return;
    if (role === "viewer" || !v || typeof v.id !== "string" || v.id.length > 64)
      return ack(false);
    serial(async () => {
      if (!s.connected) throw Error("Session closed");
      let prev = r.items.find((x) => x.id === v.id);
      if (prev?.locked) {
        if (v.locked === false && !v.del)
          return change(r, { ...prev, locked: false });
        throw Error("Unlock first");
      }
      if (v.del) {
        if (!prev) return;
        await change(r, prev, true);
        if (prev.file && !prev.sample) await remove([prev.file]);
        return;
      }
      if (!prev && typeof v.file === "string" && v.file) {
        const source = r.items.find((i) => i.file === v.file);
        if (!source || !sharing.alive(source) || source.locked || expired(r))
          throw Error("Unavailable");
        let copy = {
          ...source,
          id: v.id,
          file: id(),
          group: typeof v.group === "string" ? v.group.slice(0, 64) : "",
          x: coord(v.x),
          y: coord(v.y),
        };
        if (!copy.sample) await store(copy.file, await read(source.file), r);
        try {
          await change(r, copy);
        } catch (e) {
          if (!copy.sample) await remove([copy.file]);
          throw e;
        }
        return;
      }
      let kind = prev?.kind || v.kind;
      if (
        !prev &&
        ![
          "note",
          "text",
          "stroke",
          "rect",
          "ellipse",
          "title",
          "arrow",
          "stars",
          "palette",
          "underline",
        ].includes(kind)
      )
        throw Error("Invalid tool");
      let x = { ...prev, id: v.id, kind, x: coord(v.x), y: coord(v.y) };
      x.locked = !!v.locked;
      x.group = typeof v.group === "string" ? v.group.slice(0, 64) : "";
      x.weight = Math.max(1, Math.min(16, coord(v.weight) || 4));
      x.font = Math.max(
        12,
        Math.min(128, coord(v.font) || (kind === "title" ? 76 : 29)),
      );
      {
        if (Number.isFinite(v.angle)) x.angle = v.angle;
        if (typeof v.tag === "string") x.tag = v.tag.slice(0, 18);
        x.w = Math.max(1, Math.min(5000, coord(v.w)));
        x.h = Math.max(1, Math.min(5000, coord(v.h)));
        if (kind === "stroke") {
          if (!Array.isArray(v.points) || v.points.length > 6000)
            throw Error("Invalid stroke");
          x.points = v.points.map(coord);
        }
      }
      if (["title", "text", "note"].includes(kind))
        x.text = String(v.text || "").slice(0, 500);
      if (/^#[a-f0-9]{6}$/i.test(v.color)) x.color = v.color;
      await change(r, x);
    }).then(
      () => ack(true),
      () => ack(false),
    );
  });
});
(async () => {
  let rows = [];
  if (cloud) {
    for (let start = 0; ; start += 500) {
      const page = await startup.query("loading flux_rooms", () =>
        cloud
          .from("flux_rooms")
          .select("data")
          .order("id")
          .range(start, start + 499),
      );
      rows.push(...page);
      if (page.length < 500) break;
    }
  } else rows = db.prepare("SELECT data FROM rooms").all();
  for (let row of rows) {
    let r = cloud ? row.data : JSON.parse(row.data);
    rooms.set(r.id, r);
  }
  if (cloud)
    await startup.query("cleaning flux_profiles", () =>
      cloud.from("flux_profiles").delete().lt("expires", Date.now()),
    );
  await purge();
  setInterval(() => serial(purge).catch(() => {}), 5000);
  server.listen(env.PORT || 4321, env.HOST || "127.0.0.1", () => {
    if (env.FLUX_LAN) {
      const lan = require("node:http").createServer(app);
      io.attach(lan, { maxHttpBufferSize: 150000 });
      lan.listen(env.PORT || 4321, new URL(env.FLUX_LAN).hostname);
    }
    console.log("Flux ready");
  });
})().catch((error) => {
  console.error(
    error?.message?.startsWith("Flux startup:")
      ? error.message
      : "Flux startup failed during initialization. " + startup.describe(error),
  );
  process.exit(1);
});
