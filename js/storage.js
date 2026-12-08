// Guarda el color de cada dibujo en el celular (IndexedDB).
const DB = 'app-dibujos', STORE = 'colors';
let dbPromise = null;

function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function run(mode, fn) {
  return db().then(d => new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
  }));
}

// `pixels` es un ImageData (o cualquier cosa que acepte createImageBitmap).
export const saveColor = (id, pixels) => run('readwrite', s => s.put(pixels, id)).then(() => {});
export const loadColor = (id) => run('readonly', s => s.get(id)).then(v => v || null);
