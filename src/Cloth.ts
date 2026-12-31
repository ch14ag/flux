const { sin, cos } = Math;
// Integrate along the fabric at fixed spacing. A gust reaches the hem
// after the collar, while the two ends have different weight and length.
export function ribbon(g: CanvasRenderingContext2D, t: number, lower: boolean) {
  const pts: { x: number; y: number; nx: number; ny: number }[] = [];
  let x = 1163,
    y = lower ? 637 : 634;
  for (let j = 0; j <= 64; j++) {
    const u = j / 64,
      wave = t - 0.97 * u;
    const fold = wave * 3.9 + (lower ? 0.56 : 0) + 0.35 * sin(wave * 2);
    const angle =
      (lower ? 0.215 : -0.016) -
      0.18 * sin(wave * 1.6) +
      (0.06 + 0.31 * u) * sin(fold) +
      0.13 * u * cos(9 * wave);
    const width =
      (lower ? 4.4 : 6.6) *
      Math.min(1, 0.24 + u * 7) *
      (1 - 0.24 * u + 0.23 * sin(fold + u * 2) + 0.035 * cos(j * 35));
    pts.push({ x, y, nx: -sin(angle) * width, ny: cos(angle) * width });
    x += cos(angle) * (lower ? 1.57 : 1.98);
    y += sin(angle) * (lower ? 1.57 : 1.98);
  }
  function stroke(
    start: number,
    end: number,
    a: number,
    b: number,
    c: number,
    d: number,
    color: string,
  ) {
    g.beginPath();
    for (let j = start; j <= end; j++) {
      const p = pts[j],
        k = a + ((b - a) * (j - start)) / (end - start);
      g.lineTo(p.x + p.nx * k, p.y + p.ny * k);
    }
    for (let j = end; j >= start; j--) {
      const p = pts[j],
        k = c + ((d - c) * (j - start)) / (end - start);
      g.lineTo(p.x + p.nx * k, p.y + p.ny * k);
    }
    g.fillStyle = color;
    g.fill();
  }
  const base = lower ? "#893d38" : "#b34a32";
  stroke(0, 60, -1, -1, 1, 1, base);
  stroke(58, 64, -1, -0.96, 0.65, -0.57, base);
  stroke(58, 62, -0.8, 0.14, 1, 0.83, base);
  stroke(0, 24, -0.8, 0.96, 1, 1, "#55233895");
  stroke(13, 42, -1, -0.96, -0.43, -0.92, "#ffc07853");
  stroke(31, 60, 0.94, -0.65, 1, 1, "#5e263a62");
  stroke(39, 59, -0.95, -0.5, -0.87, 0.35, "#ffb06436");
  for (let j = 0; j < 55; j++) {
    const v = 0.83 * sin(j * 78);
    stroke(
      j,
      j + 3 + (j % 6),
      v,
      v - 0.13,
      v + 0.19,
      v - 0.09,
      j % 2 ? "#ffc67438" : "#361d3838",
    );
  }
}
