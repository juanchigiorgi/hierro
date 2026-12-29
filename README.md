# Hierro

Registro de entrenamientos, cuerpo y progreso. HTML, CSS y JS sin dependencias ni compilación. Los datos quedan en el teléfono (IndexedDB).

## Publicar en GitHub Pages

1. Entrá a https://github.com/new, poné de nombre `hierro`, elegí **Public** y tocá **Create repository**.
2. En la página del repositorio vacío, tocá **uploading an existing file**.
3. Abrí esta carpeta (`gym`), seleccioná **todo lo de adentro** y arrastralo al navegador. `index.html` tiene que quedar en la raíz, no dentro de otra carpeta.
4. Tocá **Commit changes**.
5. Andá a **Settings > Pages**. En **Source** dejá *Deploy from a branch*, elegí la rama `main` y la carpeta `/ (root)`, y tocá **Save**.
6. En un par de minutos queda en `https://TU-USUARIO.github.io/hierro/`.

El repositorio es público, pero no tiene datos personales: tu perfil lo completás en el teléfono. Tus entrenamientos, medidas y fotos no se suben nunca. **No subas ahí tus archivos de backup.**

## Instalar en el iPhone

1. Abrí la dirección en **Safari**.
2. Tocá **Compartir** (el cuadrado con la flecha) y después **Agregar a inicio**. Si aparece **Abrir como app web**, dejalo activado.
3. Abrila desde el ícono, una vez con internet. Desde ahí anda sin señal.

Cargá tus datos siempre desde el ícono: Safari y la app instalada guardan por separado.

## Actualizar la app

Si cambiás un archivo, subí también el número de `VERSION` en `sw.js` (`hierro-v2`, `hierro-v3`…). La app avisa que hay versión nueva. Los datos no se tocan.

## Archivos

- `js/datos.js`: rutina y músculos de fábrica
- `js/calculos.js`: fórmulas, progresión, estancamiento e informe
- `js/estado.js`, `js/db.js`: guardado, fotos y backup
- `js/demo.js`: datos de ejemplo
- `js/hoy.js`, `entreno.js`, `progreso.js`, `cuerpo.js`, `informes.js`, `ajustes.js`: pantallas
- `tests.html`: pruebas de los cálculos, se abren en el navegador
