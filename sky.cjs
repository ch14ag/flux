const { chromium } = require("playwright-core");
(async () => {
  let b = await chromium.launch({ channel: "chrome" });
  try {
    let page = await b.newPage();
    let result = await page.evaluate(() => {
      let canvas = document.createElement("canvas");
      canvas.width = 2400;
      canvas.height = 780;
      let g = canvas.getContext("2d");
      g.scale(2, 2);
      let seed = 543,
        r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function box(c, x, y, w, h) {
        g.fillStyle = c;
        g.fillRect(x, y, w, h);
      }
      function gradient(a, ...colors) {
        colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
        return a;
      }
      function grad(y, y2, ...colors) {
        return gradient(g.createLinearGradient(0, y, 0, y2), ...colors);
      }
      function dot(x, y, r, c) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      function glow(x, y, d, c) {
        dot(
          x,
          y,
          d,
          gradient(g.createRadialGradient(x, y, 0, x, y, d), c, "transparent"),
        );
      }
      box(
        grad(0, 324, "#131235", "#302361", "#6c47b8", "#ea86bb", "#ffc096"),
        0,
        0,
        1200,
        390,
      );
      glow(884, 237, 325, "#feabbc");
      glow(636, 155, 190, "#623ef496");
      for (let i = 0; i < 4100; i++) {
        let x = r() * 1200,
          y = r() * 250;
        g.globalAlpha = r() * (1 - y / 300);
        dot(x, y, r() ** 6 * 1.6 + 0.24, "#fff6ee");
        if (r() < 0.008) {
          glow(x, y, 9, "#fbe5ff");
          box("#fff", x - 4, y, 8, 0.8);
          box("#fff", x, y - 5, 0.8, 10);
        }
      }
      g.globalAlpha = 1;
      for (let [x, y, l] of [
        [706, 116, 150],
        [1053, 88, 85],
        [579, 143, 62],
        [970, 35, 45],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(-0.47);
        box(
          gradient(g.createLinearGradient(0, 0, l, 0), "white", "transparent"),
          0,
          0,
          l,
          1.4,
        );
        glow(0, 0, 5, "white");
        g.restore();
      }
      glow(886, 183, 123, "#ffd7cc");
      g.shadowColor = "#ffb1b8";
      g.shadowBlur = 45;
      dot(886, 184, 69, grad(112, 253, "#fffce2", "#ffd2b9", "#ff9398"));
      g.shadowBlur = 0;
      for (let i = 0; i < 100; i++) {
        g.globalAlpha = r() * 0.16;
        box("#fff", 570 + r() * 630, 169 + r() * 85, r() * 141, r() * 1.5);
      }
      g.globalAlpha = 1;
      function tree(x, y, h, c) {
        box(c, x - 0.006 * h, y - h, 0.012 * h, h);
        for (let j = 1; j < 42; j++) {
          let w = h * j * 0.004 * (0.5 + r() * 0.55);
          box(c, x - w, y - h + (h * j) / 47, w, h * 0.031);
          box(c, x, y - h + (h * j) / 47, w * r(), h * 0.04);
        }
      }
      for (let [base, slope, amp, c, t] of [
        [263, 0.16, 24, "#9c5999", 0],
        [287, 0.24, 24, "#68428e", 0],
        [313, 0.32, 22, "#49347b", 6],
        [322, 0.36, 22, "#2e235c", 13],
        [351, 0.43, 16, "#1f1948", 32],
      ]) {
        let j = 0;
        for (let x = 0; x < 1200; x += 0.5) {
          j = j * 0.96 + r() * 2.1 - 1.05;
          let y =
            base -
            slope * Math.abs(x - 880) +
            amp *
              (Math.sin(x / 55 + base) +
                0.3 * Math.cos(x / 24) +
                0.18 * Math.sin(x / 11 + base)) +
            j;
          if (y < 306) {
            box(c, x, y, 1, 306 - y);
            if (t && r() < 0.3) tree(x, y + 1, t * r(), c);
          }
        }
      }
      box(grad(306, 390, "#f495b1", "#a06ac8", "#5348a1"), 0, 306, 1200, 84);
      for (let i = 0; i < 2600; i++) {
        let x = r() * 1200;
        g.globalAlpha = r() * 0.6;
        box(
          Math.abs(x - 878) < 60 * r()
            ? "#ffe9b4"
            : r() < 0.5
              ? "#49349b"
              : "#ffbfcb",
          x,
          306 + r() * 84,
          3 + r() * 44,
          r() * 1.5,
        );
      }
      g.globalAlpha = 1;
      for (let x = 0; x < 1200; x++) {
        let y = 399 - Math.abs(x - 890) * 0.4 + 13 * Math.sin(x / 58);
        box("#100f2a", x, y, 2, 450);
        if (r() < 0.29)
          tree(
            x,
            y + 6,
            Math.max(0, Math.abs(x - 890) - 85) * r() * 0.7,
            "#100f2a",
          );
      }
      box(
        gradient(
          g.createLinearGradient(0, 0, 810, 0),
          "#1f1b41",
          "#201b45f6",
          "#211b47dd",
          "#281d5411",
          "transparent",
        ),
        0,
        0,
        850,
        390,
      );
      let m = g.getImageData(0, 0, 2400, 780);
      for (let i = 0; i < m.data.length; i += 4) {
        let noise = (r() - 0.5) * 10;
        for (let k = 0; k < 3; k++) m.data[i + k] += noise;
      }
      g.putImageData(m, 0, 0);
      return canvas.toDataURL("image/jpeg", 0.91);
    });
    require("fs").writeFileSync(
      "public/twilight.jpg",
      Buffer.from(result.split(",")[1], "base64"),
    );
  } finally {
    await b.close();
  }
})();
