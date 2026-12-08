import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRuta, hashRuta } from '../../js/rutas.js';

test('ruta completa de colorear', () => {
  assert.deepEqual(parseRuta('#/n/a1/gatitos/gatitos-3'),
    { vista: 'colorear', perfil: 'a1', categoria: 'gatitos', dibujo: 'gatitos-3' });
});

test('hashes inválidos o viejos llevan a perfiles', () => {
  for (const h of ['#unicornio', '', '#', '#/n', '#/n/', '#/x/y', undefined, '#/n/%E0%A4%A']) {
    assert.deepEqual(parseRuta(h), { vista: 'perfiles' }, String(h));
  }
});

test('hashRuta(parseRuta(h)) === h en las 4 formas', () => {
  for (const h of ['#/', '#/n/a1', '#/n/a1/mar', '#/n/a1/mar/mar-2']) {
    assert.equal(hashRuta(parseRuta(h)), h);
  }
});

test('categoría desconocida lleva a las categorías del perfil', () => {
  assert.deepEqual(parseRuta('#/n/a1/dragones'), { vista: 'categorias', perfil: 'a1' });
  assert.deepEqual(parseRuta('#/n/a1/dragones/mar-1'), { vista: 'categorias', perfil: 'a1' });
});

test('dibujo de otra categoría lleva a los dibujos de la categoría', () => {
  assert.deepEqual(parseRuta('#/n/a1/gatitos/mar-1'),
    { vista: 'dibujos', perfil: 'a1', categoria: 'gatitos' });
});

test('hashRuta codifica el id del perfil', () => {
  assert.equal(hashRuta({ vista: 'categorias', perfil: 'a b' }), '#/n/a%20b');
  assert.deepEqual(parseRuta('#/n/a%20b'), { vista: 'categorias', perfil: 'a b' });
});
