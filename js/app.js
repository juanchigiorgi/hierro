// Arranque y navegación.
import { E, cargar, guardarKv } from './estado.js';
import { cargarDemo } from './demo.js';
import { $, nav, acciones, iniciarHoja, icono, toast, hoy } from './ui.js';
import { vistaHoy } from './hoy.js';
import { vistaEntreno, latir, pantallaEncendida } from './entreno.js';
import { vistaProgreso, despuesProgreso } from './progreso.js';
import { vistaCuerpo } from './cuerpo.js';
import { vistaInformes, vistaCierre, despuesCierre, vistaInforme, despuesInforme } from './informes.js';
import { vistaAjustes } from './ajustes.js';

const VISTAS = {
  hoy: [vistaHoy], entreno: [vistaEntreno, latir], progreso: [vistaProgreso, despuesProgreso], cuerpo: [vistaCuerpo],
  informes: [vistaInformes], cierre: [vistaCierre, despuesCierre], informe: [vistaInforme, despuesInforme], ajustes: [vistaAjustes],
};
const TABS = [['hoy', 'Hoy'], ['progreso', 'Progreso'], ['cuerpo', 'Cuerpo'], ['informes', 'Informes'], ['ajustes', 'Ajustes']];
const falla = e => { console.error(e); toast('Algo falló al mostrar la pantalla. Cerrá y abrí la app.', 'mal'); };

nav.pintar = () => {
  const [html, despues] = VISTAS[nav.vista], tab = ['cierre', 'informe'].includes(nav.vista) ? 'informes' : nav.vista;
  $('#vista').innerHTML = html();
  $('#tabs').innerHTML = TABS.map(([v, t]) => `<button data-a="irA" data-v="${v}" ${v === tab ? 'aria-current="page"' : ''}>${icono(v)}<span>${t}</span></button>`).join('');
  document.body.dataset.vista = nav.vista;
  Promise.resolve(despues?.()).catch(falla);
};
nav.ir = v => {
  nav.vista = v === 'entreno' && !E.activa ? 'hoy' : v;
  nav.pintar(); scrollTo(0, 0);
  pantallaEncendida(nav.vista === 'entreno');
};
acciones.irA = d => nav.ir(d.v);

let dia = hoy();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (dia !== hoy()) { dia = hoy(); if (nav.vista === 'hoy') nav.pintar(); }
  latir(); pantallaEncendida(nav.vista === 'entreno');
});
let ancho = innerWidth;
addEventListener('resize', () => { if (ancho !== innerWidth) { ancho = innerWidth; if (nav.vista === 'progreso') despuesProgreso(); } });

function offline() {
  if (!('serviceWorker' in navigator)) return;
  const habia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ofrecer = sw => {
      $('#version').hidden = false;
      acciones.actualizar = () => sw.postMessage('activar');
    };
    if (reg.waiting && habia) ofrecer(reg.waiting);
    reg.addEventListener('updatefound', () => { const sw = reg.installing; sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) ofrecer(sw); }); });
  }).catch(console.error);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) location.reload(); });
}

(async () => {
  iniciarHoja();
  try {
    const { primeraVez } = await cargar();
    if (primeraVez) { await cargarDemo(); await guardarKv('iniciada', true); await cargar(); }
    nav.ir(E.activa ? 'entreno' : 'hoy');
    setInterval(latir, 250);
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) {
    console.error(e);
    $('#vista').innerHTML = '<h1>No se pudieron abrir tus datos</h1><p>Si estás en una ventana privada, abrí la app en una normal. Si no, cerrala del todo y volvé a abrirla.</p>';
  }
  offline();
})();
