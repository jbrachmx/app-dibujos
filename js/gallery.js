// Galería: miniaturas de los dibujos con el color que ya tienen.
import { DRAWINGS } from './drawings.js';
import { renderLineArt } from './mask.js';
import { loadColor } from './storage.js';

const THUMB = 256;

export function renderGallery(el, onPick) {
  const items = new Map();
  for (const d of DRAWINGS) {
    const b = document.createElement('button');
    b.className = 'thumb';
    b.dataset.drawing = d.id;
    b.setAttribute('aria-label', d.id);
    const c = document.createElement('canvas');
    c.width = c.height = THUMB;
    b.appendChild(c);
    el.appendChild(b);
    // "click" y no pointerdown: así deslizar para ver más dibujos no abre uno.
    b.addEventListener('click', () => onPick(d.id));
    items.set(d.id, { canvas: c, lines: renderLineArt(d.svg, THUMB) });
  }

  async function refresh(id, saved) {
    const item = items.get(id);
    if (!item) return;
    if (saved === undefined) saved = await loadColor(id);
    const color = saved ? await createImageBitmap(saved) : null;
    const lines = await item.lines;
    const ctx = item.canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, THUMB, THUMB);
    if (color) ctx.drawImage(color, 0, 0, THUMB, THUMB);
    ctx.drawImage(lines, 0, 0);
  }

  DRAWINGS.forEach(d => refresh(d.id));
  return { refresh };
}
