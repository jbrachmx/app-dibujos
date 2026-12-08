// Crayones: rojo, naranja, amarillo, verde claro, verde, celeste,
// azul, morado, rosa, café, gris, negro.
export const PALETTE = [
  '#e53935', '#fb8c00', '#fdd835', '#9ccc65', '#2e9e48', '#4fc3f7',
  '#1e63d6', '#8e44c9', '#f06bb5', '#8d5a3b', '#9e9e9e', '#222222',
];

export function rainbowColor(t) {
  const hue = (((t * 360) % 360) + 360) % 360;
  return `hsl(${hue} 90% 55%)`;
}
