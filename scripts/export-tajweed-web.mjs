/**
 * Copies the tajweed colouring of the Android app's Quran text into public/data/tajweed/NNN.json for the web reader.
 *
 * The app stores, per ayah, [start, end, rule] triples (UTF-16 positions) for its Uthmani text (row[4], spans in row[7])
 * and its Indo-Pak text (row[5], spans in row[8]). The web reader shows the same texts, except that ayah 1 of every
 * surah (but 1 and 9) loses the leading bismillah (stripBismillah) — those spans are shifted by the removed length.
 *
 * Output per surah:  { "u": [spans of ayah 1, spans of ayah 2, …], "i": [ … ] }   (u = Uthmani, i = Indo-Pak)
 * Rule numbers follow src/components/quran/tajweed.tsx (same order as the app's TajweedRule).
 *
 * Usage (needs Node ≥ 22.18 for the TypeScript import):
 *   node scripts/export-tajweed-web.mjs [path-to-app-repo]     (default: ../muhasabahapp)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP = process.argv[2] ?? join(ROOT, "..", "muhasabahapp");
const SRC = join(APP, "app", "src", "main", "assets", "quran", "text");
const OUT = join(ROOT, "public", "data", "tajweed");
const { stripBismillah } = await import(pathToFileURL(join(ROOT, "src", "lib", "quran.ts")).href);

mkdirSync(OUT, { recursive: true });
const pad = (n) => String(n).padStart(3, "0");

/** Moves spans onto the text with its first `cut` UTF-16 units removed; spans inside the removed part are dropped. */
function shift(spans, cut, length) {
  const out = [];
  for (let i = 0; i + 2 < spans.length; i += 3) {
    const start = spans[i] - cut;
    const end = spans[i + 1] - cut;
    if (start < 0) continue;
    if (end > length) throw new Error("span past the end of the text");
    out.push(start, end, spans[i + 2]);
  }
  return out;
}

let files = 0;
let ayahs = 0;
let shifted = 0;
for (let surah = 1; surah <= 114; surah++) {
  const rows = JSON.parse(readFileSync(join(SRC, `${pad(surah)}.json`), "utf8")).a;
  const result = { u: [], i: [] };
  rows.forEach((row, index) => {
    for (const [key, textIndex, spanIndex] of [["u", 4, 7], ["i", 5, 8]]) {
      const text = row[textIndex];
      const spans = Array.isArray(row[spanIndex]) ? row[spanIndex] : [];
      const shown = stripBismillah(text, surah, index + 1);
      let cut = 0;
      if (shown !== text) {
        if (!text.endsWith(shown)) throw new Error(`surah ${surah}:${index + 1}: stripped text is not a suffix`);
        cut = text.length - shown.length;
        shifted++;
      }
      result[key].push(shift(spans, cut, shown.length));
    }
    ayahs++;
  });
  writeFileSync(join(OUT, `${pad(surah)}.json`), JSON.stringify(result));
  files++;
}
console.log(`wrote ${files} files, ${ayahs} ayahs (${shifted} text variants shifted for the bismillah)`);
