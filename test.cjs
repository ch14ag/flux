const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const base = "http://127.0.0.1:" + (process.env.PORT || 4321) + "/";
(async () => {
  let b = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--mute-audio",
    ],
  });
  try {
    if (require("node:fs").existsSync("models/flux.gguf"))
      await require("./ai-test.cjs")(b, base);
    await require("./board-test.cjs")(b, base);
    await require("./sharing-test.cjs")(b, base);
    await require("./social-test.cjs")(b, base);
    await require("./workspace-test.cjs")(b, base);
    let p = await b.newPage({ viewport: { width: 1360, height: 810 } }),
      v = await b.newPage(),
      e = await b.newPage();
    for (let t of [p, v, e]) {
      t.setDefaultTimeout(4500);
      t.on("pageerror", (err) => console.log(err.message));
    }
    let click = (page, name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await p.goto(base);
    await p.waitForTimeout(500);
    if (process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW + "home.png" });
    await p.getByLabel("Your name").first().fill("Chirag");
    await click(p, "Cosmic Drift");
    await click(p, "Create board");
    await p.locator(".image img").waitFor();
    await p.waitForTimeout(650);
    if (process.env.PREVIEW) await p.screenshot({ path: process.env.PREVIEW });
    console.log(
      await p
        .locator(".brand")
        .evaluate((el) => [
          getComputedStyle(el).backgroundColor,
          getComputedStyle(el).backdropFilter.slice(0, 90),
          matchMedia("(prefers-reduced-transparency:reduce)").matches,
        ]),
    );
    await p.locator(".brand button").click();
    await click(p, "New board");
    await p.getByLabel("Board name").fill("Test run");
    await p.getByLabel("Temporary room").click();
    await click(p, "Create board");
    await p.getByText("Test run", { exact: true }).first().waitFor();
    await click(p, "Share");
    let link = p.getByLabel("Invitation link");
    assert.equal(await p.getByLabel("Link permission").inputValue(), "edit");
    let editor = await link.inputValue();
    await p.getByLabel("Link permission").selectOption("view");
    let view = await link.inputValue();
    assert.notEqual(editor, view);
    await p.keyboard.press("Escape");
    await v.goto(view);
    await e.goto(editor);
    for (let [t, user] of [
      [v, "Viewer"],
      [e, "Editor"],
    ]) {
      await t.getByRole("dialog").getByLabel("Your name").fill(user);
      await click(t, "Enter room");
    }
    await v.getByText("Viewing", { exact: true }).waitFor();
    await e.getByText("Live", { exact: true }).waitFor();
    await click(p, "Sticky note (N)");
    await p.mouse.click(490, 380);
    await p.getByLabel("Content", { exact: true }).fill("Hello Flux");
    await click(p, "Save");
    for (let t of [e, v]) await t.getByText("Hello Flux").waitFor();
    await e.mouse.move(300, 300);
    await p.locator(".cursor").first().waitFor();
    await click(e, "Draw (P)");
    await e.mouse.move(230, 120);
    await e.mouse.down();
    await e.mouse.move(400, 380, { steps: 12 });
    await e.mouse.up();
    await v.locator(".stroke").waitFor();
    await click(e, "Undo");
    await v.locator(".stroke").waitFor({ state: "detached" });
    await click(e, "Redo");
    await v.locator(".stroke").waitFor();
    await e
      .locator("input[type=file]")
      .setInputFiles(["Creative brief.pdf", "drift.jpg"]);
    await v.locator(".image img").waitFor();
    await click(v, "Shared files");
    await v.locator(".filelink").filter({ hasText: "Creative brief" }).click();
    await v.locator("iframe").waitFor();
    let [dl] = await Promise.all([
      v.waitForEvent("download"),
      click(v, "Download"),
    ]);
    assert.equal(dl.suggestedFilename(), "Creative brief.pdf");
    let r = await fetch(base + "api/files", {
      method: "POST",
      headers: { "X-Flux": view.split("#")[1] },
    });
    assert.equal(r.status, 403);
    await p.reload();
    await p.getByText("Hello Flux").waitFor();
    await p.locator(".image img").waitFor();
    await p.locator(".image img").first().click();
    await p.locator(".preview img").waitFor();
    await p.keyboard.press("Escape");
    await click(p, "Duplicate");
    await p.locator(".image img").nth(1).waitFor();
    await e.locator(".image img").nth(1).waitFor();
    await p.bringToFront();
    const bytes = await p.evaluate(async () => {
      let canvas = document.createElement("canvas"),
        ctx = canvas.getContext("2d"),
        stream = canvas.captureStream(0),
        rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" }),
        parts = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      let done = new Promise((resolve) => (rec.onstop = resolve));
      document.body.append(canvas);
      rec.start();
      for (let i = 1; i < 16; i++) {
        ctx.fillStyle = i % 2 ? "red" : "blue";
        ctx.fillRect(0, 0, 300, 150);
        stream.getVideoTracks()[0].requestFrame();
        await new Promise((r) => setTimeout(r, 80));
      }
      rec.stop();
      await done;
      return Array.from(new Uint8Array(await new Blob(parts).arrayBuffer()));
    });
    await p.locator("input[type=file]").setInputFiles({
      name: "test.webm",
      mimeType: "video/webm",
      buffer: Buffer.from(bytes),
    });
    await click(p, "Shared files");
    await p.locator(".filelink").filter({ hasText: "test.webm" }).click();
    console.log("Video bytes", bytes.length);
    await p.locator("video").evaluate((v) => v.play());
    await p.waitForFunction(
      () => document.querySelector("video")?.readyState >= 2,
      null,
      { timeout: 5000 },
    );
    console.log(
      "PASS temporary room, invites, viewer upload denied, cursors, sticky, draw, undo/redo, upload, PDF, video, download, reload",
    );
  } finally {
    await b.close();
  }
})();
