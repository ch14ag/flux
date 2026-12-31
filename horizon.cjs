// Generate a static panoramic illustration. No client-side animation/render loop.
const fs = require("node:fs");
let seed = 420;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let art =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 620"><defs>';
function gradient(id, colors, radial = false) {
  const el = radial ? "radialGradient" : "linearGradient";
  art +=
    "<" +
    el +
    ' id="' +
    id +
    '" ' +
    (radial ? "" : 'x2="0" y2="1"') +
    ">" +
    colors
      .map(
        (c, i) =>
          '<stop offset="' +
          i / (colors.length - 1) +
          '" stop-color="' +
          c.slice(0, 7) +
          '" stop-opacity="' +
          (c.length > 7 ? Number("0x" + c.slice(7)) / 255 : 1) +
          '"/>',
      )
      .join("") +
    "</" +
    el +
    ">";
}
gradient("sky", ["#100f32", "#272264", "#6541aa", "#ca76c9", "#ffbfa7"]);
gradient("glow", ["#fff2ce", "#ffb3879a", "#ffadea36", "#ff94eb00"], true);
gradient("moon", ["#fffde7", "#ffdeb6", "#fc9d96", "#c36dad"]);
gradient("water", ["#ffbcbb", "#9963cb", "#523da1", "#1b1a48", "#100f23"]);
gradient("mist", ["#14112b00", "#100f23"]);

art +=
  '</defs><path fill="url(#sky)" d="M0 0h1600v407H0z"/><ellipse cx="1245" cy="321" rx="515" ry="334" fill="url(#glow)"/>';
for (let i = 0; i < 720; i++) {
  let x = Math.floor(rand() * 1600),
    y = Math.floor(rand() * 355),
    r = rand();
  art +=
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    (0.32 + r * r * 1.22).toFixed(1) +
    '" opacity="' +
    (0.22 + rand() * 0.78).toFixed(1) +
    '" fill="#fffbff"/>';
  if (i % 29 === 0)
    art +=
      '<path transform="translate(' +
      x +
      " " +
      y +
      ')" fill="#faf1ff" d="M0 -7L1 -1L5 0L1 1L0 7L-1 1L-5 0L-1 -1Z"/>';
}
// Shooting stars are drawn by the motion layer.
art +=
  '<g transform="translate(1240 228) rotate(-17)"><ellipse rx="180" ry="32" stroke="#ffe7d16b" fill="none"/><ellipse rx="165" ry="27" stroke="#ffddd79e" stroke-width="6" fill="none"/><circle r="98" fill="url(#moon)"/><path d="M-165 0A165 27 0 0 0 165 0A165 34 0 0 1-165 0" fill="#fff4e0"/><path d="M-180 0A180 38 0 0 0 180 0" stroke="#fff7e6" stroke-width="1.6" fill="none"/></g>';
for (let i = 0; i < 32; i++) {
  const x = 850 + Math.floor(rand() * 780),
    y = 270 + Math.floor(rand() * 92),
    w = Math.floor(rand() * 190) + 45;
  art +=
    '<path d="M' +
    x +
    " " +
    y +
    "q" +
    w / 2 +
    " -" +
    Math.round(rand() * 9) +
    " " +
    w +
    ' 0Z" fill="#ffe5cd50"/>';
}
art += '<path fill="url(#water)" d="M0 400h1600v220H0z"/>';
for (let i = 0; i < 330; i++) {
  let y = Math.floor(rand() * 144),
    x = Math.floor(1240 + (rand() - 0.5) * (160 + y * 3));
  art +=
    '<path d="M' +
    x +
    " " +
    (400 + y) +
    "h" +
    (4 + Math.floor(rand() * 68)) +
    '" stroke="#ffebcd" stroke-opacity="' +
    (rand() * 0.7 * (1 - y / 144)).toFixed(2) +
    '" stroke-width="' +
    (1 + (i % 2)) +
    '"/>';
}
function ridge(points, color, bottom, trees = 0) {
  let d = "M" + points[0].join(" ");
  for (let i = 1; i < points.length; i++) {
    let [x, y] = points[i - 1],
      [a, b] = points[i];
    for (let u = x; u < a; u += 3) {
      let v = Math.round(
        y + ((b - y) * (u - x)) / (a - x) + Math.sin(u / 12) * 3 + rand() * 5,
      );
      d += "L" + u + " " + v;
      if (trees && rand() < 0.44) {
        let h = Math.ceil(
            trees *
              (0.15 + rand() ** 3) *
              Math.min(1, Math.abs(u - 1240) / 230),
          ),
          w = Math.round(h * 0.17);
        d +=
          "l-" +
          w +
          " 0l" +
          Math.round(w * 0.6) +
          " -" +
          Math.round(h * 0.46) +
          "h-" +
          Math.round(w * 0.3) +
          "L" +
          u +
          " " +
          (v - h) +
          "L" +
          (u + w) +
          " " +
          v;
      }
    }
  }
  art +=
    '<path fill="' +
    color +
    '" d="' +
    d +
    "L" +
    points.at(-1)[0] +
    " " +
    bottom +
    "H" +
    points[0][0] +
    'Z"/>';
}
ridge(
  [
    [0, 300],
    [719, 209],
    [915, 322],
    [1000, 284],
    [1050, 324],
    [1110, 307],
    [1190, 362],
    [1250, 345],
    [1290, 367],
    [1399, 282],
    [1436, 308],
    [1529, 234],
    [1600, 282],
  ],
  "#8953a0",
  400,
);
ridge(
  [
    [0, 380],
    [777, 278],
    [920, 308],
    [1011, 362],
    [1100, 342],
    [1210, 391],
    [1340, 350],
    [1380, 361],
    [1560, 270],
    [1600, 284],
  ],
  "#57388d",
  402,
);
ridge(
  [
    [0, 300],
    [740, 324],
    [910, 357],
    [978, 347],
    [1080, 384],
    [1225, 415],
  ],
  "#37276b",
  417,
  15,
);
ridge(
  [
    [1280, 414],
    [1405, 369],
    [1500, 343],
    [1600, 261],
  ],
  "#302361",
  417,
  17,
);
ridge(
  [
    [0, 300],
    [740, 330],
    [895, 390],
    [948, 367],
    [1060, 423],
    [1166, 455],
  ],
  "#221c4a",
  457,
  53,
);
ridge(
  [
    [1320, 448],
    [1470, 399],
    [1600, 350],
  ],
  "#211849",
  450,
  62,
);
ridge(
  [
    [0, 410],
    [845, 400],
    [947, 435],
    [1112, 510],
    [1220, 553],
    [1333, 517],
    [1490, 438],
    [1600, 419],
  ],
  "#121127",
  620,
  94,
);
art += '<path fill="url(#mist)" d="M0 400h1600v220H0z"/></svg>';
fs.writeFileSync("public/horizon.svg", art);
