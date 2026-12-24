import { useEffect, useRef, useState } from "react";
import {
  Box,
  Camera,
  Eye,
  Grid3X3,
  Layers,
  Maximize2,
  Orbit,
  Pentagon,
  Ruler,
  Scissors,
  Upload,
  Video,
} from "lucide-react";
import {
  SceneController,
  type CameraPreset,
  type ClipAxis,
  type DimensionLabel2D,
  type ScenePartState,
  type ShadingMode,
} from "./sceneController";

interface ThreeViewportProps {
  glbBuffer: ArrayBuffer | null;
  resetCameraNonce: number;
  theme: "dark" | "light";
  unit: string;
  isEvaluating: boolean;
  isStale: boolean;
  partState: ScenePartState;
  focusPartRequest: { name: string; nonce: number } | null;
  cameraPresetRequest: { preset: CameraPreset; nonce: number } | null;
  onSelectPart: (name: string | null) => void;
  onPartsDiscovered: (names: string[]) => void;
  onUploadAsset: (file: File) => void;
}

const SHADING_OPTIONS: { id: ShadingMode; label: string }[] = [
  { id: "studio", label: "PBR" },
  { id: "clay", label: "Clay" },
  { id: "wireframe", label: "Wire" },
  { id: "xray", label: "X-Ray" },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string; key: string }[] = [
  { id: "iso", label: "ISO", key: "1" },
  { id: "front", label: "FRT", key: "2" },
  { id: "right", label: "RGT", key: "3" },
  { id: "top", label: "TOP", key: "4" },
];

export function ThreeViewport({
  glbBuffer,
  resetCameraNonce,
  theme,
  unit,
  isEvaluating,
  isStale,
  partState,
  focusPartRequest,
  cameraPresetRequest,
  onSelectPart,
  onPartsDiscovered,
  onUploadAsset,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const lastResetNonceRef = useRef<number>(resetCameraNonce);

  const [shading, setShading] = useState<ShadingMode>("studio");
  const [showGrid, setShowGrid] = useState(true);
  const [showEdges, setShowEdges] = useState(true);
  const [showDimensions, setShowDimensions] = useState(false);
  const [turntable, setTurntable] = useState(false);
  const [ortho, setOrtho] = useState(false);
  const [explode, setExplode] = useState(0);
  const [clipAxis, setClipAxis] = useState<ClipAxis>("none");
  const [clipPosition, setClipPosition] = useState(0.5);
  const [showControlsPopover, setShowControlsPopover] = useState<"explode" | "clip" | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [dimLabels, setDimLabels] = useState<DimensionLabel2D[]>([]);
  const [recordingSec, setRecordingSec] = useState<number | null>(null);

  const onSelectPartRef = useRef(onSelectPart);
  onSelectPartRef.current = onSelectPart;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ctrl = new SceneController(
      el,
      {
        theme,
        shading,
        showGrid,
        showEdges,
        showDimensions,
        turntable,
        unit,
        explode,
        clipAxis,
        clipPosition,
        ortho,
      },
      (name) => onSelectPartRef.current(name),
      (labels) => setDimLabels(labels)
    );
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.updateOptions({
      theme,
      shading,
      showGrid,
      showEdges,
      showDimensions,
      turntable,
      unit,
      explode,
      clipAxis,
      clipPosition,
      ortho,
    });
    if (!showDimensions) {
      setDimLabels([]);
    }
  }, [
    theme,
    shading,
    showGrid,
    showEdges,
    showDimensions,
    turntable,
    unit,
    explode,
    clipAxis,
    clipPosition,
    ortho,
  ]);

  useEffect(() => {
    controllerRef.current?.updatePartState(partState);
  }, [partState]);

  useEffect(() => {
    if (!glbBuffer || !controllerRef.current) return;
    const shouldReset = resetCameraNonce !== lastResetNonceRef.current;
    lastResetNonceRef.current = resetCameraNonce;
    let cancelled = false;
    controllerRef.current
      .loadGlb(glbBuffer, shouldReset)
      .then((names) => {
        if (!cancelled) onPartsDiscovered(names);
      })
      .catch((err) => {
        console.error("[ThreeViewport] GLB parse failed:", err);
      });
    return () => {
      cancelled = true;
    };
  }, [glbBuffer, resetCameraNonce, onPartsDiscovered]);

  useEffect(() => {
    if (focusPartRequest && controllerRef.current) {
      controllerRef.current.focusPart(focusPartRequest.name);
    }
  }, [focusPartRequest]);

  useEffect(() => {
    if (cameraPresetRequest && controllerRef.current) {
      controllerRef.current.setCameraPreset(cameraPresetRequest.preset);
    }
  }, [cameraPresetRequest]);

  const handleSnapshot = () => {
    const url = controllerRef.current?.captureSnapshotDataUrl();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "sculta-studio-viewport.png";
    a.click();
  };

  const handleRecordClip = async () => {
    if (!controllerRef.current || recordingSec !== null) return;
    setRecordingSec(4.0);
    try {
      const blob = await controllerRef.current.recordTurntableVideo(4000, (rem) => {
        setRecordingSec(rem);
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sculta-360-showcase.webm";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error("[ThreeViewport] Video capture error:", err);
    } finally {
      setRecordingSec(null);
    }
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: "var(--bg-viewport)" }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file && /\.(stl|glb|obj)$/i.test(file.name)) {
          onUploadAsset(file);
        }
      }}
    >
      {/* WebGL Canvas mount */}
      <div
        ref={containerRef}
        className="w-full h-full transition-opacity duration-150"
        style={{ opacity: isStale ? 0.55 : 1 }}
      />

      {/* Live 3D Dimension Callout Labels */}
      {showDimensions &&
        dimLabels.map((lbl) =>
          lbl.visible ? (
            <div
              key={lbl.axis}
              className="absolute z-10 px-1.5 py-0.5 rounded border text-[10px] font-semibold tabular-nums pointer-events-none whitespace-nowrap"
              style={{
                left: 0,
                top: 0,
                transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -50%)`,
                background: "var(--bg-surface)",
                borderColor: "var(--accent-amber)",
                color: "var(--text-primary)",
                boxShadow: "0 2px 8px rgba(0,0,0,0.28)",
              }}
            >
              <span style={{ color: "var(--accent-amber)" }}>{lbl.axis}</span>{" "}
              {lbl.text.slice(2)}
            </div>
          ) : null
        )}

      {/* Drag & drop overlay for .stl/.glb/.obj assets */}
      {isDragOver && (
        <div
          className="absolute inset-3 z-30 flex flex-col items-center justify-center gap-2 rounded border border-dashed pointer-events-none"
          style={{
            background: "rgba(20, 18, 18, 0.78)",
            borderColor: "var(--accent-amber)",
            color: "var(--text-primary)",
          }}
        >
          <Upload size={20} strokeWidth={1.6} style={{ color: "var(--accent-amber)" }} />
          <div className="text-xs font-medium tracking-wide uppercase">
            Drop .STL / .GLB / .OBJ to Mount in WASM
          </div>
          <div className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
            Reference in Sculta-Pipe via load(&quot;filename.stl&quot;)
          </div>
        </div>
      )}

      {/* Top-left subtle telemetry overlay */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 pointer-events-none">
        {recordingSec !== null && (
          <span
            className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border flex items-center gap-1.5 tabular-nums"
            style={{
              background: "var(--status-err-soft)",
              borderColor: "var(--status-err)",
              color: "var(--status-err)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full animate-ping"
              style={{ background: "var(--status-err)" }}
            />
            REC 360° · {recordingSec.toFixed(1)}s
          </span>
        )}
        {isEvaluating && (
          <span
            className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border flex items-center gap-1.5"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--accent-amber)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ background: "var(--accent-amber)" }}
            />
            evaluating
          </span>
        )}
        {isStale && (
          <span
            className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border"
            style={{
              background: "var(--status-err-soft)",
              borderColor: "var(--status-err)",
              color: "var(--status-err)",
            }}
          >
            stale geometry · fix script error
          </span>
        )}
        {partState.isolated && (
          <span
            className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border"
            style={{
              background: "var(--accent-amber-soft)",
              borderColor: "var(--accent-amber)",
              color: "var(--accent-amber)",
            }}
          >
            isolated: {partState.isolated}
          </span>
        )}
      </div>

      {/* Top-right camera preset strip */}
      <div
        className="absolute top-3 right-3 z-10 flex items-center rounded border overflow-hidden whitespace-nowrap"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        {CAMERA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => controllerRef.current?.setCameraPreset(p.id)}
            title={`${p.label} View (Key ${p.key})`}
            className="px-2 py-1 text-[10px] tracking-wider hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            {p.label}
          </button>
        ))}
        <div className="w-px h-3.5" style={{ background: "var(--border-hairline)" }} />
        <button
          type="button"
          onClick={() => setOrtho((v) => !v)}
          title="Toggle Orthographic / Perspective"
          className="px-2 py-1 text-[10px] tracking-wider transition-colors cursor-pointer"
          style={{
            color: ortho ? "var(--accent-amber)" : "var(--text-secondary)",
            background: ortho ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          {ortho ? "ORTHO" : "PERSP"}
        </button>
        <div className="w-px h-3.5" style={{ background: "var(--border-hairline)" }} />
        <button
          type="button"
          onClick={() => controllerRef.current?.fitToView(true)}
          title="Fit Model to View"
          aria-label="Fit Model to View"
          className="px-2 py-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          style={{ color: "var(--text-secondary)" }}
        >
          <Maximize2 size={12} strokeWidth={1.7} />
        </button>
      </div>

      {/* Popover for Explode / Section Plane */}
      {showControlsPopover && (
        <div
          className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 px-3 py-2.5 rounded border w-72"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-strong)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          {showControlsPopover === "explode" ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
                <span style={{ color: "var(--text-secondary)" }}>Exploded Assembly</span>
                <span className="tabular-nums" style={{ color: "var(--accent-amber)" }}>
                  {Math.round(explode * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="oc-slider"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Section Cut Plane
                </span>
                <div className="flex items-center gap-1">
                  {(["none", "x", "y", "z"] as ClipAxis[]).map((axis) => (
                    <button
                      key={axis}
                      type="button"
                      onClick={() => setClipAxis(axis)}
                      className="px-1.5 py-0.5 text-[10px] uppercase rounded border cursor-pointer"
                      style={{
                        borderColor:
                          clipAxis === axis ? "var(--accent-amber)" : "var(--border-hairline)",
                        color: clipAxis === axis ? "var(--accent-amber)" : "var(--text-secondary)",
                        background:
                          clipAxis === axis ? "var(--accent-amber-soft)" : "transparent",
                      }}
                    >
                      {axis === "none" ? "OFF" : axis}
                    </button>
                  ))}
                </div>
              </div>
              {clipAxis !== "none" && (
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={clipPosition}
                    onChange={(e) => setClipPosition(Number(e.target.value))}
                    className="oc-slider"
                  />
                  <span
                    className="text-[10px] tabular-nums w-8 text-right"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {Math.round(clipPosition * 100)}%
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bottom floating CAD micro-toolbar */}
      <div
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-0.5 p-1 rounded border whitespace-nowrap"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        {/* Shading mode segmented control */}
        <div className="flex items-center">
          {SHADING_OPTIONS.map((opt) => {
            const active = shading === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setShading(opt.id)}
                className="px-2 py-1 text-[10px] uppercase tracking-wider rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  background: active ? "var(--accent-bg)" : "transparent",
                  color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="w-px h-4 mx-1 shrink-0" style={{ background: "var(--border-hairline)" }} />

        <button
          type="button"
          onClick={() =>
            setShowControlsPopover((p) => (p === "explode" ? null : "explode"))
          }
          title="Exploded View"
          className="px-2 py-1 text-[10px] uppercase tracking-wider rounded-[3px] flex items-center gap-1 transition-colors cursor-pointer hover:bg-[var(--bg-hover)] whitespace-nowrap"
          style={{
            color:
              explode > 0 || showControlsPopover === "explode"
                ? "var(--accent-amber)"
                : "var(--text-secondary)",
            background: explode > 0 ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Layers size={12} strokeWidth={1.6} />
          Explode
        </button>

        <button
          type="button"
          onClick={() => setShowControlsPopover((p) => (p === "clip" ? null : "clip"))}
          title="Cross-Section Clipping Plane"
          className="px-2 py-1 text-[10px] uppercase tracking-wider rounded-[3px] flex items-center gap-1 transition-colors cursor-pointer hover:bg-[var(--bg-hover)] whitespace-nowrap"
          style={{
            color:
              clipAxis !== "none" || showControlsPopover === "clip"
                ? "var(--accent-amber)"
                : "var(--text-secondary)",
            background: clipAxis !== "none" ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Scissors size={12} strokeWidth={1.6} />
          Section
        </button>

        <button
          type="button"
          onClick={() => setShowDimensions((d) => !d)}
          title="Toggle Live 3D Dimension Callouts"
          aria-label="Toggle Live 3D Dimensions"
          className="px-2 py-1 text-[10px] uppercase tracking-wider rounded-[3px] flex items-center gap-1 transition-colors cursor-pointer hover:bg-[var(--bg-hover)] whitespace-nowrap"
          style={{
            color: showDimensions ? "var(--accent-amber)" : "var(--text-secondary)",
            background: showDimensions ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Ruler size={12} strokeWidth={1.6} />
          Dims
        </button>

        <div className="w-px h-4 mx-1 shrink-0" style={{ background: "var(--border-hairline)" }} />

        <button
          type="button"
          onClick={() => setShowEdges((e) => !e)}
          title="Toggle CAD Crease Edge Outlines"
          aria-label="Toggle CAD Crease Edges"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{ color: showEdges ? "var(--text-primary)" : "var(--text-muted)" }}
        >
          <Pentagon size={12} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={() => setShowGrid((g) => !g)}
          title="Toggle Reference Grid"
          aria-label="Toggle Reference Grid"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{ color: showGrid ? "var(--text-primary)" : "var(--text-muted)" }}
        >
          <Grid3X3 size={12} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={() => setTurntable((t) => !t)}
          title="Toggle 360° Turntable Showcase Rotation"
          aria-label="Toggle Turntable Rotation"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            color: turntable ? "var(--accent-amber)" : "var(--text-secondary)",
            background: turntable ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Orbit size={12} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={handleSnapshot}
          title="Save Viewport PNG Snapshot"
          aria-label="Save Viewport PNG Snapshot"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Camera size={12} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={handleRecordClip}
          disabled={recordingSec !== null}
          title="Record 4-Second 360° Turntable Video (.webm) for X / GitHub"
          aria-label="Record 360 Turntable Clip"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)] disabled:opacity-50"
          style={{
            color: recordingSec !== null ? "var(--status-err)" : "var(--text-secondary)",
          }}
        >
          <Video size={12} strokeWidth={1.6} />
        </button>
      </div>

      {/* Empty state */}
      {!glbBuffer && !isEvaluating && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none"
          style={{ color: "var(--text-muted)" }}
        >
          <Box size={24} strokeWidth={1.4} />
          <div className="text-xs">Write Sculta-Pipe code to synthesize geometry</div>
        </div>
      )}

      {/* Subtle corner badge showing click-to-select tip (only on ultra-wide to avoid touching toolbar) */}
      <div
        className="absolute top-3 left-3 z-0 hidden 2xl:flex items-center gap-1 text-[10px] pointer-events-none"
        style={{
          color: "var(--text-muted)",
          opacity: isEvaluating || isStale || partState.isolated || recordingSec !== null ? 0 : 0.85,
        }}
      >
        <Eye size={11} strokeWidth={1.5} />
        <span>Click mesh to inspect · Drop STL/GLB</span>
      </div>
    </div>
  );
}
