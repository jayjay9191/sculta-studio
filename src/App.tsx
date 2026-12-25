import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  Box,
  Camera,
  Clock,
  ExternalLink,
  FolderOpen,
  Palette,
  Save,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { ScultaFeaturesResult, ScultaInvariants, ScultaLintReport } from "sculta-3d";
import { getScultaClient } from "./engine/client";
import { extractParams, updateParamInCode } from "./engine/params";
import { updatePartMaterialInCode } from "./engine/materials";
import type { LintProfile } from "./engine/protocol";
import { MODEL_PRESETS, type ModelPreset } from "./presets/gallery";
import { ScultaEditor } from "./editor/ScultaEditor";
import { ParametricBar } from "./editor/ParametricBar";
import { ReferenceDrawer } from "./editor/ReferenceDrawer";
import { HistoryDrawer } from "./editor/HistoryDrawer";
import { ThreeViewport } from "./viewport/ThreeViewport";
import { BlueprintView } from "./viewport/BlueprintView";
import type { CameraPreset, RenderTelemetry, ScenePartState } from "./viewport/sceneController";
import { PartsTree } from "./inspector/PartsTree";
import { QualityPanel } from "./inspector/QualityPanel";
import { CopilotPanel } from "./copilot/CopilotPanel";
import { TopBar, type CenterViewMode } from "./ui/TopBar";
import { StatusBar } from "./ui/StatusBar";
import { CommandPalette, type PaletteCommand } from "./ui/CommandPalette";
import { ExportModal } from "./ui/ExportModal";
import { ShortcutsModal } from "./ui/ShortcutsModal";
import { GalleryModal } from "./ui/GalleryModal";
import { ShareModal } from "./ui/ShareModal";
import { OpenScadModal } from "./ui/OpenScadModal";
import { decodeShareHash } from "./utils/share";
import { loadLocale, saveLocale, UI_STRINGS, type Locale } from "./i18n/locale";
import {
  clearSnapshots,
  createSnapshot,
  deleteSavedProject,
  loadSavedProjects,
  loadSnapshots,
  saveProjectEntry,
  type CodeSnapshot,
  type SavedProject,
} from "./workspace/storage";

type RightTab = "parts" | "quality" | "copilot";

const THEME_STORAGE_KEY = "sculta-studio.theme.v1";

function getInitialCodeAndPreset(): { code: string; presetId: string } {
  const fromHash = decodeShareHash(window.location.hash);
  if (fromHash) {
    return { code: fromHash, presetId: "custom" };
  }
  const params = new URLSearchParams(window.location.search);
  const requestedPreset = params.get("preset");
  if (requestedPreset) {
    const matched = MODEL_PRESETS.find((p) => p.id === requestedPreset);
    if (matched) return { code: matched.code, presetId: matched.id };
  }
  const first = MODEL_PRESETS[0];
  return { code: first.code, presetId: first.id };
}

export default function App() {
  const initial = useMemo(() => getInitialCodeAndPreset(), []);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const qTheme = new URLSearchParams(window.location.search).get("theme");
    if (qTheme === "light" || qTheme === "dark") return qTheme;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  });
  const [locale, setLocale] = useState<Locale>(() => loadLocale());
  const t = UI_STRINGS[locale];

  const [presetId, setPresetId] = useState<string>(initial.presetId);
  const [activeProject, setActiveProject] = useState<SavedProject | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => loadSavedProjects());
  const [snapshots, setSnapshots] = useState<CodeSnapshot[]>(() => loadSnapshots());
  const [justSnapped, setJustSnapped] = useState(false);
  const [leftDrawer, setLeftDrawer] = useState<"none" | "reference" | "history">("none");

  const [code, setCode] = useState<string>(initial.code);
  const [strict, setStrict] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<CenterViewMode>("viewport");
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [rightTab, setRightTab] = useState<RightTab>("parts");
  const [leftWidthPct, setLeftWidthPct] = useState<number>(36);
  const [draggingSplit, setDraggingSplit] = useState<boolean>(false);

  const [wasmReady, setWasmReady] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [evalHistoryMs, setEvalHistoryMs] = useState<number[]>([]);
  const [telemetry, setTelemetry] = useState<RenderTelemetry | null>(null);
  const [unit, setUnit] = useState<string>("mm");
  const [glbBuffer, setGlbBuffer] = useState<ArrayBuffer | null>(null);
  const [parts, setParts] = useState<Record<string, ScultaInvariants>>({});
  const [lint, setLint] = useState<ScultaLintReport | null>(null);
  const [lintProfile, setLintProfile] = useState<LintProfile>("general");
  const [features, setFeatures] = useState<Record<string, ScultaFeaturesResult>>({});
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalNonce, setEvalNonce] = useState<number>(0);
  const [resetCameraNonce, setResetCameraNonce] = useState<number>(0);

  const [partState, setPartState] = useState<ScenePartState>({
    hidden: new Set(),
    isolated: null,
    selected: null,
    hovered: null,
  });
  const [focusPartRequest, setFocusPartRequest] = useState<{ name: string; nonce: number } | null>(
    null
  );
  const [jumpToPart, setJumpToPart] = useState<{ name: string; nonce: number } | null>(null);
  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: CameraPreset;
    nonce: number;
  } | null>(null);

  const [animatingParam, setAnimatingParam] = useState<string | null>(null);
  const animDirRef = useRef<1 | -1>(1);
  const animInFlightRef = useRef<boolean>(false);

  const [uploadedAssets, setUploadedAssets] = useState<string[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [scadOpen, setScadOpen] = useState(false);
  const [embedParamsOpen, setEmbedParamsOpen] = useState(false);
  const [quadView, setQuadView] = useState(false);
  const isEmbedMode = useMemo(
    () => new URLSearchParams(window.location.search).get("embed") === "1",
    []
  );
  const [queuedAiPrompt, setQueuedAiPrompt] = useState<{ text: string; nonce: number } | null>(
    null
  );

  const debounceRef = useRef<number | null>(null);
  const rafEvalRef = useRef<number | null>(null);
  const latestCodeRef = useRef(code);
  latestCodeRef.current = code;
  const strictRef = useRef(strict);
  strictRef.current = strict;
  const lintProfileRef = useRef(lintProfile);
  lintProfileRef.current = lintProfile;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    saveLocale(locale);
  }, [locale]);

  const runEval = useCallback(async (script: string, includeDiagnostics: boolean) => {
    const client = getScultaClient();
    setIsEvaluating(true);
    try {
      await client.waitReady();
      setWasmReady(true);
      const { payload, isLatest } = await client.evaluate({
        code: script,
        strict: strictRef.current,
        lintProfile: lintProfileRef.current,
        includeDiagnostics,
      });
      if (!isLatest) return;

      setElapsedMs(payload.elapsedMs);
      setEvalHistoryMs((prev) => [...prev.slice(-13), payload.elapsedMs]);
      setUnit(payload.unit);
      if (payload.ok) {
        setEvalError(null);
        setParts(payload.observation?.parts ?? {});
        if (payload.glbBuffer) {
          setGlbBuffer(payload.glbBuffer);
        }
        if (includeDiagnostics) {
          setLint(payload.lint);
          setFeatures(payload.features);
        }
        setEvalNonce((n) => n + 1);
      } else {
        setEvalError(payload.error ?? "Evaluation failed");
      }
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsEvaluating(false);
    }
  }, []);

  useEffect(() => {
    runEval(initial.code, true);
  }, [initial.code, runEval]);

  useEffect(() => {
    if (!wasmReady) return;
    runEval(latestCodeRef.current, true);
  }, [strict, lintProfile, wasmReady, runEval]);

  const scheduleDebouncedEval = useCallback(
    (nextCode: string) => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        runEval(nextCode, true);
      }, 220);
    },
    [runEval]
  );

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setCode(nextCode);
      scheduleDebouncedEval(nextCode);
    },
    [scheduleDebouncedEval]
  );

  const params = useMemo(() => extractParams(code), [code]);
  const partNames = useMemo(() => Object.keys(parts), [parts]);

  // Live parametric animation loop (waits cleanly for each WASM frame)
  useEffect(() => {
    if (!animatingParam) return;
    let cancelled = false;

    const timer = window.setInterval(async () => {
      if (cancelled || animInFlightRef.current) return;
      const currentParams = extractParams(latestCodeRef.current);
      const target = currentParams.find((p) => p.name === animatingParam);
      if (!target) {
        setAnimatingParam(null);
        return;
      }

      const span = target.max - target.min;
      const stepSize = Math.max(target.step, span / 48);
      let nextVal = target.value + animDirRef.current * stepSize;
      if (nextVal >= target.max) {
        nextVal = target.max;
        animDirRef.current = -1;
      } else if (nextVal <= target.min) {
        nextVal = target.min;
        animDirRef.current = 1;
      }

      const updated = updateParamInCode(latestCodeRef.current, target.name, nextVal);
      setCode(updated);
      latestCodeRef.current = updated;
      animInFlightRef.current = true;
      try {
        await runEval(updated, false);
      } finally {
        animInFlightRef.current = false;
      }
    }, 65);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      runEval(latestCodeRef.current, true);
    };
  }, [animatingParam, runEval]);

  const handleChangeParam = useCallback(
    (name: string, value: number, isDragging: boolean) => {
      if (animatingParam === name) setAnimatingParam(null);
      const updated = updateParamInCode(latestCodeRef.current, name, value);
      setCode(updated);
      latestCodeRef.current = updated;
      if (isDragging) {
        if (rafEvalRef.current !== null) cancelAnimationFrame(rafEvalRef.current);
        rafEvalRef.current = requestAnimationFrame(() => {
          runEval(latestCodeRef.current, false);
        });
      } else {
        runEval(updated, true);
      }
    },
    [animatingParam, runEval]
  );

  const handleCommitParam = useCallback(() => {
    runEval(latestCodeRef.current, true);
  }, [runEval]);

  const handleSelectPreset = useCallback(
    (preset: ModelPreset) => {
      setAnimatingParam(null);
      setActiveProject(null);
      setPresetId(preset.id);
      setCode(preset.code);
      latestCodeRef.current = preset.code;
      setPartState({ hidden: new Set(), isolated: null, selected: null, hovered: null });
      setResetCameraNonce((n) => n + 1);
      if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      runEval(preset.code, true);
    },
    [runEval]
  );

  const handleLoadProject = useCallback(
    (proj: SavedProject) => {
      setAnimatingParam(null);
      setActiveProject(proj);
      setPresetId("custom");
      setCode(proj.code);
      latestCodeRef.current = proj.code;
      setPartState({ hidden: new Set(), isolated: null, selected: null, hovered: null });
      setResetCameraNonce((n) => n + 1);
      runEval(proj.code, true);
    },
    [runEval]
  );

  const handleSaveProject = useCallback(
    (name: string) => {
      const { projects, saved } = saveProjectEntry(
        name,
        latestCodeRef.current,
        activeProject?.id
      );
      setSavedProjects(projects);
      setActiveProject(saved);
    },
    [activeProject]
  );

  const handleDeleteProject = useCallback(
    (id: string) => {
      const next = deleteSavedProject(id);
      setSavedProjects(next);
      if (activeProject?.id === id) {
        setActiveProject(null);
      }
    },
    [activeProject]
  );

  const handleCreateSnapshot = useCallback(() => {
    const firstComment = latestCodeRef.current.match(/^\s*#\s*(.+)$/m)?.[1]?.trim();
    const label = firstComment ? firstComment.slice(0, 36) : undefined;
    const next = createSnapshot(latestCodeRef.current, partNames.length, label);
    setSnapshots(next);
    setJustSnapped(true);
    setTimeout(() => setJustSnapped(false), 1200);
  }, [partNames.length]);

  const handleSaveLocalFile = useCallback(() => {
    const slug = activeProject
      ? activeProject.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      : presetId === "custom"
        ? "model"
        : presetId;
    const blob = new Blob([latestCodeRef.current], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.sculta`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [activeProject, presetId]);

  const handleOpenLocalFile = useCallback(
    async (file: File) => {
      const text = await file.text();
      setAnimatingParam(null);
      setPresetId("custom");
      setActiveProject(null);
      setCode(text);
      latestCodeRef.current = text;
      setResetCameraNonce((n) => n + 1);
      runEval(text, true);
    },
    [runEval]
  );

  const handleInsertSnippet = useCallback(
    (snippet: string) => {
      const trimmed = latestCodeRef.current.replace(/\s+$/, "");
      const next = `${trimmed}\n${snippet}\n`;
      setCode(next);
      latestCodeRef.current = next;
      runEval(next, true);
    },
    [runEval]
  );

  const handleResetPreset = useCallback(() => {
    setAnimatingParam(null);
    if (activeProject) {
      handleLoadProject(activeProject);
      return;
    }
    const preset = MODEL_PRESETS.find((p) => p.id === presetId) ?? MODEL_PRESETS[0];
    handleSelectPreset(preset);
  }, [activeProject, presetId, handleLoadProject, handleSelectPreset]);

  const handleUploadAsset = useCallback(
    async (file: File) => {
      const buf = await file.arrayBuffer();
      const client = getScultaClient();
      const names = await client.addAsset(file.name, new Uint8Array(buf));
      setUploadedAssets(names);
      setRightOpen(true);
      setRightTab("parts");
      runEval(latestCodeRef.current, true);
    },
    [runEval]
  );

  const handleRemoveAsset = useCallback(
    async (name: string) => {
      const client = getScultaClient();
      const names = await client.removeAsset(name);
      setUploadedAssets(names);
      runEval(latestCodeRef.current, true);
    },
    [runEval]
  );

  const handleShareUrl = useCallback(() => {
    setShareOpen(true);
  }, []);

  const handleToggleHide = useCallback((name: string) => {
    setPartState((prev) => {
      const nextHidden = new Set(prev.hidden);
      if (nextHidden.has(name)) nextHidden.delete(name);
      else nextHidden.add(name);
      return { ...prev, hidden: nextHidden };
    });
  }, []);

  const handleToggleIsolate = useCallback((name: string) => {
    setPartState((prev) => ({
      ...prev,
      isolated: prev.isolated === name ? null : name,
    }));
  }, []);

  const handleSelectPart = useCallback((name: string | null) => {
    setPartState((prev) => ({ ...prev, selected: name }));
    if (name) {
      setJumpToPart({ name, nonce: Date.now() });
    }
  }, []);

  const handleHoverPart = useCallback((name: string | null) => {
    setPartState((prev) => ({ ...prev, hovered: name }));
  }, []);

  const handlePartsDiscovered = useCallback(() => {}, []);

  // Global keyboard shortcuts (Cmd/Ctrl+K, Cmd/Ctrl+S, ?, 1-4 views)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveLocalFile();
        return;
      }

      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.closest(".cm-editor") !== null);
      if (inEditable || paletteOpen || exportOpen || galleryOpen) return;

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((s) => !s);
        return;
      }

      if (e.key.toLowerCase() === "q" && viewMode === "viewport") {
        e.preventDefault();
        setQuadView((q) => !q);
        return;
      }

      const viewKeys: Record<string, CameraPreset> = {
        "1": "iso",
        "2": "front",
        "3": "right",
        "4": "top",
      };
      if (viewKeys[e.key] && viewMode === "viewport") {
        setCameraPresetRequest({ preset: viewKeys[e.key], nonce: Date.now() });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paletteOpen, exportOpen, galleryOpen, viewMode, handleSaveLocalFile]);

  useEffect(() => {
    if (!draggingSplit) return;
    const onMove = (e: MouseEvent) => {
      const pct = (e.clientX / window.innerWidth) * 100;
      setLeftWidthPct(Math.min(54, Math.max(22, pct)));
    };
    const onUp = () => setDraggingSplit(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [draggingSplit]);

  const paletteCommands = useMemo<PaletteCommand[]>(() => {
    const cmds: PaletteCommand[] = [
      {
        id: "run-eval",
        group: "Engine",
        label: "Evaluate Script Now",
        hint: "⌘↵",
        run: () => runEval(latestCodeRef.current, true),
      },
      {
        id: "save-sculta-file",
        group: "File",
        label: "Download Current .sculta Script File",
        hint: "⌘S",
        run: () => handleSaveLocalFile(),
      },
      {
        id: "take-snapshot",
        group: "Workspace",
        label: "Save Revision Snapshot",
        run: () => handleCreateSnapshot(),
      },
      {
        id: "open-scad-converter",
        group: "Import",
        label: "Convert OpenSCAD Snippet -> Sculta-Pipe",
        run: () => setScadOpen(true),
      },
      {
        id: "open-gallery",
        group: "Gallery",
        label: `Browse Visual Preset Gallery (${MODEL_PRESETS.length} Models)`,
        run: () => setGalleryOpen(true),
      },
      {
        id: "toggle-quad-view",
        group: "View",
        label: "Toggle 2×2 Synchronized Quad CAD Viewport",
        hint: "Q",
        run: () => {
          setViewMode("viewport");
          setQuadView((q) => !q);
        },
      },
      {
        id: "open-shortcuts",
        group: "Help",
        label: "Show Keyboard Shortcuts & Parametric Guide",
        hint: "?",
        run: () => setShortcutsOpen(true),
      },
      {
        id: "toggle-reference",
        group: "Editor",
        label: "Toggle PBR Material Swatches & Pipe Snippets",
        run: () => setLeftDrawer((d) => (d === "reference" ? "none" : "reference")),
      },
      {
        id: "open-export",
        group: "Export",
        label: "Export Model (GLB / STEP / 3MF / STL / OBJ / SVG / PNG)",
        run: () => setExportOpen(true),
      },
      {
        id: "share-url",
        group: "Share",
        label: "Copy Shareable Model URL",
        run: () => handleShareUrl(),
      },
      {
        id: "view-3d",
        group: "View",
        label: "Switch to Interactive 3D PBR Viewport",
        run: () => setViewMode("viewport"),
      },
      {
        id: "view-blueprint",
        group: "View",
        label: "Switch to 2D Dimensioned Engineering Blueprint (SVG)",
        run: () => setViewMode("blueprint"),
      },
      {
        id: "view-diagnostic",
        group: "View",
        label: "Switch to Pure-Rust Diagnostic Renderer (Section / Wire / Scale)",
        run: () => setViewMode("diagnostic"),
      },
      {
        id: "toggle-theme",
        group: "Theme",
        label: `Switch to ${theme === "dark" ? "OpenCode Light Paper" : "OpenCode Dark Charcoal"} Theme`,
        run: () => setTheme((t2) => (t2 === "dark" ? "light" : "dark")),
      },
      {
        id: "toggle-locale",
        group: "Language",
        label: `Switch Interface Language to ${locale === "en" ? "简体中文" : "English"}`,
        run: () => setLocale((l) => (l === "en" ? "zh" : "en")),
      },
      {
        id: "toggle-strict",
        group: "Engine",
        label: `Toggle Strict Watertight Mode (Currently ${strict ? "ON" : "OFF"})`,
        run: () => setStrict((s) => !s),
      },
      {
        id: "open-copilot",
        group: "Inspector",
        label: "Open BYOK AI CAD Copilot",
        run: () => {
          setRightOpen(true);
          setRightTab("copilot");
        },
      },
      {
        id: "open-quality",
        group: "Inspector",
        label: "Open DFM Audit, Mass Estimator & BOM",
        run: () => {
          setRightOpen(true);
          setRightTab("quality");
        },
      },
      ...MODEL_PRESETS.map((p) => ({
        id: `preset-${p.id}`,
        group: "Gallery",
        label: `Load Preset: ${locale === "zh" ? `${p.nameZh} (${p.name})` : p.name}`,
        hint: p.category,
        run: () => handleSelectPreset(p),
      })),
    ];
    return cmds;
  }, [
    theme,
    locale,
    strict,
    runEval,
    handleSaveLocalFile,
    handleCreateSnapshot,
    handleShareUrl,
    handleSelectPreset,
  ]);

  const currentPreset = useMemo(
    () => MODEL_PRESETS.find((p) => p.id === presetId) ?? null,
    [presetId]
  );
  const isUnmodifiedPreset = Boolean(currentPreset && currentPreset.code === code && !activeProject);
  const activeModelTitle = activeProject
    ? activeProject.name
    : currentPreset
      ? locale === "zh"
        ? currentPreset.nameZh
        : currentPreset.name
      : "Custom Sculta Model";

  if (isEmbedMode) {
    const fullStudioUrl = (() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("embed");
      return url.toString();
    })();

    return (
      <div className="w-screen h-screen relative overflow-hidden">
        <ThreeViewport
          glbBuffer={glbBuffer}
          resetCameraNonce={resetCameraNonce}
          theme={theme}
          unit={unit}
          quadView={quadView}
          isEvaluating={isEvaluating}
          isStale={evalError !== null}
          partState={partState}
          modelTitle={activeModelTitle}
          elapsedMs={elapsedMs}
          parts={parts}
          params={params}
          focusPartRequest={focusPartRequest}
          cameraPresetRequest={cameraPresetRequest}
          onToggleQuadView={() => setQuadView((q) => !q)}
          onSelectPart={handleSelectPart}
          onPartsDiscovered={handlePartsDiscovered}
          onUploadAsset={handleUploadAsset}
          onTelemetry={setTelemetry}
        />

        {/* Collapsible floating sliders inside ?embed=1 widget */}
        {params.length > 0 && (
          <div className="absolute bottom-14 left-3 z-20 flex flex-col items-start gap-1.5">
            {embedParamsOpen && (
              <div
                className="w-72 rounded border overflow-hidden"
                style={{
                  background: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  boxShadow: "var(--shadow-float)",
                }}
              >
                <ParametricBar
                  params={params}
                  animatingParam={animatingParam}
                  onToggleAnimateParam={(name) => {
                    animDirRef.current = 1;
                    setAnimatingParam((prev) => (prev === name ? null : name));
                  }}
                  onChangeParam={handleChangeParam}
                  onCommitParam={handleCommitParam}
                  onResetPreset={handleResetPreset}
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setEmbedParamsOpen((v) => !v)}
              className="px-2.5 py-1 rounded border text-[10px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              style={{
                background: "var(--bg-surface)",
                borderColor: embedParamsOpen ? "var(--accent-amber)" : "var(--border-strong)",
                color: embedParamsOpen ? "var(--accent-amber)" : "var(--text-primary)",
                boxShadow: "var(--shadow-float)",
              }}
            >
              <Sliders size={11} />
              Parameters ({params.length})
            </button>
          </div>
        )}

        {/* Viral attribution badge back to full Sculta Studio */}
        <a
          href={fullStudioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded border text-[10.5px] font-medium flex items-center gap-1.5 hover:border-[var(--accent-amber)] transition-colors"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
            boxShadow: "var(--shadow-float)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-[1px]" style={{ background: "var(--accent-amber)" }} />
          <span>Edit in sculta/studio</span>
          <ExternalLink size={10} style={{ color: "var(--accent-amber)" }} />
        </a>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden">
      <TopBar
        activePresetId={presetId}
        activeProjectName={activeProject?.name ?? null}
        savedProjects={savedProjects}
        viewMode={viewMode}
        strict={strict}
        theme={theme}
        locale={locale}
        rightOpen={rightOpen}
        copiedShare={false}
        onSelectPreset={handleSelectPreset}
        onLoadProject={handleLoadProject}
        onSaveProject={handleSaveProject}
        onDeleteProject={handleDeleteProject}
        onChangeViewMode={setViewMode}
        onToggleStrict={() => setStrict((s) => !s)}
        onToggleTheme={() => setTheme((t2) => (t2 === "dark" ? "light" : "dark"))}
        onToggleLocale={() => setLocale((l) => (l === "en" ? "zh" : "en"))}
        onToggleRight={() => setRightOpen((o) => !o)}
        onOpenExport={() => setExportOpen(true)}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenGallery={() => setGalleryOpen(true)}
        onShareUrl={handleShareUrl}
      />

      {/* Main workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left pane: Sculta-Pipe Editor + Reference/History Drawers + Live Parametric Sliders */}
        <section
          className="flex flex-col min-w-[260px] h-full overflow-hidden shrink-0"
          style={{
            width: `${leftWidthPct}%`,
            background: "var(--bg-surface)",
          }}
        >
          {/* Editor pane header */}
          <div
            className="h-8 px-2.5 border-b flex items-center justify-between shrink-0 select-none gap-1"
            style={{
              background: "var(--bg-canvas)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.09em] font-semibold min-w-0">
              <Terminal size={11} style={{ color: "var(--accent-amber)", flexShrink: 0 }} />
              <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                model.sculta
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
              <label
                title="Open local .sculta file"
                className="p-1 rounded border hover:bg-[var(--bg-hover)] transition-colors cursor-pointer flex items-center"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <FolderOpen size={10} />
                <input
                  type="file"
                  accept=".sculta,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleOpenLocalFile(f);
                    e.target.value = "";
                  }}
                />
              </label>

              <button
                type="button"
                onClick={handleSaveLocalFile}
                title="Download .sculta file (Ctrl/Cmd+S)"
                aria-label="Download .sculta file"
                className="p-1 rounded border hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <Save size={10} />
              </button>

              <button
                type="button"
                onClick={() => setScadOpen(true)}
                title="Convert OpenSCAD snippet to Sculta-Pipe"
                className="text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <ArrowRightLeft size={10} />
                <span className="hidden 2xl:inline">SCAD</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setLeftDrawer((d) => (d === "reference" ? "none" : "reference"))
                }
                title="PBR Material Swatches & Sculta-Pipe Snippets"
                className="text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{
                  borderColor:
                    leftDrawer === "reference" ? "var(--accent-amber)" : "var(--border-hairline)",
                  color:
                    leftDrawer === "reference" ? "var(--accent-amber)" : "var(--text-secondary)",
                  background:
                    leftDrawer === "reference" ? "var(--accent-amber-soft)" : "transparent",
                }}
              >
                <Palette size={10} />
                <span className="hidden xl:inline">{t.cheatsheet}</span>
              </button>

              <button
                type="button"
                onClick={handleCreateSnapshot}
                title="Checkpoint current revision snapshot"
                className="text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{
                  borderColor: justSnapped ? "var(--status-ok)" : "var(--border-hairline)",
                  color: justSnapped ? "var(--status-ok)" : "var(--text-secondary)",
                }}
              >
                <Camera size={10} />
                <span>{justSnapped ? t.snapped : t.snap}</span>
              </button>

              <button
                type="button"
                onClick={() => setLeftDrawer((d) => (d === "history" ? "none" : "history"))}
                title="Revision snapshot timeline & diff"
                className="text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer tabular-nums"
                style={{
                  borderColor:
                    leftDrawer === "history" ? "var(--accent-amber)" : "var(--border-hairline)",
                  color:
                    leftDrawer === "history" ? "var(--accent-amber)" : "var(--text-secondary)",
                  background: leftDrawer === "history" ? "var(--accent-amber-soft)" : "transparent",
                }}
              >
                <Clock size={10} />
                <span>{snapshots.length}</span>
              </button>

              <button
                type="button"
                onClick={() => runEval(latestCodeRef.current, true)}
                className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                {t.run}
              </button>
            </div>
          </div>

          <ReferenceDrawer
            open={leftDrawer === "reference"}
            onInsertSnippet={handleInsertSnippet}
            onClose={() => setLeftDrawer("none")}
          />

          <HistoryDrawer
            open={leftDrawer === "history"}
            currentCode={code}
            snapshots={snapshots}
            onRestore={(snapCode) => {
              setCode(snapCode);
              latestCodeRef.current = snapCode;
              runEval(snapCode, true);
            }}
            onClear={() => setSnapshots(clearSnapshots())}
            onClose={() => setLeftDrawer("none")}
          />

          <ScultaEditor
            code={code}
            error={evalError}
            jumpToPart={jumpToPart}
            onChange={handleCodeChange}
            onRunNow={() => runEval(latestCodeRef.current, true)}
            onAskAiFix={(errText) => {
              setRightOpen(true);
              setRightTab("copilot");
              setQueuedAiPrompt({
                text: `Fix this Sculta error while keeping all existing parametric sliders:\n${errText}`,
                nonce: Date.now(),
              });
            }}
          />

          <ParametricBar
            params={params}
            animatingParam={animatingParam}
            onToggleAnimateParam={(name) => {
              animDirRef.current = 1;
              setAnimatingParam((prev) => (prev === name ? null : name));
            }}
            onChangeParam={handleChangeParam}
            onCommitParam={handleCommitParam}
            onResetPreset={handleResetPreset}
          />
        </section>

        {/* Resizable hairline splitter */}
        <div
          className={`split-handle ${draggingSplit ? "dragging" : ""}`}
          onMouseDown={() => setDraggingSplit(true)}
        />

        {/* Center pane: 3D PBR Viewport / 2D Blueprint / Diagnostic Renderer */}
        <main className="flex-1 min-w-0 h-full overflow-hidden relative">
          {viewMode === "viewport" ? (
            <ThreeViewport
              glbBuffer={glbBuffer}
              resetCameraNonce={resetCameraNonce}
              theme={theme}
              unit={unit}
              quadView={quadView}
              isEvaluating={isEvaluating}
              isStale={evalError !== null}
              partState={partState}
              modelTitle={activeModelTitle}
              elapsedMs={elapsedMs}
              parts={parts}
              params={params}
              focusPartRequest={focusPartRequest}
              cameraPresetRequest={cameraPresetRequest}
              onToggleQuadView={() => setQuadView((q) => !q)}
              onSelectPart={handleSelectPart}
              onPartsDiscovered={handlePartsDiscovered}
              onUploadAsset={handleUploadAsset}
              onTelemetry={setTelemetry}
            />
          ) : (
            <BlueprintView
              mode={viewMode}
              code={code}
              strict={strict}
              evalNonce={evalNonce}
            />
          )}
        </main>

        {/* Right pane: Parts / DFM Quality & Mass Estimator / BYOK AI Copilot */}
        {rightOpen && (
          <aside
            className="w-[300px] shrink-0 h-full border-l flex flex-col overflow-hidden"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            {/* Right pane tabs */}
            <div
              className="h-8 px-1.5 border-b grid grid-cols-3 gap-1 items-center shrink-0 select-none"
              style={{
                background: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
              }}
            >
              {(
                [
                  { id: "parts", label: t.tabParts, icon: Box },
                  { id: "quality", label: t.tabAudit, icon: ShieldCheck },
                  { id: "copilot", label: t.tabCopilot, icon: Sparkles },
                ] as { id: RightTab; label: string; icon: typeof Box }[]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = rightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRightTab(tab.id)}
                    className="h-6 rounded-[3px] text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      background: active ? "var(--bg-elevated)" : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-muted)",
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <Icon
                      size={11}
                      style={{ color: active ? "var(--accent-amber)" : "var(--text-muted)" }}
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {rightTab === "parts" && (
                <PartsTree
                  parts={parts}
                  code={code}
                  unit={unit}
                  partState={partState}
                  uploadedAssets={uploadedAssets}
                  onSelectPart={handleSelectPart}
                  onHoverPart={handleHoverPart}
                  onToggleHide={handleToggleHide}
                  onToggleIsolate={handleToggleIsolate}
                  onFocusPart={(name) => setFocusPartRequest({ name, nonce: Date.now() })}
                  onUpdatePartMaterial={(partName, patch) => {
                    const updated = updatePartMaterialInCode(latestCodeRef.current, partName, patch);
                    setCode(updated);
                    latestCodeRef.current = updated;
                    scheduleDebouncedEval(updated);
                  }}
                  onUploadAsset={handleUploadAsset}
                  onRemoveAsset={handleRemoveAsset}
                />
              )}
              {rightTab === "quality" && (
                <QualityPanel
                  parts={parts}
                  selectedPart={partState.selected}
                  unit={unit}
                  locale={locale}
                  lint={lint}
                  lintProfile={lintProfile}
                  features={features}
                  onChangeLintProfile={setLintProfile}
                />
              )}
              {rightTab === "copilot" && (
                <CopilotPanel
                  currentCode={code}
                  queuedPrompt={queuedAiPrompt}
                  onApplyCode={(nextCode) => {
                    setPresetId("custom");
                    setCode(nextCode);
                    latestCodeRef.current = nextCode;
                    runEval(nextCode, true);
                  }}
                />
              )}
            </div>
          </aside>
        )}
      </div>

      <StatusBar
        wasmReady={wasmReady}
        isEvaluating={isEvaluating}
        hasError={evalError !== null}
        elapsedMs={elapsedMs}
        evalHistoryMs={evalHistoryMs}
        telemetry={telemetry}
        unit={unit}
        parts={parts}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <CommandPalette
        open={paletteOpen}
        commands={paletteCommands}
        onClose={() => setPaletteOpen(false)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <GalleryModal
        open={galleryOpen}
        activePresetId={presetId}
        locale={locale}
        onSelectPreset={handleSelectPreset}
        onClose={() => setGalleryOpen(false)}
      />

      <ShareModal
        open={shareOpen}
        code={code}
        presetId={presetId}
        isUnmodifiedPreset={isUnmodifiedPreset}
        theme={theme}
        onClose={() => setShareOpen(false)}
      />

      <OpenScadModal
        open={scadOpen}
        onImportCode={(nextCode) => {
          setAnimatingParam(null);
          setActiveProject(null);
          setPresetId("custom");
          setCode(nextCode);
          latestCodeRef.current = nextCode;
          setResetCameraNonce((n) => n + 1);
          runEval(nextCode, true);
        }}
        onClose={() => setScadOpen(false)}
      />

      <ExportModal
        open={exportOpen}
        code={code}
        strict={strict}
        partNames={partNames}
        modelSlug={
          activeProject
            ? activeProject.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
            : presetId === "custom"
              ? "sculta-model"
              : presetId
        }
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
