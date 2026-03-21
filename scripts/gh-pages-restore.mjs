/**
 * Вернуть api/ и middleware.ts после локальной статической сборки.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const stash = path.join(root, ".gh-pages-stash");

const apiFrom = path.join(stash, "api");
const apiTo = path.join(root, "src", "app", "api");
const mwFrom = path.join(stash, "middleware.ts");
const mwTo = path.join(root, "src", "middleware.ts");

if (!fs.existsSync(apiFrom) || !fs.existsSync(mwFrom)) {
  console.error("gh-pages-restore: nothing to restore (.gh-pages-stash missing or incomplete)");
  process.exit(1);
}

if (fs.existsSync(apiTo)) {
  console.error("gh-pages-restore: src/app/api already exists");
  process.exit(1);
}
if (fs.existsSync(mwTo)) {
  console.error("gh-pages-restore: src/middleware.ts already exists");
  process.exit(1);
}

fs.cpSync(apiFrom, apiTo, { recursive: true });
fs.rmSync(apiFrom, { recursive: true });
fs.copyFileSync(mwFrom, mwTo);
fs.unlinkSync(mwFrom);
fs.rmSync(stash, { recursive: true, force: true });
console.log("gh-pages-restore: restored api/ and middleware.ts");
