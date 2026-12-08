const assert = require('assert/strict');
const IDS = ['unicornio', 'unicornio-estrellas', 'gatito', 'gatito-ovillo', 'perrito',
  'perrito-hueso', 'conejo', 'osito', 'pez', 'pollito'];

async function open(page, baseUrl) {
  await page.goto(baseUrl + '/tests/e2e/harness.html');
  await page.waitForFunction(() => window.ready === true);
}

module.exports = {
  'hay 10 dibujos con los ids esperados': async ({ page, baseUrl }) => {
    await open(page, baseUrl);
    const ids = await page.evaluate(() => DRAWINGS.map(d => d.id));
    assert.deepEqual(ids, IDS);
  },
  'cada dibujo tiene el cuerpo cerrado (la cubeta no se escapa)': async ({ page, baseUrl }) => {
    await open(page, baseUrl);
    for (const id of IDS) {
      const filled = await page.evaluate((id) => window.check(id), id);
      assert.ok(filled > 1000 && filled < 0.6 * 1024 * 1024, `${id}: ${filled} px rellenados`);
    }
  },
  'capturas de cada dibujo': async ({ page, baseUrl }) => {
    await open(page, baseUrl);
    const dir = process.env.SHOTS;
    if (!dir) return;
    for (const id of IDS) {
      await page.evaluate((id) => window.show(id), id);
      await page.locator('#out svg').screenshot({ path: `${dir}/${id}.png` });
    }
  },
};
