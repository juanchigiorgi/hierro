// Registro del entrenamiento: pantalla de sesión en curso.
import { E, guardar, guardarActiva } from './estado.js';
import { historial, sugerencia, textoSeries, pesoActual, epley, sin1rm, iso, fecha } from './calculos.js';
import { $, esc, num, hoy, reloj, plural, leerNumero, acciones, cambios, toast, abrirHoja, cerrarHoja, confirmar, icono, barra, NUM, n2t, nav, fechaMedia } from './ui.js';

const diaDe = id => E.rutina.dias.find(d => d.id === id);
export const descansoDe = tipo => tipo === 'compuesto' ? E.config.descansoCompuesto : E.config.descansoAislado;

function armarEjercicio(item) {
  const e = E.rutina.ejercicios[item.exId];
  const prev = historial(E, item.exId).at(-1);
  const series = Array.from({ length: item.series }, (_, i) => {
    const p = prev?.series[i] ?? prev?.series.at(-1);
    return { kg: p?.kg ?? item.kg ?? (e.equipo === 'corporal' ? 0 : null), reps: p?.reps ?? item.min, rir: null, ok: false };
  });
  return { exId: e.id, nombre: e.nombre, musculo: e.musculo, equipo: e.equipo, tipo: e.tipo, min: item.min, max: item.max, plan: item.series, salteado: false, series };
}

export async function empezar(diaId) {
  const d = diaDe(diaId);
  if (!d.items.length) throw new Error('Ese día no tiene ejercicios. Agregalos en Ajustes.');
  E.activa = { id: `s-${Date.now()}`, dia: d.id, diaNombre: d.nombre, fecha: hoy(), inicio: Date.now(), pos: 0, sel: 0, nota: '', timer: null, ejercicios: d.items.map(armarEjercicio) };
  await guardarActiva();
  nav.ir('entreno');
}
export async function editarSesion(id) {
  if (E.activa) throw new Error('Primero terminá o descartá el entrenamiento en curso.');
  const s = structuredClone(E.sesiones.find(x => x.id === id));
  for (const e of s.ejercicios) {
    e.series = e.series.map(x => ({ ...x, ok: true }));
    if (!e.series.length) e.series = Array.from({ length: e.plan }, () => ({ kg: e.equipo === 'corporal' ? 0 : null, reps: e.min, rir: null, ok: false }));
  }
  E.activa = { ...s, pos: 0, sel: 0, timer: null, editando: true };
  await guardarActiva();
  nav.ir('entreno');
}

const hechas = e => e.series.filter(s => s.ok).length;
const completo = e => e.salteado || (e.series.length > 0 && e.series.every(s => s.ok));
const pendiente = e => { const i = e.series.findIndex(s => !s.ok); return i < 0 ? e.series.length - 1 : i; };
const guardarYPintar = async () => { await guardarActiva(); nav.pintar(); };

let recien = -1; // disco que se acaba de cargar, para animarlo una sola vez

export function vistaEntreno() {
  const a = E.activa;
  if (!a) return '<p class="vacio">No hay entrenamiento en curso.</p>';
  const e = a.ejercicios[a.pos], s = e.series[a.sel], corp = e.equipo === 'corporal';
  const prev = historial(E, e.exId).filter(h => h.sesion !== a.id).at(-1);
  const sug = a.editando ? null : sugerencia(E, e.exId);
  const listo = a.ejercicios.every(completo);
  const rango = e.min === e.max ? e.max : `${e.min} a ${e.max}`;

  const html = `
  <header class="cab-entreno">
    <button class="redondo" data-a="irA" data-v="hoy" aria-label="Volver sin terminar">${icono('atras')}</button>
    <div><b>${a.editando ? 'Editando' : 'Día'} ${esc(a.dia)}</b><span id="crono">${a.editando ? fechaMedia(a.fecha) : ''}</span></div>
    <button class="btn chico ${listo ? '' : 'sec'}" data-a="terminar">${a.editando ? 'Guardar' : 'Terminar'}</button>
  </header>
  ${barra(a.ejercicios.map((x, i) => ({ texto: i + 1, dia: a.dia, lleno: completo(x) && !x.salteado, actual: i === a.pos, nuevo: i === recien, accion: `data-a="irEj" data-v="${i}"`, aria: `${x.nombre}, ${x.salteado ? 'salteado' : `${hechas(x)} de ${x.series.length} series`}` })), 'nav')}
  <section class="ejercicio">
    <h1>${esc(e.nombre)}</h1>
    <p class="suave">${plural(e.plan, 'serie', 'series')} de ${rango} reps, descanso ${reloj(descansoDe(e.tipo))}</p>
    ${sug ? sug.tipo === 'subir'
      ? `<div class="aviso subir"><div><b>Subí peso</b><span>${corp ? (sug.kg ? `Probá con ${num(sug.kg, 2)} kg de lastre` : '') : `Probá con ${num(sug.kg, 2)} kg`}</span></div>${e.salteado || e.series.every(x => x.ok || x.kg === sug.kg) ? '' : `<button class="btn chico" data-a="usarPeso" data-v="${sug.kg}">Usar ${num(sug.kg, 2)} kg</button>`}</div>`
      : `<div class="aviso"><div><b>Mantené el peso y sumá reps</b></div></div>` : ''}
    <p class="previa">${prev ? `La vez pasada (${fechaMedia(prev.fecha)}): <b>${esc(textoSeries(prev.series, e.equipo))}</b>` : 'Primera vez que lo registrás: poné el peso y las reps.'}</p>
    ${e.salteado ? `<div class="aviso"><div><b>Salteado por hoy</b></div><button class="btn chico sec" data-a="saltear">Hacerlo igual</button></div>` : `
    <ol class="series">${e.series.map((x, i) => i === a.sel ? `
      <li class="activa ${x.ok ? 'ok' : ''}">
        <span class="nserie">Serie ${i + 1}${x.ok ? ', hecha' : ''}</span>
        ${paso('kg', corp ? 'kg de lastre' : 'kg', x.kg)}
        ${paso('reps', 'reps', x.reps)}
        <div class="rir"><span>Reps en reserva <small>(opcional)</small></span><div class="opciones">${[0, 1, 2, 3].map(r => `<button data-a="rir" data-v="${r}" aria-pressed="${x.rir === r}">${r}</button>`).join('')}</div></div>
      </li>` : `
      <li><button class="fila-serie ${x.ok ? 'ok' : ''}" data-a="selSerie" data-v="${i}">
        <span class="nserie">${i + 1}</span><b>${x.kg == null ? '–' : corp && !x.kg ? 'Corporal' : `${corp ? '+' : ''}${num(x.kg, 2)} kg`} × ${x.reps}</b>
        <span class="suave">${x.rir != null ? `${x.rir} en reserva` : ''}</span>${x.ok ? icono('check') : ''}</button></li>`).join('')}</ol>
    <div class="fila-btn">
      <button class="btn texto" data-a="masSerie">Agregar serie</button>
      ${s?.ok ? '<button class="btn texto" data-a="deshacer">Desmarcar serie</button>' : e.series.length > 1 ? '<button class="btn texto" data-a="menosSerie">Quitar serie</button>' : ''}
      <button class="btn texto" data-a="saltear">Saltear ejercicio</button>
    </div>`}
  </section>
  <div class="dock">
    <div id="descanso"></div>
    ${e.salteado || (completo(e) && s?.ok)
      ? `${s?.ok && !e.salteado ? '<button class="btn sec" data-a="confirmarSerie">Guardar cambios</button>' : ''}<button class="btn grande" data-a="${listo ? 'terminar' : 'siguiente'}">${listo ? (a.editando ? 'Guardar sesión' : 'Terminar entrenamiento') : 'Siguiente ejercicio'}</button>`
      : `<button class="btn grande" data-a="confirmarSerie">${icono('check')}${s.ok ? 'Guardar cambios' : `Confirmar serie ${a.sel + 1}`}</button>`}
  </div>`;
  recien = -1;
  return html;
}

const paso = (c, etiqueta, v) => `<div class="paso">
  <button data-a="paso" data-c="${c}" data-v="-1" aria-label="Bajar ${etiqueta}">${icono('menos')}</button>
  <label><input ${NUM} data-c="valor" data-campo="${c}" value="${n2t(v)}" placeholder="–" aria-label="${etiqueta}"><span>${etiqueta}</span></label>
  <button data-a="paso" data-c="${c}" data-v="1" aria-label="Subir ${etiqueta}">${icono('mas')}</button></div>`;

const actual = () => { const a = E.activa, e = a.ejercicios[a.pos]; return { a, e, s: e.series[a.sel] }; };

// El peso nuevo se arrastra a las series que faltan.
function ponerValor(c, v) {
  const { a, e, s } = actual();
  if (c === 'kg') { s.kg = v; if (!s.ok) e.series.forEach((x, i) => { if (i > a.sel && !x.ok) x.kg = v; }); }
  else s.reps = v;
}
acciones.paso = async d => {
  const { e, s } = actual(), dir = Number(d.v);
  if (d.c === 'reps') ponerValor('reps', Math.min(100, Math.max(1, (s.reps || 0) + dir)));
  else {
    const p = e.equipo === 'mancuerna' ? E.config.pasoMancuerna : E.config.pasoBarra;
    ponerValor('kg', Math.max(0, Math.round(((s.kg ?? 0) + dir * p) * 100) / 100));
  }
  await guardarYPintar();
};
cambios.valor = async (d, el) => {
  const v = leerNumero(el.value), reps = d.campo === 'reps';
  if (Number.isNaN(v) || (v != null && (v > (reps ? 100 : 500) || (reps && (!Number.isInteger(v) || v < 1)))) || (reps && v == null)) {
    invalido = Date.now(); toast(reps ? 'Las reps van de 1 a 100.' : 'El peso va de 0 a 500 kg.', 'mal');
    el.value = n2t(actual().s[d.campo]); return;
  }
  ponerValor(d.campo, v);
  await guardarActiva();
  // No se redibuja acá: si el foco se fue por tocar "Confirmar", ese botón tiene que seguir vivo.
  setTimeout(() => { if (nav.vista === 'entreno' && E.activa && !document.activeElement?.matches('.paso input')) nav.pintar(); }, 350);
};
acciones.rir = async d => { const { s } = actual(), v = Number(d.v); s.rir = s.rir === v ? null : v; await guardarYPintar(); };
acciones.selSerie = async d => { E.activa.sel = Number(d.v); await guardarYPintar(); };
acciones.irEj = async d => { const a = E.activa; a.pos = Number(d.v); a.sel = pendiente(a.ejercicios[a.pos]); await guardarYPintar(); scrollTo(0, 0); };
acciones.usarPeso = async d => {
  const { e } = actual(), kg = Number(d.v);
  for (const s of e.series) if (!s.ok) { s.kg = kg; s.reps = e.min; }
  await guardarYPintar();
};
acciones.masSerie = async () => {
  const { a, e } = actual(), u = e.series.at(-1);
  e.series.push({ kg: u.kg, reps: u.reps, rir: null, ok: false });
  a.sel = pendiente(e);
  await guardarYPintar();
};
acciones.menosSerie = async () => { const { a, e } = actual(); e.series.splice(a.sel, 1); a.sel = pendiente(e); await guardarYPintar(); };
acciones.deshacer = async () => { actual().s.ok = false; await guardarYPintar(); };
acciones.saltear = async () => {
  const { a, e } = actual();
  if (e.salteado) { e.salteado = false; await guardarYPintar(); return; }
  if (hechas(e)) {
    if (!await confirmar('¿Saltear lo que falta?', `Se guardan las ${hechas(e)} series hechas y se quitan las otras.`, 'Saltear lo que falta')) return;
    e.series = e.series.filter(s => s.ok); a.sel = pendiente(e);
  } else e.salteado = true;
  avanzar(); await guardarYPintar();
};
acciones.siguiente = async () => { avanzar(); await guardarYPintar(); scrollTo(0, 0); };

function avanzar() {
  const a = E.activa, n = a.ejercicios.length;
  for (let k = 1; k < n; k++) {
    const i = (a.pos + k) % n;
    if (!completo(a.ejercicios[i])) { a.pos = i; a.sel = pendiente(a.ejercicios[i]); return; }
  }
}

let ultimoToque = 0, invalido = 0;
acciones.confirmarSerie = async () => {
  if (Date.now() - ultimoToque < 400 || Date.now() - invalido < 600) return; // doble toque, o número mal cargado
  const { a, e, s } = actual();
  if (s.kg == null) { toast('Poné el peso antes de confirmar.', 'mal'); $('.paso input')?.focus(); return; }
  ultimoToque = Date.now();
  const nueva = !s.ok;
  s.ok = true; s.t = s.t ?? Date.now();
  if (nueva && !a.editando) {
    prepararSonido();
    const seg = descansoDe(e.tipo);
    a.timer = { fin: Date.now() + seg * 1000, total: seg };
    const h = historial(E, e.exId), base = e.equipo !== 'corporal' ? 0 : sin1rm(e) ? E.config.pesoInicial : pesoActual(E), rm = epley(base + s.kg, s.reps);
    const previas = e.series.filter(x => x.ok && x !== s).map(x => epley(base + x.kg, x.reps));
    if (h.length && rm > Math.max(...h.map(x => x.e1rm), ...previas) + 0.01) toast(`Récord en ${e.nombre}: ${s.kg ? `${num(s.kg, 2)} kg × ` : ''}${plural(s.reps, 'rep', 'reps')}`, 'bien');
  }
  if (completo(e)) {
    if (nueva) { recien = a.pos; if (a.ejercicios.every(completo)) { a.timer = null; a.sel = pendiente(e); } else { avanzar(); scrollTo(0, 0); } }
  } else a.sel = pendiente(e);
  await guardarYPintar();
};

/* ---------- Descanso ---------- */
let audio, traba;
function prepararSonido() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* sin sonido */ }
}
function sonar() {
  navigator.vibrate?.([200, 100, 200]);
  if (!audio) return;
  [0, 0.25, 0.5].forEach(t => {
    const o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + t;
    o.frequency.value = 880; o.connect(g).connect(audio.destination);
    g.gain.setValueAtTime(0.35, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
    o.start(t0); o.stop(t0 + 0.21);
  });
}
acciones.sumarDescanso = async () => { const t = E.activa.timer; if (t) { t.fin += 30000; t.total += 30; await guardarActiva(); latir(); } };
acciones.cortarDescanso = async () => { E.activa.timer = null; await guardarActiva(); latir(); };

export function latir() {
  const a = E.activa, d = $('#descanso'), c = $('#crono');
  if (!a) return;
  if (c && !a.editando) c.textContent = reloj((Date.now() - a.inicio) / 1000);
  const falta = a.timer ? (a.timer.fin - Date.now()) / 1000 : null;
  if (falta != null && falta <= 0) {
    a.timer = null; guardarActiva().catch(console.error);
    if (falta > -3) { sonar(); toast('Descanso terminado. Dale con la próxima.', 'bien'); }
  }
  document.querySelectorAll('[data-descanso]').forEach(x => { x.textContent = a.timer ? `Descanso ${reloj(Math.ceil(falta))}` : ''; });
  if (!d) return;
  if (!a.timer) { d.innerHTML = ''; return; }
  if (!d.firstChild) d.innerHTML = `<div class="descanso"><div class="relleno"></div><b role="timer" aria-label="Descanso"></b><button class="btn chico sec" data-a="sumarDescanso">+30 s</button><button class="btn chico sec" data-a="cortarDescanso">Saltar</button></div>`;
  d.querySelector('b').textContent = reloj(Math.ceil(falta));
  d.querySelector('.relleno').style.transform = `scaleX(${Math.min(1, falta / a.timer.total)})`;
}
// Pantalla encendida mientras se ve el entrenamiento.
export async function pantallaEncendida(si) {
  try {
    if (si && !traba && document.visibilityState === 'visible') { traba = await navigator.wakeLock.request('screen'); traba.addEventListener('release', () => { traba = null; }); }
    else if (!si && traba) await traba.release();
  } catch { /* no disponible */ }
}

/* ---------- Cierre ---------- */
acciones.terminar = () => {
  const a = E.activa, n = a.ejercicios.reduce((x, e) => x + (e.salteado ? 0 : hechas(e)), 0);
  const faltan = a.ejercicios.filter(e => !completo(e));
  if (!n) {
    abrirHoja('Todavía no hay series', `<p>Confirmá al menos una serie para guardar el entrenamiento.</p><div class="pila"><button class="btn" data-a="cerrarHoja">Seguir entrenando</button><button class="btn peligro" data-a="descartar">Descartar entrenamiento</button></div>`);
    return;
  }
  abrirHoja(a.editando ? 'Guardar sesión' : 'Terminar entrenamiento', `
    <p>${plural(n, 'serie hecha', 'series hechas')}.${faltan.length ? ` Sin completar: ${esc(faltan.map(e => e.nombre).join(', '))}.` : ''}</p>
    <label class="campo"><span>Fecha</span><span class="entrada"><input type="date" id="f-fecha" value="${a.fecha}" max="${hoy()}"></span></label>
    <label class="campo alto"><span>Nota de la sesión</span><textarea id="f-nota" data-c="nota" rows="3" placeholder="Cómo te sentiste, molestias, lo que quieras">${esc(a.nota)}</textarea></label>
    <div class="pila"><button class="btn grande" data-a="guardarSesion">Guardar entrenamiento</button>
    <button class="btn sec" data-a="cerrarHoja">Seguir entrenando</button>
    <button class="btn texto rojo" data-a="descartar">${a.editando ? 'Descartar los cambios' : 'Descartar entrenamiento'}</button></div>`);
};
acciones.guardarSesion = async () => {
  const a = E.activa, f = $('#f-fecha').value || a.fecha;
  if (f > hoy()) throw new Error('La fecha no puede ser futura.');
  const tiempos = a.ejercicios.flatMap(e => e.series.filter(s => s.ok && s.t).map(s => s.t));
  // Si cambia la fecha, la hora se corre al mismo día para que el orden siga bien.
  const corrimiento = +fecha(f) - +fecha(iso(new Date(a.inicio)));
  const s = {
    id: a.id, dia: a.dia, diaNombre: a.diaNombre, fecha: f, nota: $('#f-nota').value.trim(),
    inicio: a.inicio + corrimiento, fin: (a.editando ? a.fin : Math.max(a.inicio, ...tiempos)) + corrimiento,
    pesoCorporal: a.pesoCorporal ?? pesoActual(E, f),
    ejercicios: a.ejercicios.map(e => { const series = e.salteado ? [] : e.series.filter(x => x.ok).map(({ kg, reps, rir }) => ({ kg, reps, rir })); return { ...e, salteado: !series.length, series }; }),
  };
  await guardar('sesiones', s);
  E.activa = null; await guardarActiva();
  cerrarHoja(); toast('Entrenamiento guardado', 'bien'); nav.ir(a.editando ? 'progreso' : 'hoy');
};
acciones.descartar = async () => {
  const ed = E.activa.editando;
  if (!await confirmar(ed ? '¿Descartar los cambios?' : '¿Descartar el entrenamiento?', ed ? 'La sesión queda como estaba.' : 'Se pierden las series que confirmaste hoy.', 'Descartar')) return;
  E.activa = null; await guardarActiva(); nav.ir('hoy');
};
cambios.nota = async (_, el) => { E.activa.nota = el.value; await guardarActiva(); };
