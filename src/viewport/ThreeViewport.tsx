import { useEffect, useRef, useState } from "react";
import {
  Box,
  Camera,
  Crosshair,
  Flame,
  Grid3X3,
  ImageDown,
  Layers,
  Maximize2,
  Orbit,
  Pentagon,
  Printer,
  Ruler,
  Scissors,
  SunMedium,
  Upload,
  Video,
  X,
} from "lucide-react";
import type { ScultaInvariants } from "sculta-3d";
import type { ParametricField } from "../engine/params";
import { renderStudioPosterPng } from "./posterExport";
import {
  SceneController,
  type CameraPreset,
  type ClipAxis,
  type DimensionLabel2D,
  type LightingPreset,
  type MeasureOverlay2D,
  type RenderTelemetry,
  type ScenePartState,
  type ShadingMode,
} from "./sceneController";
import { ViewCube } from "./ViewCube";

interface ThreeViewportProps {
  glbBuffer: ArrayBuffer | null;
  resetCameraNonce: number;
  theme: "dark" | "light";
  unit: string;
  quadView: boolean;
  isEvaluating: boolean;
  isStale: boolean;
  partState: ScenePartState;
  modelTitle?: string;
  elapsedMs?: number | null;
  parts?: Record<string, ScultaInvariants>;
  params?: ParametricField[];
  focusPartRequest: { name: string; nonce: number } | null;
  cameraPresetRequest: { preset: CameraPreset; nonce: number } | null;
  onToggleQuadView: () => void;
  onSelectPart: (name: string | null) => void;
  onPartsDiscovered: (names: string[]) => void;
  onUploadAsset: (file: File) => void;
  onTelemetry?: (stats: RenderTelemetry) => void;
}

const SHADING_OPTIONS: { id: ShadingMode; label: string; title: string }[] = [
  { id: "studio", label: "PBR", title: "ACES Filmic PBR Studio Shading" },
  { id: "clay", label: "Clay", title: "Matte Sculpting Clay" },
  { id: "wireframe", label: "Wire", title: "Triangle Mesh Wireframe" },
  { id: "xray", label: "X-Ray", title: "Translucent X-Ray Inspection" },
  { id: "overhang", label: "45°", title: "FDM 3D Print Overhang Heatmap (>45° Red, 30-45° Amber)" },
];

const LIGHTING_PRESETS: { id: LightingPreset; label: string }[] = [
  { id: "studio", label: "Neutral" },
  { id: "warm", label: "Warm" },
  { id: "cool", label: "Cool" },
  { id: "dramatic", label: "Rim" },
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
  quadView,
  isEvaluating,
  isStale,
  partState,
  modelTitle = "Sculta Studio Model",
  elapsedMs = null,
  parts = {},
  params = [],
  focusPartRequest,
  cameraPresetRequest,
  onToggleQuadView,
  onSelectPart,
  onPartsDiscovered,
  onUploadAsset,
  onTelemetry,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const viewCubeRef = useRef<HTMLDivElement | null>(null);
  const lastResetNonceRef = useRef<number>(resetCameraNonce);

  const [shading, setShading] = useState<ShadingMode>("studio");
  const [lighting, setLighting] = useState<LightingPreset>("studio");
  const [showGrid, setShowGrid] = useState(true);
  const [showBuildPlate, setShowBuildPlate] = useState(false);
  const [showEdges, setShowEdges] = useState(true);
  const [showDimensions, setShowDimensions] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [turntable, setTurntable] = useState(false);
  const [ortho, setOrtho] = useState(false);
  const [explode, setExplode] = useState(0);
  const [clipAxis, setClipAxis] = useState<ClipAxis>("none");
  const [clipPosition, setClipPosition] = useState(0.5);
  const [showControlsPopover, setShowControlsPopover] = useState<
    "explode" | "clip" | "lighting" | null
  >(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [dimLabels, setDimLabels] = useState<DimensionLabel2D[]>([]);
  const [measureOverlay, setMeasureOverlay] = useState<MeasureOverlay2D | null>(null);
  const [measurePointCount, setMeasurePointCount] = useState(0);
  const [recordingSec, setRecordingSec] = useState<number | null>(null);

  const onSelectPartRef = useRef(onSelectPart);
  onSelectPartRef.current = onSelectPart;
  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ctrl = new SceneController(
      el,
      {
        theme,
        shading,
        lighting,
        showGrid,
        showBuildPlate,
        showEdges,
        showDimensions,
        measureMode,
        turntable,
        unit,
        explode,
        clipAxis,
        clipPosition,
        ortho,
        quadView,
      },
      {
        onSelectPart: (name) => onSelectPartRef.current(name),
        onUpdateDimensions: (labels) => setDimLabels(labels),
        onUpdateMeasure: (ov, count) => {
          setMeasureOverlay(ov);
          setMeasurePointCount(count);
        },
        onCameraCssMatrix: (css) => {
          if (viewCubeRef.current) {
            viewCubeRef.current.style.transform = css;
          }
        },
        onTelemetry: (stats) => onTelemetryRef.current?.(stats),
      }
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
      lighting,
      showGrid,
      showBuildPlate,
      showEdges,
      showDimensions,
      measureMode,
      turntable,
      unit,
      explode,
      clipAxis,
      clipPosition,
      ortho,
      quadView,
    });
    if (!showDimensions) {
      setDimLabels([]);
    }
  }, [
    theme,
    shading,
    lighting,
    showGrid,
    showBuildPlate,
    showEdges,
    showDimensions,
    measureMode,
    turntable,
    unit,
    explode,
    clipAxis,
    clipPosition,
    ortho,
    quadView,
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

  const handlePosterCard = async () => {
    const rawUrl = controllerRef.current?.captureSnapshotDataUrl();
    if (!rawUrl) return;
    try {
      const posterUrl = await renderStudioPosterPng({
        snapshotDataUrl: rawUrl,
        title: modelTitle,
        theme,
        unit,
        elapsedMs,
        parts,
        params,
      });
      const a = document.createElement("a");
      a.href = posterUrl;
      a.download = "sculta-studio-poster.png";
      a.click();
    } catch (err) {
      console.error("[ThreeViewport] Poster export failed:", err);
    }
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
      style={{
        background: "var(--bg-viewport)",
        cursor: measureMode ? "crosshair" : "default",
      }}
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

      {/* 2x2 Synchronized Quad CAD Crosshair & Labels */}
      {quadView && (
        <div className="absolute inset-0 pointer-events-none z-10">
          <div
            className="absolute left-1/2 top-0 bottom-0 w-px"
            style={{ background: "var(--border-strong)" }}
          />
          <div
            className="absolute top-1/2 left-0 right-0 h-px"
            style={{ background: "var(--border-strong)" }}
          />
          <span
            className="absolute top-2.5 left-2.5 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider border"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          >
            TOP · ORTHO
          </span>
          <span
            className="absolute bottom-[calc(50%+10px)] left-[calc(50%+10px)] px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider border"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--accent-amber)",
              color: "var(--accent-amber)",
            }}
          >
            ISO · INTERACTIVE
          </span>
          <span
            className="absolute top-[calc(50%+10px)] left-2.5 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider border"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          >
            FRONT · ORTHO
          </span>
          <span
            className="absolute top-[calc(50%+10px)] left-[calc(50%+10px)] px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider border"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          >
            RIGHT · ORTHO
          </span>
        </div>
      )}

      {/* Live 3D Bounding-Box Dimension Labels */}
      {showDimensions && !quadView &&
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

      {/* 3D Point-to-Point Caliper Readout */}
      {measureOverlay && measureOverlay.visible && (
        <div
          className="absolute z-20 px-2 py-1 rounded border text-[10px] tabular-nums pointer-events-none whitespace-nowrap flex flex-col"
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${measureOverlay.x}px, ${measureOverlay.y}px, 0) translate(-50%, -120%)`,
            background: "var(--bg-surface)",
            borderColor: "var(--status-ok)",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          <span className="font-semibold" style={{ color: "var(--status-ok)" }}>
            Δd {measureOverlay.measurement.distance.toFixed(2)} {measureOverlay.measurement.unit}
          </span>
          <span className="text-[9px]" style={{ color: "var(--text-secondary)" }}>
            X {measureOverlay.measurement.dx.toFixed(1)} · Y {measureOverlay.measurement.dy.toFixed(1)} · Z{" "}
            {measureOverlay.measurement.dz.toFixed(1)}
          </span>
        </div>
      )}

      {/* Drag & drop overlay */}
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

      {/* Top-left status & mode legend pills */}
      <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5">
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

        {/* Overhang Heatmap Legend */}
        {shading === "overhang" && (
          <div
            className="px-2 py-1 rounded border flex items-center gap-2 text-[9.5px]"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-secondary)",
            }}
          >
            <Flame size={10} style={{ color: "var(--status-err)" }} />
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ background: "#f23d33" }} />
              &gt;45° Support
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ background: "#f59e0b" }} />
              30-45° Caution
            </span>
          </div>
        )}

        {/* Build plate badge */}
        {showBuildPlate && (
          <div
            className="px-2 py-0.5 rounded border text-[9.5px] uppercase tracking-wider"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--accent-amber)",
              color: "var(--accent-amber)",
            }}
          >
            256×256 mm PEI Build Plate
          </div>
        )}

        {/* Caliper mode prompt */}
        {measureMode && (
          <div
            className="px-2 py-1 rounded border text-[10px] flex items-center gap-2 pointer-events-auto"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--status-ok)",
              color: "var(--status-ok)",
            }}
          >
            <Crosshair size={11} />
            <span>
              {measurePointCount === 0
                ? "Click point A on mesh"
                : measurePointCount === 1
                  ? "Click point B to measure"
                  : "Click mesh for new pair"}
            </span>
            {measurePointCount > 0 && (
              <button
                type="button"
                onClick={() => controllerRef.current?.clearMeasurement()}
                className="p-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                title="Clear measurement"
              >
                <X size={10} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Top-right camera preset strip + Interactive 3D ViewCube */}
      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
        <div
          className="flex items-center rounded border overflow-hidden whitespace-nowrap"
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
            onClick={onToggleQuadView}
            title="Toggle 2×2 Synchronized Quad CAD Viewport (Q)"
            className="px-2 py-1 text-[10px] tracking-wider transition-colors cursor-pointer"
            style={{
              color: quadView ? "var(--accent-amber)" : "var(--text-secondary)",
              background: quadView ? "var(--accent-amber-soft)" : "transparent",
            }}
          >
            QUAD
          </button>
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

        {/* Interactive 3D ViewCube */}
        <ViewCube
          ref={viewCubeRef}
          onSelectView={(preset) => controllerRef.current?.setCameraPreset(preset)}
        />
      </div>

      {/* Popover for Explode / Section / Studio Lighting */}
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
          ) : showControlsPopover === "lighting" ? (
            <div className="flex flex-col gap-2">
              <span
                className="text-[10px] uppercase tracking-wider"
                style={{ color: "var(--text-secondary)" }}
              >
                Studio HDR Lighting Rig
              </span>
              <div className="grid grid-cols-4 gap-1">
                {LIGHTING_PRESETS.map((lp) => (
                  <button
                    key={lp.id}
                    type="button"
                    onClick={() => setLighting(lp.id)}
                    className="py-1 text-[10px] uppercase rounded border cursor-pointer"
                    style={{
                      borderColor:
                        lighting === lp.id ? "var(--accent-amber)" : "var(--border-hairline)",
                      background:
                        lighting === lp.id ? "var(--accent-amber-soft)" : "var(--bg-canvas)",
                      color: lighting === lp.id ? "var(--accent-amber)" : "var(--text-secondary)",
                    }}
                  >
                    {lp.label}
                  </button>
                ))}
              </div>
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
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-0.5 p-1 rounded border whitespace-nowrap max-w-[96%] overflow-x-auto"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        <div className="flex items-center">
          {SHADING_OPTIONS.map((opt) => {
            const active = shading === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.title}
                onClick={() => setShading(opt.id)}
                className="px-1.5 py-1 text-[10px] uppercase tracking-wider rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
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

        <div className="w-px h-4 mx-0.5 shrink-0" style={{ background: "var(--border-hairline)" }} />

        <button
          type="button"
          onClick={() => setShowControlsPopover((p) => (p === "explode" ? null : "explode"))}
          title="Exploded View"
          className="px-1.5 py-1 text-[10px] uppercase tracking-wider rounded-[3px] flex items-center gap-1 transition-colors cursor-pointer hover:bg-[var(--bg-hover)] whitespace-nowrap"
          style={{
            color:
              explode > 0 || showControlsPopover === "explode"
                ? "var(--accent-amber)"
                : "var(--text-secondary)",
            background: explode > 0 ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Layers size={11} strokeWidth={1.6} />
          Explode
        </button>

        <button
          type="button"
          onClick={() => setShowControlsPopover((p) => (p === "clip" ? null : "clip"))}
          title="Cross-Section Clipping Plane"
          className="px-1.5 py-1 text-[10px] uppercase tracking-wider rounded-[3px] flex items-center gap-1 transition-colors cursor-pointer hover:bg-[var(--bg-hover)] whitespace-nowrap"
          style={{
            color:
              clipAxis !== "none" || showControlsPopover === "clip"
                ? "var(--accent-amber)"
                : "var(--text-secondary)",
            background: clipAxis !== "none" ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Scissors size={11} strokeWidth={1.6} />
          Section
        </button>

        <button
          type="button"
          onClick={() => setShowDimensions((d) => !d)}
          title="Toggle Live 3D Dimension Callouts"
          aria-label="Toggle Live 3D Dimensions"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            color: showDimensions ? "var(--accent-amber)" : "var(--text-secondary)",
            background: showDimensions ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Ruler size={12} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={() => setMeasureMode((m) => !m)}
          title="3D Point-to-Point Caliper Measure"
          aria-label="Toggle 3D Caliper Measure"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            color: measureMode ? "var(--status-ok)" : "var(--text-secondary)",
            background: measureMode ? "var(--status-ok-soft)" : "transparent",
          }}
        >
          <Crosshair size={12} strokeWidth={1.6} />
        </button>

        <div className="w-px h-4 mx-0.5 shrink-0" style={{ background: "var(--border-hairline)" }} />

        <button
          type="button"
          onClick={() => setShowBuildPlate((b) => !b)}
          title="Toggle 256×256mm 3D Printer PEI Build Plate"
          aria-label="Toggle 3D Printer Build Plate"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            color: showBuildPlate ? "var(--accent-amber)" : "var(--text-secondary)",
            background: showBuildPlate ? "var(--accent-amber-soft)" : "transparent",
          }}
        >
          <Printer size={12} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={() => setShowControlsPopover((p) => (p === "lighting" ? null : "lighting"))}
          title="Studio HDR Lighting Presets"
          aria-label="Studio Lighting Presets"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{
            color:
              lighting !== "studio" || showControlsPopover === "lighting"
                ? "var(--accent-amber)"
                : "var(--text-secondary)",
          }}
        >
          <SunMedium size={12} strokeWidth={1.6} />
        </button>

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
          style={{ color: showGrid && !showBuildPlate ? "var(--text-primary)" : "var(--text-muted)" }}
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
          onClick={handlePosterCard}
          title="Export 1600×1000 Industrial Showcase Poster Card (.png)"
          aria-label="Export Showcase Poster Card"
          className="p-1.5 rounded-[3px] transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
          style={{ color: "var(--accent-amber)" }}
        >
          <ImageDown size={12} strokeWidth={1.6} />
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
    </div>
  );
}
