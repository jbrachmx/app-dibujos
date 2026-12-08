# App de Dibujos para colorear — Diseño

Fecha: 2026-12-08

## Intención

Un juego para colorear para dos niñas de 4 y 6 años. Eligen un dibujo infantil
en blanco y negro y lo pintan con el dedo, como si fuera un crayón. Debe correr
en celulares Samsung Galaxy S20 o superior y probarse en un S25 Ultra.

## Objetivos

- Colorear con el dedo con sensación de crayón, sin tapar nunca las líneas negras.
- Que una niña de 4 años lo use sola: sin texto, solo íconos grandes.
- Dibujos de lo que les gusta: unicornios, gatitos, perritos y otros animales.
- Que se instale en la pantalla de inicio y funcione sin internet.

## No-objetivos (por ahora)

- Publicar en Play Store (se puede después envolviendo la misma app).
- Cuentas, nube o compartir entre dispositivos.
- Dibujo libre en hoja en blanco, stickers o animaciones.

## Anti-objetivos (si pasa esto, falló aunque "funcione")

- Anuncios, compras, enlaces externos o cualquier cosa que saque a la niña de la app.
- Texto que haya que leer para usarla.
- Que un toque accidental borre su trabajo sin poder recuperarlo.
- Que la pantalla haga zoom, se desplace o se salga de la app al pintar.

## Enfoques considerados

1. **App web instalable (HTML5 Canvas + JavaScript)** — **elegido.** Se prueba
   con un enlace, cada cambio llega al instante, se instala en pantalla de
   inicio y funciona sin internet. Se puede envolver como APK en el futuro.
2. App nativa Android (Kotlin + Jetpack Compose) — descartada: cada prueba
   requiere descargar e instalar un APK a mano, sin beneficio visible.
3. Motor de juegos (Flutter / Godot) — descartado: demasiado para un juego de
   colorear.

## Cómo se ve y se usa

**Pantalla 1 — Galería:** cuadrícula de dibujos en miniatura, grandes. Los que
ya tienen color se ven con su color.

```
+------------------------------------------+
|  [unicornio] [gatito]   [perrito]        |
|  [unicornio2][gatito2]  [perrito2]       |
|  [conejo]    [osito]    [pez] [pollito]  |
+------------------------------------------+
```

**Pantalla 2 — Colorear:** el dibujo ocupa casi toda la pantalla; herramientas
en una barra lateral (o inferior en vertical).

```
+------------------------------------+-----+
| [casa]                    [deshacer]| (o) |  <- 12 crayones en círculos
|                                     | (o) |     grandes + 1 arcoíris
|          (dibujo para colorear)     | (o) |
|                                     | ... |
|                                     |-----|
|                                     | [crayón] [cubeta] [borrador]
|                                     | grosor: o O ●   |
+------------------------------------+-----+
```

Herramientas:
- **Crayón** (principal): trazo con textura de crayón, 3 grosores.
- **Crayón arcoíris**: cambia de color mientras pinta (pensado para unicornios).
- **Cubeta mágica**: tocar una zona la rellena de color. Ayuda a la de 4 años.
- **Borrador** y **Deshacer** (varios pasos).
- **Casa**: vuelve a la galería; el dibujo queda guardado.

## Decisiones técnicas

- HTML, CSS y JavaScript sin frameworks ni paso de compilación.
- Dos capas: canvas de color abajo y contorno negro (SVG) encima, para que las
  líneas nunca se tapen.
- Dibujos hechos a mano en SVG, trazo grueso y formas cerradas (necesario para
  la cubeta). 10 dibujos originales, sin personajes de caricaturas existentes.
- Eventos de puntero (Pointer Events) con suavizado del trazo; se bloquea zoom,
  desplazamiento y el gesto de "atrás" dentro del lienzo en lo posible.
- Guardado automático de cada dibujo en el celular (IndexedDB).
- App instalable: manifiesto + service worker para uso sin internet; se abre a
  pantalla completa en horizontal o vertical.
- Pruebas: pruebas automáticas de la lógica (relleno, deshacer, guardado) y
  revisión con navegador emulando un Galaxy.

## Publicación

El repositorio `jbrachmx/app-dibujos` es privado. GitHub Pages en repositorios
privados requiere plan de pago (GitHub Pro). Opciones: hacer el repositorio
público (no contiene nada sensible) o usar GitHub Pro. *(Pendiente de decidir.)*

## Llamadas mías (para revisar)

- Elección de los 10 dibujos y la paleta de 12 colores + arcoíris.
- Cubeta mágica y crayón arcoíris como herramientas extra.
- Sin sonidos en la primera versión.
- Sin botón de "guardar en fotos" en la primera versión.

## Lo que queda al constructor

- Textura exacta del crayón, tamaños de botón, colores de la interfaz.
- Ícono de la app y pantalla de carga.
