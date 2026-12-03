import { distanceField } from './distance.js';

// Draws the Name with the Amiri font into a square canvas, then builds an RGBA relief map:
// R = ink coverage (antialiased), G = depth inside the stroke,
// B = closeness to the letters (for the soft halo around them).
// Plain الله: Amiri's own ligature adds the shadda and the small alif in the right place.
export const NAME_TEXT = 'الله';

export async function createNameMask(size = 1024) {
  await document.fonts.load(`700 ${size / 2}px Amiri`, NAME_TEXT);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';

  // Fit the glyph's real ink box into 86% of the square, centred.
  let fs = size / 2;
  ctx.font = `700 ${fs}px Amiri`;
  let m = ctx.measureText(NAME_TEXT);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  fs *= (size * 0.86) / Math.max(w, h);
  ctx.font = `700 ${fs}px Amiri`;
  m = ctx.measureText(NAME_TEXT);
  const cx = size / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  const cy = size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  ctx.fillText(NAME_TEXT, cx, cy);

  const px = ctx.getImageData(0, 0, size, size).data;
  const ink = new Uint8Array(size * size);
  for (let i = 0; i < ink.length; i++) ink[i] = px[i * 4] > 127 ? 1 : 0;
  const { inside, outside } = distanceField(ink, size);
  const core = size * 0.02, reach = size * 0.07;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < ink.length; i++) {
    data[i * 4] = px[i * 4];
    data[i * 4 + 1] = Math.round(Math.min(1, inside[i] / core) * 255);
    data[i * 4 + 2] = Math.round(Math.max(0, 1 - outside[i] / reach) ** 2 * 255);
    data[i * 4 + 3] = 255;
  }
  return { data, size };
}
