export interface ParametricField {
  name: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  isInteger: boolean;
  lineIndex: number;
  valueStart: number;
  valueEnd: number;
  hasExplicitRange: boolean;
}

const ASSIGN_RE =
  /^([ \t]*)([a-zA-Z][a-zA-Z0-9_]*)([ \t]*=[ \t]*)(-?\d+(?:\.\d+)?)([ \t]*(?:#(.*))?)$/;

const RANGE_RE = /@range\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?\s*\)/i;
const LABEL_RE = /@label\(\s*([^)]+?)\s*\)/i;

function inferRange(val: number, raw: string): { min: number; max: number; step: number; isInteger: boolean } {
  const dotIdx = raw.indexOf(".");
  const isInteger = dotIdx === -1;

  if (isInteger) {
    if (val === 0) return { min: 0, max: 20, step: 1, isInteger: true };
    if (val < 0) {
      const span = Math.max(10, Math.abs(val) * 2);
      return { min: -span, max: span, step: 1, isInteger: true };
    }
    const min = val <= 4 ? 1 : Math.max(1, Math.floor(val * 0.25));
    const max = val <= 10 ? Math.max(16, val * 3) : Math.ceil(val * 2.5);
    return { min, max, step: 1, isInteger: true };
  }

  const decimals = Math.min(3, raw.length - dotIdx - 1);
  const step = Number((10 ** -decimals).toFixed(decimals));
  if (val === 0) return { min: 0, max: 10, step: Math.max(step, 0.1), isInteger: false };
  if (val < 0) {
    const abs = Math.abs(val);
    return { min: roundNice(-abs * 2.5, decimals), max: roundNice(abs * 2.5, decimals), step, isInteger: false };
  }
  const min = roundNice(Math.max(step, val * 0.2), decimals);
  const max = roundNice(Math.max(val * 2.8, val + step * 10), decimals);
  return { min, max, step, isInteger: false };
}

function roundNice(n: number, decimals: number): number {
  const factor = 10 ** Math.max(0, Math.min(4, decimals));
  return Math.round(n * factor) / factor;
}

function cleanLabel(name: string, comment?: string): string {
  if (comment) {
    const explicit = comment.match(LABEL_RE);
    if (explicit?.[1]) return explicit[1].trim();
    const stripped = comment.replace(RANGE_RE, "").replace(LABEL_RE, "").trim();
    if (stripped.length > 0 && stripped.length <= 36) return stripped;
  }
  return name.replace(/_/g, " ");
}

export function extractParams(code: string): ParametricField[] {
  const lines = code.split(/\r?\n/);
  const seen = new Set<string>();
  const fields: ParametricField[] = [];
  let offset = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(ASSIGN_RE);
    if (m) {
      const [, indent, name, eqPart, rawVal, , comment] = m;
      if (!seen.has(name) && !name.startsWith("_")) {
        seen.add(name);
        const value = Number(rawVal);
        if (Number.isFinite(value)) {
          const rangeMatch = comment?.match(RANGE_RE);
          let min: number;
          let max: number;
          let step: number;
          let isInteger: boolean;
          let hasExplicitRange = false;

          if (rangeMatch) {
            hasExplicitRange = true;
            min = Number(rangeMatch[1]);
            max = Number(rangeMatch[2]);
            if (rangeMatch[3] !== undefined) {
              step = Number(rangeMatch[3]);
              isInteger = Number.isInteger(step) && Number.isInteger(min) && Number.isInteger(max);
            } else {
              const inferred = inferRange(value, rawVal);
              step = inferred.step;
              isInteger = inferred.isInteger;
            }
            if (min > max) [min, max] = [max, min];
            if (!Number.isFinite(step) || step <= 0) step = isInteger ? 1 : 0.1;
          } else {
            const inferred = inferRange(value, rawVal);
            min = inferred.min;
            max = inferred.max;
            step = inferred.step;
            isInteger = inferred.isInteger;
          }

          const valueStart = offset + indent.length + name.length + eqPart.length;
          const valueEnd = valueStart + rawVal.length;

          fields.push({
            name,
            label: cleanLabel(name, comment),
            value,
            min: Math.min(min, value),
            max: Math.max(max, value),
            step,
            isInteger,
            lineIndex: i,
            valueStart,
            valueEnd,
            hasExplicitRange,
          });
        }
      }
    }
    offset += line.length + (code[offset + line.length] === "\r" ? 2 : 1);
  }

  return fields;
}

export function formatParamValue(val: number, step: number, isInteger: boolean): string {
  if (isInteger) return String(Math.round(val));
  const stepStr = String(step);
  const decimals = stepStr.includes(".") ? Math.min(4, stepStr.split(".")[1].length) : 2;
  const fixed = Number(val.toFixed(decimals));
  return Object.is(fixed, -0) ? "0" : String(fixed);
}

export function updateParamInCode(code: string, name: string, nextValue: number): string {
  const fields = extractParams(code);
  const target = fields.find((f) => f.name === name);
  if (!target) return code;
  const formatted = formatParamValue(nextValue, target.step, target.isInteger);
  return code.slice(0, target.valueStart) + formatted + code.slice(target.valueEnd);
}
