import { describe, expect, it } from "vitest";
import { classifyOverhang } from "../src/viewport/overhangMaterial";
import { computeCaliperMeasurement } from "../src/viewport/measureMath";
import { computeLineDiff } from "../src/workspace/diff";

describe("3D overhang classifier, caliper measurement & line diff", () => {
  it("classifies FDM overhang angles accurately while ignoring build-plate bottom faces", () => {
    expect(classifyOverhang(-1.0, 0.0, 0.0)).toBe("safe"); // resting on floor
    expect(classifyOverhang(-0.85, 0.01, 0.0)).toBe("critical"); // >45 deg unsupported
    expect(classifyOverhang(-0.6, 0.01, 0.0)).toBe("caution"); // 30-45 deg
    expect(classifyOverhang(0.0, 0.01, 0.0)).toBe("safe"); // vertical wall
    expect(classifyOverhang(1.0, 0.01, 0.0)).toBe("safe"); // top face
  });

  it("computes 3D caliper Euclidean distance and Sculta Z-up axis components", () => {
    const m = computeCaliperMeasurement({ x: 0, y: 0, z: 0 }, { x: 0.03, y: 0.04, z: 0 }, "mm");
    expect(m.distance).toBeCloseTo(50.0, 4);
    expect(m.dx).toBeCloseTo(30.0, 4);
    expect(m.dz).toBeCloseTo(40.0, 4); // Three Y = Sculta Z
    expect(m.dy).toBeCloseTo(0.0, 4);
  });

  it("computes accurate line-level additions and deletions", () => {
    const diff = computeLineDiff("a = 1\nb = 2\nc = 3", "a = 1\nb = 4\nc = 3\nd = 5");
    expect(diff.filter((d) => d.kind === "del").map((d) => d.text)).toEqual(["b = 2"]);
    expect(diff.filter((d) => d.kind === "add").map((d) => d.text)).toEqual(["b = 4", "d = 5"]);
  });
});
