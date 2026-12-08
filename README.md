# Dibujos para colorear

Juego para colorear con el dedo, pensado para niñas y niños de 4 a 8 años.
Funciona en celulares Android (Samsung Galaxy S20 o más nuevos) desde Chrome,
se instala en la pantalla de inicio y funciona sin internet.

**Jugar:** https://jbrachmx.github.io/app-dibujos/

## Instalar en el celular

1. Abre el enlace de arriba en **Chrome** del celular.
2. Toca el menú **⋮** (arriba a la derecha) → **Agregar a pantalla de inicio** → **Instalar**.
3. Ábrela desde el ícono del arcoíris. Se abre a pantalla completa y ya funciona sin internet.

Para que no salgan de la app por accidente, puedes usar **Fijar aplicación**
(Ajustes → Seguridad y privacidad → Más ajustes de seguridad → Fijar aplicaciones).

## Cómo se juega

- Elige un dibujo en la galería.
- **Crayón**: pinta con el color elegido. **Arcoíris**: cambia de color mientras pintas.
- **Cubeta**: toca una parte del dibujo y se rellena sola.
- **Borrador** y **deshacer** (flecha). Tres grosores de trazo.
- **Casa**: vuelve a la galería. Todo se guarda solo.

## Publicar (GitHub Pages)

El repositorio debe ser público. En GitHub: **Settings → Pages → Source: Deploy
from a branch → main → /(root) → Save**. En un par de minutos queda en
https://jbrachmx.github.io/app-dibujos/.

Al cambiar archivos, sube el número de `CACHE` en `sw.js` (por ejemplo
`dibujos-v2`) para que los celulares descarguen la versión nueva. La verán la
segunda vez que abran la app.

## Desarrollo

Solo HTML, CSS y JavaScript; no hay que compilar nada.

```bash
python3 -m http.server 8000   # y abre http://localhost:8000
npm test                      # pruebas de la lógica (Node 20+)
npm run e2e                   # pruebas en navegador (requiere Playwright)
node tests/make-icons.cjs     # regenera los íconos desde assets/app-icon.svg
```
