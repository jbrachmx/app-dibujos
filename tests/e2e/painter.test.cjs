const assert = require('assert/strict');
const h = require('./helpers.cjs');

const RED = '#e53935', BLUE = '#1e63d6', YELLOW = '#fdd835';

module.exports = {
  'trazo con el dedo pinta en el lienzo': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await page.tap(`[data-color="${RED}"]`);
    await h.stroke(page, [420, 520], [600, 520]);
    const px = await h.colorPixel(page, 510, 520);
    assert.ok(px[3] > 0, `alpha ${px}`);
    assert.ok(px[0] > 150 && px[2] < 120, `color ${px}`);
  },
  'las líneas negras quedan encima del color': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await page.tap(`[data-color="${YELLOW}"]`);
    await page.tap('[data-size="2"]');
    const { linea, zona } = await h.puntos(page);
    await h.stroke(page, [linea[0] - 30, linea[1]], [linea[0] + 30, linea[1]]);
    await h.stroke(page, [zona[0] - 20, zona[1]], [zona[0] + 20, zona[1]]);
    const onLine = await h.screenPixel(page, ...linea);
    assert.ok(h.lum(onLine) < 90, `línea ${onLine}`);
    const inside = await h.screenPixel(page, ...zona);
    assert.ok(inside[2] < 150 && inside[0] > inside[2] + 60, `amarillo visible ${inside}`);
  },
  'cubeta rellena el cuerpo': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await page.tap('[data-tool="bucket"]');
    await page.tap(`[data-color="${BLUE}"]`);
    const { zona } = await h.puntos(page);
    await h.tap(page, ...zona);
    assert.deepEqual(await h.colorPixel(page, ...zona), [0x1e, 0x63, 0xd6, 255]);
  },
  'cubeta sobre una línea no hace nada': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await page.tap('[data-tool="bucket"]');
    const { linea } = await h.puntos(page);
    await h.tap(page, ...linea);
    assert.equal(await h.colorAlphaSum(page), 0);
  },
  'cubeta con dos dedos o la palma no rellena nada': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await page.tap('[data-tool="bucket"]');
    const { zona } = await h.puntos(page);
    await h.touchDrag(page, [
      { id: 1, pts: [zona, zona] },
      { id: 2, pts: [[900, 950], [900, 950]] },
    ], 2);
    assert.equal(await h.colorAlphaSum(page), 0);
  },
  'en Chrome sin instalar (horizontal, pantalla baja) se ven todos los botones': async ({ page, baseUrl }) => {
    await page.setViewportSize({ width: 800, height: 300 });
    await h.openDrawing(page, baseUrl);
    const out = await page.evaluate(() => [...document.querySelectorAll('#paint button')]
      .map(b => b.getBoundingClientRect())
      .filter(r => r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth)
      .map(r => [r.top, r.bottom]));
    assert.deepEqual(out, []);
  },
  'deshacer quita el trazo y no falla sin historial': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    assert.ok(await h.colorAlphaSum(page) > 0);
    await page.tap('[data-action="undo"]');
    assert.equal(await h.colorAlphaSum(page), 0);
    await page.tap('[data-action="undo"]');
    await page.tap('[data-action="undo"]');
    assert.equal(await h.colorAlphaSum(page), 0);
  },
  'dos dedos: solo pinta el primero': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await h.touchDrag(page, [
      { id: 1, pts: [[150, 300], [250, 300]] },
      { id: 2, pts: [[800, 850], [900, 850]] },
    ]);
    assert.ok((await h.colorPixel(page, 200, 300))[3] > 0, 'primer dedo pinta');
    assert.equal((await h.colorPixel(page, 850, 850))[3], 0, 'segundo dedo no pinta');
    assert.equal((await h.colorPixel(page, 525, 575))[3], 0, 'sin raya entre dedos');
  },
  'girar el celular no pierde el dibujo': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(100);
    assert.ok((await h.colorPixel(page, 510, 520))[3] > 0, 'trazo conservado');
    await h.stroke(page, [280, 300], [360, 300]);
    assert.ok((await h.colorPixel(page, 320, 300))[3] > 0, 'nuevo trazo bajo el dedo');
  },
  'borrador quita el color': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await h.stroke(page, [420, 520], [600, 520]);
    await page.tap('[data-tool="eraser"]');
    await page.tap('[data-size="2"]');
    await h.stroke(page, [400, 520], [620, 520]);
    assert.equal((await h.colorPixel(page, 510, 520))[3], 0);
  },
  'crayón arcoíris cambia de color al pintar': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    await page.tap('[data-tool="rainbow"]');
    await page.tap('[data-size="2"]');
    await h.touchDrag(page, [{ id: 1, pts: [[100, 950], [950, 950], [950, 100]] }], 40);
    const a = await h.colorPixel(page, 120, 950);
    const b = await h.colorPixel(page, 930, 950); // ~830px de trazo: color opuesto del arcoíris
    const diff = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    assert.ok(a[3] > 0 && b[3] > 0 && diff > 120, `${a} vs ${b}`);
  },
  'botones de al menos 64px y sin texto': async ({ page, baseUrl }) => {
    await h.openDrawing(page, baseUrl);
    const bad = await page.evaluate(() => [...document.querySelectorAll('#paint button')]
      .map(b => ({ r: b.getBoundingClientRect(), t: b.innerText.trim(), k: b.outerHTML.slice(0, 60) }))
      .filter(x => x.r.width < 63.5 || x.r.height < 63.5 || x.t));
    assert.deepEqual(bad, []);
  },
};
