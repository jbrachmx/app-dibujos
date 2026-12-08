// Rutas por hash: #/ · #/n/<perfil> · #/n/<perfil>/<categoria> · #/n/<perfil>/<categoria>/<dibujo>
import { CATEGORIAS, DIBUJOS } from './catalogo.js';

const PERFILES = { vista: 'perfiles' };

export function parseRuta(hash) {
  const partes = String(hash ?? '').replace(/^#\/?/, '').split('/').filter(Boolean);
  if (partes[0] !== 'n' || partes.length < 2 || partes.length > 4) return { ...PERFILES };
  let perfil, categoria, dibujo;
  try {
    [perfil, categoria, dibujo] = partes.slice(1).map(decodeURIComponent);
  } catch {
    return { ...PERFILES };
  }
  if (categoria === undefined || !CATEGORIAS.some(c => c.id === categoria)) {
    return { vista: 'categorias', perfil };
  }
  if (dibujo === undefined || DIBUJOS[dibujo]?.categoria !== categoria) {
    return { vista: 'dibujos', perfil, categoria };
  }
  return { vista: 'colorear', perfil, categoria, dibujo };
}

export function hashRuta(ruta) {
  const e = encodeURIComponent;
  switch (ruta?.vista) {
    case 'categorias': return `#/n/${e(ruta.perfil)}`;
    case 'dibujos': return `#/n/${e(ruta.perfil)}/${e(ruta.categoria)}`;
    case 'colorear': return `#/n/${e(ruta.perfil)}/${e(ruta.categoria)}/${e(ruta.dibujo)}`;
    default: return '#/';
  }
}
