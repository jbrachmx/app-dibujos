// Zoom de la imagen dentro de la hoja. Una vista {s, x, y} se aplica como
// transform: translate(x*100%, y*100%) scale(s) con origen arriba a la izquierda;
// x, y son fracciones del lado de la hoja.
export const ZOOM_MAX = 4;
export const VISTA_INICIAL = Object.freeze({ s: 1, x: 0, y: 0 });

const acotar = (v, min, max) => Math.min(max, Math.max(min, v));

// La imagen nunca es más chica que la hoja ni deja bordes vacíos.
export function limitar({ s, x, y }) {
  s = acotar(s, 1, ZOOM_MAX);
  return { s, x: acotar(x, 1 - s, 0) || 0, y: acotar(y, 1 - s, 0) || 0 };
}

// Punto de la hoja (0..1) → punto del dibujo (0..1).
export const aDibujo = (v, p) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });

const dist = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);
const centro = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Dos dedos que empezaron en a0 y ahora están en a1 (puntos de la hoja):
// escala por la razón de distancias y el punto del dibujo bajo el centro sigue al centro.
export function pellizco(v0, a0, a1) {
  const s = acotar(v0.s * dist(a1) / (dist(a0) || 1), 1, ZOOM_MAX);
  const d = aDibujo(v0, centro(a0));
  const c = centro(a1);
  return limitar({ s, x: c.x - d.x * s, y: c.y - d.y * s });
}
