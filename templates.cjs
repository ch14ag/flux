const { randomUUID } = require("crypto");
module.exports = function template(type) {
  const out = [];
  function add(kind, x, y, w, h, color, text = "", tag = "") {
    out.push({ id: randomUUID(), kind, x, y, w, h, color, text, tag });
  }
  const lilac = "#c4afff",
    blue = "#96d8ff",
    mint = "#9ceacb",
    gold = "#ffdf83",
    pink = "#ff9fb4";
  const note = (x, y, c, t, tag) => add("note", x, y, 220, 156, c, t, tag);
  const label = (x, y, t, c = "#ffffff") => add("text", x, y, 248, 50, c, t);
  const rect = (x, y, w, h, c) => add("rect", x, y, w, h, c);
  if (type === "Kanban") {
    ["To do", "In progress", "Done"].forEach((s, i) => {
      let x = i * 285,
        c = [gold, lilac, mint][i];
      rect(x, 0, 265, 535, c);
      label(x + 20, 18, s, c);
      note(
        x + 22,
        85,
        c,
        ["Sketch the homepage", "Build a prototype", "Define the brief"][i],
        "Task",
      );
    });
    note(22, 265, blue, "Get feedback", "Task");
  } else if (type === "Mind map") {
    ["Audience", "Features", "Design", "Launch"].forEach((t, i) => {
      let x = i % 2 ? 650 : 0,
        y = i < 2 ? 0 : 285;
      let a = i % 2 ? 538 : 218,
        b = i % 2 ? 650 : 326;
      out.push({
        id: randomUUID(),
        kind: "stroke",
        x: a,
        y: i < 2 ? 79 : 217,
        w: b - a,
        h: 138,
        color: lilac,
        points:
          i < 2
            ? [0, i % 2 ? 138 : 0, b - a, i % 2 ? 0 : 138]
            : [0, i % 2 ? 0 : 138, b - a, i % 2 ? 138 : 0],
      });
      note(x, y, [gold, mint, pink, blue][i], t, "Branch");
    });
    note(325, 140, lilac, "New product", "Main idea");
  } else if (type === "Wireframe") {
    rect(0, 0, 860, 504, lilac);
    rect(22, 22, 816, 61, blue);
    label(45, 38, "Logo");
    label(640, 38, "About    Contact");
    label(43, 144, "Your headline", gold);
    label(43, 210, "Supporting text");
    rect(42, 283, 191, 59, mint);
    label(69, 296, "Get started", mint);
    rect(430, 109, 405, 274, lilac);
    label(578, 230, "Image", lilac);
    rect(22, 404, 816, 77, blue);
    label(45, 429, "Footer");
  } else if (type === "Brainstorm") {
    add("title", 135, 0, 520, 95, "#ffffff", "What if…");
    [
      "A new way to start",
      "Make it playful",
      "Start with a sketch",
      "Ask a friend",
      "Test the idea",
      "What comes next?",
    ].forEach((t, i) =>
      note(
        252 * (i % 3),
        125 + Math.floor(i / 3) * 186,
        [gold, lilac, mint, pink, blue, gold][i],
        t,
        "Idea " + (i + 1),
      ),
    );
  }
  return out;
};
