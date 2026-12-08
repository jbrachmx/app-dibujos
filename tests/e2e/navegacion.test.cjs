// Perfiles, categorías, dibujos y guardado por niño.
const assert = require('assert/strict');
const h = require('./helpers.cjs');

const BLUE = '#1e63d6';
const visible = (page, sel) => page.waitForSelector(`${sel}:not([hidden])`);

// Mantiene el dedo sobre la tarjeta `ms` milisegundos; `mover` desliza en medio.
async function presionar(page, sel, ms, mover = 0) {
  const r = await page.$eval(sel, e => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  const s = await page.context().newCDPSession(page);
  const p = (dx) => [{ x: r.x + dx, y: r.y, id: 1 }];
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p(0) });
  if (mover) {
    for (let k = 1; k <= 5; k++) await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: p((mover * k) / 5) });
  }
  await page.waitForTimeout(ms);
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(100);
}

// Diferencia máxima entre canales de la miniatura del dibujo (0 = gris).
function saturacion(page, id) {
  return page.evaluate(async (id) => {
    const img = document.querySelector(`#dibujos [data-dibujo="${id}"] img`);
    await img.decode();
    const c = new OffscreenCanvas(64, 64), ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 64, 64);
    const d = ctx.getImageData(0, 0, 64, 64).data;
    let m = 0;
    for (let i = 0; i < d.length; i += 4) m = Math.max(m, Math.abs(d[i] - d[i + 2]), Math.abs(d[i + 1] - d[i + 2]));
    return m;
  }, id);
}

async function rellenar(page) {
  await page.tap('[data-tool="bucket"]');
  await page.tap(`[data-color="${BLUE}"]`);
  const { zona } = await h.puntos(page);
  await h.tap(page, ...zona);
  return zona;
}
const esAzul = (p) => p[2] > 150 && p[0] < 90;

module.exports = {
  async 'sin niños se pide crear uno y aparece su tarjeta'({ page, baseUrl }) {
    await page.goto(`${baseUrl}/index.html`);
    await visible(page, '#nuevo');
    const id = await h.crearPerfil(page, baseUrl, 'Sofía', 'gatito');
    const card = `[data-perfil="${id}"]`;
    assert.equal((await page.innerText(card)).trim(), 'Sofía');
    assert.match(await page.getAttribute(`${card} img`, 'src'), /avatares\/gatito\.webp$/);
    assert.equal(await page.isVisible('[data-action="nuevo"]'), true);
  },

  async 'con 6 niños desaparece el botón agregar'({ page, baseUrl }) {
    for (let i = 1; i <= 6; i++) await h.crearPerfil(page, baseUrl, `Niño ${i}`, 'osito');
    assert.equal(await page.$$eval('[data-perfil]', l => l.length), 6);
    assert.equal(await page.isVisible('[data-action="nuevo"]'), false);
  },

  async 'niño → categorías → dibujos → colorear y atrás en cada nivel'({ page, baseUrl }) {
    const id = await h.crearPerfil(page, baseUrl);
    await page.tap(`[data-perfil="${id}"]`);
    await visible(page, '#categorias');
    assert.deepEqual(await page.$$eval('#categorias [data-categoria]', l => l.map(e => e.dataset.categoria)),
      ['perritos', 'gatitos', 'unicornios', 'conejitos', 'ositos', 'mar']);
    assert.match(await page.getAttribute('#categorias [data-action="atras"] img', 'src'), /gatito\.webp$/);
    await page.tap('[data-categoria="gatitos"]');
    await visible(page, '#dibujos');
    assert.deepEqual(await page.$$eval('#dibujos [data-dibujo]', l => l.map(e => e.dataset.dibujo)),
      ['gatitos-1', 'gatitos-2', 'gatitos-3', 'gatitos-4', 'gatitos-5']);
    await page.tap('[data-dibujo="gatitos-2"]');
    await page.waitForSelector('body[data-ready="gatitos-2"]', { state: 'attached' });
    assert.equal(await page.isVisible('#paint'), true);
    await page.goBack();
    await visible(page, '#dibujos');
    await page.goBack();
    await visible(page, '#categorias');
    await page.goBack();
    await visible(page, '#perfiles');
    assert.ok(page.url().startsWith(baseUrl));
  },

  async 'el botón atrás de cada pantalla sube un nivel'({ page, baseUrl }) {
    const id = await h.crearPerfil(page, baseUrl);
    await h.abrirDibujo(page, baseUrl, id, 'mar-2');
    await page.tap('[data-action="home"]');
    await visible(page, '#dibujos');
    await page.tap('#dibujos [data-action="atras"]');
    await visible(page, '#categorias');
    await page.tap('#categorias [data-action="atras"]');
    await visible(page, '#perfiles');
  },

  async 'toque corto o deslizar no borran; mantener pide confirmación'({ page, baseUrl }) {
    const a = await h.crearPerfil(page, baseUrl, 'Ana');
    await h.crearPerfil(page, baseUrl, 'Bea');
    const card = `[data-perfil="${a}"]`;
    await presionar(page, card, 1600, 80);
    assert.equal(await page.isVisible('[data-action="confirmar-borrar"]'), false, 'deslizar');
    await page.goto(`${baseUrl}/index.html`);
    await visible(page, '#perfiles');
    await presionar(page, card, 300);
    assert.equal(await page.isVisible('[data-action="confirmar-borrar"]'), false, 'toque corto');
    await page.goto(`${baseUrl}/index.html`);
    await visible(page, '#perfiles');
    await presionar(page, card, 1600);
    await visible(page, '[data-action="confirmar-borrar"]');
    assert.equal(await page.isVisible('#categorias'), false, 'no abre el perfil');
    await page.tap('[data-action="no-borrar"]');
    assert.equal(await page.isVisible(card), true);
    await presionar(page, card, 1600);
    await page.tap('[data-action="confirmar-borrar"]');
    await page.waitForSelector(card, { state: 'detached' });
    assert.equal(await page.$$eval('[data-perfil]', l => l.length), 1);
  },

  async 'dos niños en el mismo dibujo: cada uno ve lo suyo'({ page, baseUrl }) {
    const sofia = await h.crearPerfil(page, baseUrl, 'Sofía');
    const emma = await h.crearPerfil(page, baseUrl, 'Emma', 'unicornio');
    await h.abrirDibujo(page, baseUrl, sofia, 'gatitos-2');
    const zona = await rellenar(page);
    await page.tap('[data-action="home"]');
    await visible(page, '#dibujos');
    await page.waitForTimeout(300);
    assert.ok(await saturacion(page, 'gatitos-2') > 100, 'miniatura de Sofía con color');
    await h.abrirDibujo(page, baseUrl, emma, 'gatitos-2');
    assert.equal(await h.colorAlphaSum(page), 0, 'lienzo de Emma vacío');
    await page.tap('[data-action="home"]');
    await visible(page, '#dibujos');
    await page.waitForTimeout(300);
    assert.ok(await saturacion(page, 'gatitos-2') < 30, 'miniatura de Emma en blanco');
    // Borrar a Emma no toca lo de Sofía.
    await page.goto(`${baseUrl}/index.html`);
    await visible(page, '#perfiles');
    await presionar(page, `[data-perfil="${emma}"]`, 1600);
    await page.tap('[data-action="confirmar-borrar"]');
    await page.waitForSelector(`[data-perfil="${emma}"]`, { state: 'detached' });
    await h.abrirDibujo(page, baseUrl, sofia, 'gatitos-2');
    assert.ok(esAzul(await h.colorPixel(page, ...zona)));
  },

  async 'rutas viejas o de un niño que no existe llevan a la portada'({ page, baseUrl }) {
    await h.crearPerfil(page, baseUrl);
    for (const hash of ['#/n/noexiste/gatitos', '#unicornio', '#/n/noexiste/mar/mar-1']) {
      await page.goto(`${baseUrl}/index.html${hash}`);
      await page.reload();
      await visible(page, '#perfiles');
      assert.equal(new URL(page.url()).hash, '#/');
    }
  },

  async 'abrir la app sin ruta muestra ¿Quién pinta?'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await page.goto(`${baseUrl}/`);
    await visible(page, '#perfiles');
  },

  async 'reabrir un dibujo conserva su color'({ page, baseUrl }) {
    const p = await h.openDrawing(page, baseUrl);
    const zona = await rellenar(page);
    await page.tap('[data-action="home"]');
    await visible(page, '#dibujos');
    await page.tap(`[data-dibujo="${h.ID}"]`);
    await page.waitForSelector(`body[data-ready="${h.ID}"]`, { state: 'attached' });
    assert.ok(esAzul(await h.colorPixel(page, ...zona)));
    assert.ok(p);
  },

  async 'salir de la app justo después de pintar no pierde el trazo'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector(`body[data-ready="${h.ID}"]`, { state: 'attached' });
    assert.ok((await h.colorPixel(page, 510, 520))[3] > 0, 'trazo guardado');
  },

  async 'al abrir otro dibujo no se ven los colores del anterior'({ page, baseUrl }) {
    const p = await h.openDrawing(page, baseUrl);
    await rellenar(page);
    await page.tap('[data-action="home"]');
    await visible(page, '#dibujos');
    await page.evaluate(() => {
      const paint = document.getElementById('paint');
      new MutationObserver((_, obs) => {
        if (paint.hidden) return;
        obs.disconnect();
        const c = paint.querySelector('canvas.color');
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i];
        window.__alphaAlMostrar = s;
      }).observe(paint, { attributes: true });
    });
    await page.tap('[data-dibujo="mar-1"]');
    await page.waitForSelector('body[data-ready="mar-1"]', { state: 'attached' });
    assert.equal(await page.evaluate(() => window.__alphaAlMostrar), 0);
    assert.ok(p);
  },

  async 'pide al celular no borrar los dibujos guardados'({ page, baseUrl }) {
    await page.addInitScript(() => {
      if (navigator.storage) navigator.storage.persist = async () => { window.__persist = true; return true; };
    });
    await page.goto(`${baseUrl}/index.html`);
    await page.waitForFunction(() => window.__persist === true, null, { timeout: 3000 });
  },
};
