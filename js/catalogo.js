// Generado por tools/preparar_dibujos.py. No editar a mano.
export const CATEGORIAS = [
  { id: 'perritos', dibujos: ['perritos-1', 'perritos-2', 'perritos-3', 'perritos-4', 'perritos-5'] },
  { id: 'gatitos', dibujos: ['gatitos-1', 'gatitos-2', 'gatitos-3', 'gatitos-4', 'gatitos-5'] },
  { id: 'unicornios', dibujos: ['unicornios-1', 'unicornios-2', 'unicornios-3', 'unicornios-4', 'unicornios-5'] },
  { id: 'conejitos', dibujos: ['conejitos-1', 'conejitos-2', 'conejitos-3', 'conejitos-4', 'conejitos-5'] },
  { id: 'ositos', dibujos: ['ositos-1', 'ositos-2', 'ositos-3', 'ositos-4', 'ositos-5'] },
  { id: 'mar', dibujos: ['mar-1', 'mar-2', 'mar-3', 'mar-4', 'mar-5'] },
];

export const DIBUJOS = Object.fromEntries(CATEGORIAS.flatMap(c => c.dibujos.map(id => [id, {
  id, categoria: c.id,
  lineas: `./dibujos/lineas/${id}.png`,
  miniatura: `./dibujos/miniaturas/${id}.webp`,
}])));

export const AVATARES = ['perrito', 'gatito', 'unicornio', 'conejito', 'osito', 'pez', 'delfin', 'tortuga'];
export const avatarUrl = (nombre) => `./assets/avatares/${nombre}.webp`;
