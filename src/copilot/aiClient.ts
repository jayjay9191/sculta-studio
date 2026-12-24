export type AiProviderKind = "openai" | "deepseek" | "openrouter" | "ollama" | "custom";

export interface AiConfig {
  provider: AiProviderKind;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export const PROVIDER_PRESETS: Record<
  AiProviderKind,
  { label: string; baseUrl: string; defaultModel: string; keyRequired: boolean }
> = {
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4.1-mini",
    keyRequired: true,
  },
  deepseek: {
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    keyRequired: true,
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "anthropic/claude-sonnet-4",
    keyRequired: true,
  },
  ollama: {
    label: "Local Ollama",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "qwen2.5-coder:14b",
    keyRequired: false,
  },
  custom: {
    label: "Custom OpenAI-Compatible",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    keyRequired: true,
  },
};

const STORAGE_KEY = "sculta-studio.ai-config.v1";

export function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiConfig>;
      const provider = parsed.provider && parsed.provider in PROVIDER_PRESETS ? parsed.provider : "deepseek";
      const preset = PROVIDER_PRESETS[provider];
      return {
        provider,
        baseUrl: parsed.baseUrl || preset.baseUrl,
        apiKey: parsed.apiKey || "",
        model: parsed.model || preset.defaultModel,
      };
    }
  } catch {
    // Ignore storage error
  }
  return {
    provider: "deepseek",
    baseUrl: PROVIDER_PRESETS.deepseek.baseUrl,
    apiKey: "",
    model: PROVIDER_PRESETS.deepseek.defaultModel,
  };
}

export function saveAiConfig(cfg: AiConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota issues
  }
}

export function buildSystemPrompt(scultaSpec: string, currentCode: string): string {
  const trimmedSpec = scultaSpec.slice(0, 7500);
  return `You are Sculta Studio Copilot, an expert parametric CAD engineer writing watertight Sculta-Pipe scripts for the pure-Rust Sculta 3D engine.

RULES:
1. Always return the complete runnable Sculta-Pipe script inside a single fenced \`\`\`sculta code block.
2. Put key dimensions at the top as scalar variables with range annotations so Sculta Studio auto-generates live parametric sliders, e.g.:
   width = 60.0 # @range(30, 120, 2) @label(Width mm)
3. Start parts in millimeters with units("mm"). Use # for comments (never /* */).
4. Keep geometry strictly watertight: make through-cutters taller than plates, overlap add() joins slightly (0.2mm), apply bevel() before shell().
5. Apply tasteful industrial PBR materials via | mat("name", color=(r,g,b), metallic=..., roughness=...).
6. Briefly explain the engineering changes in 1-2 sentences outside the code block.

CURRENT SCRIPT:
\`\`\`sculta
${currentCode}
\`\`\`

SCULTA-PIPE REFERENCE:
${trimmedSpec}`;
}

export function extractScultaCodeBlock(text: string): string | null {
  const fenced = text.match(/```(?:sculta|pipe|python|txt)?\s*\n([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  return null;
}

export async function completeChat(
  config: AiConfig,
  messages: ChatMessage[],
  signal?: AbortSignal,
  onDelta?: (partialText: string) => void
): Promise<string> {
  const endpoint = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }

  const useStream = Boolean(onDelta);
  const resp = await fetch(endpoint, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify({
      model: config.model.trim(),
      temperature: 0.25,
      stream: useStream,
      messages,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => resp.statusText);
    throw new Error(`AI API ${resp.status}: ${errText.slice(0, 280)}`);
  }

  const contentType = resp.headers.get("content-type") ?? "";
  if (useStream && resp.body && contentType.includes("text/event-stream")) {
    const reader = resp.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let full = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const parsed = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const chunk = parsed.choices?.[0]?.delta?.content;
          if (chunk) {
            full += chunk;
            onDelta?.(full);
          }
        } catch {
          // Ignore partial SSE JSON chunks
        }
      }
    }
    if (full) return full;
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Empty completion returned by model.");
  }
  onDelta?.(content);
  return content;
}
