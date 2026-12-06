// Generates icons/icon{16,32,48,128}.png: a saffron shield with a teal eye, on transparent background.
// No dependencies: rasterises with supersampling and encodes PNG with zlib.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
mkdirSync(out, { recursive: true });

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Colour of a point in unit coordinates (0..1), or null for transparent.
function shade(x, y) {
  // Shield: flat top with rounded corners, sides curving to a point at the bottom.
  const cx = 0.5;
  const top = 0.08, mid = 0.55, bottom = 0.95;
  let half;
  if (y < top || y > bottom) return null;
  if (y <= mid) half = 0.40;
  else { const t = (y - mid) / (bottom - mid); half = 0.40 * Math.sqrt(Math.max(0, 1 - t * t)); }
  const dx = Math.abs(x - cx);
  if (dx > half) return null;
  const border = 0.055;
  const inner = dx < half - border && y > top + border && y < bottom - border * 1.6;
  if (!inner) return [255, 138, 61]; // saffron rim
  // Eye: almond shape centred at (0.5, 0.48)
  const ex = (x - 0.5) / 0.27, ey = (y - 0.47) / 0.15;
  const almond = Math.abs(ey) < (1 - ex * ex) && Math.abs(ex) < 1;
  if (almond) {
    const r = Math.hypot(x - 0.5, y - 0.47);
    if (r < 0.045) return [11, 21, 48];     // pupil
    if (r < 0.10) return [69, 224, 192];    // teal iris
    return [238, 243, 255];                  // white
  }
  return [11, 21, 48]; // navy fill
}

for (const size of [16, 32, 48, 128]) {
  const ss = 4; // supersampling
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const c = shade((px + (sx + 0.5) / ss) / size, (py + (sy + 0.5) / ss) / size);
      if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
    }
    const i = (py * size + px) * 4;
    if (a) { buf[i] = r / a; buf[i + 1] = g / a; buf[i + 2] = b / a; buf[i + 3] = Math.round((a / (ss * ss)) * 255); }
  }
  writeFileSync(join(out, `icon${size}.png`), png(size, buf));
}
console.log('icons written to', out);
