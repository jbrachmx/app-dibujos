import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ZOOM_MAX, VISTA_INICIAL, limitar, pellizco, aDibujo } from '../../js/zoom.js';

const P = (x, y) => ({ x, y });
const centro = ([a, b]) => P((a.x + b.x) / 2, (a.y + b.y) / 2);
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test('limitar acota escala y desplazamiento', () => {
  assert.equal(ZOOM_MAX, 4);
  assert.deepEqual(VISTA_INICIAL, { s: 1, x: 0, y: 0 });
  assert.deepEqual(limitar({ s: 9, x: 1, y: -9 }), { s: 4, x: 0, y: -3 });
  assert.deepEqual(limitar({ s: 0.5, x: 0.2, y: 0 }), { s: 1, x: 0, y: 0 });
});

test('separar los dedos al doble en el centro', () => {
  const v = pellizco(VISTA_INICIAL, [P(0.4, 0.5), P(0.6, 0.5)], [P(0.3, 0.5), P(0.7, 0.5)]);
  cerca(v.s, 2); cerca(v.x, -0.5); cerca(v.y, -0.5);
});

test('el punto del dibujo bajo el centro se conserva', () => {
  const v0 = { s: 1.5, x: -0.2, y: -0.1 };
  const a0 = [P(0.3, 0.4), P(0.5, 0.45)], a1 = [P(0.32, 0.42), P(0.6, 0.5)];
  const v1 = pellizco(v0, a0, a1);
  const d0 = aDibujo(v0, centro(a0)), d1 = aDibujo(v1, centro(a1));
  cerca(d0.x, d1.x); cerca(d0.y, d1.y);
});

test('desplazar con dos dedos a 2x mueve igual que los dedos', () => {
  const v = pellizco({ s: 2, x: -0.5, y: -0.5 }, [P(0.4, 0.5), P(0.6, 0.5)], [P(0.5, 0.6), P(0.7, 0.6)]);
  cerca(v.s, 2); cerca(v.x, -0.4); cerca(v.y, -0.4);
});

test('a 1x no se puede desplazar ni alejar', () => {
  assert.deepEqual(pellizco(VISTA_INICIAL, [P(0.4, 0.5), P(0.6, 0.5)], [P(0.5, 0.6), P(0.7, 0.6)]), { s: 1, x: 0, y: 0 });
  assert.equal(pellizco(VISTA_INICIAL, [P(0.3, 0.5), P(0.7, 0.5)], [P(0.45, 0.5), P(0.55, 0.5)]).s, 1);
});
