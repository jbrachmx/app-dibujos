// Pantalla de colorear v2: 36 colores, borrar todo y tamaño de la hoja.
const assert = require('assert/strict');
const h = require('./helpers.cjs');

const AZUL = '#1e63d6', AZUL_CLARO = '#83a9e8', AZUL_OSCURO = '#14408b';
const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

module.exports = {
  async '12 colores base y 3 tonos del elegido'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    assert.equal(await page.$$eval('[data-base]', l => l.length), 12);
    await page.tap(`[data-base="${AZUL}"]`);
    assert.deepEqual(await page.$$eval('[data-color]', l => l.map(b => b.dataset.color)), [AZUL_CLARO, AZUL, AZUL_OSCURO]);
    assert.ok(await page.$eval(`[data-color="${AZUL}"]`, b => b.classList.contains('on')));
    assert.ok(await page.$eval(`[data-base="${AZUL}"]`, b => b.classList.contains('on')));
    await page.tap(`[data-color="${AZUL_CLARO}"]`);
    await page.tap('[data-tool="bucket"]');
    const { zona } = await h.puntos(page);
    await h.tap(page, ...zona);
    assert.deepEqual(await h.colorPixel(page, ...zona), [...rgb(AZUL_CLARO), 255]);
  },

  async 'borrar todo: un toque arma, el segundo borra y se puede deshacer'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    const pintado = await h.colorAlphaSum(page);
    await page.tap('[data-action="borrar-todo"]');
    assert.equal(await h.colorAlphaSum(page), pintado, 'un toque no borra');
    assert.ok(await page.$eval('[data-action="borrar-todo"]', b => b.classList.contains('armado')));
    await page.tap('[data-action="borrar-todo"]');
    assert.equal(await h.colorAlphaSum(page), 0, 'dos toques borran');
    assert.ok(!(await page.$eval('[data-action="borrar-todo"]', b => b.classList.contains('armado'))));
    await page.tap('[data-action="undo"]');
    assert.equal(await h.colorAlphaSum(page), pintado, 'deshacer lo recupera');
  },

  async 'borrar todo: pasados 3 s el segundo toque no borra'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    const pintado = await h.colorAlphaSum(page);
    await page.tap('[data-action="borrar-todo"]');
    await page.waitForTimeout(3200);
    assert.ok(!(await page.$eval('[data-action="borrar-todo"]', b => b.classList.contains('armado'))), 'se desarma');
    await page.tap('[data-action="borrar-todo"]');
    assert.equal(await h.colorAlphaSum(page), pintado);
    assert.ok(await page.$eval('[data-action="borrar-todo"]', b => b.classList.contains('armado')));
  },

  async 'hoja grande y botones dentro de la pantalla en S20 y S25 Ultra'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    for (const [w, hh] of [[800, 360], [915, 412], [360, 800], [412, 915]]) {
      await page.setViewportSize({ width: w, height: hh });
      await page.waitForTimeout(100);
      const r = await page.evaluate(() => {
        const s = document.querySelector('#paint .sheet').getBoundingClientRect();
        const malos = [...document.querySelectorAll('#paint button:not([hidden])')].map(b => ({ r: b.getBoundingClientRect(), k: b.dataset }))
          .filter(({ r }) => r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth || r.width < 63.5 || r.height < 63.5)
          .map(({ r, k }) => `${JSON.stringify(k)} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}`);
        return { lado: s.width, malos };
      });
      const lado = w > hh ? hh : w;
      assert.ok(r.lado >= 0.95 * lado, `${w}x${hh}: hoja ${r.lado}`);
      assert.deepEqual(r.malos, [], `${w}x${hh}`);
    }
  },

  async 'el crayón muestra el color elegido'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await page.tap(`[data-base="${AZUL}"]`);
    const c = await page.$eval('[data-tool="crayon"]', b => getComputedStyle(b).getPropertyValue('--tinta').trim());
    assert.equal(c, AZUL);
  },

  async 'casa vuelve a los dibujos con la miniatura actualizada'({ page, baseUrl }) {
    await h.openDrawing(page, baseUrl);
    await page.tap(`[data-base="${AZUL}"]`);
    await page.tap('[data-size="2"]');
    await h.touchDrag(page, [{ id: 1, pts: [[100, 100], [900, 900]] }], 20);
    await page.tap('[data-action="home"]');
    await page.waitForSelector('#dibujos:not([hidden])');
    assert.match(await page.getAttribute(`[data-dibujo="${h.ID}"] img`, 'src'), /^blob:/);
  },
};
