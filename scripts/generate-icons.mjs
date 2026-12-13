import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Pure Node PNG encoder for generating crisp anti-aliased PWA icons without external binaries.
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function blendPixel(buf, idx, r, g, b, alpha) {
  if (alpha <= 0) return;
  const a = Math.min(1, Math.max(0, alpha));
  const inv = 1 - a;
  buf[idx] = Math.round(buf[idx] * inv + r * a);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * a);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * a);
  buf[idx + 3] = 255;
}

function renderIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const bg = [255, 249, 237]; // #FFF9ED Vanilla
  const border = [232, 210, 174]; // #E8D2AE Warm Sand Grid
  const human = [255, 118, 87]; // #FF7657 Papaya
  const ai = [91, 158, 46]; // #5B9E2E Apple Green

  // Safe zone scaling for maskable icon (inner 72% of canvas)
  const scale = maskable ? 0.72 : 0.84;
  const offset = (1 - scale) * 0.5;
  const mapCoord = (norm) => (offset + norm * scale) * size;

  const g1 = mapCoord(0.35);
  const g2 = mapCoord(0.65);
  const gMin = mapCoord(0.1);
  const gMax = mapCoord(0.9);
  const lineHalf = Math.max(1.5, size * 0.012);
  const strokeHalf = Math.max(2.5, size * 0.022);

  // X1 (top-left)
  const x1a = mapCoord(0.16), x1b = mapCoord(0.29);
  const y1a = mapCoord(0.16), y1b = mapCoord(0.29);
  // O (center)
  const oc = mapCoord(0.5);
  const oRad = (g2 - g1) * 0.28;
  // X2 (bottom-right)
  const x2a = mapCoord(0.71), x2b = mapCoord(0.84);
  const y2a = mapCoord(0.71), y2b = mapCoord(0.84);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      rgba[idx] = bg[0];
      rgba[idx + 1] = bg[1];
      rgba[idx + 2] = bg[2];
      rgba[idx + 3] = 255;

      // Grid lines
      const dV1 = distToSegment(x, y, g1, gMin, g1, gMax);
      const dV2 = distToSegment(x, y, g2, gMin, g2, gMax);
      const dH1 = distToSegment(x, y, gMin, g1, gMax, g1);
      const dH2 = distToSegment(x, y, gMin, g2, gMax, g2);
      const dGrid = Math.min(dV1, dV2, dH1, dH2);
      if (dGrid < lineHalf + 1) {
        blendPixel(rgba, idx, border[0], border[1], border[2], lineHalf + 0.7 - dGrid);
      }

      // X top-left
      const dX1 = Math.min(
        distToSegment(x, y, x1a, y1a, x1b, y1b),
        distToSegment(x, y, x1b, y1a, x1a, y1b)
      );
      if (dX1 < strokeHalf + 1) {
        blendPixel(rgba, idx, human[0], human[1], human[2], strokeHalf + 0.7 - dX1);
      }

      // O center
      const dO = Math.abs(Math.hypot(x - oc, y - oc) - oRad);
      if (dO < strokeHalf + 1) {
        blendPixel(rgba, idx, ai[0], ai[1], ai[2], strokeHalf + 0.7 - dO);
      }

      // X bottom-right
      const dX2 = Math.min(
        distToSegment(x, y, x2a, y2a, x2b, y2b),
        distToSegment(x, y, x2b, y2a, x2a, y2b)
      );
      if (dX2 < strokeHalf + 1) {
        blendPixel(rgba, idx, human[0], human[1], human[2], strokeHalf + 0.7 - dX2);
      }
    }
  }

  return encodePNG(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIcon(180, false));
console.log('Generated PWA PNG icons in public/');
