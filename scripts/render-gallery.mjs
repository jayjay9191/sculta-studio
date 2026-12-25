import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSculta } from "sculta-3d";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(root, "docs/gallery");
mkdirSync(outDir, { recursive: true });

// Extract all preset code blocks from src/presets/gallery.ts cleanly
const galleryTs = readFileSync(resolve(root, "src/presets/gallery.ts"), "utf8");
const entryRegex = /id:\s*"([^"]+)"[\s\S]*?code:\s*`([\s\S]*?)`,\s*\}/g;

const blueprintIds = new Set(["planetary-gears", "radial-heatsink"]);

const engine = await loadSculta();
let count = 0;

let match;
while ((match = entryRegex.exec(galleryTs)) !== null) {
  const [, id, code] = match;

  const session = engine.createSession();
  try {
    const t0 = performance.now();
    session.eval(code, { dialect: "pipe", strict: true });

    const isoPng = session.exportViewPngBytes({
      scene: true,
      view: "iso",
      mode: "shaded",
      size: 480,
      labels: false,
    });
    writeFileSync(resolve(outDir, `${id}-iso.png`), isoPng);

    if (blueprintIds.has(id)) {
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
