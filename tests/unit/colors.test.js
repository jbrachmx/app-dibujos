import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, rainbowColor } from '../../js/colors.js';

const luz = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
};

test('PALETTE tiene 12 bases con 3 tonos: 36 hex distintos', () => {
  assert.equal(PALETTE.length, 12);
  const todos = PALETTE.flatMap(p => p.tonos);
  assert.equal(todos.length, 36);
  assert.equal(new Set(todos).size, 36);
  for (const c of todos) assert.match(c, /^#[0-9a-f]{6}$/);
});

test('el tono normal es la base y claro > normal > oscuro en luminosidad', () => {
  for (const { base, tonos: [claro, normal, oscuro] } of PALETTE) {
    assert.equal(normal, base);
    assert.ok(luz(claro) > luz(normal), `${base} claro`);
    assert.ok(luz(normal) > luz(oscuro), `${base} oscuro`);
  }
});

test('rainbowColor es cíclico y cambia con t', () => {
  assert.equal(rainbowColor(0), rainbowColor(1));
  assert.notEqual(rainbowColor(0), rainbowColor(0.5));
});
