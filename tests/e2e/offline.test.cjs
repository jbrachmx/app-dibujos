const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const h = require('./helpers.cjs');
const archivos = (dir) => fs.readdirSync(path.join(ROOT, dir)).map(f => `${dir}/${f}`);

module.exports = {
  'el service worker guarda todos los archivos de la app': async () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')
      + fs.readFileSync(path.join(ROOT, 'sw-archivos.js'), 'utf8');
    assert.match(sw, /importScripts\('\.\/sw-archivos\.js'\)/);
    const listed = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]));
    const needed = ['', 'index.html', 'manifest.webmanifest', 'css/app.css', 'sw-archivos.js',
      'assets/icon-192.png', 'assets/icon-512.png', ...archivos('js'),
      ...archivos('dibujos/lineas'), ...archivos('dibujos/miniaturas'), ...archivos('assets/avatares'),
      ...(fs.existsSync(path.join(ROOT, 'assets/fuentes')) ? archivos('assets/fuentes').filter(f => f.endsWith('.woff2')) : [])];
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
    const id = await h.crearPerfil(page, baseUrl, 'Sofía', 'osito');
    await page.tap(`[data-perfil="${id}"]`);
    await page.tap('[data-categoria="ositos"]');
    await page.tap('[data-dibujo="ositos-4"]');
    await page.waitForSelector('body[data-ready="ositos-4"]', { state: 'attached' });
    await h.stroke(page, [420, 520], [600, 520]);
    assert.ok((await h.colorPixel(page, 510, 520))[3] > 0);
  },
  'se puede instalar: manifiesto e íconos': async ({ page, baseUrl }) => {
    await page.goto(`${baseUrl}/`);
    const href = await page.getAttribute('link[rel="manifest"]', 'href');
    const m = await (await fetch(new URL(href, baseUrl + '/'))).json();
    assert.equal(m.start_url, './');
    assert.equal(m.scope, './');
    assert.equal(m.display, 'fullscreen');
    assert.equal(m.name, 'Colorín');
    assert.equal(m.short_name, 'Colorín');
    for (const purpose of ['any', 'maskable']) {
      assert.ok(m.icons.some(i => i.purpose === purpose), `ícono ${purpose}`);
    }
    for (const size of [192, 512]) {
      const icon = m.icons.find(i => i.sizes === `${size}x${size}` && i.purpose === 'any');
      assert.ok(icon, `ícono ${size}`);
      const dims = await page.evaluate(async (src) => {
        const img = new Image(); img.src = src; await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }, icon.src);
      assert.deepEqual(dims, [size, size]);
    }
  },
};
