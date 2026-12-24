import { ChevronDown, ChevronRight, Pause, Play, RotateCcw, Sliders } from "lucide-react";
import { useState } from "react";
import { formatParamValue, type ParametricField } from "../engine/params";

interface ParametricBarProps {
  params: ParametricField[];
  animatingParam: string | null;
  onToggleAnimateParam: (name: string) => void;
  onChangeParam: (name: string, value: number, isDragging: boolean) => void;
  onCommitParam: () => void;
  onResetPreset: () => void;
}

export function ParametricBar({
  params,
  animatingParam,
  onToggleAnimateParam,
  onChangeParam,
  onCommitParam,
  onResetPreset,
}: ParametricBarProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (params.length === 0) return null;

  return (
    <div
      className="shrink-0 border-t flex flex-col select-none"
      style={{
        background: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
      }}
    >
      {/* Header */}
      <div
        className="h-8 px-3 flex items-center justify-between border-b select-none"
        style={{ borderColor: collapsed ? "transparent" : "var(--border-hairline)" }}
      >
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.09em] font-semibold cursor-pointer"
          style={{ color: "var(--text-secondary)" }}
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
          <Sliders size={11} style={{ color: "var(--accent-amber)" }} />
          <span>Parameters</span>
          <span
            className="px-1.5 py-px rounded text-[9.5px] tabular-nums"
            style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}
          >
            {params.length}
          </span>
        </button>

        <button
          type="button"
          onClick={onResetPreset}
          title="Reset parameters to preset defaults"
          className="text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: "var(--text-muted)" }}
        >
          <RotateCcw size={10} />
          <span>Reset</span>
        </button>
      </div>

      {/* Sliders grid with live animate button */}
      {!collapsed && (
        <div className="max-h-56 overflow-y-auto px-3 py-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
          {params.map((p) => {
            const isAnim = animatingParam === p.name;
            return (
              <div key={p.name} className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleAnimateParam(p.name)}
                      title={isAnim ? `Pause ${p.label}` : `Animate ${p.label} live`}
                      aria-label={isAnim ? `Pause ${p.label}` : `Animate ${p.label}`}
                      className="p-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                      style={{
                        color: isAnim ? "var(--accent-amber)" : "var(--text-muted)",
                        background: isAnim ? "var(--accent-amber-soft)" : "transparent",
                      }}
                    >
                      {isAnim ? <Pause size={9} /> : <Play size={9} />}
                    </button>
                    <label
                      htmlFor={`param-${p.name}`}
                      className="text-[10.5px] truncate"
                      title={`${p.name} [${p.min}..${p.max}]`}
                      style={{ color: isAnim ? "var(--accent-amber)" : "var(--text-secondary)" }}
                    >
                      {p.label}
                    </label>
                  </div>
                  <span
                    className="text-[11px] font-medium tabular-nums shrink-0"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {formatParamValue(p.value, p.step, p.isInteger)}
                  </span>
                </div>
                <input
                  id={`param-${p.name}`}
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={p.step}
                  value={p.value}
                  onChange={(e) => onChangeParam(p.name, Number(e.target.value), true)}
                  onPointerUp={onCommitParam}
                  onKeyUp={onCommitParam}
                  className="oc-slider"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
