/**
 * Icon generator for the Amalnama logo.
 *
 * Source: public/images/logo-source.webp (1254×1254 — gold book, pen and crescent on deep green, with the
 * "AmalNama / আমলনামা" wordmark). Small icons use only the symbol (no Latin text); the social card keeps the full logo.
 * public/images/logo-mark.png is the in-app tile (symbol + Bengali name) and is copied as it is.
 *
 *   node scripts/generate-icons.mjs
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "images");
const SOURCE = join(OUT, "logo-source.webp");
const BG = { r: 1, g: 41, b: 37, alpha: 1 }; // the logo's own deep green
const SYMBOL = { left: 325, top: 122, width: 610, height: 610 }; // book + pen + crescent + star, no text

const symbol = await sharp(SOURCE).extract(SYMBOL).toBuffer();

/** Symbol centred on the logo green. `ratio` = share of the canvas the symbol fills (smaller = more safe margin). */
async function tile(size, ratio) {
  const inner = Math.round(size * ratio);
  const art = await sharp(symbol).resize(inner, inner, { fit: "contain", background: BG }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: art, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const targets = [
  ["icon-192.png", 192, 0.92],
  ["icon-512.png", 512, 0.92],
  ["icon-maskable-192.png", 192, 0.66], // maskable: keep the art inside the 80% safe zone
  ["icon-maskable-512.png", 512, 0.66],
  ["apple-touch-icon.png", 180, 0.9],
];
for (const [name, size, ratio] of targets) {
  writeFileSync(join(OUT, name), await tile(size, ratio));
  console.log(`wrote public/images/${name} (${size}×${size})`);
}

/* Social card (1200×630): the full logo on the same green. */
const logo = await sharp(SOURCE).resize(630, 630).toBuffer();
writeFileSync(join(OUT, "og-image.png"), await sharp({ create: { width: 1200, height: 630, channels: 4, background: BG } }).composite([{ input: logo, gravity: "center" }]).png({ compressionLevel: 9 }).toBuffer());
console.log("wrote public/images/og-image.png (1200×630)");

/* favicon.ico — an ICO container with PNG frames. */
const frames = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await sharp(await tile(256, 0.98)).resize(size, size).png().toBuffer() })));
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach(({ size, data }, index) => {
  const at = 6 + index * 16;
  header.writeUInt8(size, at);
  header.writeUInt8(size, at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(data.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += data.length;
});
writeFileSync(join(ROOT, "src", "app", "favicon.ico"), Buffer.concat([header, ...frames.map((frame) => frame.data)]));
console.log("wrote src/app/favicon.ico (16/32/48)");
