import { useEffect, useRef, useState } from "react";
import { Check, KeyRound, Play, Send, Settings2, Sparkles, Trash2 } from "lucide-react";
import {
  buildSystemPrompt,
  completeChat,
  extractScultaCodeBlock,
  loadAiConfig,
  PROVIDER_PRESETS,
  saveAiConfig,
  type AiConfig,
  type AiProviderKind,
  type ChatMessage,
} from "./aiClient";
import { getScultaClient } from "../engine/client";

interface CopilotPanelProps {
  currentCode: string;
  queuedPrompt: { text: string; nonce: number } | null;
  onApplyCode: (code: string) => void;
}

interface UiTurn {
  id: number;
  role: "user" | "assistant";
  text: string;
  codeBlock?: string;
  verified?: "ok" | "repaired" | "error";
  verifyNote?: string;
}

const QUICK_PROMPTS = [
  "Add 4 countersunk M3 mounting holes to the base",
  "Design a parametric planetary gearbox in mm",
  "Create a vented Raspberry Pi enclosure with snap lip",
  "Optimize wall thickness for FDM 3D printing (>= 2.4mm)",
];

export function CopilotPanel({ currentCode, queuedPrompt, onApplyCode }: CopilotPanelProps) {
  const [config, setConfig] = useState<AiConfig>(() => loadAiConfig());
  const [showSettings, setShowSettings] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<UiTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const specCacheRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    saveAiConfig(config);
  }, [config]);

  useEffect(() => {
    if (queuedPrompt?.text) {
      setInput(queuedPrompt.text);
    }
  }, [queuedPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, statusMsg]);

  const handleProviderChange = (provider: AiProviderKind) => {
    const preset = PROVIDER_PRESETS[provider];
    setConfig((prev) => ({
      ...prev,
      provider,
      baseUrl: preset.baseUrl,
      model: preset.defaultModel,
    }));
  };

  const handleSend = async (promptOverride?: string) => {
    const prompt = (promptOverride ?? input).trim();
    if (!prompt || busy) return;

    const preset = PROVIDER_PRESETS[config.provider];
    if (preset.keyRequired && !config.apiKey.trim()) {
      setShowSettings(true);
      setStatusMsg("Configure your local API key first (stored only in browser localStorage).");
      return;
    }

    setInput("");
    setStatusMsg("Loading Sculta language spec...");
    setBusy(true);

    const userTurnId = Date.now();
    setTurns((prev) => [...prev, { id: userTurnId, role: "user", text: prompt }]);

    try {
      const client = getScultaClient();
      if (!specCacheRef.current) {
        specCacheRef.current = await client.getSpec();
      }

      const history: ChatMessage[] = [
        { role: "system", content: buildSystemPrompt(specCacheRef.current, currentCode) },
        ...turns.slice(-6).map((t) => ({ role: t.role, content: t.text })),
        { role: "user", content: prompt },
      ];

      const assistantTurnId = Date.now() + 1;
      setTurns((prev) => [
        ...prev,
        {
          id: assistantTurnId,
          role: "assistant",
          text: "",
        },
      ]);

      setStatusMsg(`Streaming from ${config.model}...`);
      let reply = await completeChat(config, history, undefined, (partial) => {
        const cleanProse = partial.replace(/```[\s\S]*?(?:```|$)/g, "").trim();
        setTurns((prev) =>
          prev.map((t) =>
            t.id === assistantTurnId
              ? { ...t, text: cleanProse || "Synthesizing Sculta-Pipe script..." }
              : t
          )
        );
      });
      let codeBlock = extractScultaCodeBlock(reply);
      let verified: UiTurn["verified"];
      let verifyNote: string | undefined;

      // Auto-verify generated code against real Sculta WASM (up to 2 self-healing retries)
      if (codeBlock) {
        for (let attempt = 0; attempt < 3; attempt++) {
          setStatusMsg(
            attempt === 0
              ? "Verifying watertight geometry in WASM..."
              : `Self-healing script (pass ${attempt}/2)...`
          );
          const { payload } = await client.evaluate({
            code: codeBlock,
            strict: true,
            lintProfile: "general",
            includeDiagnostics: false,
          });

          if (payload.ok) {
            verified = attempt === 0 ? "ok" : "repaired";
            const partCount = Object.keys(payload.observation?.parts ?? {}).length;
            verifyNote = `Watertight verified · ${partCount} part(s) · ${payload.elapsedMs.toFixed(1)}ms`;
            onApplyCode(codeBlock);
            break;
          }

          if (attempt < 2) {
            history.push(
              { role: "assistant", content: reply },
              {
                role: "user",
                content: `Sculta strict WASM evaluation failed with:\n${payload.error}\n\nFix the script and return only the corrected complete \`\`\`sculta code block.`,
              }
            );
            reply = await completeChat(config, history);
            const nextCode = extractScultaCodeBlock(reply);
            if (!nextCode) {
              verified = "error";
              verifyNote = payload.error ?? "Evaluation failed";
              break;
            }
            codeBlock = nextCode;
          } else {
            verified = "error";
            verifyNote = payload.error ?? "Evaluation failed after 2 retries";
          }
        }
      }

      setTurns((prev) =>
        prev.map((t) =>
          t.id === assistantTurnId
            ? {
                ...t,
                text: reply.replace(/```[\s\S]*?```/g, "").trim() || "Updated parametric Sculta script.",
                codeBlock: codeBlock ?? undefined,
                verified,
                verifyNote,
              }
            : t
        )
      );
      setStatusMsg(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setTurns((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: `Request failed: ${msg}`,
          verified: "error",
        },
      ]);
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header bar */}
      <div
        className="px-3 py-2 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-center gap-1.5">
          <Sparkles size={12} style={{ color: "var(--accent-amber)" }} />
          <span
            className="text-[10px] uppercase tracking-[0.09em] font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            BYOK CAD Copilot
          </span>
        </div>
        <div className="flex items-center gap-1">
          {turns.length > 0 && (
            <button
              type="button"
              onClick={() => setTurns([])}
              title="Clear thread"
              className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              <Trash2 size={11} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className="px-1.5 py-0.5 text-[10px] rounded border flex items-center gap-1 cursor-pointer"
            style={{
              borderColor: showSettings ? "var(--accent-amber)" : "var(--border-hairline)",
              color: showSettings ? "var(--accent-amber)" : "var(--text-secondary)",
              background: showSettings ? "var(--accent-amber-soft)" : "transparent",
            }}
          >
            <Settings2 size={10} />
            {PROVIDER_PRESETS[config.provider].label}
          </button>
        </div>
      </div>

      {/* Collapsible BYOK settings */}
      {showSettings && (
        <div
          className="p-3 border-b flex flex-col gap-2 shrink-0 text-[11px]"
          style={{
            background: "var(--bg-canvas)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-1 text-[10px]" style={{ color: "var(--text-muted)" }}>
            <KeyRound size={10} />
            <span>Direct browser fetch · Keys stay strictly in localStorage</span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {(Object.keys(PROVIDER_PRESETS) as AiProviderKind[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleProviderChange(key)}
                className="px-2 py-1 text-[10px] rounded border text-left cursor-pointer"
                style={{
                  borderColor: config.provider === key ? "var(--accent-amber)" : "var(--border-hairline)",
                  background: config.provider === key ? "var(--accent-amber-soft)" : "var(--bg-surface)",
                  color: config.provider === key ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {PROVIDER_PRESETS[key].label}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
              Base URL
            </span>
            <input
              type="text"
              value={config.baseUrl}
              onChange={(e) => setConfig((c) => ({ ...c, baseUrl: e.target.value }))}
              className="px-2 py-1 rounded border text-[11px] focus:outline-none"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
              Model
            </span>
            <input
              type="text"
              value={config.model}
              onChange={(e) => setConfig((c) => ({ ...c, model: e.target.value }))}
              className="px-2 py-1 rounded border text-[11px] focus:outline-none"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>
              API Key {config.provider === "ollama" ? "(optional)" : ""}
            </span>
            <input
              type="password"
              placeholder="sk-..."
              value={config.apiKey}
              onChange={(e) => setConfig((c) => ({ ...c, apiKey: e.target.value }))}
              className="px-2 py-1 rounded border text-[11px] focus:outline-none"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            />
          </label>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
        {turns.length === 0 ? (
          <div className="flex flex-col gap-2">
            <div className="font-sans-prose text-[11.5px]" style={{ color: "var(--text-secondary)" }}>
              Describe a 3D part or modification. Copilot injects the live Sculta spec, validates
              watertightness in WASM, and auto-repairs errors before applying.
            </div>
            <div className="flex flex-col gap-1 mt-1">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => setInput(qp)}
                  className="text-left px-2.5 py-1.5 rounded border text-[10.5px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  style={{
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-secondary)",
                    background: "var(--bg-canvas)",
                  }}
                >
                  &gt; {qp}
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn) => (
            <div
              key={turn.id}
              className="rounded border px-2.5 py-2 flex flex-col gap-1.5"
              style={{
                background: turn.role === "user" ? "var(--bg-elevated)" : "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <div
                className="text-[9.5px] uppercase tracking-wider"
                style={{ color: turn.role === "user" ? "var(--accent-amber)" : "var(--text-muted)" }}
              >
                {turn.role === "user" ? "you" : config.model}
              </div>
              <div
                className="font-sans-prose text-[11.5px] whitespace-pre-wrap break-words"
                style={{ color: "var(--text-primary)" }}
              >
                {turn.text}
              </div>

              {turn.verifyNote && (
                <div
                  className="px-2 py-1 rounded text-[10px] flex items-center gap-1"
                  style={{
                    background:
                      turn.verified === "error" ? "var(--status-err-soft)" : "var(--status-ok-soft)",
                    color: turn.verified === "error" ? "var(--status-err)" : "var(--status-ok)",
                  }}
                >
                  {turn.verified !== "error" && <Check size={10} />}
                  <span className="truncate">{turn.verifyNote}</span>
                </div>
              )}

              {turn.codeBlock && (
                <button
                  type="button"
                  onClick={() => onApplyCode(turn.codeBlock!)}
                  className="self-start px-2 py-1 rounded text-[10px] uppercase tracking-wider flex items-center gap-1 border cursor-pointer hover:bg-[var(--bg-hover)]"
                  style={{
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Play size={10} />
                  Apply Script
                </button>
              )}
            </div>
          ))
        )}

        {statusMsg && (
          <div
            className="text-[10.5px] px-2.5 py-1.5 rounded border animate-pulse"
            style={{
              background: "var(--accent-amber-soft)",
              borderColor: "var(--accent-amber)",
              color: "var(--accent-amber)",
            }}
          >
            {statusMsg}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-2.5 border-t flex gap-1.5 shrink-0"
        style={{ borderColor: "var(--border-hairline)", background: "var(--bg-canvas)" }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
          placeholder="Ask Copilot to edit or generate..."
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded border text-[11.5px] focus:outline-none"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
          }}
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="px-2.5 py-1.5 rounded text-[11px] flex items-center justify-center cursor-pointer disabled:opacity-40"
          style={{
            background: "var(--accent-bg)",
            color: "var(--accent-fg)",
          }}
          title="Send prompt"
        >
          <Send size={12} />
        </button>
      </form>
    </div>
  );
}
