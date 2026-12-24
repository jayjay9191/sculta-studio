import { describe, expect, it } from "vitest";
import { applyScultaFixes, parseScultaError } from "../src/engine/autofix";

describe("sculta autofix parser", () => {
  it("parses single-line fix and applies while preserving indentation", () => {
    const err = "parse error at line 2: unexpected token '.'; fix: part = box(2, 2, 1) | cut(cyl(0.5, 2))";
    const parsed = parseScultaError(err);
    expect(parsed.line).toBe(2);
    expect(parsed.fixes).toHaveLength(1);

    const code = 'units("mm")\n  part = box(2, 2, 1).cut(cyl(0.5, 2))';
    const { nextCode, applied } = applyScultaFixes(code, parsed);
    expect(applied).toBe(1);
    expect(nextCode).toBe('units("mm")\n  part = box(2, 2, 1) | cut(cyl(0.5, 2))');
  });

  it("parses multi-line fix directives and hints", () => {
    const err =
      "line 1: unknown fn; fix line 1: a = box(1, 1, 1); fix line 2: b = cyl(0.5, 2); hint: use pipe syntax";
    const parsed = parseScultaError(err);
    expect(parsed.fixes).toHaveLength(2);
    expect(parsed.hint).toBe("use pipe syntax");
  });
});
