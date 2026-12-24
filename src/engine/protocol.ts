import type {
  ScultaExportFormat,
  ScultaFeaturesResult,
  ScultaLintReport,
  ScultaObservation,
  ScultaUnit,
  ScultaView,
} from "sculta-3d";

export type LintProfile = "general" | "mechanical" | "print";
export type DiagnosticMode = "shaded" | "section" | "wire" | "scale";

export interface UploadedAsset {
  name: string;
  size: number;
  bytes: Uint8Array;
}

export interface EvalResultPayload {
  ok: boolean;
  seq: number;
  elapsedMs: number;
  totalMs: number;
  unit: string;
  observation: ScultaObservation | null;
  glbBuffer: ArrayBuffer | null;
  lint: ScultaLintReport | null;
  features: Record<string, ScultaFeaturesResult>;
  error: string | null;
}

export type WorkerRequest =
  | { id: number; type: "INIT"; wasmUrl: string }
  | {
      id: number;
      type: "EVAL";
      seq: number;
      code: string;
      strict: boolean;
      unit?: ScultaUnit | string;
      lintProfile: LintProfile;
      includeDiagnostics: boolean;
    }
  | {
      id: number;
      type: "EXPORT";
      code: string;
      strict: boolean;
      format: ScultaExportFormat;
      part?: string;
      scene: boolean;
      size?: number;
      view?: ScultaView;
      mode?: DiagnosticMode;
    }
  | {
      id: number;
      type: "BLUEPRINT_SVG";
      code: string;
      strict: boolean;
    }
  | {
      id: number;
      type: "DIAGNOSTIC_PNG";
      code: string;
      strict: boolean;
      view: ScultaView;
      mode: DiagnosticMode;
      size: number;
    }
  | { id: number; type: "GET_SPEC" }
  | { id: number; type: "SET_ASSET"; name: string; bytes: ArrayBuffer }
  | { id: number; type: "REMOVE_ASSET"; name: string };

export type WorkerResponse =
  | { id: number; ok: true; type: "INIT"; specPreviewLen: number }
  | { id: number; ok: true; type: "EVAL"; payload: EvalResultPayload }
  | { id: number; ok: true; type: "EXPORT"; bytes: ArrayBuffer; format: ScultaExportFormat }
  | { id: number; ok: true; type: "BLUEPRINT_SVG"; svg: string; elapsedMs: number }
  | { id: number; ok: true; type: "DIAGNOSTIC_PNG"; bytes: ArrayBuffer; elapsedMs: number }
  | { id: number; ok: true; type: "GET_SPEC"; spec: string }
  | { id: number; ok: true; type: "SET_ASSET"; names: string[] }
  | { id: number; ok: true; type: "REMOVE_ASSET"; names: string[] }
  | { id: number; ok: false; error: string };
