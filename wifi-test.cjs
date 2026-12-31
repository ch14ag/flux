// Two loopback interfaces simulate the desktop and a second device without exposing Flux.
const { spawn } = require("node:child_process"),
  assert = require("node:assert/strict"),
  { io } = require("socket.io-client");
const lan = "http://127.0.0.2:44326";
const server = spawn(process.execPath, ["server.cjs"], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: "44326",
    FLUX_DB: ":memory:",
    SUPABASE_URL: "",
    SUPABASE_SERVICE_ROLE_KEY: "",
    FLUX_LAN: lan,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
(async () => {
  let sockets = [];
  try {
    await new Promise((res, rej) => {
      server.stdout.once("data", res);
      server.once("exit", () => rej(Error("Start failed")));
    });
    const origin = "http://127.0.0.1:44326";
    let { key } = await (
      await fetch(origin + "/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Private test",
          password: "private-test-pass",
        }),
      })
    ).json();
    function join(host, key, pass) {
      return new Promise((res, rej) => {
        let socket = io(host, {
          auth: { key, pass },
          timeout: 4000,
          reconnection: false,
        });
        sockets.push(socket);
        socket.on("connect_error", rej);
        socket.on("ready", res);
      });
    }
    const room = await join(origin, key);
    assert.equal(room.lan, lan);
    await assert.rejects(join(lan, room.view), /password/);
    let { pass } = await (
      await fetch(lan + "/api/join", {
        method: "POST",
        headers: { "X-Flux": room.view, "Content-Type": "application/json" },
        body: JSON.stringify({ password: "private-test-pass" }),
      })
    ).json();
    assert.equal((await join(lan, room.view, pass)).role, "viewer");
    assert.equal(
      (
        await fetch(lan + "/api/preview", {
          headers: { "X-Flux": room.edit, "X-Session": pass },
        })
      ).status,
      401,
    );
    console.log(
      "PASS dual listeners, socket password check, role-specific room access",
    );
  } finally {
    sockets.forEach((s) => s.close());
    server.kill();
  }
})();
