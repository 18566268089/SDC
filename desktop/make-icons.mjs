import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function renderEmblem(size) {
  const buf = Buffer.alloc(size * size * 4);
  const setPx = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    const fa = a / 255, ba = buf[i + 3] / 255;
    const oa = fa + ba * (1 - fa);
    if (oa <= 0) return;
    buf[i] = Math.round((r * fa + buf[i] * ba * (1 - fa)) / oa);
    buf[i + 1] = Math.round((g * fa + buf[i + 1] * ba * (1 - fa)) / oa);
    buf[i + 2] = Math.round((b * fa + buf[i + 2] * ba * (1 - fa)) / oa);
    buf[i + 3] = Math.round(oa * 255);
  };
  const cx = size / 2, cy = size / 2;
  const rad = size * 0.46;

  // Dark rounded obsidian background with golden rim + crimson moon glow
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const rx = Math.abs(dx) / (size * 0.46), ry = Math.abs(dy) / (size * 0.46);
      const squircle = Math.pow(rx, 4) + Math.pow(ry, 4);
      if (squircle > 1.0) continue;
      const d = Math.hypot(dx, dy);
      // Base radial night-crimson gradient
      const glow = Math.max(0, 1 - d / (size * 0.48));
      let r = 16 + Math.round(52 * glow * glow);
      let g = 11 + Math.round(14 * glow * glow);
      let b = 24 + Math.round(22 * glow);
      // Outer golden-bronze frame
      if (squircle > 0.84) { r = 216; g = 162; b = 82; }
      else if (squircle > 0.78) { r = 42; g = 24; b = 34; }
      setPx(x, y, r, g, b, 255);

      // Crimson moon disc
      const md = Math.hypot(dx, dy + size * 0.04);
      if (md < size * 0.28) {
        const t = 1 - md / (size * 0.28);
        setPx(x, y, 210 + Math.round(45 * t), 44 + Math.round(80 * t), 56 + Math.round(35 * t), 245);
      }
      // Subtle crescent shadow for Ember Moon
      const cd = Math.hypot(dx - size * 0.09, dy + size * 0.08);
      if (md < size * 0.28 && cd < size * 0.22) {
        setPx(x, y, 28, 16, 36, 175);
      }
      // Golden moon halo ring
      if (Math.abs(md - size * 0.305) < Math.max(1.2, size * 0.014)) {
        setPx(x, y, 255, 216, 128, 220);
      }
    }
  }

  // Pixelated Watchman Greatsword centered vertically
  const px = (gx, gy, gw, gh, r, g, b, a = 255) => {
    const s = size / 32;
    const x0 = Math.floor(gx * s), y0 = Math.floor(gy * s);
    const x1 = Math.ceil((gx + gw) * s), y1 = Math.ceil((gy + gh) * s);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) setPx(x, y, r, g, b, a);
  };
  // Outline
  px(14, 4, 4, 19, 18, 12, 22);
  px(15, 3, 2, 2, 18, 12, 22);
  // Blade steel + ice-gold highlight
  px(14.6, 5, 2.8, 16, 206, 226, 245);
  px(15.2, 4.2, 1.4, 16.5, 255, 250, 232);
  px(15.8, 6, 0.8, 14, 255, 198, 92);
  // Crossguard
  px(9, 20.2, 14, 2.6, 18, 12, 22);
  px(9.6, 20.7, 12.8, 1.6, 244, 188, 92);
  px(11, 20.9, 10, 0.7, 255, 238, 176);
  // Ruby gem in hilt
  px(15, 20.6, 2, 1.8, 235, 58, 72);
  // Grip & Pommel
  px(14.7, 22.8, 2.6, 4.2, 92, 48, 56);
  px(14.2, 26.8, 3.6, 2.2, 236, 178, 84);
  px(15, 27.2, 2, 1.2, 255, 236, 170);

  // Ember sparks
  for (const [sx, sy] of [[8, 9], [24, 11], [7, 19], [25, 18], [10, 26], [22, 25]]) {
    px(sx, sy, 1.2, 1.2, 255, 214, 118, 230);
  }
  return encodePNG(size, size, buf);
}

function makeICO(pngList) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngList.length, 4);
  const entries = [];
  let offset = 6 + pngList.length * 16;
  for (const { size, data } of pngList) {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    entries.push(e);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...pngList.map(p => p.data)]);
}

const outPng = resolve('d:/zhouh/SDC/SDC-pages/desktop/build/icon.png');
const outIco = resolve('d:/zhouh/SDC/SDC-pages/desktop/build/icon.ico');
mkdirSync(dirname(outPng), { recursive: true });
writeFileSync(outPng, renderEmblem(512));
writeFileSync(outIco, makeICO([256, 128, 64, 48, 32, 16].map(size => ({ size, data: renderEmblem(size) }))));

// Also write Android mipmap PNGs to desktop/build/android-icons for Capacitor sync
const mipSizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [k, sz] of Object.entries(mipSizes)) {
  const p = resolve(`d:/zhouh/SDC/SDC-pages/desktop/build/android-icons/mipmap-${k}/ic_launcher.png`);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, renderEmblem(sz));
}
console.log('Generated desktop icon.png, icon.ico, and Android mipmap icons.');
