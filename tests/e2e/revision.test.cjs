// Pruebas de los hallazgos de la revisión final (flujos solo con toques).
const assert = require('assert/strict');
const h = require('./helpers.cjs');

const visible = (page, sel) => page.waitForSelector(`${sel}:not([hidden])`);

// Dos toques seguidos, sin esperar a que la app reaccione.
async function dobleToque(page, sel) {
  const r = await page.$eval(sel, e => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  const s = await page.context().newCDPSession(page);
  for (let i = 0; i < 2; i++) {
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y, id: 1 }] });
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
}

async function hastaDibujos(page, baseUrl, categoria) {
  const id = await h.crearPerfil(page, baseUrl);
  await page.tap(`[data-perfil="${id}"]`);
  await visible(page, '#categorias');
  await page.tap(`[data-categoria="${categoria}"]`);
  await visible(page, '#dibujos');
  return id;
}

async function pintarYVolver(page, volver) {
  await page.tap('[data-base="#1e63d6"]');
  await page.tap('[data-size="2"]');
  await h.touchDrag(page, [{ id: 1, pts: [[100, 100], [900, 900]] }], 20);
  await volver();
  await visible(page, '#dibujos');
  await page.waitForTimeout(300);
  return page.getAttribute('[data-dibujo="mar-2"] img', 'src');
}

module.exports = {
  async 'doble toque en una categoría y en un dibujo los abre'({ page, baseUrl }) {
    const id = await h.crearPerfil(page, baseUrl);
    await page.tap(`[data-perfil="${id}"]`);
    await visible(page, '#categorias');
    await dobleToque(page, '[data-categoria="mar"]');
    await visible(page, '#dibujos');
    await dobleToque(page, '[data-dibujo="mar-2"]');
    await page.waitForSelector('body[data-ready="mar-2"]', { state: 'attached' });
    assert.equal(await page.isVisible('#paint'), true);
    // Sin pantallas fantasma: atrás sube un nivel cada vez.
    await page.goBack();
    await visible(page, '#dibujos');
    await page.goBack();
    await visible(page, '#categorias');
  },

  async 'al volver con casa la miniatura muestra lo pintado'({ page, baseUrl }) {
    await hastaDibujos(page, baseUrl, 'mar');
    await page.tap('[data-dibujo="mar-2"]');
    await page.waitForSelector('body[data-ready="mar-2"]', { state: 'attached' });
    assert.match(await pintarYVolver(page, () => page.tap('[data-action="home"]')), /^blob:/);
  },

  async 'al volver con el gesto atrás la miniatura muestra lo pintado'({ page, baseUrl }) {
    await hastaDibujos(page, baseUrl, 'mar');
    await page.tap('[data-dibujo="mar-2"]');
    await page.waitForSelector('body[data-ready="mar-2"]', { state: 'attached' });
    assert.match(await pintarYVolver(page, () => page.goBack()), /^blob:/);
  },

  async 'salir mientras se comprime un guardado no pierde el trazo'({ page, baseUrl }) {
    // Compresión lenta, como en un celular más lento.
    await page.addInitScript(() => {
      const Orig = window.CompressionStream;
      window.CompressionStream = class extends Orig {
        constructor(f) {
          super(f);
          const w = this.writable.getWriter();
          let primero = true;
          w.releaseLock();
          const orig = this.writable;
          const lento = new TransformStream({
            async transform(c, ctl) { if (primero) { primero = false; await new Promise(r => setTimeout(r, 1500)); } ctl.enqueue(c); },
          });
          lento.readable.pipeTo(orig);
          Object.defineProperty(this, 'writable', { value: lento.writable });
        }
      };
    });
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    await page.waitForTimeout(650);        // ya empezó el guardado comprimido
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(200);
    await page.reload();
    await page.waitForSelector(`body[data-ready="${h.ID}"]`, { state: 'attached' });
    assert.ok((await h.colorPixel(page, 510, 520))[3] > 0, 'trazo guardado');
  },

  async 'con 6 niños las tarjetas caben en horizontal'({ page, baseUrl }) {
    for (let i = 1; i <= 6; i++) await h.crearPerfil(page, baseUrl, `Niña ${i}`, 'osito');
    for (const [w, hh] of [[800, 360], [915, 412], [800, 300], [360, 800]]) {
      await page.setViewportSize({ width: w, height: hh });
      await page.waitForTimeout(100);
      const r = await page.evaluate(() => {
        const logo = document.querySelector('.logo').getBoundingClientRect();
        return [...document.querySelectorAll('.tarjetas .tarjeta')].map(t => t.getBoundingClientRect())
          .filter(t => t.top < logo.bottom || t.bottom > innerHeight || t.left < 0 || t.right > innerWidth)
          .map(t => [Math.round(t.top), Math.round(t.bottom)]);
      });
      assert.deepEqual(r, [], `${w}x${hh}`);
    }
  },
};
