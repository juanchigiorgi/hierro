import { E, guardar, hayDemo } from './estado.js';
import { MEDIDAS } from './datos.js';
import { diaSugerido, sesionesOrdenadas, sugerencia, historial, lunesDe, mesDe, finDeMes, sumarMeses, recordatorios, nombreMes, diasEntre } from './calculos.js';
import { $, esc, num, hoy, fechaLarga, leerNumero, acciones, cambios, toast, barra, opciones, NUM, n2t, nav, icono } from './ui.js';
import { empezar } from './entreno.js';
import { perfilCompleto } from './ajustes.js';

let elegido = null;

// Mes que falta cerrar: el actual si es su último día, o el anterior durante los primeros 10 días.
export function cierrePendiente() {
  const h = hoy(), m = mesDe(h), ant = sumarMeses(m, -1);
  const cerrado = x => E.informes.some(i => i.mes === x);
  // Si lo cerraste antes de tiempo, el último día se ofrece de nuevo para completarlo.
  if (h === finDeMes(m) && !E.informes.some(i => i.mes === m && i.creado >= h)) return m;
  if (Number(h.slice(8)) <= 10 && !cerrado(ant) && E.sesiones.some(s => mesDe(s.fecha) === ant)) return ant;
  return null;
}

export function vistaHoy() {
  const h = hoy(), dias = E.rutina.dias, sug = diaSugerido(E);
  const d = dias.find(x => x.id === elegido) ?? sug;
  const semana = sesionesOrdenadas(E).filter(s => s.fecha >= lunesDe(h) && s.fecha <= h);
  const entreno = semana.some(s => s.fecha === h);
  const reg = E.diario.find(x => x.fecha === h) ?? {};
  const cierre = cierrePendiente();
  const faltan = Math.max(0, dias.length - semana.length);
  const datos = E.sesiones.filter(s => !s.demo).length;
  const backupViejo = datos >= 4 && (!E.config.ultimoBackup || diasEntre(E.config.ultimoBackup, h) >= 30);

  return `
  <h1 class="fecha">${fechaLarga(h)}</h1>
  ${hayDemo() ? `<div class="aviso"><div><b>Estás viendo datos de ejemplo</b><span>Borralos antes de cargar lo tuyo.</span></div><button class="btn chico sec" data-a="borrarDemo">Borrar</button></div>` : ''}
  ${perfilCompleto() ? "" : `<div class="aviso"><div><b>Completá tu perfil</b><span>Edad, altura y peso, para la grasa y el informe.</span></div><button class="btn chico sec" data-a="editarPerfil">Completar</button></div>`}
  ${barra([...semana.map(s => ({ texto: s.dia, dia: s.dia, lleno: true })), ...Array.from({ length: faltan }, () => ({ texto: '', dia: 'x' }))], 'semana')}
  <p class="pie-barra">${semana.length} de ${dias.length} sesiones esta semana</p>

  ${E.activa ? `
  <section class="panel toca d${esc(E.activa.dia)}"><h2>Día ${esc(E.activa.dia)} en curso</h2><p class="suave">${esc(E.activa.diaNombre)}</p><p data-descanso></p>
    <button class="btn grande" data-a="irA" data-v="entreno">Seguir entrenamiento</button></section>` : `
  <section class="panel toca d${esc(d.id)}">
    <h2>${entreno && !elegido ? `Hoy ya entrenaste. Después toca el día ${esc(d.id)}` : d === sug ? `Toca el día ${esc(d.id)}` : `Día ${esc(d.id)}`}</h2>
    <p class="suave">${esc(d.nombre)}</p>
    <ul class="lista-ej">${d.items.map(i => {
      const e = E.rutina.ejercicios[i.exId], s = sugerencia(E, i.exId), kg = s?.kg ?? i.kg;
      return `<li><span>${esc(e.nombre)}</span><b class="${s?.tipo === 'subir' ? 'sube' : ''}">${s?.tipo === 'subir' ? icono('subir') : ''}${kg ? `${e.equipo === 'corporal' ? '+' : ''}${num(kg, 2)} kg` : e.equipo === 'corporal' ? 'corporal' : `${i.series}×${i.max}`}</b></li>`;
    }).join('')}</ul>
    <button class="btn grande" data-a="empezar" data-v="${esc(d.id)}">Empezar día ${esc(d.id)}</button>
    <div class="cambiar"><span>Cambiar de día</span>${opciones('Cambiar de día', dias.map(x => [x.id, x.id]), d.id, 'elegirDia')}</div>
  </section>`}

  ${cierre ? `<div class="aviso subir"><div><b>Cerrá ${nombreMes(cierre)}</b><span>Peso, medidas, tres fotos y listo el informe.</span></div><button class="btn chico" data-a="irCierre" data-v="${cierre}">Cerrar mes</button></div>` : ''}
  ${recordatorios(E, h).map(r => `<div class="aviso"><div><b>${r.texto}</b></div><button class="btn chico sec" data-a="irA" data-v="cuerpo">Medirme</button></div>`).join('')}
  ${backupViejo ? `<div class="aviso"><div><b>Hacé un backup</b><span>Tus datos viven solo en este teléfono.</span></div><button class="btn chico sec" data-a="irA" data-v="ajustes">Ir</button></div>` : ''}

  <section class="panel">
    <h2>Registro del día</h2>
    <div class="pregunta"><span>¿Llegaste a los ${num(E.config.proteina, 0)} g de proteína?</span>${opciones('Proteína', [['si', 'Sí'], ['casi', 'Casi'], ['no', 'No']], reg.proteina, 'proteina')}</div>
    <div class="pregunta"><span>¿Pediste delivery?</span>${opciones('Delivery', [['si', 'Sí'], ['no', 'No']], reg.delivery == null ? null : reg.delivery ? 'si' : 'no', 'delivery')}</div>
    <label class="campo"><span>Peso de hoy</span><span class="entrada"><input ${NUM} data-c="pesoDia" value="${n2t(reg.peso)}" placeholder="–"><i>kg</i></span></label>
  </section>`;
}

acciones.elegirDia = d => { elegido = d.v; nav.pintar(); };
acciones.empezar = async d => { await empezar(d.v); elegido = null; };

async function anotar(campo, v) {
  const f = hoy(), prev = E.diario.find(x => x.fecha === f && !x.demo);
  const reg = { ...prev, fecha: f, [campo]: v };
  await guardar('diario', reg);
}
acciones.proteina = async d => { const p = E.diario.find(x => x.fecha === hoy())?.proteina; await anotar('proteina', p === d.v ? null : d.v); nav.pintar(); };
acciones.delivery = async d => { const v = d.v === 'si', p = E.diario.find(x => x.fecha === hoy())?.delivery; await anotar('delivery', p === v ? null : v); nav.pintar(); };
cambios.pesoDia = async (_, el) => {
  const v = leerNumero(el.value), m = MEDIDAS[0];
  if (Number.isNaN(v) || (v != null && (v < m.min || v > m.max))) throw new Error('Revisá el peso: tiene que estar entre 30 y 250 kg.');
  await anotar('peso', v); toast(v == null ? 'Peso borrado' : 'Peso guardado', 'bien');
};
