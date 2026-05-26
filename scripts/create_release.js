import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const releaseDir = path.join(root, "release");

const includePaths = [
  "manifest.json",
  "dist/content.js",
  "src/content/content.css",
  "src/popup/popup.html",
  "src/popup/popup.css",
  "src/popup/popup.js",
  "src/assets/icon-16.png",
  "src/assets/icon-32.png",
  "src/assets/icon-48.png",
  "src/assets/icon-128.png"
];

fs.rmSync(releaseDir, { recursive: true, force: true });
fs.mkdirSync(releaseDir, { recursive: true });

for (const relativePath of includePaths) {
  const from = path.join(root, relativePath);
  const to = path.join(releaseDir, relativePath);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

console.log(`Release package created at ${releaseDir}`);
