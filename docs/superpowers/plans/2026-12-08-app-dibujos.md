# App de Dibujos — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Juego web instalable para colorear con el dedo 10 dibujos de animales, pensado para niñas de 4 y 6 años.

**Architecture:** Página estática sin compilación. Dos pantallas (galería y colorear) en `index.html`. El color se pinta en un `<canvas>` de resolución fija 1024×1024; el contorno SVG va encima con `pointer-events:none`. La lógica pura (relleno, historial, colores) vive en módulos ES sin DOM, probados con `node --test`; el comportamiento en pantalla se prueba con Playwright emulando un Galaxy.

**Tech Stack:** HTML, CSS, JavaScript (módulos ES), Canvas 2D, IndexedDB, Service Worker. Pruebas: `node --test` (Node ≥ 20) y Playwright (preinstalado, `require('playwright')`).

**Spec:** `docs/superpowers/specs/2026-12-08-app-dibujos-design.md`

## Global Constraints

- Cero dependencias de ejecución; sin framework ni bundler. `package.json` solo con scripts.
- Todas las rutas relativas (`./`): la app se sirve desde `https://jbrachmx.github.io/app-dibujos/`.
- Ningún texto visible para usar la app; solo íconos. Sin enlaces externos, sin anuncios.
- Botones táctiles de al menos 64×64 px CSS.
- Lienzo de color interno 1024×1024 para todos los dibujos; `viewBox="0 0 1024 1024"` en todos los SVG.
- 12 colores de crayón + arcoíris; 3 grosores (radio 10, 22, 40 px internos).
- Historial de deshacer: máximo 10 pasos.
- Dibujos originales; ningún personaje de caricaturas existente.

## Review Focus

1. **Varios dedos o la palma en la pantalla** → solo el primer dedo pinta; los demás se ignoran (sin rayas que crucen la pantalla). Prueba en Task 3.
2. **Girar el celular a mitad del dibujo** → el dibujo no se pierde ni se deforma; se reacomoda. Prueba en Task 3.
3. **Cubeta tocando una línea negra** → no pasa nada (sin rellenar toda la hoja). Prueba en Task 1 y Task 3.
4. **Salir de la app (botón inicio, cerrar) justo después de pintar** → al volver, el trazo sigue ahí. Prueba en Task 4.
5. **Deshacer más veces que trazos hechos** → el botón no hace nada y no falla. Prueba en Task 1.

---

### Task 1: Lógica pura (relleno, historial, colores)

**Files:**
- Create: `package.json`, `js/fill.js`, `js/history.js`, `js/colors.js`
- Test: `tests/unit/fill.test.js`, `tests/unit/history.test.js`, `tests/unit/colors.test.js`

**Interfaces:**
- Produces:
  - `floodFill(color: Uint8ClampedArray, walls: Uint8Array, width: number, height: number, x: number, y: number, rgba: [r,g,b,a]) -> number` — rellena la región conectada (4 vecinos) de píxeles con `walls[i]===0` que contiene (x,y), ignorando el color actual; además pinta los píxeles de pared a ≤2 px de la región (evita halo blanco bajo el borde antialias). Devuelve píxeles de región pintados; 0 si (x,y) es pared o está fuera.
  - `createHistory(limit = 10) -> { push(snapshot), undo() -> snapshot|null, canUndo() -> boolean, clear() }` — `undo()` devuelve el snapshot guardado más reciente y lo quita.
  - `PALETTE: string[12]` (hex) y `rainbowColor(t: number) -> string` (`hsl(${(t*360)%360} 90% 55%)`).
  - `package.json`: `{"type":"module","scripts":{"test":"node --test tests/unit/","e2e":"node tests/e2e/run.cjs"}}`

- [ ] **Step 1: Write the failing tests**

```js
// fill.test.js — lienzo 10x10, pared en cuadro de 1..8 (borde), interior 2..7
test('rellena solo el interior cerrado', () => { /* floodFill en (5,5) → píxel (5,5) y (2,2) con rgba; (0,0) intacto */ });
test('tocar una pared no rellena nada', () => { /* floodFill en (1,1) → devuelve 0, color sin cambios */ });
test('fuera del lienzo devuelve 0', () => { /* (-1,3) y (10,3) → 0 */ });
test('pinta pared a ≤2px de la región', () => { /* pared (1,5) recibe rgba; (0,5) fuera queda intacto si no es región */ });
test('ignora el color existente dentro de la región', () => { /* (3,3) previamente rojo → tras rellenar azul queda azul */ });
// history.test.js
test('undo devuelve el último snapshot', ...);
test('undo sin historial devuelve null', ...);          // Review Focus 5
test('respeta el límite de 10', () => { /* push 12; 10 undo no-null; el 11.º null */ });
// colors.test.js
test('PALETTE tiene 12 hex distintos', ...);
test('rainbowColor es cíclico', () => { assert.equal(rainbowColor(0), rainbowColor(1)) });
```

- [ ] **Step 2: Run** `npm test` → Expected: FAIL (módulos no existen).
- [ ] **Step 3: Implement** los tres módulos. `floodFill` con pila de índices (no recursión). Paleta: rojo, naranja, amarillo, verde claro, verde, celeste, azul, morado, rosa, café, gris, negro.
- [ ] **Step 4: Run** `npm test` → Expected: todas PASS.
- [ ] **Step 5: Commit** `feat: lógica de relleno, historial y colores`

### Task 2: Dibujos SVG y máscara de paredes

**Files:**
- Create: `js/drawings.js`, `js/mask.js`, `tests/e2e/run.cjs`, `tests/e2e/harness.html`, `tests/e2e/drawings.test.cjs`

**Interfaces:**
- Consumes: `floodFill` (Task 1).
- Produces:
  - `DRAWINGS: Array<{ id: string, svg: string, testPoint: [x, y] }>` — 10 dibujos en este orden de ids: `unicornio`, `unicornio-estrellas`, `gatito`, `gatito-ovillo`, `perrito`, `perrito-hueso`, `conejo`, `osito`, `pez`, `pollito`. `svg` es el `<svg>` completo, `viewBox="0 0 1024 1024"`, `fill="none" stroke="#000" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"`, formas cerradas. `testPoint` cae dentro del cuerpo principal.
  - `rasterizeWalls(svg: string, size = 1024) -> Promise<Uint8Array>` — dibuja el SVG en un canvas fuera de pantalla; `walls[i]=1` si alpha > 40.
  - `tests/e2e/run.cjs`: levanta `python3 -m http.server` en un puerto libre en la raíz, ejecuta cada `tests/e2e/*.test.cjs` (exportan `async (page, baseUrl)`), con Chromium y `devices['Galaxy S9+']` en horizontal; sale con código ≠0 si alguno falla.

- [ ] **Step 1: Write the failing test** `drawings.test.cjs`: abre `harness.html` (importa `drawings.js`, `mask.js`, `fill.js` y expone `window.check(id)` → píxeles rellenados desde `testPoint`). Para cada dibujo: `filled > 1000` y `filled < 0.6 * 1024*1024` (región cerrada, no se escapa al fondo). También: 10 dibujos, ids únicos.
- [ ] **Step 2: Run** `npm run e2e` → Expected: FAIL.
- [ ] **Step 3: Implement** `drawings.js` (dibujar a mano, trazo grueso, formas simples y cerradas, rasgos grandes para niñas pequeñas) y `mask.js`.
- [ ] **Step 4: Run** `npm run e2e` → PASS. Captura de pantalla de cada dibujo y revisarla a ojo (que se reconozca el animal).
- [ ] **Step 5: Commit** `feat: 10 dibujos originales para colorear`

### Task 3: Pantalla de colorear

**Files:**
- Create: `index.html`, `css/app.css`, `js/app.js`, `js/painter.js`, `js/brush.js`, `assets/icons/*.svg` (íconos de la interfaz)
- Test: `tests/e2e/painter.test.cjs`

**Interfaces:**
- Consumes: Task 1 y Task 2 completos.
- Produces:
  - `drawCrayonSegment(ctx, from: {x,y}, to: {x,y}, color: string, radius: number) -> void` en `brush.js` — trazo base con alpha 0.85 más motas aleatorias pequeñas a lo largo del segmento (textura de crayón).
  - `createPainter(container: HTMLElement) -> { open(drawing), close() -> Promise<void>, getColorCanvas() -> HTMLCanvasElement, setTool('crayon'|'rainbow'|'bucket'|'eraser'), setColor(hex), setSize(0|1|2), undo(), onChange(cb) }` en `painter.js`.
  - `index.html` con `<section id="gallery">` y `<section id="paint">`; `app.js` cambia entre ellas. Botones con `data-action` / `data-color` / `data-size` / `data-tool` (las pruebas los usan como selectores).
  - Viewport `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no`; `touch-action:none` y `overscroll-behavior:none` en `body`; `contextmenu` cancelado.
  - Disposición: horizontal → herramientas a la derecha; vertical → abajo. El lienzo se escala con CSS (`object-fit` equivalente); las coordenadas del puntero se convierten a 1024×1024 con `getBoundingClientRect()`.
  - Borrador: `globalCompositeOperation='destination-out'`.
  - Snapshot al historial (`getImageData`) al iniciar cada trazo y antes de cada relleno.
  - Solo se sigue el `pointerId` del primer `pointerdown`; los demás se ignoran hasta su `pointerup`.

- [ ] **Step 1: Write the failing tests** en `painter.test.cjs`:
  - trazo con el dedo (eventos táctiles en el centro de `unicornio`) → el canvas de color tiene píxeles con alpha>0 en el camino.
  - las líneas siguen negras: tras pintar encima de una línea, el píxel compuesto en pantalla (captura) en esa línea es oscuro (<60 de luminancia).
  - cubeta en `testPoint` → píxel en `testPoint` del color elegido; cubeta sobre una línea → sin cambios (Review Focus 3).
  - deshacer tras un trazo → canvas vacío; deshacer de nuevo → sin error (Review Focus 5).
  - dos dedos a la vez → solo el trazo del primero aparece (Review Focus 1).
  - girar (cambiar viewport a vertical a mitad) → el contenido del canvas se conserva y el siguiente trazo cae donde está el dedo (Review Focus 2).
  - borrador sobre un trazo → alpha 0 ahí.
- [ ] **Step 2: Run** `npm run e2e` → FAIL.
- [ ] **Step 3: Implement** los archivos de arriba.
- [ ] **Step 4: Run** `npm run e2e` y `npm test` → PASS. Captura horizontal y vertical, revisarlas a ojo.
- [ ] **Step 5: Commit** `feat: pantalla de colorear con crayón, arcoíris, cubeta y borrador`

### Task 4: Galería y guardado automático

**Files:**
- Create: `js/storage.js`, `js/gallery.js`
- Modify: `js/app.js`, `index.html`, `css/app.css`
- Test: `tests/e2e/gallery.test.cjs`

**Interfaces:**
- Consumes: `createPainter`, `DRAWINGS`.
- Produces:
  - `saveColor(id: string, png: Blob) -> Promise<void>`, `loadColor(id) -> Promise<Blob|null>` en `storage.js` (IndexedDB `app-dibujos`, store `colors`).
  - `renderGallery(el, onPick(id))` — cuadrícula de miniaturas (color guardado + contorno encima).
  - Guardado: 500 ms después de cada `pointerup` o relleno, en `visibilitychange` a oculto y al pulsar casa (`close()` espera a que se guarde).

- [ ] **Step 1: Write the failing tests:** galería muestra 10 miniaturas; tocar una abre el lienzo; pintar, casa → la miniatura ya no es solo blanca; pintar y recargar inmediatamente tras disparar `visibilitychange` → el trazo sigue (Review Focus 4).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run e2e` → PASS; captura de la galería.
- [ ] **Step 5: Commit** `feat: galería y guardado automático`

### Task 5: Instalable y sin internet, publicación

**Files:**
- Create: `manifest.webmanifest`, `sw.js`, `assets/app-icon.svg`, `assets/icon-192.png`, `assets/icon-512.png`, `README.md`
- Modify: `index.html`, `js/app.js`
- Test: `tests/e2e/offline.test.cjs`

**Interfaces:**
- `manifest`: `name` "Dibujos", `start_url` "./", `scope` "./", `display` "fullscreen", `orientation` "any", `background_color` y `theme_color` claros, íconos 192/512 (PNG generados desde el SVG con Playwright).
- `sw.js`: precache de una lista fija de archivos bajo `CACHE = 'dibujos-v1'`; cache-first; borra caches viejas en `activate`.

- [ ] **Step 1: Write the failing test:** cargar, esperar `navigator.serviceWorker.ready`, `context.setOffline(true)`, recargar → la galería aparece con 10 miniaturas.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**; README en español: cómo hacer público el repo, activar GitHub Pages (rama `main`, carpeta raíz) e instalar en el celular.
- [ ] **Step 4: Run** `npm test && npm run e2e` → PASS.
- [ ] **Step 5: Commit y push a `main`.**
