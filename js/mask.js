// Convierte un dibujo SVG en datos de píxeles.
// Los SVG usan relleno blanco para tapar líneas de atrás; aquí se dibujan
// sobre fondo blanco y lo oscuro se considera "línea".
const DARK = 128;

export function loadSvgImage(svg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

async function renderOnWhite(svg, size) {
  const img = await loadSvgImage(svg);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size);
}

const lum = (d, o) => 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];

// 1 donde hay línea (oscuro), 0 donde se puede pintar.
export async function rasterizeWalls(svg, size = 1024) {
  const { data } = await renderOnWhite(svg, size);
  const walls = new Uint8Array(size * size);
  for (let i = 0; i < walls.length; i++) walls[i] = lum(data, i * 4) < DARK ? 1 : 0;
  return walls;
}

// Canvas con solo las líneas negras (lo blanco queda transparente),
// para ponerlo encima del color.
export async function renderLineArt(svg, size = 1024) {
  const img = await renderOnWhite(svg, size);
  const d = img.data;
  for (let o = 0; o < d.length; o += 4) {
    const a = 255 - lum(d, o);
    d[o] = d[o + 1] = d[o + 2] = 20;
    d[o + 3] = a < 12 ? 0 : a;
  }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
}
