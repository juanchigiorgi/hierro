// Estado en memoria + guardado. Las fotos no se cargan acá: se leen cuando hacen falta.
import * as db from './db.js';
import { CONFIG_INICIAL, rutinaInicial } from './datos.js';

export const E = { config: { ...CONFIG_INICIAL }, rutina: rutinaInicial(), sesiones: [], diario: [], medidas: [], informes: [], activa: null };

export async function cargar() {
  const [kv, sesiones, diario, medidas, informes] = await Promise.all(['kv', 'sesiones', 'diario', 'medidas', 'informes'].map(db.todos));
  const v = Object.fromEntries(kv.map(x => [x.k, x.v]));
  E.config = { ...CONFIG_INICIAL, ...v.config };
  E.rutina = v.rutina ?? rutinaInicial();
  E.activa = v.activa ?? null;
  Object.assign(E, { sesiones, diario, medidas, informes });
  return { primeraVez: !v.iniciada };
}

export const guardarKv = (k, v) => db.poner('kv', { k, v });
export const guardarConfig = () => guardarKv('config', E.config);
export const guardarRutina = () => guardarKv('rutina', E.rutina);
export const guardarActiva = () => guardarKv('activa', E.activa);

const CLAVE = { sesiones: 'id', diario: 'fecha', medidas: 'fecha', informes: 'mes' };
export async function guardar(store, obj) {
  await db.poner(store, obj);
  const k = CLAVE[store], i = E[store].findIndex(x => x[k] === obj[k]);
  if (i < 0) E[store].push(obj); else E[store][i] = obj;
}
export async function eliminar(store, clave) {
  await db.borrar(store, clave);
  E[store] = E[store].filter(x => x[CLAVE[store]] !== clave);
}

export const hayDemo = () => ['sesiones', 'diario', 'medidas', 'informes'].some(s => E[s].some(x => x.demo));

export async function borrarDemo() {
  const fotos = await db.todos('fotos');
  const cambios = { fotos: { borrar: fotos.filter(f => f.demo).map(f => f.id) } };
  for (const s of Object.keys(CLAVE)) cambios[s] = { borrar: E[s].filter(x => x.demo).map(x => x[CLAVE[s]]) };
  await db.lote(cambios);
  await cargar();
}

/* ---------- Fotos ---------- */
export async function fotosDelMes(mes) {
  const r = {};
  for (const pose of ['frente', 'perfil', 'espalda']) {
    const f = await db.leer('fotos', `${mes}-${pose}`);
    if (f) r[pose] = f;
  }
  return r;
}
// Se guardan como ArrayBuffer: es lo más confiable en Safari.
export async function guardarFoto(mes, pose, blob, extra = {}) {
  await db.poner('fotos', { id: `${mes}-${pose}`, mes, pose, tipo: blob.type, datos: await blob.arrayBuffer(), ...extra });
}
export const borrarFoto = (mes, pose) => db.borrar('fotos', `${mes}-${pose}`);
export const blobDe = f => new Blob([f.datos], { type: f.tipo });

export async function achicar(archivo, lado = 1600) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('No se pudo leer la foto')), 'image/jpeg', 0.85));
  } catch { throw new Error('No se pudo leer esa foto. Probá con otra.'); }
  finally { URL.revokeObjectURL(url); }
}

/* ---------- Backup ---------- */
const aBase64 = blob => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(r.result); r.onerror = () => mal(r.error);
  r.readAsDataURL(blob);
});
function desdeBase64(url) {
  const [cab, b64] = url.split(',');
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return { tipo: cab.match(/^data:([^;]+)/)[1], datos: u.buffer };
}

export async function exportarBackup() {
  const fotos = await db.todos('fotos');
  const partes = [];
  for (const { datos, tipo, ...f } of fotos) partes.push({ ...f, archivo: await aBase64(new Blob([datos], { type: tipo })) });
  const { config, rutina, activa, sesiones, diario, medidas, informes } = E;
  return new Blob([JSON.stringify({ app: 'hierro', version: 1, creado: new Date().toISOString(), config, rutina, activa, sesiones, diario, medidas, informes, fotos: partes })], { type: 'application/json' });
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
// Revisa todo antes de tocar la base: si el archivo está mal, lo actual queda intacto.
export function validarBackup(texto) {
  const mal = m => { throw new Error(`Ese archivo no sirve como backup: ${m}. No se cambió nada.`); };
  let d;
  try { d = JSON.parse(texto); } catch { mal('no es un JSON válido'); }
  if (d?.app !== 'hierro') mal('no lo generó esta app');
  if (d.version !== 1) mal('es de una versión más nueva');
  for (const k of ['sesiones', 'diario', 'medidas', 'informes', 'fotos']) if (!Array.isArray(d[k])) mal(`falta "${k}"`);
  if (!d.config || !d.rutina?.ejercicios || !Array.isArray(d.rutina.dias) || !d.rutina.dias.length) mal('falta la rutina o el perfil');
  if (!d.sesiones.every(s => s.id && FECHA.test(s.fecha) && Array.isArray(s.ejercicios) && s.ejercicios.every(e => e.exId && Array.isArray(e.series)))) mal('hay sesiones dañadas');
  if (![...d.diario, ...d.medidas].every(x => FECHA.test(x.fecha))) mal('hay fechas dañadas');
  if (!d.fotos.every(f => f.id && /^data:image\/[\w+.-]+;base64,/.test(f.archivo))) mal('hay fotos dañadas');
  return d;
}
export async function importarBackup(d) {
  const fotos = d.fotos.map(({ archivo, ...f }) => ({ ...f, ...desdeBase64(archivo) }));
  const kv = [['config', d.config], ['rutina', d.rutina], ['activa', d.activa ?? null], ['iniciada', true]].map(([k, v]) => ({ k, v }));
  const c = poner => ({ limpiar: true, poner });
  await db.lote({ kv: c(kv), sesiones: c(d.sesiones), diario: c(d.diario), medidas: c(d.medidas), informes: c(d.informes), fotos: c(fotos) });
  await cargar();
}
