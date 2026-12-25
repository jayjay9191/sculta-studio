export interface PartMaterialInfo {
  partName: string;
  matName: string;
  r: number;
  g: number;
  b: number;
  hex: string;
  metallic: number;
  roughness: number;
  hasExistingMat: boolean;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function rgb01ToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) =>
    Math.round(clamp01(v) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  if (clean.length !== 6) return [0.7, 0.72, 0.76];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number(clamp01(r).toFixed(2)),
    Number(clamp01(g).toFixed(2)),
    Number(clamp01(b).toFixed(2)),
  ];
}

function findPartBlockRange(code: string, partName: string): { start: number; end: number } | null {
  const lines = code.split(/\r?\n/);
  const escaped = partName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const startRe = new RegExp(`^\\s*${escaped}\\s*=`);
  let startLine = -1;

  for (let i = 0; i < lines.length; i++) {
    if (startRe.test(lines[i])) {
      startLine = i;
      break;
    }
  }
  if (startLine === -1) return null;

  let endLine = startLine;
  for (let i = startLine + 1; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed === "" || trimmed.startsWith("#")) break;
    if (/^[a-zA-Z_][a-zA-Z0-9_]*\s*=/.test(trimmed) || /^def\s+/.test(trimmed)) break;
    endLine = i;
  }

  let offset = 0;
  let startOffset = 0;
  let endOffset = code.length;
  for (let i = 0; i < lines.length; i++) {
    const lineLen = lines[i].length;
    const nlLen = code[offset + lineLen] === "\r" ? 2 : 1;
    if (i === startLine) startOffset = offset;
    if (i === endLine) {
      endOffset = offset + lineLen;
      break;
    }
    offset += lineLen + nlLen;
  }

  return { start: startOffset, end: endOffset };
}

const MAT_CALL_RE = /mat\(\s*["']([^"']+)["']((?:[^()]+|\([^()]*\))*)\)/;

export function extractPartMaterial(code: string, partName: string): PartMaterialInfo | null {
  const range = findPartBlockRange(code, partName);
  if (!range) return null;
  const block = code.slice(range.start, range.end);
  const m = block.match(MAT_CALL_RE);
  if (!m) {
    return {
      partName,
      matName: `${partName}_mat`,
      r: 0.72,
      g: 0.74,
      b: 0.78,
      hex: rgb01ToHex(0.72, 0.74, 0.78),
      metallic: 0.6,
      roughness: 0.35,
      hasExistingMat: false,
    };
  }

  const matName = m[1];
  const args = m[2] ?? "";
  const colMatch = args.match(
    /color\s*=\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/
  );
  const metMatch = args.match(/metallic\s*=\s*(-?\d+(?:\.\d+)?)/);
  const roughMatch = args.match(/roughness\s*=\s*(-?\d+(?:\.\d+)?)/);

  const r = colMatch ? clamp01(Number(colMatch[1])) : 0.72;
  const g = colMatch ? clamp01(Number(colMatch[2])) : 0.74;
  const b = colMatch ? clamp01(Number(colMatch[3])) : 0.78;
  const metallic = metMatch ? clamp01(Number(metMatch[1])) : 0.5;
  const roughness = roughMatch ? clamp01(Number(roughMatch[1])) : 0.35;

  return {
    partName,
    matName,
    r,
    g,
    b,
    hex: rgb01ToHex(r, g, b),
    metallic,
    roughness,
    hasExistingMat: true,
  };
}

export function updatePartMaterialInCode(
  code: string,
  partName: string,
  patch: { hex?: string; metallic?: number; roughness?: number; matName?: string }
): string {
  const range = findPartBlockRange(code, partName);
  const current = extractPartMaterial(code, partName);
  if (!range || !current) return code;

  const [r, g, b] = patch.hex ? hexToRgb01(patch.hex) : [current.r, current.g, current.b];
  const metallic = Number(clamp01(patch.metallic ?? current.metallic).toFixed(2));
  const roughness = Number(clamp01(patch.roughness ?? current.roughness).toFixed(2));
  const matName = patch.matName ?? current.matName;

  const replacementCall = `mat("${matName}", color=(${r.toFixed(2)}, ${g.toFixed(2)}, ${b.toFixed(2)}), metallic=${metallic.toFixed(2)}, roughness=${roughness.toFixed(2)})`;
  const block = code.slice(range.start, range.end);

  let nextBlock: string;
  if (MAT_CALL_RE.test(block)) {
    nextBlock = block.replace(MAT_CALL_RE, replacementCall);
  } else {
    nextBlock = `${block}\n  | ${replacementCall}`;
  }

  return code.slice(0, range.start) + nextBlock + code.slice(range.end);
}
