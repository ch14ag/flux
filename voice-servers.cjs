const { createHmac } = require("node:crypto");

// Only send temporary TURN credentials to clients with a valid room link.
module.exports = function voiceServers(env, id) {
  const stun = env.FLUX_STUN_URLS ?? "stun:stun.l.google.com:19302";
  const urls = (value) =>
    value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  const servers = [];
  if (stun.trim()) servers.push({ urls: urls(stun) });
  const secret = env.FLUX_TURN_SECRET;
  if (secret && env.FLUX_TURN_URLS?.trim()) {
    const username = Math.floor(Date.now() / 1000 + 3600) + ":" + id;
    servers.push({
      urls: urls(env.FLUX_TURN_URLS),
      username,
      credential: createHmac("sha1", secret).update(username).digest("base64"),
    });
  }
  return servers;
};
