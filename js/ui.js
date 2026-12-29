// Piezas compartidas de interfaz.
import { iso, fecha } from './calculos.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (n, d = 1) => n == null || Number.isNaN(n) ? '–' : n.toLocaleString('es-AR', { maximumFractionDigits: d });
export const signo = (n, d = 1) => n == null ? '–' : `${n > 0 ? '+' : ''}${num(n, d)}`;
export const hoy = () => iso();
export const fechaLarga = f => { const t = fecha(f).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
export const fechaMedia = f => fecha(f).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
export const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

// Acepta coma o punto. Devuelve null si está vacío y NaN si no es un número.
export function leerNumero(t) {
  t = String(t).trim().replace(',', '.');
  return t === '' ? null : /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/* ---------- Acciones: data-a en clics, data-c en cambios ---------- */
export const acciones = {};
export const cambios = {};
const correr = async (fn, el) => {
  try { await fn(el.dataset, el); }
  catch (e) { console.error(e); toast(e.name === 'QuotaExceededError' ? 'No queda espacio en el teléfono para guardar.' : e.message || 'Algo falló. Probá de nuevo.', 'mal'); }
};
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]');
  if (el && !el.disabled && acciones[el.dataset.a]) correr(acciones[el.dataset.a], el);
});
document.addEventListener('change', ev => {
  const el = ev.target.closest('[data-c]');
  if (el && cambios[el.dataset.c]) correr(cambios[el.dataset.c], el);
});
// Al tocar un número se selecciona entero, así se pisa directo.
document.addEventListener('focusin', ev => { if (ev.target.matches?.('input[inputmode]')) setTimeout(() => ev.target.select?.(), 0); });

/* ---------- Avisos ---------- */
let tToast;
export function toast(texto, tipo = '') {
  const t = $('#toast');
  if (t.showPopover) { try { t.hidePopover(); } catch {} t.showPopover(); }
  t.textContent = texto; t.className = `visible ${tipo}`;
  clearTimeout(tToast);
  tToast = setTimeout(() => { t.className = ''; }, tipo === 'mal' ? 5000 : 2600);
}

/* ---------- Hoja inferior ---------- */
let alCerrar;
export function abrirHoja(titulo, html, opts = {}) {
  const d = $('#hoja');
  d.innerHTML = `<div class="hoja-cab"><h2 id="hoja-titulo">${esc(titulo)}</h2><button class="redondo" data-a="cerrarHoja" aria-label="Cerrar">${icono('cerrar')}</button></div><div class="hoja-cuerpo">${html}</div>`;
  alCerrar = opts.alCerrar;
  if (!d.open) d.showModal();
  d.querySelector('.hoja-cuerpo').scrollTop = 0;
}
export function cerrarHoja() { const d = $('#hoja'); if (d.open) d.close(); }
acciones.cerrarHoja = cerrarHoja;
export function iniciarHoja() {
  const d = $('#hoja');
  d.addEventListener('close', () => { if (d.open) return; d.innerHTML = ''; const f = alCerrar; alCerrar = null; f?.(); });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
}
export function confirmar(titulo, texto, boton) {
  return new Promise(ok => {
    acciones._confirmar = () => { ok(true); cerrarHoja(); };
    abrirHoja(titulo, `<p>${esc(texto)}</p><div class="pila"><button class="btn peligro" data-a="_confirmar">${esc(boton)}</button><button class="btn sec" data-a="cerrarHoja">Cancelar</button></div>`, { alCerrar: () => ok(false) });
  });
}

/* ---------- Íconos y piezas ---------- */
const TRAZOS = {
  hoy: '<path d="M2 12h20M6 6v12M9 8v8M15 8v8M18 6v12"/>',
  progreso: '<path d="M4 19V5M4 19h16M8 15l4-5 3 3 5-7"/>',
  cuerpo: '<circle cx="12" cy="4.5" r="2"/><path d="M6 9.5c4-1.5 8-1.5 12 0M9 9l1 6-1 6M15 9l-1 6 1 6"/>',
  informes: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  subir: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  bajar: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  lapiz: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  basura: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  camara: '<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
};
export const icono = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

// Barra vista de costado. discos = [{ texto, dia, lleno, actual, accion, aria }]
export function barra(discos, clase = '') {
  return `<div class="barra ${clase}">${discos.map(d => {
    const c = `disco d${esc(d.dia)} ${d.lleno ? 'lleno' : ''} ${d.actual ? 'actual' : ''} ${d.nuevo ? 'nuevo' : ''}`;
    return d.accion
      ? `<button class="${c}" ${d.accion} aria-label="${esc(d.aria)}" ${d.actual ? 'aria-current="true"' : ''}>${esc(d.texto)}</button>`
      : `<span class="${c}">${esc(d.texto)}</span>`;
  }).join('')}</div>`;
}

export function opciones(nombre, lista, valor, accion) {
  return `<div class="opciones" role="group" aria-label="${esc(nombre)}">${lista.map(([v, t]) =>
    `<button data-a="${accion}" data-v="${esc(v)}" aria-pressed="${v === valor}">${esc(t)}</button>`).join('')}</div>`;
}
export function campo(etiqueta, attrs, valor, ayuda = '', unidad = '') {
  return `<label class="campo"><span>${esc(etiqueta)}${ayuda ? `<small>${esc(ayuda)}</small>` : ''}</span><span class="entrada"><input ${attrs} value="${esc(valor ?? '')}">${unidad ? `<i>${unidad}</i>` : ''}</span></label>`;
}
export const NUM = 'type="text" inputmode="decimal" autocomplete="off"';
export const n2t = n => n == null ? '' : String(n).replace('.', ',');

export async function compartirOBajar(archivos, titulo) {
  if (navigator.canShare?.({ files: archivos })) {
    try { await navigator.share({ files: archivos, title: titulo }); return 'compartido'; }
    catch (e) { if (e.name === 'AbortError') return 'cancelado'; if (e.name !== 'NotAllowedError') throw e; }
  }
  for (const f of archivos) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  return 'bajado';
}
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* sigue con el método viejo */ }
  const t = document.createElement('textarea');
  t.value = texto; t.style.cssText = 'position:fixed;top:0;opacity:0';
  ($('#hoja').open ? $('#hoja') : document.body).append(t);
  t.select(); t.setSelectionRange(0, texto.length);
  const ok = document.execCommand('copy'); t.remove();
  return ok;
}

/* ---------- Navegación ---------- */
export const nav = { vista: 'hoy', pintar: () => {}, ir: () => {} };
