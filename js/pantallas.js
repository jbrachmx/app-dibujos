// Pantallas de listas: ¿Quién pinta?, nuevo niño, categorías y dibujos.
import { CATEGORIAS, DIBUJOS, AVATARES, avatarUrl } from './catalogo.js';

export const MANTENER_MS = 1500;   // pulsación larga para borrar un perfil
const MOVIMIENTO = 12;             // px: más que esto es deslizar, no tocar

export const vibrar = () => navigator.vibrate?.(10);

// Toque = bajar y levantar el dedo sobre el mismo elemento sin deslizar.
// (Si la lista se desplaza, el navegador manda pointercancel y no cuenta.)
export function alTocar(raiz, selector, fn) {
  let inicio = null;
  raiz.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(selector);
    inicio = el && raiz.contains(el) ? { el, x: e.clientX, y: e.clientY, id: e.pointerId } : null;
  });
  raiz.addEventListener('pointermove', (e) => {
    if (inicio && e.pointerId === inicio.id &&
        Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > MOVIMIENTO) inicio = null;
  });
  raiz.addEventListener('pointercancel', () => { inicio = null; });
  raiz.addEventListener('pointerup', (e) => {
    const t = inicio;
    inicio = null;
    if (!t || e.pointerId !== t.id || e.target.closest(selector) !== t.el) return;
    vibrar();
    fn(t.el);
  });
}

function el(tag, props = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'data') Object.assign(n.dataset, v);
    else if (k === 'style') for (const [p, val] of Object.entries(v)) n.style.setProperty(p, val);
    else n[k] = v;
  }
  n.append(...hijos);
  return n;
}

const imgAvatar = (nombre) => el('img', { src: avatarUrl(nombre), alt: '', draggable: false });

// ---------- ¿Quién pinta? ----------
// onAbrir(perfil) con un toque; onBorrar(perfil) al mantener presionado.
export function pantallaPerfiles(sec, { onAbrir, onBorrar, onNuevo }) {
  const cont = sec.querySelector('.tarjetas');
  let lista = [];
  let presion = null; // { el, x, y, id, timer }

  const cancelar = () => {
    if (!presion) return;
    clearTimeout(presion.timer);
    presion.el.classList.remove('presionando');
    presion = null;
  };

  cont.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-perfil]');
    cancelar();
    if (!t) return;
    const p = lista.find(x => x.id === t.dataset.perfil);
    presion = { el: t, x: e.clientX, y: e.clientY, id: e.pointerId, disparado: false };
    t.classList.add('presionando');
    presion.timer = setTimeout(() => {
      presion.disparado = true;
      t.classList.remove('presionando');
      navigator.vibrate?.(40);
      onBorrar(p);
    }, MANTENER_MS);
  });
  cont.addEventListener('pointermove', (e) => {
    if (presion && e.pointerId === presion.id &&
        Math.hypot(e.clientX - presion.x, e.clientY - presion.y) > MOVIMIENTO) cancelar();
  });
  cont.addEventListener('pointercancel', cancelar);
  cont.addEventListener('pointerup', (e) => {
    if (!presion || e.pointerId !== presion.id) return;
    const { el: t, disparado } = presion;
    cancelar();
    if (disparado || e.target.closest('[data-perfil]') !== t) return;
    vibrar();
    onAbrir(lista.find(x => x.id === t.dataset.perfil));
  });
  alTocar(cont, '[data-action="nuevo"]', onNuevo);

  return {
    mostrar(perfiles, puedeAgregar) {
      cancelar();
      lista = perfiles;
      cont.replaceChildren(
        ...perfiles.map(p => el('button', { className: 'tarjeta', data: { perfil: p.id }, style: { '--c': p.color } },
          el('span', { className: 'cara' }, imgAvatar(p.avatar)),
          el('span', { className: 'nombre', textContent: p.nombre }))),
      );
      if (puedeAgregar) {
        cont.append(el('button', { className: 'tarjeta agregar', data: { action: 'nuevo' }, ariaLabel: 'agregar niño' },
          el('span', { className: 'cara', innerHTML: '<svg viewBox="0 0 48 48"><path d="M24 10 V38 M10 24 H38" fill="none"/></svg>' })));
      }
    },
  };
}

// ---------- Nuevo niño ----------
export function pantallaNuevo(sec, { onCrear, onCancelar }) {
  const input = sec.querySelector('input[name="nombre"]');
  const rejilla = sec.querySelector('.avatares');
  let elegido = null;
  const elegir = (nombre) => {
    elegido = nombre;
    rejilla.querySelectorAll('[data-avatar]').forEach(b => b.classList.toggle('on', b.dataset.avatar === nombre));
  };
  rejilla.append(...AVATARES.map(a => el('button', { data: { avatar: a }, ariaLabel: a }, imgAvatar(a))));
  alTocar(rejilla, '[data-avatar]', b => elegir(b.dataset.avatar));
  alTocar(sec, '[data-action="cancelar"]', () => onCancelar());
  const crear = () => {
    const nombre = input.value.trim();
    if (!nombre) { sec.classList.remove('falta'); void sec.offsetWidth; sec.classList.add('falta'); input.focus(); return; }
    onCrear({ nombre, avatar: elegido });
  };
  alTocar(sec, '[data-action="crear"]', crear);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });

  return {
    mostrar(perfiles, puedeCancelar) {
      input.value = '';
      sec.classList.remove('falta');
      // Propone el primer animal que nadie usa.
      elegir(AVATARES.find(a => !perfiles.some(p => p.avatar === a)) ?? AVATARES[0]);
      sec.querySelector('[data-action="cancelar"]').hidden = !puedeCancelar;
    },
  };
}

// ---------- Categorías ----------
export function pantallaCategorias(sec, { onElegir, onAtras }) {
  const rejilla = sec.querySelector('.rejilla');
  rejilla.append(...CATEGORIAS.map((c, i) =>
    el('button', { className: 'tarjeta', data: { categoria: c.id }, ariaLabel: c.id, style: { '--c': `var(--pastel-${i % 6})` } },
      el('img', { src: DIBUJOS[c.dibujos[0]].miniatura, alt: '', draggable: false }))));
  alTocar(rejilla, '[data-categoria]', b => onElegir(b.dataset.categoria));
  alTocar(sec, '[data-action="atras"]', () => onAtras());
  return {
    mostrar(perfil) {
      sec.querySelector('[data-action="atras"] img').src = avatarUrl(perfil.avatar);
      sec.style.setProperty('--yo', perfil.color);
    },
  };
}

// ---------- Dibujos de una categoría ----------
// miniatura(perfil, dibujo) -> Promise<Blob|null>: lo coloreado por ese niño.
export function pantallaDibujos(sec, { onElegir, onAtras, miniatura }) {
  const rejilla = sec.querySelector('.rejilla');
  let urls = [];
  alTocar(rejilla, '[data-dibujo]', b => onElegir(b.dataset.dibujo));
  alTocar(sec, '[data-action="atras"]', () => onAtras());
  return {
    async mostrar(perfil, categoria) {
      sec.querySelector('[data-action="atras"] img').src = avatarUrl(perfil.avatar);
      sec.style.setProperty('--yo', perfil.color);
      const ids = CATEGORIAS.find(c => c.id === categoria).dibujos;
      const blobs = await Promise.all(ids.map(id => miniatura(perfil.id, id).catch(() => null)));
      urls.forEach(u => URL.revokeObjectURL(u));
      urls = [];
      rejilla.replaceChildren(...ids.map((id, i) => {
        let src = DIBUJOS[id].miniatura;
        if (blobs[i]) { src = URL.createObjectURL(blobs[i]); urls.push(src); }
        return el('button', { className: 'tarjeta', data: { dibujo: id }, ariaLabel: id },
          el('img', { src, alt: '', draggable: false }));
      }));
    },
  };
}
