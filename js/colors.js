// 12 crayones base: rojo, naranja, amarillo, verde claro, verde, celeste,
// azul, morado, rosa, café, gris, negro. Cada uno con 3 tonos:
// claro (45% blanco), normal (la base) y oscuro (35% negro).
const BASES = [
  '#e53935', '#fb8c00', '#fdd835', '#9ccc65', '#2e9e48', '#4fc3f7',
  '#1e63d6', '#8e44c9', '#f06bb5', '#8d5a3b', '#9e9e9e', '#222222',
];

function mezclar(hex, con, t) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (con - v) * t));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

export const PALETTE = BASES.map(base => ({
  base,
  tonos: [mezclar(base, 255, 0.45), base, mezclar(base, 0, 0.35)],
}));

export function rainbowColor(t) {
  const hue = (((t * 360) % 360) + 360) % 360;
  return `hsl(${hue} 90% 55%)`;
}
