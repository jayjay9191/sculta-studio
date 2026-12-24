export type Locale = "en" | "zh";

const LOCALE_KEY = "sculta-studio.locale.v1";

export function loadLocale(): Locale {
  try {
    const v = localStorage.getItem(LOCALE_KEY);
    if (v === "zh" || v === "en") return v;
  } catch {
    // Ignore
  }
  return "en";
}

export function saveLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // Ignore
  }
}

export const UI_STRINGS = {
  en: {
    customScript: "Custom Script",
    galleryHeading: "Parametric Gallery",
    savedProjectsHeading: "Local Projects",
    searchPresets: "Filter presets or projects...",
    view3d: "3D View",
    blueprint: "Blueprint",
    diagnostic: "Diagnostic",
    share: "Share",
    copied: "Copied",
    export: "Export",
    run: "Run ⌘↵",
    snap: "Snap",
    snapped: "Saved",
    cheatsheet: "Mat & Snippets",
    history: "Snapshots",
    parameters: "Parameters",
    reset: "Reset",
    tabParts: "Parts",
    tabAudit: "Audit",
    tabCopilot: "Copilot",
    saveProject: "Save Local Copy",
    massEstimator: "Mass & Print Estimator",
    copyBom: "Copy MD BOM",
    downloadCsv: "CSV BOM",
  },
  zh: {
    customScript: "自定义脚本",
    galleryHeading: "参数化作品库",
    savedProjectsHeading: "本地保存项目",
    searchPresets: "搜索预设或本地草稿...",
    view3d: "3D 视口",
    blueprint: "工程蓝图",
    diagnostic: "剖切诊断",
    share: "分享",
    copied: "已复制",
    export: "导出",
    run: "运行 ⌘↵",
    snap: "快照",
    snapped: "已存",
    cheatsheet: "材质/片段",
    history: "历史快照",
    parameters: "参数滑块",
    reset: "重置",
    tabParts: "零件树",
    tabAudit: "工程质检",
    tabCopilot: "AI 副驾",
    saveProject: "保存到本地",
    massEstimator: "耗材克重 / CNC 估算",
    copyBom: "复制 BOM",
    downloadCsv: "导出 CSV",
  },
} as const;
