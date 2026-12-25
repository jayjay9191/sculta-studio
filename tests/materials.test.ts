import { describe, expect, it } from "vitest";
import { extractPartMaterial, updatePartMaterialInCode } from "../src/engine/materials";

describe("bi-directional PBR material inspector", () => {
  it("extracts color, metallic, and roughness from a named part block and updates in place", () => {
    const code = [
      'units("mm")',
      "flange = box(40, 20, 6)",
      '  | mat("steel", color=(0.50, 0.60, 0.70), metallic=0.90, roughness=0.25)',
      "",
      "bolt = cyl(4, 12)",
    ].join("\n");

    const info = extractPartMaterial(code, "flange");
    expect(info).not.toBeNull();
    expect(info?.matName).toBe("steel");
    expect(info?.metallic).toBeCloseTo(0.9, 2);
    expect(info?.roughness).toBeCloseTo(0.25, 2);

    const updated = updatePartMaterialInCode(code, "flange", {
      hex: "#ff8800",
      metallic: 0.42,
      roughness: 0.65,
    });
    expect(updated).toContain('mat("steel", color=(1.00, 0.53, 0.00), metallic=0.42, roughness=0.65)');
    expect(updated).toContain("bolt = cyl(4, 12)");

    // Appends mat() cleanly when a part has none yet
    const added = updatePartMaterialInCode(code, "bolt", {
      hex: "#d6ab4d",
      metallic: 0.88,
      roughness: 0.24,
      matName: "brass",
    });
    expect(added).toContain('bolt = cyl(4, 12)\n  | mat("brass",');
  });
});
