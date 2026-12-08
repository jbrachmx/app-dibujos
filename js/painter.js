// Lienzo para colorear: capa de color abajo, contorno negro encima.
import { floodFill } from './fill.js';
import { createHistory } from './history.js';
import { PALETTE, rainbowColor } from './colors.js';
import { cargarLineas } from './mask.js';
import { drawCrayonSegment, eraseSegment } from './brush.js';
import { VISTA_INICIAL, limitar, pellizco } from './zoom.js';

export const SIZE = 1024;
const RADII = [10, 22, 40];
const RAINBOW_LENGTH = 1500; // px de trazo para recorrer todo el arcoíris
const MOVIMIENTO = 10;       // px CSS que deben moverse los DOS dedos para que cuente como pellizco
                             // (una palma quieta junto a un dedo que se mueve no amplía)

const hexToRgba = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).concat(255);

export function createPainter(container) {
  const colorCanvas = container.querySelector('canvas.color');
  const linesCanvas = container.querySelector('canvas.lines');
  const ctx = colorCanvas.getContext('2d', { willReadFrequently: true });
  const linesCtx = linesCanvas.getContext('2d');
  const history = createHistory(10);
  const cache = new Map();
  const listeners = [];
  const alZoom = [];
  const capa = container.querySelector('.capa');

  let drawing = null, walls = null;
  let tool = 'crayon', color = PALETTE[0].base, size = 1;
  let active = null; // primer dedo: { id, last, travelled } o { id, bucket, multi }
  // Gesto de dos dedos: { ids, a0 (puntos de la hoja), pantalla0, v0, moviendo }.
  // Mientras haya dedos en la hoja tras un gesto, no se pinta.
  let gesto = null;
  const dedos = new Map(); // pointerId -> {x, y} en px de pantalla
  let vista = { ...VISTA_INICIAL };

  function aplicarVista(animar = false) {
    capa.classList.toggle('animar', animar);
    capa.style.transform = vista.s === 1 ? '' : `translate(${vista.x * 100}%, ${vista.y * 100}%) scale(${vista.s})`;
    container.dataset.zoom = vista.s.toFixed(2);
    alZoom.forEach(cb => cb(vista));
  }

  const changed = () => listeners.forEach(cb => cb());
  const snapshot = () => ctx.getImageData(0, 0, SIZE, SIZE);

  function toCanvas(e) {
    const r = colorCanvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  }

  function paintTo(p) {
    const radius = RADII[size] / vista.s; // se ve igual de grueso en pantalla
    if (tool === 'eraser') return eraseSegment(ctx, active.last, p, radius * 1.4);
    let c = color;
    if (tool === 'rainbow') {
      active.travelled += Math.hypot(p.x - active.last.x, p.y - active.last.y);
      c = rainbowColor(active.travelled / RAINBOW_LENGTH);
    }
    drawCrayonSegment(ctx, active.last, p, c, radius);
  }

  function bucket(p) {
    const img = snapshot();
    const before = new ImageData(new Uint8ClampedArray(img.data), SIZE, SIZE);
    if (floodFill(img.data, walls, SIZE, SIZE, p.x, p.y, hexToRgba(color)) === 0) return;
    history.push(before);
    ctx.putImageData(img, 0, 0);
    changed();
  }

  // Punto de la hoja (fracciones 0..1, sin la transformación del zoom).
  function enHoja(p) {
    const r = container.getBoundingClientRect();
    return { x: (p.x - r.left) / r.width, y: (p.y - r.top) / r.height };
  }

  function empezarGesto() {
    // Si el primer dedo estaba pintando, ese trazo se deshace.
    if (active && !active.bucket) {
      const prev = history.undo();
      if (prev) ctx.putImageData(prev, 0, 0);
      changed(); // por si un guardado alcanzó a guardar el trazo a medias
    }
    active = null;
    const ids = [...dedos.keys()].slice(0, 2);
    const pantalla0 = ids.map(id => ({ ...dedos.get(id) }));
    gesto = { ids, pantalla0, a0: pantalla0.map(enHoja), v0: { ...vista }, moviendo: false };
  }

  function onDown(e) {
    if (!drawing || e.target.closest('button')) return;
    e.preventDefault();
    container.setPointerCapture?.(e.pointerId);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesto) return;                                   // tercer dedo o más: se ignora
    if (dedos.size === 2) {
      if (active?.bucket) { active.multi = true; active = null; }
      empezarGesto();
      return;
    }
    if (dedos.size > 1) return;
    const p = toCanvas(e);
    if (tool === 'bucket') {
      // Se rellena al levantar el dedo, y solo si no hubo otro dedo o la palma.
      active = { id: e.pointerId, bucket: p, multi: false };
      return;
    }
    history.push(snapshot());
    active = { id: e.pointerId, last: p, travelled: 0 };
    paintTo(p);
  }
  function onMove(e) {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesto) {
      e.preventDefault();
      if (!gesto.ids.includes(e.pointerId)) return;
      const ahora = gesto.ids.map(id => dedos.get(id));
      if (ahora.some(p => !p)) return;                 // ya se levantó uno de los dos
      if (!gesto.moviendo) {
        gesto.moviendo = ahora.every((p, i) =>
          Math.hypot(p.x - gesto.pantalla0[i].x, p.y - gesto.pantalla0[i].y) > MOVIMIENTO);
        if (!gesto.moviendo) return;
      }
      vista = pellizco(gesto.v0, gesto.a0, ahora.map(enHoja));
      aplicarVista();
      return;
    }
    if (!active || active.bucket || e.pointerId !== active.id) return;
    e.preventDefault();
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (events.length ? events : [e])) {
      const p = toCanvas(ev);
      paintTo(p);
      active.last = p;
    }
  }
  function onUp(e) {
    if (!dedos.delete(e.pointerId)) return;
    if (gesto) {
      if (dedos.size === 0) gesto = null;               // hasta levantar todos, no se pinta
      return;
    }
    if (!active || e.pointerId !== active.id) return;
    const done = active;
    active = null;
    if (done.bucket) {
      if (e.type === 'pointerup' && !done.multi) bucket(done.bucket);
      return;
    }
    changed();
  }

  container.addEventListener('pointerdown', onDown);
  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerup', onUp);
  container.addEventListener('pointercancel', onUp);

  // Guarda las líneas de los últimos dibujos abiertos (cada uno ocupa ~5 MB).
  function artFor(d) {
    let p = cache.get(d.id);
    if (p) cache.delete(d.id);
    else p = cargarLineas(d.lineas, SIZE).catch(e => { cache.delete(d.id); throw e; });
    cache.set(d.id, p);
    while (cache.size > 3) cache.delete(cache.keys().next().value);
    return p;
  }

  return {
    // dibujo: { id, lineas: url }; guardado: ImageData de SIZE×SIZE o null.
    async open(d, guardado = null) {
      const { lineas, paredes } = await artFor(d);
      drawing = d; walls = paredes; active = null; gesto = null; dedos.clear();
      vista = { ...VISTA_INICIAL };
      aplicarVista();
      history.clear();
      linesCtx.clearRect(0, 0, SIZE, SIZE);
      linesCtx.drawImage(lineas, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      if (guardado) ctx.putImageData(guardado, 0, 0);
    },
    async close() {
      active = null; drawing = null; gesto = null; dedos.clear();
      history.clear();
      ctx.clearRect(0, 0, SIZE, SIZE);
      linesCtx.clearRect(0, 0, SIZE, SIZE);
    },
    get drawing() { return drawing; },
    getColorCanvas: () => colorCanvas,
    getLinesCanvas: () => linesCanvas,
    setTool(t) { tool = t; },
    setColor(c) { color = c; if (tool === 'eraser' || tool === 'rainbow') tool = 'crayon'; },
    setSize(s) { size = s; },
    get tool() { return tool; },
    get zoom() { return { ...vista }; },
    resetZoom({ animar = false } = {}) {
      vista = { ...VISTA_INICIAL };
      aplicarVista(animar);
    },
    onZoom(cb) { alZoom.push(cb); },
    // Deja la hoja en blanco; se puede deshacer.
    clearAll() {
      if (!drawing) return;
      active = null;
      history.push(snapshot());
      ctx.clearRect(0, 0, SIZE, SIZE);
      changed();
    },
    undo() {
      const prev = history.undo();
      if (!prev) return;
      ctx.putImageData(prev, 0, 0);
      changed();
    },
    onChange(cb) { listeners.push(cb); },
  };
}
