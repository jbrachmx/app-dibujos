import { DRAWINGS } from './drawings.js';
import { PALETTE } from './colors.js';
import { createPainter } from './painter.js';

const gallery = document.getElementById('gallery');
const paint = document.getElementById('paint');
const painter = createPainter(paint.querySelector('.sheet'));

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
  await painter.open(d);
  document.body.dataset.ready = id;
}

async function showGallery() {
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

function goHome() {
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
