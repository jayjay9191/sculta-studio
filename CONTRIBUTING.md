# Contributing to Sculta Studio

Thank you for helping make **Sculta Studio** the cleanest open-source parametric 3D CAD workbench on the web!

## Easiest High-Impact Contribution: Add a Parametric Preset

Community presets in [`src/presets/gallery.ts`](src/presets/gallery.ts) are one of the most fun ways to contribute:

1. Write a clean `Sculta-Pipe` script starting with `units("mm")`.
2. Annotate top-level numeric dimensions with `# @range(min, max, step) @label(...)` so Sculta Studio auto-generates live tactile sliders.
3. Assign tasteful industrial PBR materials via `| mat("name", color=(r, g, b), metallic=..., roughness=...)`.
4. Add both English (`name`, `tagline`) and Simplified Chinese (`nameZh`, `taglineZh`) metadata.
5. Run the automated watertightness & extreme slider boundary test suite:

```bash
npm test
```

Our Vitest suite runs every preset through the real `sculta-3d` WebAssembly kernel with `strict: true` — not just at default values, but also pushing **every slider to its `min` and `max` bounds** to guarantee 100% watertight manifold geometry across the entire slider range.

## Development Workflow

```bash
npm install
npm run dev      # Starts Vite dev server with synced sculta.wasm
npm test         # Runs unit + WASM boundary fuzz tests
npm run build    # Typechecks and builds static production bundle
```

## Design Principles

- **OpenCode Minimalist Restraint**: Warm charcoal (`#141212`) & warm paper (`#f4f2ee`) dual themes, 1px hairline borders, 4px sharp corners, monospace tabular numerals, zero neon gradients or visual clutter.
- **100% Client-Side Privacy**: All geometry evaluation, exports, project storage, and BYOK API calls run directly in the user's browser.
- **License**: All contributions are licensed under `GPL-3.0-or-later`, matching upstream `sculta-3d`.
