import os, re, sys, subprocess, unittest
import numpy as np
import cv2

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(RAIZ, 'tools'))
import preparar_dibujos as pd  # noqa: E402

CATS = ['perritos', 'gatitos', 'unicornios', 'conejitos', 'ositos', 'mar']


def blanco():
    return np.full((1024, 1024), 255, np.uint8)


class TestPreparar(unittest.TestCase):
    def test_recortar_quita_marco(self):
        g = blanco()
        cv2.rectangle(g, (40, 40), (984, 984), 0, 6)
        cv2.circle(g, (512, 512), 150, 0, 8)
        r = pd.recortar(g)
        self.assertEqual(r.shape, (1024, 1024))
        borde = np.concatenate([r[:10].ravel(), r[-10:].ravel(), r[:, :10].ravel(), r[:, -10:].ravel()])
        self.assertTrue((borde >= 128).all(), 'quedó parte del marco en el borde')

    def test_recortar_sin_marco_conserva_contenido(self):
        g = blanco()
        cv2.circle(g, (512, 512), 200, 0, -1)
        r = pd.recortar(g)
        oscuro = (r < 128).sum()
        self.assertGreater(oscuro, 0.9 * (g < 128).sum())

    def test_limpiar_sella_hueco_de_2px(self):
        g = blanco()
        cv2.rectangle(g, (300, 300), (700, 700), 0, 6)
        g[300 - 4:300 + 4, 500:502] = 255  # hueco de 2 px en el lado de arriba
        paredes = pd.limpiar(g)
        self.assertEqual(pd.verificar(paredes, min_zona=400)['zonas'], 2)

    def test_salidas_completas(self):
        subprocess.run([sys.executable, os.path.join(RAIZ, 'tools', 'preparar_dibujos.py')], check=True, cwd=RAIZ)
        ids = [f'{c}-{n}' for c in CATS for n in range(1, 6)]
        for i in ids:
            self.assertTrue(os.path.exists(os.path.join(RAIZ, 'dibujos', 'lineas', i + '.png')), i)
            self.assertTrue(os.path.exists(os.path.join(RAIZ, 'dibujos', 'miniaturas', i + '.webp')), i)
        av = os.listdir(os.path.join(RAIZ, 'assets', 'avatares'))
        self.assertEqual(len([a for a in av if a.endswith('.webp')]), 8)
        cat = open(os.path.join(RAIZ, 'js', 'catalogo.js'), encoding='utf8').read()
        orden = re.findall(r"id: '(\w+)', dibujos", cat)
        self.assertEqual(orden, CATS)
        sw = open(os.path.join(RAIZ, 'sw-archivos.js'), encoding='utf8').read()
        self.assertIn('./dibujos/lineas/mar-5.png', sw)


if __name__ == '__main__':
    unittest.main()
