# Colorín v2 — Diseño

Fecha: 2026-12-09 · Reemplaza la v1 (`2026-12-08-app-dibujos-design.md`) en lo que cambia; lo no mencionado aquí se mantiene.

## Intención

La app de colorear funciona, pero los dibujos se ven básicos y solo hay un juego de dibujos para todos. El papá quiere una versión de más calidad para sus hijas (4 y 6 años) y otros niños: que cada niño tenga sus propios dibujos, dibujos de calidad de libro de colorear, más colores y la hoja de colorear lo más grande posible. Nombre: **Colorín**.

## Objetivos

1. **Perfiles de niños:** la primera pantalla muestra a los niños creados y un botón para agregar otro. Cada niño tiene su propio avance en cada dibujo.
2. **Navegación de un nivel de categorías:** niño → categoría → dibujo → colorear.
3. **30 dibujos de calidad** (imágenes generadas por el papá con IA, ya en `dibujos/fuente/`): 6 categorías × 5.
4. **Borrar todo** en cada dibujo, para dejarlo en blanco.
5. **36 colores:** los 12 actuales × 3 tonos (claro, normal, oscuro).
6. **Hoja de colorear lo más grande posible** en cualquier orientación.
7. **Mejor usabilidad general** e interfaz con más calidad visual.

## No-objetivos

- Botón "guardar copia" (descartado por el papá).
- Zoom con dos dedos (choca con ignorar el segundo dedo/palma; posible v3).
- Cuentas en la nube, sincronizar entre celulares, Play Store.
- Más de 30 dibujos o categorías nuevas en esta versión (la estructura debe permitir agregarlas fácil).

## Anti-objetivos

- Que una niña borre el trabajo propio o de su hermana por accidente (borrar todo, borrar perfil).
- Que una niña vea o modifique los dibujos de otro niño sin querer.
- Texto necesario para que una niña de 4 años use la app (solo el adulto escribe el nombre).
- Perder lo que ya pintaron al salir/cerrar la app (se mantiene la garantía de la v1).
- Que la hoja sea pequeña por culpa de los controles.

## Restricciones

- Misma plataforma: app web instalable (PWA), sin compilar en el celular, funciona sin internet, GitHub Pages en `/app-dibujos/`.
- Celulares Samsung Galaxy S20 o superior; se prueba en S25 Ultra.
- Se mantienen las protecciones de la v1: solo el primer dedo pinta; la cubeta solo actúa con un dedo; guardado inmediato al salir; gesto atrás navega dentro de la app; almacenamiento persistente.

## Enfoques considerados (de dónde salen los dibujos)

1. **Imágenes generadas con IA por el papá, procesadas por nosotros — elegido.** Calidad de libro de colorear; probado: la cubeta funciona en las 30 (cada zona cerrada).
2. Dibujar a mano en código (SVG) — descartado: no alcanza la calidad pedida (se mostraron muestras kawaii).
3. Páginas de colorear de internet — descartado: derechos de autor y estilos que no combinan.

La app sigue siendo la misma PWA de la v1 (única opción sensata: reutiliza lienzo, cubeta, guardado y pruebas).

## Flujo y pantallas

Ningún texto es necesario para las niñas; los nombres de los niños son el único texto y también van acompañados del avatar.

### 1. ¿Quién pinta? (inicio)
```
+--------------------------------------------------+
|                   Colorín  (logo)                |
|   [ 🐱 avatar ]   [ 🦄 avatar ]   [  +  ]          |
|     Sofía           Emma                          |
+--------------------------------------------------+
```
- Tarjeta grande por niño: avatar (cara de un animal recortada de los dibujos), nombre y color de fondo propio.
- **"+"** abre "Nuevo niño": campo de nombre (lo escribe un adulto, máx. 12 caracteres) y una cuadrícula de 8 avatares para tocar. Botones grandes ✓ y ✕.
- **Borrar un perfil:** mantener presionada la tarjeta ~1,5 s (aparece un anillo que se llena); luego confirmación con ✓/✕ grandes y el avatar tachado. Borra el perfil y todos sus dibujos.
- Sin perfiles (primera vez): se muestra directamente "Nuevo niño".

### 2. Categorías
- 6 tarjetas grandes con la portada de la categoría (el dibujo n.º 1 de cada una) y un ícono: perritos, gatitos, unicornios, conejitos, ositos, mar.
- Arriba a la izquierda: botón casa (vuelve a "¿Quién pinta?") con el avatar del niño actual, para que sepa en qué perfil está.

### 3. Dibujos de la categoría
- 5 miniaturas grandes; las ya coloreadas por **ese niño** muestran sus colores.
- Botón atrás (a categorías).

### 4. Colorear
La hoja usa todo el alto (horizontal) o todo el ancho (vertical); los controles van en franjas delgadas.

Horizontal:
```
+----+------------------------------+-----------+
|casa|                              | ● ● ● ●   |  12 colores base
|desh|                              | ● ● ● ●   |
|cray|        HOJA (alto total)     | ● ● ● ●   |
|arco|                              |-----------|
|cubo|                              | ◐ ● ◑     |  3 tonos del color elegido
|borr|                              |  o O ●    |  grosor
|tdo |                              |           |
+----+------------------------------+-----------+
```
Vertical: hoja arriba con ancho total; debajo una fila de herramientas y la paleta (12 base + fila de 3 tonos).

- **Herramientas:** casa (vuelve a la lista de la categoría), deshacer, crayón, arcoíris, cubeta, borrador, **borrar todo**, 3 grosores.
- **Paleta de 36:** 12 colores base siempre visibles; al elegir uno, una fila fija muestra sus 3 tonos (claro / normal / oscuro) y el normal queda seleccionado. Sin ventanas emergentes.
- **Borrar todo:** primer toque → el botón se pone rojo y se mueve ("¿seguro?") durante 3 s; segundo toque dentro de ese tiempo → hoja en blanco. Es deshacible (se guarda en el historial).
- El color o la herramienta elegidos se ven en el botón (por ejemplo, la punta del crayón toma el color elegido).

## Dibujos: preparación de las imágenes

Un script de preparación (se corre en desarrollo, no en el celular) convierte `dibujos/fuente/*.png` en los archivos que usa la app:

1. **Recortar marco y márgenes:** quitar el marco cuadrado si existe y el margen blanco, y centrar el contenido en un cuadrado de 1024×1024 con un margen pequeño parejo.
2. **Limpiar:** pasar a blanco y negro puro (umbral) y cerrar huecos mínimos de 1–2 px en las líneas para que la cubeta no se escape.
3. **Salidas por dibujo:**
   - `dibujos/lineas/<id>.png`: líneas negras sobre fondo transparente, 1024×1024 (capa de encima en la app; también da las "paredes" para la cubeta).
   - `dibujos/miniaturas/<id>.webp`: ~320 px, para la galería.
4. **Catálogo:** `js/catalogo.js` con las categorías (id, ícono, portada) y sus dibujos (id, categoría, archivo).
5. **Verificación automática:** para cada dibujo, comprobar que el área conectada más grande (fondo) no pase de ~60% de la hoja y que haya al menos ~20 zonas pintables (>400 px), para detectar dibujos con fugas o sin zonas.

Avatares: 8 caras recortadas de los dibujos (perrito, gatito, unicornio, conejito, osito, pez, delfín, tortuga), guardadas como imágenes pequeñas.

Ids de dibujos: `<categoría>-<n>` (p. ej. `gatitos-3`), igual que los archivos fuente.

## Datos y guardado

- IndexedDB, base `colorin`:
  - `perfiles`: `{ id, nombre, avatar, color, creado }`.
  - `colores`: clave `<perfilId>/<dibujoId>` → pixeles del dibujo coloreado.
  - `miniaturas`: clave `<perfilId>/<dibujoId>` → miniatura pequeña del dibujo coloreado (para que la galería no lea los dibujos completos).
- Guardado inmediato al salir (como v1). En los guardados normales (500 ms después de pintar), se comprime para ocupar menos.
- Borrar perfil borra todas sus claves en `colores` y `miniaturas`.
- **Datos de la v1:** los dibujos de la v1 se eliminan, así que sus colores no tienen a dónde migrar; se descartan. (Corrige lo dicho en la conversación: "lo ya pintado pasa al primer perfil" no aplica porque esos dibujos ya no existen.)

## Navegación

- Rutas en la URL: `#/` (¿quién pinta?), `#/n/<perfil>` (categorías), `#/n/<perfil>/<categoría>` (dibujos), `#/n/<perfil>/<categoría>/<dibujo>` (colorear).
- El gesto atrás de Android sube un nivel; desde "¿Quién pinta?" sale de la app (normal en Android).
- Abrir la app vuelve a "¿Quién pinta?" (no al último dibujo), para que cada niña elija su perfil.

## Interfaz y calidad visual

- Logo "Colorín" con letras de colores en la pantalla de inicio (único lugar con texto decorativo); nombre de la app en el manifiesto, título e ícono.
- Tipografía redondeada incluida en la app (licencia libre, funciona sin internet).
- Tarjetas redondeadas con sombra suave, colores pastel por perfil y categoría, animación corta al tocar.
- Vibración corta al tocar botones (si el celular la permite).
- Botones de al menos 64 px salvo en pantallas bajas (regla de la v1).

## Calidad: pruebas

Se mantienen las 38 pruebas de la v1 adaptadas, más:
- Crear perfil, elegir avatar, verlo en la portada; borrar perfil con pulsación larga y confirmación (y que un toque corto no borre).
- Dos perfiles pintan el mismo dibujo y cada uno ve solo lo suyo.
- Navegación niño → categoría → dibujo → atrás en cada nivel.
- Borrar todo: un toque no borra; dos toques borran; se puede deshacer.
- Paleta: 12 base + 3 tonos; el tono elegido es el que pinta.
- La hoja ocupa ≥ 95% del alto en horizontal y ≥ 95% del ancho en vertical (S20 y S25 Ultra).
- Script de preparación: los 30 dibujos pasan la verificación de zonas; las 30 líneas y miniaturas existen y están en la lista sin internet.

## Decisiones tomadas por mí (para revisar)

- Avatares recortados de los mismos dibujos (8 opciones) y color de tarjeta automático.
- Borrar perfil con pulsación larga + confirmación; borrar todo con doble toque + deshacible.
- Fila fija de 3 tonos en lugar de una ventana emergente.
- Abrir la app siempre en "¿Quién pinta?".
- Colores de la v1 se descartan (sus dibujos desaparecen).
- Vibración corta al tocar.
- Recorte del marco de las imágenes para agrandar el dibujo.
- Máximo 6 perfiles (caben en una pantalla); al llegar a 6 se oculta el "+".
- En esta versión no se edita un perfil (nombre/avatar); se borra y se crea de nuevo.
- Se permiten nombres repetidos; el avatar los distingue.

## Lo que queda al constructor

- Los 36 valores exactos de color, la tipografía concreta, colores de tarjetas, animaciones.
- El algoritmo exacto de recorte/limpieza y el umbral de cierre de huecos, siempre que pase la verificación.
- Cómo comprimir los guardados normales.
