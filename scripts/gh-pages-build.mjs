import { spawnSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const basePath = process.env.BASE_PATH || "/AI_Delivery_Audit";

const r = spawnSync(
  process.platform === "win32" ? "npx.cmd" : "npx",
  ["next", "build"],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
      BASE_PATH: basePath,
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "local-gh-pages-build-placeholder-32chars",
      NEXTAUTH_URL: process.env.NEXTAUTH_URL || `https://example.github.io${basePath}`,
    },
  }
);

process.exit(r.status ?? 1);
