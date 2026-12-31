const assert = require("node:assert/strict");
module.exports = async function (b, base) {
  let p = await b.newPage({ viewport: { width: 1360, height: 840 } });
  p.setDefaultTimeout(16000);
  p.on("pageerror", (e) => console.log(e.message));
  let click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click(),
    tool = (name) => p.locator(".aiOption").filter({ hasText: name }).click();
  async function result() {
    let a = p.locator(".assistant .answer");
    await a
      .or(p.locator(".assistant [role=alert]"))
      .first()
      .waitFor({ timeout: 60000 });
    assert(await a.count());
    console.log((await a.inputValue()).slice(0, 160));
  }
  try {
    await p.goto(base);
    await p.getByLabel("Your name").first().fill("Chirag");
    await click("Cosmic Drift");
    await click("Create board");
    await p.locator(".image img").waitFor();
    await click("Flux AI");
    await p.waitForTimeout(550);
    if (process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW + "studio.png" });
    await tool("Flowchart");
    await p
      .getByLabel("Prompt")
      .fill("Create a process for launching a website");
    await click("Generate flowchart");
    await result();
    await click("Add to board");
    await p.locator(".stroke").first().waitFor();
    await p.keyboard.press("Control+z");
    await p.locator(".stroke").first().waitFor({ state: "detached" });
    await click("Flux AI");
    await tool("Summarize");
    await click("Generate summary");
    await result();
    await click("All AI tools");
    await tool("Ask PDF");
    await p.getByLabel("Prompt").fill("What are the key deliverables?");
    await click("Ask question");
    await result();
    await p.locator(".assistant details").first().waitFor();
    await click("All AI tools");
    await tool("Organize");
    await click("Preview layout");
    await click("Apply layout");
    await p.locator(".assistant").waitFor({ state: "detached" });
    await p.keyboard.press("Control+z");
    await click("Draw (P)");
    for (let [x, y, a, d] of [
      [200, 150, 200, 225],
      [250, 150, 250, 225],
      [200, 186, 250, 186],
      [275, 150, 325, 150],
      [300, 150, 300, 225],
      [275, 225, 325, 225],
    ]) {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(a, d, { steps: 12 });
      await p.mouse.up();
    }
    await click("Flux AI");
    await tool("Handwriting");
    await click("Read handwriting");
    await result();
    assert.match(await p.locator(".assistant .answer").inputValue(), /H\s*I/i);
    console.log("Flux AI checks passed");
  } catch (e) {
    console.log((await p.locator("body").innerText()).slice(-490));
    throw e;
  } finally {
    await p.close();
  }
};
