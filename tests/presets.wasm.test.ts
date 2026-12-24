import { describe, expect, it } from "vitest";
import { loadSculta } from "sculta-3d";
import { MODEL_PRESETS } from "../src/presets/gallery";
import { extractParams, updateParamInCode } from "../src/engine/params";

describe("real Sculta WASM preset & extreme slider boundary verification", () => {
  it("evaluates all 18 gallery presets cleanly with strict=true, watertight geometry, and GLB/SVG/STEP exports", async () => {
    const engine = await loadSculta();
    expect(MODEL_PRESETS.length).toBeGreaterThanOrEqual(18);

    for (const preset of MODEL_PRESETS) {
      const params = extractParams(preset.code);
      expect(params.length, `preset ${preset.id} should expose >= 4 sliders`).toBeGreaterThanOrEqual(4);

      const session = engine.createSession();
      try {
        const obs = session.eval(preset.code, { dialect: "pipe", strict: true });
        expect(obs.ok, `preset ${preset.id} eval failed`).toBe(true);
        const partNames = Object.keys(obs.parts);
        expect(partNames.length, `preset ${preset.id} has no parts`).toBeGreaterThan(0);

        for (const [name, inv] of Object.entries(obs.parts)) {
          expect(inv.watertight, `${preset.id}:${name} not watertight`).toBe(true);
          expect(inv.non_manifold_edges, `${preset.id}:${name} non-manifold`).toBe(0);
          expect(inv.tris, `${preset.id}:${name} empty tris`).toBeGreaterThan(0);
        }

        const lint = session.lint({ profile: "mechanical" });
        const collisions = lint.contacts.filter((c) => c.kind === "Intersecting");
        expect(
          collisions,
          `${preset.id} has assembly part collisions: ${JSON.stringify(collisions)}`
        ).toEqual([]);

        const glb = session.exportSceneBytes("glb");
        expect(glb.byteLength, `${preset.id} GLB empty`).toBeGreaterThan(100);

        const svg = session.exportSceneSvg();
        expect(svg, `${preset.id} SVG invalid`).toContain("<svg");

        const step = session.exportSceneBytes("step");
        expect(step.byteLength, `${preset.id} STEP empty`).toBeGreaterThan(100);
      } finally {
        session.free();
      }
    }
  }, 45000);

  it("keeps every preset strictly watertight when each slider is pushed to min and max bounds", async () => {
    const engine = await loadSculta();

    for (const preset of MODEL_PRESETS) {
      const params = extractParams(preset.code);
      for (const p of params) {
        for (const extreme of [p.min, p.max]) {
          const mutated = updateParamInCode(preset.code, p.name, extreme);
          const session = engine.createSession();
          try {
            const obs = session.eval(mutated, { dialect: "pipe", strict: true });
            expect(obs.ok, `${preset.id} failed at ${p.name}=${extreme}`).toBe(true);
            for (const [partName, inv] of Object.entries(obs.parts)) {
              expect(
                inv.watertight,
                `${preset.id}:${partName} lost watertightness at ${p.name}=${extreme}`
              ).toBe(true);
            }
          } finally {
            session.free();
          }
        }
      }
    }
  }, 60000);
});
