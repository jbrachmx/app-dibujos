const assert = require('assert/strict');
const h = require('./helpers.cjs');

const BLUE = '#1e63d6';
const BODY = [500, 600]; // testPoint del unicornio

async function openGallery(page, baseUrl) {
  await page.goto(`${baseUrl}/index.html`);
  await page.waitForSelector('#gallery:not([hidden]) [data-drawing="pollito"] canvas');
}
async function pick(page, id) {
  await page.tap(`#gallery [data-drawing="${id}"]`);
  await page.waitForSelector(`body[data-ready="${id}"]`);
}
async function fillBody(page) {
  await page.tap('[data-tool="bucket"]');
  await page.tap(`[data-color="${BLUE}"]`);
  await h.tap(page, ...BODY);
}
async function thumbPixel(page, id, x, y) {
  return page.evaluate(([id, x, y]) => {
    const c = document.querySelector(`#gallery [data-drawing="${id}"] canvas`);
    const s = c.width / 1024;
    return Array.from(c.getContext('2d').getImageData(Math.round(x * s), Math.round(y * s), 1, 1).data);
  }, [id, x, y]);
}
const isBlue = (p) => p[2] > 150 && p[0] < 90;

module.exports = {
  'la galería muestra 10 dibujos grandes': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    const sizes = await page.$$eval('#gallery [data-drawing]', bs => bs.map(b => b.getBoundingClientRect().width));
    assert.equal(sizes.length, 10);
    assert.ok(sizes.every(w => w >= 100), `${sizes}`);
  },
  'tocar un dibujo lo abre para colorear': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    await pick(page, 'gatito');
    assert.equal(await page.isVisible('#paint'), true);
    assert.equal(await page.isVisible('#gallery'), false);
  },
  'al volver a casa la miniatura muestra el color': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    await pick(page, 'unicornio');
    await fillBody(page);
    await page.tap('[data-action="home"]');
    await page.waitForSelector('#gallery:not([hidden])');
    await page.waitForFunction(() => true);
    await page.waitForTimeout(200);
    const px = await thumbPixel(page, 'unicornio', ...BODY);
    assert.ok(isBlue(px), `miniatura ${px}`);
  },
  'reabrir un dibujo conserva su color': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    await pick(page, 'unicornio');
    await fillBody(page);
    await page.tap('[data-action="home"]');
    await page.waitForSelector('#gallery:not([hidden])');
    await pick(page, 'unicornio');
    assert.ok(isBlue(await h.colorPixel(page, ...BODY)));
  },
  'salir de la app justo después de pintar no pierde el trazo': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    await pick(page, 'unicornio');
    await h.stroke(page, [420, 520], [600, 520]);
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector('body[data-ready="unicornio"]');
    assert.ok((await h.colorPixel(page, 510, 520))[3] > 0, 'trazo guardado');
  },
  'al abrir otro dibujo no se ven los colores del anterior': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    await pick(page, 'unicornio');
    await fillBody(page);
    await page.tap('[data-action="home"]');
    await page.waitForSelector('#gallery:not([hidden])');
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
    await pick(page, 'pez');
    assert.equal(await page.evaluate(() => window.__alphaAlMostrar), 0);
  },
  'pide al celular no borrar los dibujos guardados': async ({ page, baseUrl }) => {
    await page.addInitScript(() => {
      if (navigator.storage) navigator.storage.persist = async () => { window.__persist = true; return true; };
    });
    await openGallery(page, baseUrl);
    await page.waitForFunction(() => window.__persist === true, null, { timeout: 3000 });
  },
  'el gesto atrás vuelve a la galería sin salir de la app': async ({ page, baseUrl }) => {
    await openGallery(page, baseUrl);
    await pick(page, 'perrito');
    await page.goBack();
    await page.waitForSelector('#gallery:not([hidden])');
    assert.ok(page.url().startsWith(baseUrl));
  },
};
