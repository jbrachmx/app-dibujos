// Perfiles y trabajo de cada niño en el celular (IndexedDB 'colorin').
// Claves de 'colores' y 'miniaturas': `<perfilId>/<dibujoId>`.
const DB = 'colorin';
export const MAX_PERFILES = 6;
export const MAX_NOMBRE = 12;
export const COLORES_PERFIL = ['#ffd6e0', '#d6ecff', '#dff5d0', '#fff1c2', '#e8dcff', '#ffe1cc'];

let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        d.createObjectStore('perfiles', { keyPath: 'id' });
        d.createObjectStore('colores');
        d.createObjectStore('miniaturas');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error); };
    });
  }
  return dbPromise;
}

// Corre fn(stores) en una transacción; resuelve con lo que devuelva fn
// (si es un IDBRequest, con su resultado) cuando la transacción termina.
function tx(stores, mode, fn) {
  return db().then(d => new Promise((resolve, reject) => {
    const t = d.transaction(stores, mode);
    let out;
    try {
      out = fn(...stores.map(s => t.objectStore(s)), t);
    } catch (e) {
      t.abort();
      reject(e);
      return;
    }
    t.oncomplete = () => resolve(out instanceof IDBRequest ? out.result : out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('transacción abortada'));
  }));
}

const clave = (perfil, dibujo) => `${perfil}/${dibujo}`;

function nuevoId() {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), b => abc[b % abc.length]).join('');
}

export const listarPerfiles = () =>
  tx(['perfiles'], 'readonly', s => s.getAll())
    .then(l => l.sort((a, b) => a.creado - b.creado));

export function crearPerfil({ nombre, avatar }) {
  nombre = String(nombre ?? '').trim();
  if (!nombre || [...nombre].length > MAX_NOMBRE) return Promise.reject(new Error('nombre inválido'));
  const perfil = { id: nuevoId(), nombre, avatar, color: COLORES_PERFIL[0], creado: Date.now() };
  return tx(['perfiles'], 'readwrite', (s, t) => {
    s.getAll().onsuccess = (e) => {
      const lista = e.target.result;
      if (lista.length >= MAX_PERFILES) { t.abort(); return; }
      perfil.color = COLORES_PERFIL.find(c => !lista.some(p => p.color === c)) ?? COLORES_PERFIL[lista.length % 6];
      perfil.creado = Math.max(perfil.creado, ...lista.map(p => p.creado + 1));
      s.add(perfil);
    };
    return perfil;
  });
}

export function borrarPerfil(id) {
  // '/' (0x2f) y '0' (0x30) son consecutivos: el rango cubre solo `id/...`.
  const rango = IDBKeyRange.bound(`${id}/`, `${id}0`, false, true);
  return tx(['perfiles', 'colores', 'miniaturas'], 'readwrite', (p, c, m) => {
    p.delete(id);
    c.delete(rango);
    m.delete(rango);
  }).then(() => {});
}

// `vigente()` (opcional) se consulta justo antes de escribir: si devuelve false
// es que ya hay un guardado más nuevo y este se descarta.
export async function guardarColor(perfil, dibujo, pixels, { comprimir = false, vigente } = {}) {
  let valor = pixels;
  if (comprimir && typeof CompressionStream === 'function') {
    const gz = await new Response(
      new Blob([pixels.data]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
    valor = { w: pixels.width, h: pixels.height, gz };
  }
  if (vigente && !vigente()) return;
  await tx(['colores'], 'readwrite', s => s.put(valor, clave(perfil, dibujo)));
}

export async function cargarColor(perfil, dibujo) {
  const v = await tx(['colores'], 'readonly', s => s.get(clave(perfil, dibujo)));
  if (!v) return null;
  if (v instanceof ImageData) return v;
  if (v.gz) {
    const buf = await new Response(v.gz.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return new ImageData(new Uint8ClampedArray(buf), v.w, v.h);
  }
  return null;
}

export const guardarMiniatura = (perfil, dibujo, png) =>
  tx(['miniaturas'], 'readwrite', s => s.put(png, clave(perfil, dibujo))).then(() => {});

export const cargarMiniatura = (perfil, dibujo) =>
  tx(['miniaturas'], 'readonly', s => s.get(clave(perfil, dibujo))).then(v => v || null);

// Pide al navegador no borrar los datos si falta espacio.
export const persistir = () => navigator.storage?.persist?.().catch(() => false);
