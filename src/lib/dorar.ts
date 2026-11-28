/**
 * Live hadith-grade lookup from الدرر السنية (dorar.net).
 *
 * Official endpoint:  https://dorar.net/dorar_api.json?skey=<text>[&m[]=<scholarId>...]
 * It returns JSON shaped like { ahadith: { result: "<html …>" } } with up to 15 results.
 * Each result block contains the labels:
 *   الراوي / المحدث / المصدر / الصفحة أو الرقم / خلاصة حكم المحدث
 * The `m[]` filter limits results to specific scholars (al-Albani = 1420, al-Huwayni = 1440 …).
 *
 * Native (Android/iOS): plain fetch — no CORS in native apps.
 * Web: browsers enforce CORS, so we try fetch first and fall back to JSONP
 *      (the API supports &callback=NAME and answers NAME({...})).
 *
 * Alternative: self-host github.com/AhmedElTabarani/dorar-hadith-api, which wraps the same
 * API and returns clean JSON (/v1/api/hadith/search?value=...&specialist=true). Its bundled
 * scholar list is older and lacks al-Huwayni (1440), so pass the id manually if you use it.
 */
import { Platform } from 'react-native';
import { classify } from './grades';
import { SCHOLARS, scholarFromDorarName } from './scholars';
import type { GradeLevel, ScholarId } from './types';

export interface DorarResult {
  hadith: string;
  rawi: string;
  mohaddith: string;
  scholar?: ScholarId;
  book: string;
  ref: string;
  grade: string;
  level: GradeLevel;
}

const API = 'https://dorar.net/dorar_api.json';

export function dorarApiUrl(query: string, scholars: ScholarId[]): string {
  const filters = scholars.map((id) => `&m%5B%5D=${SCHOLARS[id].dorarId}`).join('');
  return `${API}?skey=${encodeURIComponent(query)}${filters}`;
}

/** Human-facing search page on dorar.net (for an "open in browser" button). */
export const dorarSiteUrl = (query: string, scholar?: ScholarId) =>
  `https://dorar.net/hadith/search?q=${encodeURIComponent(query)}${scholar ? `&m%5B%5D=${SCHOLARS[scholar].dorarId}` : ''}`;

const ENTITIES: Record<string, string> = { '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#39;': "'", '&nbsp;': ' ' };
const decode = (s: string) => s.replace(/&(quot|amp|lt|gt|nbsp|#39);/g, (m) => ENTITIES[m] ?? m);
const squash = (s: string) => decode(s).replace(/\s+/g, ' ').trim();

/** Parse the HTML fragment returned in `ahadith.result`. Exported for unit testing. */
export function parseDorarHtml(html: string): DorarResult[] {
  const text = html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ');
  const blocks = text.split(/-{6,}/);
  const field = (block: string, label: string, next: string) => {
    const m = block.match(new RegExp(`${label}\\s*:\\s*([\\s\\S]*?)\\s*${next}\\s*:`));
    return m ? squash(m[1]) : '';
  };
  const results: DorarResult[] = [];
  for (const block of blocks) {
    if (!block.includes('خلاصة حكم المحدث')) continue;
    const hadith = squash((block.match(/^\s*\d+\s*-\s*([\s\S]*?)\s*الراوي\s*:/) ?? [])[1] ?? '').replace(/\s*\.\s*$/, '');
    const grade = squash((block.match(/خلاصة حكم المحدث\s*:\s*([\s\S]*?)\s*(?:المزيد|$)/) ?? [])[1] ?? '');
    const mohaddith = field(block, 'المحدث', 'المصدر');
    results.push({
      hadith,
      rawi: field(block, 'الراوي', 'المحدث'),
      mohaddith,
      scholar: scholarFromDorarName(mohaddith),
      book: field(block, 'المصدر', 'الصفحة أو الرقم'),
      ref: field(block, 'الصفحة أو الرقم', 'خلاصة حكم المحدث'),
      grade,
      level: classify(grade),
    });
  }
  return results;
}

function jsonp<T>(url: string, timeoutMs = 15000): Promise<T> {
  return new Promise((resolve, reject) => {
    const g = globalThis as unknown as Record<string, unknown> & { document: Document };
    const cb = `__dorar_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = g.document.createElement('script');
    const timer = setTimeout(() => finish(new Error('timeout')), timeoutMs);
    function finish(err: Error | null, data?: T) {
      clearTimeout(timer);
      delete g[cb];
      script.remove();
      if (err) reject(err);
      else resolve(data as T);
    }
    g[cb] = (data: T) => finish(null, data);
    script.onerror = () => finish(new Error('jsonp failed'));
    script.src = `${url}&callback=${cb}`;
    g.document.head.appendChild(script);
  });
}

type ApiResponse = { ahadith?: { result?: string } };

/**
 * Search Dorar. Defaults to the four scholars the app knows about.
 * Throws on network errors so the UI can show a retry / "open dorar.net" option.
 */
export async function searchDorar(
  query: string,
  scholars: ScholarId[] = ['albani', 'huwayni', 'ibnbaz', 'arnaut'],
): Promise<DorarResult[]> {
  const url = dorarApiUrl(query, scholars);
  let data: ApiResponse;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = (await res.json()) as ApiResponse;
  } catch (err) {
    if (Platform.OS !== 'web') throw err;
    data = await jsonp<ApiResponse>(url); // CORS blocked → JSONP
  }
  return parseDorarHtml(data.ahadith?.result ?? '');
}
