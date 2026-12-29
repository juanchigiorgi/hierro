// Gráfico de líneas en SVG, con eje de tiempo y detalle al tocar.
import { fecha, corta } from './calculos.js';
import { esc, num } from './ui.js';

const pasoLindo = r => { const p = 10 ** Math.floor(Math.log10(r)), x = r / p; return (x <= 1 ? 1 : x <= 2 ? 2 : x <= 5 ? 5 : 10) * p; };

// series: [{ nombre, clase, puntos: [{ f, v }] }]
export function grafico(el, { series, unidad = '', dec = 1, titulo }) {
  series = series.filter(s => s.puntos.length);
  const u = unidad ? ' ' + unidad : '';
  if (!series.length) { el.innerHTML = '<p class="vacio">Todavía no hay datos.</p>'; return; }
  const W = Math.max(260, el.clientWidth), H = 180, m = { t: 14, r: 46, b: 24, l: 38 };
  const todos = series.flatMap(s => s.puntos), t = f => +fecha(f);
  const t0 = Math.min(...todos.map(p => t(p.f))), t1 = Math.max(...todos.map(p => t(p.f)));
  let lo = Math.min(...todos.map(p => p.v)), hi = Math.max(...todos.map(p => p.v));
  const minimo = dec === 2 ? 0.02 : 1;
  if (hi - lo < minimo) { const c = (hi + lo) / 2; lo = c - minimo / 2; hi = c + minimo / 2; }
  const paso = pasoLindo((hi - lo) / 3);
  lo = Math.floor(lo / paso + 1e-9) * paso; hi = Math.ceil(hi / paso - 1e-9) * paso;
  const x = f => t1 === t0 ? (m.l + W - m.r) / 2 : m.l + (t(f) - t0) / (t1 - t0) * (W - m.l - m.r);
  const y = v => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b);
  const marcas = []; for (let v = lo; v <= hi + paso / 2; v += paso) marcas.push(v);
  const fechas = [...new Set(todos.map(p => p.f))].sort();
  const ejeX = [...new Set(fechas.length > 2 ? [fechas[0], fechas.reduce((a, b) => Math.abs(t(b) - (t0 + t1) / 2) < Math.abs(t(a) - (t0 + t1) / 2) ? b : a), fechas.at(-1)] : fechas)];
  // Etiquetas del final: si quedan pegadas, se separan.
  const finales = series.map(s => ({ s, p: s.puntos.at(-1), yy: y(s.puntos.at(-1).v) })).sort((a, b) => a.yy - b.yy);
  if (finales[1] && finales[1].yy - finales[0].yy < 15) { const c = (finales[0].yy + finales[1].yy) / 2; finales[0].yy = c - 7.5; finales[1].yy = c + 7.5; }

  el.innerHTML = `
    ${series.length > 1 ? `<div class="leyenda">${series.map(s => `<span><i class="${s.clase}"></i>${esc(s.nombre)}</span>`).join('')}</div>` : ''}
    <div class="lienzo"><svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(titulo)}. ${series.map(s => `${esc(s.nombre)}: de ${num(s.puntos[0].v, dec)} a ${num(s.puntos.at(-1).v, dec)}${u}`).join('. ')}">
      ${marcas.map(v => `<line class="grilla" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${num(v, dec)}</text>`).join('')}
      ${ejeX.map((f, i) => `<text x="${x(f)}" y="${H - 6}" text-anchor="${ejeX.length > 1 && i === 0 ? 'start' : ejeX.length > 1 && i === ejeX.length - 1 ? 'end' : 'middle'}">${corta(f)}</text>`).join('')}
      <line class="cursor" y1="${m.t}" y2="${H - m.b}" x1="-9" x2="-9"/>
      ${series.map(s => `<path class="linea ${s.clase}" d="${s.puntos.map((p, i) => `${i ? 'L' : 'M'}${x(p.f).toFixed(1)} ${y(p.v).toFixed(1)}`).join('')}"/>
        <circle class="punto ${s.clase}" r="4" cx="${x(s.puntos.at(-1).f)}" cy="${y(s.puntos.at(-1).v)}"/>`).join('')}
      ${finales.map(f => `<text class="fin" x="${x(f.p.f) + 8}" y="${f.yy + 4}">${num(f.p.v, dec)}</text>`).join('')}
      <g class="tocados"></g>
    </svg><div class="globo" hidden></div></div>
    <details><summary>Ver datos</summary><table><thead><tr><th>Fecha</th>${series.map(s => `<th>${esc(s.nombre)}</th>`).join('')}</tr></thead><tbody>
      ${[...fechas].reverse().map(f => `<tr><td>${corta(f)}</td>${series.map(s => `<td>${num(s.puntos.find(p => p.f === f)?.v, dec)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;

  const svg = el.querySelector('svg'), globo = el.querySelector('.globo'), cur = el.querySelector('.cursor'), toc = el.querySelector('.tocados');
  const mostrar = ev => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * W / r.width;
    const f = fechas.reduce((a, b) => Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a);
    cur.setAttribute('x1', x(f)); cur.setAttribute('x2', x(f));
    const ps = series.flatMap(s => { const p = s.puntos.find(q => q.f === f); return p ? [{ s, p }] : []; });
    toc.innerHTML = ps.map(({ s, p }) => `<circle class="punto ${s.clase}" r="5" cx="${x(f)}" cy="${y(p.v)}"/>`).join('');
    globo.hidden = false;
    globo.innerHTML = `<b>${corta(f)}</b>${ps.map(({ s, p }) => `<span><i class="${s.clase}"></i>${series.length > 1 ? esc(s.nombre) + ' ' : ''}${num(p.v, dec)}${u}</span>`).join('')}`;
    const izq = x(f) * r.width / W, a = globo.offsetWidth;
    globo.style.left = `${Math.max(0, Math.min(r.width - a, izq > r.width / 2 ? izq - a - 10 : izq + 10))}px`;
  };
  const ocultar = () => { globo.hidden = true; toc.innerHTML = ''; cur.setAttribute('x1', -9); cur.setAttribute('x2', -9); };
  svg.addEventListener('pointerdown', mostrar);
  svg.addEventListener('pointermove', mostrar);
  svg.addEventListener('pointerleave', ocultar);
  svg.addEventListener('pointercancel', ocultar);
}
