export function measure(bytes) {
  const check = (ok) => {
    if (!ok) throw Error("Unsupported mesh");
  };
  const v = new DataView(bytes),
    f = (i) => v.getFloat32(i, true);
  const n = v.getUint32(80, true);
  check(n > 0 && n <= 40000 && 84 + n * 50 === v.byteLength);
  const min = [Infinity, Infinity, Infinity],
    max = min.map((x) => -x);
  const faces = [],
    edges = new Map(),
    walls = new Map(),
    graph = new Map();
  for (let i = 0; i < n; i++) {
    const tri = [0, 1, 2].map((j) =>
      min.map((_, k) => {
        const x = f(96 + 50 * i + 12 * j + 4 * k);
        check(Number.isFinite(x) && Math.abs(x) < 10000);
        min[k] = Math.min(x, min[k]);
        max[k] = Math.max(x, max[k]);
        return x;
      }),
    );
    faces.push(tri);
    for (let j = 0; j < 3; j++) {
      const a = tri[j].join(),
        b = tri[(j + 1) % 3].join();
      check(a !== b);
      const key = [a, b].sort().join("|"),
        e = edges.get(key) || [];
      e.push(a);
      edges.set(key, e);
    }
  }
  for (const e of edges.values()) check(e.length === 2 && e[0] !== e[1]);
  const [w, h, t] = max.map((x, i) => x - min[i]);
  check(Math.min(w, h, t) > 0.01);
  let area = [0, 0];
  for (const tri of faces) {
    const side = tri.map((p) => {
      if (Math.abs(p[2] - min[2]) < 1e-8) return 0;
      check(Math.abs(p[2] - max[2]) < 1e-8);
      return 1;
    });
    if (side.every((z) => z === side[0])) {
      const [a, b, c] = tri;
      const s =
        ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      check(side[0] ? s > 0 : s < 0);
      area[side[0]] += Math.abs(s);
      continue;
    }
    const xy = [...new Set(tri.map((p) => p.slice(0, 2).join()))].sort();
    check(xy.length === 2);
    const k = xy.join("|");
    walls.set(k, (walls.get(k) || 0) + 1);
    for (const a of xy) {
      if (!graph.has(a)) graph.set(a, new Set());
      graph.get(a).add(xy.find((b) => b !== a));
    }
  }
  for (const count of walls.values()) check(count === 2);
  const rings = [];
  while (graph.size) {
    const start = graph.keys().next().value,
      ring = [];
    let a = start,
      prev;
    do {
      const next = graph.get(a);
      check(next?.size === 2);
      ring.push(a.split(",").map(Number));
      graph.delete(a);
      [prev, a] = [a, [...next].find((x) => x !== prev)];
    } while (a !== start);
    rings.push(ring);
  }
  check(rings.length === 3);
  const size = (r) =>
    Math.abs(
      r.reduce((sum, [x, y], i) => {
        const [u, v] = r[(i + 1) % r.length];
        return sum + x * v - y * u;
      }, 0) / 2,
    );
  rings.sort((a, b) => size(b) - size(a));
  const [box, l, r] = rings;
  check(Math.abs(size(box) - w * h) < w * h * 1e-6);
  for (const s of area)
    check(Math.abs(s + size(l) + size(r) - w * h) < w * h * 1e-5);
  const holes = [l, r]
    .map((ring) => {
      check(ring.length >= 16);
      const mean = (k) => ring.reduce((s, p) => s + p[k], 0) / ring.length;
      const x = mean(0),
        y = mean(1),
        radius = Math.hypot(ring[0][0] - x, ring[0][1] - y);
      check(radius > 0.01);
      let turn = 0;
      ring.forEach(([a, b], i) => {
        const [u, v] = ring[(i + 1) % ring.length];
        check(Math.abs(Math.hypot(a - x, b - y) - radius) < 0.0005);
        const angle = Math.atan2(
          (a - x) * (v - y) - (b - y) * (u - x),
          (a - x) * (u - x) + (b - y) * (v - y),
        );
        check(Math.abs(Math.abs(angle) - (2 * Math.PI) / ring.length) < 0.002);
        turn += angle;
      });
      check(Math.abs(Math.abs(turn) - 2 * Math.PI) < 0.001);
      check(
        x - radius > min[0] &&
          x + radius < max[0] &&
          y - radius > min[1] &&
          y + radius < max[1],
      );
      return {
        x: x - min[0],
        y: y - min[1],
        d: radius * 2,
        // Minimum chord clearance about the fitted center, distinct from the vertex diameter.
        clearanceDiameter: ring.reduce((best, [a, b], i) => {
          const [u, v] = ring[(i + 1) % ring.length];
          return Math.min(
            best,
            (2 * Math.abs((a - x) * (v - y) - (b - y) * (u - x))) /
              Math.hypot(u - a, v - b),
          );
        }, Infinity),
        segments: ring.length,
      };
    })
    .sort((a, b) => a.x - b.x);
  const pitch = holes[1].x - holes[0].x;
  check(pitch > (holes[0].d + holes[1].d) / 2);
  return { w, h, t, holes, pitch, triangles: n };
}
export function compare(m, s) {
  if (
    !["w", "h", "t", "p", "d", "tol"].every(
      (k) => Number.isFinite(s[k]) && s[k] >= 0.001 && s[k] <= 20000,
    ) ||
    s.p + s.d >= s.w ||
    s.d >= s.h ||
    s.d >= s.p
  )
    throw Error("Invalid target dimensions");
  const coords = m.holes.map((a, i) =>
    Math.hypot(a.x - (s.w + (i ? 1 : -1) * s.p) / 2, a.y - s.h / 2),
  );
  const delta = [
    Math.abs(m.w - s.w),
    Math.abs(m.h - s.h),
    Math.abs(m.t - s.t),
    Math.abs(m.pitch - s.p),
    ...coords,
    ...m.holes.map((a) => Math.abs(a.d - s.d)),
  ];
  return { coords, delta, pass: delta.every((d) => d <= s.tol + 1e-6) };
}
