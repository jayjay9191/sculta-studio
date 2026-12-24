export interface ScultaFixPatch {
  line: number | null;
  replacement: string;
}

export interface ParsedScultaError {
  raw: string;
  summary: string;
  line: number | null;
  fixes: ScultaFixPatch[];
  hint: string | null;
}

export function parseScultaError(rawError: string): ParsedScultaError {
  const raw = rawError.trim();

  // Extract first mentioned 1-based line number
  const lineMatch = raw.match(/\bline\s+(\d+)\b/i);
  const primaryLine = lineMatch ? Number(lineMatch[1]) : null;

  // Split out trailing `; hint: ...`, `; next: ...`, `; fix line N: ...`, `; fix: ...`
  const fixes: ScultaFixPatch[] = [];
  let hint: string | null = null;

  const segments = raw.split(/;\s+(?=(?:fix(?:\s+line\s+\d+)?|hint|next):)/i);
  const summary = segments[0]?.trim() || raw;

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i].trim();
    const fixLineMatch = seg.match(/^fix\s+line\s+(\d+):\s*(.+)$/is);
    if (fixLineMatch) {
      fixes.push({
        line: Number(fixLineMatch[1]),
        replacement: fixLineMatch[2].trim(),
      });
      continue;
    }
    const fixSingleMatch = seg.match(/^fix:\s*(.+)$/is);
    if (fixSingleMatch) {
      fixes.push({
        line: primaryLine,
        replacement: fixSingleMatch[1].trim(),
      });
      continue;
    }
    const hintMatch = seg.match(/^hint:\s*(.+)$/is);
    if (hintMatch) {
      hint = hintMatch[1].trim();
    }
  }

  return {
    raw,
    summary,
    line: primaryLine,
    fixes,
    hint,
  };
}

export function applyScultaFixes(code: string, parsed: ParsedScultaError): { nextCode: string; applied: number } {
  if (parsed.fixes.length === 0) return { nextCode: code, applied: 0 };

  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  const lines = code.split(/\r?\n/);
  let applied = 0;

  for (const fix of parsed.fixes) {
    if (fix.line !== null && fix.line >= 1 && fix.line <= lines.length) {
      const idx = fix.line - 1;
      const indent = lines[idx].match(/^[ \t]*/)?.[0] ?? "";
      lines[idx] = `${indent}${fix.replacement}`;
      applied++;
    } else if (lines.length === 1) {
      lines[0] = fix.replacement;
      applied++;
    }
  }

  return {
    nextCode: lines.join(eol),
    applied,
  };
}
