# Respaldos · Savant Lighting Designer

**Regla: máximo 2 respaldos.** El anterior y el nuevo. Nada más.

## v12 · hoja de aprobación · sin segunda hoja · 2026-12-08

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `1aafe1c1` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/1aafe1c1faa0e33500ab678071868d0c7b066052/index.html |
| **Anterior (v11)** | `8813ecd5` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/8813ecd51806aa0fc79d7aeedec6de020b2193ff/index.html |

### Qué pasaba

La hoja tenía **alto fijo de 296 mm** y el pie iba **anclado al fondo**. Si el
navegador no le daba a la hoja una página completa de 296 mm (márgenes propios
del diálogo, escala por encima del 100 %, cabeceras y pies activados), el
sobrante caía en una segunda hoja... que solo llevaba el pie. De ahí las dos
hojas con información en una.

### Qué se cambió

| | Antes | Ahora |
|---|---|---|
| alto de la hoja | `296 mm` fijo | el de su contenido |
| pie de página | `position:absolute` al fondo | en flujo, 4 mm tras la firma |
| firma | se omitía si no cabía | siempre va; se ajusta el hueco |
| desborde | `overflow:hidden` (cortaba) | flujo normal |

Como la hoja mide lo que mide su contenido, la holgura sobrante **nunca** puede
colarse en otra página. También se recortó el dibujo de la tarjeta a 38 mm para
que 6 keypads entren con firma en una sola hoja.

### Verificación (PDF generado desde producción, HTTP 200)

| Keypads | Hojas | Contenido |
|---|---|---|
| 1 · 2 · 3 · 4 · 6 | 1 | tarjetas + firma + pie |
| 7 · 8 · 12 | 2 | 6 + resto, firma en la última |
| 13 | 3 | 6 + 6 + 1 |

Probado además con **A4 y Letter, márgenes de 0 y 10 mm, cabeceras y pies
activados, escala 1.1 y A4 horizontal**: en todos los casos el número de hojas
coincide con el contador y no hay ninguna hoja vacía.

## v11 · hoja de aprobación · 2026-12-08

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `5d893896` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/5d893896892cbe9361aea623df728cec438ed544/index.html |
| **Anterior (v10)** | `caacfbdd` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/caacfbdd3097e03f176198b67467f0b3b6f4d00b/index.html |

### 1. Las tarjetas ya muestran el keypad

El fallo estaba en el CSS de impresión: `.print-card .pc-hw svg` pedía
`width:100%`, pero el contenedor `.pc-hw` se quedaba en **0 px de ancho** dentro
de la tarjeta flex. El dibujo existía y se descartaba por falta de ancho. Ahora
el contenedor recibe ancho y alto explícitos:

| Qué | Antes | Ahora |
|---|---|---|
| ancho del contenedor | 0 px | 100% |
| alto del dibujo | 0 px | 46 mm (limitado por `max-height`) |

Cada tarjeta muestra su keypad con la distribución real (Echo 4 botones + dial)
y las etiquetas de cada tecla.

### 2. Medidas reales en el control de escala y en el pie

Se acabó el `16.2 × 13.0 mm` fijo. Ahora se leen del motor y se listan los
tamaños reales del proyecto (hasta 3 distintos):

```
La regla debe medir exactamente 100 mm y las teclas de muestra
15.4 × 11.0 · 15.4 × 9.3 mm, medidas reales de la serie del proyecto.
```

El pie repite las mismas medidas. La escala se verificó midiendo en el PDF:
la regla de 100 mm se renderiza en **104 mm declarados / 104 mm reales** y cada
rectángulo de muestra en su tamaño exacto → **escala 1.000, 1 unidad = 1 mm**.
La hoja sigue siendo A4 (595.9 × 842.9 pt).

### 3. Sin página 2 en blanco

Dos causas juntas: el pie fluía tras las tarjetas empujando el bloque, y no
había control de capacidad. Ahora la hoja mide `296 mm` de alto con el pie
anclado al fondo y el contador sale de un cálculo único:

| Keypads | Páginas | Contador | Firma |
|---|---|---|---|
| 3 | 1 | Página 1 de 1 | sí |
| 6 | 1 | Página 1 de 1 | sí |
| 7 | 2 | Página 1 de 2 · 2 de 2 | en la última |
| 12 | 2 | Página 1 de 2 · 2 de 2 | en la última |

La capacidad real de la hoja es de **6 keypads** (2 filas de 3 columnas con el
dibujo visible). La firma aparece cuando la última hoja deja sitio; si no, va
en una hoja propia en vez de recortarse.

## v10 · modo bloques y ficha técnica · 2026-12-08

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `7650e03f` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/7650e03f61517319703351e2b4841e8e8637af38/index.html |
| **Anterior (v9)** | `0f4e3747` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/0f4e37479abeb5f1109b95caa73e75d167d87a7e/index.html |

### 1. Rótulo de bloque compacto y escalado

Antes imprimía `01 · KP 01 - MASTER · INGRESO · ECHO 4B`: 46 caracteres que se
salían del bloque rojo y se montaban sobre el rótulo vecino. Ahora es
`01 · KP 01 - MASTER`, el nombre se recorta a 18 caracteres y el tamaño de letra
baja lo justo para no pasar de **ancho del bloque − 1.2 mm**.

| Rótulo | Ancho | Bloque | Separación |
|---|---|---|---|
| `01 · KP 01 - MASTER` | 30.21 mm | 31.70 mm | +11.49 mm |
| `02 · KP 02 - SAMMY` | 30.18 mm | 31.70 mm | +11.52 mm |
| `03 · KP 03 - BANO` | 27.80 mm | 31.70 mm | +13.90 mm |
| `04 · KP 04 - UN NOMBRE…` | 31.56 mm | 32.90 mm | escalado |

### 2. Encabezado completo también en modo bloque

El lienzo automático ahora reserva sitio para el rótulo más ancho, no solo para
el contenido. Las 3 líneas azules entran completas dentro del marco rojo:

| Caso | Lienzo | Título | Línea de CAPAS |
|---|---|---|---|
| 1 keypad | 239.3 mm | 4 → 3.56 mm | 2.2 → 1.89 mm |
| 3 keypads | 239.9 mm | 4 → 3.56 mm | 2.2 → 1.89 mm |
| Metropolitan 6 | 244.9 mm | 4 → 3.64 mm | 2.2 → 1.93 mm |

### 3. Conteo real de botones

El subtítulo decía `3 KEYPADS · 3 BOTONES` porque contaba bloques. Ahora cuenta
las teclas reales de cada keypad según su configuración: **`3 KEYPADS · 12
BOTONES`**. En el ejemplo con un Metropolitan de 6 sale `4 KEYPADS · 18 BOTONES`.

### 4. Ficha técnica con los valores del motor

Ya no usa la calibración antigua. Toma la serie del proyecto y lee las medidas
reales:

```
Distribución:        Bloques por keypad
Serie de referencia: Echo · 4 botones + dial
Tecla física:        15.4 × 11.0 mm
Área útil grabado:   13.8 × 7.6 mm  (margen lateral 0.80 mm por lado)
Ranura LED reservada: 2.2 mm arriba + 1.2 mm de aire abajo
Bloque de texto:     hasta 6.6 mm de alto (2 líneas con interlineado 1.22)
```

La distribución se escribe con su nombre (`Bloques por keypad` / `Cavidades
individuales`) y se conservan las tres capas con sus especificaciones de
`#FF0000`, `#0000FF` y `#000000` (fibra 20–30 W, 600–900 mm/s, 1 pasada).

### Verificación

`qa_rotulos.py` mide cada rótulo contra su bloque y contra el vecino: 0
problemas. Regresión completa en verde, 0 `<text>` en el SVG, las 3 capas y la
tabla de medidas en mm sin cambios.

## v9 · símbolos en curvas y marca de versión · 2026-12-06

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `a892e120` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/a892e120ce25f8713112ff5421f2d958a67ff097/index.html |
| **Anterior (v8)** | `2a6f15f1` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/2a6f15f1280dcab6def2dcccc454dd87e8738269/index.html |

### 1. Faltaban glifos: esos textos volvían a salir como `<text>`

La tabla no tenía `¿ ¡ « » € “ ” ‘ ’ …`. Cualquier etiqueta con uno de ellos
—`¿CUÁL?`, `SALA «VIP»`, `DORM “A”`— hacía que `textoACurvas()` devolviera
`null` y el grabado cayera al respaldo `<text>`: justo el caso en que las
letras se ven con la fuente del sistema y no con las curvas Montserrat.
Ahora están los 10 glifos y la tabla pasa de 117 a **127**.

### 2. El SVG ya no se descarga vacío

Al exportar sin keypads, `Math.max()` sobre una lista vacía devolvía
`-Infinity` y el archivo salía con `height="-Infinitymm"`, 0 cavidades y
1 `<text>` suelto. Ahora se usa un lienzo mínimo y la app **avisa** en vez de
descargar una plancha vacía.

### 3. Marca de versión visible

Debajo de «Plantilla 1:1 en milímetros» aparece **`Motor de grabado v9 · curvas`**.
Sirve para confirmar de un vistazo que estás viendo la versión nueva y no un
archivo descargado antes del cambio.

### Cómo saber si un SVG viejo está afectado

Los archivos exportados **antes de v8** tienen el encabezado azul cortado en el
borde derecho (la línea de `CAPAS` termina en `...REFERENCIA · N`). Eso es la
firma del archivo viejo: hay que volver a descargarlo.

## v8 · curvas suaves Montserrat SemiBold y encabezado que no se recorta · 2026-12-06

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `5f87ba37` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/5f87ba37f3939ecae503ab8e6f86e0f0c4918259/index.html |
| **Anterior** | `2aff7739` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/2aff773991f2a7b1a371b71473b54426e45b74f1/index.html |

### 1. Las letras dejaron de ser rombos

El fallo no estaba en los datos: Montserrat ya traía curvas cuadráticas, pero el
emisor del SVG leía **solo el primer punto de control** de cada tramo y tiraba
los otros tres. Con eso una `O` de 4 tramos se dibujaba con 4 vértices: de ahí
los rombos que viste al ampliar. Ahora:

- cada tramo se emite completo, y la tabla se regeneró elevando las
  cuadráticas a **cúbicas exactas** (controles a 2/3 del camino, sin
  aproximación ni muestreo);
- el trazado se instancia en **wght 600 = Montserrat SemiBold** (antes 700);
- se **conservan los avances publicados**, así que `ajustarEtiqueta()` mide
  exactamente igual: la tabla de casos no se movió ni una décima.

| Letra | Curvas | Rectas | Cuadráticas sueltas |
|---|---|---|---|
| O | 32 | 0 | 0 |
| C | 24 | 2 | 0 |
| G | 24 | 5 | 0 |
| Q | 41 | 2 | 0 |
| D | 12 | 4 | 0 |
| B | 18 | 8 | 0 |
| R | 9 | 12 | 0 |
| P | 10 | 9 | 0 |
| S | 34 | 2 | 0 |
| 0 2 3 5 6 8 9 | 24–40 | 0–12 | 0 |

En el SVG completo: **3.291 comandos `C` y cero `Q`**. Desviación medida contra
la fuente original: **0.00025 mm** con letra de 2.6 mm (el láser resuelve
0.01 mm).

### 2. El encabezado azul ya no se sale de la plancha

Las tres líneas de referencia se miden con los glifos reales antes de
dimensionar el lienzo:

- si la plancha automática nace estrecha, se **ensancha** hasta que quepan con
  una reducción máxima del 14 % (piso de legibilidad);
- si aun así no caben, la letra se **reduce proporcionalmente** —ancho y alto—,
  no se comprime solo en X, para que el texto se vea limpio y no condensado.

| Caso | Lienzo | Título | Línea de CAPAS |
|---|---|---|---|
| auto · 4 teclas | 237.2 mm | 4 → 3.5 mm | 2.2 → 1.9 mm |
| auto · 12 teclas | 587.5 mm | completo | completo |
| nombre de proyecto larguísimo | 326.6 mm | completo | completo |
| plancha fija 600 × 400 | 600 mm | completo | completo |

### Regresión

13 layouts sin errores JS · dial bajo las teclas · 0 `<text>` (43 paths) ·
capas `#FF0000` / `#0000FF` / `#000000` · bisel intacto · espacios conservados ·
ningún campo recortado.

## v7 · margen lateral 0.8 mm y esquema sincronizado · 2026-12-06

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `df25f6c9` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/df25f6c97fa05f1d41cad590377a4c8540076054/index.html |
| **Anterior** | `6b757cce` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/6b757cce1e21882a803391773e929a4f6d194080/index.html |

### 1. Margen lateral 1.2 → 0.8 mm en teclas divididas y Dial

En la tecla de 15.4 × 9.3 mm (Dial del Metropolitan, dividida) el ancho útil
pasó de 13.0 a **13.8 mm**. `SAMMY OFF` ya no da alerta: entra en una línea con
la letra a 1.9 mm y compresión en X al 82 %.

Como la compresión sola no bastaba, el ajuste ahora tiene **tres recursos en
orden**: bajar la letra (2.6 → 1.9 mm), comprimir en X (100 % → 82 %) y
**cerrar el tracking** (0.03 → 0.0 · un 2 % extra). Solo si nada de eso
alcanza sale la alerta de desborde, con una tolerancia de 0.05 mm.

| Texto | Letra | Comprime X | Tracking | Ancho / útil | ¿Avisa? |
|---|---|---|---|---|---|
| `SAMMY OFF` | 1.9 mm | 82 % | 0.00 | 13.84 / 13.8 mm | **no** |
| `SAMMY ON` | 1.9 mm | 86 % | 0.03 | 13.80 / 13.8 mm | **no** |
| `ESCENA` | 2.2 mm | — | 0.03 | 13.40 / 13.8 mm | no |
| `SUBIR` | 2.6 mm | — | 0.03 | 12.06 / 13.8 mm | no |
| `SAMMY` ⏎ `ON / OFF` | 1.55 mm | — | 0.03 | 10.51 / 13.8 mm | no |
| `SAMMY ON OFF CINE` | 1.9 mm | 82 % | 0.00 | 24.11 / 13.8 mm | **sí** |

### 2. El grabado no toca el bisel

Medido sobre las curvas reales que van al láser, no sobre la caja teórica:
en las 4 teclas del Dial quedan **0.55 mm** al lado más cercano del bisel y
3.6 mm arriba y abajo. Ninguna tecla toca el borde.

### 3. Esquema Supabase sincronizado

`src/supabase_schema.sql` era la versión buena (traía las 6 columnas del
configurador visual que a la raíz le faltaban). Ahora **raíz y `src/` son
idénticos byte a byte** y coinciden con lo que está vivo en la base:
2 políticas RLS (`projects`, `keypads`, solo `authenticated`, `auth.uid() =
user_id`), RLS activo en las dos tablas y el trigger `trg_keypad_project_owner`
en INSERT y UPDATE.

### Regresión

13 layouts sin errores JS · dial siempre bajo las teclas · 0 `<text>` en el
grabado (42–46 paths vectoriales) · DXF 1:1 · espacios al escribir ·
ningún campo recortado. Capas `#FF0000` corte, `#0000FF` referencia,
`#000000` grabado.

## v6 · grabado medido en milímetros · 2026-12-06

| | SHA | Enlace de descarga |
|---|---|---|
| **Nuevo (en producción)** | `186c2504` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/186c25047d86084a412abc9c24c2f56e3193a7ff/index.html |
| **Anterior** | `100b04e9` | https://raw.githubusercontent.com/beautomation-ec/savant-keypad-studio/100b04e92ba6c80e02c09e5050c7c27e9ead6050/index.html |

### 1. El ancho manda, no el conteo
Fuera el tope de 12/6 caracteres. `ajustarEtiqueta()` mide en mm con los
anchos de glifo reales y decide: baja la letra de 2.6 a 1.9 mm y, si aún no
entra, comprime en X hasta un 18 %. La alerta sale solo cuando ni al 82 %
entra.

| Texto | Tecla | Resultado |
|---|---|---|
| `SAMMY ON` | 15.5 × 12.4 | 1.9 mm · comprime 18 % · **cabe** |
| `SAMMY\nON / OFF` | 15.5 × 12.4 | 1.55 mm · 10.5 mm de 13.1 · **cabe sin comprimir** |
| `SAMMY ON OFF CINE` | 15.5 × 12.4 | 24.9 mm de 13.1 · **no entra, se avisa** |

### 2. Dos líneas por tecla
Enter en el campo crea la segunda línea. Se renderiza con `<tspan>` en los
tres destinos: vista previa, hoja A4 y SVG láser (`#000000`).

### 3. Un solo motor de medición
Había dos: `fitLabel` (factor 0.585) para la previa y `anchoTextoMM` (glifos
reales) para el láser. Por eso la previa decía "no cabe" cuando la máquina sí
grababa. Ahora los dos usan el mismo cálculo.

### 4. Puntuación habilitada
La tabla de glifos ya traía `/ - . + &` (117 glifos) pero la limpieza los
borraba: "ON / OFF" se convertía en "ON OFF". Corregido.

### Reglas de fábrica invariables

- El dial solo existe en el keypad de 4 botones. Marcarlo en 2, 3, 5 o 6 se ignora.
- Juego de inserción 0.10 mm repartido: 0.05 mm por lado.
- Todo el texto del SVG sale como `<path>`: cero fuentes en el archivo del taller.

## Publicar un cambio

```bash
python3 infra/publicar.py --archivo index.html --mensaje "qué cambió"
```

Imprime los enlaces del **nuevo** y del **anterior**. Eso se pega en el chat.

## Reconstruir desde cero

```bash
git clone https://github.com/beautomation-ec/savant-keypad-studio
cd savant-keypad-studio/src
python3 _restore_assets.py     # recupera los renders del build publicado
python3 _font_table.py         # tabla de glifos desde la Montserrat embebida
python3 _build.py              # une los .js → index.html
python3 _bundle_single.py      # incrusta los renders → dist/index.html
```
