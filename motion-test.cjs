const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1280, 375]) {
      const p = await b.newPage({
        viewport: { width, height: 830 },
        reducedMotion: "reduce",
        hasTouch: width < 500,
      });
      p.setDefaultTimeout(6000);
      await p.goto(
        process.env.FLUX_TEST_URL ||
          "http://127.0.0.1:" + (process.env.PORT || 4321) + "/",
        { timeout: 90000 },
      );
      const open = () =>
        p.getByRole("button", { name: "Change wallpaper" }).click();
      await open();
      const panel = p.locator(".motionSetting");
      const check = async (label, playing) => {
        await p.waitForTimeout(550);
        const metrics = await panel.evaluate((el) => {
          const track = el
            .querySelector(".lg-segmented")
            .getBoundingClientRect();
          const box = (e) => {
            const r = e.getBoundingClientRect();
            return [
              Math.round(r.x + r.width / 2 - track.x),
              Math.round(r.width),
            ];
          };
          return {
            track: Math.round(track.width),
            options: [...el.querySelectorAll('[role="radio"]')].map(box),
            thumb: box(el.querySelector(".lg-segmented-thumb")),
            selected: el.querySelector("[aria-checked=true]")?.textContent,
            status: el.querySelector("small").textContent,
          };
        });
        console.log(width, label, JSON.stringify(metrics));
        assert.equal(metrics.selected, label);
        assert.equal(metrics.status, playing ? "Playing" : "Paused");
        assert.equal(await p.locator(".breeze").isVisible(), playing);
        assert.equal(metrics.options.length, 3);
        for (const [, w] of metrics.options)
          assert(Math.abs(w - metrics.track / 3) < 2);
        assert(
          Math.abs(
            metrics.options[["System", "On", "Off"].indexOf(label)][0] -
              metrics.thumb[0],
          ) < 2,
        );
      };
      await check("On", true);
      for (const label of ["Off", "On", "System"]) {
        const radio = p.getByRole("radio", { name: label, exact: true });
        if (width < 500) await radio.tap();
        else await radio.click();
        await check(label, label === "On");
      }
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await check("System", true);
      await p.getByRole("radio", { name: "System" }).focus();
      await p.keyboard.press("ArrowRight");
      await check("On", true);
      await p.getByRole("radio", { name: "Off" }).click();
      await p.reload();
      await open();
      await check("Off", false);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
