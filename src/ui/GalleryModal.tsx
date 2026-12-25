import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, Search, Sliders, X } from "lucide-react";
import {
  MODEL_PRESETS,
  type ModelPreset,
  type PresetCategory,
} from "../presets/gallery";
import { extractParams } from "../engine/params";
import type { Locale } from "../i18n/locale";

interface GalleryModalProps {
  open: boolean;
  activePresetId: string;
  locale: Locale;
  onSelectPreset: (preset: ModelPreset) => void;
  onClose: () => void;
}

const CATEGORIES: ("All" | PresetCategory)[] = [
  "All",
  "Mechanical",
  "Enclosure",
  "Industrial",
  "Architectural",
];

export function GalleryModal({
  open,
  activePresetId,
  locale,
  onSelectPreset,
  onClose,
}: GalleryModalProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | PresetCategory>("All");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const enrichedPresets = useMemo(
    () =>
      MODEL_PRESETS.map((preset) => ({
        preset,
        paramCount: extractParams(preset.code).length,
      })),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedPresets.filter(({ preset }) => {
      if (category !== "All" && preset.category !== category) return false;
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.nameZh.toLowerCase().includes(q) ||
        preset.tagline.toLowerCase().includes(q) ||
        preset.taglineZh.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q)
      );
    });
  }, [enrichedPresets, search, category]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(10, 9, 9, 0.72)" }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-5xl h-[82vh] rounded border overflow-hidden flex flex-col select-none"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 border-b flex items-center justify-between gap-3 shrink-0"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <LayoutGrid size={15} style={{ color: "var(--accent-amber)", flexShrink: 0 }} />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold" style={{ color: "var(--text-primary)" }}>
                {locale === "zh"
                  ? `可视化参数作品画廊 (${MODEL_PRESETS.length})`
                  : `Visual Parametric Gallery (${MODEL_PRESETS.length})`}
              </div>
              <div className="text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                {locale === "zh"
                  ? "全部模型均通过真实 WASM 极值水密与零装配干涉校验"
                  : "All assemblies fuzz-tested watertight with zero collisions in Sculta WASM"}
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close visual gallery"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Search & category filters */}
        <div
          className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2.5 shrink-0"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div
            className="flex items-center gap-2 px-2.5 py-1.5 rounded border w-full sm:w-72"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <Search size={12} style={{ color: "var(--text-muted)" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={locale === "zh" ? "搜索作品名称或特征..." : "Search models or features..."}
              className="w-full bg-transparent text-[11.5px] focus:outline-none"
              style={{ color: "var(--text-primary)" }}
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className="px-2.5 py-1 text-[10px] uppercase tracking-wider rounded border cursor-pointer whitespace-nowrap transition-colors"
                  style={{
                    borderColor: active ? "var(--accent-amber)" : "var(--border-hairline)",
                    background: active ? "var(--accent-amber-soft)" : "var(--bg-canvas)",
                    color: active ? "var(--accent-amber)" : "var(--text-secondary)",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Card grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              {locale === "zh" ? "没有匹配的预设模型。" : "No matching presets found."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map(({ preset, paramCount }) => {
                const isActive = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset);
                      onClose();
                    }}
                    className="group rounded border overflow-hidden text-left flex flex-col transition-colors cursor-pointer hover:border-[var(--accent-amber)]"
                    style={{
                      background: "var(--bg-canvas)",
                      borderColor: isActive ? "var(--accent-amber)" : "var(--border-hairline)",
                    }}
                  >
                    <div
                      className="w-full h-40 flex items-center justify-center overflow-hidden border-b relative"
                      style={{
                        background: "#f2f1ed",
                        borderColor: "var(--border-hairline)",
                      }}
                    >
                      <img
                        src={`./gallery/${preset.id}-iso.png`}
                        alt={preset.name}
                        loading="lazy"
                        draggable={false}
                        className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                      <span
                        className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-semibold border"
                        style={{
                          background: "rgba(20, 18, 18, 0.82)",
                          borderColor: "rgba(255, 248, 245, 0.16)",
                          color: "#f1eee9",
                        }}
                      >
                        {preset.category}
                      </span>
                    </div>

                    <div className="p-3 flex flex-col gap-1 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[12px] font-semibold truncate"
                          style={{
                            color: isActive ? "var(--accent-amber)" : "var(--text-primary)",
                          }}
                        >
                          {locale === "zh" ? preset.nameZh : preset.name}
                        </span>
                        <span
                          className="text-[9.5px] tabular-nums flex items-center gap-0.5 shrink-0 px-1.5 py-px rounded"
                          style={{
                            background: "var(--bg-surface)",
                            color: "var(--text-muted)",
                          }}
                        >
                          <Sliders size={9} />
                          {paramCount}
                        </span>
                      </div>
                      <span
                        className="text-[10.5px] font-sans-prose line-clamp-2"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {locale === "zh" ? preset.taglineZh : preset.tagline}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
