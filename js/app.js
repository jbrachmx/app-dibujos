import { DRAWINGS } from './drawings.js';
import { PALETTE } from './colors.js';
import { createPainter } from './painter.js';
import { renderGallery } from './gallery.js';
import { saveColor, loadColor } from './storage.js';

const gallery = document.getElementById('gallery');
const paint = document.getElementById('paint');
const painter = createPainter(paint.querySelector('.sheet'));
const thumbs = renderGallery(gallery, (id) => pickDrawing(id));

// ---- Guardado automático ----
let dirty = false, saveTimer = null;
painter.onChange(() => {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
});
async function saveNow() {
  clearTimeout(saveTimer);
  const d = painter.drawing;
  if (!d || !dirty) return;
  dirty = false;
  // Se guardan los píxeles tal cual (sin convertir a PNG): es casi instantáneo,
  // así no se pierde nada si Android cierra la app justo después de pintar.
  const c = painter.getColorCanvas();
  const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  await saveColor(d.id, pixels);
  thumbs.refresh(d.id, pixels);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });
window.addEventListener('pagehide', saveNow);

// Sin menús, zoom ni selección al dejar el dedo presionado.
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) {
  document.addEventListener(ev, e => e.preventDefault());
}

// Paleta de crayones
const palette = paint.querySelector('.palette');
for (const c of PALETTE) {
  const b = document.createElement('button');
  b.dataset.color = c;
  b.style.setProperty('--c', c);
  b.setAttribute('aria-label', c);
  palette.appendChild(b);
}

function select(groupAttr, value) {
  paint.querySelectorAll(`[data-${groupAttr}]`).forEach(b =>
    b.classList.toggle('on', b.dataset[groupAttr] === String(value)));
}
function syncTool() {
  select('tool', painter.tool);
}

// Los botones responden al tocar (pointerdown): más inmediato para niñas pequeñas
// y no depende del "click", que Chrome a veces omite tras un trazo.
paint.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  e.preventDefault();
  if (b.dataset.color) { painter.setColor(b.dataset.color); select('color', b.dataset.color); syncTool(); }
  else if (b.dataset.tool) { painter.setTool(b.dataset.tool); syncTool(); }
  else if (b.dataset.size) { painter.setSize(Number(b.dataset.size)); select('size', b.dataset.size); }
  else if (b.dataset.action === 'undo') painter.undo();
  else if (b.dataset.action === 'home') goHome();
});

select('color', PALETTE[0]);
select('size', 1);
syncTool();

async function openDrawing(id) {
  const d = DRAWINGS.find(d => d.id === id);
  if (!d) return showGallery();
  delete document.body.dataset.ready;
  gallery.hidden = true;
  paint.hidden = false;
  await saveNow();
  const saved = await loadColor(id);
  await painter.open(d, saved ? await createImageBitmap(saved) : null);
  dirty = false;
  document.body.dataset.ready = id;
}

async function showGallery() {
  await saveNow();
  await painter.close();
  paint.hidden = true;
  gallery.hidden = false;
  delete document.body.dataset.ready;
}

// true cuando el dibujo se abrió desde la galería (hay una entrada para volver).
let openedFromGallery = false;
export function pickDrawing(id) {
  openedFromGallery = true;
  location.hash = id;
}

async function goHome() {
  await saveNow();
  if (openedFromGallery) { openedFromGallery = false; history.back(); return; }
  history.replaceState(null, '', location.pathname + location.search);
  showGallery();
}

function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) openDrawing(id); else { openedFromGallery = false; showGallery(); }
}

window.addEventListener('hashchange', route);
route();

// Pide al celular que no borre los dibujos guardados aunque falte espacio.
navigator.storage?.persist?.();

// Funciona sin internet una vez abierta.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
