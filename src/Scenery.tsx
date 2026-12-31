import { ribbon } from "./Cloth";
import { harbor } from "./Harbor";
import { meteors, runoff } from "./Weather";
import React, { useEffect, useRef } from "react";
import { SegmentedControl } from "glisse";

const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const preference = () => localStorage.fluxMotion || "on";
export function motionEnabled() {
  return (
    preference() === "on" || (preference() !== "off" && !systemMotion.matches)
  );
}
function syncMotion() {
  document.documentElement.dataset.motion = motionEnabled() ? "on" : "off";
  window.dispatchEvent(new Event("flux-motion"));
}
syncMotion();
systemMotion.addEventListener("change", syncMotion);
window.addEventListener("storage", (e) => {
  if (!e.key || e.key === "fluxMotion") syncMotion();
});
export function MotionSetting() {
  const [, refresh] = React.useReducer((n) => n + 1, 0);
  useEffect(() => {
    window.addEventListener("flux-motion", refresh);
    return () => window.removeEventListener("flux-motion", refresh);
  }, []);
  return (
    <div className="motionSetting">
      <div className="row">
        <strong>Animations</strong>
        <small role="status">{motionEnabled() ? "Playing" : "Paused"}</small>
      </div>
      <SegmentedControl
        size="lg"
        aria-label="Animations"
        items={["System", "On", "Off"].map((label) => ({
          label,
          value: label.toLowerCase(),
        }))}
        value={preference()}
        onValueChange={(v) => {
          localStorage.fluxMotion = v;
          syncMotion();
        }}
      />
    </div>
  );
}

const paths: Record<string, string> = {
  Meadow: "/meadow.png",
  Harbor: "/harbor.png",
  Woodland: "/grove.png",
  "Rain café": "/cafe.png",
  Orbit: "/horizon.svg",
  Midnight: "",
  Twilight: "/twilight.jpg",
  Dawn: "/dawn.jpg",
};
export const scenes = [
  "Meadow",
  "Harbor",
  "Woodland",
  "Rain café",
  "Orbit",
  "Midnight",
];
export function source(name: string) {
  return Object.hasOwn(paths, name) ? paths[name] : undefined;
}
export function paper(name: string) {
  const url = source(name);
  return url ? "url(" + url + ")" : "none";
}
const { sin, cos } = Math;
type Pen = CanvasRenderingContext2D;

function leaf(
  g: Pen,
  x: number,
  y: number,
  a: number,
  w: number,
  color: string,
) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(w, w * (0.48 + 0.47 * cos(a * 3)));
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-1, 0);
  g.quadraticCurveTo(-0.1, -0.92, 1, 0);
  g.quadraticCurveTo(0.26, 0.49, -1, 0);
  g.fill();
  g.fillStyle = "#ffffff44";
  g.beginPath();
  g.moveTo(-1, 0);
  g.quadraticCurveTo(-0.1, -0.92, 1, 0);
  g.lineTo(-1, 0);
  g.fill();
  g.restore();
}
// Build a small reusable sky layer just under the animated cloth. Trace
// the red threads, then interpolate sky from both sides of each thread.
let skyLayer: HTMLCanvasElement | undefined;
function prepareSky(img: HTMLImageElement) {
  const tile = document.createElement("canvas");
  const w = 153,
    h = 90;
  tile.width = w;
  tile.height = h;
  const ctx = tile.getContext("2d")!;
  ctx.drawImage(img, 1174, 585, w, h, 0, 0, w, h);
  const colors = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let p = 0; p < mask.length; p++) {
    const [r, g, b] = [colors[4 * p], colors[4 * p + 1], colors[4 * p + 2]];
    if (r > b - 22 && r > g - 6 && p < 75 * w && (p % w < 116 || p < 66 * w))
      for (let k = -2; k <= 2; k++)
        for (let j = -2; j <= 2; j++)
          if ((p % w) + j >= 0 && (p % w) + j < w) mask[p + k * w + j] = 1;
  }
  const data = ctx.createImageData(w, h);
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    let a = p,
      b = p;
    while (mask[a]) a -= w;
    while (mask[b]) b += w;
    if (a < 0 || b >= mask.length) continue;
    const f = (p - a) / (b - a),
      grain = sin(p * 1.74) * 2 + cos(p * 0.79) * 1.6;
    for (let i = 0; i < 3; i++)
      data.data[4 * p + i] =
        colors[4 * a + i] * (1 - f) + colors[4 * b + i] * f + grain;
    data.data[4 * p + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  skyLayer = tile;
}
function draw(g: Pen, scene: string, t: number, coast?: HTMLImageElement) {
  g.clearRect(0, 0, 1672, 941);
  const meadow = scene === "Meadow";
  if (meadow && skyLayer) {
    g.drawImage(skyLayer, 1174, 585);
    ribbon(g, t, true);
    ribbon(g, t, false);
  }
  if (meadow || scene === "Woodland") {
    const palette = meadow
      ? ["#628fd4", "#89b9fa", "#b8d9ff", "#4873b8"]
      : ["#9bad48", "#c5c849", "#e3d974", "#709435"];
    if (meadow)
      for (let i = 0; i < 58; i++) {
        const x = 814 + ((i * 181) % 840),
          y = 422 - (x - 814) * 0.21 + sin(i * 43) * 74 + sin(x * 0.015) * 33;
        const wind = sin(t * 2.2 - x * 0.012) + 0.5 * sin(t * 4 + i);
        leaf(
          g,
          x + 6 * wind,
          y + 4 * wind,
          -0.65 + 0.28 * wind,
          6 + (i % 8),
          palette[i % 4] + "b0",
        );
      }
    for (let i = 0; i < 17; i++) {
      const u = (t / (8 + (i % 6)) + i * 0.618) % 1;
      g.globalAlpha = Math.min(1, u * 7, (1 - u) * 6) * 0.9;
      const x =
        (meadow ? 755 : 670) +
        ((i * 211) % 865) +
        u * 215 +
        sin(i + t * 1.35) * 43;
      const y =
        (meadow ? 235 : 42) +
        ((i * 71) % 153) +
        u * 469 +
        cos(t * 1.8 + i) * 18;
      leaf(g, x, y, t * 1.85 + i + sin(t + i), 5 + (i % 7), palette[i % 4]);
    }
    g.globalAlpha = 1;
  }
  if (scene === "Orbit") meteors(g, t);
  if (scene === "Harbor" && coast?.naturalWidth) {
    g.drawImage(coast, 0, 0, 1672, 941);
    harbor(g, t);
    for (let i = 0; i < 92; i++) {
      const x = 795 + ((i * 113) % 340),
        y = 395 + ((i * 139) % 239);
      if (x > 1134 - (y - 389) * 0.75) continue;
      g.globalAlpha = Math.pow(Math.max(0, sin(i * 27 + t * 2.8)), 4);
      g.fillStyle = "#fffecb";
      g.fillRect(x + sin(i + t) * 6, y, 3 + (i % 13), 1 + (i % 2));
    }
    g.globalAlpha = 1;
  }
  if (scene === "Rain café") {
    runoff(g, t);
    g.save();
    g.beginPath();
    g.rect(1110, 56, 326, 370);
    g.rect(1175, 426, 262, 246);
    g.rect(1500, 5, 170, 461);
    g.clip();
    g.strokeStyle = "#d0ebff64";
    g.lineWidth = 1.4;
    for (let i = 0; i < 135; i++) {
      let x = 1100 + ((i * 113) % 590),
        y = (i * 77 + t * (260 + (i % 27) * 10)) % 740;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 2, y + 9 + (i % 21));
      g.stroke();
    }
    g.restore();
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      for (let j = 0; j < 70; j++)
        g.lineTo(1273 + i * 10 + sin(j * 0.12 - t * 2 + i) * j * 0.23, 691 - j);
      g.strokeStyle = "#fff4db42";
      g.lineWidth = 3;
      g.stroke();
    }
  }
}

export function Breeze({
  scene,
  board = false,
}: {
  scene: string;
  board?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const g = el.getContext("2d");
    if (!g) return;
    if (scene === "Meadow" && !skyLayer) {
      const img = new Image();
      img.onload = () => prepareSky(img);
      img.src = paths.Meadow;
    }
    let coast: HTMLImageElement | undefined;
    let frame = 0,
      last = 0,
      visible = false;
    function tick(time: number) {
      if (time - last >= 40) {
        draw(g!, scene, time / 1000, coast);
        last = time;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (!motionEnabled()) g!.clearRect(0, 0, 1672, 941);
      else if (visible && !document.hidden) {
        if (scene === "Harbor" && !coast) {
          coast = new Image();
          coast.src = "/harbor-clear.png";
        }
        frame = requestAnimationFrame(tick);
      }
    }
    const obs = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    obs.observe(el);
    window.addEventListener("flux-motion", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
      window.removeEventListener("flux-motion", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [scene]);
  return scenes.slice(0, 5).includes(scene) ? (
    <canvas
      aria-hidden="true"
      width={1672}
      height={941}
      ref={ref}
      className={board ? "boardWind" : "panorama breeze"}
    />
  ) : null;
}
