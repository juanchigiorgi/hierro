import { E, eliminar } from './estado.js';
import { MUSCULOS, RANGO_SERIES } from './datos.js';
import { lunesDe, sumarDias, enRango, seriesPorMusculo, planHastaHoy, faltaAltura, racha, proteina, estancados, records, historial, idsEntrenados, nombreDe, serieMedida, serieGrasa, serieRatio, consejoEstancado, textoSeries, sesionesOrdenadas, sin1rm } from './calculos.js';
import { $, esc, num, hoy, fechaMedia, plural, acciones, cambios, toast, abrirHoja, cerrarHoja, confirmar, opciones, nav } from './ui.js';
import { grafico } from './graficos.js';
import { editarSesion } from './entreno.js';
import { avisoAltura } from './ajustes.js';

let semana = 'esta', rango = '90', ejSel = null, cuantas = 6;

export function filaMusculo(m, n, texto) {
  const tope = 24, cls = n < RANGO_SERIES.min ? 'bajo' : n > RANGO_SERIES.max ? 'alto' : 'bien';
  const estado = n < RANGO_SERIES.min ? `faltan ${num(Math.ceil(RANGO_SERIES.min - n), 0)}` : n > RANGO_SERIES.max ? `más de ${RANGO_SERIES.max}` : 'en rango';
  return `<li class="${cls}"><span>${esc(m)}</span><b>${texto ?? num(n)}</b><small>${estado}</small>
    <div class="riel"><i class="zona" style="left:${100 * RANGO_SERIES.min / tope}%;width:${100 * (RANGO_SERIES.max - RANGO_SERIES.min) / tope}%"></i><i class="nivel" style="width:${Math.min(100, 100 * n / tope)}%"></i></div></li>`;
}

// Semana en curso: se compara con lo planificado hasta hoy, no con el objetivo de la semana entera.
function filaEnCurso(m, n, plan) {
  const tope = 24, cls = n < plan ? 'bajo' : n > RANGO_SERIES.max ? 'alto' : n ? 'bien' : '';
  const estado = n < plan ? `faltan ${num(plan - n, 0)}` : n > RANGO_SERIES.max ? `más de ${RANGO_SERIES.max}` : plan ? 'al día' : n ? 'adelantado' : 'aún no toca';
  return `<li class="${cls}"><span>${esc(m)}</span><b>${num(n)}${plan ? ` de ${num(plan)}` : ''}</b><small>${estado}</small>
    <div class="riel"><i class="zona" style="left:0;width:${Math.min(100, 100 * plan / tope)}%"></i><i class="nivel" style="width:${Math.min(100, 100 * n / tope)}%"></i></div></li>`;
}
const textoPlan = dias => dias.length
  ? `La franja marca lo planificado hasta hoy: ${dias.length === 1 ? 'día' : 'días'} ${dias.map(esc).join(', ').replace(/, ([^,]*)$/, ' y $1')}. El día de hoy se suma cuando termina.`
  : 'Esta semana todavía no pasó ningún día de tu rutina.';

export function vistaProgreso() {
  const h = hoy();
  if (!E.sesiones.length && !E.medidas.length && !E.diario.length) return `<h1>Progreso</h1><p class="vacio">Acá vas a ver tus gráficos y récords. Se llenan solos cuando guardes el primer entrenamiento.</p><button class="btn grande" data-a="irA" data-v="hoy">Ir a entrenar</button>`;
  const l = semana === 'esta' ? lunesDe(h) : sumarDias(lunesDe(h), -7), fin = sumarDias(l, 6);
  const porM = seriesPorMusculo(E, l, fin), ses = enRango(E, l, fin).length, plan = planHastaHoy(E, h);
  const pr = proteina(E, sumarDias(h, -29), h), est = estancados(E, h), rec = records(E, h), r = racha(E, h);
  const ids = idsEntrenados(E).sort((a, b) => nombreDe(E, a).localeCompare(nombreDe(E, b), 'es'));
  if (!ids.includes(ejSel)) ejSel = E.rutina.dias.flatMap(d => d.items.map(i => i.exId)).find(x => ids.includes(x)) ?? ids[0];
  // La semana pasada ya terminó: sirve para avisar qué músculo quedó corto.
  const pas = sumarDias(lunesDe(h), -7), pasada = seriesPorMusculo(E, pas, sumarDias(pas, 6));
  const cortos = enRango(E, pas, sumarDias(pas, 6)).length ? MUSCULOS.filter(m => pasada[m] < RANGO_SERIES.min) : [];
  const todas = sesionesOrdenadas(E).reverse();

  return `<h1>Progreso</h1>
  <section class="cifras">
    <div><b>${ses}<small> de ${E.rutina.dias.length}</small></b><span>sesiones ${semana === 'esta' ? 'esta semana' : 'la semana pasada'}</span></div>
    <div><b>${r}</b><span>${r === 1 ? 'semana seguida' : 'semanas seguidas'} con 3 o más</span></div>
    <div><b>${pr.pct == null ? '–' : `${pr.pct}<small> %</small>`}</b><span>${pr.dias ? `proteína: ${pr.si} de ${pr.dias} días anotados` : 'proteína: sin días anotados'}</span></div>
  </section>

  <section class="panel"><div class="tit"><h2>Series por músculo</h2>${opciones('Semana', [['esta', 'Esta'], ['pasada', 'Pasada']], semana, 'semana')}</div>
    <p class="suave">${semana === 'esta' ? textoPlan(plan.dias) : `La franja marca el objetivo de ${RANGO_SERIES.min} a ${RANGO_SERIES.max} por semana.`}</p>
    <ul class="musculos">${MUSCULOS.map(m => semana === 'esta' ? filaEnCurso(m, porM[m], plan.series[m]) : filaMusculo(m, porM[m])).join('')}</ul></section>

  <section class="panel"><h2>Qué mejorar</h2>
    ${est.length || cortos.length ? `<ul class="mejorar">
      ${est.map(x => `<li><b>${esc(x.nombre)}</b> lleva ${x.dias} días sin subir peso ni reps. ${consejoEstancado(x)}</li>`).join('')}
      ${cortos.length ? `<li>La semana pasada quedaron por debajo de ${RANGO_SERIES.min} series: <b>${cortos.map(m => `${m} (${pasada[m]})`).join(', ')}</b>.</li>` : ''}</ul>`
    : '<p class="suave">Nada trabado: ningún ejercicio lleva 3 semanas sin subir.</p>'}</section>

  <div class="tit filtro"><h2>Gráficos</h2>${opciones('Período', [['90', '3 meses'], ['365', '1 año'], ['todo', 'Todo']], rango, 'rango')}</div>
  ${ids.length ? `<section class="panel"><label class="selector"><span>Ejercicio</span><select data-c="ejGrafico">${ids.map(i => `<option value="${esc(i)}" ${i === ejSel ? 'selected' : ''}>${esc(nombreDe(E, i))}</option>`).join('')}</select></label><div class="graf" id="g-ej"></div><p class="suave" id="g-nota"></p></section>` : ''}
  ${[['peso', 'Peso'], ['cintura', 'Cintura'], ['grasa', '% de grasa estimado'], ['ratio', 'Relación hombros/cintura']].map(([k, t]) => `<section class="panel"><h2>${t}</h2><div class="graf" id="g-${k}"></div>${k === 'grasa' ? '<p class="suave">Estimación con 3 a 4 puntos de error. Mirá la tendencia, no el número.</p>' : ''}</section>`).join('')}

  ${rec.length ? `<section class="panel"><h2>Récords personales</h2><ul class="records">${rec.map(x => `<li><span>${esc(x.nombre)}${x.nuevo ? '<em>Nuevo</em>' : ''}<small>${fechaMedia(x.fecha)}</small></span><b>${esc(textoSeries([x.serie], x.equipo))}${sin1rm(x) ? "" : `<small>1RM est. ${num(x.e1rm)} kg</small>`}</b></li>`).join('')}</ul></section>` : ''}

  ${todas.length ? `<section class="panel"><h2>Sesiones</h2><ul class="filas">${todas.slice(0, cuantas).map(s => `<li><button data-a="verSesion" data-v="${esc(s.id)}"><span class="disco d${esc(s.dia)} lleno mini">${esc(s.dia)}</span><span>${fechaMedia(s.fecha)}<small>${plural(s.ejercicios.reduce((a, e) => a + e.series.length, 0), 'serie', 'series')}, ${Math.round((s.fin - s.inicio) / 6e4)} min</small></span></button></li>`).join('')}</ul>
    ${todas.length > cuantas ? '<button class="btn texto" data-a="masSesiones">Ver más sesiones</button>' : ''}</section>` : ''}`;
}

const cortar = s => rango === 'todo' ? s : s.filter(p => p.f >= sumarDias(hoy(), -Number(rango)));
export function despuesProgreso() {
  if (!$('#g-peso')) return;
  pintarEj();
  grafico($('#g-peso'), { titulo: 'Peso', unidad: 'kg', series: [{ nombre: 'Peso', clase: 'c1', puntos: cortar(serieMedida(E, 'peso')) }] });
  grafico($('#g-cintura'), { titulo: 'Cintura', unidad: 'cm', series: [{ nombre: 'Cintura', clase: 'c1', puntos: cortar(serieMedida(E, 'cintura')) }] });
  if (faltaAltura(E)) $('#g-grasa').innerHTML = avisoAltura();
  else grafico($('#g-grasa'), { titulo: 'Porcentaje de grasa estimado', unidad: '%', series: [{ nombre: 'Grasa', clase: 'c1', puntos: cortar(serieGrasa(E)) }] });
  grafico($('#g-ratio'), { titulo: 'Relación hombros/cintura', dec: 2, series: [{ nombre: 'Hombros/cintura', clase: 'c1', puntos: cortar(serieRatio(E)) }] });
}
function pintarEj() {
  const el = $('#g-ej'); if (!el) return;
  const h = historial(E, ejSel), corp = h.at(-1).ej.equipo === 'corporal';
  // Dos sesiones el mismo día: queda la mejor.
  const pts = v => { const m = new Map(); for (const x of h) m.set(x.fecha, Math.max(m.get(x.fecha) ?? 0, v(x))); return cortar([...m].map(([f, v]) => ({ f, v }))); };
  if (corp && h.every(x => !x.kgMax) && h.at(-1).ej.musculo === 'Abdomen') {
    grafico(el, { titulo: 'Reps máximas', unidad: 'reps', dec: 0, series: [{ nombre: 'Reps máximas', clase: 'c1', puntos: pts(x => x.repsMax) }] });
    $('#g-nota').textContent = 'Reps de la mejor serie de cada sesión.';
  } else {
    grafico(el, { titulo: nombreDe(E, ejSel), unidad: 'kg', series: [{ nombre: '1RM estimado', clase: 'c1', puntos: pts(x => x.e1rm) }, { nombre: 'Peso máximo', clase: 'c2', puntos: pts(x => x.cargaMax) }] });
    $('#g-nota').textContent = corp ? 'Incluye tu peso corporal más el lastre.' : '';
  }
}
acciones.semana = d => { semana = d.v; nav.pintar(); };
acciones.rango = d => { rango = d.v; nav.pintar(); };
cambios.ejGrafico = (_, el) => { ejSel = el.value; pintarEj(); };
acciones.masSesiones = () => { cuantas += 20; nav.pintar(); };
acciones.verSesion = d => {
  const s = E.sesiones.find(x => x.id === d.v);
  abrirHoja(`Día ${s.dia}, ${fechaMedia(s.fecha)}`, `${s.nota ? `<p class="cita">${esc(s.nota)}</p>` : ''}
    <ul class="detalle">${s.ejercicios.map(e => `<li><b>${esc(e.nombre)}</b><span>${e.salteado ? 'Salteado' : esc(textoSeries(e.series, e.equipo))}</span></li>`).join('')}</ul>
    <div class="pila"><button class="btn sec" data-a="editarSesion" data-v="${esc(s.id)}">Editar sesión</button><button class="btn texto rojo" data-a="borrarSesion" data-v="${esc(s.id)}">Borrar sesión</button></div>`);
};
acciones.editarSesion = async d => { await editarSesion(d.v); cerrarHoja(); };
acciones.borrarSesion = async d => {
  if (!await confirmar('¿Borrar esta sesión?', 'Se borran sus series y cambian tus gráficos y récords. No se puede deshacer.', 'Borrar sesión')) return;
  await eliminar('sesiones', d.v); toast('Sesión borrada'); nav.pintar();
};
