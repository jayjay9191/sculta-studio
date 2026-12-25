import { useEffect, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import type { ScultaExportFormat } from "sculta-3d";
import { getScultaClient } from "../engine/client";

interface ExportModalProps {
  open: boolean;
  code: string;
  strict: boolean;
  partNames: string[];
  modelSlug: string;
  onClose: () => void;
}

const FORMATS: {
  id: ScultaExportFormat;
  ext: string;
  mime: string;
  title: string;
  desc: string;
}[] = [
  {
    id: "glb",
    ext: "glb",
    mime: "model/gltf-binary",
    title: "glTF Binary (.glb)",
    desc: "Multi-part PBR materials ready for Three.js, Blender & web viewers",
  },
  {
    id: "step",
    ext: "step",
    mime: "application/step",
    title: "Analytic CAD B-Rep (.step)",
    desc: "AP214 solid CAD exchange for Fusion 360, SolidWorks & FreeCAD",
  },
  {
    id: "3mf",
    ext: "3mf",
    mime: "model/3mf",
    title: "3D Manufacturing (.3mf)",
    desc: "Unit-preserving watertight package for Bambu Studio, PrusaSlicer & Orca",
  },
  {
    id: "stl",
    ext: "stl",
    mime: "model/stl",
    title: "Stereolithography (.stl)",
    desc: "Universal binary triangle mesh for 3D printing & CAM",
  },
  {
    id: "obj",
    ext: "obj",
    mime: "text/plain",
    title: "Wavefront (.obj)",
    desc: "Multi-object ASCII mesh preserving named groups",
  },
  {
    id: "svg",
    ext: "svg",
    mime: "image/svg+xml",
    title: "Engineering Blueprint (.svg)",
    desc: "1200×900 dimensioned orthographic vector technical drawing",
  },
  {
    id: "png",
    ext: "png",
    mime: "image/png",
    title: "4-View Studio Render (.png)",
    desc: "1024px quad-view shaded studio sheet from pure-Rust renderer",
  },
];

export function ExportModal({
  open,
  code,
  strict,
  partNames,
  modelSlug,
  onClose,
}: ExportModalProps) {
  const [target, setTarget] = useState<string>("__scene__");
  const [busyFormat, setBusyFormat] = useState<ScultaExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = async (fmt: (typeof FORMATS)[number]) => {
    setBusyFormat(fmt.id);
    setError(null);
    try {
      const client = getScultaClient();
      const bytes = await client.exportModel({
        code,
        strict,
        format: fmt.id,
        scene: target === "__scene__",
        part: target === "__scene__" ? undefined : target,
        size: 1024,
        view: "quad",
      });

      const blob = new Blob([bytes as BlobPart], { type: fmt.mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const suffix = target === "__scene__" ? modelSlug : `${modelSlug}-${target}`;
      a.href = url;
      a.download = `${suffix}.${fmt.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyFormat(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(10, 9, 9, 0.65)" }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl rounded border overflow-hidden flex flex-col"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div>
            <div className="text-[12.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
              Export Watertight Geometry
            </div>
            <div className="text-[10.5px]" style={{ color: "var(--text-muted)" }}>
              Compiled 100% locally in browser WebAssembly · zero server upload
            </div>
          </div>
          <button
            type="button"
            aria-label="Close export modal"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Scope selector */}
        <div
          className="px-4 py-2.5 border-b flex items-center justify-between gap-3"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <span className="text-[10.5px] uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
            Export Target
          </span>
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="px-2.5 py-1 rounded border text-[11px] focus:outline-none"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <option value="__scene__">Full Scene ({partNames.length} parts)</option>
            {partNames.map((name) => (
              <option key={name} value={name}>
                Single Part: {name}
              </option>
            ))}
          </select>
        </div>

        {/* Format cards */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
          {FORMATS.map((fmt) => {
            const loading = busyFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                disabled={busyFormat !== null}
                onClick={() => handleExport(fmt)}
                className="p-3 rounded border text-left flex flex-col gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer disabled:opacity-50"
                style={{
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                    {fmt.title}
                  </span>
                  {loading ? (
                    <Loader2 size={13} className="animate-spin" style={{ color: "var(--accent-amber)" }} />
                  ) : (
                    <Download size={12} style={{ color: "var(--accent-amber)" }} />
                  )}
                </div>
                <span className="text-[10.5px] font-sans-prose" style={{ color: "var(--text-secondary)" }}>
                  {fmt.desc}
                </span>
              </button>
            );
          })}
        </div>

        <a href="./fit.html" target="_blank" rel="noopener" className="px-4 py-2 border-t text-xs" style={{color: "var(--accent-amber)",borderColor:"var(--border-hairline)"}}>
          Fit Check · Verify a two-hole plate STL ↗
        </a>
        {error && (
          <div
            className="px-4 py-2.5 border-t text-[11px]"
            style={{
              background: "var(--status-err-soft)",
              borderColor: "var(--status-err)",
              color: "var(--status-err)",
            }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
