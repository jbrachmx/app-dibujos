import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHistory } from '../../js/history.js';

test('undo devuelve el último snapshot', () => {
  const h = createHistory();
  h.push('a'); h.push('b');
  assert.equal(h.undo(), 'b');
  assert.equal(h.undo(), 'a');
});

test('undo sin historial devuelve null', () => {
  const h = createHistory();
  assert.equal(h.canUndo(), false);
  assert.equal(h.undo(), null);
  h.push('a'); h.undo();
  assert.equal(h.undo(), null);
});

test('respeta el límite de 10', () => {
  const h = createHistory(10);
  for (let i = 0; i < 12; i++) h.push(i);
  for (let i = 11; i >= 2; i--) assert.equal(h.undo(), i);
  assert.equal(h.undo(), null);
});

test('clear vacía el historial', () => {
  const h = createHistory();
  h.push('a'); h.clear();
  assert.equal(h.canUndo(), false);
});
