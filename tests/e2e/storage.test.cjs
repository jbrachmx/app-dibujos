// Almacenamiento por perfil (IndexedDB 'colorin').
async function abrir(page, baseUrl) {
  await page.goto(`${baseUrl}/tests/e2e/harness-storage.html`);
  await page.waitForSelector('body[data-ready]', { state: 'attached' });
}
const assert = require('assert/strict');

module.exports = {
  async 'crear y listar perfiles en orden'({ page, baseUrl }) {
    await abrir(page, baseUrl);
    const r = await page.evaluate(async () => {
      const a = await S.crearPerfil({ nombre: '  Ana ', avatar: 'gatito' });
      const b = await S.crearPerfil({ nombre: 'Sofía', avatar: 'unicornio' });
      return { a, b, lista: await S.listarPerfiles() };
    });
    assert.equal(r.a.nombre, 'Ana');
    assert.match(r.a.id, /^[a-z0-9]{8}$/);
    assert.notEqual(r.a.id, r.b.id);
    assert.notEqual(r.a.color, r.b.color);
    assert.deepEqual(r.lista.map(p => p.nombre), ['Ana', 'Sofía']);
    assert.deepEqual(r.lista[1], r.b);
  },

  async 'máximo 6 perfiles y nombre válido'({ page, baseUrl }) {
    await abrir(page, baseUrl);
    const r = await page.evaluate(async () => {
      const fallo = async (p) => { try { await p; return false; } catch { return true; } };
      const largo = await fallo(S.crearPerfil({ nombre: 'abcdefghijklm', avatar: 'osito' }));
      const vacio = await fallo(S.crearPerfil({ nombre: '   ', avatar: 'osito' }));
      for (let i = 0; i < 6; i++) await S.crearPerfil({ nombre: 'N' + i, avatar: 'osito' });
      const septimo = await fallo(S.crearPerfil({ nombre: 'Siete', avatar: 'osito' }));
      return { largo, vacio, septimo, n: (await S.listarPerfiles()).length };
    });
    assert.deepEqual(r, { largo: true, vacio: true, septimo: true, n: 6 });
  },

  async 'color con y sin compresión devuelve los mismos bytes'({ page, baseUrl }) {
    await abrir(page, baseUrl);
    const r = await page.evaluate(async () => {
      const img = new ImageData(64, 32);
      for (let i = 0; i < img.data.length; i++) img.data[i] = (i * 7) % 256;
      await S.guardarColor('p1', 'mar-1', img);
      await S.guardarColor('p1', 'mar-2', img, { comprimir: true });
      const a = await S.cargarColor('p1', 'mar-1');
      const b = await S.cargarColor('p1', 'mar-2');
      const igual = (x) => x instanceof ImageData && x.width === 64 && x.height === 32 &&
        x.data.every((v, i) => v === img.data[i]);
      return { a: igual(a), b: igual(b), nada: await S.cargarColor('p1', 'mar-3') };
    });
    assert.deepEqual(r, { a: true, b: true, nada: null });
  },

  async 'borrar un perfil deja intacto lo del otro'({ page, baseUrl }) {
    await abrir(page, baseUrl);
    const r = await page.evaluate(async () => {
      const a = await S.crearPerfil({ nombre: 'A', avatar: 'pez' });
      const b = await S.crearPerfil({ nombre: 'B', avatar: 'pez' });
      const img = new ImageData(4, 4); img.data.fill(200);
      const png = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
      for (const p of [a, b]) {
        await S.guardarColor(p.id, 'mar-1', img, { comprimir: true });
        await S.guardarMiniatura(p.id, 'mar-1', png);
      }
      await S.borrarPerfil(a.id);
      const mb = await S.cargarMiniatura(b.id, 'mar-1');
      return {
        perfiles: (await S.listarPerfiles()).map(p => p.nombre),
        colorA: await S.cargarColor(a.id, 'mar-1'),
        miniA: await S.cargarMiniatura(a.id, 'mar-1'),
        colorB: (await S.cargarColor(b.id, 'mar-1'))?.data[0],
        miniB: mb ? Array.from(new Uint8Array(await mb.arrayBuffer())) : null,
      };
    });
    assert.deepEqual(r, { perfiles: ['B'], colorA: null, miniA: null, colorB: 200, miniB: [1, 2, 3] });
  },
};
