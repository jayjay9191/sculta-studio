import { HighlightStyle, StreamLanguage, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import type { Completion, CompletionContext } from "@codemirror/autocomplete";

const KEYWORDS = new Set([
  "def",
  "for",
  "in",
  "if",
  "else",
  "assert",
  "true",
  "false",
  "units",
  "checkpoint",
  "rollback",
  "del",
  "load",
  "inst",
]);

const BUILTINS = new Set([
  // Primitives
  "box",
  "cyl",
  "cone",
  "sphere",
  "icosphere",
  "torus",
  "revolve",
  "arc_tube",
  "tube",
  "extrude2d",
  "pipe",
  "gear",
  "loft",
  "facets",
  "thread",
  "sweep",
  "text3d",
  "rect2d",
  "circle2d",
  "ellipse2d",
  "slot2d",
  "regpoly2d",
  // Operations
  "add",
  "cut",
  "intersect",
  "union",
  "smooth_add",
  "smooth_cut",
  "smooth_intersect",
  "bevel",
  "shell",
  "subsurf",
  "move",
  "rot",
  "scale",
  "mirror",
  "align",
  "align_z0",
  "on",
  "mat",
  "repair",
  "decimate",
  "array",
  "radial",
  "deform",
  "fillet2d",
  "chamfer2d",
  "offset2d",
  "union2d",
  "cut2d",
  "intersect2d",
  // Queries & Math
  "range",
  "sin",
  "cos",
  "tan",
  "asin",
  "acos",
  "atan",
  "atan2",
  "sqrt",
  "abs",
  "min",
  "max",
  "clamp",
  "floor",
  "ceil",
  "round",
  "pow",
  "rand",
  "len",
  "sum",
  "deg",
  "rad",
  "pi",
  "section",
  "section_loops",
  "section_area",
  "clearance",
  "grounded",
  "connected",
  "volume",
  "features",
]);

const SELECTORS = new Set([
  "vertical",
  "top_rim",
  "bottom_rim",
  "outer_rim",
  "top",
  "bottom",
  "sides",
  "all",
  "x",
  "y",
  "z",
]);

export const scultaLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null;

    // Comments
    if (stream.match("#")) {
      stream.skipToEnd();
      return "comment";
    }

    // Strings
    if (stream.match(/"([^"\\]|\\.)*"/) || stream.match(/'([^'\\]|\\.)*'/)) {
      return "string";
    }

    // Numbers
    if (stream.match(/^-?\d+(?:\.\d+)?/)) {
      return "number";
    }

    // Pipe and comparison operators
    if (stream.match(/^(\||==|!=|<=|>=|\/\/|[+\-*/%=<>])/)) {
      return "operator";
    }

    // Identifiers / keywords
    if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_]*/)) {
      const word = stream.current();
      if (KEYWORDS.has(word)) return "keyword";
      if (BUILTINS.has(word)) return "function";
      if (SELECTORS.has(word)) return "atom";
      if (stream.peek() === "=") return "variableName";
      return "variableName";
    }

    stream.next();
    return null;
  },
});

export const openCodeHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: "var(--syntax-kw)", fontWeight: "500" },
    { tag: tags.function(tags.variableName), color: "var(--syntax-fn)", fontWeight: "500" },
    { tag: tags.standard(tags.variableName), color: "var(--syntax-fn)" },
    { tag: tags.atom, color: "var(--syntax-prop)" },
    { tag: tags.number, color: "var(--syntax-num)" },
    { tag: tags.string, color: "var(--syntax-str)" },
    { tag: tags.operator, color: "var(--syntax-op)" },
    { tag: tags.comment, color: "var(--syntax-comment)", fontStyle: "italic" },
  ])
);

const STATIC_COMPLETIONS: Completion[] = [
  { label: "box", type: "function", detail: "box(sx, sy, sz, at=, z0=)" },
  { label: "cyl", type: "function", detail: "cyl(r, h, segs=32, axis=z, at=, z0=)" },
  { label: "cone", type: "function", detail: "cone(r0, r1, h, segs=32)" },
  { label: "sphere", type: "function", detail: "sphere(r, segs=32, rings=)" },
  { label: "icosphere", type: "function", detail: "icosphere(r, subdiv=1)" },
  { label: "torus", type: "function", detail: "torus(R, r, segs=32)" },
  { label: "pipe", type: "function", detail: "pipe(ro, ri, h)" },
  { label: "gear", type: "function", detail: "gear(teeth, module=1.0, h=1.0, bore=0)" },
  { label: "thread", type: "function", detail: "thread(r0, r1, pitch, turns)" },
  { label: "loft", type: "function", detail: "loft([(z, [(x,y),...]), ...], segs=32)" },
  { label: "revolve", type: "function", detail: "revolve([(r, z), ...], segs=32)" },
  { label: "arc_tube", type: "function", detail: "arc_tube(center=, rx=, rz=, start=, end=, r=)" },
  { label: "extrude2d", type: "function", detail: "extrude2d(pts, z0, z1, holes=)" },
  { label: "text3d", type: "function", detail: 'text3d("TEXT", height=0.5, depth=0.1)' },
  { label: "cut", type: "method", detail: "| cut(tool, at=)" },
  { label: "add", type: "method", detail: "| add(tool, at=)" },
  { label: "intersect", type: "method", detail: "| intersect(tool)" },
  { label: "smooth_add", type: "method", detail: "| smooth_add(tool, k=)" },
  { label: "smooth_cut", type: "method", detail: "| smooth_cut(tool, k=)" },
  { label: "bevel", type: "method", detail: "| bevel(vertical|top_rim, radius, segs=)" },
  { label: "shell", type: "method", detail: "| shell(thickness, open_top=false)" },
  { label: "mat", type: "method", detail: '| mat("name", color=(r,g,b), metallic=, roughness=)' },
  { label: "move", type: "method", detail: "| move(dx, dy, dz)" },
  { label: "rot", type: "method", detail: "| rot(rx, ry, rz)" },
  { label: "align_z0", type: "method", detail: "| align_z0(z)" },
  { label: "repair", type: "method", detail: "| repair()" },
  { label: "units", type: "keyword", detail: 'units("mm" | "cm" | "m" | "in")' },
  { label: "load", type: "keyword", detail: 'load("uploaded_file.stl")' },
  { label: "vertical", type: "constant", detail: "edge selector" },
  { label: "top_rim", type: "constant", detail: "edge selector" },
  { label: "bottom_rim", type: "constant", detail: "edge selector" },
];

export function scultaCompletionSource(context: CompletionContext) {
  const word = context.matchBefore(/[a-zA-Z_][a-zA-Z0-9_]*/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  return {
    from: word.from,
    options: STATIC_COMPLETIONS,
    validFor: /^[a-zA-Z0-9_]*$/,
  };
}
