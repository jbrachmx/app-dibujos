// Carga la capa de líneas de un dibujo (PNG con fondo transparente).
// Lo opaco (alfa > 128) son las "paredes" que detienen la cubeta.
const PARED = 128;

export async function cargarLineas(url, size = 1024) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`no se pudo cargar ${url}`);
  const bmp = await createImageBitmap(await res.blob());
  const lineas = document.createElement('canvas');
  lineas.width = lineas.height = size;
  const ctx = lineas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, size, size);
  bmp.close?.();
  const d = ctx.getImageData(0, 0, size, size).data;
  const paredes = new Uint8Array(size * size);
  for (let i = 0; i < paredes.length; i++) paredes[i] = d[i * 4 + 3] > PARED ? 1 : 0;
  return { lineas, paredes };
}
