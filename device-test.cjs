const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawn } = require("node:child_process");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "flux-device-"),
  );
  const env = {
    ...process.env,
    PORT: "44327",
    HOST: "127.0.0.1",
    FLUX_DB: path.join(dir, "test.sqlite"),
    SUPABASE_URL: "",
    SUPABASE_SERVICE_ROLE_KEY: "",
    FLUX_HOSTED: "",
    RENDER: "",
    FLUX_LAN: "",
  };
  const base = "http://127.0.0.1:44327/";
  let server;
  async function start() {
    server = spawn(process.execPath, ["server.cjs"], {
      env,
      stdio: ["ignore", "pipe", "inherit"],
    });
    await new Promise((res, rej) => {
      server.stdout.once("data", res);
      server.once("exit", () => rej(Error("start failed")));
    });
  }
  async function stop() {
    if (server && server.exitCode === null && !server.killed) {
      const closed = new Promise((r) => server.once("exit", r));
      server.kill();
      await closed;
    }
  }
  try {
    await start();
    const p = await b.newPage();
    p.setDefaultTimeout(9000);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await p.goto(base);
    await p.getByLabel("Your name").first().fill("Returning artist");
    await click("Brainstorm");
    const saved = p.waitForResponse(
      (r) =>
        r.url().endsWith("/api/device") &&
        r.request().postDataJSON()?.visit &&
        r.status() === 204,
    );
    await click("Create board");
    await p.locator(".note").first().waitFor();
    await saved;
    const cookies = await p.context().cookies();
    assert(
      cookies.some(
        (c) => c.name === "fluxDevice" && c.httpOnly && c.sameSite === "Lax",
      ),
    );
    await p.context().close();
    await stop();
    await start();
    const visitor = await b.newPage();
    await visitor.goto(base);
    assert.equal(
      await visitor.getByLabel("Your name").first().inputValue(),
      "",
    );
    assert.equal(
      await visitor.evaluate(() => localStorage.fluxRooms),
      undefined,
    );
    await visitor.context().addCookies(cookies);
    await visitor.reload();
    assert.equal(
      await visitor.getByLabel("Your name").first().inputValue(),
      "Returning artist",
    );
    await visitor
      .getByRole("button", { name: "Open Brainstorm", exact: true })
      .first()
      .click({ timeout: 8000 });
    await visitor.locator(".note").first().waitFor({ timeout: 8000 });
    console.log(
      "PASS isolated visitor, cookie-only recovery and editable board after restart",
    );
    await require("./board-test.cjs")(b, base);
  } finally {
    await b.close();
    await stop();
    fs.rmSync(env.FLUX_DB, { force: true });
    fs.rmdirSync(dir);
  }
})();
