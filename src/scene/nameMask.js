// Draws the Name with the Amiri font into a square canvas: white ink on black.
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

  const data = ctx.getImageData(0, 0, size, size).data;
  return { canvas, data, size };
}
