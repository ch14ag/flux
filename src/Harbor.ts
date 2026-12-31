type Pen = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
function paint(g: Pen, c: string, d: string) {
  g.fillStyle = c;
  g.fill(new Path2D(d));
}

function gull(g: Pen, t: number, i: number) {
  const a = t * (0.32 + i * 0.041) + 2.15 * i;
  const depth = cos(a);
  const size = (0.84 - 0.13 * i) * (1 + depth * 0.29);
  const beat = (0.5 + 0.5 * cos(2.3 * a + i)) ** 2 * sin(10 * t + i * 4);
  g.save();
  g.translate(
    1220 + sin(a) * (195 + i * 30),
    126 + 38 * depth + 17 * sin(a * 2 + i) + i * 11,
  );
  g.rotate(0.13 * sin(a * 2) + 0.22 * sin(a));
  g.scale(size, size);
  // Turn into the bank. The inner wing foreshortens through the turn.
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side * (1 - 0.38 * Math.max(0, side * sin(a))), 1);
    g.rotate(-0.28 - 0.36 * beat + 0.14 * side * sin(a));
    paint(g, "#fff8ea", "M0 0 Q15 -14 32 -8 L35 -4 Q22 -5 8 6 L1 6Z");
    paint(g, "#c7d4da", "M4 4 Q23 -9 34 -6 L32 -2 Q20 -3 8 7Z");
    g.translate(31, -8);
    g.rotate(0.35 - 0.48 * beat);
    paint(g, "#fff9ec", "M-3 0 Q9 -2 32 9 L22 9 L24 11 Q9 5 -3 6Z");
    paint(g, "#515363", "M20 4 L33 9 L23 8 L25 11 L18 8Z");
    g.restore();
  }
  g.scale(depth < 0 ? -1 : 1, 1);
  paint(g, "#e6e0d5", "M-5 0 L-18 8 L-12 8 L-15 12 L4 6Z");
  paint(g, "#fff9ec", "M-10 2 Q-2 0 4 -4 Q11 -9 13 0 Q7 13 -10 2");
  paint(g, "#dd9649", "M12 -2 L20 1 L12 1Z");
  g.fillStyle = "#493b34";
  g.fillRect(9, -3, 1.5, 1.5);
  g.restore();
}
function boat(g: Pen, t: number, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (let j = 0; j < 15; j++) {
    g.fillStyle = j < 3 ? "#133c5e85" : "#fff7cc6e";
    g.fillRect(
      -16 + sin(j * 4 + t * 3) * 7 + j * 0.6,
      2 + j * 2.4,
      16 + 12 * cos(j + t * 4),
      1.65,
    );
  }
  g.translate(0, 2.3 * sin(t * 2.65) + 0.9 * cos(t * 4));
  g.rotate(0.072 * sin(t * 2.1) + 0.03 * cos(t * 3.5));
  paint(g, "#743f33", "M-24 -8 L22 -7 L17 0 L-15 0Z");
  paint(g, "#ffe5a8", "M-25 -9 L22 -8 L21 -5 L-22 -6Z");
  g.fillStyle = "#8c634b";
  g.fillRect(4, -65, 1.4, 57);
  const billow = 1.6 * sin(t * 3);
  paint(g, "#fff5da", "M3 -62 Q" + (-5 + billow) + " -34 -21 -14 L3 -12Z");
  paint(g, "#dacbae", "M2 -51 Q-4 -24 -21 -14 L-15 -14Z");
  paint(g, "#f8f3e9", "M7 -54 Q10 -32 20 -13 L6 -12Z");
  paint(g, "#d24f30", "M5 -66 L15 " + (-65 + billow) + " L5 -62Z");
  g.restore();
}
export function harbor(g: Pen, t: number) {
  boat(g, t + 4, 831 + 30 * sin(t * 0.13), 397, 0.39);
  boat(g, t + 2, 999 + 45 * sin(t * 0.082), 414, 0.52);
  boat(g, t, 904 + 53 * sin(t * 0.096), 451 + 3 * sin(t * 0.4), 1);
  for (let i = 2; i >= 0; i--) gull(g, t, i);
}
