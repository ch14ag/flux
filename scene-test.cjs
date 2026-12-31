const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 1300, height: 901 },
      reducedMotion: "no-preference",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:" + (process.env.PORT || 4321) + "/");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    for (const [name, areas, [x, y, width, height]] of [
      ["Meadow", [[1180, 610, 118, 65]], [875, 530, 260, 150]],
      [
        "Harbor",
        [
          [1000, 45, 520, 200],
          [816, 420, 150, 45],
        ],
        [530, 50, 665, 445],
      ],
      ["Rain café", [[1010, 270, 33, 180]], [698, 200, 525, 390]],
      ["Orbit", [[730, 45, 540, 400]], [555, 40, 550, 385]],
    ]) {
      if (name !== "Meadow") {
        await click("Change wallpaper");
        await click(name);
      }
      await p.waitForTimeout(850);
      const read = () =>
        p.locator(".breeze").evaluate(
          (el, areas) =>
            areas.map((a) =>
              el
                .getContext("2d")
                .getImageData(...a)
                .data.reduce((s, v, i) => s + v * (i + 1), 0),
            ),
          areas,
        );
      const a = await read();
      if (process.env.PREVIEW)
        await p.screenshot({
          clip: { x, y, width, height },
          path: process.env.PREVIEW + name.split(" ")[0] + ".png",
        });
      await p.waitForTimeout(460);
      const c = await read();
      assert(
        a.every((v, i) => v !== c[i]),
        name,
      );
      console.log(name, "moving");
    }
    await p.getByRole("button", { name: "Change wallpaper" }).click();
    await p.getByRole("radio", { name: "System" }).click();
    await p.keyboard.press("Escape");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".breeze").waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
