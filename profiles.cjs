const { randomBytes, createHash } = require("node:crypto");
const sharing = require("./sharing.cjs");
const lifetime = 180 * 86400000;
module.exports = function profiles({
  app,
  cloud,
  checked,
  db,
  access,
  secure,
}) {
  const cookie = secure ? "__Host-flux" : "fluxDevice";
  if (db)
    db.exec(
      "CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,data TEXT NOT NULL,expires INTEGER NOT NULL)",
    );
  const read = async (id) => {
    if (cloud)
      return (
        await checked(
          cloud
            .from("flux_profiles")
            .select("data")
            .eq("id", id)
            .gt("expires", Date.now())
            .maybeSingle(),
        )
      )?.data;
    const row = db
      .prepare("SELECT data FROM profiles WHERE id=? AND expires>?")
      .get(id, Date.now());
    return row && JSON.parse(row.data);
  };
  const save = async (id, data) => {
    const expires = Date.now() + lifetime;
    if (cloud)
      return checked(cloud.from("flux_profiles").upsert({ id, data, expires }));
    db.prepare("INSERT OR REPLACE INTO profiles VALUES(?,?,?)").run(
      id,
      JSON.stringify(data),
      expires,
    );
  };
  async function prune() {
    if (cloud)
      await checked(
        cloud.from("flux_profiles").delete().lt("expires", Date.now()),
      );
    else db.prepare("DELETE FROM profiles WHERE expires<?").run(Date.now());
  }
  setInterval(
    () => prune().catch(() => console.warn("Profile cleanup failed")),
    86400000,
  ).unref();
  const pending = new Map();
  app.post("/api/device", async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (req.get("X-Flux-Device") !== "1" || !req.is("application/json"))
      return res.sendStatus(400);
    const secret = (req.get("Cookie") || "")
      .split(/;\s*/)
      .find((c) => c.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    const { name, visit, remove } = req.body || {};
    const update = typeof name === "string" || visit || Array.isArray(remove);
    const known = /^[0-9a-f]{64}$/.test(secret || "");
    if (!known && !update) return res.json({});
    const token = known ? secret : randomBytes(32).toString("hex");
    const id = createHash("sha256").update(token).digest("hex");
    const job = (pending.get(id) || Promise.resolve())
      .catch(() => {})
      .then(async () => {
        const profile = (await read(id)) || { name: "", boards: [] };
        if (typeof name === "string") profile.name = name.trim().slice(0, 30);
        if (visit) {
          const a = access(visit);
          if (!sharing.allowed(a, req.get("X-Session")))
            return res.sendStatus(403);
          profile.boards = [
            { key: visit, time: Date.now() },
            ...profile.boards.filter((b) => b.key !== visit),
          ].slice(0, 100);
        }
        if (Array.isArray(remove))
          profile.boards = profile.boards.filter(
            (b) => !remove.includes(b.key),
          );
        const boards = [];
        for (const entry of profile.boards) {
          const a = access(entry.key);
          if (a)
            boards.push({
              ...entry,
              name: a.r.name,
              role: a.role,
              expires: a.r.expires,
            });
        }
        if (update) {
          profile.boards = boards.map(({ key, time }) => ({ key, time }));
          await save(id, profile);
          res.cookie(cookie, token, {
            httpOnly: true,
            sameSite: "lax",
            secure,
            path: "/",
            maxAge: lifetime,
          });
          return res.sendStatus(204);
        }
        res.json({ name: profile.name, boards });
      });
    pending.set(id, job);
    try {
      await job;
    } finally {
      if (pending.get(id) === job) pending.delete(id);
    }
  });
};
