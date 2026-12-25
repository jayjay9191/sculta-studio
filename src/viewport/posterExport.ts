import type { ScultaInvariants } from "sculta-3d";
import type { ParametricField } from "../engine/params";
import { estimateAssemblyMass } from "../inspector/manufacturing";

export interface PosterExportOptions {
  snapshotDataUrl: string;
  title: string;
  theme: "dark" | "light";
  unit: string;
  elapsedMs: number | null;
  parts: Record<string, ScultaInvariants>;
  params: ParametricField[];
}

/**
 * Composes a crisp 1600x1000 Swiss-industrial showcase poster PNG ready for X / Reddit / GitHub.
 */
export async function renderStudioPosterPng(opts: PosterExportOptions): Promise<string> {
  const W = 1600;
  const H = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");

  const isDark = opts.theme === "dark";
  const bg = isDark ? "#141212" : "#f4f2ee";
  const surface = isDark ? "#1c1a1a" : "#fbfaf7";
  const border = isDark ? "rgba(255, 248, 245, 0.14)" : "rgba(24, 20, 18, 0.14)";
  const textPrimary = isDark ? "#fdfcfc" : "#1a1717";
  const textMuted = isDark ? "#9a9594" : "#6c6662";
  const amber = isDark ? "#f59e0b" : "#c26506";
  const green = isDark ? "#30d158" : "#15803d";

  // Base canvas
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Load 3D viewport capture
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Failed to load viewport capture"));
    el.src = opts.snapshotDataUrl;
  });

  // Top frame for 3D render (1600 x 790)
  const pad = 28;
  const frameX = pad;
  const frameY = pad;
  const frameW = W - pad * 2;
  const frameH = 776;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameW, frameH, 6);
  ctx.clip();

  // Cover-fit image cleanly inside hero frame
  const imgRatio = img.width / Math.max(img.height, 1);
  const frameRatio = frameW / frameH;
  let drawW = frameW;
  let drawH = frameH;
  let drawX = frameX;
  let drawY = frameY;
  if (imgRatio > frameRatio) {
    drawH = frameH;
    drawW = frameH * imgRatio;
    drawX = frameX - (drawW - frameW) / 2;
  } else {
    drawW = frameW;
    drawH = frameW / imgRatio;
    drawY = frameY - (drawH - frameH) / 2;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Crisp 1px hairline border around viewport frame
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameW, frameH, 6);
  ctx.stroke();

  // Subtle top-left brand pill inside frame
  ctx.fillStyle = isDark ? "rgba(20, 18, 18, 0.84)" : "rgba(251, 250, 247, 0.88)";
  ctx.beginPath();
  ctx.roundRect(frameX + 20, frameY + 20, 184, 34, 4);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = amber;
  ctx.fillRect(frameX + 34, frameY + 32, 9, 9);
  ctx.font = '600 15px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = textPrimary;
  ctx.fillText("sculta", frameX + 52, frameY + 42);
  ctx.fillStyle = textMuted;
  ctx.fillText("/studio", frameX + 109, frameY + 42);

  // Bottom engineering title block
  const footerY = frameY + frameH + 20;
  const footerH = H - footerY - pad;
  ctx.fillStyle = surface;
  ctx.beginPath();
  ctx.roundRect(frameX, footerY, frameW, footerH, 6);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left: Model title + live parameter summary
  ctx.fillStyle = textPrimary;
  ctx.font = '600 28px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText(opts.title, frameX + 28, footerY + 56);

  const paramSummary = opts.params
    .slice(0, 5)
    .map((p) => `${p.name}=${p.value}`)
    .join("  ·  ");
  ctx.fillStyle = textMuted;
  ctx.font = '400 15px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText(
    paramSummary || "Parametric watertight B-Rep CAD model",
    frameX + 28,
    footerY + 92
  );

  // Bottom-left attribution
  ctx.fillStyle = amber;
  ctx.font = '500 13px "IBM Plex Mono", Consolas, monospace';
  ctx.fillText(
    "ZERO-INSTALL BROWSER CAD · PURE-RUST SCULTA WASM · github.com/jayjay9191/sculta-studio",
    frameX + 28,
    footerY + 126
  );

  // Right: Telemetry columns (Watertight / Parts & Tris / Est. PLA Mass / Eval Time)
  const partEntries = Object.values(opts.parts);
  const totalTris = partEntries.reduce((s, p) => s + p.tris, 0);
  const allWt =
    partEntries.length > 0 &&
    partEntries.every((p) => p.watertight && p.non_manifold_edges === 0);
  const massEst = estimateAssemblyMass(opts.parts, opts.unit, "pla-infill");

  const stats: { label: string; value: string; color?: string }[] = [
    { label: "MANIFOLD", value: allWt ? "WT OK" : "CHECK", color: allWt ? green : amber },
    {
      label: "GEOMETRY",
      value: `${partEntries.length}P · ${totalTris.toLocaleString()} TRIS`,
    },
    {
      label: "EST. PLA",
      value: `${massEst.totalMassGrams.toFixed(1)} g`,
    },
    {
      label: "WASM EVAL",
      value: opts.elapsedMs !== null ? `${opts.elapsedMs.toFixed(1)} ms` : "—",
      color: amber,
    },
  ];

  const colWidths = [128, 228, 134, 138];
  const totalColsW = colWidths.reduce((sum, w) => sum + w, 0);
  let sx = frameX + frameW - totalColsW - 20;
  for (let i = 0; i < stats.length; i++) {
    const cw = colWidths[i];
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(sx, footerY + 30);
    ctx.lineTo(sx, footerY + footerH - 30);
    ctx.stroke();

    ctx.fillStyle = textMuted;
    ctx.font = '500 11px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(stats[i].label, sx + 16, footerY + 56, cw - 24);

    ctx.fillStyle = stats[i].color ?? textPrimary;
    ctx.font = '600 18px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(stats[i].value, sx + 16, footerY + 86, cw - 24);
    sx += cw;
  }

  return canvas.toDataURL("image/png");
}
