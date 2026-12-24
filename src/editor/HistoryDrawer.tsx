import { useMemo, useState } from "react";
import { Clock, GitCompare, RotateCcw, Trash2, X } from "lucide-react";
import type { CodeSnapshot } from "../workspace/storage";
import { computeLineDiff } from "../workspace/diff";

interface HistoryDrawerProps {
  open: boolean;
  currentCode: string;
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
  currentCode,
  snapshots,
  onRestore,
  onClear,
  onClose,
}: HistoryDrawerProps) {
  const [diffSnapId, setDiffSnapId] = useState<string | null>(null);

  const activeDiff = useMemo(() => {
    if (!diffSnapId) return null;
    const snap = snapshots.find((s) => s.id === diffSnapId);
    if (!snap) return null;
    return computeLineDiff(snap.code, currentCode).filter((l) => l.kind !== "same");
  }, [diffSnapId, snapshots, currentCode]);

  if (!open) return null;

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
              onClick={() => {
                setDiffSnapId(null);
                onClear();
              }}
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
          snapshots.map((snap) => {
            const showingDiff = diffSnapId === snap.id;
            return (
              <div
                key={snap.id}
                className="rounded border overflow-hidden"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: showingDiff ? "var(--accent-amber)" : "var(--border-hairline)",
                }}
              >
                <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className="text-[10.5px] font-medium truncate"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {snap.label}
                    </div>
                    <div
                      className="text-[9.5px] tabular-nums"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {snap.partCount} parts · {formatTimeAgo(snap.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDiffSnapId(showingDiff ? null : snap.id)}
                      className="px-1.5 py-0.5 rounded border text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
                      style={{
                        borderColor: showingDiff
                          ? "var(--accent-amber)"
                          : "var(--border-hairline)",
                        color: showingDiff ? "var(--accent-amber)" : "var(--text-secondary)",
                      }}
                    >
                      <GitCompare size={10} />
                      Diff
                    </button>
                    <button
                      type="button"
                      onClick={() => onRestore(snap.code)}
                      className="px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)]"
                      style={{
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <RotateCcw size={10} />
                      Restore
                    </button>
                  </div>
                </div>

                {showingDiff && activeDiff && (
                  <div
                    className="border-t px-2 py-1.5 max-h-28 overflow-y-auto text-[10px] font-mono"
                    style={{
                      background: "var(--bg-canvas)",
                      borderColor: "var(--border-hairline)",
                    }}
                  >
                    {activeDiff.length === 0 ? (
                      <div style={{ color: "var(--text-muted)" }}>
                        Identical to current editor buffer.
                      </div>
                    ) : (
                      activeDiff.slice(0, 24).map((line, i) => (
                        <div
                          key={i}
                          className="truncate px-1"
                          style={{
                            color:
                              line.kind === "add" ? "var(--status-ok)" : "var(--status-err)",
                            background:
                              line.kind === "add"
                                ? "var(--status-ok-soft)"
                                : "var(--status-err-soft)",
                          }}
                        >
                          {line.kind === "add" ? "+ " : "- "}
                          {line.text}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
