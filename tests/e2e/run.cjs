// Ejecuta las pruebas en navegador: node tests/e2e/run.cjs [filtro]
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const net = require('net');

// Aproximación a un Galaxy S20 en horizontal (el celular más chico soportado).
const GALAXY = {
  ...devices['Galaxy S9+ landscape'],
  viewport: { width: 800, height: 360 },
  deviceScaleFactor: 3,
};
const ROOT = path.resolve(__dirname, '../..');
const filter = process.argv[2] || '';

function freePort() {
  return new Promise((res) => {
    const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); });
  });
}
async function waitUp(url) {
  for (let i = 0; i < 50; i++) {
    try { await fetch(url); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('servidor no arrancó');
}

(async () => {
  const port = await freePort();
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  const baseUrl = `http://127.0.0.1:${port}`;
  let failed = 0, passed = 0;
  try {
    await waitUp(baseUrl + '/');
    const browser = await chromium.launch();
    const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.cjs')).sort();
    for (const f of files) {
      const tests = require(path.join(__dirname, f));
      for (const [name, fn] of Object.entries(tests)) {
        if (filter && !(`${f} ${name}`).includes(filter)) continue;
        const context = await browser.newContext(GALAXY);
        context.setDefaultTimeout(8000);
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
          await fn({ page, context, baseUrl, browser });
          if (errors.length) throw new Error('errores en la página: ' + errors.join(' | '));
          console.log(`ok   ${f} › ${name}`); passed++;
        } catch (e) {
          console.log(`FAIL ${f} › ${name}\n     ${e.message.split('\n').join('\n     ')}`); failed++;
        }
        await context.close();
      }
    }
    await browser.close();
  } finally {
    server.kill();
  }
  console.log(`\n# pass ${passed}\n# fail ${failed}`);
  process.exit(failed || !passed ? 1 : 0);
})();
