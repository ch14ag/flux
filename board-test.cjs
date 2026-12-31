const assert = require("node:assert/strict");
module.exports = async (b, base) => {
  const p = await b.newPage(),
    g = await b.newPage();
  for (const t of [p, g]) t.setDefaultTimeout(7000);
  const click = (name, t = p) =>
    t.getByRole("button", { name, exact: true }).first().click();
  try {
    await p.goto(base);
    await p.getByLabel("Your name").first().fill("Test owner");
    await click("Brainstorm");
    await click("Create board");
    await p.locator(".note").first().waitFor();
    const owner = await p.evaluate(() => localStorage.fluxLast);
    async function invite() {
      await click("Share");
      const url = await p.getByLabel("Invitation link").inputValue();
      await p.keyboard.press("Escape");
      return url;
    }
    const url = await invite(),
      guest = url.split("#")[1];
    for (const action of ["end", "delete"])
      assert.equal(
        (
          await fetch(base + "api/board/" + action, {
            method: "POST",
            headers: { "X-Flux": guest },
          })
        ).status,
        403,
      );
    await g.goto(url);
    await g.getByRole("dialog").getByLabel("Your name").fill("Visitor");
    await click("Enter room", g);
    await g.locator(".note").first().waitFor();
    await p.locator(".brand button").click();
    await click("End board");
    await click("End for everyone");
    await g.getByText(/owner ended/).waitFor();
    const status = async (key) =>
      (await fetch(base + "api/preview", { headers: { "X-Flux": key } }))
        .status;
    assert.equal(await status(guest), 403);
    await click("Open Brainstorm");
    await p.locator(".note").first().waitFor();
    assert.notEqual(await invite(), url);
    await p.getByRole("link", { name: "Home" }).click();
    await click("Delete board Brainstorm");
    await click("Cancel");
    assert.equal(await status(owner), 200);
    await click("Delete board Brainstorm");
    await click("Delete permanently");
    await p.locator(".cards article").waitFor({ state: "detached" });
    assert.equal(await status(owner), 403);
    assert.equal(await p.evaluate(() => localStorage.fluxLast), undefined);
    console.log(
      "PASS owner-only actions, guest disconnect, revoked invites, reopen, cancel and delete",
    );
  } finally {
    await p.close();
    await g.close();
  }
};
