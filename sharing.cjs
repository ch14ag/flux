const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
const { Readable } = require("node:stream");
const { ZipFile } = require("yazl");
const attempts = new Map();
const salt = () => randomBytes(24).toString("hex");
async function protect(password) {
  if (!password) return null;
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    throw Error("Use 8–128 characters");
  let s = salt();
  return {
    salt: s,
    hash: (await derive(password, s, 64)).toString("hex"),
    viewer: salt(),
    editor: salt(),
  };
}
function allowed(a, pass) {
  return (
    !!a &&
    (!a.get || accessKey(a) === a.get("X-Flux")) &&
    (!a.r.guard || a.role === "owner" || a.r.guard[a.role] === pass)
  );
}
function accessKey({ r, role }) {
  return role === "owner" ? r.owner : role === "editor" ? r.edit : r.view;
}
function alive(i) {
  return !i.until || i.until > Date.now();
}
const clean = (s) =>
  String(s || "")
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, "_")
    .replace(/^[. ]+|[. ]+$/g, "")
    .trim();
function expiry(minutes, r) {
  if (![0, 1, 15, 60, 1440, 10080, 43200].includes(+minutes))
    throw Error("Invalid expiry");
  return minutes > 0
    ? Math.min(Date.now() + minutes * 60000, r.expires || Infinity)
    : 0;
}
function install({ app, io, access, save, serial, expired, change, read }) {
  app.post("/api/join", async (req, res) => {
    let a = access(req.get("X-Flux"));
    if (!a) return res.sendStatus(403);
    res.set("Cache-Control", "no-store");
    if (allowed(a, req.get("X-Session"))) return res.json({ ok: true });
    const guard = a.r.guard,
      ip = req.ip;
    let hit = attempts.get(ip);
    if (!hit || hit.time < Date.now()) {
      hit = { time: Date.now() + 60000, count: 0 };
      attempts.set(ip, hit);
    }
    if (!req.body?.password) return res.sendStatus(401);
    if (++hit.count > 10) return res.sendStatus(429);
    const password = req.body.password;
    if (
      typeof password !== "string" ||
      password.length > 128 ||
      !timingSafeEqual(
        await derive(password, guard.salt, 64),
        Buffer.from(guard.hash, "hex"),
      ) ||
      guard !== a.r.guard
    )
      return res.sendStatus(401);
    res.json({ pass: guard[a.role] });
  });
  app.use("/api", (req, res, next) => {
    let a = access(req.get("X-Flux"));
    if (!allowed(a, req.get("X-Session"))) return res.sendStatus(a ? 401 : 403);
    Object.assign(req, a);
    res.set("Cache-Control", "no-store");
    next();
  });
  app.post("/api/password", async (req, res) => {
    if (req.role !== "owner") return res.sendStatus(403);
    if (typeof req.body?.password !== "string") return res.sendStatus(400);
    let guard = await protect(req.body.password),
      r = req.r;
    await serial(async () => {
      if (expired(r)) throw Error("Expired");
      await save({ ...r, guard });
      r.guard = guard;
      for (let s of io.sockets.sockets.values())
        if (s.data.r === r && s.data.role !== "owner" && guard) {
          s.emit("rejoin");
          s.disconnect(true);
        }
      io.to(r.id).emit("guard", !!guard);
    });
    res.json({ protected: !!guard });
  });
  app.post("/api/folders", async (req, res) => {
    if (req.role === "viewer") return res.sendStatus(403);
    let name = clean(req.body?.name).slice(0, 48),
      r = req.r;
    if (!name) return res.sendStatus(400);
    await serial(async () => {
      if (expired(r) || !allowed(req, req.get("X-Session")))
        throw Error("Expired");
      let folders = [...new Set([...(r.folders || []), name])];
      if (folders.length > 80) throw Error("Too many folders");
      await save({ ...r, folders });
      r.folders = folders;
      io.to(r.id).emit("folders", folders);
    });
    res.json({ name });
  });
  app.patch("/api/files/:id", async (req, res) => {
    if (req.role === "viewer") return res.sendStatus(403);
    await serial(async () => {
      let r = req.r,
        x = r.items.find((x) => x.file === req.params.id);
      if (!allowed(req, req.get("X-Session")) || !x || !alive(x) || x.locked)
        return res.sendStatus(409);
      let next = { ...x };
      if (req.body.folder !== undefined) {
        if (req.body.folder !== "" && !r.folders?.includes(req.body.folder))
          return res.sendStatus(400);
        next.folder = req.body.folder;
      }
      if (req.body.minutes !== undefined)
        next.until = expiry(req.body.minutes, r);
      await change(r, next);
      res.json(next);
    });
  });
  app.post("/api/archive", async (req, res) => {
    let r = req.r,
      ids = req.body?.ids;
    if (!Array.isArray(ids) || !ids.length) return res.sendStatus(400);
    let files = r.items.filter(
      (i) => i.file && ids.includes(i.file) && alive(i),
    );
    if (files.length !== ids.length) return res.sendStatus(404);
    let zip = new ZipFile(),
      used = new Set();
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="Flux-files.zip"',
    });
    zip.on("error", () => res.destroy());
    zip.outputStream.on("error", () => res.destroy());
    zip.outputStream.pipe(res);
    for (let x of files) {
      let folder = clean(x.folder),
        base = clean(x.name) || "file",
        name = base,
        n = 1;
      while (used.has((folder + "/" + name).toLowerCase()))
        name = ++n + "-" + base;
      used.add((folder + "/" + name).toLowerCase());
      zip.addReadStreamLazy((folder ? folder + "/" : "") + name, (cb) => {
        let i = r.items.find((f) => f.file === x.file);
        if (
          !i ||
          !alive(i) ||
          expired(r) ||
          !allowed(req, req.get("X-Session"))
        )
          return cb(Error("Unavailable"));
        if (i.sample) return cb(null, require("fs").createReadStream(i.sample));
        read(i.file).then((data) => cb(null, Readable.from([data])), cb);
      });
    }
    zip.end();
  });
}
module.exports = { protect, install, allowed, alive, expiry };
