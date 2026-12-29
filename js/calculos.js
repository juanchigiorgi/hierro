// Cuentas puras: no tocan la pantalla ni la base. Se prueban en tests.html.
// E = { config, rutina, sesiones, diario, medidas }
import { MUSCULOS, RANGO_SERIES, MEDIDAS } from './datos.js';

/* ---------- Fechas (siempre locales, como 'AAAA-MM-DD') ---------- */
const p2 = n => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const fecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const sumarDias = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const diasEntre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
export const dow = s => fecha(s).getDay() || 7;
export const lunesDe = s => sumarDias(s, 1 - dow(s));
export const mesDe = s => s.slice(0, 7);
export const sumarMeses = (m, n) => { const [a, b] = m.split('-').map(Number); return iso(new Date(a, b - 1 + n, 1, 12)).slice(0, 7); };
export const finDeMes = m => sumarDias(`${sumarMeses(m, 1)}-01`, -1);
export const edad = (nac, hoy) => Number(hoy.slice(0, 4)) - Number(nac.slice(0, 4)) - (hoy.slice(5) < nac.slice(5) ? 1 : 0);

/* ---------- Fórmulas ---------- */
export const epley = (kg, reps) => reps <= 0 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30);

// Marina de EE. UU., hombres, en cm. Devuelve null si los datos no tienen sentido.
export function grasaMarina(cintura, cuello, altura) {
  if (!cintura || !cuello || !altura || cintura <= cuello) return null;
  const g = 495 / (1.0324 - 0.19077 * Math.log10(cintura - cuello) + 0.15456 * Math.log10(altura)) - 450;
  return g > 1 && g < 70 ? g : null;
}

/* ---------- Cuerpo ---------- */
const ordenar = arr => [...arr].sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);

export function serieMedida(E, campo) {
  const m = new Map();
  if (campo === 'peso') for (const d of E.diario) if (d.peso) m.set(d.fecha, d.peso);
  for (const d of E.medidas) if (d[campo]) m.set(d.fecha, d[campo]);
  return [...m].map(([f, v]) => ({ f, v })).sort((a, b) => a.f < b.f ? -1 : 1);
}

// Combina dos medidas que quizá se tomaron en días distintos (hasta 35 días de diferencia).
function combinar(E, a, b, fn) {
  const sa = serieMedida(E, a), sb = serieMedida(E, b);
  const fechas = [...new Set([...sa, ...sb].map(x => x.f))].sort();
  const vigente = (s, f) => { const x = s.filter(p => p.f <= f).at(-1); return x && diasEntre(x.f, f) <= 35 ? x.v : null; };
  return fechas.map(f => {
    const va = vigente(sa, f), vb = vigente(sb, f);
    return { f, v: va && vb ? fn(va, vb) : null };
  }).filter(p => p.v != null);
}
export const serieGrasa = E => combinar(E, 'cintura', 'cuello', (ci, cu) => grasaMarina(ci, cu, E.config.altura));
// Hay cintura y cuello para calcular la grasa, pero falta la altura del perfil.
export const faltaAltura = E => !E.config.altura && combinar(E, 'cintura', 'cuello', (ci, cu) => ci > cu ? 1 : null).length > 0;
export const serieRatio = E => combinar(E, 'hombros', 'cintura', (h, c) => h / c);

export function pesoActual(E, hasta = '9999') {
  return serieMedida(E, 'peso').filter(p => p.f <= hasta).at(-1)?.v ?? E.config.pesoInicial;
}

export function recordatorios(E, hoy) {
  const r = [];
  const vence = (campos, dias) => {
    const ult = campos.flatMap(c => serieMedida(E, c)).map(p => p.f).sort().at(-1);
    return !ult ? { nunca: true } : diasEntre(ult, hoy) >= dias ? { dias: diasEntre(ult, hoy) } : null;
  };
  const cintura = vence(['cintura'], 14);
  const resto = vence(['cuello', 'hombros', 'pecho', 'brazoR', 'brazoF'], 28);
  if (cintura) r.push({ id: 'cintura', texto: cintura.nunca ? 'Todavía no mediste la cintura' : `Hace ${cintura.dias} días que no medís la cintura` });
  if (resto) r.push({ id: 'resto', texto: resto.nunca ? 'Falta medir cuello, hombros, pecho y brazos' : `Hace ${resto.dias} días que no medís cuello, hombros, pecho y brazos` });
  return r;
}

/* ---------- Entrenamientos ---------- */
export const sesionesOrdenadas = E => [...E.sesiones].sort((a, b) =>
  a.fecha !== b.fecha ? (a.fecha < b.fecha ? -1 : 1) : (a.inicio || 0) - (b.inicio || 0));

export function diaSugerido(E) {
  const { dias } = E.rutina;
  const ult = sesionesOrdenadas(E).at(-1);
  const i = ult ? dias.findIndex(d => d.id === ult.dia) : -1;
  return dias[(i + 1) % dias.length];
}

export const sin1rm = e => e.equipo === 'corporal' && e.musculo === 'Abdomen';

// Una entrada por sesión en la que se hizo el ejercicio, de la más vieja a la más nueva.
export function historial(E, exId, hasta = '9999') {
  const out = [];
  for (const s of sesionesOrdenadas(E)) {
    if (s.fecha > hasta) continue;
    for (const ej of s.ejercicios) {
      if (ej.exId !== exId || ej.salteado || !ej.series.length) continue;
      // En abdominales el 1RM no dice nada: se usa un peso fijo solo para comparar reps y lastre.
      const base = ej.equipo !== 'corporal' ? 0 : sin1rm(ej) ? E.config.pesoInicial : (s.pesoCorporal || E.config.pesoInicial);
      const kgMax = Math.max(...ej.series.map(x => x.kg));
      const enMax = ej.series.filter(x => x.kg === kgMax);
      out.push({
        fecha: s.fecha, sesion: s.id, ej, series: ej.series, kgMax,
        cargaMax: base + kgMax,
        repsMax: Math.max(...ej.series.map(x => x.reps)),
        repsEnMax: Math.max(...enMax.map(x => x.reps)),
        totalEnMax: enMax.reduce((a, x) => a + x.reps, 0),
        e1rm: Math.max(...ej.series.map(x => epley(base + x.kg, x.reps))),
      });
    }
  }
  return out;
}

export function siguientePeso(kg, equipo, config) {
  if (equipo === 'mancuerna') { const p = config.pasoMancuerna; return (Math.floor(kg / p + 1e-9) + 1) * p; }
  return kg + config.pasoBarra;
}

export function sugerencia(E, exId) {
  const h = historial(E, exId).at(-1);
  if (!h) return null;
  const { ej, series, kgMax } = h;
  const completo = series.length >= ej.plan && series.every(s => s.reps >= ej.max);
  if (!completo) return { tipo: 'mantener', kg: kgMax };
  // Si usó pesos distintos, primero emparejar todas las series al más alto.
  const parejo = series.every(s => s.kg === kgMax);
  const equipo = E.rutina.ejercicios[exId]?.equipo ?? ej.equipo;
  return { tipo: 'subir', kg: parejo ? siguientePeso(kgMax, equipo, E.config) : kgMax, desde: kgMax };
}

const musculoDe = (E, ej) => E.rutina.ejercicios[ej.exId]?.musculo ?? ej.musculo;
export const enRango = (E, desde, hasta) => E.sesiones.filter(s => s.fecha >= desde && s.fecha <= hasta);

// Lo que ya tendría que estar hecho esta semana. El día de hoy no cuenta hasta que termina.
export function planHastaHoy(E, hoy) {
  const dias = E.rutina.dias.filter(d => d.dow < dow(hoy)).sort((a, b) => a.dow - b.dow);
  const series = Object.fromEntries(MUSCULOS.map(m => [m, 0]));
  for (const d of dias) for (const i of d.items) series[E.rutina.ejercicios[i.exId].musculo] += i.series;
  return { dias: dias.map(d => d.id), series };
}
export function seriesPorMusculo(E, desde, hasta) {
  const r = Object.fromEntries(MUSCULOS.map(m => [m, 0]));
  for (const s of enRango(E, desde, hasta)) for (const ej of s.ejercicios)
    if (!ej.salteado) r[musculoDe(E, ej)] = (r[musculoDe(E, ej)] || 0) + ej.series.length;
  return r;
}

// Semanas seguidas con 3 sesiones o más. La semana en curso suma si ya llegó, y si no, no corta.
export function racha(E, hoy) {
  const cuenta = {};
  for (const s of E.sesiones) { const l = lunesDe(s.fecha); cuenta[l] = (cuenta[l] || 0) + 1; }
  let l = lunesDe(hoy), n = 0;
  if ((cuenta[l] || 0) >= 3) n++;
  for (l = sumarDias(l, -7); (cuenta[l] || 0) >= 3; l = sumarDias(l, -7)) n++;
  return n;
}

// Fecha de la última vez que subió el peso, o las reps con el mismo peso.
export function ultimaMejora(h) {
  let kg = -Infinity, reps = 0, total = 0, f = null;
  for (const x of h) {
    if (x.kgMax > kg) { kg = x.kgMax; reps = x.repsEnMax; total = x.totalEnMax; f = x.fecha; }
    else if (x.kgMax === kg && (x.repsEnMax > reps || x.totalEnMax > total)) {
      reps = Math.max(reps, x.repsEnMax); total = Math.max(total, x.totalEnMax); f = x.fecha;
    }
  }
  return f;
}

export function idsEntrenados(E) {
  return [...new Set(E.sesiones.flatMap(s => s.ejercicios.filter(e => !e.salteado && e.series.length).map(e => e.exId)))];
}
export function nombreDe(E, exId) {
  return E.rutina.ejercicios[exId]?.nombre
    ?? E.sesiones.flatMap(s => s.ejercicios).find(e => e.exId === exId)?.nombre ?? exId;
}

export function estancados(E, hasta) {
  return idsEntrenados(E).flatMap(exId => {
    const h = historial(E, exId, hasta);
    if (h.length < 3 || diasEntre(h.at(-1).fecha, hasta) >= 21) return [];
    const dias = diasEntre(ultimaMejora(h), hasta);
    return dias >= 21 ? [{ exId, nombre: nombreDe(E, exId), dias, kg: h.at(-1).kgMax, equipo: h.at(-1).ej.equipo }] : [];
  }).sort((a, b) => b.dias - a.dias);
}

export function records(E, hoy) {
  return idsEntrenados(E).map(exId => {
    const h = historial(E, exId);
    const mejor = h.reduce((a, b) => b.e1rm > a.e1rm + 1e-9 ? b : a);
    const serie = mejor.series.reduce((a, b) => epley(b.kg + 1, b.reps) > epley(a.kg + 1, a.reps) ? b : a);
    return {
      exId, nombre: nombreDe(E, exId), fecha: mejor.fecha, e1rm: mejor.e1rm, serie, equipo: mejor.ej.equipo, musculo: mejor.ej.musculo,
      nuevo: mejor !== h[0] && diasEntre(mejor.fecha, hoy) <= 14,
    };
  }).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
}

export function proteina(E, desde, hasta) {
  const d = E.diario.filter(x => x.fecha >= desde && x.fecha <= hasta && x.proteina);
  const n = v => d.filter(x => x.proteina === v).length;
  return { si: n('si'), casi: n('casi'), no: n('no'), dias: d.length, pct: d.length ? Math.round(100 * n('si') / d.length) : null };
}

/* ---------- Informe mensual ---------- */
function extremos(serie, desde, hasta) {
  const dentro = serie.filter(p => p.f >= desde && p.f <= hasta);
  if (!dentro.length) return null;
  // Con una sola medida en el mes, se compara contra la última anterior.
  const ini = dentro.length > 1 ? dentro[0] : serie.filter(p => p.f < desde).at(-1);
  const fin = dentro.at(-1);
  return { ini: ini ?? null, fin, dif: ini ? fin.v - ini.v : null };
}

export function generarInforme(E, mes, { hoy, comida = null }) {
  const desde = `${mes}-01`;
  const hasta = finDeMes(mes) < hoy ? finDeMes(mes) : hoy;
  const primera = sesionesOrdenadas(E)[0]?.fecha;
  const arranque = primera && primera > desde && primera <= hasta ? primera : desde;
  const semanas = Math.max(1, (diasEntre(arranque, hasta) + 1) / 7);
  const ses = enRango(E, desde, hasta);

  let planificadas = 0;
  const dowsPlan = E.rutina.dias.map(d => d.dow);
  for (let f = arranque; f <= hasta; f = sumarDias(f, 1)) planificadas += dowsPlan.filter(d => d === dow(f)).length;

  const totalMusculo = seriesPorMusculo(E, desde, hasta);
  const musculos = MUSCULOS.map(m => ({ musculo: m, total: totalMusculo[m], porSemana: Math.round(10 * totalMusculo[m] / semanas) / 10 }));

  const foto = x => ({ fecha: x.fecha, series: x.series.map(s => ({ kg: s.kg, reps: s.reps })), e1rm: x.e1rm });
  const ejercicios = idsEntrenados(E).flatMap(exId => {
    const h = historial(E, exId, hasta).filter(x => x.fecha >= desde);
    if (!h.length) return [];
    const a = h[0], b = h.at(-1);
    return [{
      exId, nombre: nombreDe(E, exId), musculo: musculoDe(E, b.ej), equipo: b.ej.equipo, veces: h.length,
      ini: foto(a), fin: foto(b), cambio: h.length > 1 && a.e1rm > 0 ? 100 * (b.e1rm / a.e1rm - 1) : null,
    }];
  }).sort((a, b) => MUSCULOS.indexOf(a.musculo) - MUSCULOS.indexOf(b.musculo));

  const dias = E.diario.filter(d => d.fecha >= desde && d.fecha <= hasta);
  const medidas = Object.fromEntries(MEDIDAS.map(m => [m.id, extremos(serieMedida(E, m.id), desde, hasta)]));
  const inf = {
    mes, desde, hasta, comida, semanas,
    sesiones: ses.length, planificadas,
    series: ses.reduce((a, s) => a + s.ejercicios.reduce((b, e) => b + (e.salteado ? 0 : e.series.length), 0), 0),
    horas: ses.reduce((a, s) => a + Math.max(0, (s.fin || 0) - (s.inicio || 0)), 0) / 36e5,
    cuerpo: { ...medidas, grasa: extremos(serieGrasa(E), desde, hasta), ratio: extremos(serieRatio(E), desde, hasta) },
    musculos, ejercicios,
    top: ejercicios.filter(e => e.cambio > 0.05).sort((a, b) => b.cambio - a.cambio).slice(0, 3),
    estancados: estancados(E, hasta),
    proteina: proteina(E, desde, hasta),
    deliveries: dias.filter(d => d.delivery === true).length,
    diasRegistrados: dias.length,
    notas: ses.filter(s => s.nota).map(s => ({ fecha: s.fecha, nota: s.nota })),
  };
  inf.mejorar = queMejorar(inf, E.config);
  return inf;
}

const num = (n, d = 1) => n.toLocaleString('es-AR', { maximumFractionDigits: d });

export function consejoEstancado(x) {
  if (x.equipo === 'corporal') return 'Sumá una rep por serie, agregá lastre o hacé la bajada más lenta.';
  const menos = Math.floor(x.kg * 0.9 / 2.5) * 2.5;
  return menos > 0 ? `Bajá a ${num(menos)} kg una semana y volvé a subir, o cambiá el rango de reps.` : 'Cambiá el rango de reps o hacé la bajada más lenta.';
}

export function queMejorar(inf, config) {
  const r = [], porSemana = inf.sesiones / inf.semanas;
  if (!inf.sesiones) return ['No hay entrenamientos en el mes. Arrancá con 3 sesiones por semana y registralas.'];
  if (porSemana < 3) r.push(`Entrená más seguido: promediaste ${num(porSemana)} sesiones por semana. El piso es 3 y el plan es 4.`);
  else if (inf.sesiones < inf.planificadas * 0.85) r.push(`Te faltaron ${inf.planificadas - inf.sesiones} sesiones del plan. Definí de antemano qué día recuperás si perdés uno.`);
  for (const e of inf.estancados.slice(0, 4)) r.push(`${e.nombre}: ${e.dias} días sin subir. ${consejoEstancado(e)}`);
  const bajos = inf.musculos.filter(m => m.porSemana < RANGO_SERIES.min);
  for (const m of bajos) r.push(`${m.musculo}: ${num(m.porSemana)} series por semana. Sumá ${Math.ceil(RANGO_SERIES.min - m.porSemana)} para llegar a ${RANGO_SERIES.min}.`);
  for (const m of inf.musculos.filter(m => m.porSemana > RANGO_SERIES.max)) r.push(`${m.musculo}: ${num(m.porSemana)} series por semana, más de ${RANGO_SERIES.max}. Podés sacar alguna y recuperar mejor.`);
  if (inf.proteina.pct == null) r.push('Marcá todos los días si llegaste a la proteína: sin ese dato no se puede evaluar.');
  else if (inf.proteina.pct < 80) r.push(`Llegaste a los ${config.proteina} g de proteína el ${inf.proteina.pct} % de los días. Apuntá al 80 %.`);
  if (inf.deliveries / inf.semanas > 2) r.push(`Pediste delivery ${inf.deliveries} veces. Probá con 2 por semana como máximo.`);
  if (inf.comida != null && inf.comida <= 5) r.push(`Le pusiste ${inf.comida} a la comida del mes. Elegí una sola cosa para cambiar, por ejemplo dejar resuelto el almuerzo.`);
  const { peso, cintura, ratio } = inf.cuerpo;
  if (cintura?.dif >= 1) r.push(`La cintura subió ${num(cintura.dif)} cm. Revisá si te estás pasando de las ${num(config.kcal, 0)} kcal.`);
  if (peso?.ini) {
    const sem = Math.max(1, diasEntre(peso.ini.f, peso.fin.f) / 7), ritmo = 100 * peso.dif / peso.ini.v / sem;
    if (ritmo < -0.7) r.push('Estás bajando de peso rápido para una recomposición. Sumá unas 150 a 200 kcal para no perder músculo.');
    if (ritmo > 0.5) r.push('Estás subiendo de peso rápido para una recomposición. Recortá unas 150 a 200 kcal.');
  }
  if (ratio?.dif != null && ratio.dif < 0) r.push('La relación hombros/cintura bajó. Priorizá vuelos laterales y dorsales al principio de la sesión.');
  if (!cintura) r.push('No mediste la cintura en el mes. Medila cada 2 semanas para ver la tendencia.');
  if (!r.length) r.push('Vas muy bien: mantené el plan y seguí sumando reps o peso.');
  return r;
}

/* ---------- Texto e informe para Claude ---------- */
export function textoSeries(series, equipo) {
  const peso = kg => equipo === 'corporal' ? (kg ? `corporal + ${num(kg, 2)} kg` : 'corporal') : `${num(kg, 2)} kg`;
  if (!series.length) return '–';
  if (series.every(s => s.kg === series[0].kg)) return `${peso(series[0].kg)} × ${series.map(s => s.reps).join('/')}`;
  return series.map(s => `${peso(s.kg)} × ${s.reps}`).join(', ');
}

const conSigno = (n, d) => `${n > 0 ? '+' : ''}${num(n, d)}`;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const nombreMes = m => `${MESES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`;
export const corta = f => `${Number(f.slice(8))}/${Number(f.slice(5, 7))}`;

export const FILAS_CUERPO = [
  ['peso', 'Peso', 'kg', 1], ['cintura', 'Cintura', 'cm', 1], ['grasa', 'Grasa estimada', '%', 1], ['ratio', 'Hombros/cintura', '', 2],
  ['cuello', 'Cuello', 'cm', 1], ['hombros', 'Hombros', 'cm', 1], ['pecho', 'Pecho', 'cm', 1],
  ['brazoR', 'Brazo relajado', 'cm', 1], ['brazoF', 'Brazo flexionado', 'cm', 1],
];
export function filasCuerpo(cuerpo) {
  return FILAS_CUERPO.filter(([k]) => cuerpo[k]).map(([k, nombre, u, d]) => {
    const { ini, fin, dif } = cuerpo[k], v = x => `${num(x, d)}${u ? ' ' + u : ''}`;
    return { k, nombre, ini: ini ? v(ini.v) : '–', fin: v(fin.v), dif: dif == null ? '–' : conSigno(dif, d), fIni: ini?.f, fFin: fin.f };
  });
}

const celda = t => String(t).replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');

export function informeMarkdown(inf, config) {
  const L = [];
  const tabla = (cab, filas) => { L.push(`| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...filas.map(f => `| ${f.map(celda).join(' | ')} |`), ''); };
  L.push(`# Informe de gimnasio: ${nombreMes(inf.mes)}`, '');
  L.push(`Período: ${inf.desde} a ${inf.hasta}`, '');
  L.push('## Contexto', '',
    `- ${["Hombre", config.nacimiento && `${edad(config.nacimiento, inf.hasta)} años`, config.altura && `${num(config.altura / 100, 2)} m`].filter(Boolean).join(", ")}`,
    `- Objetivo: ${config.objetivo}`,
    `- Nutrición objetivo: ${num(config.kcal, 0)} kcal y ${num(config.proteina, 0)} g de proteína por día`,
    `- Actividad fuera del gimnasio: ${config.actividad}; ${config.piernas}`,
    `- Punto de partida: ${config.pesoInicial ? `${num(config.pesoInicial)} kg` : "sin cargar"}${config.grasaInicial ? `, grasa estimada a ojo ${config.grasaInicial}` : ""}`, '');
  L.push('## Resumen', '',
    `- Sesiones: ${inf.sesiones} de ${inf.planificadas} planificadas`,
    `- Series totales: ${inf.series}`,
    `- Horas de entrenamiento: ${num(inf.horas)}`,
    `- Proteína cumplida: ${inf.proteina.pct == null ? 'sin datos' : `${inf.proteina.pct} % (${inf.proteina.si} sí, ${inf.proteina.casi} casi, ${inf.proteina.no} no, sobre ${inf.proteina.dias} días registrados)`}`,
    `- Deliveries: ${inf.deliveries}`,
    `- Comida del mes, del 1 al 10: ${inf.comida ?? 'sin puntaje'}`, '');
  L.push('## Cuerpo', '');
  const fc = filasCuerpo(inf.cuerpo);
  if (fc.length) {
    tabla(['Medida', 'Inicio', 'Fin', 'Diferencia'], fc.map(f => [f.nombre, f.fIni ? `${f.ini} (${corta(f.fIni)})` : f.ini, `${f.fin} (${corta(f.fFin)})`, f.dif]));
    L.push('El % de grasa sale de la fórmula de la Marina de EE. UU.: tiene un error de 3 a 4 puntos, importa la tendencia.', '');
  } else L.push('Sin medidas este mes.', '');
  L.push('## Series semanales por músculo (objetivo 12 a 20)', '');
  tabla(['Músculo', 'Promedio por semana', 'Total del mes', 'Estado'], inf.musculos.map(m => [m.musculo, num(m.porSemana), m.total,
    m.porSemana < RANGO_SERIES.min ? 'por debajo' : m.porSemana > RANGO_SERIES.max ? 'por encima' : 'en rango']));
  L.push('## Ejercicios: inicio y fin del mes', '');
  if (inf.ejercicios.length) tabla(['Ejercicio', 'Músculo', 'Veces', 'Inicio (peso × reps)', 'Fin (peso × reps)', '1RM est. inicio', '1RM est. fin', 'Cambio'],
    inf.ejercicios.map(e => [e.nombre, e.musculo, e.veces, textoSeries(e.ini.series, e.equipo), textoSeries(e.fin.series, e.equipo),
      ...(sin1rm(e) ? ['–', '–'] : [`${num(e.ini.e1rm)} kg`, `${num(e.fin.e1rm)} kg`]), e.cambio == null ? '–' : `${conSigno(e.cambio, 1)} %`]));
  else L.push('Sin ejercicios registrados.', '');
  L.push('1RM estimado con Epley. En los ejercicios con peso corporal incluye mi peso.', '');
  const lista = (t, xs, vacio) => L.push(`## ${t}`, '', ...(xs.length ? xs.map(x => `- ${x}`) : [vacio]), '');
  lista('Los que más progresaron', inf.top.map(e => `${e.nombre}: +${num(e.cambio)} %`), 'Ninguno este mes.');
  lista('Estancados (3 semanas o más sin subir peso ni reps)', inf.estancados.map(e => `${e.nombre}: ${e.dias} días`), 'Ninguno.');
  lista('Qué mejorar según las reglas de la app', inf.mejorar, '');
  if (inf.notas.length) lista('Notas de las sesiones', inf.notas.map(n => `${corta(n.fecha)}: ${n.nota.replace(/\s*\n\s*/g, ' ')}`), '');
  return L.join('\n').trim() + '\n';
}
