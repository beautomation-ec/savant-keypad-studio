/* =====================================================================
   MÓDULO TALLER · v2
   1) Geometría real de teclas (ancha 33.3 / dividida 16.2) por layout
   2) Límites de grabado por ancho de tecla + soporte de tildes y Ñ
   3) Jig con contorno real y chaflán poka-yoke
   4) Texto → curvas con la Montserrat embebida (sin CDN)
   5) Importación por lotes con columnas nuevas y retrocompatibilidad
   Se carga después de app_3.js y envuelve las funciones del bundle.
   ===================================================================== */

/* --- medidas físicas de tecla (mm) ---------------------------------- */
const KEY_WIDE = 33.3;   // tecla ancha: ancho útil completo de la apertura Decora
const KEY_HALF = 16.2;   // tecla dividida: media apertura

/* --- 1. teclas reales de un keypad, en mm y en orden de lectura ------- */
function aperturaUtil(sKey) {
  const SR = seriesOf(sKey);
  return (SR && SR.openW) || KEY_WIDE;
}

function teclasReales(kp) {
  const sKey = (kp && kp.series) || 'metropolitan';
  const SR = seriesOf(sKey);
  const cfg = Number(kp && kp.btn_config) || 4;
  /* el dial solo existe en la versión de 4 botones (regla del catálogo) */
  const pideDial = (kp && kp.has_dial === undefined) ? SR.dial : !!(kp && kp.has_dial);
  const dial = pideDial && !!SR.dial && (typeof dialAllowed === 'function' ? dialAllowed(SR.key, cfg) : cfg === 4);
  const rects = btnRects(sKey, cfg, null, dial);   // ya vienen en milímetros
  const util = aperturaUtil(sKey);
  const teclas = rects.map((r, i) => ({
    x: Math.round(r.x * 100) / 100, y: Math.round(r.y * 100) / 100,
    w: Math.round(r.w * 100) / 100, h: Math.round(r.h * 100) / 100, i
  }));
  const x0 = Math.min(...teclas.map(t => t.x));
  teclas.forEach(t => { t.x = Math.round((t.x - x0) * 100) / 100; });
  /* ancha = ocupa más de 3/4 de la apertura útil; dividida = media tecla.
     Se clasifica con el ancho real de cada serie (Echo 15.4, Ascend 31.7) */
  /* ancha = la tecla ocupa la fila completa (no comparte fila con otra) */
  teclas.forEach(t => {
    const socias = teclas.filter(o => Math.abs(o.y - t.y) < 0.01);
    t.ancha = socias.length === 1 && t.w > 24;
  });
  return { teclas, dial, cfg, sKey, SR, util };
}

/* --- 2. límite por ANCHO REAL, no por conteo de caracteres ---------- */
/* Antes: 12 caracteres en tecla ancha y 6 en dividida. Eso bloqueaba
   "SAMMY ON" (9 caracteres, ≈12 mm) en una tecla dividida de 15.4 mm, que
   cabe perfectamente. Ahora el tope es solo una red de seguridad contra
   desbordes absurdos: lo que manda es el ancho medido en milímetros. */
const CARACTERES_RED_SEGURIDAD = 24;

function limiteTecla(ancha) { return CARACTERES_RED_SEGURIDAD; }

/* ¿esta etiqueta entra en esta tecla? Devuelve el plan completo */
function validarEtiquetaEnTecla(texto, tecla) {
  const w = (tecla && tecla.w) || 16.2;
  const h = (tecla && tecla.h) || 13.0;
  const plan = ajustarEtiqueta(texto, w, h, ALTO_MAX_TECLA);
  return Object.assign(plan, {
    cabe: plan.estado !== 'error',
    teclaW: w, teclaH: h
  });
}

/* ancho útil de grabado: ancho real de la tecla menos 1.2 mm por lado */
function anchoUtilTecla(t) {
  const w = (t && typeof t === 'object') ? t.w : (t ? KEY_WIDE : KEY_HALF);
  return Math.max(4, w - 2.4);
}

/* --- 3. chaflán poka-yoke: esquina superior derecha ------------------ */
function pokaYokePath(x, y, w, h, ch) {
  const c = Math.max(0.5, Math.min(ch == null ? 1.2 : ch, Math.min(w, h) / 4));
  return `M${nf(x + c)} ${nf(y)}H${nf(x + w - c)}L${nf(x + w)} ${nf(y + c)}`
    + `V${nf(y + h)}H${nf(x)}V${nf(y + c)}Z`;
}

/* el juego de inserción se reparte: media holgura por lado */
function mitadJuego(kerf) { return (Number(kerf) || 0) / 2; }

function cavidadJig(x, y, w, h, kerf) {
  const hk = mitadJuego(kerf);
  const W = w + hk * 2, H = h + hk * 2;
  return { d: pokaYokePath(x - hk, y - hk, W, H, Math.min(1.2, Math.min(W, H) / 4)), W, H };
}

/* --- 4. texto → curvas con la Montserrat embebida ------------------- */
function tieneGlifos() {
  return typeof GLIFOS !== 'undefined' && GLIFOS && GLIFOS.g && GLIFOS.upem;
}

function anchoTextoMM(texto, altoMM, tracking, escalaX) {
  const sx = Math.max(0.5, escalaX == null ? 1 : escalaX);
  const str = String(texto == null ? '' : texto).toUpperCase();
  if (!tieneGlifos()) return str.length * altoMM * 0.62 * sx;
  const upem = GLIFOS.upem, esc = altoMM / (0.72 * upem);
  const t = tracking == null ? 0.03 : tracking;
  const w = [...str].reduce((a, ch) => a + ((GLIFOS.g[ch] || { a: 0 }).a) * esc, 0);
  return (w + t * altoMM * Math.max(0, str.length - 1)) * sx;
}

/* texto anclado al centro en (cx, cy); cy es la línea base */
function textoACurvas(texto, cx, cy, altoMM, opciones) {
  if (!tieneGlifos()) return null;
  const str = String(texto == null ? '' : texto).toUpperCase();
  if (!str.trim()) return '';
  const upem = GLIFOS.upem, esc = altoMM / (0.72 * upem);
  const track = (opciones && opciones.tracking != null) ? opciones.tracking : 0.03;
  const glifos = [...str].map(ch => GLIFOS.g[ch] || null);
  if (glifos.some(g => !g)) return null;          // carácter sin glifo: no inventar

  /* sx comprime la línea en X sin tocar la altura: así "SAMMY ON" entra en una
     tecla dividida sin reducir la letra, igual que el software oficial */
  const sx = Math.max(0.5, (opciones && opciones.escalaX) || 1);
  const anchos = glifos.map(g => g.a * esc * sx);
  const total = anchos.reduce((a, b) => a + b, 0) + track * altoMM * sx * Math.max(0, glifos.length - 1);
  let x = (opciones && opciones.anclaje === 'inicio') ? cx : cx - total / 2;
  let d = '';
  const px = v => nf(x + v * esc, 3);
  const py = v => nf(cy - v * esc, 3);
  glifos.forEach((g, idx) => {
    g.p.forEach(seg => {
      switch (seg[0]) {
        case 'M': d += `M${px(seg[1])} ${py(seg[2])}`; break;
        case 'L': d += `L${px(seg[1])} ${py(seg[2])}`; break;
        /* La tabla actual ya viene en cúbicas (Montserrat SemiBold elevada de
           cuadrática a cúbica de forma exacta), así que este es el camino
           normal. El caso 'Q' se conserva por si entra una tabla antigua:
           admite varios puntos de control, como los emite el TrueType. */
        case 'C': d += `C${px(seg[1][0])} ${py(seg[1][1])} ${px(seg[2][0])} ${py(seg[2][1])} ${px(seg[3][0])} ${py(seg[3][1])}`; break;
        case 'Q': {
          const pts = Array.isArray(seg[1][0]) ? seg[1] : [seg[1]];
          const fin = seg[2];
          let desde = null;
          pts.forEach((c, i) => {
            const hasta = (i === pts.length - 1) ? fin : [(c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2];
            d += `Q${px(c[0])} ${py(c[1])} ${px(hasta[0])} ${py(hasta[1])}`;
            desde = hasta;
          });
          break;
        }
        case 'Z': d += 'Z'; break;
        default: break;
      }
    });
    x += anchos[idx] + track * altoMM * sx;
  });
  return d;
}

/* =====================================================================
   4c. MOTOR DE TEXTO ÚNICO (medido en milímetros reales)
   ---------------------------------------------------------------------
   Una sola función decide, para una tecla concreta:
     · cuántas líneas hay (el usuario manda con Enter)
     · qué altura de letra se usa (2.6 → 1.9 mm; 1.45–1.55 si son 2 líneas)
     · si hace falta comprimir en X (hasta 82 %) antes de dar error

   Todo se mide en mm con los anchos de glifo reales de la Montserrat
   embebida, así que "SAMMY ON" (≈12 mm) cabe en una tecla dividida de
   15.4 mm sin recortar caracteres ni avisar en falso.

   `estado`:
     ok        entra sin tocar nada
     comprime  entra comprimiendo hasta 18 % en X (no es un error)
     error     ni comprimiendo al 82 % entra: hay que acortar
   ===================================================================== */
const ALTO_MAX_TECLA = 2.6;       /* letra máxima en tecla ancha           */
const ALTO_MIN_TECLA = 1.9;       /* piso absoluto de la letra             */
const ALTO_2LINEAS_MAX = 1.55;    /* techo del rango pedido para 2 líneas  */
const ALTO_2LINEAS_MIN = 1.45;
const ESCALA_X_MIN = 0.82;        /* compresión horizontal máxima (18 %)   */
/* Cuando la compresión al 82 % no alcanza, se aprieta el espaciado entre
   letras antes que encoger más la letra: es lo que hace el software oficial.
   A 1.9 mm y 82 %, "SAMMY OFF" queda a 0.4 mm del ancho útil; con el tracking
   reducido entra sin tocar los 0.8 mm de margen lateral. */
const TRACKING_NORMAL = 0.03;
const TRACKING_MIN = 0.0;
/* Tolerancia de medición: por debajo de 0.05 mm no se marca desborde. Es menos
   que el juego del láser (0.10 mm) y el texto sigue dejando 0.78 mm de aire
   contra el bisel de la tecla. Sin esto, "SAMMY OFF" en el Dial se quedaba a
   0.04 mm del ancho útil y saltaba una alerta que el taller no puede usar. */
const TOLERANCIA_DESBORDE_MM = 0.05;
const MARGEN_LATERAL_TECLA = 0.8; /* aire a cada lado de la tecla, en mm   */
const INTERLINEADO = 1.22;

/* separa "SAMMY\nON / OFF" en líneas limpias, sin vacías ni de más */
function partirLineas(texto) {
  return String(texto == null ? '' : texto)
    .split(/\r?\n/)
    .map(l => l.replace(/ {2,}/g, ' ').replace(/^ +| +$/g, ''))
    .filter(Boolean)
    .slice(0, 2);
}

/* ancho útil de grabado de una tecla, en mm */
function anchoUtilDeTecla(w) {
  return Math.max(4, Number(w) - MARGEN_LATERAL_TECLA * 2);
}

/* alto útil: debajo de la ranura LED y con aire arriba y abajo */
function altoUtilDeTecla(h) {
  return Math.max(2.6, Number(h) - 4.4);
}

/* ajusta UNA línea: mayor alto que entra, comprimiendo si hace falta */
function ajustarLinea(linea, anchoUtil, altoMax) {
  const w1 = anchoTextoMM(linea, 1);            /* ancho a 1 mm de alto */
  if (!linea || w1 <= 0) return { alto: altoMax, escalaX: 1, ancho: 0 };
  const natural = anchoUtil / w1;               /* alto que entraría sin comprimir */
  if (natural >= altoMax) {
    return { alto: altoMax, escalaX: 1, tracking: TRACKING_NORMAL, ancho: anchoTextoMM(linea, altoMax) };
  }
  if (natural >= ALTO_MIN_TECLA) {
    const alto = Math.floor(natural * 10) / 10;
    return { alto, escalaX: 1, tracking: TRACKING_NORMAL, ancho: anchoTextoMM(linea, alto) };
  }
  /* ni al alto mínimo entra: se comprime en X hasta el 82 % y, si aún no
     alcanza, se aprieta el tracking antes de dar error */
  const alto = ALTO_MIN_TECLA;
  const anchoAlMinimo = anchoTextoMM(linea, alto);
  const escalaX = Math.max(ESCALA_X_MIN, anchoUtil / anchoAlMinimo);
  let ancho = anchoAlMinimo * escalaX;
  let tracking = TRACKING_NORMAL;
  if (ancho > anchoUtil + 1e-6) {
    /* se resuelve el tracking teniendo en cuenta que luego se comprime en X:
       el ancho final es (base + tracking·alto·n) · escalaX */
    const n = Math.max(1, String(linea).length - 1);
    const base = anchoTextoMM(linea, alto, 0);
    const capacidad = anchoUtil / escalaX;      /* ancho permitido ANTES de comprimir */
    tracking = Math.max(TRACKING_MIN,
      Math.min(TRACKING_NORMAL, (capacidad - base) / (alto * n)));
    ancho = anchoTextoMM(linea, alto, tracking) * escalaX;
  }
  return { alto, escalaX, tracking, ancho };
}

/**
 * Calcula cómo se graba una etiqueta dentro de una tecla.
 * @param {string} texto     etiqueta, puede traer salto de línea
 * @param {number} w         ancho de la tecla en mm
 * @param {number} h         alto de la tecla en mm
 * @param {number} altoNom   altura nominal deseada (por defecto 2.6)
 */
function ajustarEtiqueta(texto, w, h, altoNom) {
  const lineas = partirLineas(texto);
  const anchoUtil = anchoUtilDeTecla(w);
  const altoUtil = altoUtilDeTecla(h);
  const altoMax = Math.min(ALTO_MAX_TECLA, altoNom || ALTO_MAX_TECLA);

  if (!lineas.length) {
    return { lineas: [], alto: altoMax, escalaX: 1, lineH: 0, anchoUtil, altoUtil,
             necesitaCompresion: false, estado: 'vacio', aviso: '' };
  }

  if (lineas.length === 1) {
    const r = ajustarLinea(lineas[0], anchoUtil, altoMax);
    const comprime = r.escalaX < 0.995;
    const noEntra = r.ancho > anchoUtil + TOLERANCIA_DESBORDE_MM;
    return {
      lineas, alto: r.alto, escalaX: r.escalaX, tracking: r.tracking, lineH: r.alto * INTERLINEADO,
      anchoUtil, altoUtil, ancho: r.ancho,
      necesitaCompresion: comprime,
      estado: noEntra ? 'error' : (comprime ? 'comprime' : 'ok'),
      aviso: noEntra
        ? `no entra ni comprimiendo al ${Math.round(ESCALA_X_MIN * 100)} %: acorta el texto`
        : (comprime ? `se comprime ${Math.round((1 - r.escalaX) * 100)} % para entrar` : '')
    };
  }

  /* --- dos líneas: el alto que entra en alto Y en ancho --- */
  let alto = Math.min(ALTO_2LINEAS_MAX, altoMax);
  while (alto > ALTO_2LINEAS_MIN) {
    const cabeAlto = alto * INTERLINEADO * 2 <= altoUtil;
    const cabeAncho = lineas.every(l => anchoTextoMM(l, alto) <= anchoUtil);
    if (cabeAlto && cabeAncho) break;
    alto = Math.round((alto - 0.05) * 10) / 10;
  }
  let escalaX = 1;
  if (lineas.some(l => anchoTextoMM(l, alto) > anchoUtil)) {
    escalaX = Math.max(ESCALA_X_MIN,
      Math.min(...lineas.map(l => anchoUtil / Math.max(1e-6, anchoTextoMM(l, alto)))));
  }
  const comprime = escalaX < 0.995;
  const anchoMax = Math.max(...lineas.map(l => anchoTextoMM(l, alto) * escalaX));
  const totalAlto = alto * INTERLINEADO * 2;
  const noEntra = anchoMax > anchoUtil + TOLERANCIA_DESBORDE_MM || totalAlto > altoUtil + TOLERANCIA_DESBORDE_MM;
  return {
    lineas, alto, escalaX, lineH: alto * INTERLINEADO,
    anchoUtil, altoUtil, ancho: anchoMax,
    necesitaCompresion: comprime,
    estado: noEntra ? 'error' : (comprime ? 'comprime' : 'ok'),
    aviso: noEntra
      ? `no entra ni comprimiendo al ${Math.round(ESCALA_X_MIN * 100)} %: acorta el texto`
      : (comprime ? `se comprime ${Math.round((1 - escalaX) * 100)} % para entrar` : '')
  };
}

/* --- 4d. la vista previa del hardware mide igual que el láser ------- */
/* fitLabel (app.js) medía con un factor fijo de 0.585 caracteres/altura y
   no entendía los saltos de línea. Resultado: la previa avisaba "no cabe"
   cuando el grabado real sí entraba, y las 2 líneas se veían distintas en
   pantalla y en el SVG. Aquí se reemplaza por la medición en milímetros. */
var _fitLabelOriginal = fitLabel;
fitLabel = function (text, availW, availH, baseSize) {
  const medir = (t, alto) => {
    if (tieneGlifos()) return anchoTextoMM(t, alto);
    return String(t || '').length * alto * 0.585;
  };
  const explicitas = String(text == null ? '' : text).split(/\r?\n/)
    .map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 2);

  if (!explicitas.length) return { lines: [], size: baseSize };

  if (explicitas.length > 1) {
    let alto = baseSize;
    const entra = (a) => explicitas.every(l => medir(l, a) <= availW) && a * 1.22 * 2 <= availH;
    while (alto > 1.15 && !entra(alto)) alto = +(alto - 0.05).toFixed(2);
    return { lines: explicitas, size: alto };
  }

  const una = [explicitas[0]];
  let alto = baseSize;
  const entra1 = (a) => una[0] && medir(una[0], a) <= availW && a * 1.22 <= availH;
  while (alto > 1.15 && !entra1(alto)) alto = +(alto - 0.05).toFixed(2);
  return { lines: una, size: alto };
};

/* compatibilidad: el resto del código sigue pidiendo un alto de letra */
function altoLetra(texto, anchoUtil, altoNominal) {
  const lineas = partirLineas(texto);
  const util = Math.max(1, anchoUtil);
  const altoMax = Math.min(ALTO_MAX_TECLA, altoNominal || ALTO_MAX_TECLA);
  if (!lineas.length) return altoMax;
  return Math.min(altoMax,
    Math.min(...lineas.map(l => util / Math.max(1e-6, anchoTextoMM(l, 1)))));
}

/* --- 5. grabado de tecla: una o dos líneas, medidas en mm ---------- */
/* Emite SIEMPRE curvas en #000000 (capa de grabado). Si por algún motivo
   faltara la tabla de glifos, cae a <text>/<tspan> con coordenadas en mm. */
function glifoAFallback(linea, cx, baseY, alto, escalaX) {
  const esc = escalaX && escalaX < 0.999
    ? ` textLength="${nf(anchoTextoMM(linea, alto))}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<text x="${nf(cx)}" y="${nf(baseY)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif"`
    + ` font-weight="bold" font-size="${nf(alto, 2)}" fill="#000000"${esc}>${escapeXml(linea)}</text>`;
}

/**
 * Dibuja la etiqueta de una tecla en coordenadas del SVG de salida.
 * @param {number} x,y,w,h  cavidad de la tecla en mm
 * @param {string} text     etiqueta (admite \n para 2 líneas)
 * @param {object} spec     { icon, align }
 * @param {number} fontMM   altura nominal de letra
 */
const _engraveBase = laserKeyEngraving;
laserKeyEngraving = function (x, y, w, h, text, spec, fontMM) {
  const iconK = spec && spec.icon && spec.icon !== 'none' ? spec.icon : '';
  const TXT = String(text || '').toUpperCase();
  const lineas = partirLineas(TXT);
  let out = '';

  if (iconK) {
    /* con ícono: el ícono arriba y el texto debajo, también en 2 líneas */
    const d = Math.min(h * 0.40, 4.2, w * 0.34);
    const plan = ajustarEtiqueta(TXT, w, h * 0.55, Math.max(1.3, h * 0.20));
    const gap = Math.max(0.6, d * 0.16);
    const bloqueTxt = plan.lineas.length ? plan.lineH * plan.lineas.length : 0;
    const blockH = d + (bloqueTxt ? gap + bloqueTxt : 0);
    const top = y + Math.max(0.6, (h - blockH) / 2);
    out += laserIcon(iconK, x + w / 2, top + d / 2, d) + '\n';
    if (plan.lineas.length) {
      const base0 = top + d + gap + plan.alto * 0.86;
      plan.lineas.forEach((ln, i) => {
        const liY = base0 + i * plan.lineH;
        const c = textoACurvas(ln, x + w / 2, liY, plan.alto, { escalaX: plan.escalaX, tracking: plan.tracking });
        out += (c == null)
          ? glifoAFallback(ln, x + w / 2, liY, plan.alto, plan.escalaX) + '\n'
          : `<path d="${c}" fill="#000000"/>\n`;
      });
    }
    return out;
  }

  /* sin ícono: el bloque de texto se centra en el alto útil de la tecla */
  const plan = ajustarEtiqueta(TXT, w, h, fontMM);
  if (!plan.lineas.length) return '';

  /* alto útil real, medido igual que en el motor */
  const ledTop = 2.2;                    /* franja de la ranura LED */
  const yUtil = y + ledTop;
  const hUtil = Math.max(2.4, h - ledTop - 1.2);
  const altoTotal = plan.lineas.length * plan.lineH;
  const y0 = yUtil + Math.max(0, (hUtil - altoTotal) / 2);

  plan.lineas.forEach((ln, i) => {
    /* línea base: 86 % del alto del renglón, centrado en su caja */
    const liY = y0 + plan.alto * 0.86 + i * plan.lineH;
    const c = textoACurvas(ln, x + w / 2, liY, plan.alto, { escalaX: plan.escalaX, tracking: plan.tracking });
    out += (c == null)
      ? glifoAFallback(ln, x + w / 2, liY, plan.alto, plan.escalaX) + '\n'
      : `<path d="${c}" fill="#000000"/>\n`;
  });
  return out;
};

/* --- 6. tarjetas de grabado: límite y ayuda según ancho de tecla ----- */
function metaTeclasEditor() {
  const sKey = ($('kpSeries') || {}).value || 'metropolitan';
  const cfg = Number(($('kpCfg') || {}).value) || 4;
  const dial = $('kpDial') ? $('kpDial').checked : false;
  return teclasReales({ series: sKey, btn_config: cfg, has_dial: dial, labels: [] }).teclas;
}

const LIMITE_MAX_ABSOLUTO = 12;

/* --- 11. Ajuste fino: los números siguen al layout activo ------------- */
/* Antes quedaban clavados en 16.2 × 13.0 y no reflejaban la tecla real.
   Estos dos campos son la medida de FÁBRICA de la tecla en el layout activo
   (33.3 mm en tecla ancha, 16.2 mm en dividida, 15.4 × 9.3 en el modo dial).
   Si el usuario los tocó a mano, se respeta su valor y se avisa. */
const _CAL_FABRICA = { w: 0, h: 0 };

function teclaReferenciaLayout() {
  const sKey = ($('kpSeries') || {}).value || 'metropolitan';
  const cfg = Number(($('kpCfg') || {}).value) || 4;
  const dial = $('kpDial') ? $('kpDial').checked : false;
  const tr = teclasReales({ series: sKey, btn_config: cfg, has_dial: dial }).teclas;
  if (!tr.length) return null;
  /* la tecla ancha manda: es la que define el ancho nominal de la serie */
  const anchas = tr.filter(t => t.ancha);
  const ref = anchas.length ? anchas[0] : tr[0];
  const anchos = [...new Set(tr.map(t => t.w))];
  return { w: ref.w, h: ref.h, anchoVariable: anchos.length > 1, anchos, teclas: tr };
}

function syncCalibracionAlLayout() {
  const ref = teclaReferenciaLayout();
  if (!ref) return;
  const wEl = $('calW'), hEl = $('calH');
  const nota = $('calibLayoutNote');
  /* todavía no hay medida de fábrica registrada: nada puede estar "tocado" */
  const iniciado = _CAL_FABRICA.w > 0 && _CAL_FABRICA.h > 0;
  const tocado = iniciado && (
    Math.abs((parseFloat(wEl?.value) || 0) - _CAL_FABRICA.w) > 0.05
    || Math.abs((parseFloat(hEl?.value) || 0) - _CAL_FABRICA.h) > 0.05);
  if (!tocado) {
    if (wEl) wEl.value = String(Math.round(ref.w * 10) / 10);
    if (hEl) hEl.value = String(Math.round(ref.h * 10) / 10);
    _CAL_FABRICA.w = Math.round(ref.w * 10) / 10;
    _CAL_FABRICA.h = Math.round(ref.h * 10) / 10;
  }
  if (nota) {
    const medida = ref.anchoVariable
      ? `${nf(ref.anchos[0], 1)} mm (ancha) y ${nf(Math.min(...ref.anchos), 1)} mm (dividida)`
      : `${nf(ref.w, 1)} mm`;
    nota.textContent = `Layout activo: tecla de ${medida} × ${nf(ref.h, 1)} mm de alto.`
      + (tocado ? ' Estás usando un valor propio; se respeta.' : '');
    nota.classList.toggle('warn', tocado);
  }
}

function syncLabelLimits() {
  const teclas = metaTeclasEditor();
  for (let i = 1; i <= 6; i++) {
    const el = $('btn' + i);
    if (!el) continue;
    const t = teclas[i - 1];
    /* el maxlength nativo es solo una red contra pegados absurdos: nunca debe
       bloquear el teclado a media palabra (era la causa de que no se pudiera
       ni escribir un espacio). El límite real es el ancho en milímetros. */
    if (el.maxLength !== 48) el.maxLength = 48;
    el.dataset.max = String(CARACTERES_RED_SEGURIDAD);
    el.dataset.ancha = t && t.ancha ? '1' : '0';
    const card = el.closest('.key-card');
    if (card) {
      const num = card.querySelector('.kc-num');
      if (num && t) {
        const fila = [...new Set(teclas.map(k => k.y))].indexOf(t.y) + 1;
        const mismaFila = teclas.filter(k => k.y === t.y);
        const pos = mismaFila.length > 1
          ? (mismaFila.indexOf(t) === 0 ? 'Izquierda' : 'Derecha')
          : 'Ancha';
        num.textContent = `${i} · F${fila} · ${pos} · ${nf(t.w, 1)}`;
      }
    }
  }
  actualizarContadores();
}

/* --- 7. tildes y Ñ: se elimina el NFD que las borraba ---------------- */
if (typeof sanitizeLabel === 'function') {
  /* Sanitiza una etiqueta.
     - SIN recortar los extremos: el espacio que acabas de teclear tiene que
       sobrevivir, si no "Sammy OFF" se convierte en "SammyOFF".
     - SIN cortar por el tope: cortar mientras se escribe rompe palabras;
       el tope se aplica al salir del campo y al guardar.
     - Los espacios repetidos sí se colapsan, pero el último se conserva. */
  sanitizeLabel = function (v, el, alEscribir) {
    /* el salto de línea es un carácter válido: separa las 2 líneas de la tecla */
    /* la tabla de glifos incluye / - . + & (117 glifos): se permiten, porque
       "ON / OFF" es una etiqueta típica y antes se convertía en "ON OFF" */
    let s = String(v == null ? '' : v)
      .replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ \/\-.+&\n]/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n');
    if (quitarAcentos()) {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Ñ/g, 'N').replace(/ñ/g, 'n');
    }
    if (alEscribir) return s;                 /* se respeta tal cual se escribe */
    /* al salir del campo: se limpian los bordes de cada línea, sin recortar
       por número de caracteres (el ancho real decide si entra o no) */
    return partirLineas(s).join('\n');
  };
}

function quitarAcentos() {
  const el = $('chkSinAcentos');
  return !!(el && el.checked);
}

/* --- 8. comentario para la app sobre el límite por tecla ------------- */
/* Enter en una etiqueta = segunda línea, nunca "enviar" */
function enterEtiqueta(ev) {
  if (ev.key !== 'Enter') return;
  ev.stopPropagation();
  const el = ev.target;
  if (partirLineas(el.value).length >= 2) {
    /* ya hay 2 líneas: Enter no agrega una tercera */
    ev.preventDefault();
    return;
  }
  ev.preventDefault();
  const ini = el.selectionStart, fin = el.selectionEnd;
  el.value = el.value.slice(0, ini) + '\n' + el.value.slice(fin);
  el.selectionStart = el.selectionEnd = ini + 1;
  normalizeInput(el);
}

function actualizarContadores() {
  const teclas = metaTeclasEditor();
  teclas.forEach((t, i) => {
    const el = $('btn' + (i + 1));
    const out = document.querySelector(`[data-counter="btn${i + 1}"]`);
    if (!el || !out) return;
    const v = partirLineas(el.value).join('\n');
    const plan = validarEtiquetaEnTecla(v, t);
    let txt;
    let aviso = false;

    if (!plan.lineas.length) {
      txt = 'sin grabado';
    } else {
      /* el conteo de caracteres ya no es el límite: es solo un dato */
      const nL = plan.lineas.length;
      const comprime = plan.escalaX < 0.995;
      const anchoTxt = `${nf(plan.ancho, 1)} / ${nf(plan.anchoUtil, 1)} mm`;
      txt = `${nL} línea${nL > 1 ? 's' : ''} · letra ${nf(plan.alto, 2)} mm`
        + ` · ancho ${anchoTxt}`
        + (comprime ? ` · comprime ${Math.round((1 - plan.escalaX) * 100)} %` : '');
      if (plan.estado === 'error') {
        txt += ' · NO ENTRA: acorta el texto';
        aviso = true;
      }
    }
    out.textContent = txt;
    out.classList.toggle('hint-warn', aviso);
  });

  const lt = $('labelsTitle');
  if (lt) {
    const sKey = ($('kpSeries') || {}).value || 'metropolitan';
    const cfg = Number(($('kpCfg') || {}).value) || 4;
    const dial = $('kpDial') ? $('kpDial').checked : false;
    lt.textContent = `Grabado por tecla · ${seriesOf(sKey).name} ${cfg}${dial ? ' + dial' : ''} · ${teclas.length} tecla${teclas.length > 1 ? 's' : ''}`;
  }
}

/* --- 9. exportación: cavidades reales + curvas ----------------------- */
/* convierte cualquier <text> que quede en el SVG (rótulos de referencia,
   numeración de teclas) a <path>: el taller no debe recibir fuentes */
function textosSVGaCurvas(svg) {
  if (!tieneGlifos()) return svg;
  return svg.replace(/<text\b([^>]*)>([^<]*)<\/text>/g, (m, attrs, contenido) => {
    const get = (k) => {
      const r = new RegExp(k + '="([^"]*)"').exec(attrs);
      return r ? r[1] : null;
    };
    const x = parseFloat(get('x')), y = parseFloat(get('y'));
    const fs = parseFloat(get('font-size')) || 2.2;
    /* compresión en X que dejó marcada el ajuste del encabezado */
    const sx = Math.min(1, Math.max(0.2, parseFloat(get('data-escala-x')) || 1));
    const txt = String(contenido)
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    if (!Number.isFinite(x) || !Number.isFinite(y) || !txt.trim()) return m;
    /* el anclaje del SVG usa la línea base; el nuestro también */
    const d = textoACurvas(txt, x, y, fs, { tracking: 0.02, anclaje: 'inicio', escalaX: sx });
    if (!d) return m;                       // sin glifo: se conserva el texto
    const fill = get('fill') || '#0000FF';
    return `<path d="${d}" fill="${fill}"/>`;
  });
}

/* --- 9b. encabezado azul: nunca se sale por la derecha -----------------
   Las líneas de referencia (título, proyecto y la de CAPAS) se miden con los
   anchos reales de glifo y, si no caben en el ancho interior de la plancha
   (lienzo − margen × 2), se escalan en X lo justo para entrar. Así la línea
   de CAPAS —la más larga— deja de recortarse en el borde derecho cuando la
   plancha automática sale estrecha.
   La escala no se aplica con `transform`: se guarda en `data-escala-x` y la
   recoge `textosSVGaCurvas`, que dibuja la línea ya comprimida con los mismos
   glifos. Si se usara un transform, la conversión a curvas lo ignoraría y el
   texto se dibujaría sin comprimir y en la posición equivocada.            */
const MARGEN_ENCABEZADO_MM = 6;   /* el mismo margen que usa la plancha auto */
const ANCHO_ENCABEZADO_MIN_MM = 30;

/* ancho real de un texto con los glifos y el tracking de `textoACurvas` */
function anchoEncabezadoMM(txt, altoMM) {
  if (!tieneGlifos() || !txt) return 0;
  const esc = altoMM / (0.72 * GLIFOS.upem);
  let w = 0, n = 0;
  for (const ch of String(txt).toUpperCase()) {
    const g = GLIFOS.g[ch];
    w += (g ? g.a : (GLIFOS.g[' '] || { a: 0 }).a) * esc;
    n++;
  }
  return w + 0.02 * altoMM * Math.max(0, n - 1);   /* tracking 0.02 del dibujo */
}

/* ancho interior de la plancha, leído del propio lienzo del SVG */
function anchoInteriorPlancha(svg) {
  const vb = /viewBox="([^"]+)"/.exec(svg);
  let w = NaN;
  if (vb) w = parseFloat(vb[1].trim().split(/\s+/)[2]);
  if (!Number.isFinite(w)) {
    const m = /<svg\b[^>]*\bwidth="([\d.]+)mm"/.exec(svg);
    if (m) w = parseFloat(m[1]);
  }
  if (!Number.isFinite(w) && typeof sheetW === 'number') w = sheetW;
  if (!Number.isFinite(w)) w = 220;
  return Math.max(ANCHO_ENCABEZADO_MIN_MM, w - MARGEN_ENCABEZADO_MM * 2);
}

/* cuánto hay que reducir la línea para que quepa desde su x hasta el borde.
   La reducción es PROPORCIONAL (tamaño de letra, no solo anchura): así el
   encabezado se lee igual de bien, solo más pequeño, en vez de quedar
   condensado y apretado contra el borde.                                */
function escalaEncabezado(txt, altoMM, utilMM) {
  const ancho = anchoEncabezadoMM(txt, altoMM);
  if (!ancho || !Number.isFinite(utilMM) || utilMM <= 0 || ancho <= utilMM) {
    return { escala: 1, ancho, desborda: false };
  }
  return { escala: Math.max(0.35, utilMM / ancho), ancho, desborda: true };
}

/* marca con data-escala-x las líneas de referencia que no caben */
function ajustarEncabezadoAzul(svg) {
  if (!tieneGlifos()) return { svg, informe: [] };
  const util = anchoInteriorPlancha(svg);
  const informe = [];
  const escalar = (m, attrs, contenido) => {
    const get = k => { const r = new RegExp(k + '="([^"]*)"').exec(attrs); return r ? r[1] : null; };
    const x = parseFloat(get('x'));
    const fs = parseFloat(get('font-size')) || 2.2;
    if (!Number.isFinite(x) || !String(contenido).trim()) return m;
    const r = escalaEncabezado(contenido, fs, util - x);
    informe.push({ linea: String(contenido).slice(0, 30), letra: +fs.toFixed(2),
                   ancho: +r.ancho.toFixed(1), util: +(util - x).toFixed(1),
                   escala: +r.escala.toFixed(3), comprime: r.desborda });
    if (!r.desborda) return m;
    /* la letra baja proporcionalmente: mismo dibujo, más chico */
    const nueva = Math.max(0.9, nf(fs * r.escala, 3));
    const attrs2 = attrs.replace(/font-size="[^"]*"/, `font-size="${nueva}"`);
    return `<text${attrs2 > '' ? attrs2 : attrs}>${contenido}</text>`;
  };
  /* 1) las tres líneas del encabezado: heredan el azul del grupo */
  let out = svg.replace(/(<g\b[^>]*font-family="Arial[^"]*"[^>]*fill="#0000FF"[^>]*>)([\s\S]*?)(<\/g>)/g,
    (m, apertura, dentro, cierre) =>
      apertura + dentro.replace(/<text\b([^>]*)>([^<]*)<\/text>/g, escalar) + cierre);
  /* 2) rótulos azules sueltos (la regla de control de 100 mm) */
  out = out.replace(/<text\b([^>]*\bfill="#0000FF"[^>]*)>([^<]*)<\/text>/g, escalar);
  return { svg: out, informe };
}

const _buildLaserBase = buildLaserSVG;
buildLaserSVG = function (opt) {
  const out = _buildLaserBase(opt);
  try {
    if (out && out.svg) {
      const cab = ajustarEncabezadoAzul(out.svg);
      out.svg = textosSVGaCurvas(cab.svg);
      if (out.stats) {
        out.stats.encabezado = cab.informe;
        out.stats.textosComoTexto = (out.svg.match(/<text\b/g) || []).length;
        out.stats.texts = (out.svg.match(/<path/g) || []).length;
      }
    }
  } catch (e) {
    console.error('conversión de textos a curvas', e);
    if (out && out.stats) out.stats.errorCurvas = String(e.message || e);
  }
  return out;
};

/* el ancho de plancha automático queda como valor por defecto */
function planchaAutomaticaPorDefecto() {
  const sel = $('svgPlate');
  if (!sel) return;
  if (!sel.dataset.inicializado) {
    sel.value = 'auto';
    sel.dataset.inicializado = '1';
  }
}

/* margen compacto de 6 mm cuando la plancha es automática */
const _MARGIN_AUTO = 6;

/* --- 10. importación por lotes: columnas nuevas ---------------------- */
/* Orden: Nombre, Ubicación, Serie, Layout/Botones, B1..B6, Acabado
   Retrocompatible con el formato viejo: Nombre, Ubicación, B1..B4       */
const SERIES_ALIAS = { m: 'metropolitan', met: 'metropolitan', metropolitan: 'metropolitan',
  e: 'echo', echo: 'echo', a: 'ascend', asc: 'ascend', ascend: 'ascend' };

function parseLayout(txt) {
  const s = String(txt || '').toLowerCase().trim();
  if (!s) return null;
  const dial = /dial|perill|knob|rueda/.test(s);
  const n = parseInt((s.match(/\d+/) || [])[0], 10);
  if (!n) return dial ? { cfg: 4, dial: true } : null;
  return { cfg: Math.max(2, Math.min(6, n)), dial };
}

function parseAcabado(txt) {
  const s = String(txt || '').toLowerCase();
  const mapa = [['brushed black', 'brushed-black'], ['negro cepillado', 'brushed-black'],
    ['brushed brass', 'brushed-brass'], ['laton', 'brushed-brass'], ['latón', 'brushed-brass'],
    ['brushed bronze', 'brushed-bronze'], ['bronce', 'brushed-bronze'],
    ['nickel', 'nickel'], ['níquel', 'nickel'],
    ['snow', 'snow-white'], ['blanco', 'snow-white'], ['white', 'snow-white'],
    ['almond', 'light-almond'], ['almendra', 'light-almond'],
    ['space', 'space-gray'], ['grafito', 'space-gray'], ['gray', 'space-gray'], ['grey', 'space-gray'],
    ['aluminum', 'brushed-aluminum'], ['aluminio', 'brushed-aluminum'],
    ['black', 'black'], ['negro', 'black']];
  for (const [k, v] of mapa) if (s.includes(k)) return v;
  return 'snow-white';
}

/* Limpia una etiqueta con un tope explícito. No usa formatLabel porque esa
   función mira el layout abierto en el editor y cortaba las filas importadas
   al tope equivocado ("Sammy OFF" quedaba en "Sammy "). */
function etiquetaConTope(val, tope) {
  let s = String(val == null ? '' : val)
    .replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ \/\-.+&]/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(/^ +| +$/g, '');
  if (typeof quitarAcentos === 'function' && quitarAcentos()) {
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Ñ/g, 'N').replace(/ñ/g, 'n');
  }
  const modo = (($('textCase') || {}).value) || 'uppercase';
  if (modo === 'uppercase') s = s.toUpperCase();
  else if (modo === 'title') s = s.replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
  return s.slice(0, Math.max(1, tope));
}

function filaAKeypad(cols, pos, seriePorDefecto) {
  const c = cols.map(x => String(x || '').trim());
  const esNuevo = c.length >= 6 && (SERIES_ALIAS[String(c[2] || '').toLowerCase()] || parseLayout(c[3]));
  let name, location, serie, layout, textos, acabado;
  if (esNuevo) {
    name = c[0]; location = c[1];
    serie = SERIES_ALIAS[String(c[2] || '').toLowerCase()] || seriePorDefecto;
    layout = parseLayout(c[3]) || { cfg: 4, dial: false };
    textos = c.slice(4, 10);
    acabado = parseAcabado(c[10]);
  } else {
    /* formato viejo: Nombre, Ubicación, B1, B2, B3, B4 */
    name = c[0]; location = c[1];
    serie = seriePorDefecto;
    layout = { cfg: 4, dial: false };
    textos = c.slice(2, 6);
    acabado = parseAcabado(c[6]);
  }
  /* el tope de cada etiqueta depende del ancho real de esa tecla en el layout
     de la fila: 12 en tecla ancha, 6 en dividida. Antes se cortaba a 6/7 fijo. */
  const tr = (typeof teclasReales === 'function')
    ? teclasReales({ series: serie, btn_config: layout.cfg, has_dial: layout.dial }).teclas
    : [];
  const topeDe = (i) => (tr[i] ? limiteTecla(tr[i].ancha) : 12);
  const etiquetas = Array.from({ length: 6 }, (_, i) => etiquetaConTope(textos[i] || '', topeDe(i)));
  /* solo se guardan las etiquetas que existen: ni una más, ni una menos */
  const caben = etiquetas.slice(0, layout.cfg);
  return {
    name: String(name).slice(0, 60),
    location: String(location || '').slice(0, 60),
    series: serie,
    btn_config: layout.cfg,
    has_dial: !!layout.dial,
    color: acabado,
    labels: caben.concat(Array(Math.max(0, 6 - caben.length)).fill('')),
    btn_tl: caben[0] || '', btn_tr: caben[1] || '',
    btn_bl: caben[2] || '', btn_br: caben[3] || '',
    position_order: pos
  };
}

function filasAKeypads(texto, seriePorDefecto) {
  const lineas = String(texto || '').split('\n').map(l => l.trim()).filter(Boolean);
  if (!lineas.length) return [];
  const sep = lineas[0].includes('\t') ? '\t' : (lineas[0].includes(';') ? ';' : ',');
  let pos = S.keypads.reduce((m, k) => Math.max(m, k.position_order || 0), 0) || 0;
  const salida = [];
  for (const linea of lineas) {
    const cols = linea.split(sep).map(x => x.replace(/^"|"$/g, '').trim());
    if (!cols[0] || /^nombre$/i.test(cols[0])) continue;    // cabecera
    if (/^(serie|series|modelo)$/i.test(cols[0])) continue;  // cabecera con Serie primero
    salida.push(filaAKeypad(cols, ++pos, seriePorDefecto));
  }
  return salida;
}

const _runBulkBase = runBulkCreate;
runBulkCreate = async function () {
  const series = ($('bulkSeries') || {}).value || 'metropolitan';
  const plantilla = ($('bulkTemplate') || {}).value || '';
  const tieneNuevas = /\t|;|,/.test(plantilla) && plantilla.split('\n').some(l => {
    const c = l.split(/[,;\t]/);
    return c.length >= 6 && (SERIES_ALIAS[String(c[2] || '').toLowerCase()] || parseLayout(c[3]));
  });
  if (!tieneNuevas) return _runBulkBase();     // comportamiento anterior intacto
  const count = Math.max(1, Math.min(60, parseInt($('bulkCount').value, 10) || 1));
  const start = Math.max(1, parseInt($('bulkStart').value, 10) || 1);
  const prefix = ($('bulkPrefix').value || 'KP').trim();
  const filas = filasAKeypads(plantilla, series);
  const rows = [];
  for (let i = 0; i < count; i++) {
    const base = filas.length ? filas[i % filas.length] : filaAKeypad([], 0, series);
    rows.push(Object.assign({}, base, {
      project_id: S.currentProjectId,
      user_id: S.user.id,
      name: `${prefix} ${String(start + i).padStart(2, '0')}`,
      position_order: 0
    }));
  }
  if (!rows.length) return toast('La plantilla no tiene filas válidas', 'err');
  try {
    await DB.createKeypads(rows);
    closeModal('bulkModal');
    toast(`${rows.length} keypads creados`);
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo crear el lote', e); }
};

const _runCsvBase = runCsvImport;
runCsvImport = async function () {
  const raw = ($('csvInput') || {}).value || '';
  if (!raw.trim()) return toast('Pega las filas a importar', 'err');
  const series = 'metropolitan';
  const rows = filasAKeypads(raw, series).map(r => Object.assign(r, {
    project_id: S.currentProjectId, user_id: S.user.id
  }));
  if (!rows.length) return toast('No se detectaron filas válidas', 'err');
  try {
    await DB.createKeypads(rows);
    closeModal('csvModal');
    $('csvInput').value = '';
    toast(`${rows.length} keypads importados`);
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo importar', e); }
};

/* --- 11. arranque del módulo ---------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    planchaAutomaticaPorDefecto();
    /* el toggle de acentos y el cambio de serie/layout refrescan los límites */
    const chk = $('chkSinAcentos');
    if (chk) chk.addEventListener('change', () => {
      ['btn1', 'btn2', 'btn3', 'btn4', 'btn5', 'btn6'].forEach(id => {
        const el = $(id);
        if (el) el.value = sanitizeLabel(el.value);
      });
      actualizarContadores();
    });
    ['kpSeries', 'kpCfg', 'kpDial'].forEach(id => {
      const el = $(id);
      if (el) el.addEventListener('change', () => setTimeout(syncLabelLimits, 0));
    });
    syncLabelLimits();
    if (typeof syncCalibracionAlLayout === 'function') syncCalibracionAlLayout();
  }, 300);
});
