#!/usr/bin/env node
import { readFileSync, statSync } from "node:fs";
import { measure, compare } from "./measure.mjs";
const [file, ...args] = process.argv.slice(2);
try {
  if (!file || args.length !== 6)
    throw Error(
      "Usage: node fit/cli.mjs plate.stl width height thickness pitch diameter tolerance",
    );
  if (!statSync(file).isFile() || statSync(file).size > 2000084)
    throw Error("Expected a file up to 40000 triangles");
  const [w, h, t, p, d, tol] = args.map(Number),
    target = { w, h, t, p, d, tol };
  const measured = measure(Uint8Array.from(readFileSync(file)).buffer);
  const result = compare(measured, target);
  console.log(
    JSON.stringify(
      {
        units: "mm",
        target,
        measured,
        ...result,
        deltaOrder: [
          "width",
          "height",
          "thickness",
          "pitch",
          "leftCenter",
          "rightCenter",
          "leftDiameter",
          "rightDiameter",
        ],
      },
      null,
      2,
    ),
  );
  process.exitCode = result.pass ? 0 : 1;
} catch (e) {
  console.error(JSON.stringify({ error: e.message }));
  process.exitCode = 2;
}
