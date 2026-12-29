// Capa fina sobre IndexedDB.
const STORES = { kv: 'k', sesiones: 'id', diario: 'fecha', medidas: 'fecha', fotos: 'id', informes: 'mes' };
export const NOMBRES = Object.keys(STORES);
let conexion;

function abrir() {
  return conexion ??= new Promise((ok, mal) => {
    const r = indexedDB.open('hierro', 1);
    r.onupgradeneeded = () => { for (const [n, k] of Object.entries(STORES)) r.result.createObjectStore(n, { keyPath: k }); };
    r.onsuccess = () => {
      // iOS puede cerrar la conexión en segundo plano: se vuelve a abrir en el próximo uso.
      r.result.onclose = () => { conexion = null; };
      r.result.onversionchange = () => { r.result.close(); conexion = null; };
      ok(r.result);
    };
    r.onerror = () => { conexion = null; mal(r.error); };
  });
}

// Ejecuta fn(tx) y espera a que la transacción quede escrita. Si algo falla, no se guarda nada.
async function tx(stores, modo, fn) {
  let db = await abrir(), t;
  try { t = db.transaction(stores, modo); }
  catch { conexion = null; db = await abrir(); t = db.transaction(stores, modo); }
  return new Promise((ok, mal) => {
    let salida;
    t.oncomplete = () => ok(salida?.result ?? salida);
    t.onabort = t.onerror = () => mal(t.error || new Error('No se pudo guardar'));
    try { salida = fn(t); } catch (e) { t.abort(); mal(e); }
  });
}

export const todos = s => tx([s], 'readonly', t => t.objectStore(s).getAll());
export const leer = (s, k) => tx([s], 'readonly', t => t.objectStore(s).get(k)).then(r => r instanceof IDBRequest ? undefined : r);
export const poner = (s, v) => tx([s], 'readwrite', t => { t.objectStore(s).put(v); });
export const borrar = (s, k) => tx([s], 'readwrite', t => { t.objectStore(s).delete(k); });

// cambios = { store: { limpiar, poner: [], borrar: [] } }, todo o nada.
export const lote = cambios => tx(Object.keys(cambios), 'readwrite', t => {
  for (const [s, c] of Object.entries(cambios)) {
    const o = t.objectStore(s);
    if (c.limpiar) o.clear();
    c.borrar?.forEach(k => o.delete(k));
    c.poner?.forEach(v => o.put(v));
  }
});
