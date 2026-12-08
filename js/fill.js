// Relleno de "cubeta mágica": rellena la región cerrada por las líneas negras.
// color: RGBA del lienzo de color; walls: 1 donde hay línea del dibujo.
const HALO = 2; // px de línea que también se pintan para que no quede borde blanco

export function floodFill(color, walls, width, height, x, y, rgba) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= width || y >= height) return 0;
  const start = y * width + x;
  if (walls[start]) return 0;

  const seen = new Uint8Array(width * height);
  const stack = [start];
  seen[start] = 1;
  const region = [];
  while (stack.length) {
    const i = stack.pop();
    region.push(i);
    const px = i % width, py = (i - px) / width;
    if (px > 0) visit(i - 1);
    if (px < width - 1) visit(i + 1);
    if (py > 0) visit(i - width);
    if (py < height - 1) visit(i + width);
  }
  function visit(j) {
    if (!seen[j] && !walls[j]) { seen[j] = 1; stack.push(j); }
  }

  const [r, g, b, a] = rgba;
  const paint = (i) => { const o = i * 4; color[o] = r; color[o + 1] = g; color[o + 2] = b; color[o + 3] = a; };
  for (const i of region) paint(i);

  // Halo: pinta píxeles de línea cercanos a la región (quedan debajo del contorno).
  const halo = new Uint8Array(width * height);
  for (const i of region) {
    const px = i % width, py = (i - px) / width;
    for (let dy = -HALO; dy <= HALO; dy++) {
      const ny = py + dy;
      if (ny < 0 || ny >= height) continue;
      for (let dx = -HALO; dx <= HALO; dx++) {
        const nx = px + dx;
        if (nx < 0 || nx >= width) continue;
        const j = ny * width + nx;
        if (walls[j] && !halo[j]) { halo[j] = 1; paint(j); }
      }
    }
  }
  return region.length;
}
