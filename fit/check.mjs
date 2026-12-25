import { test } from "node:test";
import assert from "node:assert/strict";
import { measure, compare } from "./measure.mjs";
import { plate } from "./sample.mjs";
const spec = { w: 80, h: 30, t: 6, p: 64, d: 4, tol: 0.1 };
// Independent mesh: two rectangular annuli, no CAD kernel or shared triangulation.
function fixture({
  w = 80,
  h = 30,
  t = 6,
  p = 64,
  d = 4,
  dx = 0,
  dy = 0,
  oy = 0,
  off = 0,
  scale = 1,
} = {}) {
  const faces = [];
  function quad(a, b, c, d) {
    faces.push([a, b, c], [a, c, d]);
  }
  for (let half = 0; half < 2; half++) {
    const edge = (i) => {
      const u = (i % 8) / 8;
      const [x, y] = [
        [u, 0],
        [1, u],
        [1 - u, 1],
        [0, 1 - u],
      ][Math.floor(i / 8) % 4];
      return [off + ((x + half) * w) / 2, off + y * h];
    };
    const circle = (i) => {
      const a = -Math.PI * 0.75 + (i * Math.PI) / 16;
      return [
        off + w / 2 + ((half ? 1 : -1) * p) / 2 + dx + (d / 2) * Math.cos(a),
        off + h / 2 + dy + half * oy + (d / 2) * Math.sin(a) * scale,
      ];
    };
    for (let i = 0; i < 32; i++) {
      const [a, b, c, d] = [edge(i), edge(i + 1), circle(i + 1), circle(i)];
      const [A, B, C, D] = [a, b, c, d].map((q) => [...q, t + off]);
      const [aa, bb, cc, dd] = [a, b, c, d].map((q) => [...q, off]);
      quad(A, B, C, D);
      quad(dd, cc, bb, aa);
      quad(cc, dd, D, C);
      if (a[0] !== off + w / 2 || b[0] !== off + w / 2) quad(aa, bb, B, A);
    }
  }
  const buf = new ArrayBuffer(84 + faces.length * 50),
    v = new DataView(buf);
  v.setUint32(80, faces.length, true);
  faces.forEach((face, i) =>
    face.flat().forEach((x, j) => v.setFloat32(96 + i * 50 + 4 * j, x, true)),
  );
  return buf;
}
for (const [name, args] of Object.entries({
  stale: { p: 44 },
  offset: { dx: 1 },
  y: { dy: 1 },
  one: { oy: 1 },
  width: { w: 82 },
  height: { h: 32 },
  thin: { t: 5 },
  wide: { d: 5 },
  narrow: { d: 3 },
  drift: { dx: 0.08, dy: 0.08 },
}))
  test(name, () =>
    assert.equal(compare(measure(fixture(args)), spec).pass, false),
  );
for (const args of [{}, { off: 15 }, { off: -23 }, { dx: 0.05 }, { p: 64.09 }])
  test("within tolerance " + JSON.stringify(args), () =>
    assert.equal(compare(measure(fixture(args)), spec).pass, true),
  );
for (const seg of [16, 32, 64, 128])
  for (const p of [44, 64])
    test("Sculta " + seg + " / " + p, () => {
      const m = measure(Uint8Array.from(plate(80, p, 4, seg)).buffer);
      assert.ok(
        Math.abs(m.holes[0].clearanceDiameter - 4 * Math.cos(Math.PI / seg)) <
          0.001,
      );
      assert.ok(Math.abs(m.pitch - p) < 0.001);
      assert.equal(compare(m, spec).pass, p === 64);
    });
test("reject ellipse", () =>
  assert.throws(() => measure(fixture({ scale: 1.1 }))));
test("reject truncated", () =>
  assert.throws(() => measure(fixture().slice(0, -1))));
test("reject broken edge", () => {
  const b = fixture();
  new DataView(b).setFloat32(96, 1, true);
  assert.throws(() => measure(b));
});
test("reject invalid float", () => {
  const b = fixture();
  new DataView(b).setFloat32(96, NaN, true);
  assert.throws(() => measure(b));
});
test("reject enclosed cavity", () => {
  const b = Uint8Array.from(plate(80, 64, 4, 32, 0, 4)).buffer;
  assert.throws(() => measure(b));
});
