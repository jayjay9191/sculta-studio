import { describe, expect, it } from "vitest";
import type { ScultaInvariants } from "sculta-3d";
import {
  estimateAssemblyMass,
  formatBomCsv,
  formatBomMarkdown,
  volumeToCm3,
} from "../src/inspector/manufacturing";
import { createSnapshot, saveProjectEntry } from "../src/workspace/storage";

function mockStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe("manufacturing mass estimator & workspace storage", () => {
  it("converts mm3 to cm3 and computes accurate CNC aluminum mass and BOM outputs", () => {
    expect(volumeToCm3(1000, "mm")).toBeCloseTo(1.0, 5);
    expect(volumeToCm3(1, "cm")).toBeCloseTo(1.0, 5);

    const fakePart = {
      volume: 10000, // 10 cm3 in mm3
      size: [20, 25, 20],
      tris: 240,
      watertight: true,
    } as unknown as ScultaInvariants;

    const est = estimateAssemblyMass({ block: fakePart }, "mm", "alu-6061");
    expect(est.totalVolumeCm3).toBeCloseTo(10.0, 4);
    expect(est.totalMassGrams).toBeCloseTo(27.0, 3); // 10 cm3 * 2.70 g/cm3

    const csv = formatBomCsv({ block: fakePart }, "mm", "alu-6061");
    expect(csv).toContain('"block",20.00,25.00,20.00,10.000,27.00,240,YES');

    const md = formatBomMarkdown({ block: fakePart }, "mm", "alu-6061");
    expect(md).toContain("27.0 g");
  });

  it("persists local projects and deduplicates consecutive snapshots", () => {
    const store = mockStorage();
    const { projects, saved } = saveProjectEntry("My Gearbox", "a = box(1,1,1)", undefined, store);
    expect(projects).toHaveLength(1);
    expect(saved.name).toBe("My Gearbox");

    const s1 = createSnapshot("a = box(1,1,1)", 1, "Initial", store);
    expect(s1).toHaveLength(1);
    // Identical consecutive code is deduplicated
    const s2 = createSnapshot("a = box(1,1,1)", 1, "Duplicate", store);
    expect(s2).toHaveLength(1);
    const s3 = createSnapshot("a = box(2,2,2)", 1, "Scaled", store);
    expect(s3).toHaveLength(2);
  });
});
