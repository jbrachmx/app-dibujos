// Utilidades para manejar la app con "dedos" simulados.
const ID = 'unicornio';

async function openDrawing(page, baseUrl, id = ID) {
  await page.goto(`${baseUrl}/index.html#${id}`);
  await page.waitForSelector(`body[data-ready="${id}"]`);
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

const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

module.exports = { ID, openDrawing, toScreen, touchDrag, stroke, tap, colorPixel, colorAlphaSum, screenPixel, lum };
