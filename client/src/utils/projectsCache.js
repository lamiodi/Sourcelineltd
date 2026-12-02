import { API_URL } from '../config';
import { projects as staticProjectsData } from '../data';

const CACHE_KEY = 'sl_projects_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const THUMBNAIL_BY_ID = new Map(
  staticProjectsData
    .filter((p) => p.image && p.image.startsWith('/images/') && p.image !== '/images/project-placeholder.png')
    .map((p) => [
      String(p.id),
      { thumb: `/images/projects/thumb-${p.id}.jpg`, original: p.image, title: p.title },
    ])
);

let inFlightPromise = null;

/**
 * Clears the cached project list in sessionStorage so subsequent views immediately
 * reflect admin edits, image updates, and ranking changes.
 */
export function clearProjectsCache() {
  inFlightPromise = null;
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Returns the lightweight thumbnail path for an unedited static project image,
 * or returns the project's edited/uploaded image URL directly.
 */
export function getProjectCardImage(project) {
  if (!project) return '';
  const rawImage =
    project.image ||
    (Array.isArray(project.gallery) && project.gallery.length > 0 ? project.gallery[0] : '') ||
    '';

  const entry =
    project.id !== undefined && project.id !== null
      ? THUMBNAIL_BY_ID.get(String(project.id))
      : null;

  if (entry && (rawImage === entry.original || (!rawImage && project.title === entry.title))) {
    return entry.thumb;
  }
  return rawImage;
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
 * Always revalidates summary projects from the backend (stale-while-revalidate)
 * with concurrent call deduplication and timeout protection, so admin edits,
 * image updates, and ranking changes show up immediately.
 */
export async function fetchProjectsCached({ force = false, timeoutMs = 6000 } = {}) {
  if (inFlightPromise && !force) {
    return inFlightPromise;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  inFlightPromise = (async () => {
    try {
      const response = await fetch(`${API_URL}/projects?summary=1`, {
        signal: controller?.signal,
        cache: 'no-store',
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
