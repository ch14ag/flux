const { chromium } = require("playwright-core");
(async () => {
  if (!process.env.PORT) throw Error("Run against a test server");
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage(),
    g = await b.newPage();
  const click = (t, name) =>
    t.getByRole("button", { name, exact: true }).first().click();
  try {
    await p.goto("http://127.0.0.1:" + process.env.PORT + "/");
    await p.getByLabel("Your name").first().fill("Host");
    await click(p, "Create room");
    await click(p, "Create board");
    await click(p, "Share");
    await p.getByLabel("Link permission").selectOption("view");
    await g.goto(await p.getByLabel("Invitation link").inputValue());
    await g.getByRole("dialog").getByLabel("Your name").fill("Reader");
    await click(g, "Enter room");
    await p.keyboard.press("Escape");
    await p
      .locator("input[type=file]")
      .setInputFiles(["Creative brief.pdf", "drift.jpg"]);
    await g.locator(".image img").waitFor();
    for (let i = 0; i < 4; i++) {
      await click(g, "Shared files");
      await g
        .locator(".filelink")
        .filter({ hasText: "Creative brief" })
        .click();
      const t = Date.now();
      await g.locator("iframe").waitFor({ timeout: 6500 });
      console.log("Reader preview in", Date.now() - t, "ms");
      await g.keyboard.press("Escape");
      await g.locator("iframe").waitFor({ state: "detached" });
    }
  } catch (e) {
    console.log((await g.locator("body").innerText()).slice(-210));
    throw e;
  } finally {
    await b.close();
  }
})();
