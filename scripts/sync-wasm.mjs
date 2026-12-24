import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(root, "node_modules/sculta-3d/wasm/sculta.wasm");
const dst = resolve(root, "public/sculta.wasm");

if (!existsSync(src)) {
  console.error(`[sync-wasm] Missing ${src}. Run npm install first.`);
  process.exit(1);
}

mkdirSync(dirname(dst), { recursive: true });
copyFileSync(src, dst);
console.log(`[sync-wasm] Synced sculta.wasm -> public/sculta.wasm`);
