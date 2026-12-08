/* ---------------------------------------------------------------------
   4. HARDWARE · familias Savant grabables (Ascend / Metropolitan / Echo)
   Medidas reales de las guías de producto:
     Metropolitan  105.0 × 60.0 × 45.7 mm · 2 col · configs 3/4/5/6 · dial sí
     Echo          105.0 × 43.6 × 24.6 mm · 2 col · configs 3/4/5/6 · dial sí
     Ascend        119.2 × 43.7 × 24.6 mm · 1 col · configs 2/4/5   · dial no
   Ventana Decora común: 33.3 × 66.8 mm
   ------------------------------------------------------------------ */
const HW = {
  R: 6.4, D: 45.7,
  OPEN_W: 33.3, OPEN_H: 66.8,
  BEZEL_H: 4.0,
  BTN_W: 16.2, BTN_H: 13.0, GAPX: 0.8, GAPY: 0.6,
  LED_W: 4.5, LED_H: 1.0,
  /* ranura LED de cada tecla, medida en la foto del producto real */

  DIAL_D: 30.5, ARC_H: 4.5
};

const SERIES = {
  ascend: {
    key: 'ascend', name: 'Ascend', style: 'Minimalista al ras · metálicos',
    W: 43.7, H: 119.2, D: 24.6, R: 3.4,
    plate: { W: 76.2, H: 120.7, R: 2.6 },        // placa Decora 1 gang sin tornillos
    bodyW: 43.7, bodyH: 119.2,
    openW: 33.3, openH: 66.8, bezel: 3.4,
    btnW: 31.7, btnH: 13.2, gapX: 0, gapY: 0.9,
    dial: false, arc: 0, cols: 1,
    configs: [2, 4, 5],
    paddle: true,
    btnWFor: n => 31.7,
    btnHFor: n => (n <= 2 ? 16.0 : n === 4 ? 13.2 : 11.6),
    /* paletas horizontales a todo el ancho; las de 5 rematan con el par subir/bajar */
    rows: n => (n === 2 ? [[1], [1]]
      : n === 4 ? [[1], [1], [1], [1]]
        : [[1], [1], [1], [0.5, 0.5]]),
    /* SKU oficial: WFB-SWLV02-00 / WFB-SWLV04-00 / WFB-SWLV05-00 (sin dial) */
    sku: n => `WFB-SWLV0${n}-00`, engraving: 'WFB-xxENGV',
    note: 'Caja 1 gang · 24V DC · 9 colores de LED'
  },
  metropolitan: {
    key: 'metropolitan', name: 'Metropolitan', style: 'Plano moderno · sin tornillos',
    /* Medidas reconciliadas: la apertura Decora (33.3 mm) contra la foto da una
       escala de 7.81 px/mm, y con ella la placa mide 70.7 × 113 (justo el 47 % de
       apertura que tiene una Decora real), las teclas 15.4 × 9.3 y la perilla
       Ø27.7. El módulo ocupa el 39 % del ancho de la placa, igual que en la foto. */
    W: 70.7, H: 113.0, D: 45.7, R: 4.8,
    plate: { W: 70.7, H: 113.0, R: 4.8 }, bodyW: 33.3, bodyH: 63.8,
    openW: 33.3, openH: 63.8, bezel: 2.0,
    btnW: 15.4, btnH: 9.3, gapX: 0.3, gapY: 0.8,
    dial: true, arc: 0, cols: 2,
    /* catálogo oficial: 2, 3, 4 y 6 botones · el dial solo existe en la versión
       de 4 botones + dial y en el paddle de 2 (no hay 5 botones) */
    configs: [2, 3, 4, 6],
    btnWFor: (n, dial) => (dial ? 15.4 : (n === 2 ? 33.0 : 16.2)),
    btnHFor: (n, dial) => (dial ? 9.3 : 13.0),
    /* modelo Dial: las 4 teclas van arriba (2 + 2) y la perilla va DEBAJO de
       todas ellas, nunca entre medio. La fila 'dial' no es una fila de teclas. */
    rows: (n, dial) => (dial ? [[1, 1], [1, 1], ['dial']]
      : n === 2 ? [[1], [1]]
        : n === 3 ? [[1], [1, 1]]
          : n === 4 ? [[1, 1], [1, 1]]
            : [[1, 1], [1, 1], [1, 1]]),
    /* SKU oficial: sin dial WIK-SWS104-00 · con dial WIK-SWS105V2-00 */
    sku: (n, dial) => (dial ? 'WIK-SWS105V2-00'
      : n === 2 ? 'WIK-SWS102V2-00'
        : n === 3 ? 'WIK-SWS103V2-00'
          : n === 4 ? 'WIK-SWS104-00'
            : 'WIK-SWS106V2-00'),
    engraving: 'WIK-SWENGV-00',
    note: 'LV y Wireless 120V · 2, 3, 4 y 6 botones · dial opcional en 4'
  },
  echo: {
    key: 'echo', name: 'Echo', style: 'Tradicional ergonómico · estilo Decora',
    W: 43.6, H: 105.0, D: 24.6, R: 4.2,
    plate: { W: 76.2, H: 120.7, R: 2.6 },
    bodyW: 43.6, bodyH: 105.0,
    openW: 33.3, openH: 66.8, bezel: 3.6,
    btnW: 15.4, btnH: 11.0, gapX: 0.7, gapY: 0.6,
    dial: true, arc: 0, cols: 2, paddle: true,
    /* catálogo oficial: 2, 3, 4, 5 y 6 botones · el dial solo existe en 4 botones + dial */
    configs: [2, 3, 4, 5, 6],
    btnWFor: (n, dial) => (dial ? 15.4 : 31.7),
    btnHFor: (n, dial) => (dial ? 11.0 : 12.4),
    rows: (n, dial) => (dial
      ? [[1, 1], [1, 1], ['dial']]
      : n === 2 ? [[1], [1]]
        : n === 3 ? [[1], [1], [1]]
          : n === 4 ? [[1], [1], [1], [1]]
            : n === 5 ? [[1], [1], [1], [0.5, 0.5]]
              : [[1], [1], [1], [1], [0.5, 0.5]]),
    /* SKU oficial: sin dial WPB-SWLV04-00 · con dial WPK-SWLV05-00 */
    sku: (n, dial) => (dial ? 'WPK-SWLV05-00' : `WPB-SWLV0${n}-00`), engraving: 'WPB-xxENGV',
    note: '2 a 6 botones · LV y Wireless · dial solo en 4 botones'
  },
};
const SERIES_KEYS = ['ascend', 'metropolitan', 'echo'];
const seriesOf = k => SERIES[k] || SERIES.metropolitan;

/* el dial no cabe en configuraciones de 6 botones (igual que en el hardware real) */
function dialAllowed(seriesKey, cfg) {
  const SR = seriesOf(seriesKey);
  if (!SR.dial) return false;
  /* el dial de Savant solo existe en la versión de 4 botones (Echo y Metropolitan) */
  return Number(cfg) === 4;
}

/* ---------------------------------------------------------------------
   Geometría de la cara: filas/columnas con celdas de distinto ancho
   ------------------------------------------------------------------ */
function faceGeom(seriesKey, cfg, cal, withDial) {
  const SR = seriesOf(seriesKey);
  const n = SR.configs.includes(cfg) ? cfg : SR.configs[SR.configs.length - 1];
  /* el dial solo existe en el modelo Dial: 4 botones + perilla. Marcarlo en un
     keypad de 2, 3, 5 o 6 no lo convierte en dial (así lo dice el catálogo) */
  const pideDial = (withDial === undefined ? (SR.dial && dialAllowed(SR.key, n)) : !!withDial);
  const dial = pideDial && !!SR.dial && n === 4;
  const w = cal?.w || SR.btnWFor(n, dial);
  const hNom = cal?.h || SR.btnHFor(n, dial);
  const gx = cal?.gapX ?? SR.gapX;
  const gy = cal?.gapY ?? SR.gapY;
  const rows = SR.rows(n, dial);

  const bezel = SR.bezel, padTop = bezel + 1.1, padBot = dial ? 2.2 : 0.9;
  /* la perilla es Ø30.5 mm en las dos series (dato de fábrica) */
  const dialD = dial ? Math.min(SR.plate ? 26.4 : 30.5, SR.openW - 2.0) : 0;
  const dialPart = dial ? dialD + gy * 2 : 0;   /* alto propio dentro de la grilla */
  const arcH = 0;

  const cellW = (sp) => (sp >= 1 ? sp * w + (sp - 1) * gx : (w - gx) / 2 * (sp * 2));
  const rowW = rows.map(r => (r[0] === 'dial'
    ? dialD
    : r.reduce((a, sp) => a + cellW(sp), 0) + (r.length - 1) * gx));
  const gridW = Math.max(...rowW);
  /* el cuerpo del keypad (donde vive la ventana) puede ser más angosto que la placa */
  const bodyW = SR.bodyW || SR.W;

  /* la ventana arranca en la apertura Decora (33.3 x 66.8) y crece si el dial
     o la cantidad de filas lo exigen; nunca aplasta las teclas por debajo de
     su altura nominal */
  /* el ancho de la ventana lo manda la grilla (teclas + aire mínimo); la
     apertura nominal solo pone el piso. Antes salía una ventana más ancha que
     las teclas y se veía una franja blanca a los lados. */
  const winW = Math.max(gridW + 1.2, SR.openW);
  const gridHnom = rows.reduce((acc, r) => acc + (r[0] === 'dial' ? dialD + 2.6 : hNom), 0)
    + (rows.length - 1) * gy;
  const needed = padTop + gridHnom + padBot;
  const winH = Math.min(Math.max(SR.openH, needed), (SR.bodyH || SR.H) - 2.4);
  const h = hNom;
  const gridH = gridHnom;

  const bodyH = SR.bodyH || SR.H;
  const envW = SR.plate ? Math.max(SR.plate.W, bodyW) : SR.W;
  const envH = SR.plate ? Math.max(SR.plate.H, bodyH) : SR.H;
  const bodyX = (envW - bodyW) / 2, bodyY = (envH - bodyH) / 2;
  const winX = bodyX + (bodyW - winW) / 2;
  const winY = bodyY + (bodyH - winH) / 2;
  const gridX = bodyX + (bodyW - gridW) / 2;
  const availGrid = winH - padTop - padBot;
  const gridY = dial
    ? (winY + padTop + Math.max(0, (availGrid - gridH) * 0.15))
    : (winY + padTop + Math.max(0, (availGrid - gridH) / 2));

  /* centro de la perilla: debajo de TODAS las teclas, dentro de la misma grilla */
  const nFilasTeclas = rows.filter(r => r[0] !== 'dial').length;
  /* en el modelo Dial hay una franja libre entre las teclas y la perilla:
     ahí van los 6 LEDs, como en el producto real */
  const dialGap = dial ? 4.2 : 0;
  const yDial = gridY + nFilasTeclas * (h + gy) + (dial ? dialGap - gy : 0);
  const dialCY = dial ? (yDial + dialD / 2) : 0;
  const arcTop = 0;

  return { SR, n, w, h, hNom, shrunk: h < hNom - 0.05, gx, gy, rows, rowW, gridW, gridH,
    bezel, arcH, dialD, winW, winH, winX, winY, gridX, gridY, arcTop, dialCY,
    dialCX: bodyX + bodyW / 2, dial, padTop, padBot, bodyW, bodyH, bodyX, bodyY, envW, envH };
}

/* rectángulos de todas las teclas, en orden de lectura */
function btnRects(seriesKey, cfg, cal, withDial) {
  const L = faceGeom(seriesKey, cfg, cal, withDial);
  const out = [];
  let y = L.gridY;
  const cellW = (sp) => (sp >= 1 ? sp * L.w + (sp - 1) * L.gx : (L.w - L.gx) / 2 * (sp * 2));
  L.rows.forEach(spans => {
    if (spans[0] === 'dial') { y += L.dialD + L.gy; return; }   // la perilla no es tecla
    let x = L.gridX;
    spans.forEach(span => {
      const w = cellW(span);
      out.push({ x, y, w, h: L.h, span, half: span < 1 });
      x += w + L.gx;
    });
    y += L.h + L.gy;
  });
  return out;
}

/* ---- regla de grabado Savant: 7 caracteres, letras/números/espacios ---- */
const LABEL_MAX = 7;
function sanitizeLabel(v) {
  return String(v ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^\s+|\s+$/g, '')
    .slice(0, LABEL_MAX);
}
function labelIssues(v) {
  const raw = String(v ?? '');
  const out = [];
  if (/[^A-Za-z0-9 ]/.test(raw)) out.push('sin caracteres especiales');
  if (raw !== raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) out.push('sin acentos');
  if (raw.trim().length > LABEL_MAX) out.push(`máx. ${LABEL_MAX} caracteres`);
  return out;
}

/* etiquetas de un keypad, en la cantidad exacta de su configuración */
function kpLabels(kp) {
  const SR = seriesOf(kp?.series);
  const n = SR.configs.includes(Number(kp?.btn_config)) ? Number(kp.btn_config) : 4;
  const raw = Array.isArray(kp?.labels) ? kp.labels
    : [kp?.btn_tl, kp?.btn_tr, kp?.btn_bl, kp?.btn_br];
  return Array.from({ length: n }, (_, i) => sanitizeLabel(raw[i] ?? ''));
}

function labelMetrics(text, cal) {
  const w = cal?.w || HW.BTN_W, h = cal?.h || HW.BTN_H;
  const font = parseFloat(document.getElementById('calFont')?.value) || 2.2;
  const m = fitLabel(text, w - 2.4, h - (HW.LED_H + 3.0), font);
  return { lines: m.lines.length, size: m.size };
}

/* ---------------------------------------------------------------------
   5. RENDER SVG del keypad (milímetros reales)
   ------------------------------------------------------------------ */
/** ranura LED de cada tecla, medida en la foto del producto real */
const BOTON_LED_W = 2.6, BOTON_LED_H = 0.55;

function padSVG(kp, o = {}) {
  const seriesKey = o.series || kp?.series || 'metropolitan';
  const SR = seriesOf(seriesKey);
  const finishKey = o.finish || kp?.color || 'snow-white';
  const F = FINISH[finishKey] || FINISH['snow-white'];
  const night = !!o.night;
  const p = uid('kp');
  const cfg = Number(o.cfg || kp?.btn_config) || 4;
  const withDial = o.dial === undefined ? kp?.has_dial : o.dial;
  const cal = o.cal || null;
  const labels = o.labels || kpLabels({ ...kp, series: seriesKey, btn_config: cfg });
  const L = faceGeom(seriesKey, cfg, cal, withDial);
  const W = L.envW, H = L.envH;
  const flat = SR.key === 'ascend';

  const showLabels = o.labels !== false;
  const ledColor = night ? '#63d8ff' : F.led;
  const labelFill = night ? (finishKey.includes('black') ? '#d8f4ff' : '#0f6e93') : F.label;
  const glowFilter = night ? ` filter="url(#${p}-glow)"` : '';
  const glowText = night ? ` filter="url(#${p}-glow-t)"` : '';

  /* ---------------- teclas ---------------- */
  let rects = '';
  btnRects(seriesKey, cfg, cal, withDial).forEach((b, i) => {
    const txt = labels[i] ?? '';
    const ledTop = flat ? 0 : 2.4;
    const padX = flat ? 2.2 : 1.2;
    const padBot = 1.1;
    const availW = b.w - padX * 2;
    const availH = b.h - ledTop - padBot;
    const baseFont = flat ? 2.6 : (b.h < 13 ? 2.1 : 2.4);
    const m = fitLabel(txt, availW, availH, baseFont);
    const lineH = m.size * 1.22;
    const blockH = m.lines.length * lineH;
    const top = b.y + ledTop + (availH - blockH) / 2 + m.size * 0.8;
    const cx = flat ? (b.x + b.w / 2) : (b.x + b.w / 2);
    const rx = Math.min(flat ? 0.8 : 0.62, b.w * 0.05);

    rects += `
    <g>
      <rect x="${nf(b.x)}" y="${nf(b.y + (flat ? 0.18 : 0.28))}" width="${nf(b.w)}" height="${nf(b.h)}" rx="${nf(rx, 2)}"
            fill="#000" opacity="${flat ? .30 : (finishKey.includes('black') ? .45 : .11)}"/>
      <rect x="${nf(b.x)}" y="${nf(b.y)}" width="${nf(b.w)}" height="${nf(b.h)}" rx="${nf(rx, 2)}"
            fill="url(#${p}-btn)" stroke="${F.btnEdge}" stroke-width="0.13"/>
      <rect x="${nf(b.x + 0.2)}" y="${nf(b.y + 0.2)}" width="${nf(b.w - 0.4)}" height="${nf(b.h - 0.4)}" rx="${nf(Math.max(0.1, rx - 0.15), 2)}"
            fill="none" stroke="${F.btnHi}" stroke-width="0.19" opacity="${night ? .13 : .78}"/>
      <rect x="${nf(b.x + 0.6)}" y="${nf(b.y + b.h - 0.72)}" width="${nf(b.w - 1.2)}" height="0.4" rx="0.2"
            fill="#000" opacity="${flat ? .12 : (finishKey.includes('black') ? .34 : .055)}"/>
      ${flat
        ? `<circle cx="${nf(b.x + b.w - 2.4)}" cy="${nf(b.y + b.h / 2)}" r="${night ? 0.72 : 0.55}"
             fill="${ledColor}"${glowFilter} stroke="${night ? '#a9e7ff' : F.btnEdge}" stroke-width="0.07"/>`
        : `<rect x="${nf(cx - BOTON_LED_W / 2)}" y="${nf(b.y + 1.25)}" width="${BOTON_LED_W}" height="${BOTON_LED_H}" rx="0.3"
             fill="${ledColor}"${glowFilter} stroke="${night ? '#a9e7ff' : F.btnEdge}" stroke-width="0.05" stroke-opacity="${night ? .85 : .34}"/>
           ${night && b.h >= 14 ? `<ellipse cx="${nf(cx)}" cy="${nf(b.y + 2.05)}" rx="3.6" ry="2.1" fill="#63d8ff" opacity=".13"/>` : ''}`}
      ${showLabels ? (m.lines.length > 1
        ? `<text x="${nf(flat ? cx - 1.1 : cx)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="600" font-size="${nf(m.size, 2)}" letter-spacing="0.02" fill="${labelFill}"${glowText}>`
          + `<tspan x="${nf(flat ? cx - 1.1 : cx)}" y="${nf(top)}">${escapeXml(m.lines[0])}</tspan>`
          + `<tspan x="${nf(flat ? cx - 1.1 : cx)}" y="${nf(top + lineH)}">${escapeXml(m.lines[1])}</tspan></text>`
        : m.lines.map((ln, k) => `<text x="${nf(flat ? cx - 1.1 : cx)}" y="${nf(top + k * lineH)}" text-anchor="middle"
            font-family="Helvetica, Arial, sans-serif" font-weight="600" font-size="${nf(m.size, 2)}"
            letter-spacing="0.02" fill="${labelFill}"${glowText}>${escapeXml(ln)}</text>`).join('')) : ''}
    </g>`;
  });

  /* ---------------- dial ---------------- */
  let dialSVG = '', dots = '';
  if (L.dial) {
    const DCX = L.dialCX, DCY = L.dialCY;
    const R_OUT = L.dialD / 2;
    /* la perilla real es un cilindro LISO de una sola pieza: sin anillo
       dentado ni ranuras. La cara gira y el canto es un filete de luz. */
    const CAP = R_OUT - 0.9;

    /* los 6 LEDs de la perilla van arriba, en arco, sobre el borde del módulo */
    const N = 6, spread = 34, yDots = DCY - R_OUT - 1.5;
    for (let i = 0; i < N; i++) {
      const t = (i / (N - 1)) - 0.5;                  /* -0.5 … +0.5 */
      const dx = DCX + t * (R_OUT * 1.45);
      const dy = yDots + Math.abs(t) * 0.9;           /* arco leve hacia abajo */
      dots += `<circle cx="${nf(dx)}" cy="${nf(dy)}" r="${night ? 0.58 : 0.46}" fill="${night ? '#d9f6ff' : F.dot}"${night ? ` filter="url(#${p}-glow)"` : ''}/>`;
    }

    dialSVG = `<circle cx="${nf(DCX + 1.9)}" cy="${nf(DCY + 2.6)}" r="${nf(R_OUT + 0.4)}" fill="#000"
          opacity="${finishKey.includes('black') ? .44 : (night ? .32 : .19)}" filter="url(#${p}-knob)"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(R_OUT)}" fill="url(#${p}-knurl)" stroke="${F.knurlEdge}" stroke-width="0.14"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(R_OUT - 0.22)}" fill="none" stroke="#fff"
          stroke-width="0.22" opacity="${night ? .10 : .38}"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(R_OUT - 0.9)}" fill="none" stroke="${F.knurlEdge}"
          stroke-width="0.16" opacity="${night ? .5 : .35}"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(CAP)}" fill="url(#${p}-cap)"/>
  <ellipse cx="${nf(DCX - R_OUT * 0.34)}" cy="${nf(DCY - R_OUT * 0.42)}" rx="${nf(R_OUT * 0.46)}" ry="${nf(R_OUT * 0.3)}"
           fill="#fff" opacity="${night ? .05 : (finishKey.includes('black') ? .04 : .5)}" transform="rotate(-30 ${nf(DCX - R_OUT * 0.34)} ${nf(DCY - R_OUT * 0.42)})"/>
  ${dots}`;
  }

  const pxw = o.px ? `width="${o.px}"` : `width="${W}mm"`;
  const bodyR = flat ? SR.R : SR.R;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${pxw} ${o.px ? '' : `height="${H}mm"`} role="img"
  aria-label="Savant ${SR.name} Keypad ${FINISH_LABEL[finishKey] || ''} · ${L.n} botones${L.dial ? ' + dial' : ''} — ${nf(W,1)} × ${nf(H,1)} mm">
  <defs>
    <linearGradient id="${p}-body" x1="0.1" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="${F.body[0]}"/><stop offset=".46" stop-color="${F.body[1]}"/><stop offset="1" stop-color="${F.body[2]}"/>
    </linearGradient>
    <linearGradient id="${p}-plate" x1="0.1" y1="0" x2="0.5" y2="1">
      <stop offset="0" stop-color="${F.face[0]}"/><stop offset=".55" stop-color="${F.face[1]}"/><stop offset="1" stop-color="${F.body[1]}"/>
    </linearGradient>
    <linearGradient id="${p}-face" x1="0.2" y1="0" x2="0.45" y2="1">
      <stop offset="0" stop-color="${F.face[0]}"/><stop offset="1" stop-color="${F.face[1]}"/>
    </linearGradient>
    <linearGradient id="${p}-win" x1="0.25" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="${F.win[0]}"/><stop offset="1" stop-color="${F.win[1]}"/>
    </linearGradient>
    <linearGradient id="${p}-trim" x1="0" y1="0" x2="0.1" y2="1">
      <stop offset="0" stop-color="${F.trim[0]}"/><stop offset="1" stop-color="${F.trim[1]}"/>
    </linearGradient>
    <linearGradient id="${p}-btn" x1="0.12" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="${F.btn[0]}"/><stop offset=".58" stop-color="${F.btn[1]}"/><stop offset="1" stop-color="${F.btn[2]}"/>
    </linearGradient>
    <radialGradient id="${p}-knurl" cx="32%" cy="22%" r="84%">
      <stop offset="0" stop-color="${F.knurl[0]}"/><stop offset=".55" stop-color="${F.knurl[1]}"/><stop offset="1" stop-color="${F.knurl[2]}"/>
    </radialGradient>
    <radialGradient id="${p}-cap" cx="34%" cy="26%" r="80%">
      <stop offset="0" stop-color="${F.cap[0]}"/><stop offset=".52" stop-color="${F.cap[1]}"/><stop offset="1" stop-color="${F.cap[2]}"/>
    </radialGradient>
    <filter id="${p}-glow" x="-160%" y="-160%" width="420%" height="420%">
      <feGaussianBlur stdDeviation="0.42" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="${p}-glow-t" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="0" stdDeviation="0.3" flood-color="#4fc4f0" flood-opacity=".85"/>
    </filter>
    <filter id="${p}-drop" x="-30%" y="-30%" width="170%" height="170%">
      <feDropShadow dx="0" dy="0.9" stdDeviation="1.1" flood-color="#000" flood-opacity="${finishKey.includes('black') ? '.55' : '.30'}"/>
    </filter>
    <filter id="${p}-drop-sm" x="-30%" y="-30%" width="170%" height="170%">
      <feDropShadow dx="0" dy="0.45" stdDeviation="0.55" flood-color="#000" flood-opacity="${finishKey.includes('black') ? '.5' : '.22'}"/>
    </filter>
    <filter id="${p}-inset" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="0.9" result="b"/>
      <feOffset in="b" dx="0" dy="0.55" result="o"/>
      <feComposite in="o" in2="SourceAlpha" operator="out" result="s"/>
    </filter>
    <filter id="${p}-knob" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="1.1"/>
      <feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0"/>
    </filter>
  </defs>

  ${SR.plate ? `
  <!-- ======== placa Decora 1 gang ${SR.plate.W} × ${SR.plate.H} mm ======== -->
  <rect x="${nf((W - SR.plate.W) / 2, 2)}" y="${nf((H - SR.plate.H) / 2, 2)}" width="${SR.plate.W}" height="${SR.plate.H}" rx="${SR.plate.R}"
        fill="url(#${p}-plate)" stroke="${F.bodyEdge}" stroke-width="0.24" filter="url(#${p}-drop)"/>
  <rect x="${nf((W - SR.plate.W) / 2 + 0.45, 2)}" y="${nf((H - SR.plate.H) / 2 + 0.45, 2)}" width="${nf(SR.plate.W - 0.9, 2)}" height="${nf(SR.plate.H - 0.9, 2)}" rx="${nf(SR.plate.R - 0.3, 2)}"
        fill="none" stroke="${F.bodyHi}" stroke-width="0.3" opacity="${night ? .2 : .65}"/>
  <rect x="${nf((W - SR.plate.W) / 2 + 1.1, 2)}" y="${nf((H - SR.plate.H) / 2 + 1.1, 2)}" width="${nf(SR.plate.W - 2.2, 2)}" height="${nf(SR.plate.H - 2.2, 2)}" rx="${nf(Math.max(1, SR.plate.R - 0.6), 2)}"
        fill="none" stroke="#000" stroke-width="0.16" opacity="${finishKey.includes('black') ? .35 : .05}"/>
  ` : ''}
  <!-- ======== cuerpo ${nf(L.bodyW, 1)} × ${nf(L.bodyH, 1)} mm ======== -->
  <rect x="${nf(L.bodyX, 2)}" y="${nf(L.bodyY, 2)}" width="${nf(L.bodyW, 2)}" height="${nf(L.bodyH, 2)}" rx="${bodyR}"
        fill="url(#${p}-body)" stroke="${F.bodyEdge}" stroke-width="0.24" ${SR.plate ? `filter="url(#${p}-drop-sm)"` : ''}/>
  <rect x="${nf(L.bodyX + 0.42, 2)}" y="${nf(L.bodyY + 0.42, 2)}" width="${nf(L.bodyW - 0.84, 2)}" height="${nf(L.bodyH - 0.84, 2)}" rx="${Math.max(1, bodyR - 0.42)}" fill="none"
        stroke="${F.bodyHi}" stroke-width="0.34" opacity="${night ? .26 : .8}"/>
  <path d="M${nf(L.bodyX + 1.6, 2)} ${nf(L.bodyY + 4.4, 2)} Q${nf(L.bodyX + 1.6, 2)} ${nf(L.bodyY + 1.6, 2)} ${nf(L.bodyX + 4.4, 2)} ${nf(L.bodyY + 1.6, 2)} L${nf(L.bodyX + L.bodyW - 4.4, 2)} ${nf(L.bodyY + 1.6, 2)}" fill="none" stroke="#fff" stroke-width="0.4" opacity="${night ? .16 : .45}"/>
  <rect x="${nf(L.bodyX + 0.7, 2)}" y="${nf(L.bodyY + L.bodyH - 1.8, 2)}" width="${nf(L.bodyW - 1.4, 2)}" height="0.8" rx="0.4" fill="#000" opacity="${finishKey.includes('black') ? .3 : .05}"/>

  <!-- ======== ventana ${SR.key === 'ascend' ? 'rasante' : 'rebajada'} ${nf(L.winW, 1)} × ${nf(L.winH, 1)} mm ======== -->
  <rect x="${nf(L.winX)}" y="${nf(L.winY)}" width="${nf(L.winW)}" height="${nf(L.winH)}" rx="${flat ? 1.4 : 2.2}"
        fill="url(#${p}-win)" stroke="${F.winEdge}" stroke-width="${flat ? 0.12 : 0.18}" ${flat ? '' : `filter="url(#${p}-inset)"`}/>
  <rect x="${nf(L.winX + 0.28)}" y="${nf(L.winY + 0.28)}" width="${nf(L.winW - 0.56)}" height="${nf(L.winH - 0.56)}" rx="${flat ? 1.2 : 2}"
        fill="none" stroke="#000" stroke-width="0.18" opacity="${finishKey.includes('black') ? .5 : .06}"/>

  <!-- ======== bisel / sensor de luz ambiental ======== -->
  <rect x="${nf(L.winX)}" y="${nf(L.winY)}" width="${nf(L.winW)}" height="${nf(L.bezel)}"
        rx="${nf(Math.min(2.2, L.bezel / 2), 2)}" fill="url(#${p}-trim)" stroke="${F.trimEdge}" stroke-width="0.14"/>
  <rect x="${nf(L.dialCX - 3.6)}" y="${nf(L.winY + L.bezel * 0.32)}" width="7.2" height="${nf(L.bezel * 0.34, 2)}" rx="0.6"
        fill="${F.ir}" opacity="${finishKey.includes('black') ? .85 : .33}"/>
  <circle cx="${nf(L.winX + 2.8)}" cy="${nf(L.winY + L.bezel / 2)}" r="0.52"
          fill="${night ? '#63d8ff' : F.dot}" opacity="${night ? 1 : .5}"${night ? ` filter="url(#${p}-glow)"` : ''}/>

  <!-- ======== teclas (${L.n}) ======== -->
  ${rects}

  <!-- ======== arco LED + dial ======== -->
  ${dialSVG}
</svg>`;
}

/* compatibilidad: llamadas antiguas con btn_tl/btn_tr/btn_bl/btn_br */
function keypadSVG(kp, o = {}) {
  return padSVG(kp, o);
}

/* ---- hitboxes para el overlay interactivo del render oficial ---- */
function keyHits(kp, o = {}) {
  const seriesKey = o.series || kp?.series || 'metropolitan';
  const cfg = Number(o.cfg || kp?.btn_config) || 4;
  const withDial = o.dial === undefined ? kp?.has_dial : o.dial;
  const L = faceGeom(seriesKey, cfg, o.cal || null, withDial);
  const rects = btnRects(seriesKey, cfg, o.cal || null, withDial);
  return { envW: L.envW, envH: L.envH, winX: L.winX, winY: L.winY, winW: L.winW, winH: L.winH,
           dial: !!L.dial, dialD: L.dialD || 0, dialCY: L.dialCY || 0,
           keys: rects.map((r, i) => ({ i, x: r.x, y: r.y, w: r.w, h: r.h })) };
}
