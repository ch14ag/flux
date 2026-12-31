import React, { useState } from "react";
import { Button, Modal } from "glisse";
import { Shuffle, Download, Check, Pencil } from "lucide-react";
import "./social.css";
const hair = [
  "#242340",
  "#493044",
  "#974635",
  "#e6b573",
  "#aaa4c3",
  "#4c5986",
  "#765094",
  "#da7896",
  "#226264",
  "#241d2b",
];
const cloth = [
  "#1c213c",
  "#cc424d",
  "#8055b5",
  "#317a87",
  "#dc8944",
  "#4272af",
  "#5a7960",
  "#b46886",
  "#e4e3f1",
  "#33354d",
];
const skin = [
  "#ffddcb",
  "#fac4a2",
  "#e99c78",
  "#c58059",
  "#905439",
  "#663b35",
  "#ffe5db",
  "#ad6952",
];
const eyes = [
  "#6a9dd1",
  "#724436",
  "#3a8479",
  "#946dda",
  "#c78534",
  "#3e465e",
  "#cf6792",
];
const gear = [
  "#ccecff",
  "#eb9dba",
  "#8168c9",
  "#373e61",
  "#fbcb77",
  "#99e1d3",
  "#e86464",
  "#faf4ef",
];
const sky = ["#b8dff6", "#ffc0c5", "#afa6eb", "#354879", "#70c9c7", "#ffc780"];
const choices = [
  ["Tousled", "Waves", "Bob", "Ponytail", "Curls", "Side sweep"],
  hair,
  skin,
  eyes,
  ["Calm", "Happy", "Wink", "Sleepy"],
  ["Headphones", "Beanie", "Cat ears", "None"],
  gear,
  ["None", "Glasses", "Freckles", "Blush"],
  cloth,
  cloth,
  sky,
  ["Snow", "Stars", "Clear"],
  ["Left", "Right"],
];
const labels = [
  "Hair style",
  "Hair colour",
  "Skin tone",
  "Eye colour",
  "Expression",
  "Headwear",
  "Accessory colour",
  "Details",
  "Jacket",
  "Scarf",
  "Landscape",
  "Weather",
  "Facing",
];
const tabs = ["Hair", "Face", "Style", "Scene"],
  groups = [
    [0, 1],
    [2, 3, 4, 7],
    [5, 6, 8, 9],
    [10, 11, 12],
  ];
const presets = [
  [0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0],
  [1, 0, 6, 5, 0, 0, 0, 3, 1, 1, 0, 0, 0],
  [4, 9, 4, 1, 1, 1, 4, 1, 3, 4, 5, 1, 1],
  [2, 6, 1, 3, 2, 2, 2, 2, 2, 8, 2, 1, 0],
  [3, 2, 3, 2, 0, 0, 5, 2, 6, 3, 4, 2, 1],
  [5, 4, 5, 4, 0, 3, 7, 1, 5, 0, 3, 0, 0],
];
export const randomAvatar = () =>
  choices.map((a) => Math.floor(Math.random() * a.length));
export function currentAvatar(): number[] {
  try {
    if (localStorage.fluxPortrait) return JSON.parse(localStorage.fluxPortrait);
  } catch {}
  let a = presets[Math.floor(Math.random() * 2)].slice();
  a[3] = Math.floor(Math.random() * eyes.length);
  a[6] = Math.random() < 0.7 ? 0 : Math.floor(Math.random() * gear.length);
  localStorage.fluxPortrait = JSON.stringify(a);
  return a;
}
const cache = new Map<string, string>();
function portrait(v: number[], big = false, blink = false) {
  let code = v.join(",") + (blink ? "-blink" : "");
  if (!big && cache.has(code)) return cache.get(code)!;
  const [
    style,
    hairId,
    skinId,
    eyeId,
    mood,
    hat,
    hatId,
    details,
    jacket,
    scarf,
    bg,
    weather,
    flip,
  ] = choices.map((a, i) => Math.abs(v[i] | 0) % a.length);
  let c = document.createElement("canvas");
  c.width = c.height = 80;
  let g = c.getContext("2d")!;
  function mix(a: string, b: string, t: number) {
    return (
      "#" +
      [1, 3, 5]
        .map((i) =>
          Math.round(
            parseInt(a.slice(i, i + 2), 16) * (1 - t) +
              parseInt(b.slice(i, i + 2), 16) * t,
          )
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  }
  const ink = "#0b0920",
    white = "#ffffff",
    dark = (a: string, n = 0.45) => mix(a, ink, n),
    light = (a: string, n = 0.35) => mix(a, white, n);
  let seed = 438;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function r(color: string, x: number, y: number, w = 1, h = 1) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function oval(c: string, x: number, y: number, a: number, b: number) {
    for (let j = -b; j <= b; j++) {
      let k = Math.round(a * Math.sqrt(1 - (j / (b + 0.35)) ** 2));
      r(c, x - k, y + j, 2 * k + 1);
    }
  }
  function p(c: string, ...a: number[]) {
    for (let y = 0; y < 80; y++) {
      let hits = [];
      for (let i = 0; i < a.length; i += 2) {
        let j = (i + 2) % a.length;
        if (a[i + 1] > y != a[j + 1] > y)
          hits.push(
            Math.round(
              a[i] + ((y - a[i + 1]) * (a[j] - a[i])) / (a[j + 1] - a[i + 1]),
            ),
          );
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i < hits.length; i += 2)
        r(c, hits[i], y, hits[i + 1] - hits[i]);
    }
  }
  let skyC = sky[bg],
    snow = light(skyC, 0.88);
  for (let y = 0; y < 80; y++) r(light(skyC, y / 140), 0, y, 80);
  if (bg > 0) oval("#fff1ce", 12, 18, 7, 7);
  for (let i = 0; i < 15; i++) {
    let x = i * 6,
      h = 12 + rand() * 23;
    p(light(skyC, 0.23), x - 16, 61, x, 61 - h, x + 16, 61);
  }
  for (let j = 0; j < 2; j++)
    for (let x = -5 + j * 6; x < 95; x += 10) {
      let h = 11 + rand() * 22,
        y = 59 + j * 6,
        t = dark(skyC, 0.29 + j * 0.25);
      for (let n = 1; n <= h; n++) {
        let w = n * 0.27 * (0.58 + rand() * 0.6);
        r(t, x - w, y - h + n, w * 2 + 1);
        if (n % 5 < 2) r(snow, x - w, y - h + n, w * 1.5 + 1);
      }
    }
  p(snow, 0, 56, 25, 62, 70, 55, 80, 57, 80, 80, 0, 80);
  if (flip) {
    g.translate(80, 0);
    g.scale(-1, 1);
  }
  let hc = hair[hairId],
    shade = dark(hc, 0.57),
    shine = light(hc, 0.18),
    face = skin[skinId],
    blush = mix(face, "#e54477", 0.46),
    shadow = mix(face, "#822346", 0.33),
    coat = cloth[jacket],
    wool = cloth[scarf],
    metal = gear[hatId];
  if (style === 1 || style === 3) {
    oval(ink, 49, 45, 17, 26);
    oval(hc, 51, 46, 13, 23);
    oval(ink, 55, 63, 17, 13);
    oval(shade, 57, 62, 13, 11);
    if (style === 1) {
      oval(ink, 26, 43, 10, 21);
      oval(shade, 24, 44, 7, 18);
    }
  }
  if (style === 2) {
    p(ink, 19, 24, 58, 24, 62, 48, 50, 52, 18, 47);
    p(hc, 20, 27, 55, 31, 59, 48, 21, 45);
  }
  p(ink, 7, 80, 11, 66, 17, 60, 29, 54, 48, 43, 58, 48, 68, 58, 73, 80);
  p(dark(coat), 9, 80, 13, 67, 32, 55, 52, 49, 65, 58, 71, 80);
  p(coat, 13, 80, 16, 66, 33, 57, 53, 51, 63, 58, 53, 62, 47, 80);
  p(coat, 50, 80, 55, 65, 64, 59, 68, 71, 65, 68, 61, 75, 68, 72, 68, 80);
  p(light(coat, 0.17), 52, 72, 56, 63, 63, 59, 58, 65, 61, 65);
  p(ink, 21, 45, 49, 40, 57, 48, 51, 57, 33, 65, 23, 58);
  p(dark(wool), 23, 46, 48, 42, 54, 49, 49, 55, 33, 62, 25, 57);
  for (let k = 0; k < 7; k++) {
    let x = 24 + k * 4,
      y = 55 - Math.abs(3 - k) * 2;
    p(
      k % 2 ? wool : light(wool, 0.08),
      x,
      46,
      x + 3,
      44,
      x + 4,
      y + 2,
      x + 2,
      y + 4,
    );
  }
  // The far ear cup sits behind the cheek and side fringe.
  if (hat === 0) {
    oval(ink, 22, 34, 4, 8);
    oval(dark(metal, 0.32), 22, 34, 3, 7);
    r(light(metal, 0.4), 20, 29, 1, 8);
  }
  oval(ink, 40, 25, 20, 19);
  oval(hc, 40, 25, 18, 17);
  p(ink, 21, 21, 44, 19, 51, 37, 43, 46, 33, 50, 27, 50, 22, 43);
  p(shadow, 22, 23, 43, 21, 48, 37, 42, 45, 33, 48, 28, 48, 23, 42);
  p(face, 22, 26, 33, 23, 42, 28, 43, 40, 39, 45, 32, 48, 28, 48, 23, 42);
  oval(shadow, 44, 38, 3, 4);
  r(blush, 26, 39, 1, 2);
  r(shadow, 27, 40);
  for (let [x, w] of [
    [23, 4],
    [32, 7],
  ]) {
    r(dark(hc), x, 31, w, 1);
    if (blink || mood === 1 || mood === 3 || (mood === 2 && x === 23)) {
      r(ink, x, 35, w);
      r(ink, x + 1, mood === 3 ? 36 : 34, w - 2);
    } else {
      r(white, x, 35, w, 3);
      r(ink, x - 1, 34, w + 1, 1);
      r(ink, x, 35, w - 1);
      r(dark(eyes[eyeId], 0.65), x, 35, Math.min(4, w - 1), 3);
      r(eyes[eyeId], x, 37, Math.min(4, w - 1), 1);
      r(white, x + 1, 35);
      r(ink, x + w - 1, 33);
    }
    if (details === 3) for (let k = 0; k < 3; k++) r(blush, x + k * 2, 39);
    if (details === 2)
      for (let k = 0; k < 4; k++) r(shadow, x + rand() * 4, 39 + rand() * 2);
  }
  r(shadow, 28, 44, mood === 1 ? 4 : 2);
  if (mood === 1) {
    r(shadow, 27, 43);
    r(shadow, 32, 43);
  }
  if (details === 1) {
    for (let [x, w] of [
      [21, 7],
      [30, 11],
    ]) {
      r(ink, x, 33, w);
      r(ink, x + 1, 39, w - 2);
      r(ink, x, 34, 1, 5);
      r(ink, x + w - 1, 34, 1, 5);
      r(white, x + 1, 34);
    }
    r(ink, 28, 35, 2);
    r(ink, 41, 33, 4);
  }
  let long = style === 1 || style === 2;
  if (style === 0 || style === 5) {
    p(
      ink,
      29,
      15,
      25,
      9,
      32,
      11,
      37,
      5,
      48,
      9,
      51,
      6,
      51,
      11,
      57,
      10,
      55,
      15,
      63,
      21,
      57,
      21,
      61,
      27,
      41,
      22,
      21,
      29,
      20,
      27,
      14,
      25,
      19,
      24,
      15,
      19,
      21,
      20,
      17,
      13,
      24,
      16,
    );
  }
  p(
    ink,
    19,
    23,
    30,
    12,
    49,
    11,
    52,
    29,
    45,
    43,
    42,
    32,
    36,
    28,
    33,
    24,
    31,
    32,
    27,
    28,
    28,
    32,
    24,
    29,
    21,
    32,
  );
  p(
    hc,
    18,
    21,
    27,
    14,
    40,
    9,
    53,
    17,
    47,
    31,
    39,
    26,
    37,
    21,
    35,
    25,
    32,
    20,
    30,
    29,
    28,
    23,
    22,
    30,
    24,
    24,
    19,
    26,
    21,
    22,
  );
  p(shine, 20, 21, 29, 15, 26, 20, 34, 14, 32, 19, 28, 18, 24, 22);
  p(shine, 34, 17, 41, 15, 47, 19, 39, 18, 39, 20, 36, 18);
  p(shade, 43, 22, 53, 17, 55, 24, 44, 34);
  if (style === 5) p(hc, 23, 28, 42, 12, 43, 18, 36, 26, 28, 32, 31, 26);
  if (style === 4)
    for (let i = 0; i < 16; i++) {
      let x = 21 + i * 2,
        y = 20 + Math.cos(i * 0.85) * 4;
      oval(ink, x, y, 5, 6);
      oval(hc, x, y - 1, 4, 5);
      r(shine, x - 2, y - 3, 3);
    }
  if (long) {
    p(ink, 21, 26, 30, 18, 31, 32, 28, 34, 23, 30, 21, 43, 18, 41);
    p(hc, 22, 24, 29, 19, 29, 32, 25, 28, 22, 31);
    p(ink, 35, 20, 45, 19, 45, 36, 39, 32);
    p(hc, 37, 21, 44, 19, 43, 33, 39, 28);
  }
  if (style === 1 || style === 3) {
    p(
      ink,
      51,
      36,
      58,
      43,
      53,
      57,
      43,
      66,
      40,
      74,
      44,
      78,
      35,
      76,
      33,
      69,
      42,
      56,
      39,
      59,
      45,
      45,
    );
    p(hc, 49, 39, 54, 47, 46, 58, 37, 69, 39, 75, 35, 71, 42, 59, 47, 52);
    p(shine, 51, 45, 51, 50, 43, 58);
    p(ink, 57, 45, 67, 53, 69, 65, 65, 75, 66, 61, 62, 55);
  }
  if (hat === 0) {
    // Nested pixel contours keep the band thick through the turn into the cup.
    p(
      ink,
      21,
      19,
      24,
      14,
      29,
      10,
      35,
      8,
      41,
      9,
      46,
      11,
      51,
      16,
      54,
      23,
      54,
      27,
      47,
      28,
      46,
      22,
      43,
      18,
      38,
      15,
      32,
      14,
      26,
      16,
    );
    p(
      dark(metal, 0.32),
      22,
      18,
      25,
      14,
      30,
      11,
      36,
      9,
      42,
      10,
      48,
      14,
      52,
      20,
      53,
      25,
      48,
      27,
      47,
      22,
      43,
      17,
      38,
      14,
      32,
      13,
      26,
      15,
    );
    p(
      metal,
      23,
      17,
      27,
      13,
      34,
      10,
      41,
      10,
      46,
      13,
      50,
      17,
      53,
      24,
      49,
      25,
      46,
      19,
      43,
      16,
      37,
      13,
      31,
      13,
      26,
      15,
    );
    p(
      light(metal, 0.86),
      29,
      12,
      35,
      9,
      41,
      10,
      46,
      13,
      50,
      17,
      52,
      22,
      50,
      22,
      47,
      17,
      42,
      14,
      37,
      12,
    );
    p(hc, 20, 19, 27, 14, 24, 18, 30, 15, 27, 20);
    oval(ink, 52, 34, 10, 11);
    oval(dark(metal, 0.28), 52, 34, 9, 10);
    oval(metal, 51, 33, 8, 9);
    p(
      light(metal, 0.72),
      43,
      35,
      45,
      28,
      50,
      24,
      55,
      25,
      59,
      29,
      53,
      31,
      48,
      37,
      49,
      32,
      45,
      38,
    );
    p(light(metal, 0.32), 48, 41, 56, 32, 59, 31, 57, 36, 53, 40);
  } else if (hat === 1) {
    oval(ink, 39, 17, 20, 12);
    oval(metal, 39, 17, 19, 11);
    oval(white, 40, 6, 5, 4);
    r(ink, 17, 18, 43, 7);
    r(dark(metal, 0.22), 18, 18, 41, 6);
    for (let k = 19; k < 59; k += 4) r(metal, k, 18, 2, 5);
  } else if (hat === 2) {
    for (let x of [22, 46]) {
      p(ink, x, 18, x + 1, 3, x + 14, 14);
      p(metal, x + 2, 16, x + 3, 6, x + 11, 14);
    }
  }
  if (weather !== 2) {
    for (let i = 0; i < 125; i++) {
      let x = rand() * 79,
        y = rand() * 79;
      if (x > 18 && x < 56 && y < 50) continue;
      r(rand() < 0.6 ? white : light(skyC), x, y);
      if (i % 23 === 0 || (weather === 1 && i % 9 === 0)) {
        r(white, x - 2, y, 5);
        r(white, x, y - 2, 1, 5);
      }
    }
  }
  const out = document.createElement("canvas");
  out.width = out.height = big ? 1040 : 320;
  let ctx = out.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, 0, 0, out.width, out.height);
  let url = out.toDataURL();
  if (!big) {
    if (cache.size > 150) cache.clear();
    cache.set(code, url);
  }
  return url;
}
export function Avatar({
  value,
  size = 34,
}: {
  value?: number[];
  size?: number;
}) {
  const look = value || presets[0];
  const seed = look.reduce((a, n) => a * 7 + n, 0) % 37;
  return (
    <img
      className="portrait"
      style={
        {
          "--blink": "url(" + portrait(look, false, true) + ")",
          "--phase": -seed * 0.12 + "s",
        } as React.CSSProperties
      }
      width={size}
      height={size}
      alt="Pixel avatar"
      src={portrait(value || presets[0])}
    />
  );
}
export function Studio({
  value,
  done,
  close,
}: {
  value: number[];
  done: (v: number[]) => void;
  close: () => void;
}) {
  const [a, set] = useState(value),
    [tab, choose] = useState(0);
  return (
    <Modal
      open
      title="Avatar studio"
      onOpenChange={(v) => {
        if (!v) close();
      }}
      footer={
        <>
          <Button icon={<Shuffle />} onClick={() => set(randomAvatar())}>
            Shuffle
          </Button>
          <Button
            aria-label="Download avatar"
            icon={<Download />}
            onClick={() => {
              let link = document.createElement("a");
              link.download = "Flux-avatar.png";
              link.href = portrait(a, true);
              link.click();
            }}
          />
          <Button
            variant="filled"
            onClick={() => {
              localStorage.fluxPortrait = JSON.stringify(a);
              done(a);
              close();
            }}
          >
            Save avatar
          </Button>
        </>
      }
    >
      <div className="studio">
        <div className="portraitbox">
          <Avatar value={a} size={172} />
          <div>
            {presets.map((p, i) => (
              <button
                key={i}
                aria-label={"Look " + (i + 1)}
                onClick={() => set(p)}
              >
                <Avatar value={p} size={40} />
              </button>
            ))}
          </div>
        </div>
        <section>
          <div className="avtabs">
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-pressed={tab === i}
                onClick={() => choose(i)}
              >
                {t}
              </button>
            ))}
          </div>
          {groups[tab].map((i) => (
            <div className="options" key={i}>
              <small>{labels[i]}</small>
              {choices[i].map((s, k) => (
                <button
                  key={k}
                  style={s.startsWith("#") ? { background: s } : undefined}
                  aria-pressed={a[i] === k}
                  aria-label={labels[i] + " " + s}
                  onClick={() => set(a.map((n, j) => (i === j ? k : n)))}
                >
                  {s.startsWith("#") ? (
                    a[i] === k ? (
                      <Check size={15} />
                    ) : null
                  ) : (
                    s
                  )}
                </button>
              ))}
            </div>
          ))}
        </section>
      </div>
    </Modal>
  );
}
