import type { ScultaInvariants } from "sculta-3d";

interface StatusBarProps {
  wasmReady: boolean;
  isEvaluating: boolean;
  hasError: boolean;
  elapsedMs: number | null;
  unit: string;
  parts: Record<string, ScultaInvariants>;
}

export function StatusBar({
  wasmReady,
  isEvaluating,
  hasError,
  elapsedMs,
  unit,
  parts,
}: StatusBarProps) {
  const partList = Object.values(parts);
  const totalTris = partList.reduce((acc, p) => acc + p.tris, 0);
  const allWatertight =
    partList.length > 0 && partList.every((p) => p.watertight && p.non_manifold_edges === 0);

  return (
    <footer
      className="h-[26px] px-3 border-t flex items-center justify-between text-[10.5px] shrink-0 select-none tabular-nums"
      style={{
        background: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
        color: "var(--text-secondary)",
      }}
    >
      <div className="flex items-center gap-3 min-w-0 overflow-hidden">
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: !wasmReady
                ? "var(--text-muted)"
                : hasError
                  ? "var(--status-err)"
                  : isEvaluating
                    ? "var(--accent-amber)"
                    : "var(--status-ok)",
            }}
          />
          <span style={{ color: "var(--text-primary)" }}>
            {!wasmReady ? "WASM INIT" : hasError ? "EVAL ERR" : isEvaluating ? "SOLVING" : "WASM 0.5.0"}
          </span>
        </div>

        {elapsedMs !== null && (
          <span>
            <span style={{ color: "var(--text-muted)" }}>eval </span>
            <span style={{ color: "var(--text-primary)" }}>{elapsedMs.toFixed(1)}ms</span>
          </span>
        )}

        {partList.length > 0 && (
          <>
            <span
              className="px-1.5 py-px rounded text-[9.5px] font-semibold uppercase"
              style={{
                background: allWatertight ? "var(--status-ok-soft)" : "var(--status-err-soft)",
                color: allWatertight ? "var(--status-ok)" : "var(--status-err)",
              }}
            >
              {allWatertight ? "WT OK" : "NON-MANIFOLD"}
            </span>
            <span className="hidden sm:inline">
              {partList.length} {partList.length === 1 ? "part" : "parts"} ·{" "}
              {totalTris.toLocaleString()} tris
            </span>
            <span className="hidden md:inline" style={{ color: "var(--text-muted)" }}>
              unit: <span style={{ color: "var(--text-secondary)" }}>{unit}</span>
            </span>
          </>
        )}
      </div>

      <div className="hidden md:flex items-center gap-3 shrink-0" style={{ color: "var(--text-muted)" }}>
        <span>⌘K Palette</span>
        <span>⌘↵ Eval</span>
        <span>1-4 Views</span>
        <span>GPL-3.0 · Powered by Sculta</span>
      </div>
    </footer>
  );
}
