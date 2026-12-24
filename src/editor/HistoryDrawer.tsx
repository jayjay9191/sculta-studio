import { Clock, RotateCcw, Trash2, X } from "lucide-react";
import type { CodeSnapshot } from "../workspace/storage";

interface HistoryDrawerProps {
  open: boolean;
  snapshots: CodeSnapshot[];
  onRestore: (code: string) => void;
  onClear: () => void;
  onClose: () => void;
}

function formatTimeAgo(ts: number): string {
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return new Date(ts).toLocaleDateString();
}

export function HistoryDrawer({
  open,
  snapshots,
  onRestore,
  onClear,
  onClose,
}: HistoryDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="shrink-0 border-b flex flex-col max-h-56 overflow-hidden select-none"
      style={{
        background: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
      }}
    >
      <div
        className="h-8 px-3 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold">
          <Clock size={11} style={{ color: "var(--accent-amber)" }} />
          <span style={{ color: "var(--text-secondary)" }}>
            Revision Snapshots ({snapshots.length})
          </span>
        </div>
        <div className="flex items-center gap-1">
          {snapshots.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              title="Clear snapshot history"
              className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              <Trash2 size={11} />
            </button>
          )}
          <button
            type="button"
            aria-label="Close history drawer"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X size={12} />
          </button>
        </div>
      </div>

      <div className="p-2.5 overflow-y-auto flex flex-col gap-1.5">
        {snapshots.length === 0 ? (
          <div className="py-4 text-center text-[10.5px]" style={{ color: "var(--text-muted)" }}>
            Click &quot;Snap&quot; above the editor to checkpoint any revision before experimenting.
          </div>
        ) : (
          snapshots.map((snap) => (
            <div
              key={snap.id}
              className="px-2.5 py-1.5 rounded border flex items-center justify-between gap-2"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-medium truncate" style={{ color: "var(--text-primary)" }}>
                  {snap.label}
                </div>
                <div className="text-[9.5px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {snap.partCount} parts · {formatTimeAgo(snap.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRestore(snap.code)}
                className="px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider flex items-center gap-1 shrink-0 cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                <RotateCcw size={10} />
                Restore
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
