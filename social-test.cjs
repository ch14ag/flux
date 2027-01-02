const assert = require("node:assert/strict");
module.exports = async function social(b, base) {
  const a = await b.newPage({ viewport: { width: 1360, height: 810 } }),
    p = await b.newPage();
  for (let t of [a, p]) {
    t.setDefaultTimeout(6500);
    await t.addInitScript(() => {
      const Native = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Native {
        constructor(config) {
          super(config);
          window.testVoice = this;
        }
      };
      const AudioElement = window.Audio;
      window.Audio = class extends AudioElement {
        constructor() {
          super();
          window.testPlayer = this;
        }
      };
    });
    t.on("pageerror", (e) => console.log("Error", e.message));
  }
  const click = (page, name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const esc = async (t) => {
    await t.keyboard.press("Escape");
    await t.waitForTimeout(300);
  };
  await a.goto(base);
  await a.locator(".hero .editface").click();
  await click(a, "Look 2");
  await click(a, "Style");
  await click(a, "Jacket #8055b5");
  let portrait = await a.locator(".portraitbox>img").getAttribute("src");
  await click(a, "Save avatar");
  await a.reload();
  assert.equal(
    await a.locator(".hero .editface img").getAttribute("src"),
    portrait,
  );
  await a.getByLabel("Your name").first().fill("Alex");
  await click(a, "Brainstorm");
  await click(a, "Create board");
  await click(a, "Share");
  assert.equal(await a.getByLabel("Flux AI").count(), 0);
  assert.equal(await a.getByLabel("Link permission").inputValue(), "edit");
  let url = await a.getByLabel("Invitation link").inputValue();
  await esc(a);
  await p.goto(url);
  await p.getByRole("dialog").getByLabel("Your name").fill("Sky");
  await click(p, "Enter room");
  await p.locator(".note").first().waitFor();
  await a.mouse.move(400, 300);
  await p.locator(".cursor img").first().waitFor();
  assert.equal(await p.locator(".cursor img").getAttribute("src"), portrait);
  await click(a, "Room chat");
  await a.getByLabel("Message", { exact: true }).fill("Hello room");
  await click(a, "Send");
  await click(p, "Room chat");
  await p.getByText("Hello room").waitFor();
  await click(p, "🔥");
  await a.locator(".fx strong").waitFor();
  await esc(p);
  await esc(a);
  await a.getByText("A new way to start").click();
  await click(a, "Comment");
  await a.getByLabel("Message", { exact: true }).fill("Try this");
  await click(a, "Send");
  await p.locator(".threadPin").click();
  await p.getByText("Try this").waitFor();
  await esc(p);
  await esc(a);
  await click(a, "Version history");
  await a.getByLabel("Version name").fill("Six notes");
  await click(a, "Save version");
  await a.getByText("Six notes", { exact: false }).waitFor();
  await esc(a);
  await click(a, "Draw (P)");
  await a.mouse.move(151, 245);
  await a.mouse.down();
  async function painted(x, y) {
    await a.waitForFunction(
      ([x, y]) => {
        const c = document.querySelector(".lines canvas");
        return (
          c
            .getContext("2d")
            .getImageData(
              Math.round((x * c.width) / c.clientWidth),
              Math.round((y * c.height) / c.clientHeight),
              1,
              1,
            ).data[3] > 0
        );
      },
      [x, y],
      { timeout: 2000 },
    );
  }
  await a.mouse.move(260, 245, { steps: 6 });
  await painted(250, 245);
  await a.mouse.move(418, 323, { steps: 8 });
  await painted(408, 318);
  console.log("PASS local canvas pixels at two points before pointer release");
  await p.locator(".inkLive").waitFor();
  await a.mouse.up();
  await p.locator(".stroke").waitFor();
  await click(a, "Version history");
  await click(a, "Restore");
  await click(a, "Confirm restore");
  await p.locator(".stroke").waitFor({ state: "detached" });
  await click(a, "Laser pointer");
  await a.mouse.move(515, 325, { steps: 6 });
  await p.locator(".laser").waitFor();
  await click(a, "Laser pointer");
  await p.locator(".presence button").click();
  await click(p, "Follow");
  await p.locator(".tracking").waitFor();
  await click(a, "Zoom in");
  await a.waitForTimeout(500);
  await click(a, "Slides");
  await click(a, "Add current view");
  await a.getByText("1. Slide 1").waitFor();
  await click(a, "Present");
  await a.locator(".showbar").waitFor();
  await a.keyboard.press("Escape");
  await a.locator(".showbar").waitFor({ state: "hidden" });
  console.log(
    "PASS avatar persistence and peer sync, chat, reactions, comments, live ink, restore, laser, follow and slides",
  );
  for (let t of [a, p]) {
    await click(t, "Voice room");
    await click(t, "Join voice");
  }
  await a.getByText("1 connected peers").waitFor({ timeout: 12000 });
  await p.getByText("1 connected peers").waitFor();
  const audible = (page) => page.waitForFunction(async () => {
    const pc = window.testVoice;
    if (!pc || pc.connectionState !== "connected" || window.testPlayer?.paused !== false) return false;
    const stats = await pc.getStats();
    return [...stats.values()].some(s => s.type === "inbound-rtp" &&
      s.kind === "audio" && s.packetsReceived > 5 && s.totalAudioEnergy > 0);
  }, null, {timeout:12000});
  await Promise.all([audible(a), audible(p)]);
  const micEnabled = () => a.evaluate(() => window.testVoice.getSenders()[0].track.enabled);
  await click(a, "Mute microphone");
  assert.equal(await micEnabled(), false);
  await click(a, "Unmute microphone");
  assert.equal(await micEnabled(), true);
  await a.getByRole("dialog").getByText("Leave voice").click();
  await p.getByText("0 connected peers").waitFor();
  await click(a, "Join voice");
  await Promise.all([audible(a), audible(p)]);
  console.log(
    "PASS bidirectional audio, playback, mute, unmute, leave and rejoin with simulated microphones",
  );
  await p.close();
  await a.close();
};
