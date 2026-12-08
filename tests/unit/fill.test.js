import { test } from 'node:test';
import assert from 'node:assert/strict';
import { floodFill } from '../../js/fill.js';

const W = 10, H = 10;
// Pared: anillo cuadrado en x/y = 1 y 8 (entre 1 y 8). Interior 2..7.
function makeWalls() {
  const walls = new Uint8Array(W * H);
  for (let y = 1; y <= 8; y++) for (let x = 1; x <= 8; x++) {
    if (x === 1 || x === 8 || y === 1 || y === 8) walls[y * W + x] = 1;
  }
  return walls;
}
const px = (c, x, y) => Array.from(c.slice((y * W + x) * 4, (y * W + x) * 4 + 4));
const BLUE = [0, 0, 255, 255];

test('rellena solo el interior cerrado', () => {
  const c = new Uint8ClampedArray(W * H * 4);
  const n = floodFill(c, makeWalls(), W, H, 5, 5, BLUE);
  assert.equal(n, 36);
  assert.deepEqual(px(c, 5, 5), BLUE);
  assert.deepEqual(px(c, 2, 2), BLUE);
  assert.deepEqual(px(c, 0, 0), [0, 0, 0, 0]);
});

test('tocar una pared no rellena nada', () => {
  const c = new Uint8ClampedArray(W * H * 4);
  assert.equal(floodFill(c, makeWalls(), W, H, 1, 1, BLUE), 0);
  assert.ok(c.every(v => v === 0));
});

test('fuera del lienzo devuelve 0', () => {
  const c = new Uint8ClampedArray(W * H * 4);
  assert.equal(floodFill(c, makeWalls(), W, H, -1, 3, BLUE), 0);
  assert.equal(floodFill(c, makeWalls(), W, H, 10, 3, BLUE), 0);
  assert.ok(c.every(v => v === 0));
});

test('pinta pared a 2px o menos de la región, sin tocar el exterior', () => {
  const c = new Uint8ClampedArray(W * H * 4);
  floodFill(c, makeWalls(), W, H, 5, 5, BLUE);
  assert.deepEqual(px(c, 1, 5), BLUE);
  assert.deepEqual(px(c, 0, 5), [0, 0, 0, 0]);
});

test('ignora el color existente dentro de la región', () => {
  const c = new Uint8ClampedArray(W * H * 4);
  c.set([255, 0, 0, 255], (3 * W + 3) * 4);
  floodFill(c, makeWalls(), W, H, 5, 5, BLUE);
  assert.deepEqual(px(c, 3, 3), BLUE);
});
