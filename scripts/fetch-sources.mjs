#!/usr/bin/env node
/**
 * Downloads the raw open-source inputs the app is built from.
 *
 *   npm run fetch-sources   # this script: download into ./data-src and ./assets/fonts
 *   npm run build-data      # turn ./data-src into small JSON chunks under ./src/data/generated
 *
 * Nothing here runs inside the app. The app only ships the generated JSON + the font file.
 *
 * Sources (all fetched from raw.githubusercontent.com, default branch via "HEAD"):
 *   - nawafalqari/ayah              src/data/adkar.json            azkar texts (islambook.com)
 *   - thetruetruth/quran-data-kfgqpc hafs/data/hafsData_v18.json    KFGQPC Hafs Quran text, v18
 *   - thetruetruth/quran-data-kfgqpc hafs/font/hafs.18.ttf          KFGQPC HAFS Uthmanic Script font, v18
 *   - kamalyaser31/minshawi         data/surahs.json               surah names used for the timing file slugs
 *
 * The KFGQPC font licence allows Use / Copy / Distribute but forbids modification, so the
 * font is copied byte-for-byte and its SHA-256 is checked against the file this project was
 * tested with. The text file MUST be the same version (v18) as the font: the font draws the
 * end-of-ayah ornament around the Arabic-Indic digits that the v18 text puts at each ayah end.
 *
 * Flags:
 *   --force    re-download even if the file already exists
 *   --strict   fail (exit 1) instead of warning when a checksum differs from the pinned one
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = 'https://raw.githubusercontent.com';
const force = process.argv.includes('--force');
const strict = process.argv.includes('--strict');

/** Pinned SHA-256 of the exact files this project was built and tested with (2026-11-27). */
const SOURCES = [
  {
    name: 'Azkar texts (nawafalqari/ayah)',
    url: `${RAW}/nawafalqari/ayah/HEAD/src/data/adkar.json`,
    out: 'data-src/adkar.json',
    sha256: '4aafd5e2f5defb4b06d91910cd772902183cf9944158adc410a5636b1ae3991e',
    // { "أذكار الصباح": [...], "أذكار المساء": [...], ... }
    validate: (buf) => {
      const d = JSON.parse(buf.toString('utf8'));
      return (d && typeof d === 'object' && Array.isArray(d['أذكار الصباح'])) || 'expected an object keyed by category';
    },
  },
  {
    name: 'KFGQPC Hafs text v18',
    url: `${RAW}/thetruetruth/quran-data-kfgqpc/HEAD/hafs/data/hafsData_v18.json`,
    out: 'data-src/hafsData_v18.json',
    sha256: '5d8bb91726e482839d0057633cb1973031e4d706fa9604eea5e08892f20ba140',
    validate: (buf) => {
      const rows = JSON.parse(buf.toString('utf8'));
      return (Array.isArray(rows) && rows.length === 6236) || `expected 6236 ayahs, got ${rows.length}`;
    },
  },
  {
    name: 'KFGQPC HAFS Uthmanic Script font v18 (unmodified)',
    url: `${RAW}/thetruetruth/quran-data-kfgqpc/HEAD/hafs/font/hafs.18.ttf`,
    out: 'assets/fonts/UthmanicHafs_V18.ttf',
    sha256: 'a0636e68e375af9552470d67773936f54d536e6586ce2608311b2fe7f9cbec3a',
    // TrueType files start with 0x00010000
    validate: (buf) => buf.readUInt32BE(0) === 0x00010000 || 'not a TrueType font',
  },
  {
    name: 'Minshawi surah list (kamalyaser31/minshawi)',
    url: `${RAW}/kamalyaser31/minshawi/HEAD/data/surahs.json`,
    out: 'data-src/minshawi-surahs.json',
    sha256: 'adbc73a95a41fe82156f52cf1a1964f1ed02139274b70d162725731803e6e179',
    validate: (buf) => Object.keys(JSON.parse(buf.toString('utf8'))).length === 114 || 'expected 114 surahs',
  },
];

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

async function download(url, attempts = 3) {
  let lastError;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      lastError = e;
      if (i < attempts) await new Promise((r) => setTimeout(r, 800 * i));
    }
  }
  throw new Error(`${url}: ${lastError?.message ?? lastError}`);
}

let problems = 0;
for (const s of SOURCES) {
  const target = join(ROOT, s.out);
  if (existsSync(target) && !force) {
    const same = sha256(readFileSync(target)) === s.sha256;
    console.log(`• ${s.name}: already present${same ? ' (checksum OK)' : ' (checksum differs — use --force to refresh)'}`);
    continue;
  }
  process.stdout.write(`↓ ${s.name} … `);
  const buf = await download(s.url);
  const ok = s.validate(buf);
  if (ok !== true) {
    console.log('✗');
    console.error(`  invalid file: ${ok}`);
    process.exit(1);
  }
  const hash = sha256(buf);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, buf);
  if (hash === s.sha256) {
    console.log(`✓ ${(buf.length / 1024).toFixed(0)} KB`);
  } else {
    problems++;
    console.log(`⚠ ${(buf.length / 1024).toFixed(0)} KB — checksum differs from the tested version`);
    console.log(`  expected ${s.sha256}\n  got      ${hash}`);
  }
}

if (problems) {
  const msg =
    `${problems} file(s) changed upstream since this project was tested. ` +
    'Re-run "npm run build-data" and check the Mushaf screen (ayah ornaments must render correctly).';
  if (strict) {
    console.error(`✗ ${msg}`);
    process.exit(1);
  }
  console.warn(`⚠ ${msg}`);
}
console.log('\nNext: npm run build-data');
