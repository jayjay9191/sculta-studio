import { useEffect } from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: "Workbench & Navigation",
    items: [
      { keys: "Ctrl / ⌘ + K", desc: "Open Command Palette" },
      { keys: "Ctrl / ⌘ + S", desc: "Save current .sculta script to local file" },
      { keys: "Ctrl / ⌘ + Enter", desc: "Force immediate WASM evaluation" },
      { keys: "?", desc: "Toggle this keyboard shortcuts sheet" },
    ],
  },
  {
    title: "3D CAD Viewport",
    items: [
      { keys: "1 / 2 / 3 / 4", desc: "Tween camera to Iso / Front / Right / Top" },
      { keys: "Q", desc: "Toggle 2×2 Synchronized Quad CAD Viewport" },
      { keys: "Left Drag / Right Drag", desc: "Orbit camera / Pan target" },
      { keys: "Click Mesh", desc: "Select part & jump to its definition in editor" },
      { keys: "Drop .STL / .GLB / .OBJ", desc: "Mount local mesh in WASM for load()" },
    ],
  },
  {
    title: "Parametric Editor",
    items: [
      { keys: "Alt + ↑ / ↓", desc: "Increment / decrement number under cursor live" },
      { keys: "# @range(min, max, step)", desc: "Auto-generate bounded tactile slider" },
      { keys: "# @label(Name)", desc: "Set clean display label on parameter slider" },
      { keys: "Slider ▶ Button", desc: "Animate parameter continuously in real time" },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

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
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="flex items-center gap-2">
            <Keyboard size={14} style={{ color: "var(--accent-amber)" }} />
            <span className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>
              Keyboard Shortcuts &amp; Parametric Annotations
            </span>
          </div>
          <button
            type="button"
            aria-label="Close shortcuts sheet"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4 max-h-[70vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((grp) => (
            <div key={grp.title} className="flex flex-col gap-1.5">
              <span
                className="text-[10px] uppercase tracking-[0.09em] font-semibold"
                style={{ color: "var(--accent-amber)" }}
              >
                {grp.title}
              </span>
              <div
                className="rounded border divide-y"
                style={{
                  borderColor: "var(--border-hairline)",
                  background: "var(--bg-canvas)",
                }}
              >
                {grp.items.map((item) => (
                  <div
                    key={item.keys}
                    className="px-3 py-1.5 flex items-center justify-between gap-3 text-[11px]"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <span style={{ color: "var(--text-secondary)" }}>{item.desc}</span>
                    <kbd
                      className="px-1.5 py-0.5 rounded border text-[10px] shrink-0"
                      style={{
                        background: "var(--bg-surface)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
