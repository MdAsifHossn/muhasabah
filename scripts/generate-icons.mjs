/**
 * Icon generator for the Amalnama logo.
 *
 * Source: public/images/logo-source.webp (1254×1254 — white book, pen and crescent on deep blue, with the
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
const BG = { r: 17, g: 48, b: 84, alpha: 1 }; // the logo's own deep blue
const SYMBOL = { left: 307, top: 90, width: 640, height: 640 }; // book + pen + crescent + star, no text (real background kept)

const symbol = await sharp(SOURCE).extract(SYMBOL).toBuffer();

/** Full-bleed icon: the symbol crop itself, scaled to the canvas. */
async function tile(size) {
  return sharp(symbol).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
}

/** Maskable icon: the symbol (feathered edges) on flat logo blue, kept inside the 80% safe zone. */
async function maskable(size) {
  const inner = Math.round(size * 0.74);
  const feather = Math.max(8, Math.round(inner * 0.07));
  const mask = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><rect width="100%" height="100%" fill="black"/><rect x="${feather * 1.2}" y="${feather * 1.2}" width="${inner - feather * 2.4}" height="${inner - feather * 2.4}" fill="white"/></svg>`),
  ).blur(feather).png().toBuffer();
  const art = await sharp(await sharp(symbol).resize(inner, inner).toBuffer()).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g" cx="50%" cy="58%" r="72%"><stop offset="0" stop-color="#1d5282"/><stop offset="1" stop-color="#112f55"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  return sharp(background).composite([{ input: art, gravity: "center" }]).png({ compressionLevel: 9 }).toBuffer();
}

const targets = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["icon-maskable-192.png", 192, true], // maskable: keep the art inside the 80% safe zone
  ["icon-maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, false],
];
for (const [name, size, safe] of targets) {
  writeFileSync(join(OUT, name), safe ? await maskable(size) : await tile(size));
  console.log(`wrote public/images/${name} (${size}×${size})`);
}

/* Social card (1200×630): the full logo on the same green. */
const logo = await sharp(SOURCE).resize(630, 630).toBuffer();
writeFileSync(join(OUT, "og-image.png"), await sharp({ create: { width: 1200, height: 630, channels: 4, background: BG } }).composite([{ input: logo, gravity: "center" }]).png({ compressionLevel: 9 }).toBuffer());
console.log("wrote public/images/og-image.png (1200×630)");

/* favicon.ico — an ICO container with PNG frames. */
const frames = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await sharp(await tile(256)).resize(size, size).ensureAlpha().png({ palette: false }).toBuffer() })));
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
