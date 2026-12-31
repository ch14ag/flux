const assert = require("node:assert/strict");
module.exports = async function workspace(b, base) {
  let p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(4500);
  let click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(base);
  await p.getByLabel("Your name").first().fill("Sam");
  if (process.env.PREVIEW)
    await p.screenshot({ path: process.env.PREVIEW + "mobile.png" });
  await click("Join room");
  await p.getByLabel("Room link or code").fill("bad token");
  await click("Enter room");
  await p.getByRole("alert").waitFor();
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1376, height: 860 });
  await click("Brainstorm");
  await click("Create board");
  await p.locator(".note").first().waitFor();
  assert.equal(await p.locator(".note").count(), 6);
  await click("Background");
  await p.getByLabel("Background style").selectOption("Grid");
  await p.keyboard.press("Escape");
  await click("Minimap");
  await p.locator(".mini").waitFor();
  await p.keyboard.press("Control+k");
  await p.getByLabel("Find command").fill("fit");
  await p.getByLabel("Find command").press("Enter");
  await p.getByText("A new way to start").click();
  await click("Enlarge");
  await click("Rotate");
  await click("Duplicate");
  await p.waitForFunction(
    () => document.querySelectorAll(".note").length === 7,
  );
  await click("Lock");
  await p.waitForTimeout(350);
  await p.reload();
  await p.locator(".note").first().waitFor();
  assert.equal(await p.locator(".note").count(), 7);
  assert.match(
    await p.locator(".board").evaluate((e) => e.style.backgroundImage),
    /linear-gradient/,
  );
  assert.equal(await p.locator(".mini").count(), 1);
  await p.locator(".note").last().click();
  await click("Unlock");
  await p.getByText("Ask a friend").click();
  await p.getByText("Test the idea").click({ modifiers: ["Shift"] });
  await click("Group");
  await click("Undo");
  await p.getByText("Ask a friend").click();
  assert.equal(await p.locator(".chosen").count(), 1);
  await click("Redo");
  await p.waitForTimeout(400);
  await p.reload();
  await p.getByText("Ask a friend").click();
  await click("Ungroup");
  await p.getByRole("link", { name: "Home" }).click();
  await click("Favourite Brainstorm");
  await click("Favourites");
  await click("New folder");
  await p.getByLabel("Folder name").fill("Study");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Add folder" })
    .click();
  await click("Move to folder");
  await p.getByRole("dialog").getByText("Study").click();
  await click("Study");
  await p.reload();
  await click("Study");
  await click("Open Brainstorm");
  await p.locator(".note").first().waitFor();
  for (let template of ["Kanban", "Wireframe", "Mind map"]) {
    await p.getByRole("link", { name: "Home" }).click();
    await click(template);
    await click("Create board");
    await p.locator(".object").first().waitFor();
    assert.ok((await p.locator(".object").count()) > 6);
  }
  console.log(
    "PASS mobile join validation, grid, minimap, commands, templates, resize/rotate, duplicate, lock/unlock, group/ungroup, favourites, folders and reload",
  );
  await p.close();
};
