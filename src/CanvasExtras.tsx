import { scenes, paper, source, MotionSetting } from "./Scenery";
import React, { useState } from "react";
import { Glass, Button, Select, SearchField } from "glisse";
import { ArrowUpRight } from "lucide-react";
export function Commands({ list }: { list: [string, () => void][] }) {
  const [q, search] = useState("");
  const matches = list.filter(([n]) =>
    n.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div
      className="cmds"
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          matches[0]?.[1]();
        }
      }}
    >
      <SearchField
        aria-label="Find command"
        autoFocus
        placeholder="Search tools and actions…"
        value={q}
        onValueChange={search}
      />
      {matches.map(([label, run]) => (
        <button className="row" key={label} onClick={run}>
          {label}
          <ArrowUpRight size={16} />
        </button>
      ))}
      {!matches.length && "No matches"}
    </div>
  );
}
export const defaults = { type: "Dots", base: "#11243b", accent: "#6641ba" };
export function surface(
  bg: typeof defaults,
  cam: { x: number; y: number; z: number },
) {
  let step = 26 * cam.z * 2 ** Math.ceil(Math.log2(0.65 / cam.z)) + "px";
  let line = "#a7a5c945";
  let pattern =
    bg.type === "Dots"
      ? "radial-gradient(" + line + " 1px,transparent 1.3px)"
      : bg.type === "Grid"
        ? "linear-gradient(" +
          line +
          " 1px,transparent 1px),linear-gradient(90deg," +
          line +
          " 1px,transparent 1px)"
        : bg.type === "Gradient"
          ? "linear-gradient(135deg," + bg.base + "," + bg.accent + ")"
          : paper(bg.type);
  let grid = ["Dots", "Grid"].includes(bg.type);
  return {
    backgroundColor: bg.base,
    backgroundImage: pattern,
    backgroundSize: grid ? step + " " + step : "cover",
    backgroundPosition: grid ? cam.x + "px " + cam.y + "px" : "center",
  };
}
export function Background({
  bg,
  set,
}: {
  bg: typeof defaults;
  set: (b: typeof defaults) => void;
}) {
  return (
    <>
      <Select
        aria-label="Background style"
        value={bg.type}
        onValueChange={(type) => set({ ...bg, type })}
        items={[
          "Dots",
          "Grid",
          "Solid",
          "Gradient",
          ...scenes.filter((s) => s !== "Midnight"),
          ...(["Twilight", "Dawn"].includes(bg.type) ? [bg.type] : []),
        ].map((value) => ({ value, label: value }))}
      />
      <div className="papers">
        {scenes
          .filter((s) => s !== "Midnight")
          .map((type) => (
            <button
              key={type}
              aria-label={type}
              title={type}
              aria-pressed={type === bg.type}
              style={surface({ ...bg, type }, { x: 0, y: 0, z: 1 })}
              onClick={() => set({ ...bg, type })}
            />
          ))}
      </div>
      {!source(bg.type) && (
        <label className="row">
          Canvas colour
          <input
            type="color"
            value={bg.base}
            onChange={(e) => set({ ...bg, base: e.target.value })}
          />
        </label>
      )}
      {bg.type === "Gradient" && (
        <label className="row">
          Second colour
          <input
            type="color"
            value={bg.accent}
            onChange={(e) => set({ ...bg, accent: e.target.value })}
          />
        </label>
      )}
      <MotionSetting />
      <Button onClick={() => set(defaults)}>Reset background</Button>
      <small>Saved for this board on this device.</small>
    </>
  );
}
export function Mini({ items, cam, w, h, go }: any) {
  let a = -cam.x / cam.z,
    b = -cam.y / cam.z,
    vw = w / cam.z,
    vh = h / cam.z;
  let x = Math.min(a, ...items.map((i: any) => i.x)),
    y = Math.min(b, ...items.map((i: any) => i.y)),
    ww = Math.max(a + vw, ...items.map((i: any) => i.x + i.w)) - x,
    hh = Math.max(b + vh, ...items.map((i: any) => i.y + i.h)) - y;
  return (
    <Glass className="mini">
      <svg
        aria-label="Minimap"
        viewBox={[x, y, ww, hh].join(" ")}
        onPointerDown={(e) => {
          let p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM()!.inverse(),
          );
          go({ ...cam, x: w / 2 - p.x * cam.z, y: h / 2 - p.y * cam.z });
        }}
      >
        {items.map((i: any) => (
          <rect
            key={i.id}
            x={i.x}
            y={i.y}
            width={i.w}
            height={i.h}
            rx={7}
            fill={i.color || "#9077f1"}
          />
        ))}
        <rect
          x={a}
          y={b}
          width={vw}
          height={vh}
          fill="#b49eff12"
          stroke="#bca7ff"
          strokeWidth={3}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </Glass>
  );
}
