# Colorín

Juego para colorear con el dedo, pensado para niñas y niños de 4 a 8 años.
Cada niño tiene su perfil y sus propios dibujos. Funciona en celulares Android
(Samsung Galaxy S20 o más nuevos) desde Chrome, se instala en la pantalla de
inicio y funciona sin internet.

**Jugar:** https://jbrachmx.github.io/app-dibujos/

## Instalar en el celular

1. Abre el enlace de arriba en **Chrome** del celular.
2. Toca el menú **⋮** (arriba a la derecha) → **Agregar a pantalla de inicio** → **Instalar**.
3. Ábrela desde el ícono del arcoíris. Se abre a pantalla completa y ya funciona sin internet.

Para que no salgan de la app por accidente, puedes usar **Fijar aplicación**
(Ajustes → Seguridad y privacidad → Más ajustes de seguridad → Fijar aplicaciones).

## Cómo se juega

- **¿Quién pinta?** Al abrir, cada niño toca su tarjeta. Con **+** un adulto
  agrega otro niño (nombre y un animalito); máximo 6.
- Para **borrar un niño** y todos sus dibujos: mantén presionada su tarjeta
  hasta que se llene el anillo rojo y confirma con ✓.
- Elige una **categoría** (perritos, gatitos, unicornios, conejitos, ositos, mar)
  y luego un **dibujo**. Las miniaturas muestran lo que ese niño ya pintó.
- **Crayón**: pinta con el color elegido. **Arcoíris**: cambia de color mientras pintas.
- **Cubeta**: toca una parte del dibujo y se rellena sola.
- **Borrador**, **deshacer** (flecha) y tres grosores.
- **Borrar todo** (hoja con ✕): un toque lo pone rojo; un segundo toque en
  menos de 3 segundos deja la hoja en blanco. Se puede deshacer.
- **Colores**: 12 colores; al elegir uno aparecen sus 3 tonos (claro, normal, oscuro).
- **Zoom**: con dos dedos acerca, aleja y mueve el dibujo para pintar partes
  pequeñas (un dedo siempre pinta). Con zoom aparece un botón con una lupa en la
  esquina de la hoja que lo regresa al tamaño normal.
- El botón con la cara del niño vuelve atrás. Todo se guarda solo.

## Agregar o cambiar dibujos

Los dibujos fuente están en `dibujos/fuente/<categoría>-<n>.png` (blanco y
negro, cuadrados). El script los recorta, limpia y verifica que la cubeta no
se escape, y genera las líneas, miniaturas, avatares, `js/catalogo.js` y
`sw-archivos.js`:

```bash
pip install pillow numpy opencv-python-headless
python3 tools/preparar_dibujos.py
```

Si un dibujo no pasa la verificación (fondo de más del 60% o menos de 20
zonas), el script lo dice y termina con error: revisa que sus líneas estén
cerradas. Las categorías y los recortes de los avatares están al inicio del
script.

## Publicar (GitHub Pages)

El repositorio debe ser público. En GitHub: **Settings → Pages → Source: Deploy
from a branch → main → /(root) → Save**. En un par de minutos queda en
https://jbrachmx.github.io/app-dibujos/.

Al cambiar archivos, sube el número de `CACHE` en `sw.js` (por ejemplo
`colorin-v3`) para que los celulares descarguen la versión nueva. La verán la
segunda vez que abran la app.

## Desarrollo

Solo HTML, CSS y JavaScript; no hay que compilar nada.

```bash
python3 -m http.server 8000                    # y abre http://localhost:8000
npm test                                       # lógica (Node 20+)
npm run e2e                                    # navegador (Playwright); npm run e2e <filtro>
python3 -m unittest tests/tools/test_preparar.py  # script de dibujos
node tests/make-icons.cjs                      # regenera los íconos desde assets/app-icon.svg
```

La tipografía es Nunito (licencia SIL OFL, `assets/fuentes/OFL.txt`).
