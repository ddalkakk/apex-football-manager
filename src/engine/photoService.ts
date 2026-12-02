/**
 * Hybrid real football player photo fetcher:
 * 1) Checks localStorage & memory cache
 * 2) Queries TheSportsDB free endpoint for transparent cutout (strCutout) or portrait (strThumb)
 * 3) Falls back to Wikipedia REST page summary thumbnail
 * 4) Gracefully returns null so PlayerAvatar renders procedural SVG portrait
 */

export interface ResolvedPlayerPhoto {
  url: string;
  isCutout: boolean; // transparent PNG cutout ideal for 3D Pop-Out cards!
}

const CACHE_KEY = 'apex_fm_photo_cache_v1';
const memoryCache = new Map<string, ResolvedPlayerPhoto | null>();
const inFlight = new Map<string, Promise<ResolvedPlayerPhoto | null>>();

let cacheLoaded = false;
function loadPersistentCache() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, ResolvedPlayerPhoto | null>;
    for (const [k, v] of Object.entries(obj)) {
      memoryCache.set(k, v);
    }
  } catch {
    // ignore
  }
}

function savePersistentCache() {
  try {
    const obj: Record<string, ResolvedPlayerPhoto | null> = {};
    let count = 0;
    for (const [k, v] of memoryCache.entries()) {
      if (count++ > 220) break;
      obj[k] = v;
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

// Throttle queue so we never trip TheSportsDB free rate limit
let queueTail: Promise<void> = Promise.resolve();
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queueTail.then(fn, fn);
  queueTail = run.then(
    () => new Promise((r) => setTimeout(r, 120)),
    () => new Promise((r) => setTimeout(r, 120))
  );
  return run;
}

async function fetchFromTheSportsDB(searchName: string): Promise<ResolvedPlayerPhoto | null> {
  try {
    const url = `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(searchName)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      player?: { strSport?: string; strCutout?: string | null; strThumb?: string | null }[] | null;
    };
    const match =
      data.player?.find((p) => p.strSport?.toLowerCase() === 'soccer' && (p.strCutout || p.strThumb)) ??
      data.player?.find((p) => p.strCutout || p.strThumb);

    if (match?.strCutout) {
      return { url: match.strCutout, isCutout: true };
    }
    if (match?.strThumb) {
      return { url: match.strThumb, isCutout: false };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchFromWikipedia(searchName: string): Promise<ResolvedPlayerPhoto | null> {
  try {
    const title = searchName.replace(/\s+/g, '_');
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { thumbnail?: { source?: string } };
    if (data.thumbnail?.source) {
      return { url: data.thumbnail.source, isCutout: false };
    }
    return null;
  } catch {
    return null;
  }
}

export function getCachedPlayerPhoto(searchName?: string): ResolvedPlayerPhoto | null | undefined {
  if (!searchName) return null;
  loadPersistentCache();
  return memoryCache.get(searchName);
}

export function fetchPlayerPhoto(searchName?: string): Promise<ResolvedPlayerPhoto | null> {
  if (!searchName) return Promise.resolve(null);
  loadPersistentCache();

  if (memoryCache.has(searchName)) {
    return Promise.resolve(memoryCache.get(searchName) ?? null);
  }
  const existing = inFlight.get(searchName);
  if (existing) return existing;

  const promise = enqueue(async () => {
    let result = await fetchFromTheSportsDB(searchName);
    if (!result) {
      result = await fetchFromWikipedia(searchName);
    }
    memoryCache.set(searchName, result);
    savePersistentCache();
    inFlight.delete(searchName);
    return result;
  });

  inFlight.set(searchName, promise);
  return promise;
}
