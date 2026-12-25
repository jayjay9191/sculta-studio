import { describe, expect, it } from "vitest";
import { loadSculta } from "sculta-3d";
import { convertOpenScadToSculta } from "../src/engine/openscadImport";

describe("OpenSCAD -> Sculta-Pipe transpiler", () => {
  it("converts difference/cube/cylinder/translate into valid watertight Sculta-Pipe verified in WASM", async () => {
    const scad = `
      w = 50;
      d = 30;
      h = 10;
      difference() {
        cube([w, d, h], center=true);
        cylinder(h=20, r=7, $fn=32);
        translate([16, 8, 0]) cylinder(h=20, r=2.5);
      }
    `;

    const res = convertOpenScadToSculta(scad);
    expect(res.convertedCount).toBe(3);
    expect(res.code).toContain("box(w, d, h)");
    expect(res.code).toContain("cut(cyl(7, 20, segs=32))");
    expect(res.code).toContain("move(16, 8, 0)");

    const engine = await loadSculta();
    const session = engine.createSession();
    try {
      const obs = session.eval(res.code, { dialect: "pipe", strict: true });
      expect(obs.ok).toBe(true);
      expect(obs.parts.part_1.watertight).toBe(true);
      expect(obs.parts.part_1.non_manifold_edges).toBe(0);
    } finally {
      session.free();
    }
  });
});
