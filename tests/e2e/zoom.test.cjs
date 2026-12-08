// Zoom con dos dedos y botón para restablecerlo.
const assert = require('assert/strict');
const h = require('./helpers.cjs');

const BOTON = '[data-action="restablecer-zoom"]';
const visible = (page) => page.isVisible(BOTON);

// Alto (en px del dibujo) de lo pintado en la columna x.
const ancho = (page, x) => page.evaluate((x) => {
  const c = document.querySelector('#paint canvas.color');
  const d = c.getContext('2d').getImageData(x, 0, 1, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
  return n;
}, x);

async function ampliar(page) {
  await h.pellizcar(page, [512, 512], 200, 500);
  assert.ok(await h.zoom(page) > 2, `zoom ${await h.zoom(page)}`);
}

// Secuencia de toques con CDP: cada paso es la lista de dedos [id, x, y] en px del dibujo.
async function toques(page, pasos) {
  const s = await h.cdp(page);
  let antes = 0;
  for (const dedos of pasos) {
    const pts = [];
    for (const [id, x, y] of dedos) { const p = await h.toScreen(page, x, y); pts.push({ id, x: p.x, y: p.y }); }
    const tipo = pts.length > antes ? 'touchStart' : 'touchMove';
    await s.send('Input.dispatchTouchEvent', { type: pts.length ? tipo : 'touchEnd', touchPoints: pts });
    antes = pts.length;
  }
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(50);
}

module.exports = {
  async 'pellizcar amplía sin pintar y muestra el botón'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    assert.equal(await visible(page), false, 'oculto a 1x');
    await ampliar(page);
    assert.equal(await h.colorAlphaSum(page), 0);
    assert.equal(await visible(page), true);
  },

  async 'con zoom un trazo pinta bajo el dedo y más fino'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [300, 380], [420, 380]);
    const a1 = await ancho(page, 360);
    await page.tap('[data-action="undo"]');
    await ampliar(page);
    await h.stroke(page, [460, 520], [560, 520]);
    assert.ok((await h.colorPixel(page, 510, 520))[3] > 0, 'pinta bajo el dedo');
    assert.equal((await h.colorPixel(page, 510, 670))[3], 0, 'no pinta lejos');
    const a2 = await ancho(page, 510);
    assert.ok(a2 < 0.7 * a1, `ancho ${a2} vs ${a1}`);
  },

  async 'el botón vuelve a 1x, se oculta y no pinta'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await ampliar(page);
    await page.tap(BOTON);
    await page.waitForTimeout(300);
    assert.equal(await h.zoom(page), 1);
    assert.equal(await visible(page), false);
    assert.equal(await h.colorAlphaSum(page), 0);
  },

  async 'un trazo que pasa sobre el botón pinta y no restablece'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await ampliar(page);
    const z = await h.zoom(page);
    const r = await page.$eval(BOTON, b => { const x = b.getBoundingClientRect(); return { x: x.right + 30, y: x.top + x.height / 2, l: x.left + 5 }; });
    const s = await h.cdp(page);
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x: r.x, y: r.y }] });
    for (let k = 1; k <= 8; k++) await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: r.x - (r.x - r.l) * k / 8, y: r.y }] });
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(50);
    assert.equal(await h.zoom(page), z);
    assert.ok(await h.colorAlphaSum(page) > 0);
  },

  async 'si llega otro dedo mientras pinta, el trazo se deshace'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    const pasos = [];
    for (let k = 0; k <= 10; k++) pasos.push([[1, 300 + k * 20, 400]]);
    for (let k = 0; k <= 8; k++) pasos.push([[1, 500 + k * 10, 400], [2, 700 + k * 10, 600]]);
    await toques(page, pasos);
    assert.equal(await h.colorAlphaSum(page), 0);
    await page.tap('[data-action="undo"]');
    await h.stroke(page, [420, 520], [600, 520]);
    assert.ok(await h.colorAlphaSum(page) > 0, 'después un dedo pinta');
  },

  async 'una palma quieta no pinta ni amplía'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await toques(page, [[[1, 400, 400]], [[1, 400, 400], [2, 800, 800]], [[1, 400, 400], [2, 801, 801]]]);
    await page.waitForTimeout(300);
    assert.equal(await h.colorAlphaSum(page), 0);
    assert.equal(await h.zoom(page), 1);
  },

  async 'pellizcar con la cubeta no rellena'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await page.tap('[data-tool="bucket"]');
    await ampliar(page);
    assert.equal(await h.colorAlphaSum(page), 0);
  },

  async 'tres dedos levantados en otro orden no traban el lienzo'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await toques(page, [
      [[1, 400, 500]], [[1, 400, 500], [2, 600, 500]], [[1, 400, 500], [2, 600, 500], [3, 500, 700]],
      [[1, 350, 500], [2, 650, 500], [3, 500, 720]],
      [[1, 340, 500], [3, 500, 730]], [[3, 500, 740]],
    ]);
    assert.equal(await h.colorAlphaSum(page), 0);
    await h.stroke(page, [420, 520], [600, 520]);
    assert.ok(await h.colorAlphaSum(page) > 0);
  },

  async 'abrir otro dibujo empieza sin zoom'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await ampliar(page);
    await page.tap('[data-action="home"]');
    await page.waitForSelector('#dibujos:not([hidden])');
    await page.tap('[data-dibujo="mar-1"]');
    await page.waitForSelector('body[data-ready="mar-1"]', { state: 'attached' });
    assert.equal(await h.zoom(page), 1);
    assert.equal(await visible(page), false);
  },

  async 'girar con zoom lo conserva y el trazo cae bajo el dedo'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await ampliar(page);
    const z = await h.zoom(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(150);
    assert.equal(await h.zoom(page), z);
    await h.stroke(page, [470, 540], [550, 540]);
    assert.ok((await h.colorPixel(page, 510, 540))[3] > 0);
  },

  async 'deshacer no cambia el zoom'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await ampliar(page);
    const z = await h.zoom(page);
    await h.stroke(page, [460, 520], [560, 520]);
    await page.tap('[data-action="undo"]');
    assert.equal(await h.zoom(page), z);
    assert.equal(await h.colorAlphaSum(page), 0);
  },

  async 'palma quieta mientras el otro dedo sigue moviéndose: no amplía'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    const pasos = [];
    for (let k = 0; k <= 5; k++) pasos.push([[1, 300 + k * 10, 400]]);
    for (let k = 0; k <= 12; k++) pasos.push([[1, 350 - k * 15, 400 - k * 15], [2, 800, 800]]);
    await toques(page, pasos);
    assert.equal(await h.zoom(page), 1);
    assert.equal(await h.colorAlphaSum(page), 0);
  },

  async 'un trazo cancelado no reaparece al reabrir el dibujo'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    const conA = await h.colorAlphaSum(page);
    // Trazo B largo que empieza enseguida (el guardado de A se dispara a la mitad) y luego la palma.
    const s = await h.cdp(page);
    const pt = async (x, y) => { const p = await h.toScreen(page, x, y); return { id: 1, x: p.x, y: p.y }; };
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await pt(200, 300)] });
    for (let k = 1; k <= 20; k++) {
      await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [await pt(200 + k * 30, 300)] });
      await page.waitForTimeout(40);
    }
    const palma = await h.toScreen(page, 800, 850);
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await pt(800, 300), { id: 2, x: palma.x, y: palma.y }] });
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(50);
    assert.equal(await h.colorAlphaSum(page), conA, 'en pantalla');
    await page.tap('[data-action="home"]');
    await page.waitForSelector('#dibujos:not([hidden])');
    await page.tap(`[data-dibujo="${h.ID}"]`);
    await page.waitForSelector(`body[data-ready="${h.ID}"]`, { state: 'attached' });
    assert.equal(await h.colorAlphaSum(page), conA, 'al reabrir');
  },
};
