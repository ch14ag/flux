type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;

export function meteors(g: Pen, t: number) {
  g.save();
  for (let i = 0; i < 5; i++) {
    const period = 7.6,
      phase = t / period + i / 5,
      cycle = Math.floor(phase),
      u = (phase - cycle) * 3.9;
    if (u > 1) continue;
    const seed = cycle * 5 - i,
      length = 260 + 85 * cos(seed * 43),
      a = 2.62 + 0.12 * sin(seed * 12);
    const d = length * (u * 0.78 + 0.22 * u * u),
      tail = Math.min(d, 105 + 45 * sin(seed * 37), length * (1 - u) * 2);
    g.save();
    g.translate(
      1110 + 145 * sin(seed * 17) + cos(a) * d,
      65 + 67 * (1 + sin(seed * 3.7)) + sin(a) * d,
    );
    g.rotate(a);
    g.globalAlpha = Math.min(1, u * 6, (1 - u) * 4);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 14);
    glow.addColorStop(0, "#fffcdac9");
    glow.addColorStop(1, "#ffbdf000");
    g.fillStyle = glow;
    g.fillRect(-14, -14, 28, 28);
    const light = g.createLinearGradient(-tail, 0, 0, 0);
    light.addColorStop(0, "#f9cbff00");
    light.addColorStop(1, "#fffbe2");
    g.fillStyle = light;
    g.beginPath();
    g.moveTo(-tail, 0);
    g.lineTo(0, -1.55);
    g.lineTo(0, 1.55);
    g.fill();
    g.fillStyle = "#fffce9";
    g.beginPath();
    g.arc(0, 0, 2.25, 0, 2 * PI);
    g.fill();
    for (let k = 1; k < 10; k++)
      g.fillRect((-tail * k) / 10, sin(k * 31 + seed) * k * 0.68, 1.5, 1);
    g.restore();
  }
  g.restore();
}

// Eave anchors and visible fall distances in the illustration's coordinates.
const eaves = [
  [947, 242, 238],
  [979, 251, 220],
  [1026, 261, 206],
  [1056, 269, 199],
  [1098, 279, 236],
  [1178, 296, 282],
  [1195, 301, 247],
  [1258, 324, 219],
  [1282, 341, 171],
  [1323, 365, 132],
];
export function runoff(g: Pen, t: number) {
  g.save();
  g.lineCap = "round";
  eaves.forEach(([x, y, h], i) => {
    const strength =
      (i === 2 || i === 5 || i === 7 ? 1.55 : 0.86) *
      (0.85 + 0.24 * sin(i * 19 + t * 3));
    const side = (u: number) =>
      x + 5 * u - 10 * u * u + sin(13 * u - 7 * t + i) * u * 1.45;
    for (let j = 0; j < 34; j++) {
      const u = j / 34,
        v = (j + 1.1) / 34;
      const pulse = sin(32 * u - 12 * t + i * 17);
      g.globalAlpha = (0.55 + 0.24 * pulse) * (1 - u * 0.83) * strength;
      g.strokeStyle = j % 6 === 0 ? "#fff4cf" : "#acd8ee";
      g.lineWidth = (2.6 - 2 * u + 0.52 * pulse) * strength;
      g.beginPath();
      g.moveTo(side(u), y + h * u * u);
      g.lineTo(side(v), y + h * v * v);
      g.stroke();
    }
    for (let j = 0; j < 12; j++) {
      const u = (t / (0.63 + h / 900) + j * 0.618 + i * 0.277) % 1;
      g.globalAlpha =
        (0.32 + 0.36 * sin(j * 18) ** 2) * Math.min(1, (1 - u) * 13);
      g.strokeStyle = j % 3 ? "#ceeeff" : "#ffdfb9";
      g.lineWidth = 0.9 + strength * 0.48;
      const X = side(u) + sin(j * 13) * u * 3,
        Y = y + h * u * u;
      g.beginPath();
      g.moveTo(X, Y);
      g.lineTo(X + 0.6, Y - 2 - u * 12);
      g.stroke();
    }
    if (i < 5) return; // street obscured by the cat and window sill
    for (let j = 0; j < 6; j++) {
      const u = (t * 3.3 + j * 0.382 + i) % 1;
      g.globalAlpha = 0.72 * (1 - u);
      g.fillStyle = "#c5e8ff";
      g.fillRect(
        x - 5 + (j % 2 ? 1 : -1) * (7 + j) * u,
        y + h - (18 + j * 3) * u * (1 - u),
        1.6,
        2.2,
      );
    }
    const p = (t * 1.55 + i * 0.61) % 1;
    g.globalAlpha = 0.65 * (1 - p);
    g.strokeStyle = "#d0eaff";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(x - 5, y + h, 2 + p * 17, 0.7 + p * 3, 0, 0, PI * 2);
    g.stroke();
  });
  g.restore();
}
