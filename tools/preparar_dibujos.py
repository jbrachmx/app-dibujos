#!/usr/bin/env python3
"""Prepara los dibujos de Colorín a partir de dibujos/fuente/*.png.

Genera (y se versionan en git):
  dibujos/lineas/<id>.png       líneas negras sobre transparente, 1024x1024
  dibujos/miniaturas/<id>.webp  miniatura para las listas
  assets/avatares/<nombre>.webp caras para los perfiles
  js/catalogo.js                categorías y dibujos
  sw-archivos.js                lista de archivos para usar sin internet

Uso: python3 tools/preparar_dibujos.py
Requiere: pip install pillow numpy opencv-python-headless
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FUENTE = os.path.join(RAIZ, 'dibujos', 'fuente')
LADO = 1024
TINTA = (0x2b, 0x21, 0x18)
CATEGORIAS = ['perritos', 'gatitos', 'unicornios', 'conejitos', 'ositos', 'mar']
POR_CATEGORIA = 5
MAX_FONDO = 0.60
MIN_ZONAS = 20

# Caras para los avatares: (dibujo, x0, y0, x1, y1) en coordenadas 1024 del dibujo procesado.
AVATARES = {
    'perrito': ('perritos-1', 300, 230, 720, 650),
    'gatito': ('gatitos-4', 330, 220, 700, 590),
    'unicornio': ('unicornios-1', 270, 190, 620, 540),
    'conejito': ('conejitos-1', 380, 300, 680, 600),
    'osito': ('ositos-3', 270, 440, 600, 770),
    'pez': ('mar-1', 440, 280, 780, 620),
    'delfin': ('mar-2', 480, 280, 860, 660),
    'tortuga': ('mar-3', 170, 230, 560, 620),
}


def _marco(oscuro, eje):
    """Devuelve (inicio, fin) del área dentro de un marco a lo largo de un eje, o None."""
    frac = oscuro.mean(axis=1 - eje)  # fracción oscura de cada fila (eje 0) o columna (eje 1)
    n = len(frac)
    banda = int(n * 0.08)
    ini = [i for i in range(banda) if frac[i] >= 0.8]
    fin = [i for i in range(n - banda, n) if frac[i] >= 0.8]
    if not ini or not fin:
        return None
    a, b = max(ini), min(fin)
    while a + 1 < n and frac[a + 1] >= 0.5:  # línea gruesa
        a += 1
    while b - 1 > 0 and frac[b - 1] >= 0.5:
        b -= 1
    return a + 4, b - 4


def recortar(gris):
    """Quita marco y márgenes; centra el contenido en un cuadrado LADOxLADO."""
    g = gris.copy()
    oscuro = g < 128
    filas, cols = _marco(oscuro, 0), _marco(oscuro, 1)
    if filas and cols:
        g = g[filas[0]:filas[1], cols[0]:cols[1]]
    oscuro = g < 128
    H, W = g.shape
    # Lados donde el dibujo llega al borde de la imagen (o del marco): ahí no se
    # recorta y el margen nuevo prolonga esas líneas (p. ej. el horizonte), para que
    # sigan separando zonas como el cielo y el mar.
    toca = {'arriba': oscuro[:3].any(), 'abajo': oscuro[-3:].any(),
            'izq': oscuro[:, :3].any(), 'der': oscuro[:, -3:].any()}
    ys, xs = np.nonzero(oscuro)
    if len(ys):
        y0 = 0 if toca['arriba'] else ys.min()
        y1 = H if toca['abajo'] else ys.max() + 1
        x0 = 0 if toca['izq'] else xs.min()
        x1 = W if toca['der'] else xs.max() + 1
        g = g[y0:y1, x0:x1]
    h, w = g.shape
    lado = int(max(h, w) * 1.04)
    arriba, izq = (lado - h) // 2, (lado - w) // 2
    lienzo = np.full((lado, lado), 255, np.uint8)
    lienzo[arriba:arriba + h, izq:izq + w] = g
    if toca['arriba']:
        lienzo[:arriba, izq:izq + w] = g[0]
    if toca['abajo']:
        lienzo[arriba + h:, izq:izq + w] = g[-1]
    if toca['izq']:
        lienzo[arriba:arriba + h, :izq] = g[:, :1]
    if toca['der']:
        lienzo[arriba:arriba + h, izq + w:] = g[:, -1:]
    return cv2.resize(lienzo, (LADO, LADO), interpolation=cv2.INTER_AREA)


def limpiar(gris):
    """Paredes (True = línea) con huecos de 1-2 px sellados."""
    paredes = (gris < 128).astype(np.uint8)
    paredes = cv2.morphologyEx(paredes, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    return paredes.astype(bool)


def verificar(paredes, min_zona=400):
    libre = (~paredes).astype(np.uint8)
    n, _, stats, _ = cv2.connectedComponentsWithStats(libre, connectivity=4)
    areas = stats[1:, cv2.CC_STAT_AREA]
    return {
        'fondo': float(areas.max() / paredes.size) if len(areas) else 1.0,
        'zonas': int((areas > min_zona).sum()),
    }


def capa_lineas(gris, paredes):
    alfa = np.maximum(255 - gris, np.where(paredes, 255, 0)).astype(np.uint8)
    alfa[alfa < 12] = 0
    rgba = np.zeros((LADO, LADO, 4), np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = TINTA
    rgba[..., 3] = alfa
    return Image.fromarray(rgba, 'RGBA')


def sobre_blanco(lineas):
    fondo = Image.new('RGBA', lineas.size, (255, 255, 255, 255))
    return Image.alpha_composite(fondo, lineas).convert('RGB')


def main():
    for d in ('dibujos/lineas', 'dibujos/miniaturas', 'assets/avatares'):
        os.makedirs(os.path.join(RAIZ, d), exist_ok=True)
    ids, procesados, fallas = [], {}, []
    for cat in CATEGORIAS:
        for n in range(1, POR_CATEGORIA + 1):
            i = f'{cat}-{n}'
            ids.append(i)
            gris = np.array(Image.open(os.path.join(FUENTE, i + '.png')).convert('L'))
            gris = recortar(gris)
            paredes = limpiar(gris)
            v = verificar(paredes)
            estado = 'ok' if v['fondo'] <= MAX_FONDO and v['zonas'] >= MIN_ZONAS else 'FALLA'
            print(f"{i:14s} fondo={v['fondo']:.2f} zonas={v['zonas']:3d} {estado}")
            if estado != 'ok':
                fallas.append(i)
            lineas = capa_lineas(gris, paredes)
            lineas.save(os.path.join(RAIZ, 'dibujos', 'lineas', i + '.png'), optimize=True)
            sobre_blanco(lineas).resize((320, 320), Image.LANCZOS).save(
                os.path.join(RAIZ, 'dibujos', 'miniaturas', i + '.webp'), quality=85)
            procesados[i] = lineas

    for nombre, (dib, x0, y0, x1, y1) in AVATARES.items():
        cara = sobre_blanco(procesados[dib]).crop((x0, y0, x1, y1)).resize((160, 160), Image.LANCZOS)
        cara.save(os.path.join(RAIZ, 'assets', 'avatares', nombre + '.webp'), quality=90)

    with open(os.path.join(RAIZ, 'js', 'catalogo.js'), 'w', encoding='utf8') as f:
        f.write('// Generado por tools/preparar_dibujos.py. No editar a mano.\n')
        f.write('export const CATEGORIAS = [\n')
        for cat in CATEGORIAS:
            lista = ', '.join(f"'{cat}-{n}'" for n in range(1, POR_CATEGORIA + 1))
            f.write(f"  {{ id: '{cat}', dibujos: [{lista}] }},\n")
        f.write('];\n\nexport const DIBUJOS = Object.fromEntries(CATEGORIAS.flatMap(c => c.dibujos.map(id => [id, {\n')
        f.write("  id, categoria: c.id,\n  lineas: `./dibujos/lineas/${id}.png`,\n  miniatura: `./dibujos/miniaturas/${id}.webp`,\n}])));\n\n")
        f.write('export const AVATARES = [' + ', '.join(f"'{a}'" for a in AVATARES) + '];\n')
        f.write("export const avatarUrl = (nombre) => `./assets/avatares/${nombre}.webp`;\n")

    archivos = [f'./dibujos/lineas/{i}.png' for i in ids] + [f'./dibujos/miniaturas/{i}.webp' for i in ids] + \
               [f'./assets/avatares/{a}.webp' for a in AVATARES] + ['./js/catalogo.js']
    with open(os.path.join(RAIZ, 'sw-archivos.js'), 'w', encoding='utf8') as f:
        f.write('// Generado por tools/preparar_dibujos.py. No editar a mano.\n')
        f.write('self.ARCHIVOS_DIBUJOS = [\n' + ''.join(f"  '{a}',\n" for a in archivos) + '];\n')

    if fallas:
        print('Dibujos que no pasan la verificación:', ', '.join(fallas))
        sys.exit(1)


if __name__ == '__main__':
    main()
