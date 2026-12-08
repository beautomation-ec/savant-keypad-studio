# BEAUTOMATION · Savant Metropolitan Keypad Studio

Aplicación web estática para diseñar, aprobar y **fabricar** los grabados de los keypads
**Savant Metropolitan (4 botones + dial)**: previsualización fotorrealista del hardware,
gestión multiproyecto con Supabase (Auth + PostgreSQL + RLS), exportación de plantilla
láser de fibra a escala real 1:1 en milímetros y ficha de aprobación imprimible.

> Autor: BEAUTOMATION · Guayaquil, Ecuador. Stack: HTML5 + Tailwind CDN + Vanilla JS + `@supabase/supabase-js@2`.

---

## 1. Qué incluye

| Módulo | Detalle |
|---|---|
| **Acceso** | Login real con `supabase.auth.signInWithPassword`. Modo **local** (sin nube) para taller sin internet. |
| **Hardware** | Render en SVG del Metropolitan: bisel superior con ventana IR, 4 teclas 2×2 con LED superior, dial con carcasa, arco de 6 puntos y tapa con relieve. Acabados Snow White / Black / Light Almond y conmutador Día / Noche LED. |
| **Proyectos** | CRUD completo (crear, renombrar, eliminar) con selector en cabecera y protección por `auth.uid() = user_id`. |
| **Keypads** | CRUD, duplicar, reordenar, buscador, 20+ unidades por proyecto, barra de progreso y resumen (área de grabado, etiquetas vacías). |
| **Lotes** | Generador de N keypads (prefijo, numeración, acabado, plantillas de etiquetas) e importación pegando desde Excel/CSV. |
| **Exportación láser** | `.svg` en mm reales (`width="600mm"`), con **3 capas**: `#FF0000` corte de jig, `#0000FF` referencia en MDF + regla de control, `#000000` grabado. Tres distribuciones, plancha seleccionable, kerf, marcas de registro y vista previa con zoom. |
| **Producción** | Ficha técnica `.txt` junto al SVG (parámetros, capas, recomendación de fibra). |
| **Aprobación** | Hoja A4 paginada (12 keypads por página) con control de escala 100 mm, casillas de aprobado y línea de firma. `window.print()` → PDF. |
| **Datos** | Sincronización en tiempo real (Supabase Realtime), respaldo JSON y migración de datos locales a la nube. |

---

## 2. Instalación en 3 pasos

### 2.0 Estado actual (ya configurado)
La app viene conectada al proyecto Supabase **"Mis Clientes Bajo Control"**
(`https://kcavsuditigfalenalgn.supabase.co`). Las tablas `projects` y `keypads` ya están creadas
con RLS activo, el trigger de validación de propiedad y la vista `project_summary`.
Solo falta entrar con tu usuario (`Authentication → Users`).

### 2.1 Crear la base de datos (solo si usas otro proyecto)
1. Abre tu proyecto en [Supabase](https://supabase.com) → **SQL Editor** → *New query*.
2. Pega y ejecuta `supabase_schema.sql` (incluido). Es idempotente.
3. En **Authentication → Users → Add user** crea el usuario del integrador.
   Para uso interno desactiva *Enable sign ups*.

### 2.2 Conectar la app
Opción A (permanente, recomendada para GitHub Pages): edita dentro de `index.html` el bloque
`DEFAULT_SUPABASE_URL` / `DEFAULT_SUPABASE_ANON_KEY` (está en la sección de configuración del
script) y publica.

```js
const DEFAULT_SUPABASE_URL = 'https://TU-PROYECTO.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIs...';
```

Opción B (sin tocar código): en la pantalla de acceso pulsa **Configurar credenciales** y pega
URL + anon key. Se guardan en `localStorage` de ese navegador.

### 2.3 Producción (ya desplegado)

| Dato | Valor |
| --- | --- |
| **URL oficial** | https://studio.beautomation.com.ec/ |
| Hosting | GitHub Pages (repo `beautomation-ec/savant-keypad-studio`, rama `main`, raíz) |
| Dominio | CNAME `studio` → `beautomation-ec.github.io` en Cloudflare, **proxy DNS only** (nube gris) |
| HTTPS | Let's Encrypt automático (GitHub Pages) + *Enforce HTTPS* |
| Backend | Supabase `kcavsuditigfalenalgn` |
| Site URL / Redirect | `https://studio.beautomation.com.ec/**` (más `www`, raíz y localhost) |

> **Regla de oro del DNS**: el CNAME de `studio` debe quedar en **DNS only**.
> Con el proxy naranja de Cloudflare, GitHub no puede emitir el certificado y el
> subdominio devuelve *Site not found*.

Repositorio: https://github.com/beautomation-ec/savant-keypad-studio

### 2.4 Volver a publicar tras un cambio
1. Edita `index.html` en local y verifica con `node --check` sobre el bloque `<script>`.
2. En GitHub: **Add file → Upload files** → arrastra `index.html` → *Commit changes*.
3. Pages republica solo en ~30 s (no hay build).

---

## 3. Flujo de trabajo de producción

0. **Etiquetas**: recuerda la regla Savant — 7 caracteres, sin acentos ni símbolos
   (`LUZ`, `NOCHE`, `CORTIN`, `LECTURA`). El contador bajo cada campo avisa si se pasa.
1. **Proyecto**: escribe un nombre de cliente (`Casa Salinas · Punta Carnero`).
2. **Lote**: `+ Lote` → 20 keypads con etiquetas tipo; o `Importar lote` pegando desde Excel.
3. **Ajuste fino**: selecciona cada keypad en la lista, edita nombre/ambiente/etiquetas y acabado.
   El contador bajo cada etiqueta muestra líneas y tamaño real de grabado.
4. **Aprobación**: `Ficha PDF` → imprime al **100 %** (nunca “ajustar a la página”). La primera
   página trae regla de control de 100 mm y tecla de muestra 34 × 15.5 mm para verificar escala.
5. **Corte**: `Exportar SVG láser` → elige plancha y distribución → *descargar*. Importa el SVG en
   LightBurn / EzCad conservando los colores exactos; cada color es una capa con su propia pasada.

### Parámetros por defecto (calibrables en la app)

Medidas **reales** del Savant Metropolitan (WIK-SW… / WIK-LA… / WIK-BK…):

| Parámetro | Valor |
|---|---|
| Chasis completo (A × W × P) | 105.0 × 60.0 × 45.7 mm |
| Ventana Decora visible | 66.8 × 33.3 mm |
| Bisel del sensor de luz | 4.0 × 33.3 mm |
| Tecla individual (rejilla 2×2) | **16.2 × 13.0 mm** |
| Separación entre teclas | 0.8 mm horizontal · 0.6 mm vertical |
| Barra LED de estado | 4.5 × 1.0 mm |
| Altura de texto grabado | 2.0 – 2.4 mm (**máx. 7 caracteres**) |
| Dial giratorio | Ø 30.5 mm |
| Arco de 6 LED indicadores | 4.5 mm de alto |
| Juego de inserción (kerf) | 0.10 mm (ajustable en pasos de 0.05) |
| Plancha por defecto | 600 × 400 mm |

**Regla de grabado Savant** (PDF 009-1358-00): máximo **7 caracteres** por tecla, solo letras,
números y espacios, sin caracteres especiales. La app normaliza la entrada (quita acentos y
símbolos), muestra un contador `n/7` y ajusta el texto automáticamente bajo la barra LED.

Todos los campos son calibrables en pasos de **±0.1 mm** con los botones − / +, para ajustar
tras medir la tecla desmontada con calibre digital antes de cortar el jig.

### Recomendación de capas y máquina

| Color | Capa | Operación | Material |
|---|---|---|---|
| `#FF0000` | `1_CORTE_JIG_FF0000` | Corte | MDF 6 mm o acrílico 3 mm (jig guía) |
| `#0000FF` | `2_REFERENCIA_MDF_0000FF` | Marcado | MDF (texto y regla de control) |
| `#000000` | `3_GRABADO_TECLAS_000000` | Grabado | Teclas Savant; fibra 20–30 W, ~600–900 mm/s, 1 pasada |

---

## 4. Estructura del HTML

`index.html` es autocontenido (un solo archivo). Secciones internas:

```
<style>      design system + hardware + estilos de impresión A4
<div id="authScreen">   login Supabase / modo local
<div id="appScreen">    workspace de 3 columnas (editor · preview · proyecto)
<div id="svgModal">     exportación láser con vista previa
<div id="printSheet">   hoja de aprobación inyectada en runtime
<script>      CONFIG → estado → render SVG → auth → DB → CRUD → SVG → print
```

Edición del código: el script está dividido por comentarios numerados (1 CONFIG, 4 RENDER,
6 AUTH, 7 DATA, 12 EXPORT, 13 PRINT). Los archivos `app.js`, `app_2.js` y `app_3.js` del
workspace son las fuentes que se inyectan en `index.html`; si editas el HTML directamente
basta con mantener el orden.

---

## 5. Notas de seguridad

- **`user_id` no tiene default**: el trigger de auto-relleno fue retirado a propósito
  (el orden lo maneja la app con `position_order`). Al insertar por SQL o por un script
  externo hay que enviar `user_id` explícito, o Postgres responde `42501` por RLS.
- La `anon key` es pública por diseño: **toda** la protección viene de RLS (`auth.uid() = user_id`)
  más el trigger que impide asociar keypads a proyectos de otro usuario.
- No se guardan contraseñas: solo el refresh token que administra `supabase-js`.
- El modo local guarda datos en `localStorage`; usa *Respaldo JSON* y la migración asistida al
  entrar con una cuenta en la nube.

---

## 6. Checklist de taller

- [ ] Regla de control impresa mide 100 mm exactos.
- [ ] Tecla de muestra 34 × 15.5 mm coincide con la tecla física.
- [ ] El SVG abre en mm (no en px) y las 3 capas conservan sus colores.
- [ ] Etiquetas revisadas una a una con el cliente (sin abreviaturas ambiguas).
- [ ] Hoja de aprobación firmada archivada junto a la orden de producción.

---

## 7. Publicación

### Producción actual
**https://studio.beautomation.com.ec/** — GitHub Pages + dominio propio.
Ver §2.3 para el detalle de DNS y HTTPS.

### Opción A · Vercel (respaldo, 30 segundos)
1. Entra a [vercel.com/new](https://vercel.com/new) → pestaña **Deploy** (sin Git).
2. Arrastra la carpeta `beautomation` (contiene `index.html`, `vercel.json`, `README.md`).
3. Project name: `savant-keypad-studio` → **Deploy**.
4. Si se usa, agregar esa URL a *Site URL* y *Redirect URLs* en Supabase.

### Opción B · GitHub Pages desde cero
1. Repo público, subir `index.html` **en la raíz** (no dentro de una carpeta).
2. Settings → Pages → *Deploy from a branch* → `main` → `/ (root)` → Save.
3. Settings → Pages → *Custom domain* → `studio.beautomation.com.ec` → Save → **Enforce HTTPS**.
4. En Cloudflare: `CNAME studio → beautomation-ec.github.io` con proxy **DNS only**.

### Opción C · Prueba local / taller sin internet
```bash
cd beautomation
python3 -m http.server 8099     # luego abre http://localhost:8099
```
