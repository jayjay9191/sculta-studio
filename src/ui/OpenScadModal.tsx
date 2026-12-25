import { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Play, X } from "lucide-react";
import { convertOpenScadToSculta } from "../engine/openscadImport";

interface OpenScadModalProps {
  open: boolean;
  onImportCode: (scultaCode: string) => void;
  onClose: () => void;
}

const SAMPLE_OPENSCAD = `// Paste any OpenSCAD CSG snippet
w = 56;
d = 36;
h = 10;

difference() {
  cube([w, d, h], center=true);
  cylinder(h=20, r=8, $fn=36);
  translate([18, 10, 0]) cylinder(h=20, r=3);
  translate([-18, 10, 0]) cylinder(h=20, r=3);
  translate([18, -10, 0]) cylinder(h=20, r=3);
  translate([-18, -10, 0]) cylinder(h=20, r=3);
}`;

export function OpenScadModal({ open, onImportCode, onClose }: OpenScadModalProps) {
  const [scadInput, setScadInput] = useState(SAMPLE_OPENSCAD);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const result = useMemo(() => convertOpenScadToSculta(scadInput), [scadInput]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(10, 9, 9, 0.72)" }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl rounded border overflow-hidden flex flex-col"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-2">
            <ArrowRightLeft size={14} style={{ color: "var(--accent-amber)" }} />
            <div>
              <div className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>
                OpenSCAD → Sculta-Pipe Instant Converter
              </div>
              <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                Convert common OpenSCAD CSG scripts to 15ms Rust WASM with native .STEP &amp; .3MF export
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close OpenSCAD converter"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <span
              className="text-[10px] uppercase tracking-wider font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              OpenSCAD Input
            </span>
            <textarea
              value={scadInput}
              onChange={(e) => setScadInput(e.target.value)}
              rows={13}
              spellCheck={false}
              className="w-full p-2.5 rounded border text-[11.5px] font-mono resize-none focus:outline-none"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] uppercase tracking-wider font-semibold"
                style={{ color: "var(--accent-amber)" }}
              >
                Generated Sculta-Pipe ({result.convertedCount} ops)
              </span>
              {result.notes[0] && (
                <span className="text-[9.5px] truncate max-w-[200px]" style={{ color: "var(--text-muted)" }}>
                  {result.notes[0]}
                </span>
              )}
            </div>
            <textarea
              readOnly
              value={result.code}
              rows={13}
              className="w-full p-2.5 rounded border text-[11.5px] font-mono resize-none focus:outline-none"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
                color: "var(--status-ok)",
              }}
            />
          </div>
        </div>

        <div
          className="px-4 py-3 border-t flex items-center justify-end gap-2"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border text-[11px] cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: "var(--border-hairline)",
              color: "var(--text-secondary)",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onImportCode(result.code);
              onClose();
            }}
            className="px-3.5 py-1.5 rounded text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5 cursor-pointer"
            style={{
              background: "var(--accent-bg)",
              color: "var(--accent-fg)",
            }}
          >
            <Play size={11} />
            Load into Studio
          </button>
        </div>
      </div>
    </div>
  );
}
