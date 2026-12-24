import { describe, expect, it } from "vitest";
import { extractParams, updateParamInCode } from "../src/engine/params";

describe("parametric scalar extractor", () => {
  it("extracts explicit @range and @label annotations cleanly", () => {
    const code = [
      'units("mm")',
      "z1 = 12 # @range(8, 24, 1) @label(Pinion Teeth)",
      "m = 2.0 # @range(1.0, 4.0, 0.25) @label(Module mm)",
      "cd = m * z1 / 2",
      "_tmp = 5",
    ].join("\n");

    const params = extractParams(code);
    expect(params).toHaveLength(2);
    expect(params[0]).toMatchObject({
      name: "z1",
      label: "Pinion Teeth",
      value: 12,
      min: 8,
      max: 24,
      step: 1,
      isInteger: true,
    });
    expect(params[1]).toMatchObject({
      name: "m",
      label: "Module mm",
      value: 2,
      min: 1,
      max: 4,
      step: 0.25,
      isInteger: false,
    });
  });

  it("updates scalar values in-place without disturbing comments or formatting", () => {
    const code = "w = 80.0   # @range(40, 120, 2) @label(Width)\nh = 10 # height";
    const next = updateParamInCode(code, "w", 96);
    expect(next).toBe("w = 96   # @range(40, 120, 2) @label(Width)\nh = 10 # height");
  });
});
