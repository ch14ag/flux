// Generate the two starter assets with local Chrome.
const { chromium } = require("playwright-core"),
  fs = require("fs");
(async () => {
  let b = await chromium.launch({ channel: "chrome" });
  try {
    let p = await b.newPage();
    let jpg = await p.evaluate(() => {
      let c = document.createElement("canvas");
      c.width = 1800;
      c.height = 1200;
      let g = c.getContext("2d");
      g.scale(2, 2);
      let seed = 51612,
        r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function fill(a, x = 0, y = 0, w = 900, h = 600) {
        g.fillStyle = a;
        g.fillRect(x, y, w, h);
      }
      function grad(y, h, ...colors) {
        let a = g.createLinearGradient(0, y, 0, h);
        colors.forEach((s, i) => a.addColorStop(i / (colors.length - 1), s));
        return a;
      }
      function disk(x, y, d, col) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, d, 0, 7);
        g.fill();
      }
      function glow(x, y, d, col) {
        let a = g.createRadialGradient(x, y, 0, x, y, d);
        a.addColorStop(0, col);
        a.addColorStop(1, "transparent");
        disk(x, y, d, a);
      }
      fill(grad(0, 430, "#121754", "#413597", "#9552e6", "#fe8bc8", "#ffcb90"));
      glow(485, 293, 350, "#ff8f96");
      for (let i = 0; i < 3700; i++) {
        let x = r() * 900,
          y = r() * 345;
        g.globalAlpha = r() * (1 - y / 380);
        disk(x, y, r() ** 5 * 1.48 + 0.3, "white");
        if (r() < 0.012) {
          glow(x, y, 12, "#ded5ff");
          fill("white", x - 5, y, 10, 0.8);
          fill("white", x, y - 6, 0.8, 12);
        }
      }
      for (let [x, y, l] of [
        [300, 65, 126],
        [735, 126, 63],
        [225, 170, 40],
      ]) {
        g.globalAlpha = 0.88;
        g.save();
        g.translate(x, y);
        g.rotate(-0.48);
        let a = g.createLinearGradient(0, 0, l, 0);
        a.addColorStop(0, "white");
        a.addColorStop(1, "transparent");
        fill(a, 0, 0, l, 1.8);
        glow(0, 0, 6, "white");
        g.restore();
      }
      g.globalAlpha = 1;
      g.shadowBlur = 65;
      g.shadowColor = "#ffbf86";
      disk(472, 283, 99, grad(184, 380, "#fffeed", "#ffdc98", "#ff9387"));
      g.shadowBlur = 0;
      for (let i = 0; i < 180; i++) {
        let x = r() * 950,
          y = 215 + r() * 140;
        g.globalAlpha = r() * 0.35;
        fill("#ffd8dd", x, y, 15 + r() * 124, r() * 2);
      }
      g.globalAlpha = 1;
      function tree(x, y, h, a) {
        fill(a, x - h * 0.016, y - h, h * 0.032, h);
        for (let i = 1; i < 26; i++) {
          let w = i * h * 0.009 * (0.4 + r() * 0.55);
          fill(a, x - w, y - h + (i * h) / 30, w * 2, h * 0.05);
        }
      }
      function ridge(base, slope, amp, a, trees = 0) {
        let jitter = 0;
        for (let x = 0; x < 900; x += 0.5) {
          jitter = jitter * 0.975 + (r() - 0.5) * 3;
          let y =
            base -
            slope * Math.abs(x - 462) +
            amp *
              (Math.sin(x / 55 + base) +
                0.37 * Math.cos(x / 21) +
                0.24 * Math.sin(x / 10 + base)) +
            jitter;
          fill(a, x, y, 1, Math.max(0, 421 - y));
          if (trees && r() < 0.42) tree(x, y + 1, trees * (r() + 0.1), a);
        }
      }
      ridge(354, 0.17, 21, "#be6aaf");
      ridge(390, 0.235, 19, "#8e4ea7");
      ridge(414, 0.23, 19, "#603793", 8);
      ridge(441, 0.27, 16, "#352578", 21);
      ridge(470, 0.32, 24, "#201858", 41);
      fill(
        grad(420, 600, "#ffae9e", "#bb6ed5", "#443c9d", "#151940"),
        0,
        420,
        900,
        180,
      );
      for (let i = 0; i < 5400; i++) {
        let y = r() * 180,
          x = r() * 900;
        g.globalAlpha = r() * 0.68;
        fill(
          Math.abs(x - 468) < r() * (45 + y * 0.65)
            ? "#ffe7aa"
            : r() < 0.6
              ? "#443599"
              : "#ffc6db",
          x,
          420 + y,
          2 + r() * 45,
          0.45 + r() * 1.7,
        );
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 1700; i++) {
        let x = r() * 900,
          y = 600 - (Math.abs(x - 466) - 116) * 0.51 + Math.sin(x / 37) * 15;
        fill("#0d1034", x, y, 5, 200);
        if (r() < 0.22)
          tree(
            x,
            y + 10,
            Math.max(0, Math.abs(x - 460) - 180) * r() * 0.83,
            "#0d1034",
          );
      }
      let data = g.getImageData(0, 0, 1800, 1200);
      for (let i = 0; i < data.data.length; i += 4) {
        let n = (r() - 0.5) * 14;
        for (let j = 0; j < 3; j++) data.data[i + j] += n;
      }
      g.putImageData(data, 0, 0);
      return c.toDataURL("image/jpeg", 0.93);
    });
    fs.writeFileSync("drift.jpg", Buffer.from(jpg.split(",")[1], "base64"));
    await p.setContent(
      '<body style="font:20px Arial;color:white;background:#17162d;padding:65px"><p>FLUX &nbsp; / &nbsp; ART DIRECTION</p><h1>Cosmic Drift</h1><img width="100%" src="' +
        jpg +
        '"><h2>Creative brief</h2><p>Design a cover for a late-night ambient playlist. Frame a luminous sun between violet mountains. Leave room for the title above the horizon.</p><p>Deliver a square cover and a widescreen wallpaper.</p></body>',
    );
    await p.pdf({ path: "Creative brief.pdf", printBackground: true });
  } finally {
    await b.close();
  }
})();
