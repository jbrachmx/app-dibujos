// Utilidades para manejar la app con "dedos" simulados.
const ID = 'mar-3';

// Crea un niño desde la portada y devuelve su id.
async function crearPerfil(page, baseUrl, nombre = 'Sofía', avatar = 'gatito') {
  if (!page.url().startsWith(baseUrl)) await page.goto(`${baseUrl}/index.html`);
  await page.waitForSelector('#perfiles:not([hidden]), #nuevo:not([hidden])');
  if (await page.isHidden('#nuevo')) await page.tap('[data-action="nuevo"]');
  await page.fill('#nuevo input[name="nombre"]', nombre);
  await page.tap(`[data-avatar="${avatar}"]`);
  const antes = await page.$$eval('[data-perfil]', l => l.map(e => e.dataset.perfil));
  await page.tap('[data-action="crear"]');
  const h = await page.waitForFunction((antes) => {
    const n = [...document.querySelectorAll('#perfiles:not([hidden]) [data-perfil]')]
      .map(e => e.dataset.perfil).find(id => !antes.includes(id));
    return n || false;
  }, antes);
  return h.jsonValue();
}

async function abrirDibujo(page, baseUrl, perfil, id) {
  const d = id.replace(/-\d+$/, '');
  await page.goto(`${baseUrl}/index.html#/n/${perfil}/${d}/${id}`);
  await page.waitForSelector(`body[data-ready="${id}"]`, { state: 'attached' });
}

// Crea un niño y abre el dibujo `id` para colorear.
async function openDrawing(page, baseUrl, id = ID) {
  const perfil = await crearPerfil(page, baseUrl);
  await abrirDibujo(page, baseUrl, perfil, id);
  return perfil;
}

// Puntos del dibujo abierto: `linea` (centro del primer tramo de línea de 5 px o más en la fila central)
// y `zona` (punto de una zona pintable de más de 5000 px).
function puntos(page) {
  return page.evaluate(async () => {
    const { floodFill } = await import('/js/fill.js');
    const c = document.querySelector('#paint canvas.lines');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const W = c.width, walls = new Uint8Array(W * W);
    for (let i = 0; i < walls.length; i++) walls[i] = d[i * 4 + 3] > 128 ? 1 : 0;
    let linea = null;
    for (let x = 0, run = 0; x < W && !linea; x++) {
      run = walls[512 * W + x] ? run + 1 : 0;
      if (run >= 5 && !walls[512 * W + x + 1]) linea = [x - Math.floor(run / 2), 512];
    }
    const tmp = new Uint8ClampedArray(W * W * 4);
    for (let y = 400; y < 900; y += 37) for (let x = 300; x < 800; x += 37) {
      let limpio = true;
      for (let dy = -6; dy <= 6 && limpio; dy++) for (let dx = -6; dx <= 6; dx++) {
        if (d[((y + dy) * W + x + dx) * 4 + 3] > 0) { limpio = false; break; }
      }
      if (!limpio) continue;
      const n = floodFill(tmp, walls, W, W, x, y, [1, 1, 1, 255]);
      if (n > 5000 && n < 200000) return { linea, zona: [x, y] };
    }
    return { linea, zona: null };
  });
}

// Convierte coordenadas del dibujo (0..1024) a coordenadas de pantalla.
async function toScreen(page, x, y) {
  return page.evaluate(([x, y]) => {
    const r = document.querySelector('#paint canvas.color').getBoundingClientRect();
    return { x: r.left + (x / 1024) * r.width, y: r.top + (y / 1024) * r.height };
  }, [x, y]);
}

async function cdp(page) {
  if (!page.__cdp) page.__cdp = await page.context().newCDPSession(page);
  return page.__cdp;
}

// fingers: [{id, pts:[[x,y],...]}] en coordenadas del dibujo; todos se mueven a la vez.
async function touchDrag(page, fingers, steps = 12) {
  const s = await cdp(page);
  const screens = [];
  for (const f of fingers) {
    const pts = [];
    for (const [x, y] of f.pts) pts.push(await toScreen(page, x, y));
    screens.push({ id: f.id, pts });
  }
  const at = (f, t) => {
    const n = f.pts.length - 1, seg = Math.min(n - 1, Math.floor(t * n)), lt = t * n - seg;
    const a = f.pts[seg], b = f.pts[Math.min(seg + 1, n)];
    return { x: a.x + (b.x - a.x) * lt, y: a.y + (b.y - a.y) * lt, id: f.id };
  };
  const pointsAt = (t) => screens.map(f => at(f, t));
  for (let i = 0; i < screens.length; i++) {
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pointsAt(0).slice(0, i + 1) });
  }
  for (let k = 1; k <= steps; k++) {
    await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pointsAt(k / steps) });
  }
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(50);
}

const stroke = (page, from, to) => touchDrag(page, [{ id: 1, pts: [from, to] }]);

async function tap(page, x, y) {
  const p = await toScreen(page, x, y);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(50);
}

// Píxel RGBA del lienzo de color en coordenadas del dibujo.
function colorPixel(page, x, y) {
  return page.evaluate(([x, y]) => {
    const c = document.querySelector('#paint canvas.color');
    return Array.from(c.getContext('2d').getImageData(x, y, 1, 1).data);
  }, [x, y]);
}

function colorAlphaSum(page) {
  return page.evaluate(() => {
    const c = document.querySelector('#paint canvas.color');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i];
    return s;
  });
}

// Píxel tal como se ve en pantalla (color + contorno + fondo).
async function screenPixel(page, x, y) {
  const p = await toScreen(page, x, y);
  const buf = await page.screenshot({ clip: { x: p.x - 1, y: p.y - 1, width: 2, height: 2 }, scale: 'css' });
  return page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext('2d'); ctx.drawImage(bmp, 0, 0);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  }, buf.toString('base64'));
}

// Dos dedos alrededor de `centro` (coordenadas del dibujo), separados en horizontal de `de` a `a`.
const pellizcar = (page, [cx, cy], de, a) => touchDrag(page, [
  { id: 1, pts: [[cx - de / 2, cy], [cx - a / 2, cy]] },
  { id: 2, pts: [[cx + de / 2, cy], [cx + a / 2, cy]] },
], 10);

const zoom = (page) => page.$eval('#paint .sheet', s => parseFloat(s.dataset.zoom || '1'));

const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

module.exports = { pellizcar, zoom, cdp, ID, crearPerfil, abrirDibujo, openDrawing, puntos, toScreen, touchDrag, stroke, tap, colorPixel, colorAlphaSum, screenPixel, lum };
