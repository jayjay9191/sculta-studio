import { Box, Crosshair, Eye, EyeOff, Focus, Trash2, Upload } from "lucide-react";
import type { ScultaInvariants } from "sculta-3d";
import type { ScenePartState } from "../viewport/sceneController";

interface PartsTreeProps {
  parts: Record<string, ScultaInvariants>;
  unit: string;
  partState: ScenePartState;
  uploadedAssets: string[];
  onSelectPart: (name: string | null) => void;
  onHoverPart: (name: string | null) => void;
  onToggleHide: (name: string) => void;
  onToggleIsolate: (name: string) => void;
  onFocusPart: (name: string) => void;
  onUploadAsset: (file: File) => void;
  onRemoveAsset: (name: string) => void;
}

export function PartsTree({
  parts,
  unit,
  partState,
  uploadedAssets,
  onSelectPart,
  onHoverPart,
  onToggleHide,
  onToggleIsolate,
  onFocusPart,
  onUploadAsset,
  onRemoveAsset,
}: PartsTreeProps) {
  const entries = Object.entries(parts);

  return (
    <div className="flex flex-col h-full overflow-y-auto select-none">
      {/* Scene parts */}
      <div className="p-3 flex flex-col gap-1.5">
        <div className="flex items-center justify-between mb-1">
          <span
            className="text-[10px] uppercase tracking-[0.09em] font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            Scene Graph ({entries.length})
          </span>
          {partState.isolated && (
            <button
              type="button"
              onClick={() => onToggleIsolate(partState.isolated!)}
              className="text-[10px] px-1.5 py-0.5 rounded cursor-pointer"
              style={{
                background: "var(--accent-amber-soft)",
                color: "var(--accent-amber)",
              }}
            >
              Show All
            </button>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="py-6 text-center text-[11px]" style={{ color: "var(--text-muted)" }}>
            No named parts in scene.
          </div>
        ) : (
          entries.map(([name, inv]) => {
            const isSelected = partState.selected === name;
            const isHidden = partState.hidden.has(name);
            const isIsolated = partState.isolated === name;

            return (
              <div
                key={name}
                onClick={() => onSelectPart(isSelected ? null : name)}
                onMouseEnter={() => onHoverPart(name)}
                onMouseLeave={() => onHoverPart(null)}
                className="group rounded border px-2.5 py-2 transition-colors cursor-pointer"
                style={{
                  background: isSelected ? "var(--bg-elevated)" : "transparent",
                  borderColor: isSelected ? "var(--accent-amber)" : "var(--border-hairline)",
                  opacity: isHidden ? 0.5 : 1,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Box
                      size={12}
                      strokeWidth={1.6}
                      style={{
                        color: inv.watertight ? "var(--status-ok)" : "var(--status-err)",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      className="text-[11.5px] font-medium truncate"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {name}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onFocusPart(name)}
                      title="Focus camera on part"
                      className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Crosshair size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleIsolate(name)}
                      title={isIsolated ? "Exit isolate" : "Isolate part"}
                      className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{
                        color: isIsolated ? "var(--accent-amber)" : "var(--text-muted)",
                      }}
                    >
                      <Focus size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHide(name)}
                      title={isHidden ? "Show part" : "Hide part"}
                      className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{
                        color: isHidden ? "var(--text-muted)" : "var(--text-secondary)",
                      }}
                    >
                      {isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                    </button>
                  </div>
                </div>

                {/* Compact specs row */}
                <div
                  className="mt-1.5 flex items-center justify-between text-[10px] tabular-nums"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span>
                    {inv.size[0].toFixed(1)}×{inv.size[1].toFixed(1)}×{inv.size[2].toFixed(1)} {unit}
                  </span>
                  <span>{inv.tris.toLocaleString()} tris</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Mounted local assets */}
      <div
        className="mt-auto border-t p-3 flex flex-col gap-2"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-center justify-between">
          <span
            className="text-[10px] uppercase tracking-[0.09em] font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            WASM Assets ({uploadedAssets.length})
          </span>
          <label
            className="text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <Upload size={10} />
            Mount
            <input
              type="file"
              accept=".stl,.glb,.obj"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadAsset(file);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {uploadedAssets.length === 0 ? (
          <div className="text-[10.5px]" style={{ color: "var(--text-muted)" }}>
            Drop .STL / .GLB / .OBJ onto viewport to use{" "}
            <code style={{ color: "var(--syntax-str)" }}>load(&quot;file.stl&quot;)</code>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {uploadedAssets.map((name) => (
              <div
                key={name}
                className="flex items-center justify-between px-2 py-1 rounded border text-[10.5px]"
                style={{
                  borderColor: "var(--border-hairline)",
                  background: "var(--bg-elevated)",
                }}
              >
                <span className="truncate" style={{ color: "var(--text-primary)" }}>
                  {name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAsset(name)}
                  className="p-0.5 hover:text-[var(--status-err)] cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                  title="Unmount asset"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
