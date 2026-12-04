# Sitio de Electrónica Digital

Sitio estático del curso de Electrónica Digital (DICIS, Universidad de Guanajuato). No necesita servidor ni base de datos: solo HTML, CSS y JavaScript.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Portada (registro de 8 bits) y temario completo |
| `unidad1.html` | Unidad 1 · Introducción: señales, ruido y digitalización |
| `unidad2.html` | Unidad 2 · Sistemas y formatos de numeración: bases, signo, punto fijo y flotante |
| `unidad3.html` | Unidad 3 · Álgebra booleana: compuertas, teoremas, funciones, Quine-McCluskey |
| `unidad4.html` | Unidad 4 · Lógica combinacional: mux, decodificador, comparador, sumador, multiplicador |
| `unidad5.html` | Unidad 5 · Lógica secuencial: latches, flip-flops, registros, contadores |
| `unidad6.html` | Unidad 6 · Máquinas de estados: diseñador de detectores con código Verilog |
| `verilog.html` | Lógica programable con Verilog: los 13 temas con código y simuladores |
| `parciales.html` | Exámenes de práctica: primer y segundo parcial con solución paso a paso |
| `karnaugh.html` | Unidad 3 · Laboratorio de mapas de Karnaugh |
| `assets/estilo.css` | Estilos compartidos (claro y oscuro) |
| `assets/comun.js` | Funciones compartidas (cuestionarios, gráficas, ruido) |
| `presentaciones/` | Diapositivas en PDF. Nombre sugerido: `u<unidad>-<tema>.pdf` |

## Ver el sitio en tu computadora

Abre `index.html` con doble clic. Todo funciona sin internet, excepto las fuentes tipográficas.

## Publicarlo gratis en GitHub Pages

1. Crea una cuenta en github.com y un repositorio **público**, por ejemplo `electronica-digital`.
2. En el repositorio, elige **Add file → Upload files** y arrastra el *contenido* de esta carpeta (no la carpeta misma), con las subcarpetas `assets` y `presentaciones`.
3. Ve a **Settings → Pages**. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)` y guarda.
4. En uno o dos minutos el sitio queda en `https://<tu-usuario>.github.io/electronica-digital/`.

Para actualizarlo, vuelve a subir los archivos que cambiaron; GitHub Pages se actualiza solo.

## Agregar un tema nuevo

1. Copia `unidad1.html` como plantilla y cambia su contenido.
2. Pon el PDF de la clase en `presentaciones/`.
3. En `index.html`, dentro de `UNITS`, agrega `href:'archivo.html'` al tema para que aparezca como “Interactivo disponible”.
