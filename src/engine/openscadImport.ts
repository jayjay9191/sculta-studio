/**
 * Lightweight, zero-backend OpenSCAD -> Sculta-Pipe transpiler for common CSG primitives,
 * transforms, and boolean blocks (`cube`, `cylinder`, `sphere`, `translate`, `rotate`,
 * `difference`, `union`, `intersection`).
 */

export interface ConvertResult {
  code: string;
  convertedCount: number;
  notes: string[];
}

function splitTopLevelArgs(argStr: string): string[] {
  const parts: string[] = [];
  let cur = "";
  let depth = 0;
  for (const ch of argStr) {
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (cur.trim()) parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function convertPrimitive(expr: string): string | null {
  const s = expr.trim().replace(/;$/, "");

  // cube([x, y, z], center=...) or cube(n)
  const cubeVec = s.match(/^cube\(\s*\[\s*([^,\]]+)\s*,\s*([^,\]]+)\s*,\s*([^\]]+)\s*\](?:[^)]*)\)$/);
  if (cubeVec) {
    return `box(${cubeVec[1].trim()}, ${cubeVec[2].trim()}, ${cubeVec[3].trim()})`;
  }
  const cubeScalar = s.match(/^cube\(\s*([^,\[\)]+)(?:[^)]*)\)$/);
  if (cubeScalar) {
    const v = cubeScalar[1].trim();
    return `box(${v}, ${v}, ${v})`;
  }

  // sphere(r=...) or sphere(d=...) or sphere(r)
  const sph = s.match(/^sphere\(\s*([^)]*)\)$/);
  if (sph) {
    const args = splitTopLevelArgs(sph[1]);
    let r = "10";
    let segs = "";
    for (const a of args) {
      const kv = a.match(/^([a-zA-Z_$][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
      if (kv) {
        if (kv[1] === "r") r = kv[2].trim();
        else if (kv[1] === "d") r = `(${kv[2].trim()}) / 2`;
        else if (kv[1] === "$fn") segs = `, segs=${kv[2].trim()}`;
      } else {
        r = a;
      }
    }
    return `sphere(${r}${segs})`;
  }

  // cylinder(h=..., r=..., r1=..., r2=..., d=..., $fn=...)
  const cyl = s.match(/^cylinder\(\s*([^)]*)\)$/);
  if (cyl) {
    const args = splitTopLevelArgs(cyl[1]);
    let h = "10";
    let r = "";
    let r1 = "";
    let r2 = "";
    let segs = "";
    const pos: string[] = [];

    for (const a of args) {
      const kv = a.match(/^([a-zA-Z_$][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
      if (kv) {
        const k = kv[1];
        const v = kv[2].trim();
        if (k === "h") h = v;
        else if (k === "r") r = v;
        else if (k === "d") r = `(${v}) / 2`;
        else if (k === "r1") r1 = v;
        else if (k === "r2") r2 = v;
        else if (k === "d1") r1 = `(${v}) / 2`;
        else if (k === "d2") r2 = `(${v}) / 2`;
        else if (k === "$fn") segs = `, segs=${v}`;
      } else {
        pos.push(a);
      }
    }
    if (!r && !r1 && pos.length >= 2) {
      h = pos[0];
      r = pos[1];
    }
    if (r1 && r2) {
      return `cone(${r1}, ${r2}, ${h}${segs})`;
    }
    return `cyl(${r || r1 || "5"}, ${h}${segs})`;
  }

  return null;
}

function convertStatement(raw: string): string | null {
  let s = raw.trim().replace(/;$/, "").trim();
  if (!s) return null;

  const transforms: string[] = [];

  // Peel leading translate([...]) / rotate([...]) / scale([...])
  let peeled = true;
  while (peeled) {
    peeled = false;
    const tr = s.match(
      /^translate\(\s*\[\s*([^,\]]+)\s*,\s*([^,\]]+)\s*,\s*([^\]]+)\s*\]\s*\)\s*(.+)$/s
    );
    if (tr) {
      transforms.push(`move(${tr[1].trim()}, ${tr[2].trim()}, ${tr[3].trim()})`);
      s = tr[4].trim();
      peeled = true;
      continue;
    }
    const rot = s.match(
      /^rotate\(\s*\[\s*([^,\]]+)\s*,\s*([^,\]]+)\s*,\s*([^\]]+)\s*\]\s*\)\s*(.+)$/s
    );
    if (rot) {
      transforms.push(`rot(${rot[1].trim()}, ${rot[2].trim()}, ${rot[3].trim()})`);
      s = rot[4].trim();
      peeled = true;
      continue;
    }
    const sc = s.match(
      /^scale\(\s*\[\s*([^,\]]+)\s*,\s*([^,\]]+)\s*,\s*([^\]]+)\s*\]\s*\)\s*(.+)$/s
    );
    if (sc) {
      transforms.push(`scale(${sc[1].trim()}, ${sc[2].trim()}, ${sc[3].trim()})`);
      s = sc[4].trim();
      peeled = true;
    }
  }

  const prim = convertPrimitive(s);
  if (!prim) return null;
  if (transforms.length === 0) return prim;
  // Inner-most transform applies first in OpenSCAD
  return `${prim} | ${transforms.reverse().join(" | ")}`;
}

export function convertOpenScadToSculta(input: string): ConvertResult {
  const notes: string[] = [];
  // Strip /* ... */ block comments and convert // line comments
  const withoutBlock = input.replace(/\/\*[\s\S]*?\*\//g, "");
  const lines = withoutBlock.split(/\r?\n/);

  const scalarLines: string[] = [];
  const bodyLines: string[] = [];

  for (const rawLine of lines) {
    const noComment = rawLine.replace(/\/\/.*$/, "").trim();
    if (!noComment) continue;
    // Skip $fn global settings with note
    if (/^\$fn\s*=/.test(noComment)) {
      notes.push("Skipped global $fn (Sculta uses per-primitive segs=32 by default).");
      continue;
    }
    // Top-level numeric scalar variable assignment
    const scalar = noComment.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(-?\d+(?:\.\d+)?)\s*;?$/);
    if (scalar) {
      scalarLines.push(`${scalar[1]} = ${scalar[2]}`);
      continue;
    }
    bodyLines.push(noComment);
  }

  const body = bodyLines.join(" ");
  let convertedCount = 0;
  const outParts: string[] = [];

  // Handle top-level difference() { ... }, union() { ... }, intersection() { ... }
  const blockRe = /\b(difference|union|intersection)\s*\(\s*\)\s*\{([^{}]*)\}/g;
  let lastIndex = 0;
  let blockIdx = 0;
  let m: RegExpExecArray | null;

  while ((m = blockRe.exec(body)) !== null) {
    const before = body.slice(lastIndex, m.index).trim();
    if (before) {
      for (const stmt of before.split(";")) {
        const c = convertStatement(stmt);
        if (c) {
          convertedCount++;
          outParts.push(`part_${++blockIdx} = ${c}\n  | mat("steel", color=(0.68, 0.72, 0.78), metallic=0.88, roughness=0.26)`);
        }
      }
    }

    const op = m[1];
    const innerStmts = m[2]
      .split(";")
      .map((s) => convertStatement(s))
      .filter((x): x is string => Boolean(x));

    if (innerStmts.length > 0) {
      convertedCount += innerStmts.length;
      const pipeOp = op === "difference" ? "cut" : op === "intersection" ? "intersect" : "add";
      const [base, ...rest] = innerStmts;
      const chain = [base, ...rest.map((r) => `  | ${pipeOp}(${r})`)].join("\n");
      outParts.push(
        `part_${++blockIdx} = ${chain}\n  | mat("anodized_alu", color=(0.72, 0.75, 0.80), metallic=0.86, roughness=0.28)`
      );
    }

    lastIndex = blockRe.lastIndex;
  }

  const tail = body.slice(lastIndex).trim();
  if (tail) {
    for (const stmt of tail.split(";")) {
      const c = convertStatement(stmt);
      if (c) {
        convertedCount++;
        outParts.push(
          `part_${++blockIdx} = ${c}\n  | mat("steel", color=(0.68, 0.72, 0.78), metallic=0.88, roughness=0.26)`
        );
      }
    }
  }

  if (outParts.length === 0) {
    notes.push("No standard OpenSCAD primitives matched; generated a starter Sculta-Pipe block.");
    outParts.push(
      'part_1 = box(40, 28, 12, z0=0)\n  | bevel(vertical, 3.0, segs=3)\n  | cut(cyl(6, 20, z0=-2))\n  | mat("steel", color=(0.68, 0.72, 0.78), metallic=0.88, roughness=0.26)'
    );
  }

  const header = ['# Converted from OpenSCAD -> Sculta-Pipe', 'units("mm")', ""];
  if (scalarLines.length > 0) {
    header.push(...scalarLines, "");
  }

  return {
    code: [...header, ...outParts].join("\n") + "\n",
    convertedCount,
    notes,
  };
}
