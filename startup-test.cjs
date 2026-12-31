const { spawn } = require("node:child_process");
const http = require("node:http");
const { once } = require("node:events");
const assert = require("node:assert/strict");
(async () => {
  let mode, hits;
  const key = "sb_secret_dummy_private_test";
  const mock = http.createServer((req, res) => {
    const rooms = req.url.startsWith("/rest/v1/flux_rooms?");
    const profiles = req.url.startsWith("/rest/v1/flux_profiles?");
    assert(rooms || profiles);
    assert.equal(req.headers.apikey, key);
    res.setHeader("Content-Type", "application/json");
    if (mode === "invalid" || (mode === "schema" && profiles)) {
      res.statusCode = mode === "invalid" ? 401 : 404;
      return res.end(
        JSON.stringify({
          message: "sensitive " + key,
          code: profiles ? "PGRST205" : "",
        }),
      );
    }
    if (mode === "retry" && hits++ === 0) {
      res.statusCode = 503;
      return res.end('{"message":"temporary"}');
    }
    if (profiles) {
      res.statusCode = 204;
      return res.end();
    }
    res.end("[]");
  });
  mock.listen(0, "127.0.0.1");
  await once(mock, "listening");
  try {
    for (const scenario of ["invalid", "schema", "retry"]) {
      mode = scenario;
      hits = 0;
      const child = spawn(process.execPath, ["server.cjs"], {
        env: {
          ...process.env,
          HOST: "127.0.0.1",
          PORT: "0",
          FLUX_HOSTED: "1",
          FLUX_LAN: "",
          SUPABASE_URL: "http://127.0.0.1:" + mock.address().port + "/rest/v1/",
          SUPABASE_SERVICE_ROLE_KEY: " " + key + " ",
        },
        timeout: 22000,
      });
      let log = "";
      child.stderr.on("data", (chunk) => (log += chunk));
      child.stdout.on("data", (chunk) => {
        log += chunk;
        if (log.includes("Flux ready")) child.kill();
      });
      const [code] = await once(child, "close");
      assert(!log.includes(key) && !log.includes("UnhandledPromiseRejection"));
      if (mode === "retry") {
        assert.match(log, /Flux ready/);
        assert(hits >= 3);
      } else {
        assert.equal(code, 1);
        assert.match(
          log,
          mode === "invalid"
            ? /loading flux_rooms .*401.*credentials/
            : /cleaning flux_profiles .*supabase.sql/,
        );
      }
      console.log("PASS", mode);
    }
  } finally {
    mock.close();
  }
})();
