// Cierre del mes, informe y exportación para Claude.
import { E, guardar, eliminar, fotosDelMes, guardarFoto, borrarFoto, blobDe, achicar, hayDemo } from './estado.js';
import { POSES } from './datos.js';
import { generarInforme, informeMarkdown, filasCuerpo, nombreMes, mesDe, sumarMeses, finDeMes, textoSeries, corta } from './calculos.js';
import { $, esc, num, signo, hoy, plural, acciones, cambios, toast, confirmar, icono, nav, compartirOBajar, copiar } from './ui.js';
import { camposMedidas, leerMedidas } from './cuerpo.js';
import { filaMusculo } from './progreso.js';

let mesSel = null, urls = [], archivos = [], borrador = null;
const limpiarUrls = () => { urls.forEach(URL.revokeObjectURL); urls = []; };
const urlDe = f => { const u = URL.createObjectURL(blobDe(f)); urls.push(u); return u; };
const cap = t => t[0].toUpperCase() + t.slice(1);

export function vistaInformes() {
  const actual = mesDe(hoy()), meses = new Set([actual, ...E.sesiones.map(s => mesDe(s.fecha)), ...E.medidas.map(s => mesDe(s.fecha))]);
  const abiertos = [...meses].filter(m => !E.informes.some(i => i.mes === m)).sort().reverse();
  const hechos = [...E.informes].sort((a, b) => a.mes < b.mes ? 1 : -1);
  return `<h1>Informes</h1>
  ${abiertos.length ? `<section class="panel"><h2>Cerrar un mes</h2><p class="suave">Peso en ayunas, medidas, tres fotos y un puntaje a la comida. Con eso se arma el informe.</p>
    <div class="pila">${abiertos.slice(0, 4).map((m, i) => `<button class="btn ${i ? 'sec' : 'grande'}" data-a="irCierre" data-v="${m}">Cerrar ${nombreMes(m)}</button>`).join('')}</div></section>` : ''}
  <section class="panel"><h2>Historial</h2>${hechos.length ? `<ul class="filas">${hechos.map(i => `<li><button data-a="irInforme" data-v="${i.mes}"><span>${cap(nombreMes(i.mes))}<small>${i.datos.sesiones} de ${i.datos.planificadas} sesiones, ${i.datos.series} series${i.demo ? ', ejemplo' : ''}</small></span></button></li>`).join('')}</ul>` : '<p class="vacio">Cuando cierres tu primer mes, el informe queda guardado acá.</p>'}</section>`;
}
acciones.irCierre = d => { mesSel = d.v; borrador = null; nav.ir('cierre'); };
acciones.irInforme = d => { mesSel = d.v; nav.ir('informe'); };

/* ---------- Cierre ---------- */
const fechaCierre = () => { const f = finDeMes(mesSel); return f < hoy() ? f : hoy(); };
export function vistaCierre() {
  const f = fechaCierre(), med = E.medidas.find(m => m.fecha === f) ?? {}, peso = med.peso ?? E.diario.find(x => x.fecha === f)?.peso;
  const inf = E.informes.find(i => i.mes === mesSel);
  borrador ??= { comida: inf?.comida ?? null };
  return `<header class="cab"><button class="redondo" data-a="irA" data-v="informes" aria-label="Volver">${icono('atras')}</button><h1>Cerrar ${nombreMes(mesSel)}</h1></header>
  <div id="form-cierre">
  <section class="panel"><h2>1. Peso de la mañana</h2><p class="suave">En ayunas, después de ir al baño. Se guarda con fecha ${corta(f)}.</p>${camposMedidas({ peso }).split('</label>')[0]}</label></section>
  <section class="panel"><details ${Object.keys(med).length > 2 ? 'open' : ''}><summary><h2>2. Medidas (opcional)</h2></summary>${camposMedidas(med, true)}</details></section>
  <section class="panel"><h2>3. Fotos</h2><p class="cita">Misma luz, mismo short, misma pose, a la mañana.</p>
    <div class="fotos-carga">${POSES.map(p => `<div><label class="foto" id="foto-${p.id}">${icono('camara')}<span>${p.nombre}</span><input type="file" accept="image/*" data-c="foto" data-pose="${p.id}" aria-label="Foto de ${p.nombre.toLowerCase()}"></label></div>`).join('')}</div></section>
  <section class="panel"><h2>4. ¿Cómo fue la comida del mes?</h2><div class="opciones diez" role="group" aria-label="Puntaje de la comida, del 1 al 10">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-a="comida" data-v="${i + 1}" aria-pressed="${borrador.comida === i + 1}">${i + 1}</button>`).join('')}</div></section>
  <button type="button" class="btn grande" data-a="generar">Generar informe</button></div>`;
}
export async function despuesCierre() {
  limpiarUrls();
  const mes = mesSel, fs = await fotosDelMes(mes);
  if (nav.vista !== 'cierre' || mes !== mesSel) return;
  for (const p of POSES) if (fs[p.id]) mostrarFoto(p.id, urlDe(fs[p.id]));
}
function mostrarFoto(pose, url) {
  const l = $(`#foto-${pose}`); if (!l) return;
  l.querySelector('img')?.remove();
  const img = document.createElement('img'); img.src = url; img.alt = '';
  l.prepend(img); l.classList.add('con');
  if (!l.nextElementSibling) l.insertAdjacentHTML('afterend', `<button type="button" class="btn texto" data-a="quitarFoto" data-v="${pose}">Quitar</button>`);
}
cambios.foto = async (d, el) => {
  const arch = el.files[0]; if (!arch) return;
  const l = $(`#foto-${d.pose}`); l.classList.add('cargando');
  try {
    const b = await achicar(arch);
    await guardarFoto(mesSel, d.pose, b);
    const u = URL.createObjectURL(b); urls.push(u); mostrarFoto(d.pose, u);
  } finally { l.classList.remove('cargando'); el.value = ''; }
};
acciones.quitarFoto = async (d, el) => { await borrarFoto(mesSel, d.v); const l = $(`#foto-${d.v}`); l.querySelector('img')?.remove(); l.classList.remove('con'); el.remove(); };
acciones.comida = (d, el) => { borrador.comida = Number(d.v); el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); };
acciones.generar = async () => {
  const v = leerMedidas($('#form-cierre')), f = fechaCierre();
  if (Object.keys(v).length) await guardar('medidas', { fecha: f, ...v });
  await guardarInforme(borrador.comida);
  borrador = null; toast('Informe listo', 'bien'); nav.ir('informe');
};
async function guardarInforme(comida) {
  const conDemo = hayDemo() && E.sesiones.some(s => s.demo && mesDe(s.fecha) === mesSel);
  await guardar('informes', { mes: mesSel, creado: hoy(), comida, datos: generarInforme(E, mesSel, { hoy: hoy(), comida }), ...(conDemo ? { demo: true } : {}) });
}

/* ---------- Informe ---------- */
export function vistaInforme() {
  const reg = E.informes.find(i => i.mes === mesSel);
  if (!reg) return vistaInformes();
  const i = reg.datos, cuerpo = filasCuerpo(i.cuerpo);
  return `<header class="cab"><button class="redondo" data-a="irA" data-v="informes" aria-label="Volver">${icono('atras')}</button><h1>${cap(nombreMes(mesSel))}</h1></header>
  <div class="pila"><button class="btn grande" data-a="copiarInforme">Copiar informe para Claude</button>
  <button class="btn sec" data-a="compartirFotos" id="b-fotos" disabled>Compartir fotos del mes</button></div>
  <section class="cifras">
    <div><b>${i.sesiones}<small> de ${i.planificadas}</small></b><span>sesiones</span></div>
    <div><b>${i.series}</b><span>series</span></div><div><b>${num(i.horas)}</b><span>horas</span></div>
    <div><b>${i.proteina.pct == null ? '–' : `${i.proteina.pct}<small> %</small>`}</b><span>días con proteína</span></div>
    <div><b>${i.deliveries}</b><span>${i.deliveries === 1 ? 'delivery' : 'deliveries'}</span></div>
    <div><b>${i.comida ?? '–'}${i.comida ? '<small> de 10</small>' : ''}</b><span>comida</span></div>
  </section>
  <section class="panel"><h2>Qué mejorar el mes que viene</h2><ul class="mejorar">${i.mejorar.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
  <section class="panel"><h2>Cuerpo</h2>${cuerpo.length ? `<table class="tabla"><thead><tr><th></th><th>Inicio</th><th>Fin</th><th>Dif.</th></tr></thead><tbody>${cuerpo.map(f => `<tr><th>${f.nombre}</th><td>${f.ini}</td><td>${f.fin}</td><td><b>${f.dif}</b></td></tr>`).join('')}</tbody></table><p class="suave">El % de grasa tiene 3 a 4 puntos de error: importa la tendencia.</p>` : '<p class="vacio">No cargaste medidas este mes.</p>'}</section>
  <section class="panel"><h2>Los que más progresaron</h2>${i.top.length ? `<ol class="top">${i.top.map(e => `<li><span>${esc(e.nombre)}<small>${esc(textoSeries(e.ini.series, e.equipo))}<br>${esc(textoSeries(e.fin.series, e.equipo))}</small></span><b>+${num(e.cambio)} %</b></li>`).join('')}</ol>` : '<p class="vacio">Hacen falta al menos dos sesiones del mismo ejercicio.</p>'}</section>
  <section class="panel"><h2>Estancados</h2>${i.estancados.length ? `<ul class="detalle">${i.estancados.map(e => `<li><b>${esc(e.nombre)}</b><span>${e.dias} días sin subir</span></li>`).join('')}</ul>` : '<p class="suave">Ninguno.</p>'}</section>
  <section class="panel"><h2>Series por semana, promedio</h2><ul class="musculos">${i.musculos.map(m => filaMusculo(m.musculo, m.porSemana)).join('')}</ul></section>
  <section class="panel"><h2>Fotos</h2><div id="comparar"><p class="vacio">Cargando fotos…</p></div></section>
  <section class="panel"><details><summary><h2>Todos los ejercicios</h2></summary><ul class="detalle">${i.ejercicios.map(e => `<li><b>${esc(e.nombre)}</b><span>${esc(textoSeries(e.ini.series, e.equipo))}<br>${esc(textoSeries(e.fin.series, e.equipo))}<br>${e.cambio == null ? 'una sola sesión' : `${signo(e.cambio)} % de 1RM est.`}</span></li>`).join('')}</ul></details></section>
  <div class="pila"><button class="btn sec" data-a="irCierre" data-v="${mesSel}">Editar cierre y fotos</button><button class="btn sec" data-a="recalcular">Recalcular con los datos de hoy</button><button class="btn texto rojo" data-a="borrarInforme">Borrar informe</button></div>`;
}
export async function despuesInforme() {
  if (!$('#comparar')) return;
  limpiarUrls(); archivos = [];
  const mes = mesSel, ant = sumarMeses(mes, -1), [a, b] = [await fotosDelMes(ant), await fotosDelMes(mes)];
  const caja = $('#comparar'); if (!caja || mes !== mesSel || nav.vista !== 'informe') return;
  archivos = POSES.filter(p => b[p.id]).map(p => new File([blobDe(b[p.id])], `${mes}-${p.id}.jpg`, { type: b[p.id].tipo }));
  $('#b-fotos').disabled = !archivos.length;
  const uno = (f, m, p) => `<figure>${f ? `<img src="${urlDe(f)}" alt="${p.nombre}, ${nombreMes(m)}">` : '<div class="sinfoto">Sin foto</div>'}<figcaption>${cap(nombreMes(m).split(' ')[0])}</figcaption></figure>`;
  const con = POSES.filter(p => a[p.id] || b[p.id]);
  caja.innerHTML = con.length ? con.map(p => `<h3>${p.nombre}</h3><div class="par">${uno(a[p.id], ant, p)}${uno(b[p.id], mes, p)}</div>`).join('') : '<p class="vacio">No hay fotos de este mes ni del anterior. Podés sumarlas en "Editar cierre y fotos".</p>';
}
acciones.copiarInforme = async () => {
  const ok = await copiar(informeMarkdown(E.informes.find(i => i.mes === mesSel).datos, E.config));
  toast(ok ? 'Informe copiado. Pegalo en el chat con Claude.' : 'No se pudo copiar. Probá de nuevo.', ok ? 'bien' : 'mal');
};
acciones.compartirFotos = async () => { if (await compartirOBajar(archivos, `Fotos de ${nombreMes(mesSel)}`) === 'bajado') toast(plural(archivos.length, 'foto descargada', 'fotos descargadas'), 'bien'); };
acciones.recalcular = async () => { await guardarInforme(E.informes.find(i => i.mes === mesSel).comida); toast('Informe actualizado', 'bien'); nav.pintar(); };
acciones.borrarInforme = async () => {
  if (!await confirmar('¿Borrar este informe?', 'Tus entrenamientos, medidas y fotos no se tocan. Podés volver a cerrar el mes.', 'Borrar informe')) return;
  await eliminar('informes', mesSel); nav.ir('informes');
};
