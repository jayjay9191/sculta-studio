export interface CodeSnapshot {
  id: string;
  label: string;
  code: string;
  createdAt: number;
  partCount: number;
}

export interface SavedProject {
  id: string;
  name: string;
  code: string;
  updatedAt: number;
}

const PROJECTS_KEY = "sculta-studio.projects.v1";
const SNAPSHOTS_KEY = "sculta-studio.snapshots.v1";
const MAX_SNAPSHOTS = 20;

export function loadSavedProjects(storage: Pick<Storage, "getItem"> = localStorage): SavedProject[] {
  try {
    const raw = storage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectEntry(
  name: string,
  code: string,
  existingId?: string,
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage
): { projects: SavedProject[]; saved: SavedProject } {
  const list = loadSavedProjects(storage);
  const now = Date.now();
  const cleanName = name.trim() || "Untitled CAD Model";

  let saved: SavedProject;
  const idx = existingId ? list.findIndex((p) => p.id === existingId) : -1;
  if (idx >= 0) {
    saved = { ...list[idx], name: cleanName, code, updatedAt: now };
    list[idx] = saved;
  } else {
    saved = {
      id: `proj_${now}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      code,
      updatedAt: now,
    };
    list.unshift(saved);
  }

  try {
    storage.setItem(PROJECTS_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
  return { projects: list.slice(0, 50), saved };
}

export function deleteSavedProject(
  id: string,
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage
): SavedProject[] {
  const next = loadSavedProjects(storage).filter((p) => p.id !== id);
  try {
    storage.setItem(PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function loadSnapshots(storage: Pick<Storage, "getItem"> = localStorage): CodeSnapshot[] {
  try {
    const raw = storage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function createSnapshot(
  code: string,
  partCount: number,
  label?: string,
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage
): CodeSnapshot[] {
  const existing = loadSnapshots(storage);
  // Deduplicate identical consecutive code
  if (existing.length > 0 && existing[0].code === code) {
    return existing;
  }
  const now = Date.now();
  const snap: CodeSnapshot = {
    id: `snap_${now}_${Math.random().toString(36).slice(2, 6)}`,
    label: label?.trim() || `Rev #${existing.length + 1}`,
    code,
    createdAt: now,
    partCount,
  };
  const next = [snap, ...existing].slice(0, MAX_SNAPSHOTS);
  try {
    storage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearSnapshots(storage: Pick<Storage, "removeItem"> = localStorage): CodeSnapshot[] {
  try {
    storage.removeItem(SNAPSHOTS_KEY);
  } catch {
    // Ignore
  }
  return [];
}
