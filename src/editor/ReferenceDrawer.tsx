import { useState } from "react";
import { Check, Copy, Palette, Plus, X } from "lucide-react";

interface ReferenceDrawerProps {
  open: boolean;
  onInsertSnippet: (snippet: string) => void;
  onClose: () => void;
}

interface MaterialSwatch {
  name: string;
  hex: string;
  code: string;
}

const MATERIAL_SWATCHES: MaterialSwatch[] = [
  {
    name: "Hardened Steel",
    hex: "#a3b0c2",
    code: '| mat("hardened_steel", color=(0.64, 0.69, 0.76), metallic=0.92, roughness=0.22)',
  },
  {
    name: "Machined Brass",
    hex: "#d6ab4d",
    code: '| mat("machined_brass", color=(0.84, 0.67, 0.30), metallic=0.88, roughness=0.26)',
  },
  {
    name: "Grade-5 Titanium",
    hex: "#bdc4d1",
    code: '| mat("grade5_titanium", color=(0.74, 0.77, 0.82), metallic=0.94, roughness=0.20)',
  },
  {
    name: "Spun Copper",
    hex: "#d17a4d",
    code: '| mat("spun_copper", color=(0.82, 0.48, 0.30), metallic=0.90, roughness=0.26)',
  },
  {
    name: "Anodized Slate",
    hex: "#385259",
    code: '| mat("anodized_slate", color=(0.22, 0.32, 0.35), metallic=0.78, roughness=0.32)',
  },
  {
    name: "Matte Obsidian",
    hex: "#242429",
    code: '| mat("matte_obsidian", color=(0.14, 0.14, 0.16), metallic=0.65, roughness=0.36)',
  },
  {
    name: "Amber PEEK",
    hex: "#db8c2e",
    code: '| mat("amber_peek", color=(0.86, 0.55, 0.18), metallic=0.08, roughness=0.38)',
  },
  {
    name: "Raw Terracotta",
    hex: "#bd6140",
    code: '| mat("raw_terracotta", color=(0.74, 0.38, 0.25), metallic=0.0, roughness=0.72)',
  },
];

const CODE_SNIPPETS: { title: string; desc: string; code: string }[] = [
  {
    title: "Parametric Variable + Slider",
    desc: "Auto-mounts a live slider in Sculta Studio",
    code: "width = 60.0  # @range(30, 120, 2) @label(Width mm)",
  },
  {
    title: "Bolt Circle Macro",
    desc: "N-point polar coordinate ring helper",
    code: "def ring(n, r, z=0) = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), z) for i in range(n)]",
  },
  {
    title: "Beveled Hollow Shell",
    desc: "Always bevel vertical edges before shell()",
    code: 'enclosure = box(60, 40, 24, z0=0)\n  | bevel(vertical, 4.0, segs=4)\n  | shell(2.8, open_top=true)',
  },
  {
    title: "Involute Spur Gear",
    desc: "Parametric tooth count, module & center bore",
    code: "drive_gear = gear(18, module=2.0, h=8.0, bore=4.0, z0=0)",
  },
  {
    title: "Helical Screw Thread",
    desc: "Minor radius, major radius, pitch & turns",
    code: "shank = thread(5.0, 6.2, 2.2, 6) | align_z0(0)",
  },
  {
    title: "3D Extruded Typography",
    desc: "Built-in watertight uppercase vector font",
    code: 'badge_text = text3d("SCULTA", height=10.0, depth=2.0) | align_z0(0)',
  },
];

export function ReferenceDrawer({ open, onInsertSnippet, onClose }: ReferenceDrawerProps) {
  const [tab, setTab] = useState<"materials" | "snippets">("materials");
  const [copiedIdx, setCopiedIdx] = useState<string | null>(null);

  if (!open) return null;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(id);
      setTimeout(() => setCopiedIdx(null), 1200);
    } catch {
      // Fallback insert
      onInsertSnippet(text);
    }
  };

  return (
    <div
      className="shrink-0 border-b flex flex-col max-h-64 overflow-hidden select-none"
      style={{
        background: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
      }}
    >
      <div
        className="h-8 px-3 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-center gap-1">
          <Palette size={11} style={{ color: "var(--accent-amber)" }} />
          {(["materials", "snippets"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-[3px] cursor-pointer"
              style={{
                background: tab === t ? "var(--bg-elevated)" : "transparent",
                color: tab === t ? "var(--text-primary)" : "var(--text-muted)",
                fontWeight: tab === t ? 600 : 400,
              }}
            >
              {t === "materials" ? "PBR Swatches" : "Pipe Snippets"}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Close reference drawer"
          onClick={onClose}
          className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
          style={{ color: "var(--text-muted)" }}
        >
          <X size={12} />
        </button>
      </div>

      <div className="p-2.5 overflow-y-auto">
        {tab === "materials" ? (
          <div className="grid grid-cols-2 gap-1.5">
            {MATERIAL_SWATCHES.map((m) => (
              <div
                key={m.name}
                className="px-2 py-1.5 rounded border flex items-center justify-between gap-2"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full border shrink-0"
                    style={{
                      background: m.hex,
                      borderColor: "var(--border-strong)",
                    }}
                  />
                  <span className="text-[10.5px] truncate" style={{ color: "var(--text-primary)" }}>
                    {m.name}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    title="Copy material pipe"
                    onClick={() => copyText(m.name, m.code)}
                    className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {copiedIdx === m.name ? (
                      <Check size={10} style={{ color: "var(--status-ok)" }} />
                    ) : (
                      <Copy size={10} />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Append to script"
                    onClick={() => onInsertSnippet(`  ${m.code}`)}
                    className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                    style={{ color: "var(--accent-amber)" }}
                  >
                    <Plus size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {CODE_SNIPPETS.map((s) => (
              <div
                key={s.title}
                className="px-2.5 py-1.5 rounded border flex items-center justify-between gap-2"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-medium" style={{ color: "var(--text-primary)" }}>
                    {s.title}
                  </div>
                  <div className="text-[10px] truncate" style={{ color: "var(--text-muted)" }}>
                    {s.desc}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onInsertSnippet(s.code)}
                  className="px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider shrink-0 cursor-pointer hover:bg-[var(--bg-hover)]"
                  style={{
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  Insert
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
