import { loadSculta } from "sculta-3d";

const engine = await loadSculta();
export function plate(w = 80, p = 64, d = 4, seg = 32, y = 0, h = 10) {
  const session = engine.createSession();
  try {
    const code =
      'units("mm")\nplate = box(' +
      w +
      ",30,6,z0=0)" +
      [-p / 2, p / 2]
        .map(
          (x) =>
            " | cut(cyl(" +
            d / 2 +
            "," +
            h +
            ",segs=" +
            seg +
            ",at=(" +
            x +
            "," +
            y +
            ",3)))",
        )
        .join("");
    const obs = session.eval(code, { dialect: "pipe", strict: true });
    if (!obs.ok) throw Error(JSON.stringify(obs));
    return Buffer.from(session.exportSceneBytes("stl"));
  } finally {
    session.free?.();
  }
}
