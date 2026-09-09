import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nsisDir = join(root, "src-tauri", "target", "release", "bundle", "nsis");
const confPath = join(root, "src-tauri", "tauri.conf.json");
const changelogPath = join(root, "CHANGELOG.md");
const latestPath = join(root, "latest.json");
const REPO = "moayed-abdalla/Keepy_Note";

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function notesForVersion(changelog, version) {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const heading = new RegExp(`^##\\s+\\[?v?${escaped}\\]?\\s*(?:-\\s*.*)?$`, "im");
  const match = heading.exec(changelog);
  if (!match) return null;
  const start = match.index + match[0].length;
  const rest = changelog.slice(start);
  const nextHeading = /^##\s+/m.exec(rest);
  return (nextHeading ? rest.slice(0, nextHeading.index) : rest).trim() || null;
}

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    encoding: "utf8",
    shell: true,
    ...opts
  });
  if (result.error) {
    fail(`Failed to run ${cmd}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim();
    fail(`${cmd} ${args.join(" ")} failed${detail ? `:\n${detail}` : ""}`);
  }
  return result;
}

if (!existsSync(latestPath)) {
  fail(`Missing ${latestPath}. Run npm run tauri:build first.`);
}

if (!existsSync(nsisDir)) {
  fail(`NSIS bundle directory not found: ${nsisDir}`);
}

const conf = JSON.parse(readFileSync(confPath, "utf8"));
const version = String(conf.version ?? "").replace(/^v/, "");
if (!version) {
  fail("Could not read version from src-tauri/tauri.conf.json");
}

const tag = `v${version}`;
const latest = JSON.parse(readFileSync(latestPath, "utf8"));
if (String(latest.version ?? "").replace(/^v/, "") !== version) {
  fail(
    `latest.json version (${latest.version}) does not match tauri.conf.json (${version}). Rebuild first.`
  );
}

const setups = readdirSync(nsisDir)
  .filter((name) => name.endsWith("_x64-setup.exe"))
  .map((name) => {
    const path = join(nsisDir, name);
    return { name, path, mtime: statSync(path).mtimeMs };
  })
  .sort((a, b) => b.mtime - a.mtime);

if (setups.length === 0) {
  fail(`No *_x64-setup.exe found in ${nsisDir}`);
}

const setup = setups[0];
const sigPath = `${setup.path}.sig`;
if (!existsSync(sigPath)) {
  fail(`Signature missing: ${sigPath}`);
}

const platformUrl = latest.platforms?.["windows-x86_64"]?.url ?? "";
if (!platformUrl.includes(encodeURIComponent(setup.name)) && !platformUrl.includes(setup.name)) {
  console.warn(
    `Warning: latest.json url may not match installer name.\n  url: ${platformUrl}\n  file: ${setup.name}`
  );
}

const ghCheck = spawnSync("gh", ["--version"], { encoding: "utf8", shell: true });
if (ghCheck.status !== 0) {
  fail("GitHub CLI (gh) is required. Install it and run: gh auth login");
}

let notes = `Keepy Note ${version}`;
if (existsSync(changelogPath)) {
  notes = notesForVersion(readFileSync(changelogPath, "utf8"), version) ?? notes;
}

const assets = [setup.path, sigPath, latestPath];
console.log(`Publishing GitHub Release ${tag} to ${REPO}`);
console.log(`  installer: ${setup.name}`);
console.log(`  signature: ${setup.name}.sig`);
console.log(`  manifest:  latest.json`);

const view = spawnSync("gh", ["release", "view", tag, "--repo", REPO], {
  encoding: "utf8",
  shell: true
});

if (view.status === 0) {
  console.log(`Release ${tag} already exists; uploading/replacing assets…`);
  run("gh", [
    "release",
    "upload",
    tag,
    ...assets,
    "--repo",
    REPO,
    "--clobber"
  ]);
} else {
  run("gh", [
    "release",
    "create",
    tag,
    ...assets,
    "--repo",
    REPO,
    "--title",
    `Keepy Note ${version}`,
    "--notes",
    notes
  ]);
}

console.log("");
console.log(`Published: https://github.com/${REPO}/releases/tag/${tag}`);
console.log(
  `Updater endpoint: https://github.com/${REPO}/releases/latest/download/latest.json`
);
