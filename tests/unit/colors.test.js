import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, rainbowColor } from '../../js/colors.js';

test('PALETTE tiene 12 hex distintos', () => {
  assert.equal(PALETTE.length, 12);
  assert.equal(new Set(PALETTE).size, 12);
  for (const c of PALETTE) assert.match(c, /^#[0-9a-f]{6}$/i);
});

test('rainbowColor es cíclico y cambia con t', () => {
  assert.equal(rainbowColor(0), rainbowColor(1));
  assert.notEqual(rainbowColor(0), rainbowColor(0.5));
});
