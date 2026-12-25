import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  Command,
  Download,
  Github,
  LayoutGrid,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Share2,
  Sun,
  Trash2,
} from "lucide-react";
import {
  MODEL_PRESETS,
  type ModelPreset,
  type PresetCategory,
} from "../presets/gallery";
import { UI_STRINGS, type Locale } from "../i18n/locale";
import type { SavedProject } from "../workspace/storage";

export type CenterViewMode = "viewport" | "blueprint" | "diagnostic";

interface TopBarProps {
  activePresetId: string;
  activeProjectName: string | null;
  savedProjects: SavedProject[];
  viewMode: CenterViewMode;
  strict: boolean;
  theme: "dark" | "light";
  locale: Locale;
  rightOpen: boolean;
  copiedShare: boolean;
  onSelectPreset: (preset: ModelPreset) => void;
  onLoadProject: (proj: SavedProject) => void;
  onSaveProject: (name: string) => void;
  onDeleteProject: (id: string) => void;
  onChangeViewMode: (mode: CenterViewMode) => void;
  onToggleStrict: () => void;
  onToggleTheme: () => void;
  onToggleLocale: () => void;
  onToggleRight: () => void;
  onOpenExport: () => void;
  onOpenPalette: () => void;
  onOpenGallery: () => void;
  onShareUrl: () => void;
}

const CATEGORIES: ("All" | PresetCategory)[] = [
  "All",
  "Mechanical",
  "Enclosure",
  "Industrial",
  "Architectural",
];

export function TopBar({
  activePresetId,
  activeProjectName,
  savedProjects,
  viewMode,
  strict,
  theme,
  locale,
  rightOpen,
  copiedShare,
  onSelectPreset,
  onLoadProject,
  onSaveProject,
  onDeleteProject,
  onChangeViewMode,
  onToggleStrict,
  onToggleTheme,
  onToggleLocale,
  onToggleRight,
  onOpenExport,
  onOpenPalette,
  onOpenGallery,
  onShareUrl,
}: TopBarProps) {
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | PresetCategory>("All");
  const [saveName, setSaveName] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const t = UI_STRINGS[locale];
  const currentPreset = MODEL_PRESETS.find((p) => p.id === activePresetId);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setPresetMenuOpen(false);
        setShowSaveForm(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filteredPresets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MODEL_PRESETS.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nameZh.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.taglineZh.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const activeTitle = activeProjectName
    ? activeProjectName
    : currentPreset
      ? locale === "zh"
        ? currentPreset.nameZh
        : currentPreset.name
      : t.customScript;

  return (
    <header
      className="h-10 px-3 flex items-center justify-between border-b shrink-0 select-none gap-2"
      style={{
        background: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
      }}
    >
      {/* Left: OpenCode wordmark + searchable gallery picker */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-2 h-2 rounded-[2px]" style={{ background: "var(--accent-amber)" }} />
          <span
            className="text-[12.5px] font-semibold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            sculta
          </span>
          <span className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
            /studio
          </span>
        </div>

        <div className="w-px h-4 shrink-0" style={{ background: "var(--border-hairline)" }} />

        {/* Gallery & Local Projects Picker */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setPresetMenuOpen((o) => !o)}
            className="h-7 px-2.5 rounded border flex items-center gap-2 text-[11px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            style={{
              background: "var(--bg-surface)",
              borderColor: presetMenuOpen ? "var(--border-strong)" : "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            <span className="truncate max-w-[180px]">{activeTitle}</span>
            <ChevronDown size={12} style={{ color: "var(--text-muted)" }} />
          </button>

          {presetMenuOpen && (
            <div
              className="absolute left-0 top-9 z-40 w-[360px] rounded border flex flex-col max-h-[78vh] overflow-hidden"
              style={{
                background: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                boxShadow: "var(--shadow-float)",
              }}
            >
              {/* Search & Save bar */}
              <div
                className="p-2 border-b flex flex-col gap-1.5 shrink-0"
                style={{
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setPresetMenuOpen(false);
                    onOpenGallery();
                  }}
                  className="w-full px-2.5 py-1.5 rounded border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--accent-amber)] transition-colors"
                  style={{
                    background: "var(--accent-amber-soft)",
                    borderColor: "var(--border-strong)",
                    color: "var(--accent-amber)",
                  }}
                >
                  <LayoutGrid size={12} />
                  <span>
                    {locale === "zh"
                      ? `浏览可视化作品画廊 (${MODEL_PRESETS.length})`
                      : `Browse Visual Gallery (${MODEL_PRESETS.length})`}
                  </span>
                </button>

                <div className="flex items-center gap-1.5">
                  <div
                    className="flex-1 flex items-center gap-1.5 px-2 py-1 rounded border"
                    style={{
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-hairline)",
                    }}
                  >
                    <Search size={11} style={{ color: "var(--text-muted)" }} />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t.searchPresets}
                      className="w-full bg-transparent text-[11px] focus:outline-none"
                      style={{ color: "var(--text-primary)" }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSaveName(activeProjectName || activeTitle);
                      setShowSaveForm((s) => !s);
                    }}
                    title={t.saveProject}
                    className="px-2 py-1 rounded border text-[10px] flex items-center gap-1 cursor-pointer hover:bg-[var(--bg-hover)] shrink-0"
                    style={{
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <BookmarkPlus size={11} style={{ color: "var(--accent-amber)" }} />
                    <span>Save</span>
                  </button>
                </div>

                {showSaveForm && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onSaveProject(saveName);
                      setShowSaveForm(false);
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      type="text"
                      value={saveName}
                      onChange={(e) => setSaveName(e.target.value)}
                      placeholder="Project name..."
                      autoFocus
                      className="flex-1 px-2 py-1 rounded border text-[11px] focus:outline-none"
                      style={{
                        background: "var(--bg-surface)",
                        borderColor: "var(--accent-amber)",
                        color: "var(--text-primary)",
                      }}
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded text-[10px] uppercase font-semibold cursor-pointer"
                      style={{
                        background: "var(--accent-bg)",
                        color: "var(--accent-fg)",
                      }}
                    >
                      OK
                    </button>
                  </form>
                )}

                {/* Category pills */}
                <div className="flex items-center gap-1 overflow-x-auto">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className="px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider rounded cursor-pointer whitespace-nowrap"
                      style={{
                        background: category === cat ? "var(--accent-amber-soft)" : "transparent",
                        color: category === cat ? "var(--accent-amber)" : "var(--text-muted)",
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-y-auto flex-1">
                {/* User's saved local projects */}
                {savedProjects.length > 0 && category === "All" && (
                  <div
                    className="border-b py-1"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <div
                      className="px-3 py-1 text-[9.5px] uppercase tracking-[0.1em]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {t.savedProjectsHeading} ({savedProjects.length})
                    </div>
                    {savedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-[var(--bg-hover)]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onLoadProject(proj);
                            setPresetMenuOpen(false);
                          }}
                          className="flex-1 text-left text-[11.5px] font-medium truncate cursor-pointer"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {proj.name}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${proj.name}`}
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1 rounded hover:text-[var(--status-err)] cursor-pointer"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Built-in parametric gallery */}
                <div
                  className="px-3 py-1.5 text-[9.5px] uppercase tracking-[0.1em]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {t.galleryHeading} ({filteredPresets.length})
                </div>
                {filteredPresets.map((preset) => {
                  const isActive = preset.id === activePresetId && !activeProjectName;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset);
                        setPresetMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left flex flex-col gap-0.5 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                      style={{
                        background: isActive ? "var(--bg-elevated)" : "transparent",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11.5px] font-medium"
                          style={{
                            color: isActive ? "var(--accent-amber)" : "var(--text-primary)",
                          }}
                        >
                          {locale === "zh" ? preset.nameZh : preset.name}
                        </span>
                        <span
                          className="text-[9.5px] uppercase px-1.5 py-px rounded shrink-0"
                          style={{
                            background: "var(--bg-canvas)",
                            color: "var(--text-muted)",
                          }}
                        >
                          {preset.category}
                        </span>
                      </div>
                      <span
                        className="text-[10.5px] font-sans-prose truncate"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {locale === "zh" ? preset.taglineZh : preset.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: 3D / Blueprint / Diagnostic switcher */}
      <div
        className="flex items-center p-0.5 rounded border shrink-0 whitespace-nowrap"
        style={{
          background: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        {(
          [
            { id: "viewport", label: t.view3d },
            { id: "blueprint", label: t.blueprint },
            { id: "diagnostic", label: t.diagnostic },
          ] as { id: CenterViewMode; label: string }[]
        ).map((tab) => {
          const active = viewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeViewMode(tab.id)}
              className="px-2.5 py-1 text-[10.5px] uppercase tracking-wider rounded-[3px] transition-colors cursor-pointer"
              style={{
                background: active ? "var(--accent-bg)" : "transparent",
                color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                fontWeight: active ? 600 : 400,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Right: Strict toggle, Share, Export, Cmd+K, Locale, Theme, Right sidebar toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleStrict}
          title="Strict watertight manifold validation"
          className="h-7 px-2 rounded border text-[10px] uppercase tracking-wider cursor-pointer hidden md:flex items-center gap-1 whitespace-nowrap"
          style={{
            borderColor: strict ? "var(--status-ok)" : "var(--border-hairline)",
            background: strict ? "var(--status-ok-soft)" : "var(--bg-surface)",
            color: strict ? "var(--status-ok)" : "var(--text-muted)",
          }}
        >
          strict: {strict ? "on" : "off"}
        </button>

        <button
          type="button"
          onClick={onShareUrl}
          title="Copy shareable URL with encoded script"
          className="h-7 px-2 rounded border text-[10.5px] flex items-center gap-1.5 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-surface)",
            color: copiedShare ? "var(--status-ok)" : "var(--text-secondary)",
          }}
        >
          {copiedShare ? <Check size={12} /> : <Share2 size={12} />}
          <span className="hidden xl:inline">{copiedShare ? t.copied : t.share}</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="h-7 px-2.5 rounded text-[10.5px] uppercase tracking-wider font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          style={{
            background: "var(--accent-bg)",
            color: "var(--accent-fg)",
          }}
        >
          <Download size={12} />
          {t.export}
        </button>

        <button
          type="button"
          onClick={onOpenPalette}
          title="Command Palette (Ctrl/Cmd + K)"
          aria-label="Open Command Palette"
          className="h-7 px-2 rounded border text-[10.5px] flex items-center gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          <Command size={11} />
          <span>K</span>
        </button>

        <button
          type="button"
          onClick={onToggleLocale}
          title="Switch UI Language (English / 简体中文)"
          aria-label="Switch UI Language"
          className="h-7 px-1.5 rounded border text-[10px] font-semibold hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          {locale === "en" ? "中" : "EN"}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === "dark" ? "Light Paper" : "Dark Charcoal"} theme`}
          aria-label="Toggle color theme"
          className="h-7 w-7 rounded border flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
        </button>

        <a
          href="https://github.com/jayjay9191/sculta-studio"
          target="_blank"
          rel="noopener noreferrer"
          title="Star sculta/studio on GitHub"
          aria-label="Star on GitHub"
          className="h-7 w-7 rounded border flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          <Github size={13} />
        </a>

        <button
          type="button"
          onClick={onToggleRight}
          title="Toggle Inspector Sidebar"
          aria-label="Toggle Inspector Sidebar"
          className="h-7 w-7 rounded border flex items-center justify-center hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          {rightOpen ? <PanelRightClose size={13} /> : <PanelRightOpen size={13} />}
        </button>
      </div>
    </header>
  );
}
