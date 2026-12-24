import type { ScultaExportFormat, ScultaView } from "sculta-3d";
import type {
  DiagnosticMode,
  EvalResultPayload,
  LintProfile,
  WorkerRequest,
  WorkerResponse,
} from "./protocol";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type WorkerRequestPayload = DistributiveOmit<WorkerRequest, "id">;

type PendingResolver = {
  resolve: (res: WorkerResponse) => void;
  reject: (err: Error) => void;
};

export class ScultaClient {
  private worker: Worker;
  private nextId = 1;
  private evalSeq = 0;
  private pending = new Map<number, PendingResolver>();
  private readyPromise: Promise<void>;

  constructor() {
    this.worker = new Worker(new URL("./sculta.worker.ts", import.meta.url), {
      type: "module",
    });

    this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const res = event.data;
      const entry = this.pending.get(res.id);
      if (!entry) return;
      this.pending.delete(res.id);
      if (res.ok) {
        entry.resolve(res);
      } else {
        entry.reject(new Error(res.error));
      }
    };

    this.worker.onerror = (event) => {
      const err = new Error(event.message || "Sculta Worker crashed");
      for (const entry of this.pending.values()) {
        entry.reject(err);
      }
      this.pending.clear();
    };

    const wasmUrl = new URL("./sculta.wasm", window.location.href).href;
    this.readyPromise = this.request({ type: "INIT", wasmUrl }).then(() => undefined);
  }

  private request<T extends WorkerResponse>(
    msg: WorkerRequestPayload,
    transfer?: Transferable[]
  ): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (res: WorkerResponse) => void,
        reject,
      });
      this.worker.postMessage({ ...msg, id }, { transfer });
    });
  }

  async waitReady(): Promise<void> {
    await this.readyPromise;
  }

  async evaluate(params: {
    code: string;
    strict: boolean;
    lintProfile: LintProfile;
    includeDiagnostics: boolean;
  }): Promise<{ payload: EvalResultPayload; isLatest: boolean }> {
    await this.readyPromise;
    const seq = ++this.evalSeq;
    const res = await this.request<Extract<WorkerResponse, { type: "EVAL" }>>({
      type: "EVAL",
      seq,
      code: params.code,
      strict: params.strict,
      lintProfile: params.lintProfile,
      includeDiagnostics: params.includeDiagnostics,
    });
    return {
      payload: res.payload,
      isLatest: seq === this.evalSeq,
    };
  }

  async exportModel(params: {
    code: string;
    strict: boolean;
    format: ScultaExportFormat;
    part?: string;
    scene: boolean;
    size?: number;
    view?: ScultaView;
    mode?: DiagnosticMode;
  }): Promise<Uint8Array> {
    await this.readyPromise;
    const res = await this.request<Extract<WorkerResponse, { type: "EXPORT" }>>({
      type: "EXPORT",
      ...params,
    });
    return new Uint8Array(res.bytes);
  }

  async renderBlueprintSvg(code: string, strict: boolean): Promise<{ svg: string; elapsedMs: number }> {
    await this.readyPromise;
    const res = await this.request<Extract<WorkerResponse, { type: "BLUEPRINT_SVG" }>>({
      type: "BLUEPRINT_SVG",
      code,
      strict,
    });
    return { svg: res.svg, elapsedMs: res.elapsedMs };
  }

  async renderDiagnosticPng(params: {
    code: string;
    strict: boolean;
    view: ScultaView;
    mode: DiagnosticMode;
    size: number;
  }): Promise<{ bytes: Uint8Array; elapsedMs: number }> {
    await this.readyPromise;
    const res = await this.request<Extract<WorkerResponse, { type: "DIAGNOSTIC_PNG" }>>({
      type: "DIAGNOSTIC_PNG",
      ...params,
    });
    return { bytes: new Uint8Array(res.bytes), elapsedMs: res.elapsedMs };
  }

  async getSpec(): Promise<string> {
    await this.readyPromise;
    const res = await this.request<Extract<WorkerResponse, { type: "GET_SPEC" }>>({
      type: "GET_SPEC",
    });
    return res.spec;
  }

  async addAsset(name: string, bytes: Uint8Array): Promise<string[]> {
    await this.readyPromise;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const res = await this.request<Extract<WorkerResponse, { type: "SET_ASSET" }>>(
      { type: "SET_ASSET", name, bytes: copy.buffer },
      [copy.buffer]
    );
    return res.names;
  }

  async removeAsset(name: string): Promise<string[]> {
    await this.readyPromise;
    const res = await this.request<Extract<WorkerResponse, { type: "REMOVE_ASSET" }>>({
      type: "REMOVE_ASSET",
      name,
    });
    return res.names;
  }

  dispose() {
    this.worker.terminate();
  }
}

let singleton: ScultaClient | null = null;
export function getScultaClient(): ScultaClient {
  if (!singleton) singleton = new ScultaClient();
  return singleton;
}
