import { loadSculta, type ScultaEngine, type ScultaFeaturesResult } from "sculta-3d/edge";
import type { EvalResultPayload, WorkerRequest, WorkerResponse } from "./protocol";

let engine: ScultaEngine | null = null;
let cachedWasmUrl = "";
const uploadedAssets = new Map<string, Uint8Array>();

async function ensureEngine(wasmUrl?: string): Promise<ScultaEngine> {
  if (wasmUrl) cachedWasmUrl = wasmUrl;
  if (engine) return engine;
  if (!cachedWasmUrl) {
    throw new Error("Sculta WASM URL not initialized.");
  }
  const resp = await fetch(cachedWasmUrl);
  if (!resp.ok) {
    throw new Error(`Failed to fetch sculta.wasm (${resp.status})`);
  }
  engine = await loadSculta(resp);
  return engine;
}

function detectUnitFromCode(code: string, fallback = "m"): string {
  const m = code.match(/^\s*units\(\s*["'](m|cm|mm|um|in|ft)["']\s*\)/m);
  return m?.[1] ?? fallback;
}

function attachAssets(session: ReturnType<ScultaEngine["createSession"]>) {
  for (const [name, bytes] of uploadedAssets.entries()) {
    session.insertAsset(name, bytes);
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function post(msg: WorkerResponse, transfer?: Transferable[]) {
  self.postMessage(msg, { transfer });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  try {
    if (req.type === "INIT") {
      const eng = await ensureEngine(req.wasmUrl);
      const spec = eng.spec({ dialect: "pipe" });
      post({ id: req.id, ok: true, type: "INIT", specPreviewLen: spec.length });
      return;
    }

    if (req.type === "SET_ASSET") {
      uploadedAssets.set(req.name, new Uint8Array(req.bytes));
      post({ id: req.id, ok: true, type: "SET_ASSET", names: Array.from(uploadedAssets.keys()) });
      return;
    }

    if (req.type === "REMOVE_ASSET") {
      uploadedAssets.delete(req.name);
      post({ id: req.id, ok: true, type: "REMOVE_ASSET", names: Array.from(uploadedAssets.keys()) });
      return;
    }

    const eng = await ensureEngine();

    if (req.type === "GET_SPEC") {
      const spec = eng.spec({ dialect: "pipe" });
      post({ id: req.id, ok: true, type: "GET_SPEC", spec });
      return;
    }

    if (req.type === "EVAL") {
      const t0 = performance.now();
      const session = eng.createSession();
      try {
        attachAssets(session);
        if (req.unit) session.setUnit(req.unit);

        let observation = null;
        let glbBuffer: ArrayBuffer | null = null;
        let lint = null;
        const features: Record<string, ScultaFeaturesResult> = {};
        let evalErr: string | null = null;

        try {
          observation = session.eval(req.code, {
            dialect: "pipe",
            strict: req.strict,
            unit: req.unit,
          });
          const partNames = Object.keys(observation.parts ?? {});

          if (partNames.length > 0) {
            const rawGlb =
              partNames.length > 1
                ? session.exportSceneBytes("glb")
                : session.exportBytes("glb", { part: partNames[0] });
            glbBuffer = toArrayBuffer(rawGlb);

            if (req.includeDiagnostics) {
              try {
                lint = session.lint({ profile: req.lintProfile });
              } catch {
                lint = null;
              }
              const inspectTargets = partNames.slice(0, 8);
              for (const partName of inspectTargets) {
                try {
                  features[partName] = session.features(partName);
                } catch {
                  // Individual part feature extraction can be skipped safely
                }
              }
            }
          }
        } catch (err) {
          evalErr = err instanceof Error ? err.message : String(err);
        }

        const totalMs = performance.now() - t0;
        const payload: EvalResultPayload = {
          ok: evalErr === null,
          seq: req.seq,
          elapsedMs: observation?.elapsed_ms ?? totalMs,
          totalMs,
          unit: detectUnitFromCode(req.code, req.unit ? String(req.unit) : "m"),
          observation,
          glbBuffer,
          lint,
          features,
          error: evalErr,
        };

        const transfers: Transferable[] = glbBuffer ? [glbBuffer] : [];
        post({ id: req.id, ok: true, type: "EVAL", payload }, transfers);
      } finally {
        session.free();
      }
      return;
    }

    if (req.type === "EXPORT") {
      const session = eng.createSession();
      try {
        attachAssets(session);
        const obs = session.eval(req.code, { dialect: "pipe", strict: req.strict });
        const partNames = Object.keys(obs.parts ?? {});
        if (partNames.length === 0) {
          throw new Error("Scene has no exportable named parts.");
        }

        let outBytes: Uint8Array;
        if (req.format === "svg") {
          const svg = session.exportSceneSvg();
          outBytes = new TextEncoder().encode(svg);
        } else if (req.format === "png") {
          outBytes = session.exportViewPngBytes({
            scene: req.scene,
            part: req.scene ? undefined : req.part ?? partNames[partNames.length - 1],
            size: req.size ?? 1024,
            view: req.view ?? "quad",
            mode: req.mode ?? "shaded",
            labels: true,
          });
        } else if (req.scene) {
          outBytes = session.exportSceneBytes(req.format);
        } else {
          outBytes = session.exportBytes(req.format, {
            part: req.part ?? partNames[partNames.length - 1],
          });
        }

        const buf = toArrayBuffer(outBytes);
        post({ id: req.id, ok: true, type: "EXPORT", bytes: buf, format: req.format }, [buf]);
      } finally {
        session.free();
      }
      return;
    }

    if (req.type === "BLUEPRINT_SVG") {
      const t0 = performance.now();
      const session = eng.createSession();
      try {
        attachAssets(session);
        session.eval(req.code, { dialect: "pipe", strict: req.strict });
        const svg = session.exportSceneSvg();
        post({
          id: req.id,
          ok: true,
          type: "BLUEPRINT_SVG",
          svg,
          elapsedMs: performance.now() - t0,
        });
      } finally {
        session.free();
      }
      return;
    }

    if (req.type === "DIAGNOSTIC_PNG") {
      const t0 = performance.now();
      const session = eng.createSession();
      try {
        attachAssets(session);
        session.eval(req.code, { dialect: "pipe", strict: req.strict });
        const bytes = session.exportViewPngBytes({
          scene: true,
          view: req.view,
          mode: req.mode,
          size: req.size,
          labels: true,
        });
        const buf = toArrayBuffer(bytes);
        post(
          {
            id: req.id,
            ok: true,
            type: "DIAGNOSTIC_PNG",
            bytes: buf,
            elapsedMs: performance.now() - t0,
          },
          [buf]
        );
      } finally {
        session.free();
      }
      return;
    }
  } catch (err) {
    // Recover from potential WebAssembly RuntimeError trap by resetting cached engine
    if (err instanceof WebAssembly.RuntimeError) {
      engine = null;
    }
    const message = err instanceof Error ? err.message : String(err);
    post({ id: req.id, ok: false, error: message });
  }
};
