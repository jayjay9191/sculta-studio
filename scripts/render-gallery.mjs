import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSculta } from "sculta-3d";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "docs/gallery");
mkdirSync(outDir, { recursive: true });

// Extract code blocks from src/presets/gallery.ts cleanly
const galleryTs = readFileSync(resolve(root, "src/presets/gallery.ts"), "utf8");
const entryRegex = /id:\s*"([^"]+)"[\s\S]*?code:\s*`([\s\S]*?)`,\s*\}/g;

const showcaseIds = new Set([
  "turbo-impeller",
  "planetary-gears",
  "oldham-coupling",
  "geneva-drive",
  "radial-heatsink",
  "twisted-vase",
  "spur-gears",
  "anodized-enclosure",
]);

const engine = await loadSculta();
let count = 0;

let match;
while ((match = entryRegex.exec(galleryTs)) !== null) {
  const [, id, code] = match;
  if (!showcaseIds.has(id)) continue;

  const session = engine.createSession();
  try {
    const t0 = performance.now();
    session.eval(code, { dialect: "pipe", strict: true });

    const isoPng = session.exportViewPngBytes({
      scene: true,
      view: "iso",
      mode: "shaded",
      size: 640,
      labels: false,
    });
    writeFileSync(resolve(outDir, `${id}-iso.png`), isoPng);

    if (id === "planetary-gears" || id === "radial-heatsink") {
      const svg = session.exportSceneSvg();
      writeFileSync(resolve(outDir, `${id}-blueprint.svg`), svg, "utf8");
    }

    const ms = (performance.now() - t0).toFixed(1);
    console.log(`[gallery] Rendered ${id} (${isoPng.byteLength} bytes) in ${ms} ms`);
    count++;
  } finally {
    session.free();
  }
}

console.log(`[gallery] Generated ${count} official WASM studio renders in docs/gallery/`);
