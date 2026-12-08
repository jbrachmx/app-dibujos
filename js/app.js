import { DIBUJOS, avatarUrl } from './catalogo.js';
import { PALETTE } from './colors.js';
import { createPainter } from './painter.js';
import { parseRuta, hashRuta } from './rutas.js';
import * as S from './storage.js';
import { pantallaPerfiles, pantallaNuevo, pantallaCategorias, pantallaDibujos, alTocar, vibrar } from './pantallas.js';

const $ = (id) => document.getElementById(id);
const secciones = ['perfiles', 'nuevo', 'categorias', 'dibujos', 'paint'].map($);
const paint = $('paint');
const painter = createPainter(paint.querySelector('.sheet'));

function mostrarSeccion(id) {
  for (const s of secciones) s.hidden = s.id !== id;
}

// Sin menús, zoom ni selección al dejar el dedo presionado.
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) {
  document.addEventListener(ev, e => e.preventDefault());
}

// ---------- Navegación ----------
// Las pantallas se muestran de una en una (cola): un doble toque, el gesto
// atrás o eventos repetidos no dejan una pantalla a medias.
let mostrado = null;     // clave de lo que está en pantalla
let cola = Promise.resolve(), enCola = false;
let navegando = false;   // ignora toques de navegación hasta que termine la anterior

const padre = (r) => (
  r.vista === 'colorear' ? { vista: 'dibujos', perfil: r.perfil, categoria: r.categoria }
  : r.vista === 'dibujos' ? { vista: 'categorias', perfil: r.perfil }
  : { vista: 'perfiles' });

// Ejecuta un cambio de pantalla pedido por un toque; los toques que llegan
// mientras tanto se ignoran (así no quedan entradas fantasma en el historial).
function navegar(fn) {
  if (navegando) return;
  navegando = true;
  try { fn(); } catch (e) { navegando = false; throw e; }
}

function ir(ruta) {
  if (hashRuta(ruta) === location.hash) return;
  navegar(() => {
    history.pushState({ desde: location.hash }, '', hashRuta(ruta));
    render();
  });
}

// Sube un nivel. Si llegamos desde ahí, es "atrás" del historial (como el gesto de Android).
function subir() {
  navegar(() => {
    const arriba = hashRuta(padre(parseRuta(location.hash)));
    if (history.state?.desde === arriba) history.back();
    else { history.replaceState(null, '', arriba); render(); }
  });
}

function render() {
  if (!enCola) {
    enCola = true;
    cola = cola.then(() => { enCola = false; return mostrar(); })
      .catch(e => console.error(e))
      .finally(() => { if (!enCola) navegando = false; });
  }
  return cola;
}

async function mostrar() {
  let ruta = parseRuta(location.hash);
  const nuevo = ruta.vista === 'perfiles' && history.state?.nuevo === true;
  if (hashRuta(ruta) + (nuevo ? '+nuevo' : '') === mostrado) return;

  if (abierto && ruta.vista !== 'colorear') {
    mostrado = null;
    await salirDePintar();
  }
  const perfiles = await S.listarPerfiles();
  const perfil = perfiles.find(p => p.id === ruta.perfil);
  if (ruta.vista !== 'perfiles' && !perfil) ruta = { vista: 'perfiles' };
  if (hashRuta(ruta) !== location.hash) history.replaceState(history.state, '', hashRuta(ruta));

  if (ruta.vista === 'perfiles') {
    if (nuevo || perfiles.length === 0) {
      vNuevo.mostrar(perfiles, perfiles.length > 0);
      mostrarSeccion('nuevo');
    } else {
      $('borrar').hidden = true;
      vPerfiles.mostrar(perfiles, perfiles.length < S.MAX_PERFILES);
      mostrarSeccion('perfiles');
    }
  } else if (ruta.vista === 'categorias') {
    vCategorias.mostrar(perfil);
    mostrarSeccion('categorias');
  } else if (ruta.vista === 'dibujos') {
    await vDibujos.mostrar(perfil, ruta.categoria);
    mostrarSeccion('dibujos');
  } else {
    await abrirDibujo(perfil, ruta.dibujo);
  }
  mostrado = hashRuta(ruta) + (nuevo ? '+nuevo' : '');
}

// En Chrome, ir atrás/adelante o cambiar el hash dispara popstate.
window.addEventListener('popstate', render);

// ---------- ¿Quién pinta? y nuevo niño ----------
let porBorrar = null;
const vPerfiles = pantallaPerfiles($('perfiles'), {
  onAbrir: (p) => ir({ vista: 'categorias', perfil: p.id }),
  onNuevo: () => navegar(() => { history.pushState({ nuevo: true }, '', '#/'); render(); }),
  onBorrar: (p) => {
    porBorrar = p;
    const caja = $('borrar');
    caja.querySelector('img').src = avatarUrl(p.avatar);
    caja.style.setProperty('--c', p.color);
    caja.hidden = false;
  },
});
alTocar($('borrar'), '[data-action="no-borrar"]', () => { porBorrar = null; $('borrar').hidden = true; });
alTocar($('borrar'), '[data-action="confirmar-borrar"]', async () => {
  const p = porBorrar;
  porBorrar = null;
  $('borrar').hidden = true;
  if (!p) return;
  await S.borrarPerfil(p.id);
  mostrado = null;
  render();
});

const vNuevo = pantallaNuevo($('nuevo'), {
  onCancelar: () => { if (history.state?.nuevo) navegar(() => history.back()); },
  onCrear: (datos) => navegar(async () => {
    try {
      await S.crearPerfil(datos);
    } catch {
      navegando = false;
      return;
    }
    if (history.state?.nuevo) history.back();
    else { mostrado = null; render(); }
  }),
});

const vCategorias = pantallaCategorias($('categorias'), {
  onElegir: (c) => ir({ vista: 'dibujos', perfil: parseRuta(location.hash).perfil, categoria: c }),
  onAtras: subir,
});

const vDibujos = pantallaDibujos($('dibujos'), {
  onElegir: (d) => ir({ ...parseRuta(location.hash), vista: 'colorear', dibujo: d }),
  onAtras: subir,
  miniatura: S.cargarMiniatura,
});

// ---------- Colorear ----------
let abierto = null;      // { perfil, dibujo } que está en el lienzo
let sucio = false;       // hay trazos sin guardar
let sinEscribir = false; // hay un guardado comprimido que aún no se escribe
let temporizador = null, version = 0, enCurso = Promise.resolve();

painter.onChange(() => {
  sucio = true;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => guardar(true), 500);
});

// Miniatura de 256 px: color + líneas sobre blanco.
function miniatura() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.drawImage(painter.getColorCanvas(), 0, 0, 256, 256);
  ctx.drawImage(painter.getLinesCanvas(), 0, 0, 256, 256);
  return new Promise(res => c.toBlob(res, 'image/png'));
}

// Guarda el color del dibujo abierto. Al salir de la app no se comprime, para
// que quede escrito lo antes posible; si un guardado comprimido sigue en curso,
// se escribe de nuevo sin comprimir y el comprimido se descarta (vigente()).
// Devuelve una promesa que termina cuando todos los guardados en curso terminan.
function guardar(comprimir) {
  clearTimeout(temporizador);
  if (!abierto || !(sucio || (!comprimir && sinEscribir))) return enCurso;
  sucio = false;
  sinEscribir = comprimir;
  const { perfil, dibujo } = abierto;
  const yo = ++version;
  const vigente = () => yo === version;
  const c = painter.getColorCanvas();
  const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height);
  const mini = miniatura();
  const este = (async () => {
    await S.guardarColor(perfil, dibujo, pixels, { comprimir, vigente });
    if (vigente()) sinEscribir = false;
    const png = await mini;
    if (png && vigente()) await S.guardarMiniatura(perfil, dibujo, png);
  })().catch(e => { console.error(e); if (vigente()) { sucio = true; sinEscribir = false; } });
  enCurso = Promise.all([enCurso, este]).then(() => {});
  return enCurso;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardar(false); });
window.addEventListener('pagehide', () => guardar(false));

async function salirDePintar() {
  desarmarBorrar();
  await guardar(true);
  abierto = null;
  sucio = sinEscribir = false;
  delete document.body.dataset.ready;
  await painter.close();
}

async function abrirDibujo(perfil, id) {
  delete document.body.dataset.ready;
  if (abierto) await salirDePintar();
  const guardado = await S.cargarColor(perfil.id, id).catch(() => null);
  await painter.open(DIBUJOS[id], guardado);
  abierto = { perfil: perfil.id, dibujo: id };
  sucio = sinEscribir = false;
  paint.querySelector('[data-action="home"] img').src = avatarUrl(perfil.avatar);
  mostrarSeccion('paint');
  document.body.dataset.ready = id;
}

// ---------- Paleta: 12 colores base y los 3 tonos del elegido ----------
const bases = paint.querySelector('.bases');
const tonos = paint.querySelector('.tonos');
const boton = (attrs, color) => {
  const b = document.createElement('button');
  Object.assign(b.dataset, attrs);
  b.style.setProperty('--c', color);
  b.setAttribute('aria-label', color);
  return b;
};
for (const { base } of PALETTE) bases.append(boton({ base }, base));
for (let i = 0; i < 3; i++) tonos.append(boton({ color: '' }, '#fff'));

function select(groupAttr, value) {
  paint.querySelectorAll(`[data-${groupAttr}]`).forEach(b =>
    b.classList.toggle('on', b.dataset[groupAttr] === String(value)));
}
const syncTool = () => select('tool', painter.tool);

function elegirColor(c) {
  painter.setColor(c);
  select('color', c);
  paint.style.setProperty('--tinta', c);
  syncTool();
}
function elegirBase(base) {
  const { tonos: t } = PALETTE.find(p => p.base === base);
  tonos.querySelectorAll('button').forEach((b, i) => {
    b.dataset.color = t[i];
    b.style.setProperty('--c', t[i]);
    b.setAttribute('aria-label', t[i]);
  });
  select('base', base);
  elegirColor(base);
}

// Borrar todo: el primer toque arma el botón 3 s; el segundo, dentro de ese tiempo, borra.
const ARMADO_MS = 3000;
let desarmar = null;
function borrarTodo(b) {
  if (b.classList.contains('armado')) {
    clearTimeout(desarmar);
    b.classList.remove('armado');
    painter.clearAll();
    return;
  }
  b.classList.add('armado');
  desarmar = setTimeout(() => b.classList.remove('armado'), ARMADO_MS);
}
function desarmarBorrar() {
  clearTimeout(desarmar);
  paint.querySelector('[data-action="borrar-todo"]').classList.remove('armado');
}

// Los botones responden al tocar (pointerdown): más inmediato para niñas pequeñas
// y no depende del "click", que Chrome a veces omite tras un trazo.
paint.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  e.preventDefault();
  vibrar();
  const a = b.dataset.action;
  if (a !== 'borrar-todo') desarmarBorrar();
  if (b.dataset.base) elegirBase(b.dataset.base);
  else if (b.dataset.color) elegirColor(b.dataset.color);
  else if (b.dataset.tool) { painter.setTool(b.dataset.tool); syncTool(); }
  else if (b.dataset.size) { painter.setSize(Number(b.dataset.size)); select('size', b.dataset.size); }
  else if (a === 'undo') painter.undo();
  else if (a === 'borrar-todo') borrarTodo(b);
  else if (a === 'home') subir();
  else if (a === 'restablecer-zoom') painter.resetZoom({ animar: true });
});

// El botón para quitar el zoom solo aparece con zoom.
painter.onZoom(v => { paint.querySelector('[data-action="restablecer-zoom"]').hidden = v.s === 1; });

elegirBase(PALETTE[0].base);
select('size', 1);

// ---------- Inicio ----------
// La app instalada abre en "./": ¿Quién pinta?
if (!location.hash) history.replaceState(null, '', '#/');
render();

// Pide al celular que no borre los dibujos guardados aunque falte espacio.
S.persistir();

// Funciona sin internet una vez abierta.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
