// Dos meses de datos inventados. Todo queda marcado con demo: true para poder borrarlo.
import { iso, sumarDias, sumarMeses, mesDe, lunesDe, finDeMes, fecha, siguientePeso, generarInforme } from './calculos.js';
import { rutinaInicial, CONFIG_EJEMPLO, POSES } from './datos.js';
import * as db from './db.js';

const azar = semilla => () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
const red = (n, p) => Math.round(n / p) * p;

export function datosDemo(hoy = iso()) {
  const rnd = azar(7), rutina = rutinaInicial(), config = CONFIG_EJEMPLO;
  const mesPasado = `${sumarMeses(mesDe(hoy), -1)}-01`, hace62 = sumarDias(hoy, -62);
  const desde = mesPasado < hace62 ? mesPasado : hace62;
  const total = Math.max(1, (fecha(hoy) - fecha(desde)) / 864e5);
  const avance = f => (fecha(f) - fecha(desde)) / 864e5 / total;
  const pesoEn = f => 71.4 - 0.9 * avance(f) + (rnd() - 0.5) * 0.7;

  // kg de arranque para los que no traen peso en la rutina
  const KG = { 'press-militar': 15, 'remo-t': 30, fondos: 0, dominadas: 0, 'remo-mancuerna': 22.5, pajaros: 7.5, 'curl-martillo': 12.5, 'elevacion-piernas': 0, crunch: 0 };
  const FRENADOS = { 'curl-scott': 0.4, 'press-militar': 0.45 }; // dejan de progresar en ese punto del período
  const nivel = {};
  const sesiones = [];
  let n = 0;
  for (let l = lunesDe(desde), sem = 0; l < hoy; l = sumarDias(l, 7), sem++) {
    [0, 1, 3, 4].forEach((d, i) => {
      const f = sumarDias(l, d);
      if (f < desde || f >= hoy || (sem % 3 === 1 && i === 3) || (sem === 5 && i >= 2)) return;
      const dia = rutina.dias[n++ % rutina.dias.length];
      const inicio = +fecha(f) - 3 * 36e5 + Math.round(rnd() * 12) * 6e4;
      const ejercicios = dia.items.map(item => {
        const e = rutina.ejercicios[item.exId];
        const v = nivel[item.exId] ??= { kg: item.kg ?? KG[item.exId] ?? 10, reps: item.max - 2 };
        const frenado = avance(f) > (FRENADOS[item.exId] ?? 2);
        const reps = Math.min(Math.max(v.reps, item.min - 2), item.max);
        const series = Array.from({ length: item.series }, (_, k) => ({
          kg: v.kg, reps: reps - (reps < item.max && k === item.series - 1 ? 1 : 0), rir: k === item.series - 1 ? Math.floor(rnd() * 3) : null,
        }));
        const alTope = series.every(s => s.reps >= item.max);
        if (!frenado) {
          if (alTope && (e.equipo !== 'corporal' || e.musculo !== 'Abdomen')) { v.kg = siguientePeso(v.kg, e.equipo, config); v.reps = item.max - 2; }
          else if (rnd() < (item.exId === 'vuelo-lateral' ? 0.16 : item.exId === 'peck-deck' ? 0.4 : 0.6)) v.reps++;
        } else if (alTope) v.reps = item.max - 1;
        return { exId: e.id, nombre: e.nombre, musculo: e.musculo, equipo: e.equipo, tipo: e.tipo, min: item.min, max: item.max, plan: item.series, salteado: false, series };
      });
      if (rnd() < 0.18) Object.assign(ejercicios.at(-1), { salteado: true, series: [] });
      sesiones.push({
        id: `demo-${f}`, demo: true, fecha: f, dia: dia.id, diaNombre: dia.nombre, inicio, fin: inicio + (62 + Math.round(rnd() * 16)) * 6e4,
        pesoCorporal: red(pesoEn(f), 0.1), nota: n % 9 === 4 ? 'Dormí poco, me costó arrancar.' : n % 9 === 7 ? 'Muy buena sesión.' : '', ejercicios,
      });
    });
  }

  const diario = [], medidas = [];
  for (let f = desde, i = 0; f < hoy; f = sumarDias(f, 1), i++) {
    if (rnd() < 0.12) continue;
    const r = rnd(), finde = [0, 5, 6].includes(fecha(f).getDay());
    diario.push({ fecha: f, demo: true, proteina: r < 0.66 ? 'si' : r < 0.86 ? 'casi' : 'no', delivery: rnd() < (finde ? 0.42 : 0.1), peso: i % 3 === 0 ? red(pesoEn(f), 0.1) : null });
  }
  for (let f = desde, i = 0; f < hoy; f = sumarDias(f, 14), i++) {
    const a = avance(f), m = { fecha: f, demo: true, cintura: red(83.6 - 2.3 * a + (rnd() - 0.5) * 0.4, 0.5) };
    if (i % 2 === 0) Object.assign(m, { cuello: red(37.4 + 0.3 * a, 0.1), hombros: red(116.5 + 2.6 * a, 0.5), pecho: red(98 + 1.6 * a, 0.5), brazoR: red(32 + 0.8 * a, 0.1), brazoF: red(35 + 1 * a, 0.1) });
    medidas.push(m);
  }
  return { desde, sesiones, diario, medidas };
}

function fotoFalsa(pose, mes, k) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 800;
  const g = c.getContext('2d');
  g.fillStyle = '#39434f'; g.fillRect(0, 0, 600, 800);
  g.fillStyle = '#7d8a99';
  const hombro = pose === 'perfil' ? 62 : 128 + k * 8, cint = pose === 'perfil' ? 52 : 78 - k * 4;
  g.beginPath(); g.arc(300, 150, 52, 0, 7); g.fill();
  g.beginPath(); g.moveTo(300 - hombro, 235); g.quadraticCurveTo(300, 195, 300 + hombro, 235);
  g.lineTo(300 + cint, 470); g.lineTo(300 + cint + 10, 780); g.lineTo(300 - cint - 10, 780); g.lineTo(300 - cint, 470); g.fill();
  if (pose !== 'perfil') for (const s of [-1, 1]) { g.save(); g.translate(300 + s * (hombro + 6), 240); g.rotate(-s * 0.12); g.fillRect(-19, 0, 38, 250); g.restore(); }
  g.fillStyle = '#f1f2ee'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center';
  g.fillText('Foto de ejemplo', 300, 46); g.fillText(`${pose}, ${mes}`, 300, 84);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
}

export async function cargarDemo() {
  const hoy = iso(), d = datosDemo(hoy), config = CONFIG_EJEMPLO;
  const mes = sumarMeses(mesDe(hoy), -1), anterior = sumarMeses(mes, -1);
  const datos = generarInforme({ config, rutina: rutinaInicial(), ...d }, mes, { hoy, comida: 7 });
  const fotos = [];
  for (const [i, m] of [anterior, mes].entries()) for (const p of POSES) {
    const b = await fotoFalsa(p.id, m, i);
    fotos.push({ id: `${m}-${p.id}`, mes: m, pose: p.id, tipo: b.type, datos: await b.arrayBuffer(), demo: true });
  }
  await db.lote({
    sesiones: { poner: d.sesiones }, diario: { poner: d.diario }, medidas: { poner: d.medidas }, fotos: { poner: fotos },
    informes: { poner: [{ mes, creado: finDeMes(mes), comida: 7, datos, demo: true }] },
  });
}
