/**
 * Offline recitations — native implementation (Android & iOS) using the new
 * object-based expo-file-system API (SDK 54+): File, Directory, Paths.
 *
 * Layout on disk:
 *   <documents>/recitations/<edition>/<SSSAAA>.mp3
 *   <documents>/json-cache/<name>.json          (timings, etc.)
 *
 * The web build uses offline.web.ts instead (Cache Storage); Metro picks the right file.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { EDITIONS, ayahKey, type EditionId } from './editions';
import { needsBasmala, surahMeta } from '../quran';

export const offlineSupported = true;

const root = () => new Directory(Paths.document, 'recitations');
const editionDir = (e: EditionId) => new Directory(root(), e);
const audioFile = (e: EditionId, key: string) => new File(editionDir(e), `${key}.mp3`);
const jsonDir = () => new Directory(Paths.document, 'json-cache');

function ensureDir(dir: Directory) {
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
}

/** All file keys a surah needs (the basmala is borrowed from 001001, as EveryAyah players do). */
export function surahKeys(surah: number): string[] {
  const keys: string[] = [];
  if (needsBasmala(surah)) keys.push(ayahKey(1, 1));
  for (let a = 1; a <= surahMeta(surah).ayahs; a++) keys.push(ayahKey(surah, a));
  return keys;
}

/** Local file URI if downloaded, otherwise the remote URL (streaming). */
export async function resolveAudioUri(e: EditionId, surah: number, ayah: number): Promise<string> {
  const key = ayahKey(surah, ayah);
  const f = audioFile(e, key);
  return f.exists && f.size > 0 ? f.uri : EDITIONS[e].url(key);
}

export async function isDownloaded(e: EditionId, surah: number, ayah: number): Promise<boolean> {
  const f = audioFile(e, ayahKey(surah, ayah));
  return f.exists && f.size > 0;
}

async function downloadKey(e: EditionId, key: string, signal?: AbortSignal) {
  const f = audioFile(e, key);
  if (f.exists && f.size > 0) return;
  ensureDir(editionDir(e));
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await File.downloadFileAsync(EDITIONS[e].url(key), f, { idempotent: true, signal });
      return;
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err;
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

/**
 * Download every ayah of a surah with a small concurrency pool.
 * onProgress receives 0..1. Pass an AbortSignal to cancel.
 */
export async function downloadSurah(
  e: EditionId,
  surah: number,
  onProgress?: (p: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  const keys = surahKeys(surah);
  let done = 0;
  let cursor = 0;
  const worker = async () => {
    while (cursor < keys.length) {
      if (signal?.aborted) throw new Error('aborted');
      const key = keys[cursor++];
      await downloadKey(e, key, signal);
      done++;
      onProgress?.(done / keys.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

export async function deleteSurah(e: EditionId, surah: number): Promise<void> {
  for (const key of surahKeys(surah)) {
    // keep 001001 if Al-Fatiha itself is downloaded — it doubles as the basmala
    if (key === ayahKey(1, 1) && surah !== 1) continue;
    const f = audioFile(e, key);
    if (f.exists) f.delete();
  }
}

export async function deleteAll(): Promise<void> {
  const dir = root();
  if (dir.exists) dir.delete();
}

/** Bytes used by downloaded recitations. */
export async function storageUsed(): Promise<number> {
  const dir = root();
  if (!dir.exists) return 0;
  let total = 0;
  for (const edition of dir.list()) {
    if (edition instanceof Directory) {
      for (const f of edition.list()) if (f instanceof File) total += f.size;
    }
  }
  return total;
}

export async function saveJson(name: string, data: unknown): Promise<void> {
  ensureDir(jsonDir());
  const f = new File(jsonDir(), `${name}.json`);
  await f.write(JSON.stringify(data));
}

export async function loadJson<T>(name: string): Promise<T | null> {
  const f = new File(jsonDir(), `${name}.json`);
  if (!f.exists) return null;
  try {
    return JSON.parse(await f.text()) as T;
  } catch {
    return null;
  }
}
