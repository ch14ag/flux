const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
process.chdir(__dirname);
const dest = "models/flux.gguf";
const expected =
  "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db";
async function valid(file) {
  const hash = require("node:crypto").createHash("sha256");
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest("hex") === expected;
}
async function install() {
  fs.mkdirSync("models", { recursive: true });
  if (fs.existsSync(dest)) {
    if (await valid(dest)) return console.log("Local model verified.");
    throw Error(
      "Existing model failed verification. Move it out of models and retry.",
    );
  }
  console.log("Downloading Qwen2.5 0.5B Instruct (491 MB)");
  execFileSync(
    "curl",
    [
      "-fL",
      "--retry",
      "2",
      "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf",
      "-o",
      dest + ".part",
    ],
    { stdio: "inherit" },
  );
  if (!(await valid(dest + ".part")))
    throw Error("Download failed verification. Retry setup.");
  fs.renameSync(dest + ".part", dest);
}
install().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
