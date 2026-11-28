/**
 * Offline recitations — web implementation using the browser Cache Storage API.
 * Works for sources that send CORS headers (raw.githubusercontent.com does:
 * `Access-Control-Allow-Origin: *`). If a source blocks CORS the download throws and
 * the UI explains that this edition can only be streamed on the web.
 */
import { EDITIONS, ayahKey, type EditionId } from './editions';
import { needsBasmala, surahMeta } from '../quran';

const CACHE = 'recitations-v1';
const JSON_PREFIX = 'https://azkar.local/json/';

export const offlineSupported = typeof caches !== 'undefined';

export function surahKeys(surah: number): string[] {
  const keys: string[] = [];
  if (needsBasmala(surah)) keys.push(ayahKey(1, 1));
  for (let a = 1; a <= surahMeta(surah).ayahs; a++) keys.push(ayahKey(surah, a));
  return keys;
}

let lastObjectUrl: string | null = null;

export async function resolveAudioUri(e: EditionId, surah: number, ayah: number): Promise<string> {
  const url = EDITIONS[e].url(ayahKey(surah, ayah));
  if (!offlineSupported) return url;
  try {
    const hit = await (await caches.open(CACHE)).match(url);
    if (!hit) return url;
    if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
    lastObjectUrl = URL.createObjectURL(await hit.blob());
    return lastObjectUrl;
  } catch {
    return url;
  }
}

export async function isDownloaded(e: EditionId, surah: number, ayah: number): Promise<boolean> {
  if (!offlineSupported) return false;
  return !!(await (await caches.open(CACHE)).match(EDITIONS[e].url(ayahKey(surah, ayah))));
}

export async function downloadSurah(
  e: EditionId,
  surah: number,
  onProgress?: (p: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!offlineSupported) throw new Error('Cache Storage is not available in this browser');
  const cache = await caches.open(CACHE);
  const keys = surahKeys(surah);
  let done = 0;
  let cursor = 0;
  const worker = async () => {
    while (cursor < keys.length) {
      const url = EDITIONS[e].url(keys[cursor++]);
      if (!(await cache.match(url))) {
        const res = await fetch(url, { mode: 'cors', signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await cache.put(url, res);
      }
      onProgress?.(++done / keys.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

export async function deleteSurah(e: EditionId, surah: number): Promise<void> {
  const cache = await caches.open(CACHE);
  for (const key of surahKeys(surah)) {
    if (key === ayahKey(1, 1) && surah !== 1) continue;
    await cache.delete(EDITIONS[e].url(key));
  }
}

export async function deleteAll(): Promise<void> {
  if (offlineSupported) await caches.delete(CACHE);
}

export async function storageUsed(): Promise<number> {
  try {
    const est = await navigator.storage?.estimate?.();
    return est?.usage ?? 0;
  } catch {
    return 0;
  }
}

export async function saveJson(name: string, data: unknown): Promise<void> {
  if (!offlineSupported) return;
  const cache = await caches.open(CACHE);
  await cache.put(JSON_PREFIX + name, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } }));
}

export async function loadJson<T>(name: string): Promise<T | null> {
  if (!offlineSupported) return null;
  const hit = await (await caches.open(CACHE)).match(JSON_PREFIX + name);
  return hit ? ((await hit.json()) as T) : null;
}
