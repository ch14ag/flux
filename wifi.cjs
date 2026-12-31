// Explicit opt-in for access from a trusted private network.
const nets = require("node:os").networkInterfaces();
const addresses = Object.values(nets)
  .flat()
  .filter(
    (i) =>
      i &&
      !i.internal &&
      i.family === "IPv4" &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address),
  );
if (!addresses.length) throw Error("Connect to private Wi-Fi first.");
const choices = addresses.map((i) => i.address);
console.log(
  "Start only on trusted Wi-Fi. Local HTTP traffic is unencrypted. Keep the regular Flux server stopped.",
);
choices.forEach((ip, i) => console.log(i + 1, ip));
const rl = require("node:readline").createInterface({
  input: process.stdin,
  output: process.stdout,
});
rl.question(
  "Enter the number of your private network to enable sharing, or press Enter to cancel. ",
  (answer) => {
    rl.close();
    let ip = choices[Number(answer) - 1];
    if (!ip) return;
    process.env.FLUX_LAN = "http://" + ip + ":" + (process.env.PORT || 4321);
    process.env.HOST = "127.0.0.1";
    console.log(
      "Open http://127.0.0.1:" +
        (process.env.PORT || 4321) +
        " on your PC. Phone invites use " +
        process.env.FLUX_LAN,
    );
    require("./server.cjs");
  },
);
