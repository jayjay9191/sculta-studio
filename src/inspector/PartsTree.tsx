import { useMemo } from "react";
import { Box, Crosshair, Eye, EyeOff, Focus, Palette, Trash2, Upload } from "lucide-react";
import type { ScultaInvariants } from "sculta-3d";
import type { ScenePartState } from "../viewport/sceneController";
import { extractPartMaterial } from "../engine/materials";

interface PartsTreeProps {
  parts: Record<string, ScultaInvariants>;
  code: string;
  unit: string;
  partState: ScenePartState;
  uploadedAssets: string[];
  onSelectPart: (name: string | null) => void;
  onHoverPart: (name: string | null) => void;
  onToggleHide: (name: string) => void;
  onToggleIsolate: (name: string) => void;
  onFocusPart: (name: string) => void;
  onUpdatePartMaterial: (
    partName: string,
    patch: { hex?: string; metallic?: number; roughness?: number; matName?: string }
  ) => void;
  onUploadAsset: (file: File) => void;
  onRemoveAsset: (name: string) => void;
}

const QUICK_ALLOYS = [
  { label: "Steel", matName: "brushed_steel", hex: "#a3b0c2", metallic: 0.92, roughness: 0.22 },
  { label: "Brass", matName: "machined_brass", hex: "#d6ab4d", metallic: 0.88, roughness: 0.26 },
  { label: "Copper", matName: "spun_copper", hex: "#d17a4d", metallic: 0.90, roughness: 0.24 },
  { label: "Slate", matName: "anodized_slate", hex: "#385259", metallic: 0.78, roughness: 0.32 },
  { label: "Obsidian", matName: "matte_obsidian", hex: "#242429", metallic: 0.55, roughness: 0.42 },
  { label: "Ceramic", matName: "raw_terracotta", hex: "#bd6140", metallic: 0.02, roughness: 0.72 },
];

export function PartsTree({
  parts,
  code,
  unit,
  partState,
  uploadedAssets,
  onSelectPart,
  onHoverPart,
  onToggleHide,
  onToggleIsolate,
  onFocusPart,
  onUpdatePartMaterial,
  onUploadAsset,
  onRemoveAsset,
}: PartsTreeProps) {
  const entries = Object.entries(parts);
  const selectedMat = useMemo(
    () => (partState.selected ? extractPartMaterial(code, partState.selected) : null),
    [code, partState.selected]
  );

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

      {/* Bi-directional Visual PBR Material Editor for Selected Part */}
      {selectedMat && (
        <div
          className="mx-3 mb-3 p-2.5 rounded border flex flex-col gap-2"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--accent-amber)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1"
              style={{ color: "var(--accent-amber)" }}
            >
              <Palette size={11} />
              Material · {selectedMat.partName}
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <span className="text-[10px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                {selectedMat.hex}
              </span>
              <input
                type="color"
                aria-label="Part base color"
                value={selectedMat.hex}
                onChange={(e) =>
                  onUpdatePartMaterial(selectedMat.partName, { hex: e.target.value })
                }
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
              />
            </label>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] tabular-nums">
              <span style={{ color: "var(--text-secondary)" }}>Metallic</span>
              <span style={{ color: "var(--text-primary)" }}>{selectedMat.metallic.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={selectedMat.metallic}
              onChange={(e) =>
                onUpdatePartMaterial(selectedMat.partName, { metallic: Number(e.target.value) })
              }
              className="oc-slider"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] tabular-nums">
              <span style={{ color: "var(--text-secondary)" }}>Roughness</span>
              <span style={{ color: "var(--text-primary)" }}>{selectedMat.roughness.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.95}
              step={0.02}
              value={selectedMat.roughness}
              onChange={(e) =>
                onUpdatePartMaterial(selectedMat.partName, { roughness: Number(e.target.value) })
              }
              className="oc-slider"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 pt-0.5">
            {QUICK_ALLOYS.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() =>
                  onUpdatePartMaterial(selectedMat.partName, {
                    hex: a.hex,
                    metallic: a.metallic,
                    roughness: a.roughness,
                    matName: a.matName,
                  })
                }
                className="px-1.5 py-1 rounded border text-[9.5px] flex items-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: "var(--border-hairline)",
                  background: "var(--bg-surface)",
                  color: "var(--text-secondary)",
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: a.hex }}
                />
                <span className="truncate">{a.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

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
