import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Info,
  Scale,
  ShieldCheck,
} from "lucide-react";
import type { ScultaFeaturesResult, ScultaInvariants, ScultaLintReport } from "sculta-3d";
import type { LintProfile } from "../engine/protocol";
import {
  estimateAssemblyMass,
  formatBomCsv,
  formatBomMarkdown,
  MANUFACTURING_MATERIALS,
} from "./manufacturing";
import { UI_STRINGS, type Locale } from "../i18n/locale";

interface QualityPanelProps {
  parts: Record<string, ScultaInvariants>;
  selectedPart: string | null;
  unit: string;
  locale: Locale;
  lint: ScultaLintReport | null;
  lintProfile: LintProfile;
  features: Record<string, ScultaFeaturesResult>;
  onChangeLintProfile: (profile: LintProfile) => void;
}

const PROFILES: { id: LintProfile; label: string }[] = [
  { id: "general", label: "General" },
  { id: "mechanical", label: "Mech" },
  { id: "print", label: "3D Print" },
];

export function QualityPanel({
  parts,
  selectedPart,
  unit,
  locale,
  lint,
  lintProfile,
  features,
  onChangeLintProfile,
}: QualityPanelProps) {
  const [materialId, setMaterialId] = useState<string>("pla-infill");
  const [copiedBom, setCopiedBom] = useState(false);

  const t = UI_STRINGS[locale];
  const partNames = Object.keys(parts);
  const focusName = selectedPart && parts[selectedPart] ? selectedPart : partNames[0] ?? null;
  const inv = focusName ? parts[focusName] : null;
  const feat = focusName ? features[focusName]?.features : null;

  const allWatertight =
    partNames.length > 0 &&
    partNames.every((n) => parts[n].watertight && parts[n].non_manifold_edges === 0);

  const massEst = useMemo(
    () => estimateAssemblyMass(parts, unit, materialId),
    [parts, unit, materialId]
  );

  const handleCopyBom = async () => {
    const md = formatBomMarkdown(parts, unit, materialId);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedBom(true);
      setTimeout(() => setCopiedBom(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadCsv = () => {
    const csv = formatBomCsv(parts, unit, materialId);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sculta-assembly-bom.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto p-3 gap-3.5 select-none">
      {/* Lint profile switcher */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span
            className="text-[10px] uppercase tracking-[0.09em] font-semibold flex items-center gap-1.5"
            style={{ color: "var(--text-secondary)" }}
          >
            <ShieldCheck size={12} style={{ color: "var(--accent-amber)" }} />
            DFM &amp; Manifold Audit
          </span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase"
            style={{
              background: allWatertight ? "var(--status-ok-soft)" : "var(--status-err-soft)",
              color: allWatertight ? "var(--status-ok)" : "var(--status-err)",
            }}
          >
            {allWatertight ? "WT OK" : "CHECK"}
          </span>
        </div>

        <div
          className="grid grid-cols-3 p-0.5 rounded border"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          {PROFILES.map((p) => {
            const active = lintProfile === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChangeLintProfile(p.id)}
                className="py-1 text-[10px] uppercase tracking-wider rounded-[3px] cursor-pointer transition-colors"
                style={{
                  background: active ? "var(--accent-bg)" : "transparent",
                  color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Print / CNC Mass & BOM Estimator */}
      {partNames.length > 0 && (
        <div
          className="rounded border p-2.5 flex flex-col gap-2"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1"
              style={{ color: "var(--text-secondary)" }}
            >
              <Scale size={11} style={{ color: "var(--accent-amber)" }} />
              {t.massEstimator}
            </span>
            <span
              className="text-[9.5px] px-1.5 py-px rounded uppercase"
              style={{
                background: "var(--bg-elevated)",
                color: "var(--text-muted)",
              }}
            >
              {massEst.material.process}
            </span>
          </div>

          <select
            aria-label="Manufacturing material"
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value)}
            className="w-full px-2 py-1 rounded border text-[10.5px] focus:outline-none"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            {MANUFACTURING_MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {locale === "zh" ? m.labelZh : m.label} ({m.densityGPerCm3} g/cm³)
              </option>
            ))}
          </select>

          <div className="grid grid-cols-3 gap-1.5 text-[10.5px] tabular-nums">
            <MetricCell
              label="Total Vol"
              value={`${massEst.totalVolumeCm3.toFixed(2)} cm³`}
            />
            <MetricCell
              label="Est. Mass"
              value={
                massEst.totalMassGrams >= 1000
                  ? `${(massEst.totalMassGrams / 1000).toFixed(2)} kg`
                  : `${massEst.totalMassGrams.toFixed(1)} g`
              }
            />
            <MetricCell
              label="Mat. Cost"
              value={`¥${Math.max(0.1, massEst.totalRawCostRmb).toFixed(2)}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={handleCopyBom}
              className="py-1 px-2 rounded border text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: "var(--border-hairline)",
                color: copiedBom ? "var(--status-ok)" : "var(--text-secondary)",
                background: "var(--bg-surface)",
              }}
            >
              {copiedBom ? <Check size={10} /> : <ClipboardCopy size={10} />}
              {copiedBom ? t.copied : t.copyBom}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="py-1 px-2 rounded border text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: "var(--border-hairline)",
                color: "var(--text-secondary)",
                background: "var(--bg-surface)",
              }}
            >
              <Download size={10} />
              {t.downloadCsv}
            </button>
          </div>
        </div>
      )}

      {/* Topological invariants for active part */}
      {inv && focusName && (
        <div
          className="rounded border p-2.5 flex flex-col gap-2"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Part Telemetry
            </span>
            <span
              className="text-[10.5px] font-semibold truncate max-w-[140px]"
              style={{ color: "var(--text-primary)" }}
            >
              {focusName}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10.5px] tabular-nums">
            <MetricCell label="Volume" value={`${inv.volume.toFixed(1)} ${unit}³`} />
            <MetricCell label="Area" value={`${inv.surface_area.toFixed(1)} ${unit}²`} />
            <MetricCell label="Tris / Faces" value={`${inv.tris} / ${inv.faces}`} />
            <MetricCell label="Euler / Genus" value={`χ=${inv.euler} · g=${inv.genus}`} />
            <MetricCell
              label="Non-Manifold"
              value={String(inv.non_manifold_edges)}
              status={inv.non_manifold_edges === 0 ? "ok" : "err"}
            />
            <MetricCell
              label="Boundary"
              value={String(inv.boundary_edges)}
              status={inv.boundary_edges === 0 ? "ok" : "err"}
            />
          </div>

          {feat && (
            <div
              className="pt-2 border-t flex flex-col gap-1.5 text-[10.5px]"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--text-muted)" }}>Symmetry (X/Y/Z)</span>
                <span className="tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {feat.symmetry.map((s, i) => (s ? ["X", "Y", "Z"][i] : "·")).join(" ")}
                </span>
              </div>
              {feat.wall_thickness && (
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--text-muted)" }}>Wall min / med</span>
                  <span className="tabular-nums" style={{ color: "var(--text-primary)" }}>
                    {feat.wall_thickness.min.toFixed(2)} / {feat.wall_thickness.median.toFixed(2)}{" "}
                    {unit}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--text-muted)" }}>Detected Features</span>
                <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                  {feat.planes.length} planes · {feat.cylinders.length} bores/bosses
                </span>
              </div>
              {feat.cylinders.slice(0, 4).map((c, idx) => (
                <div
                  key={idx}
                  className="px-2 py-1 rounded flex items-center justify-between text-[10px] tabular-nums"
                  style={{ background: "var(--bg-surface)" }}
                >
                  <span style={{ color: "var(--accent-amber)" }}>
                    {c.kind.toUpperCase()} ({c.axis_label})
                  </span>
                  <span style={{ color: "var(--text-secondary)" }}>
                    Ø{c.diameter.toFixed(1)} × H{c.height.toFixed(1)} {unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Assembly contact graph */}
      {lint && lint.contacts.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span
            className="text-[10px] uppercase tracking-[0.09em] font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            Assembly Contact Graph
          </span>
          <div className="flex flex-col gap-1">
            {lint.contacts.map((c, idx) => {
              const isBad = c.kind === "Intersecting";
              const isFlush = c.kind === "FlushContact";
              const badgeColor = isBad
                ? "var(--status-err)"
                : isFlush
                  ? "var(--status-ok)"
                  : "var(--text-secondary)";
              const badgeBg = isBad
                ? "var(--status-err-soft)"
                : isFlush
                  ? "var(--status-ok-soft)"
                  : "var(--bg-elevated)";
              return (
                <div
                  key={idx}
                  className="px-2 py-1.5 rounded border flex items-center justify-between gap-2 text-[10.5px]"
                  style={{
                    borderColor: isBad ? "var(--status-err)" : "var(--border-hairline)",
                    background: "var(--bg-canvas)",
                  }}
                >
                  <span className="truncate" style={{ color: "var(--text-primary)" }}>
                    {c.a} ↔ {c.b}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[9.5px] uppercase font-semibold shrink-0 tabular-nums"
                    style={{ color: badgeColor, background: badgeBg }}
                  >
                    {c.kind}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lint findings */}
      <div className="flex flex-col gap-1.5">
        <span
          className="text-[10px] uppercase tracking-[0.09em] font-semibold"
          style={{ color: "var(--text-secondary)" }}
        >
          Craftsmanship Findings
        </span>

        {!lint ? (
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Run an evaluation to audit geometry.
          </div>
        ) : lint.findings.length === 0 ? (
          <div
            className="px-2.5 py-2 rounded border flex items-center gap-2 text-[11px]"
            style={{
              background: "var(--status-ok-soft)",
              borderColor: "var(--status-ok)",
              color: "var(--status-ok)",
            }}
          >
            <CheckCircle2 size={13} />
            <span>Zero issues for {lintProfile} profile.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {lint.findings.map((f, idx) => (
              <div
                key={idx}
                className="px-2.5 py-2 rounded border flex items-start gap-2 text-[10.5px]"
                style={{
                  background:
                    f.severity === "warn" ? "var(--status-warn-soft)" : "var(--bg-canvas)",
                  borderColor:
                    f.severity === "warn" ? "var(--status-warn)" : "var(--border-hairline)",
                }}
              >
                {f.severity === "warn" ? (
                  <AlertCircle
                    size={12}
                    className="shrink-0 mt-0.5"
                    style={{ color: "var(--status-warn)" }}
                  />
                ) : (
                  <Info
                    size={12}
                    className="shrink-0 mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  />
                )}
                <div className="min-w-0">
                  <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    {f.code} {f.part ? `· ${f.part}` : ""}
                  </div>
                  <div style={{ color: "var(--text-secondary)" }}>{f.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCell({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status?: "ok" | "err";
}) {
  return (
    <div
      className="px-2 py-1.5 rounded border flex flex-col gap-0.5"
      style={{
        background: "var(--bg-surface)",
        borderColor: "var(--border-hairline)",
      }}
    >
      <span className="text-[9.5px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
        {label}
      </span>
      <span
        className="text-[11px] font-medium truncate"
        style={{
          color:
            status === "ok"
              ? "var(--status-ok)"
              : status === "err"
                ? "var(--status-err)"
                : "var(--text-primary)",
        }}
      >
        {value}
      </span>
    </div>
  );
}
