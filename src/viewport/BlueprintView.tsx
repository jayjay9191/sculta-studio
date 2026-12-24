import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import type { ScultaView } from "sculta-3d";
import { getScultaClient } from "../engine/client";
import type { DiagnosticMode } from "../engine/protocol";

interface BlueprintViewProps {
  mode: "blueprint" | "diagnostic";
  code: string;
  strict: boolean;
  evalNonce: number;
}

const DIAG_MODES: { id: DiagnosticMode; label: string }[] = [
  { id: "shaded", label: "Shaded" },
  { id: "section", label: "Section" },
  { id: "wire", label: "Wire" },
  { id: "scale", label: "Scale" },
];

const DIAG_VIEWS: { id: ScultaView; label: string }[] = [
  { id: "quad", label: "Quad" },
  { id: "iso", label: "Iso" },
  { id: "front", label: "Frt" },
  { id: "right", label: "Rgt" },
  { id: "top", label: "Top" },
];

export function BlueprintView({ mode, code, strict, evalNonce }: BlueprintViewProps) {
  const [svg, setSvg] = useState<string>("");
  const [pngUrl, setPngUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [diagMode, setDiagMode] = useState<DiagnosticMode>("section");
  const [diagView, setDiagView] = useState<ScultaView>("quad");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let createdUrl = "";

    async function run() {
      setLoading(true);
      setError(null);
      try {
        const client = getScultaClient();
        if (mode === "blueprint") {
          const res = await client.renderBlueprintSvg(code, strict);
          if (!cancelled) {
            setSvg(res.svg);
            setElapsedMs(res.elapsedMs);
          }
        } else {
          const res = await client.renderDiagnosticPng({
            code,
            strict,
            view: diagView,
            mode: diagMode,
            size: 1024,
          });
          if (!cancelled) {
            const blob = new Blob([res.bytes as BlobPart], { type: "image/png" });
            createdUrl = URL.createObjectURL(blob);
            setPngUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return createdUrl;
            });
            setElapsedMs(res.elapsedMs);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [mode, code, strict, evalNonce, diagMode, diagView, refreshTick]);

  useEffect(() => {
    return () => {
      if (pngUrl) URL.revokeObjectURL(pngUrl);
    };
  }, [pngUrl]);

  const svgDataUrl = useMemo(() => {
    if (!svg) return "";
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [svg]);

  const handleDownload = () => {
    const a = document.createElement("a");
    if (mode === "blueprint" && svg) {
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = "sculta-blueprint.svg";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (mode === "diagnostic" && pngUrl) {
      a.href = pngUrl;
      a.download = `sculta-${diagMode}-${diagView}.png`;
      a.click();
    }
  };

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden select-none"
      style={{ background: "var(--bg-viewport)" }}
    >
      {/* Sub-toolbar */}
      <div
        className="min-h-9 px-3 py-1 flex flex-wrap items-center justify-between border-b shrink-0 gap-2"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {mode === "blueprint" ? (
            <span
              className="text-[10px] uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              1200×900 Dimensioned Blueprint (SVG)
            </span>
          ) : (
            <>
              <div className="flex items-center gap-0.5">
                {DIAG_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDiagMode(m.id)}
                    className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-[3px] cursor-pointer whitespace-nowrap"
                    style={{
                      background: diagMode === m.id ? "var(--accent-bg)" : "transparent",
                      color: diagMode === m.id ? "var(--accent-fg)" : "var(--text-secondary)",
                      fontWeight: diagMode === m.id ? 600 : 400,
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="w-px h-3.5 shrink-0" style={{ background: "var(--border-hairline)" }} />
              <div className="flex items-center gap-0.5">
                {DIAG_VIEWS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setDiagView(v.id)}
                    className="px-1.5 py-0.5 text-[10px] uppercase tracking-wider rounded-[3px] cursor-pointer whitespace-nowrap"
                    style={{
                      color: diagView === v.id ? "var(--accent-amber)" : "var(--text-muted)",
                      background: diagView === v.id ? "var(--accent-amber-soft)" : "transparent",
                    }}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {elapsedMs !== null && (
            <span
              className="text-[10px] tabular-nums mr-1"
              style={{ color: "var(--text-muted)" }}
            >
              {elapsedMs.toFixed(1)}ms
            </span>
          )}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
            title="Zoom Out"
          >
            <ZoomOut size={12} />
          </button>
          <span
            className="text-[10px] tabular-nums w-9 text-center"
            style={{ color: "var(--text-secondary)" }}
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
            title="Zoom In"
          >
            <ZoomIn size={12} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
            title="Reset Zoom"
          >
            <RotateCcw size={12} />
          </button>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
            title="Re-render"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="ml-1 px-2 py-1 text-[10px] uppercase tracking-wider rounded-[3px] flex items-center gap-1 cursor-pointer border"
            style={{
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
              background: "var(--bg-elevated)",
            }}
          >
            <Download size={11} />
            Save
          </button>
        </div>
      </div>

      {/* Render sheet */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-5">
        {error ? (
          <div
            className="max-w-lg px-4 py-3 rounded border text-xs"
            style={{
              background: "var(--status-err-soft)",
              borderColor: "var(--status-err)",
              color: "var(--status-err)",
            }}
          >
            {error}
          </div>
        ) : loading && !svg && !pngUrl ? (
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            Rendering via Sculta pure-Rust WASM...
          </div>
        ) : mode === "blueprint" && svgDataUrl ? (
          <img
            src={svgDataUrl}
            alt="Sculta Engineering Blueprint"
            draggable={false}
            className="rounded border transition-transform duration-150 bg-white select-none pointer-events-none"
            style={{
              borderColor: "var(--border-strong)",
              transform: `scale(${zoom})`,
              transformOrigin: "center center",
              maxWidth: "100%",
              maxHeight: "100%",
            }}
          />
        ) : mode === "diagnostic" && pngUrl ? (
          <img
            src={pngUrl}
            alt={`Sculta Diagnostic Render (${diagMode})`}
            draggable={false}
            className="rounded border transition-transform duration-150 select-none pointer-events-none"
            style={{
              borderColor: "var(--border-strong)",
              transform: `scale(${zoom})`,
              transformOrigin: "center center",
              maxWidth: "100%",
              maxHeight: "100%",
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
