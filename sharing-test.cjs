const assert = require("node:assert/strict");
module.exports = async function (b, base) {
  let p = await b.newPage({ viewport: { width: 1300, height: 840 } }),
    v = await b.newPage({ viewport: { width: 390, height: 844 } });
  for (let t of [p, v]) {
    t.setDefaultTimeout(6000);
    t.on("pageerror", (e) => console.log(e.message));
  }
  let click = (t, name) =>
    t.getByRole("button", { name, exact: true }).first().click();
  await p.goto(base);
  await p.getByLabel("Your name").first().fill("Chirag");
  await click(p, "Create room");
  await p.getByLabel("Room name").fill("Studio assets");
  await p.getByLabel("Room password").fill("room-test-123");
  await click(p, "Create board");
  await click(p, "Share");
  assert.equal(await p.getByLabel("Link permission").inputValue(), "edit");
  await p.getByLabel("Link permission").selectOption("view");
  await click(p, "QR invite");
  await p.locator(".inviteQR svg").waitFor();
  let url = await p.getByLabel("Invitation link").inputValue();
  let key = url.split("#")[1];
  assert.equal(
    (await fetch(base + "api/preview", { headers: { "X-Flux": key } })).status,
    401,
  );
  await p.keyboard.press("Escape");
  await click(p, "Shared files");
  await click(p, "New file folder");
  await p.getByLabel("File folder name").fill("Source");
  await click(p, "Create folder");
  await p.waitForFunction(
    () =>
      document.querySelector('[aria-label="File folder"]').value === "Source",
  );
  await click(p, "Upload expiry");
  await p.getByLabel("Upload timer").selectOption("60");
  await click(p, "Upload expiry");
  const source = {
    name: "sample.ts",
    mimeType: "text/plain",
    buffer: Buffer.from('const hello: string = "<script>alert(42)</script>"'),
  };
  await p.locator("input[type=file]").setInputFiles([source, source]);
  await p.locator(".fileRow").nth(1).waitFor();
  await p.getByRole("button", { name: "Details sample.ts" }).first().click();
  await p.getByLabel("Change expiry").selectOption("1440");
  await p.locator(".fileRows").waitFor();
  await v.goto(url);
  let d = v.getByRole("dialog");
  await d.getByLabel("Your name").fill("Sam");
  await d.getByLabel("Room password").fill("incorrect");
  await click(v, "Enter room");
  await v.getByRole("alert").waitFor();
  await d.getByLabel("Room password").fill("room-test-123");
  await click(v, "Enter room");
  await click(v, "Shared files");
  await v.locator(".fileRow").nth(1).waitFor();
  assert.equal(
    await v.getByRole("button", { name: "Upload files" }).count(),
    0,
  );
  await v.locator(".filelink").first().click();
  await v.locator("code .hljs-keyword").waitFor();
  assert.equal(await v.locator("code").textContent(), source.buffer.toString());
  await v.keyboard.press("Escape");
  let [dl] = await Promise.all([
    p.waitForEvent("download"),
    click(p, "Download ZIP"),
  ]);
  let zip = require("fs").readFileSync(await dl.path());
  assert.equal(zip.readUInt32LE(), 0x04034b50);
  assert(
    zip.includes("Source/sample.ts") && zip.includes("Source/2-sample.ts"),
  );
  await p.locator("input[type=checkbox]").first().check();
  await p.getByText("ZIP selected (1)").waitFor();
  await p.locator("input[type=checkbox]").first().uncheck();
  await p.getByLabel("File folder", { exact: true }).selectOption("*");
  await click(p, "Upload expiry");
  await p.getByLabel("Upload timer").selectOption("60");
  await click(p, "Upload expiry");
  await p
    .locator("input[type=file]")
    .setInputFiles(["Creative brief.pdf", "drift.jpg"]);
  await p.locator(".fileRow").nth(3).waitFor();
  if (process.env.PREVIEW) {
    await p.waitForTimeout(400);
    await p.screenshot({ path: process.env.PREVIEW + "files.png" });
    await click(v, "Shared files");
    await v.locator(".fileRow").nth(3).waitFor();
    await v.waitForTimeout(400);
    await v.screenshot({ path: process.env.PREVIEW + "mobilefiles.png" });
  }
  await p.keyboard.press("Escape");
  await click(p, "Share");
  await click(p, "Manage password");
  await p.getByLabel("New password").fill("updated-pass-456");
  await click(p, "Save password");
  await v.getByLabel("Room link or code").waitFor();
  console.log(
    "PASS QR, password checks and change, viewer permissions, upload timers, folders, code highlighting, ZIP names and selection",
  );
  await p.close();
  await v.close();
};
