<div align="center">

# `sculta/studio`

**Zero-install, browser-native parametric 3D CAD workbench powered by [Sculta](https://github.com/wrong-nebula/sculta) WASM.**

*OpenCode-inspired minimalist precision · ~15ms WebAssembly CSG · Live Parametric Sliders · PBR Viewport · Dimensioned Blueprints · BYOK AI Copilot*

**English** · [简体中文](README.zh-CN.md)

[![Live Demo](https://img.shields.io/badge/▶%20Try%20Live%20in%20Browser-sculta%2Fstudio-f59e0b?style=for-the-badge&labelColor=141212)](https://jayjay9191.github.io/sculta-studio/)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0--or--later-141212?style=for-the-badge&labelColor=262323)](LICENSE)
[![Engine: Sculta 0.5.0 WASM](https://img.shields.io/badge/engine-sculta--3d%200.5.0%20WASM-30d158?style=for-the-badge&labelColor=262323)](https://github.com/wrong-nebula/sculta)

<br/>

<a href="https://jayjay9191.github.io/sculta-studio/">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.png">
    <img src="docs/assets/hero-dark.png" alt="Sculta Studio — OpenCode-inspired Browser 3D Parametric CAD Workbench" width="100%" />
  </picture>
</a>

</div>

## Did the mounting holes move?

A plate grows from 60 to 80 mm. Both exported files open. Only one keeps the holes 8 mm from each end. **[Try Fit Check in your browser](https://jayjay9191.github.io/sculta-studio/fit.html)** or [download the offline HTML](https://github.com/jayjay9191/sculta-studio/raw/refs/heads/main/public/fit.html) to compare three real STL exports, inspect the hole centers and save a JSON report. For automated checks, see the [CLI and supported geometry](fit/README.md).

![Two-hole STL check](docs/assets/fit-en.png)

---

## Why Sculta Studio?

[wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) delivers a pure-Rust headless 3D B-Rep / polyhedral modeling engine (~3 MB SIMD128 WASM) that evaluates watertight solid geometry in milliseconds. **Sculta Studio** brings that kernel to the browser as a complete, zero-backend CAD workbench crafted in the restrained, keyboard-first design language of **OpenCode** (Warm Charcoal Dark & Paper Light themes).

### Key Capabilities

| Module | What You Get |
| :--- | :--- |
| **Live Parametric Sliders & Motion** | Top-level scalar variables (`# @range(min, max, step) @label(...)`) become tactile sliders with **per-parameter `▶` live animation** (watch gears mesh and drive in real time!) + `Alt + ↑/↓` in-editor numeric nudging + WASM eval sparkline telemetry. |
| **CAD-Grade 3D PBR Viewport & Quad View** | Three.js ACES Filmic studio lighting with **4 HDR lighting rigs**, **2×2 Synchronized Quad CAD Viewport (`Q`)** (`TOP / ISO / FRONT / RIGHT` via WebGL scissor), **interactive 3D ViewCube**, **point-to-point 3D caliper measurement (`Δd / ΔX / ΔY / ΔZ`)**, **FDM 45° Overhang Heatmap shader**, **256×256mm PEI Build Plate**, 28° **CAD Crease Edges**, live 3D `Dims`, proportional **Exploded Assembly**, X/Y/Z **Section Cut with visual plane guide**, and **1-Click 4s WebM 360° Video Recorder**. |
| **Engineering Blueprints & Diagnostics** | Instant switch from interactive 3D to Sculta's 1200×900 dimensioned orthographic **Vector SVG Blueprint** or pure-Rust diagnostic renders (`Shaded`, `Section`, `Wire`, `Scale`). |
| **DFM Audit, Mass Estimator & BOM** | Live watertight & non-manifold telemetry, Euler characteristic & genus, wall thickness (`min / median`), bore/boss detection, assembly contact graph (`FlushContact` vs `Intersecting`), **FDM / SLA / CNC Mass & Cost Estimator** (PLA, PETG-CF, Resin, 6061 Aluminum, C360 Brass, 304 Steel, Grade-5 Titanium), and Markdown/CSV **BOM export**. |
| **Editor, Visual Material Studio & Diff** | CodeMirror 6 with `Sculta-Pipe` highlighting, **click-mesh-to-jump-to-code**, **bi-directional Visual PBR Material Inspector** (live color/metallic/roughness sliders sync back to `| mat(...)` source), one-click **Apply Sculta Auto-Fix** (`; fix:`), local `.sculta` open/save (`⌘S`), and **Revision Snapshots with line-level Diff**. |
| **7 Industrial Formats + Asset Drop** | Export `.glb`, analytic B-Rep `.step` (Fusion 360 / SolidWorks), `.3mf` (Bambu / PrusaSlicer), `.stl`, `.obj`, `.svg`, and `.png` 100% locally. Drag-and-drop `.stl` / `.glb` / `.obj` onto the viewport for `load("file.stl")` booleans. |
| **Streaming BYOK AI CAD Copilot** | SSE streaming chat with OpenAI, DeepSeek, OpenRouter, local Ollama, or custom endpoints (keys stay strictly in `localStorage`). Injects live `sculta spec`, validates watertightness in WASM, and auto-repairs failures up to 2 passes. |
| **Offline PWA, Visual Gallery & Embeddable 3D Widget** | Installable offline-ready **PWA Service Worker** (`sw.js`), **Visual 20-Preset Gallery Modal** with rendered thumbnails, **`?embed=1` Interactive 3D `<iframe>` Widget** (with collapsible parameter drawer & `Edit in sculta/studio` link + README Badge generator), **OpenSCAD → Sculta-Pipe Instant Converter**, **1600×1000 Swiss-Industrial Poster Card PNG Export**, instant `EN / 中文` UI toggle, `⌘K` Command Palette, `?` Shortcuts sheet, and stateless URL-hash model sharing. |

---

## Parametric Gallery (20 Fuzz-Tested Assemblies)

Every built-in preset is verified in Vitest against the real `sculta-3d` WASM kernel with `strict: true` — checking **zero assembly collisions (`Intersecting = 0`)** and pushing **every single parametric slider to its `min` and `max` extremes** to guarantee 100% watertight manifold geometry.

| [▶ Turbocharger Impeller](https://jayjay9191.github.io/sculta-studio/?preset=turbo-impeller) | [▶ Planetary Gearset](https://jayjay9191.github.io/sculta-studio/?preset=planetary-gears) | [▶ Geneva Intermittent Drive](https://jayjay9191.github.io/sculta-studio/?preset=geneva-drive) |
| :---: | :---: | :---: |
| ![Turbocharger Impeller](docs/gallery/turbo-impeller-iso.png) | ![Planetary Gearset](docs/gallery/planetary-gears-iso.png) | ![Geneva Drive](docs/gallery/geneva-drive-iso.png) |
| **[▶ Oldham Shaft Coupling](https://jayjay9191.github.io/sculta-studio/?preset=oldham-coupling)** | **[▶ Radial Copper-Core Heatsink](https://jayjay9191.github.io/sculta-studio/?preset=radial-heatsink)** | **[▶ Twisted Sculptural Vessel](https://jayjay9191.github.io/sculta-studio/?preset=twisted-vase)** |
| ![Oldham Coupling](docs/gallery/oldham-coupling-iso.png) | ![Radial Heatsink](docs/gallery/radial-heatsink-iso.png) | ![Twisted Vessel](docs/gallery/twisted-vase-iso.png) |

Plus 14 more built-in assemblies: [Eccentric Cam & Follower](https://jayjay9191.github.io/sculta-studio/?preset=cam-follower), [3-Axis Gyroscope Gimbal](https://jayjay9191.github.io/sculta-studio/?preset=gyro-gimbal), [Meshing Spur Gears](https://jayjay9191.github.io/sculta-studio/?preset=spur-gears), [Anodized CNC Enclosure](https://jayjay9191.github.io/sculta-studio/?preset=anodized-enclosure), [MX Mechanical Keycap](https://jayjay9191.github.io/sculta-studio/?preset=artisan-keycap), [Braun Speaker Grille](https://jayjay9191.github.io/sculta-studio/?preset=acoustic-grille), [5-Hole Mounting Flange](https://jayjay9191.github.io/sculta-studio/?preset=steel-flange), [Titanium Helical Bolt](https://jayjay9191.github.io/sculta-studio/?preset=titanium-bolt), [NEMA-17 Stepper Bracket](https://jayjay9191.github.io/sculta-studio/?preset=stepper-bracket), [Embossed CNC Nameplate](https://jayjay9191.github.io/sculta-studio/?preset=embossed-badge), [Copper Loft Duct](https://jayjay9191.github.io/sculta-studio/?preset=copper-duct), [Exponential Acoustic Horn](https://jayjay9191.github.io/sculta-studio/?preset=acoustic-horn), [Terracotta Studio Mug](https://jayjay9191.github.io/sculta-studio/?preset=terracotta-mug), and [Bauhaus Desk Organizer](https://jayjay9191.github.io/sculta-studio/?preset=bauhaus-organizer).

---

## Architecture

```mermaid
flowchart LR
  UI["React 19 + OpenCode Dual-Theme Shell (EN / 中文)"]
  Editor["CodeMirror 6 + Alt↑↓ Nudge + Swatches & Snapshots"]
  Worker["Dedicated Web Worker (sculta-3d/edge + sculta.wasm)"]
  Viewport["Three.js PBR + Crease Edges + 3D Dims + WebM Recorder"]
  Blueprint["1200x900 SVG Blueprint & Pure-Rust Diagnostics"]
  Audit["Manifold Invariants + Print/CNC Mass & BOM"]
  Copilot["BYOK AI Copilot + Strict WASM Self-Healing"]

  Editor -->|"rAF-coalesced script"| Worker
  Copilot -->|"Generate + Verify"| Worker
  Worker -->|"Zero-copy Transferable GLB"| Viewport
  Worker -->|"SVG / Diagnostic PNG"| Blueprint
  Worker -->|"Invariants / Features / Lint"| Audit
  UI --- Editor
  UI --- Viewport
  UI --- Audit
```

---

## Quick Start

```bash
git clone https://github.com/jayjay9191/sculta-studio.git
cd sculta-studio
npm install
npm run dev
```

### Verification & Static Build

```bash
# Run unit tests + 20-preset collision, OpenSCAD converter & extreme slider boundary WASM tests
npm test

# Re-generate docs/gallery/ studio renders via Sculta WASM
npm run gallery

# Build zero-warning code-split static bundle into dist/
npm run build
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl/Cmd + K` | Open Command Palette |
| `Ctrl/Cmd + Enter` | Evaluate script immediately |
| `Alt + ↑ / ↓` | Increment / decrement numeric literal under editor cursor |
| `1` / `2` / `3` / `4` | Tween camera to Iso / Front / Right / Top view |
| `Q` | Toggle 2×2 Synchronized Quad CAD Viewport |

---

## Contributing & License

- Contributions and new parametric presets are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).
- Powered by [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) (`sculta-3d`).
- Visual design system inspired by [OpenCode](https://opencode.ai).
- Licensed under **GNU General Public License v3.0 or later** ([LICENSE](LICENSE)).
