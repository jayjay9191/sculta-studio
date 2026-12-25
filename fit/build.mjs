import { readFileSync as read, writeFileSync } from "node:fs";
import { plate } from "./sample.mjs";
for (const [n, w, p] of [
  ["revA", 60, 44],
  ["stale", 80, 44],
  ["revB", 80, 64],
])
  writeFileSync("fit/" + n + ".stl", plate(w, p));

const samples = Object.fromEntries(
  Object.entries({ a: "revA", bad: "stale", good: "revB" }).map(([k, n]) => [
    k,
    read("fit/" + n + ".stl").toString("base64"),
  ]),
);
writeFileSync(
  "public/fit.html",
  read("fit/template.html", "utf8")
    .replace("/*ENGINE*/", read("fit/measure.mjs", "utf8"))
    .replace(
      "/*INTERFACE*/",
      read("fit/app.mjs", "utf8").replace(
        "SAMPLE_DATA",
        JSON.stringify(samples),
      ),
    ),
);
