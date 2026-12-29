import { E, guardar, eliminar } from './estado.js';
import { MEDIDAS } from './datos.js';
import { avisoAltura } from './ajustes.js';
import { serieMedida, faltaAltura, serieGrasa, serieRatio, recordatorios } from './calculos.js';
import { $, esc, num, signo, hoy, fechaMedia, leerNumero, acciones, cambios, toast, confirmar, campo, NUM, n2t, nav, abrirHoja } from './ui.js';

let fechaSel = null;

export const camposMedidas = (vals = {}, sinPeso = false) => MEDIDAS.filter(m => !sinPeso || m.id !== 'peso').map(m => {
  const ult = serieMedida(E, m.id).at(-1);
  return campo(m.nombre, `${NUM} name="${m.id}" placeholder="${ult ? n2t(ult.v) : '–'}"`, n2t(vals[m.id]), m.ayuda, m.unidad);
}).join('');

// Lee los inputs de un formulario y valida que cada medida sea razonable.
export function leerMedidas(raiz) {
  const r = {};
  for (const m of MEDIDAS) {
    const el = raiz.querySelector(`[name="${m.id}"]`); if (!el) continue;
    const v = leerNumero(el.value);
    if (Number.isNaN(v) || (v != null && (v < m.min || v > m.max))) { el.focus(); throw new Error(`Revisá ${m.nombre.toLowerCase()}: tiene que estar entre ${m.min} y ${m.max} ${m.unidad}.`); }
    if (v != null) r[m.id] = v;
  }
  if (r.cintura && r.cuello && r.cintura <= r.cuello) throw new Error('La cintura tiene que ser mayor que el cuello. Revisá las dos medidas.');
  return r;
}

export function vistaCuerpo() {
  const f = fechaSel ?? hoy(), reg = E.medidas.find(m => m.fecha === f) ?? {};
  const g = serieGrasa(E), r = serieRatio(E), hist = [...E.medidas].sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  const cifra = (s, d, u, t) => { const u1 = s.at(-1); return `<div><b>${u1 ? num(u1.v, d) : '–'}${u1 && u ? `<small> ${u}</small>` : ''}</b><span>${t}${s.length > 1 ? `, ${signo(u1.v - s[0].v, d)} desde el ${fechaMedia(s[0].f)}` : ''}</span></div>`; };
  return `<h1>Cuerpo</h1>
  <section class="cifras dos">${cifra(r, 2, '', 'hombros/cintura')}${cifra(g, 1, '%', 'grasa estimada')}</section>
  ${faltaAltura(E) ? avisoAltura() : ''}
  <p class="suave">${faltaAltura(E) ? '' : g.length ? 'La grasa se calcula con la fórmula de la Marina de EE. UU. Tiene 3 a 4 puntos de error: importa la tendencia, no el número.' : `Cargá cintura y cuello para estimar la grasa.${E.config.grasaInicial ? ` Arrancaste con ${esc(E.config.grasaInicial)} a ojo.` : ""}`} ${r.length ? 'Cuanto más alta la relación hombros/cintura, más marcada la V.' : 'Cargá hombros y cintura para ver el número de tu espalda en V.'}</p>
  ${recordatorios(E, hoy()).map(x => `<div class="aviso"><div><b>${x.texto}</b></div></div>`).join('')}
  <section class="panel" id="form-medidas"><h2>Cargar medidas</h2><p class="suave">Todas son opcionales. En gris ves la última.</p>
    <label class="campo"><span>Fecha</span><span class="entrada"><input type="date" data-c="fechaMedida" value="${f}" max="${hoy()}"></span></label>
    ${camposMedidas(reg)}
    <button class="btn grande" data-a="guardarMedidas">Guardar medidas</button></section>
  ${hist.length ? `<section class="panel"><h2>Historial</h2><ul class="filas">${hist.map(m => `<li><button data-a="verMedida" data-v="${m.fecha}"><span>${fechaMedia(m.fecha)}<small>${MEDIDAS.filter(x => m[x.id]).map(x => `${x.nombre.toLowerCase()} ${num(m[x.id])}`).join(', ')}</small></span></button></li>`).join('')}</ul></section>` : ''}`;
}
cambios.fechaMedida = (_, el) => { fechaSel = el.value && el.value <= hoy() ? el.value : null; nav.pintar(); };
acciones.guardarMedidas = async () => {
  const v = leerMedidas($('#form-medidas'));
  if (!Object.keys(v).length) throw new Error('Cargá al menos una medida.');
  await guardar('medidas', { fecha: fechaSel ?? hoy(), ...v });
  fechaSel = null; toast('Medidas guardadas', 'bien'); nav.pintar(); scrollTo(0, 0);
};
acciones.verMedida = d => {
  const m = E.medidas.find(x => x.fecha === d.v);
  abrirHoja(fechaMedia(m.fecha), `<ul class="detalle">${MEDIDAS.filter(x => m[x.id]).map(x => `<li><b>${x.nombre}</b><span>${num(m[x.id])} ${x.unidad}</span></li>`).join('')}</ul>
  <div class="pila"><button class="btn sec" data-a="editarMedida" data-v="${m.fecha}">Editar</button><button class="btn texto rojo" data-a="borrarMedida" data-v="${m.fecha}">Borrar</button></div>`);
};
acciones.editarMedida = d => { fechaSel = d.v; acciones.cerrarHoja(); nav.pintar(); $('#form-medidas').scrollIntoView(); };
acciones.borrarMedida = async d => { if (await confirmar('¿Borrar estas medidas?', 'No se puede deshacer.', 'Borrar medidas')) { await eliminar('medidas', d.v); toast('Medidas borradas'); nav.pintar(); } };
