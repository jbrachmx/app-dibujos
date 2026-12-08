# Colorín — Zoom con dos dedos (diseño corto)

Fecha: 2026-12-08 · Amplía `2026-12-09-colorin-v2-design.md` (que dejaba el zoom como no-objetivo de la v2).

## Intención
Las partes pequeñas de los dibujos son difíciles de pintar con el dedo. Con dos dedos la niña acerca la imagen, pinta el detalle y vuelve al tamaño normal con un botón.

## Qué se construye
- **El zoom es solo de la imagen.** La hoja (el marco blanco) no cambia de tamaño ni de lugar; la imagen crece dentro de ella y lo que queda fuera del marco no se ve. Botones y paleta no se mueven. (Papá.)
- **Botón "restablecer zoom" dentro de la hoja, en una esquina.** Solo aparece cuando hay zoom; sin zoom desaparece. Al tocarlo la imagen vuelve a 1x. (Papá: opción 2 + desaparece sin zoom.)
- **Gestos:**
  - Un dedo siempre pinta (crayón, arcoíris, borrador, cubeta), con o sin zoom.
  - Dos dedos que se mueven acercan/alejan (pellizco) y desplazan la imagen.
  - Si un dedo ya pintaba cuando llega el segundo, ese trazo se deshace.
  - Dos dedos quietos (palma apoyada) no pintan ni rellenan, como hoy.
  - *(Propuestas mías sin objeción del papá.)*

## Decisiones mías (para revisar)
- **Zoom:** de 1x a 4x. Nunca se aleja a menos de 1x, y la imagen siempre cubre todo el marco (no hay bordes vacíos al desplazar).
- **Grosor:** el del crayón y el borrador se ve igual en pantalla con zoom, así que sobre el dibujo es más fino (radio ÷ zoom). Es lo que ayuda en partes pequeñas.
- **Esquina del botón:** superior izquierda de la hoja, junto a las herramientas.
  - Mide 64 px, es blanco semitransparente con sombra y tiene un ícono de lupa con flecha.
  - Solo responde si el dedo *empieza* sobre él: un trazo que pasa por encima no lo activa, y tocarlo nunca pinta.
- **Al volver a 1x:** animación corta (~200 ms).
- **Al abrir un dibujo:** siempre empieza sin zoom.
- **Al girar el celular:** se conservan el zoom y la parte visible.
- **Deshacer:** no afecta al zoom (el zoom no entra al historial).

## Enfoques considerados (dónde va el botón)
1. Tercera columna de herramientas — no elegida: agrega una columna junto a las herramientas.
2. **Esquina de la hoja, visible solo con zoom — elegida por el papá:** no reacomoda nada; el costo es que tapa una esquina mientras hay zoom.
3. Juntar los 3 grosores en un botón — descartada: complica elegir grosor.

## No-objetivos
Zoom con doble toque, zoom de toda la app, guardar el zoom al salir del dibujo.

## Anti-objetivos
- Que un pellizco deje rayas o rellenos.
- Que la palma vuelva a pintar.
- Que el botón tape la hoja cuando no hay zoom.

## Restricciones
- Se mantienen las protecciones de la v1/v2.
- La hoja conserva ≥ 95% del alto/ancho.
- Funciona en Galaxy S20+ / S25 Ultra.

## Pruebas (que cambian)
- "Dos dedos: solo pinta el primero" pasa a: dos dedos que se mueven hacen zoom y no dejan color.
- Con zoom, un trazo pinta bajo el dedo.
- El botón no existe o está oculto a 1x y visible con zoom; al tocarlo vuelve a 1x y desaparece.
- Una palma quieta no pinta.

## Para el constructor
- Cómo distinguir pellizco de palma (umbral de movimiento).
- El ícono exacto.
- El enfoque técnico: transformar una capa interna de la hoja que contiene ambos lienzos.
