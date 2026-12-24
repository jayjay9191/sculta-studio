import type { ScultaInvariants } from "sculta-3d";
import type { RenderTelemetry } from "../viewport/sceneController";

interface StatusBarProps {
  wasmReady: boolean;
  isEvaluating: boolean;
  hasError: boolean;
  elapsedMs: number | null;
  evalHistoryMs: number[];
  telemetry: RenderTelemetry | null;
  unit: string;
  parts: Record<string, ScultaInvariants>;
  onOpenShortcuts: () => void;
}

export function StatusBar({
  wasmReady,
  isEvaluating,
  hasError,
  elapsedMs,
  evalHistoryMs,
  telemetry,
  unit,
  parts,
  onOpenShortcuts,
}: StatusBarProps) {
  const partList = Object.values(parts);
  const totalTris = partList.reduce((acc, p) => acc + p.tris, 0);
  const allWatertight =
    partList.length > 0 && partList.every((p) => p.watertight && p.non_manifold_edges === 0);

  const maxHist = Math.max(20, ...evalHistoryMs);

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
          <div className="flex items-center gap-1.5 shrink-0" title="Recent WASM evaluation times (ms)">
            <span>
              <span style={{ color: "var(--text-muted)" }}>eval </span>
              <span style={{ color: "var(--text-primary)" }}>{elapsedMs.toFixed(1)}ms</span>
            </span>
            {evalHistoryMs.length > 1 && (
              <svg
                width={evalHistoryMs.length * 4}
                height={12}
                viewBox={`0 0 ${evalHistoryMs.length * 4} 12`}
                className="hidden sm:block"
                aria-hidden="true"
              >
                {evalHistoryMs.map((ms, idx) => {
                  const h = Math.max(2, Math.round((ms / maxHist) * 11));
                  const isLast = idx === evalHistoryMs.length - 1;
                  return (
                    <rect
                      key={idx}
                      x={idx * 4}
                      y={12 - h}
                      width={2.5}
                      height={h}
                      rx={0.5}
                      fill={isLast ? "var(--accent-amber)" : "var(--border-strong)"}
                    />
                  );
                })}
              </svg>
            )}
          </div>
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
            <span className="hidden lg:inline" style={{ color: "var(--text-muted)" }}>
              unit: <span style={{ color: "var(--text-secondary)" }}>{unit}</span>
            </span>
            {telemetry && (
              <span className="hidden xl:inline" style={{ color: "var(--text-muted)" }}>
                draw: <span style={{ color: "var(--text-secondary)" }}>{telemetry.calls}</span>
              </span>
            )}
          </>
        )}
      </div>

      <div className="hidden md:flex items-center gap-3 shrink-0" style={{ color: "var(--text-muted)" }}>
        <span>⌘K Palette</span>
        <span>Alt↑↓ Nudge</span>
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="hover:text-[var(--text-primary)] cursor-pointer transition-colors"
          title="Open keyboard shortcuts (?)"
        >
          ? Shortcuts
        </button>
        <span>GPL-3.0 · Sculta</span>
      </div>
    </footer>
  );
}
