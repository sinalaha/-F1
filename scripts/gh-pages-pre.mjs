/**
 * Перед статической сборкой (GitHub Pages) убираем API routes и middleware.
 * Копирование + rm вместо rename — надёжнее на Windows / OneDrive.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const stash = path.join(root, ".gh-pages-stash");

const apiFrom = path.join(root, "src", "app", "api");
const apiTo = path.join(stash, "api");
const mwFrom = path.join(root, "src", "middleware.ts");
const mwTo = path.join(stash, "middleware.ts");

if (!fs.existsSync(apiFrom)) {
  console.error("gh-pages-pre: src/app/api not found");
  process.exit(1);
}
if (!fs.existsSync(mwFrom)) {
  console.error("gh-pages-pre: src/middleware.ts not found");
  process.exit(1);
}

fs.mkdirSync(stash, { recursive: true });
if (fs.existsSync(apiTo)) fs.rmSync(apiTo, { recursive: true });
if (fs.existsSync(mwTo)) fs.rmSync(mwTo);

fs.cpSync(apiFrom, apiTo, { recursive: true });
fs.rmSync(apiFrom, { recursive: true });
fs.copyFileSync(mwFrom, mwTo);
fs.unlinkSync(mwFrom);
console.log("gh-pages-pre: stashed api/ and middleware.ts to .gh-pages-stash/");
