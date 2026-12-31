const { spawn } = require("node:child_process"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "flux-"));
const env = {
  ...process.env,
  PORT: "44321",
  HOST: "127.0.0.1",
  FLUX_DB: path.join(dir, "test.sqlite"),
  FLUX_LAN: "",
  SUPABASE_URL: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
};
let server;
async function start() {
  server = spawn(process.execPath, ["server.cjs"], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((res, rej) => {
    server.stdout.once("data", res);
    server.once("exit", () => rej(Error("server unavailable")));
  });
}
async function stop() {
  if (server.exitCode === null && !server.killed) {
    let end = new Promise((r) => server.once("exit", r));
    server.kill();
    await end;
  }
}
(async () => {
  try {
    await start();
    await new Promise((res, rej) =>
      spawn(process.execPath, ["test.cjs"], { env, stdio: "inherit" }).once(
        "exit",
        (code) => (code ? rej(Error("Browser checks failed")) : res()),
      ),
    );
    await stop();
    const db = new (require("node:sqlite").DatabaseSync)(env.FLUX_DB);
    const shared = JSON.parse(
      db
        .prepare(
          "select data from rooms where json_extract(data,'$.name')='Studio assets'",
        )
        .get().data,
    );
    assert.equal(
      shared.items.filter((x) => x.file && x.until > Date.now()).length,
      4,
    );
    shared.items.forEach((x) => (x.until = Date.now() - 1));
    db.prepare("update rooms set data=? where id=?").run(
      JSON.stringify(shared),
      shared.id,
    );
    let row = db
      .prepare("select * from rooms where json_extract(data,'$.expires')>0")
      .get();
    let room = JSON.parse(row.data);
    assert(room.expires > Date.now());
    room.expires = Date.now() - 1;
    db.prepare("update rooms set data=? where id=?").run(
      JSON.stringify(room),
      room.id,
    );
    await start();
    assert.equal(db.prepare("select count(*) as n from files").get().n, 0);
    assert.equal(
      JSON.parse(
        db.prepare("select data from rooms where id=?").get(shared.id).data,
      ).items.length,
      0,
    );
    console.log("PASS expired files purged while permanent room survives");
    assert.equal(
      db.prepare("select count(*) as n from rooms where id=?").get(room.id).n,
      0,
    );
    db.close();
    console.log("PASS expired room and file cleanup after restart");
  } finally {
    await stop();
    fs.rmSync(env.FLUX_DB, { force: true });
    fs.rmdirSync(dir);
  }
})();
