const { randomUUID } = require("crypto");
const cleanAvatar = (a) =>
  Array.from({ length: 13 }, (_, i) =>
    Array.isArray(a) ? Math.abs(a[i] | 0) % 16 : 0,
  );
const reactions = ["🔥", "👏", "❤️", "😂", "👍", "🎉", "💡", "🚀"];
const history = (r) =>
  (r.versions || []).map(({ items, ...v }) => ({ ...v, count: items.length }));
function snapshot(r, label) {
  return [
    { id: randomUUID(), time: Date.now(), label, items: r.items },
    ...(r.versions || []),
  ].slice(0, 12);
}
function attach({ s, io, r, role, people, expired, serial, save, coord }) {
  const writable = role !== "viewer",
    room = io.to(r.id);
  const peers = () =>
    [...(io.sockets.adapter.rooms.get(r.id) || [])]
      .map((id) => io.sockets.sockets.get(id))
      .filter(Boolean);
  const cast = (type, v) => s.to(r.id).volatile.emit(type, s.id, v);
  const self = () => ({ name: s.data.name, avatar: s.data.avatar });
  const text = (v, n = 500) =>
    typeof v === "string" ? v.trim().slice(0, n) : "";
  function state() {
    return {
      messages: r.messages || [],
      slides: r.slides || [],
      versions: history(r),
    };
  }
  s.emit("social", state());
  function update(type, fn, write = true) {
    s.on(type, (v, cb) => {
      let ack = (ok) => {
        if (typeof cb === "function") cb(ok);
      };
      if (write && !writable) return ack(false);
      serial(async () => {
        if (!s.connected || expired(r)) return false;
        let patch = fn(v);
        if (!patch) return false;
        await save({ ...r, ...patch });
        Object.assign(r, patch);
        if (patch.items) room.emit("resetBoard", r.items);
        room.emit("social", state());
        return true;
      }).then(ack, () => ack(false));
    });
  }
  s.on("portrait", (a) => {
    s.data.avatar = cleanAvatar(a);
    people();
  });
  s.on("ray", (p) => {
    if (!expired(r)) cast("ray", p ? { x: coord(p.x), y: coord(p.y) } : null);
  });
  s.on("ink", (d) => {
    if (writable && !expired(r))
      cast(
        "ink",
        d && Array.isArray(d.points)
          ? {
              points: d.points.slice(0, 6000).map(coord),
              color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#ad93ff",
            }
          : null,
      );
  });
  s.on("view", (v) => {
    if (!v || expired(r)) return;
    let frame = {
      x: coord(v.x),
      y: coord(v.y),
      w: Math.max(1, coord(v.w)),
      h: Math.max(1, coord(v.h)),
    };
    s.data.frame = frame;
    cast("view", frame);
  });
  s.on("requestView", (id) => {
    let peer = peers().find((p) => p.id === id);
    if (peer?.data.frame) s.emit("view", id, peer.data.frame);
  });
  s.on("react", (icon) => {
    if (reactions.includes(icon) && !expired(r))
      room.emit("emoji", { ...self(), icon });
  });
  update(
    "message",
    (v) => {
      let body = text(v?.body);
      if (!body || (v?.target && !r.items.some((i) => i.id === v.target)))
        return;
      let m = {
        ...self(),
        id: randomUUID(),
        time: Date.now(),
        body,
        target: v.target || "",
      };
      return { messages: [...(r.messages || []), m].slice(-300) };
    },
    false,
  );
  update("capture", (v) => ({
    versions: snapshot(r, text(v, 55) || "Saved by " + s.data.name),
  }));
  update("restore", (id) => {
    let version = r.versions?.find((v) => v.id === id);
    if (!version) return;
    let items = version.items.filter(
      (x) => !x.file || r.items.some((i) => i.file === x.file),
    );
    for (let x of r.items)
      if (x.file || x.locked) {
        items = items.filter((i) => i.id !== x.id);
        items.push(x);
      }
    if (items.length > 800) return;
    return { items, versions: snapshot(r, "Before restore") };
  });
  update("slide", (v) => {
    let slides = r.slides || [];
    if (v?.remove) return { slides: slides.filter((i) => i.id !== v.remove) };
    if (!v || slides.length >= 40) return;
    return {
      slides: [
        ...slides,
        {
          id: randomUUID(),
          title: text(v.title, 48) || "Slide " + (slides.length + 1),
          x: coord(v.x),
          y: coord(v.y),
          w: Math.max(1, coord(v.w)),
          h: Math.max(1, coord(v.h)),
        },
      ],
    };
  });
  s.on("voice", (on) => {
    if (expired(r)) return;
    s.data.voice = !!on;
    people();
  });
  s.on("signal", (v) => {
    if (!s.data.voice || expired(r)) return;
    let target = peers().find((p) => p.id === v?.to);
    if (target?.data.voice && target !== s)
      target.emit("signal", { from: s.id, data: v.data });
  });
}
module.exports = { attach, snapshot, history, cleanAvatar };
