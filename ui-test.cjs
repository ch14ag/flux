const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto("http://127.0.0.1:" + (process.env.PORT || 4321) + "/");
    let click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    async function shot(name) {
      await p.waitForTimeout(450);
      if (process.env.PREVIEW)
        await p.screenshot({ path: process.env.PREVIEW + name + ".png" });
    }
    await shot("home");
    const menu = p.locator(".titleMenu nav button");
    for (const index of [1, 2, 3, 0]) {
      await menu.nth(index).hover();
      await p.mouse.move(800, 170);
      await p.waitForTimeout(300);
      assert.deepEqual(
        await menu.evaluateAll((items) =>
          items.map((item) => getComputedStyle(item, "::before").opacity),
        ),
        [0, 1, 2, 3].map((i) => (i === index ? "1" : "0")),
      );
    }
    await menu.first().focus();
    await p.keyboard.press("Tab");
    assert.equal(await menu.nth(1).getAttribute("data-highlighted"), "true");
    if (process.env.PREVIEW)
      await p.screenshot({
        path: process.env.PREVIEW + "detail.png",
        clip: { x: 940, y: 520, width: 320, height: 210 },
      });
    const frame = () =>
      p.locator(".breeze").evaluate((el) =>
        el
          .getContext("2d")
          .getImageData(1180, 570, 155, 110)
          .data.reduce((a, c, i) => a + c * (i + 1), 0),
      );
    const first = await frame();
    await p.waitForTimeout(320);
    assert.notEqual(first, await frame());
    await p.waitForFunction(() =>
      getComputedStyle(
        document.querySelector(".editface .portrait"),
      ).content.includes("data:image"),
    );
    await p.getByRole("button", { name: "Change wallpaper" }).click();
    await p.getByRole("radio", { name: "System" }).click();
    await p.keyboard.press("Escape");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".breeze").waitFor({ state: "hidden" });
    await click("Create room");
    await shot("create");
    await p.keyboard.press("Escape");
    await click("Change wallpaper");
    await shot("picker");
    await click("Woodland");
    await p.reload();
    await p.locator('[data-scene="Woodland"]').waitFor();
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await shot("woodland");
    for (const name of ["Harbor", "Rain café"]) {
      await click("Change wallpaper");
      await click(name);
      await p.locator(".sceneLayer img").evaluate((img) => img.decode());
      await shot(name.split(" ")[0]);
    }
    await click("My boards");
    await p.locator(".hero").waitFor({ state: "detached" });
    await click("Home");
    await p.locator(".hero").waitFor();
    await click("Change wallpaper");
    await click("Meadow");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    for (let [width, height] of [
      [375, 812],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await shot("home" + width);
      assert(
        await p
          .locator(".desk")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    }
    await p.getByLabel("Your name").first().fill("Chirag");
    await click("Cosmic Drift");
    await click("Create board");
    await p.locator(".image img").waitFor();
    await click("Background");
    await click("Harbor");
    await p.keyboard.press("Escape");
    await p.locator(".boardWind").waitFor();
    await click("Background");
    await click("Reset background");
    await p.keyboard.press("Escape");
    await shot("board");
    await click("Shared files");
    await shot("files");
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 375, height: 812 });
    await shot("mobileboard");
    await p.getByRole("link", { name: "Home" }).click();
    await click("List view");
    await shot("mobilelist");
    await p.reload();
    await p.locator(".cards.list").waitFor();
    await click("Grid view");
    await p.setViewportSize({ width: 1440, height: 900 });
    await click("Templates");
    await p.waitForTimeout(900);
    await shot("return");
    console.log("PASS wallpaper, grid/list persistence, screen sizes");
  } finally {
    await b.close();
  }
})();
