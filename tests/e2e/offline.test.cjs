const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');

module.exports = {
  'el service worker guarda todos los archivos de la app': async () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const listed = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]));
    const needed = ['', 'index.html', 'manifest.webmanifest', 'css/app.css',
      'assets/icon-192.png', 'assets/icon-512.png',
      ...fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f)];
    const missing = needed.filter(f => !listed.has(f));
    assert.deepEqual(missing, []);
  },
  'la instalación pide archivos frescos a la red y no al caché HTTP': async () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.match(sw, /cache:\s*'reload'/);
  },
  'funciona sin internet después de abrirla una vez': async ({ page, context, baseUrl }) => {
    await page.goto(`${baseUrl}/`);
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 });
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('#gallery:not([hidden]) [data-drawing="pollito"] canvas');
    assert.equal(await page.$$eval('#gallery [data-drawing]', b => b.length), 10);
    await page.tap('#gallery [data-drawing="pez"]');
    await page.waitForSelector('body[data-ready="pez"]');
  },
  'se puede instalar: manifiesto e íconos': async ({ page, baseUrl }) => {
    await page.goto(`${baseUrl}/`);
    const href = await page.getAttribute('link[rel="manifest"]', 'href');
    const m = await (await fetch(new URL(href, baseUrl + '/'))).json();
    assert.equal(m.start_url, './');
    assert.equal(m.scope, './');
    assert.equal(m.display, 'fullscreen');
    for (const size of [192, 512]) {
      const icon = m.icons.find(i => i.sizes === `${size}x${size}`);
      assert.ok(icon, `ícono ${size}`);
      const dims = await page.evaluate(async (src) => {
        const img = new Image(); img.src = src; await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }, icon.src);
      assert.deepEqual(dims, [size, size]);
    }
  },
};
