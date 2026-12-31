const { fork } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path");
let worker,
  idle,
  busy = false;
function installed() {
  return (
    fs.statSync("models/flux.gguf", { throwIfNoEntry: false })?.size ===
    491400032
  );
}
function stop() {
  worker?.kill();
  worker = null;
}
process.on("exit", stop);
function ask(body, res) {
  if (busy)
    return res
      .status(429)
      .json({ error: "Another request is running. Try again shortly." });
  if (!installed())
    return res
      .status(503)
      .json({ error: "Run Setup-AI.cmd to install the local model." });
  busy = true;
  clearTimeout(idle);
  if (!worker)
    worker = fork(path.join(__dirname, "ai-worker.cjs"), [], {
      stdio: ["ignore", "ignore", "inherit", "ipc"],
      windowsHide: true,
    });
  const child = worker;
  let timer = setTimeout(failed, 90000);
  function failed() {
    finish({ error: "The local model stopped. Try again." });
  }
  function finish(result) {
    clearTimeout(timer);
    child.off("message", finish);
    child.off("exit", failed);
    child.off("error", failed);
    res.off("close", failed);
    if (result.error) stop();
    else idle = setTimeout(stop, 180000);
    busy = false;
    if (!res.destroyed) res.status(result.error ? 503 : 200).json(result);
  }
  child.once("exit", failed);
  child.once("error", failed);
  child.once("message", finish);
  res.once("close", failed);
  child.send(body);
}
module.exports = function (app) {
  for (let [url, file] of Object.entries({
    "pdf.mjs": "pdfjs-dist/build/pdf.min.mjs",
    "pdf.worker.mjs": "pdfjs-dist/build/pdf.worker.min.mjs",
    "worker.min.js": "tesseract.js/dist/worker.min.js",
    "eng.traineddata.gz":
      "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
    "tesseract-core-lstm.wasm.js":
      "tesseract.js-core/tesseract-core-lstm.wasm.js",
  }))
    app.get("/local-ai/" + url, (req, res) =>
      res.sendFile(path.resolve("node_modules", file)),
    );
  app.get("/api/ai", (req, res) => res.json({ installed: installed() }));
  app.post("/api/ai", (req, res) => {
    let { task, question = "", content = "" } = req.body || {};
    if (
      !["flow", "pdf", "summary"].includes(task) ||
      typeof question !== "string" ||
      typeof content !== "string" ||
      question.length > 600 ||
      content.length > 6800
    )
      return res.sendStatus(400);
    ask({ task, question, content }, res);
  });
};
