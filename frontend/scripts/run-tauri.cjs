const { spawnSync } = require("node:child_process");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..", "..");
const binName = process.platform === "win32" ? "tauri.cmd" : "tauri";
const tauriBin = path.resolve(__dirname, "..", "node_modules", ".bin", binName);

const res = spawnSync(tauriBin, process.argv.slice(2), {
  cwd: repoRoot,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (res.error) {
  console.error(res.error);
  process.exit(1);
}
process.exit(res.status ?? 0);
