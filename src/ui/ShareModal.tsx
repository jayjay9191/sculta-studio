import { useEffect, useMemo, useState } from "react";
import { Check, Code2, Copy, ExternalLink, Link2, Share2, X } from "lucide-react";
import { encodeShareHash } from "../utils/share";

interface ShareModalProps {
  open: boolean;
  code: string;
  presetId: string;
  isUnmodifiedPreset: boolean;
  theme: "dark" | "light";
  onClose: () => void;
}

const PUBLIC_BASE = "https://jayjay9191.github.io/sculta-studio/";

export function ShareModal({
  open,
  code,
  presetId,
  isUnmodifiedPreset,
  theme,
  onClose,
}: ShareModalProps) {
  const [tab, setTab] = useState<"url" | "iframe" | "badge">("url");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const { shareUrl, embedUrl, iframeHtml, markdownBadge } = useMemo(() => {
    const hash = encodeShareHash(code);
    const originBase =
      window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
        ? PUBLIC_BASE
        : `${window.location.origin}${window.location.pathname}`;

    const directUrl = isUnmodifiedPreset
      ? `${originBase}?preset=${encodeURIComponent(presetId)}&theme=${theme}`
      : `${originBase}?theme=${theme}${hash}`;

    const embedSrc = isUnmodifiedPreset
      ? `${originBase}?preset=${encodeURIComponent(presetId)}&theme=${theme}&embed=1`
      : `${originBase}?theme=${theme}&embed=1${hash}`;

    const iframe = `<iframe src="${embedSrc}" width="100%" height="520" style="border:1px solid #2e2a2a;border-radius:6px;background:#141212" loading="lazy" allowfullscreen></iframe>`;
    const badge = `[![Interactive 3D — sculta/studio](https://img.shields.io/badge/▶%20Interactive%203D-sculta%2Fstudio-f59e0b?style=flat-square&labelColor=141212)](${directUrl})`;

    return {
      shareUrl: directUrl,
      embedUrl: embedSrc,
      iframeHtml: iframe,
      markdownBadge: badge,
    };
  }, [code, presetId, isUnmodifiedPreset, theme]);

  if (!open) return null;

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const activeContent =
    tab === "url" ? shareUrl : tab === "iframe" ? iframeHtml : markdownBadge;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(10, 9, 9, 0.68)" }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl rounded border overflow-hidden flex flex-col select-none"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-strong)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-2">
            <Share2 size={14} style={{ color: "var(--accent-amber)" }} />
            <div>
              <div className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>
                Share &amp; Embed Interactive 3D Widget
              </div>
              <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                Zero-backend URL hash · Embed live rotatable 3D models in blogs, Notion &amp; docs
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close share modal"
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Mode tabs */}
        <div
          className="px-4 pt-3 flex items-center gap-1"
          style={{ background: "var(--bg-surface)" }}
        >
          {(
            [
              { id: "url", label: "Direct URL", icon: Link2 },
              { id: "iframe", label: "Embed <iframe>", icon: Code2 },
              { id: "badge", label: "README Badge", icon: ExternalLink },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="px-2.5 py-1.5 rounded-[3px] border text-[10.5px] flex items-center gap-1.5 cursor-pointer"
                style={{
                  borderColor: active ? "var(--accent-amber)" : "var(--border-hairline)",
                  background: active ? "var(--accent-amber-soft)" : "var(--bg-canvas)",
                  color: active ? "var(--accent-amber)" : "var(--text-secondary)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                <Icon size={11} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 flex flex-col gap-3">
          <textarea
            readOnly
            value={activeContent}
            rows={tab === "iframe" ? 4 : 3}
            className="w-full p-2.5 rounded border text-[11px] font-mono resize-none select-all focus:outline-none"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10.5px] flex items-center gap-1 hover:underline"
              style={{ color: "var(--text-secondary)" }}
            >
              <ExternalLink size={11} />
              Preview ?embed=1 Widget
            </a>

            <button
              type="button"
              onClick={() => copyValue(tab, activeContent)}
              className="px-3 py-1.5 rounded text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{
                background: "var(--accent-bg)",
                color: "var(--accent-fg)",
              }}
            >
              {copiedKey === tab ? <Check size={12} /> : <Copy size={12} />}
              {copiedKey === tab ? "Copied!" : "Copy Snippet"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
