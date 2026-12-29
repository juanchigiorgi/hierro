import { E, guardarConfig, guardarRutina, guardarKv, hayDemo, borrarDemo, exportarBackup, validarBackup, importarBackup } from './estado.js';
import { MUSCULOS, EQUIPOS, rutinaInicial } from './datos.js';
import { edad } from './calculos.js';
import { cargarDemo } from './demo.js';
import { cargar } from './estado.js';
import { $, esc, num, hoy, fechaMedia, leerNumero, plural, acciones, cambios, toast, abrirHoja, cerrarHoja, confirmar, opciones, campo, icono, NUM, n2t, nav, compartirOBajar } from './ui.js';

let diaSel = null, backup = null, porImportar = null;
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const dia = () => E.rutina.dias.find(d => d.id === diaSel) ?? E.rutina.dias[0];

// [clave, etiqueta, unidad, mín, máx]
const NUMEROS = {
  nutricion: [['kcal', 'Calorías por día', 'kcal', 1000, 6000], ['proteina', 'Proteína por día', 'g', 40, 400]],
  descanso: [['descansoCompuesto', 'Descanso en compuestos', 's', 15, 600], ['descansoAislado', 'Descanso en aislados', 's', 15, 600], ['pasoBarra', 'Salto en barra, máquina y polea', 'kg', 0.5, 20], ['pasoMancuerna', 'Salto entre mancuernas', 'kg', 0.5, 10]],
};
const TODOS = [...NUMEROS.nutricion, ...NUMEROS.descanso];
const camposNum = g => g.map(([k, t, u]) => campo(t, `${NUM} data-c="config" data-k="${k}"`, n2t(E.config[k]), '', u)).join('');

export function vistaAjustes() {
  const d = dia();
  return `<h1>Ajustes</h1>
  <section class="panel"><h2>Rutina</h2>${opciones('Día', E.rutina.dias.map(x => [x.id, x.id]), d.id, 'diaRutina')}
    <p class="suave">Día ${esc(d.id)}, ${DIAS[d.dow - 1]}. ${esc(d.nombre)}. <button class="enlace" data-a="editarDia">Cambiar nombre o día</button></p>
    <ul class="filas">${d.items.map((i, n) => { const e = E.rutina.ejercicios[i.exId]; return `<li><button data-a="editarItem" data-v="${n}"><span>${esc(e.nombre)}<small>${i.series}×${i.min === i.max ? i.max : `${i.min}-${i.max}`}, ${e.musculo.toLowerCase()}</small></span>${icono('lapiz')}</button></li>`; }).join('')}</ul>
    <button class="btn sec" data-a="nuevoItem">Agregar ejercicio</button></section>
  <section class="panel"><h2>Nutrición objetivo</h2>${camposNum(NUMEROS.nutricion)}</section>
  <section class="panel"><h2>Descansos y saltos de peso</h2>${camposNum(NUMEROS.descanso)}</section>
  <section class="panel"><h2>Perfil</h2><p class="suave">${perfilCompleto() ? `${edad(E.config.nacimiento, hoy())} años, ${num(E.config.altura)} cm. Punto de partida: ${num(E.config.pesoInicial)} kg${E.config.grasaInicial ? `, ${esc(E.config.grasaInicial)} de grasa a ojo` : ''}.` : 'Faltan tus datos. Se usan para el % de grasa y el informe.'}</p>
    <button class="btn sec" data-a="editarPerfil">${perfilCompleto() ? 'Editar perfil' : 'Completar perfil'}</button>
    <label class="campo alto"><span>Objetivo</span><textarea rows="3" data-c="objetivo">${esc(E.config.objetivo)}</textarea></label></section>
  <section class="panel"><h2>Backup</h2><p class="suave">Tus datos viven solo en este teléfono. ${E.config.ultimoBackup ? `Último backup: ${fechaMedia(E.config.ultimoBackup)}.` : 'Todavía no hiciste ninguno.'}</p>
    <div class="pila"><button class="btn" data-a="exportar">Exportar backup</button><label class="btn sec archivo">Importar backup<input type="file" accept=".json,application/json" data-c="importar"></label></div></section>
  <section class="panel"><h2>Datos de ejemplo</h2>${hayDemo() ? '<p class="suave">Dos meses inventados para ver cómo funciona todo. Lo que cargaste vos no se borra.</p><button class="btn peligro" data-a="borrarDemo">Borrar datos de ejemplo</button>'
    : E.sesiones.length ? '<p class="suave">Ya los borraste. Solo se pueden cargar con la app vacía.</p>' : '<p class="suave">Dos meses inventados para ver los gráficos y el informe.</p><button class="btn sec" data-a="cargarDemo">Cargar datos de ejemplo</button>'}</section>
  <section class="panel"><h2>Empezar de cero con la rutina</h2><p class="suave">Vuelve a los cuatro días originales. Tu historial no se toca.</p><button class="btn sec" data-a="restaurarRutina">Restaurar rutina original</button></section>`;
}

/* ---------- Config ---------- */
cambios.config = async (d, el) => {
  const [, t, u, min, max] = TODOS.find(x => x[0] === d.k), v = leerNumero(el.value);
  if (v == null || Number.isNaN(v) || v < min || v > max) { el.value = n2t(E.config[d.k]); throw new Error(`${t}: tiene que estar entre ${num(min)} y ${num(max, 0)} ${u}.`); }
  E.config[d.k] = v; await guardarConfig(); toast('Guardado', 'bien');
};
export const perfilCompleto = () => !!(E.config.nacimiento && E.config.altura && E.config.pesoInicial);
acciones.editarPerfil = () => abrirHoja('Tu perfil', `<p class="suave">Queda guardado solo en este teléfono.</p>
  <label class="campo"><span>Nacimiento</span><span class="entrada"><input id="p-nac" type="date" value="${esc(E.config.nacimiento)}" max="${hoy()}"></span></label>
  ${campo('Altura', `${NUM} id="p-alt"`, n2t(E.config.altura), '', 'cm')}
  ${campo('Peso de partida', `${NUM} id="p-peso"`, n2t(E.config.pesoInicial), '', 'kg')}
  <label class="campo alto"><span>Grasa a ojo (opcional)</span><input id="p-grasa" type="text" maxlength="20" placeholder="Por ejemplo, 15-18 %" value="${esc(E.config.grasaInicial)}"></label>
  <button class="btn grande" data-a="guardarPerfil">Guardar perfil</button>`);
export const avisoAltura = () => '<div class="aviso"><div><b>Completá tu altura en Ajustes para calcular la grasa</b></div><button class="btn chico sec" data-a="irPerfil">Completar</button></div>';
acciones.irPerfil = () => { nav.ir('ajustes'); acciones.editarPerfil(); };
acciones.guardarPerfil = async () => {
  const nacimiento = $('#p-nac').value, altura = leerNumero($('#p-alt').value), pesoInicial = leerNumero($('#p-peso').value);
  if (!nacimiento || nacimiento >= hoy()) throw new Error('Revisá la fecha de nacimiento.');
  if (!(altura >= 120 && altura <= 230)) throw new Error('Altura: poné los centímetros, entre 120 y 230.');
  if (!(pesoInicial >= 30 && pesoInicial <= 250)) throw new Error('Peso: tiene que estar entre 30 y 250 kg.');
  Object.assign(E.config, { nacimiento, altura, pesoInicial, grasaInicial: $('#p-grasa').value.trim() });
  await guardarConfig(); cerrarHoja(); toast('Perfil guardado', 'bien'); nav.pintar();
};
cambios.objetivo = async (_, el) => { E.config.objetivo = el.value.trim(); await guardarConfig(); toast('Guardado', 'bien'); };

/* ---------- Rutina ---------- */
acciones.diaRutina = d => { diaSel = d.v; nav.pintar(); };
acciones.editarDia = () => { const d = dia(); abrirHoja(`Día ${d.id}`, `
  <label class="campo alto"><span>Nombre</span><input id="d-nombre" type="text" maxlength="60" value="${esc(d.nombre)}"></label>
  <label class="campo alto"><span>Día de la semana</span><select id="d-dow">${DIAS.map((t, i) => `<option value="${i + 1}" ${d.dow === i + 1 ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <button class="btn grande" data-a="guardarDia">Guardar día</button>`); };
acciones.guardarDia = async () => { const d = dia(), n = $('#d-nombre').value.trim(); if (!n) throw new Error('Poné un nombre.'); d.nombre = n; d.dow = Number($('#d-dow').value); await guardarRutina(); cerrarHoja(); nav.pintar(); };

const sel = (id, ops, v) => `<select id="${id}">${ops.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
function hojaItem(n) {
  const nuevo = n == null, i = nuevo ? { exId: '', series: 3, min: 8, max: 10, kg: null } : dia().items[n];
  const e = E.rutina.ejercicios[i.exId] ?? { nombre: '', musculo: 'Pecho', equipo: 'maquina', tipo: 'aislado' };
  const cat = Object.values(E.rutina.ejercicios).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const total = dia().items.length;
  abrirHoja(nuevo ? 'Agregar ejercicio' : 'Editar ejercicio', `
    <label class="campo alto"><span>${nuevo ? 'Ejercicio' : 'Ejercicio en este lugar'}</span><select id="i-ex" data-c="elegirEx"><option value="">Crear uno nuevo</option>${cat.map(x => `<option value="${esc(x.id)}" ${x.id === i.exId ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
    <label class="campo alto"><span>Nombre</span><input id="i-nombre" type="text" maxlength="60" value="${esc(e.nombre)}"></label>
    <label class="campo alto"><span>Músculo principal</span>${sel('i-musculo', MUSCULOS.map(m => [m, m]), e.musculo)}</label>
    <label class="campo alto"><span>Equipo</span>${sel('i-equipo', Object.entries(EQUIPOS), e.equipo)}</label>
    <label class="campo alto"><span>Tipo</span>${sel('i-tipo', [['compuesto', 'Compuesto'], ['aislado', 'Aislado']], e.tipo)}</label>
    ${campo('Series', `${NUM} id="i-series"`, i.series)}${campo('Reps mínimas', `${NUM} id="i-min"`, i.min)}${campo('Reps máximas', `${NUM} id="i-max"`, i.max)}${campo('Peso inicial', `${NUM} id="i-kg" placeholder="–"`, n2t(i.kg), 'Se usa hasta que haya historial', 'kg')}
    <p class="suave">Nombre, músculo, equipo y tipo cambian en todos los días donde aparece el ejercicio.</p>
    <div class="pila"><button class="btn grande" data-a="guardarItem" data-v="${n ?? ''}">${nuevo ? 'Agregar al día' : 'Guardar ejercicio'} ${nuevo ? esc(dia().id) : ''}</button>
    ${nuevo ? '' : `<div class="fila-btn"><button class="btn sec" data-a="moverItem" data-v="${n}" data-d="-1" ${n === 0 ? 'disabled' : ''}>${icono('subir')}Subir</button><button class="btn sec" data-a="moverItem" data-v="${n}" data-d="1" ${n === total - 1 ? 'disabled' : ''}>${icono('bajar')}Bajar</button></div>
    <button class="btn texto rojo" data-a="quitarItem" data-v="${n}">Quitar del día ${esc(dia().id)}</button>`}</div>`);
}
acciones.editarItem = d => hojaItem(Number(d.v));
acciones.nuevoItem = () => hojaItem(null);
cambios.elegirEx = (_, el) => {
  const e = E.rutina.ejercicios[el.value] ?? { nombre: '', musculo: 'Pecho', equipo: 'maquina', tipo: 'aislado' };
  $('#i-nombre').value = e.nombre; $('#i-musculo').value = e.musculo; $('#i-equipo').value = e.equipo; $('#i-tipo').value = e.tipo;
};
acciones.guardarItem = async d => {
  const ent = (id, t, max) => { const v = leerNumero($(id).value); if (!Number.isInteger(v) || v < 1 || v > max) throw new Error(`${t}: poné un número entero de 1 a ${max}.`); return v; };
  const nombre = $('#i-nombre').value.trim(); if (!nombre) throw new Error('Poné el nombre del ejercicio.');
  const series = ent('#i-series', 'Series', 12), min = ent('#i-min', 'Reps mínimas', 100), max = ent('#i-max', 'Reps máximas', 100), kg = leerNumero($('#i-kg').value);
  if (min > max) throw new Error('Las reps mínimas no pueden ser más que las máximas.');
  if (Number.isNaN(kg) || kg > 500) throw new Error('Revisá el peso inicial.');
  const n = d.v === '' ? null : Number(d.v), id = $('#i-ex').value || `ej-${Date.now()}`;
  if (dia().items.some((x, k) => x.exId === id && k !== n)) throw new Error('Ese ejercicio ya está en este día.');
  E.rutina.ejercicios[id] = { id, nombre, musculo: $('#i-musculo').value, equipo: $('#i-equipo').value, tipo: $('#i-tipo').value };
  const item = { exId: id, series, min, max, kg };
  if (n == null) dia().items.push(item); else dia().items[n] = item;
  await guardarRutina(); cerrarHoja(); toast('Rutina guardada', 'bien'); nav.pintar();
};
acciones.moverItem = async d => { const a = dia().items, n = Number(d.v), m = n + Number(d.d); [a[n], a[m]] = [a[m], a[n]]; await guardarRutina(); nav.pintar(); hojaItem(m); };
acciones.quitarItem = async d => { dia().items.splice(Number(d.v), 1); await guardarRutina(); cerrarHoja(); toast('Ejercicio quitado. El historial queda guardado.'); nav.pintar(); };
acciones.restaurarRutina = async () => {
  if (!await confirmar('¿Restaurar la rutina original?', 'Se pierden los cambios que hiciste en los días. Tu historial queda igual.', 'Restaurar rutina')) return;
  const r = rutinaInicial(); r.ejercicios = { ...E.rutina.ejercicios, ...r.ejercicios };
  E.rutina = r; await guardarRutina(); toast('Rutina restaurada', 'bien'); nav.pintar();
};

/* ---------- Datos ---------- */
acciones.borrarDemo = async () => {
  if (!await confirmar('¿Borrar los datos de ejemplo?', 'Se borran los entrenamientos, medidas, fotos e informes inventados. Lo que cargaste vos queda.', 'Borrar datos de ejemplo')) return;
  await borrarDemo(); toast('Listo, la app quedó para vos', 'bien'); nav.pintar();
};
acciones.cargarDemo = async () => { await cargarDemo(); await cargar(); toast('Datos de ejemplo cargados', 'bien'); nav.pintar(); };

// Primero se arma el archivo y después se comparte: iOS exige que compartir salga directo de un toque.
acciones.exportar = async () => {
  toast('Armando el backup…');
  const b = await exportarBackup();
  backup = new File([b], `hierro-backup-${hoy()}.json`, { type: 'application/json' });
  abrirHoja('Backup listo', `<p>Pesa ${num(b.size / 1048576, 1)} MB e incluye las fotos. Guardalo en Archivos o en iCloud Drive.</p><button class="btn grande" data-a="guardarBackup">Guardar archivo</button>`, { alCerrar: () => { backup = null; } });
};
acciones.guardarBackup = async () => {
  const r = await compartirOBajar([backup], backup.name);
  if (r === 'cancelado') return;
  E.config.ultimoBackup = hoy(); await guardarConfig(); cerrarHoja(); toast('Backup guardado', 'bien'); nav.pintar();
};
cambios.importar = async (_, el) => {
  const f = el.files[0]; el.value = ''; if (!f) return;
  porImportar = validarBackup(await f.text());
  const d = porImportar;
  if (!await confirmar('¿Reemplazar todo con este backup?', `Trae ${plural(d.sesiones.length, 'sesión', 'sesiones')}, ${plural(d.medidas.length, 'medición', 'mediciones')} y ${plural(d.fotos.length, 'foto', 'fotos')}. Lo que hay ahora en la app se borra.`, 'Reemplazar todo')) return;
  await importarBackup(d); toast('Backup importado', 'bien'); nav.ir('hoy');
};
