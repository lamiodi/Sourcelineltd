import { API_URL } from '../config';
import { projects as staticProjectsData } from '../data';

const CACHE_KEY = 'sl_projects_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const THUMBNAIL_BY_ID = new Map(
  staticProjectsData
    .filter((p) => p.image && p.image.startsWith('/images/') && p.image !== '/images/project-placeholder.png')
    .map((p) => [String(p.id), { thumb: `/images/projects/thumb-${p.id}.jpg`, original: p.image }])
);

let inFlightPromise = null;

/**
 * Returns the lightweight thumbnail path for a known static project image,
 * or falls back to the project's own image URL (e.g., admin-uploaded image).
 */
export function getProjectCardImage(project) {
  if (!project) return '';
  const entry = project.id !== undefined && project.id !== null ? THUMBNAIL_BY_ID.get(String(project.id)) : null;
  if (entry && (!project.image || project.image === entry.original)) {
    return entry.thumb;
  }
  return project.image || '';
}

function readCachedProjects() {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.data) || parsed.data.length === 0) return null;
    if (Date.now() - Number(parsed.ts || 0) > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCachedProjects(data) {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore quota / private-mode storage errors
  }
}

/**
 * Synchronously returns cached projects if fresh, otherwise the bundled static projects.
 * Guarantees 0ms initial render with zero skeleton waiting on cold API servers.
 */
export function getInitialProjects() {
  return readCachedProjects() || staticProjectsData;
}

export function getInitialProjectById(id) {
  const list = getInitialProjects();
  return list.find((p) => String(p.id) === String(id)) || null;
}

/**
 * Fetches summary projects from the backend with call deduplication and timeout protection.
 * Falls back silently to the synchronous project list on timeout or error.
 */
export async function fetchProjectsCached({ force = false, timeoutMs = 6000 } = {}) {
  if (!force) {
    const cached = readCachedProjects();
    if (cached) return cached;
  }

  if (inFlightPromise && !force) {
    return inFlightPromise;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  inFlightPromise = (async () => {
    try {
      const response = await fetch(`${API_URL}/projects?summary=1`, {
        signal: controller?.signal,
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          writeCachedProjects(data);
          return data;
        }
      }
    } catch {
      // Network error or abort timeout — fall back gracefully
    } finally {
      if (timer) clearTimeout(timer);
      inFlightPromise = null;
    }
    return getInitialProjects();
  })();

  return inFlightPromise;
}
