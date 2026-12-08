/* =====================================================================
   11. CALIBRACIÓN Y RESUMEN DE PRODUCCIÓN
   ------------------------------------------------------------------ */
const CAL_FIELDS = ['calW', 'calH', 'calGapX', 'calGapY', 'calFont', 'calKerf'];

function loadCalibration() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(CFG.calibration) || '{}'); } catch { }
  CAL_FIELDS.forEach(id => { if (saved[id] != null && $(id)) $(id).value = saved[id]; });
}

function saveCalibration() {
  const o = {};
  CAL_FIELDS.forEach(id => { if ($(id)) o[id] = $(id).value; });
  localStorage.setItem(CFG.calibration, JSON.stringify(o));
}

function num(id, def) {
  const v = parseFloat($(id)?.value);
  return Number.isFinite(v) && v > 0 ? v : def;
}

function readCal() {
  const round1 = v => Math.round(v * 10) / 10;   // pasos de 0.1 mm (calibre digital)
  const cal = {
    w: round1(Math.max(10, Math.min(40, num('calW', HW.BTN_W)))),
    h: round1(Math.max(8, Math.min(30, num('calH', HW.BTN_H)))),
    gapX: round1(Math.max(0, Math.min(6, parseFloat($('calGapX').value) || 0))),
    gapY: round1(Math.max(0, Math.min(6, parseFloat($('calGapY').value) || 0))),
    font: Math.round(Math.max(1, Math.min(4, num('calFont', 2.2))) * 10) / 10,
    kerf: Math.round(Math.max(0, Math.min(1, parseFloat($('calKerf').value) || 0)) * 100) / 100
  };
  saveCalibration();
  return cal;
}

/* ajuste fino de ±0.1 mm (botones junto a cada campo de calibración) */
function nudge(id, delta) {
  const el = $(id);
  const step = 0.1;
  const v = (parseFloat(el.value) || 0) + delta * step;
  el.value = Math.max(0, Math.round(v * 10) / 10).toFixed(id === 'calKerf' ? 2 : 1);
  updateProductionSummary();
  updatePreview();
}

function toggleCalib() {
  const box = $('calibBox'), note = $('calibNote');
  const hide = !box.classList.contains('hidden');
  box.classList.toggle('hidden', hide);
  if (note) note.classList.toggle('hidden', hide);
}

function updateProductionSummary() {
  const cal = readCal();
  const cs = $('calSummary');
  if (cs) cs.textContent = `${nf(cal.w)} × ${nf(cal.h)} mm · juego ${nf(cal.kerf, 2)} mm`;
  const n = S.keypads.length;
  const keys = S.keypads.reduce((a, k) => a + (Number(k.btn_config) || kpLabels(k).length || 4), 0);
  const emptyLabels = S.keypads.reduce((acc, k) => acc + kpLabels(k).filter(v => !String(v || '').trim()).length, 0);

  /* el resumen refleja el keypad que se está editando: cada serie tiene su
     propia medida de tecla y su propio ancho de bloque */
  const sKey = ($('kpSeries') || {}).value || 'metropolitan';
  const cfg = Number(($('kpCfg') || {}).value) || 4;
  const dial = $('kpDial') ? $('kpDial').checked : false;
  let wTecla = cal.w, hTecla = cal.h, blockW = cal.w * 2 + cal.gapX, blockH = cal.h * 2 + cal.gapY;
  let medidaTxt = `${nf(cal.w)} × ${nf(cal.h)} mm`;
  let series = seriesOf(sKey).name;
  if (typeof teclasReales === 'function') {
    const tr = teclasReales({ series: sKey, btn_config: cfg, has_dial: dial });
    const anchas = tr.teclas.filter(t => t.ancha);
    const divididas = tr.teclas.filter(t => !t.ancha);
    if (tr.teclas.length) {
      const ref = anchas.length ? anchas : divididas;
      hTecla = ref[0].h;
      blockW = Math.max(...tr.teclas.map(t => t.x + t.w));
      blockH = Math.max(...tr.teclas.map(t => t.y + t.h)) - Math.min(...tr.teclas.map(t => t.y));
      series = `${seriesOf(sKey).name} ${cfg}${tr.dial ? ' + dial' : ''}`;
      /* medida real de las teclas activas: una sola o mixta */
      if (anchas.length && divididas.length) {
        const wA = anchas[0].w, wD = divididas[0].w;
        medidaTxt = `Mixto: ${nf(wA, 1)} mm / ${nf(wD, 1)} mm × ${nf(hTecla, 1)}`;
        wTecla = wA;
      } else {
        wTecla = ref[0].w;
        medidaTxt = `${nf(wTecla, 1)} × ${nf(hTecla, 1)} mm`;
      }
      if (cs) cs.textContent = `${medidaTxt} · juego ${nf(cal.kerf, 2)} mm`;
    }
  }
  const host = $('prodSummary');
  if (!host) return;
  host.innerHTML = `
    <div class="stat"><span>Keypads · teclas a grabar</span><b>${n} · ${keys}</b></div>
    <div class="stat"><span>Tecla (útil)</span><b>${medidaTxt}</b></div>
    <div class="stat"><span>Bloque de teclas (jig)</span><b>${nf(blockW)} × ${nf(blockH)} mm</b></div>
    <div class="stat"><span>Serie de la plantilla</span><b>${escapeHtml(series)}</b></div>
    <div class="stat"><span>Grabado total estimado</span><b>${nf(keys * (cal.w + 0.4) * (cal.h + 0.4), 0)} mm²</b></div>
    <div class="stat"><span>Etiquetas vacías (sin grabar)</span><b style="color:${emptyLabels ? '#b8730c' : '#0f9d6a'}">${emptyLabels}</b></div>`;
}

/* =====================================================================
   12. GENERADOR DE PLANTILLA LÁSER (SVG 1:1 EN MM)
   ------------------------------------------------------------------ */
const PLATES = {
  '600x400': { w: 600, h: 400, label: '600 × 400 mm' },
  '300x300': { w: 300, h: 300, label: '300 × 300 mm' },
  '600x600': { w: 600, h: 600, label: '600 × 600 mm' },
  '1000x600': { w: 1000, h: 600, label: '1000 × 600 mm' },
  'auto': { w: 0, h: 0, label: 'Automático (ajustar al contenido)' }
};

function currentKeypadForExport() {
  const f = currentFormData();
  return {
    name: f.name || 'Keypad actual',
    location: f.location,
    color: f.color,
    btn_tl: f.btn_tl, btn_tr: f.btn_tr, btn_bl: f.btn_bl, btn_br: f.btn_br
  };
}

/**
 * Construye la plantilla SVG de producción.
 * Capas: rojo = corte de jig, azul = referencia en MDF/acrílico, negro = grabado.
 */

/* icono vectorial en mm para el archivo láser (trazo negro, sin relleno) */
function laserIcon(kind, cx, cy, d) {
  const s = d / 24;
  const P = (x, y) => `${nf(cx + (x - 12) * s, 3)} ${nf(cy + (y - 12) * s, 3)}`;
  const A = `fill="none" stroke="#000000" stroke-width="${nf(Math.max(0.18, d * 0.085), 3)}" stroke-linecap="round" stroke-linejoin="round"`;
  switch (kind) {
    case 'sun': {
      const rays = [[12, 3, 12, 6], [12, 18, 12, 21], [3, 12, 6, 12], [18, 12, 21, 12],
        [5.6, 5.6, 7.8, 7.8], [16.2, 16.2, 18.4, 18.4], [5.6, 18.4, 7.8, 16.2], [16.2, 7.8, 18.4, 5.6]];
      return `<path d="${rays.map(([a2, b2, c2, e2]) => `M ${P(a2, b2)} L ${P(c2, e2)}`).join(' ')}" ${A}/>`
        + `<circle cx="${nf(cx, 3)}" cy="${nf(cy, 3)}" r="${nf(d * 0.19, 3)}" ${A}/>`;
    }
    case 'moon': return `<path d="M ${P(16, 3.6)} A ${nf(d * 0.4, 3)} ${nf(d * 0.4, 3)} 0 1 0 ${P(16, 20.4)} A ${nf(d * 0.3, 3)} ${nf(d * 0.3, 3)} 0 1 1 ${P(16, 3.6)} Z" ${A}/>`;
    case 'bulb': return `<path d="M ${P(8.8, 15.2)} A ${nf(d * 0.3, 3)} ${nf(d * 0.3, 3)} 0 1 1 ${P(15.2, 15.2)}" ${A}/><path d="M ${P(9.8, 17.4)} L ${P(14.2, 17.4)} M ${P(10.7, 20.2)} L ${P(13.3, 20.2)}" ${A}/>`;
    case 'music': return `<path d="M ${P(9.6, 18)} L ${P(9.6, 6.4)} L ${P(18.8, 4.2)} L ${P(18.8, 15.4)}" ${A}/><circle cx="${nf(cx - d * 0.15, 3)}" cy="${nf(cy + d * 0.25, 3)}" r="${nf(d * 0.1, 3)}" ${A}/><circle cx="${nf(cx + d * 0.24, 3)}" cy="${nf(cy + d * 0.18, 3)}" r="${nf(d * 0.1, 3)}" ${A}/>`;
    case 'blind': return `<path d="M ${P(4.6, 5)} L ${P(19.4, 5)} M ${P(4.6, 9.2)} L ${P(19.4, 9.2)} M ${P(4.6, 13.4)} L ${P(19.4, 13.4)} M ${P(4.6, 17.6)} L ${P(19.4, 17.6)} M ${P(12, 17.6)} L ${P(12, 21)}" ${A}/>`;
    case 'fan': return `<circle cx="${nf(cx, 3)}" cy="${nf(cy, 3)}" r="${nf(d * 0.085, 3)}" ${A}/>` + [0, 120, 240].map(ang => {
      const rad = (ang - 90) * Math.PI / 180, r = d * 0.42;
      return `<path d="M ${nf(cx, 3)} ${nf(cy, 3)} Q ${nf(cx + Math.cos(rad + 0.6) * r * 0.55, 3)} ${nf(cy + Math.sin(rad + 0.6) * r * 0.55, 3)} ${nf(cx + Math.cos(rad) * r, 3)} ${nf(cy + Math.sin(rad) * r, 3)}" ${A}/>`;
    }).join('');
    case 'cinema': return `<rect x="${nf(cx - d * 0.38, 3)}" y="${nf(cy - d * 0.3, 3)}" width="${nf(d * 0.76, 3)}" height="${nf(d * 0.48, 3)}" rx="${nf(d * 0.07, 3)}" ${A}/><path d="M ${P(8.4, 19.2)} L ${P(15.6, 19.2)} M ${P(12, 15.6)} L ${P(12, 19.2)}" ${A}/>`;
    case 'lock': return `<rect x="${nf(cx - d * 0.27, 3)}" y="${nf(cy - d * 0.02, 3)}" width="${nf(d * 0.54, 3)}" height="${nf(d * 0.36, 3)}" rx="${nf(d * 0.07, 3)}" ${A}/><path d="M ${P(8.6, 11)} L ${P(8.6, 8.4)} A ${nf(d * 0.16, 3)} ${nf(d * 0.16, 3)} 0 0 1 ${P(15.4, 8.4)} L ${P(15.4, 11)}" ${A}/>`;
    case 'power': return `<path d="M ${P(12, 3.4)} L ${P(12, 11.2)}" ${A}/><path d="M ${P(6.4, 6.4)} A ${nf(d * 0.34, 3)} ${nf(d * 0.34, 3)} 0 1 0 ${P(17.6, 6.4)}" ${A}/>`;
    default: return '';
  }
}

/* grabado completo de una tecla en mm: icono arriba + texto abajo, igual que en pantalla */
function laserKeyEngraving(x, y, w, h, text, spec, fontMM) {
  const iconK = spec && spec.icon && spec.icon !== 'none' ? spec.icon : '';
  let out = '';
  if (iconK) {
    /* bloque icono + texto centrado verticalmente dentro de la tecla */
    const d = Math.min(h * 0.40, 4.2, w * 0.34);
    const fs = Math.max(1.3, Math.min(fontMM, h * 0.20, (w - 2.4) / (Math.max(1, String(text || '').length) * 0.68)));
    const gap = Math.max(0.6, d * 0.16);
    const blockH = d + (text ? gap + fs : 0);
    const top = y + Math.max(0.6, (h - blockH) / 2);
    out += laserIcon(iconK, x + w / 2, top + d / 2, d) + '\n';
    if (text) out += `<text x="${nf(x + w / 2)}" y="${nf(top + d + gap + fs * 0.80)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="${nf(fs, 2)}" letter-spacing="0.03" fill="#000000">${escapeXml(String(text).toUpperCase())}</text>\n`;
    return out;
  }
  const m = fitLabel(text || '', w - 2.4, h - (HW.LED_H + 3.0), fontMM);
  const lineH = m.size * 1.16;
  const ty = y + (HW.LED_H + 1.9) + (h - (HW.LED_H + 3.0) - m.lines.length * lineH) / 2 + m.size * 0.8;
  m.lines.forEach((ln, li) => {
    if (!ln) return;
    out += `<text x="${nf(x + w / 2)}" y="${nf(ty + li * lineH)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="${nf(m.size, 2)}" letter-spacing="0.03" fill="#000000">${escapeXml(ln)}</text>\n`;
  });
  return out;
}

/* --- rótulo compacto de un bloque -------------------------------------
   En modo «Bloques por keypad» cada pieza lleva su nombre encima. El texto
   completo (serie, ubicación, configuración) desbordaba el ancho del bloque y
   se montaba sobre el rótulo vecino. Ahora es `01 · KP 01 · MASTER` y, si aun
   así no cabe en (ancho del bloque − 1 mm), se reduce proporcionalmente.   */
const ROTULO_BLOQUE_MM = 2.1;      /* tamaño de letra del rótulo          */
const ANCHO_ROTULO_UTIL = 1.2;     /* margen que se deja respecto al bloque */

function rotuloBloque(it, kerf) {
  const kp = it.kp || {};
  /* el nombre se recorta a 18 caracteres: un nombre de 40 letras no cabe en
     ningún bloque, y recortarlo antes de medir es lo que permite que el resto
     del rótulo se escale bien en vez de salirse del bloque */
  let nombre = String(kp.name || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (nombre.length > 18) nombre = nombre.slice(0, 17).trim() + '…';
  const lbl = `${String(it.gi + 1).padStart(2, '0')} · ${nombre}`;
  const anchoBloque = Math.max(4, Number(it.w) - ANCHO_ROTULO_UTIL);
  const ancho = (typeof anchoEncabezadoMM === 'function')
    ? anchoEncabezadoMM(lbl, ROTULO_BLOQUE_MM)
    : lbl.length * ROTULO_BLOQUE_MM * 0.62;
  const escala = ancho > anchoBloque ? Math.max(0.55, anchoBloque / ancho) : 1;
  return { txt: lbl, ancho, anchoBloque, escala, fs: ROTULO_BLOQUE_MM * escala };
}

/* --- datos reales de tecla para la ficha técnica ----------------------
   Se leen del motor en mm (no de la calibración antigua): primero la tecla
   física según la primera serie del proyecto, y el área útil que usa
   `ajustarEtiqueta` con su margen lateral real.                           */
function datosTeclaFicha() {
  const kp = S.keypads[0] || {};
  const ser = kp.series || 'metropolitan';
  const cfg = Number(kp.btn_config) || 4;
  const dial = kp.has_dial === undefined ? seriesOf(ser).dial : !!kp.has_dial;
  const g = faceGeom(ser, cfg, null, dial);
  const rects = btnRects(ser, cfg, null, dial) || [];
  /* en las series con dos tamaños de tecla se informa la más pequeña, que es
     la que manda para el grabado */
  const w = rects.length ? Math.min(...rects.map(r => r.w)) : g.w;
  const h = rects.length ? Math.min(...rects.map(r => r.h)) : g.h;
  const anchoUtil = (typeof anchoUtilDeTecla === 'function') ? anchoUtilDeTecla(w) : w - 1.6;
  /* dos altos distintos, y conviene no confundirlos:
     · altoGrabado = zona donde puede haber trazo: debajo de la ranura LED
       (2.2 mm) y con 1.2 mm de aire abajo  →  h − 3.4
     · altoPlan    = caja que el motor usa para decidir el tamaño de letra y el
       interlineado de 2 líneas  →  h − 4.4                                  */
  const RANURA_LED = 2.2, AIRE_INFERIOR = 1.2;
  const altoGrabado = Math.max(2.6, h - RANURA_LED - AIRE_INFERIOR);
  const altoPlan = (typeof altoUtilDeTecla === 'function') ? altoUtilDeTecla(h) : h - 4.4;
  const margen = (typeof MARGEN_LATERAL_TECLA === 'number') ? MARGEN_LATERAL_TECLA : 0.8;
  return { serie: seriesOf(ser).name, cfg, dial, w, h, anchoUtil,
           altoUtil: altoGrabado, altoGrabado, altoPlan, margen,
           ranuraLed: RANURA_LED, aireInferior: AIRE_INFERIOR, rects };
}

const ETIQUETA_LAYOUT = { jig: 'Cavidades individuales', block: 'Bloques por keypad' };

function buildLaserSVG(opt) {
  const cal = readCal();
  const layout = opt.layout || 'jig';
  const showMarks = opt.marks !== false;
  const showRef = opt.ref !== false;
  const fontMM = cal.font;
  const kerf = cal.kerf;

  const list = layout === 'single' ? [currentKeypadForExport()] : S.keypads.slice();
  const warnings = [];

  /* --- unidades de colocación: cada tecla con la medida real de su serie --- */
  let items = [];   // {w,h,text,gi,si,name,kp,kind}
  if (layout === 'jig') {
    list.forEach((kp, gi) => {
      /* medidas reales: ancha 33.3 mm / dividida 16.2 mm según el layout */
      const tr = typeof teclasReales === 'function' ? teclasReales(kp) : null;
      const specs = kp.button_specs || {};
      const labels = kpLabels(kp);
      if (tr) {
        tr.teclas.forEach((t, si) => {
          const hk = kerf / 2;          // la holgura crece media por lado
          items.push({ w: t.w + hk * 2, h: t.h + hk * 2, text: labels[si] || '', gi, si,
                       name: kp.name, kp, kind: 'key', ancha: t.ancha,
                       spec: specs[si] || specs[String(si)] || null });
        });
        return;
      }
      const sKey = kp.series || 'metropolitan';
      const g = faceGeom(sKey, Number(kp.btn_config) || 4, null,
        kp.has_dial === undefined ? seriesOf(sKey).dial : !!kp.has_dial);
      labels.forEach((txt, si) => {
        items.push({ w: g.w + kerf, h: g.h + kerf, text: txt, gi, si, name: kp.name, kp, kind: 'key',
                     spec: specs[si] || specs[String(si)] || null });
      });
    });
  } else {
    list.forEach((kp, gi) => {
      const sKey = kp.series || 'metropolitan';
      const g = faceGeom(sKey, Number(kp.btn_config) || 4, null,
        kp.has_dial === undefined ? seriesOf(sKey).dial : !!kp.has_dial);
      const faceW = Math.max(g.gridW, g.dial ? g.dialD : 0);
      const faceH = g.dial ? (g.dialCY + g.dialD / 2 - g.gridY) : g.gridH;
      items.push({ w: faceW + kerf * 2, h: faceH + kerf * 2, text: null, gi, si: -1, name: kp.name, kp, kind: 'block' });
    });
  }

  const esAuto = (opt.plate || 'auto') === 'auto';
  const margin = esAuto ? 6 : 10;

  /* --- líneas del encabezado azul, calculadas ANTES de dimensionar ------
     Se necesitan aquí porque el lienzo automático debe nacer lo bastante
     ancho para que el encabezado entre: si no, la línea de CAPAS se salía
     por el borde derecho. La escala fina la aplica luego `app_4` en X.   */
  const _proj = S.projects.find(p => p.id === S.currentProjectId);
  const _seriesPresent = [...new Set(list.map(k => seriesOf(k.series).name))].join(' · ');
  const _sizes = [...new Set(list.map(k => {
    const g = faceGeom(k.series || 'metropolitan', Number(k.btn_config) || 4, null, k.has_dial);
    return `${nf(g.w)}×${nf(g.h)}`;
  }))].join(' / ');
  const CAB_TITULO = { txt: 'BEAUTOMATION · SAVANT LIGHTING DESIGNER — PLANTILLA LÁSER FIBRA 1:1 (mm)', fs: 4.0 };
  /* botones = teclas reales del proyecto, NO piezas de la plancha: en modo
     bloque cada pieza es un keypad completo, así que items.length daba 3 en
     vez de 12. Se cuentan las teclas de cada keypad según su configuración. */
  const _teclasPorKeypad = (kp) => {
    const ser = kp.series || 'metropolitan';
    const cfg = Number(kp.btn_config) || 4;
    const dial = kp.has_dial === undefined ? seriesOf(ser).dial : !!kp.has_dial;
    const r = btnRects(ser, cfg, null, dial);
    return (r && r.length) ? r.length : cfg;
  };
  const _totalTeclas = list.reduce((a, kp) => a + _teclasPorKeypad(kp), 0);
  const CAB_PROYECTO = { txt: `PROYECTO: ${escapeXml((_proj && _proj.name || '—').toUpperCase())} · ${list.length} KEYPADS · ${_totalTeclas} BOTONES · ${layout === 'jig' ? 'CAVIDADES INDIVIDUALES' : 'BLOQUES POR KEYPAD'} · SERIES: ${escapeXml(_seriesPresent.toUpperCase())}`, fs: 2.5 };
  const CAB_CAPAS = { txt: `TECLA: ${_sizes} mm · JUEGO ${nf(kerf, 2)} mm · ${new Date().toLocaleString('es-EC')} · CAPAS: ROJO #FF0000 CORTE JIG · AZUL #0000FF REFERENCIA · NEGRO #000000 GRABADO`, fs: 2.2 };
  const CAB_LINEAS = [CAB_TITULO, CAB_PROYECTO, CAB_CAPAS];
  /* piso de legibilidad: por debajo de 72 % el encabezado se lee mal, así que
     antes de comprimirlo tanto se ensancha el lienzo automático */
  const ESCALA_MIN_ENCABEZADO = 0.86;   /* el encabezado conserva su trazo vertical */
  const anchoCab = (l) => (typeof anchoEncabezadoMM === 'function')
    ? anchoEncabezadoMM(l.txt, l.fs)
    : l.txt.length * l.fs * 0.60;                       /* estimación de respaldo */
  const cabNecesita = Math.max(...CAB_LINEAS.map(anchoCab));
  const headerH = showMarks ? 19 : 6;
  const bedKey = opt.plate || '600x400';
  const bed = PLATES[bedKey] || PLATES['600x400'];
  let sheetW = bed.w, sheetH = bed.h;
  const gapCellsX = layout === 'jig' ? Math.max(2, kerf + 1.6) : 10;
  const gapCellsY = layout === 'jig' ? Math.max(2, kerf + 1.6) : 12;

  /* --- empaquetado por flujo: respeta el tamaño de cada pieza --- */
  /* en automático se empaqueta a un ancho cómodo (600 mm) y al final el
     lienzo se recorta al contenido: ni columnas infinitas ni MDF de sobra */
  const anchoEmpaque = esAuto ? 600 : sheetW;
  const limitW = anchoEmpaque - 2 * margin;
  const limitH = esAuto ? 1e9 : (sheetH - 2 * margin - headerH - (showMarks ? 14 : 0));
  let cx = 0, cy = 0, rowH = 0, overflow = false;
  items.forEach(it => {
    if (cx > 0 && cx + it.w > limitW) { cx = 0; cy += rowH + gapCellsY; rowH = 0; }
    it.x = margin + cx;
    it.y = margin + headerH + cy;
    cx += it.w + gapCellsX;
    rowH = Math.max(rowH, it.h);
    if (cy + it.h > limitH) overflow = true;
  });
  /* plancha automática: el lienzo se ajusta al contenido + 6 mm por lado */
  if (esAuto) {
    /* sin piezas, Math.max() devuelve -Infinity y el SVG salía con
       height="-Infinitymm": el archivo se descargaba vacío e ilegible.
       Con la lista vacía se usa un lienzo mínimo digno del encabezado. */
    const der = items.length ? Math.max(...items.map(it => it.x + it.w)) : 100;
    const abajo = items.length ? Math.max(...items.map(it => it.y + it.h)) : 20;
    /* ancho mínimo: contenido + margen, la regla de 100 mm y el encabezado
       completo comprimido como mucho hasta el piso de legibilidad */
    /* + margin × 3: el texto arranca en x = margin, así que el ancho interior
       disponible es sheetW − margin − x. Con tope para que un nombre de
       proyecto larguísimo no estire la plancha sin límite. */
    /* en modo bloque el rótulo va ARRIBA de cada pieza y puede ser más ancho
       que el bloque: hay que reservarle sitio o se pega al bloque vecino */
    const conRotulo = items.filter(it => it.kind === 'block');
    const anchoPorRotulo = conRotulo.length
      ? Math.max(...conRotulo.map(it => rotuloBloque(it, kerf).ancho)) + margin * 2
      : 0;
    const anchoPorCabecera = Math.min(cabNecesita * ESCALA_MIN_ENCABEZADO + margin * 3, anchoEmpaque);
    sheetW = Math.max(Math.ceil((der + margin) * 10) / 10, margin + 104,
                      Math.ceil(anchoPorCabecera * 10) / 10, Math.ceil(anchoPorRotulo * 10) / 10);
    sheetH = Math.ceil((abajo + (showMarks ? 11 : margin)) * 10) / 10;
    overflow = false;
  }
  if (overflow && !esAuto) {
    warnings.push(`El lote no cabe en una plancha ${bed.label}: se necesitan ${Math.ceil((cy + rowH) / limitH)} planchas. Exporta por tandas o cambia de plancha.`);
  }

  /* --- capas --- */
  let cut = '', ref = '', eng = '';

  if (showMarks) {
    /* en automático las marcas van en el margen, sin invadir las cavidades */
    const m = esAuto ? 2.5 : 5;
    const L6 = esAuto ? 2.4 : 6;
    [[m, m], [sheetW - m, m], [m, sheetH - m], [sheetW - m, sheetH - m]].forEach(([x, y]) => {
      cut += `<path d="M${nf(x - L6 / 2)} ${nf(y)}H${nf(x + L6 / 2)}M${nf(x)} ${nf(y - L6 / 2)}V${nf(y + L6 / 2)}" stroke="#FF0000" stroke-width="0.2" fill="none"/>\n`;
    });
    cut += `<rect x="0.5" y="0.5" width="${nf(sheetW - 1)}" height="${nf(sheetH - 1)}" fill="none" stroke="#FF0000" stroke-width="0.15"/>\n`;

    const rx = margin, ry = sheetH - (esAuto ? 4.5 : 8);
    ref += `<g stroke="#0000FF" stroke-width="0.15" fill="none">
      <path d="M${rx} ${ry}h100"/>
      ${Array.from({ length: 21 }, (_, i) => `<path d="M${nf(rx + i * 5)} ${ry}v${i % 2 === 0 ? 2.4 : 1.2}"/>`).join('')}
      <text x="${rx}" y="${nf(ry - 2)}" font-family="Arial, sans-serif" font-size="2.6" fill="#0000FF" stroke="none">REGLA CONTROL 100 mm — VERIFICAR ESCALA 1:1 ANTES DE CORTAR</text>
    </g>\n`;

    ref += `<g font-family="Arial, Helvetica, sans-serif" fill="#0000FF">
      <text x="${margin}" y="${nf(margin + 3.4)}" font-size="${CAB_TITULO.fs}" font-weight="bold">${CAB_TITULO.txt}</text>
      <text x="${margin}" y="${nf(margin + 7.6)}" font-size="${CAB_PROYECTO.fs}">${CAB_PROYECTO.txt}</text>
      <text x="${margin}" y="${nf(margin + 11.4)}" font-size="${CAB_CAPAS.fs}">${CAB_CAPAS.txt}</text>
    </g>\n`;
  }

  /* --- dibujo de cada pieza --- */
  items.forEach((it, i) => {
    const x = it.x, y = it.y;

    if (it.kind === 'key') {
      /* cavidad real: contorno de la tecla + chaflán poka-yoke arriba a la derecha */
      const cav = (typeof cavidadJig === 'function')
        ? cavidadJig(x, y, it.w - kerf, it.h - kerf, kerf)
        : null;
      cut += cav
        ? `<path d="${cav.d}" fill="none" stroke="#FF0000" stroke-width="0.05"/>\n`
        : `<rect x="${nf(x)}" y="${nf(y)}" width="${nf(it.w)}" height="${nf(it.h)}" rx="0.8" fill="none" stroke="#FF0000" stroke-width="0.05"/>\n`;
      const kw = it.w - kerf, kh = it.h - kerf;
      eng += laserKeyEngraving(x + kerf / 2, y + kerf / 2, kw, kh, it.text, it.spec, fontMM);
      if (showRef) {
        ref += `<text x="${nf(x + 0.7)}" y="${nf(y + 1.55)}" font-family="Arial, sans-serif" font-size="1.35" opacity=".85" fill="#0000FF">${String(it.gi + 1).padStart(2, '0')}B${it.si + 1}</text>\n`;
      }
      return;
    }

    /* --- bloque: huella completa del keypad con sus cavidades reales --- */
    const kp = it.kp || currentKeypadForExport();
    const bSer = kp.series || 'metropolitan';
    const bCfg = Number(kp.btn_config) || 4;
    const bHasDial = kp.has_dial === undefined ? seriesOf(bSer).dial : !!kp.has_dial;
    const g = faceGeom(bSer, bCfg, null, bHasDial);
    const bRects = btnRects(bSer, bCfg, null, bHasDial);
    const bLabels = kpLabels(kp);
    const gx0 = Math.min(...bRects.map(r => r.x));
    const gy0 = Math.min(...bRects.map(r => r.y));

    cut += `<rect x="${nf(x)}" y="${nf(y)}" width="${nf(it.w)}" height="${nf(it.h)}" fill="none" stroke="#FF0000" stroke-width="0.25" stroke-dasharray="3 1.5"/>\n`;
    if (bHasDial) {
      cut += `<circle cx="${nf(x + kerf + g.dialCX - gx0)}" cy="${nf(y + kerf + g.dialCY - gy0)}" r="${nf(g.dialD / 2 + 0.15)}" fill="none" stroke="#FF0000" stroke-width="0.15"/>\n`;
    }
    bRects.forEach((rc, bi) => {
      const px0 = x + kerf + (rc.x - gx0);
      const py0 = y + kerf + (rc.y - gy0);
      cut += (typeof pokaYokePath === 'function')
        ? `<path d="${pokaYokePath(px0, py0, rc.w + kerf, rc.h + kerf, 1.2)}" fill="none" stroke="#FF0000" stroke-width="0.05"/>\n`
        : `<rect x="${nf(px0)}" y="${nf(py0)}" width="${nf(rc.w + kerf)}" height="${nf(rc.h + kerf)}" rx="0.8" fill="none" stroke="#FF0000" stroke-width="0.15"/>\n`;
      const bSpecs = (kp.button_specs || {});
      eng += laserKeyEngraving(px0, py0, rc.w + kerf, rc.h + kerf, bLabels[bi] || '',
        bSpecs[bi] || bSpecs[String(bi)], fontMM);
      if (showRef) {
        ref += `<text x="${nf(px0 + 0.6)}" y="${nf(py0 + (rc.h + kerf) - 0.9)}" font-family="Arial, sans-serif" font-size="1.5" fill="#0000FF">B${bi + 1}</text>\n`;
      }
    });
    if (showRef) {
      /* rótulo compacto, encogido si hace falta para no invadir el bloque vecino */
      const rot = rotuloBloque(it, kerf);
      const util = (typeof anchoInteriorPlancha === 'function')
        ? anchoInteriorPlancha(`<svg viewBox="0 0 ${sheetW} ${sheetH}"></svg>`) : sheetW - 12;
      const tope = Math.max(6, util - x);          // de su x al borde interior
      const anchoMax = Math.min(rot.anchoBloque, tope);
      const esc = rot.ancho > anchoMax ? Math.max(0.5, anchoMax / rot.ancho) : 1;
      /* el tamaño se redondea HACIA ABAJO: al redondear al alza, el rótulo
         quedaba 0.05 mm más ancho que el bloque */
      const fsFinal = Math.floor(ROTULO_BLOQUE_MM * esc * 100) / 100;
      ref += `<text x="${nf(x)}" y="${nf(y - 1.6)}" font-family="Arial, sans-serif" `
        + `font-size="${nf(fsFinal, 2)}" fill="#0000FF">${escapeXml(rot.txt)}</text>\n`;
    }
  });

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:bx="https://boxy-svg.com" width="${nf(sheetW)}mm" height="${nf(sheetH)}mm" viewBox="0 0 ${nf(sheetW)} ${nf(sheetH)}">
<title>BEAUTOMATION · Savant Lighting Designer · Plantilla láser fibra 1:1</title>
<desc>Rojo #FF0000: corte de jig. Azul #0000FF: referencia en MDF y marcas de registro. Negro #000000: grabado en teclas. Escala real 1 unidad = 1 mm.</desc>
<!-- ============ CAPA 1 · ROJO #FF0000 · CORTE JIG ============ -->
<g id="1_CORTE_JIG_FF0000" inkscape:label="Corte jig" stroke-linecap="round" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape">
${cut}</g>
<!-- ============ CAPA 2 · AZUL #0000FF · REFERENCIA MDF ============ -->
<g id="2_REFERENCIA_MDF_0000FF" inkscape:label="Referencia MDF" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape">
${ref}</g>
<!-- ============ CAPA 3 · NEGRO #000000 · GRABADO TECLAS ============ -->
<g id="3_GRABADO_TECLAS_000000" inkscape:label="Grabado teclas" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape">
${eng}</g>
<!-- Plancha: ${nf(sheetW)} x ${nf(sheetH)} mm · ${items.length} ${layout === 'jig' ? 'cavidades' : 'bloques'} · Generado ${new Date().toISOString()} -->
</svg>`;

  const ys = [...new Set(items.map(it => Math.round(it.y * 10) / 10))].sort((a, b) => a - b);
  const perRow = items.filter(it => Math.round(it.y * 10) / 10 === ys[0]).length;
  const stats = {
    sheetW, sheetH, cells: items.length, perRow, rows: ys.length,
    cutOps: (cut.match(/<rect|<path|<circle/g) || []).length,
    texts: (eng.match(/<path/g) || []).length,          // textos ya convertidos a curvas
    textosComoTexto: (eng.match(/<text/g) || []).length, // debería ser 0
    auto: esAuto
  };

  return { svg, warnings, stats };
}

/* --------------------------- vista previa / descarga --------------------------- */
function svgOptions() {
  const plate = $('svgPlate')?.value || '600x400';
  return {
    layout: $('svgLayout').value,
    plate,
    marks: $('svgMarks').checked,
    ref: $('svgRef').checked,
    fit: $('svgFit').checked
  };
}

function openSvgModal() {
  if (!S.keypads.length) return toast('Agrega al menos un keypad antes de exportar', 'err');
  openModal('svgModal');
  refreshSvgPreview();
}

function refreshSvgPreview() {
  const frame = $('svgPreviewFrame');
  const warnBox = $('svgWarnings');
  const dims = $('svgDims');
  try {
    const out = buildLaserSVG(svgOptions());
    frame.innerHTML = out.svg;
    const svgEl = frame.querySelector('svg');
    if (svgEl) {
      svgEl.removeAttribute('width'); svgEl.removeAttribute('height');
      const z = $('svgZoom')?.value || 'fit';
      if (z === 'fit') { svgEl.style.width = '100%'; svgEl.style.maxWidth = '100%'; }
      else { svgEl.style.width = (out.stats.sheetW * parseFloat(z)).toFixed(0) + 'px'; svgEl.style.maxWidth = 'none'; }
    }
    dims.textContent = `Plancha ${nf(out.stats.sheetW)} × ${nf(out.stats.sheetH)} mm · ${out.stats.cells} ${svgOptions().layout === 'jig' ? 'cavidades' : 'bloques'} · ${out.stats.texts} textos`;
    warnBox.innerHTML = out.warnings.length
      ? `<div class="warnbox">${out.warnings.map(w => '• ' + escapeHtml(w)).join('<br>')}</div>`
      : '';
  } catch (e) {
    console.error(e);
    frame.innerHTML = `<div class="warnbox">No se pudo generar la vista previa: ${escapeHtml(e.message)}</div>`;
  }
}

function downloadSvg(withSpec = false) {
  const opt = svgOptions();
  const out = buildLaserSVG(opt);
  if (!S.keypads.length) {
    /* exportar una plancha sin nada solo confunde al taller */
    toast('No hay keypads en el proyecto: agrega al menos uno antes de exportar');
    return;
  }
  const proj = S.projects.find(p => p.id === S.currentProjectId);
  const base = `Laser_Fibra_Savant_${slug(proj?.name || 'proyecto')}_${S.keypads.length}KP_${opt.layout}`;
  downloadFile(`${base}.svg`, out.svg, 'image/svg+xml');

  if (withSpec) {
    /* La ficha se arma con los valores REALES del motor en mm, no con la
       calibración antigua: la tecla física de la serie del proyecto, el área
       útil que usa `ajustarEtiqueta` y su margen lateral. */
    const tk = datosTeclaFicha();
    const teclasPorKp = S.keypads.map(kp => {
      const ser = kp.series || 'metropolitan';
      const cfg = Number(kp.btn_config) || 4;
      const dial = kp.has_dial === undefined ? seriesOf(ser).dial : !!kp.has_dial;
      return (btnRects(ser, cfg, null, dial) || []).length || cfg;
    });
    const totalTeclas = teclasPorKp.reduce((a, b) => a + b, 0);
    const dist = ETIQUETA_LAYOUT[opt.layout] || opt.layout;
    const spec = [
      'BEAUTOMATION · SAVANT LIGHTING DESIGNER — FICHA TÉCNICA DE PRODUCCIÓN',
      '='.repeat(68),
      `Proyecto:            ${proj?.name || '—'}`,
      `Generado:            ${new Date().toLocaleString('es-EC')}`,
      `Keypads:             ${S.keypads.length}`,
      `Botones a grabar:    ${totalTeclas}  (${S.keypads.length} keypad${S.keypads.length === 1 ? '' : 's'})`,
      `Archivo SVG:         ${base}.svg`,
      `Plancha:             ${nf(out.stats.sheetW)} × ${nf(out.stats.sheetH)} mm`,
      `Distribución:        ${dist}`,
      `Serie de referencia: ${tk.serie} · ${tk.cfg} botones${tk.dial ? ' + dial' : ''}`,
      `Tecla física:        ${nf(tk.w)} × ${nf(tk.h)} mm`,
      `Área útil grabado:   ${nf(tk.anchoUtil)} × ${nf(tk.altoGrabado)} mm`
        + `  (margen lateral ${nf(tk.margen, 2)} mm por lado)`,
      `Ranura LED reservada: ${nf(tk.ranuraLed, 1)} mm arriba + ${nf(tk.aireInferior, 1)} mm de aire abajo`,
      `Bloque de texto:     hasta ${nf(tk.altoPlan)} mm de alto (2 líneas con interlineado 1.22)`,
      `Letra:               2.6 mm máx · 1.9 mm mín · 2 líneas 1.55 mm`,
      `Juego inserción:     ${nf(opt.kerf !== undefined ? opt.kerf : readCal().kerf, 2)} mm`,
      '',
      'CAPAS (mantener colores exactos al importar en LightBurn / EzCad):',
      '  #FF0000  CORTE JIG    Jig guía en MDF 6 mm o acrílico. Pasadas según espesor.',
      '  #0000FF  REFERENCIA   Texto guía sobre el MDF. Marcar (no cortar).',
      '  #000000  GRABADO      Texto en teclas Savant. Fibra 20–30 W, 600–900 mm/s, 1 pasada.',
      '',
      'El grabado va 100 % en curvas vectoriales (sin fuentes ni <text>):',
      'no hay que instalar tipografías en la máquina.',
      '',
      'Antes de cortar: verificar la regla de control de 100 mm en la plancha impresa.',
      ''
    ].join('\n');
    downloadFile(`${base}_ficha.txt`, spec, 'text/plain');
  }
  toast(withSpec ? 'SVG + ficha descargados' : 'Plantilla SVG descargada');
}

/* =====================================================================
   13. FICHA DE APROBACIÓN IMPRIMIBLE (A4 · PDF vía window.print)
   ------------------------------------------------------------------ */

/* Regla de control impresa a escala real (unidades = mm del PDF) */
function rulerSVG(mm) {
  const H = 7, tick = 0.25;
  let ticks = '', labels = '';
  for (let i = 0; i <= mm; i += 5) {
    const h = i % 10 === 0 ? 3.4 : 1.9;
    ticks += `<path d="M${i} ${H}v${-h}" stroke="#101318" stroke-width="${tick}"/>`;
    if (i % 10 === 0) labels += `<text x="${i}" y="${H + 2.5}" font-family="Arial, sans-serif" font-size="2.2" fill="#333" text-anchor="middle">${i}</text>`;
  }
  return `<svg viewBox="-2 0 ${mm + 4} ${H + 4}" width="${mm + 4}mm" height="${H + 4}mm" xmlns="http://www.w3.org/2000/svg" style="display:block;margin-top:2mm">
    <path d="M0 ${H}H${mm}" stroke="#101318" stroke-width="${tick}" fill="none"/>
    ${ticks}${labels}
  </svg>`;
}

/* Tecla de muestra a escala 1:1 (comparar con la tecla física) */
function sampleKeySVG(cal) {
  return `<svg viewBox="-0.2 -0.2 ${cal.w + 0.4} ${cal.h + 0.4}" width="${nf(cal.w + 0.4)}mm" height="${nf(cal.h + 0.4)}mm" xmlns="http://www.w3.org/2000/svg" style="display:block;flex:none">
    <rect x="0" y="0" width="${cal.w}" height="${cal.h}" rx="0.8" fill="none" stroke="#101318" stroke-width="0.14"/>
    <text x="${nf(cal.w / 2)}" y="${nf(cal.h / 2 + 0.8)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="2.2" fill="#333">${nf(cal.w)} × ${nf(cal.h)} mm</text>
  </svg>`;
}

/* --- teclas de muestra para el control de escala ----------------
   El control debe enseñar la tecla REAL del proyecto, no una medida fija.
   Devuelve hasta 3 tamaños distintos, cada uno a escala 1:1 en mm.      */
function muestrasTeclaProyecto() {
  const vistos = new Map();
  S.keypads.forEach(kp => {
    const ser = kp.series || 'metropolitan';
    const cfg = Number(kp.btn_config) || 4;
    const dial = kp.has_dial === undefined ? seriesOf(ser).dial : !!kp.has_dial;
    (btnRects(ser, cfg, null, dial) || []).forEach(r => {
      const clave = `${nf(r.w, 1)}×${nf(r.h, 1)}`;
      if (!vistos.has(clave)) vistos.set(clave, { w: r.w, h: r.h });
    });
  });
  return [...vistos.values()].slice(0, 3);
}

function buildPrintSheet() {
  const proj = S.projects.find(p => p.id === S.currentProjectId);
  const cal = readCal();
  /* 6 por hoja en 3 columnas: con el dibujo del keypad visible hace falta más
     sitio que cuando las tarjetas salían vacías */
  const perPage = 6;   /* lo que cabe de verdad: 2 filas de 3 con el dibujo visible */
  const COLS = 3;
  const pages = Math.max(1, Math.ceil(S.keypads.length / perPage));
  const today = new Date().toLocaleDateString('es-EC', { day: '2-digit', month: 'long', year: 'numeric' });
  let html = '';

  for (let p = 0; p < pages; p++) {
    const slice = S.keypads.slice(p * perPage, (p + 1) * perPage);
    html += `<div class="print-page">
      <div class="print-head">
        <div class="print-brand">BEAUTOMATION
          <small>Integración &amp; domótica de lujo · Savant · Lutron · Ecuador</small>
        </div>
        <div class="print-doc">
          <b>Hoja de aprobación de grabado</b>
          Proyecto: ${escapeHtml(proj?.name || '—')}<br>
          Fecha: ${today}<br>
          Página ${p + 1} de ${pages} · ${S.keypads.length} keypads
        </div>
      </div>

      ${p === 0 ? (() => {
        /* medidas REALES del proyecto, no una referencia fija */
        const muestras = muestrasTeclaProyecto();
        const medidas = muestras.map(m => `${nf(m.w, 1)} × ${nf(m.h, 1)}`).join(' · ');
        return `
      <div class="print-calib">
        <div style="font-size:7.5pt;font-weight:700">CONTROL DE ESCALA — imprimir al 100 % (sin “ajustar a la página”)</div>
        ${rulerSVG(100)}
        <div style="display:flex;gap:6mm;align-items:flex-start;margin-top:3mm">
          ${muestras.map(m => sampleKeySVG(m)).join('')}
          <div style="font-size:6.5pt;color:#444;line-height:1.5">
            La regla debe medir exactamente <b>100 mm</b> y la${muestras.length > 1 ? 's teclas' : ' tecla'} de muestra <b>${medidas} mm</b>, medida${muestras.length > 1 ? 's' : ''} real${muestras.length > 1 ? 'es' : ''} de la serie del proyecto. Si no coincide, corrija la escala de impresión y vuelva a imprimir.<br>
            Comparar la tecla de muestra contra la tecla física desmontada antes de cortar el jig.
          </div>
        </div>
      </div>`;
      })() : ''}

      <div class="print-grid">
        ${slice.map((kp, i) => {
      const idx = p * perPage + i + 1;
      const hw = productRender(kp, { night: false });
      return `<div class="print-card">
            <div class="pc-head"><span>#${String(idx).padStart(2, '0')}</span><span style="font-weight:600;color:#555;font-size:6.5pt">${escapeHtml(FINISH_LABEL[kp.color] || kp.color)}</span></div>
            <div class="pc-sub"><b>${escapeHtml(kp.name)}</b><br>${escapeHtml(kp.location || 'Sin ubicación')}</div>
            <div class="pc-hw">${hw}</div>
            <div class="pc-ok"><span class="pc-box"></span> Aprobado</div>
          </div>`;
    }).join('')}
      </div>

      ${(p === pages - 1) ? `
      <div class="print-sign ${Math.ceil(slice.length / COLS) <= 2 ? 'sign-inline' : ''}">
        <div><div class="line"></div>Cliente · nombre y firma</div>
        <div><div class="line"></div>Fecha de aprobación</div>
        <div><div class="line"></div>BEAUTOMATION · responsable de taller</div>
      </div>` : ''}

      <div class="print-foot">
        <span>Escala de grabado 1:1 · tecla ${muestrasTeclaProyecto().map(m => `${nf(m.w, 1)} × ${nf(m.h, 1)}`).join(' / ')} mm · acabados Snow White / Black / Light Almond</span>
        <span>BEAUTOMATION-EC · documentación de producción</span>
      </div>
    </div>`;
  }
  return html;
}

function preparePrintSheet() {
  if (!S.keypads.length) return toast('Agrega keypads para generar la ficha', 'err');
  $('printSheet').innerHTML = buildPrintSheet();
  setTimeout(() => window.print(), 120);
}

/* =====================================================================
   14. MIGRACIÓN DE DATOS LOCALES A SUPABASE
   ------------------------------------------------------------------ */
async function maybeOfferMigration() {
  let local;
  try { local = JSON.parse(localStorage.getItem(CFG.storeLocal) || 'null'); } catch { local = null; }
  if (!local || !local.projects?.length) return;
  if (localStorage.getItem('be_migrated') === '1') return;
  const ok = await confirmDialog(
    `Encontramos ${local.projects.length} proyecto(s) guardados en este equipo. ¿Quieres subirlos a tu cuenta de Supabase ahora?`,
    { title: 'Migrar datos locales', okText: 'Subir a la nube', danger: false }
  );
  if (!ok) return;
  try {
    for (const p of local.projects) {
      const np = await DB.createProject(p.name);
      const rows = (local.keypads || []).filter(k => k.project_id === p.id).map(k => ({
        project_id: np.id, user_id: S.user.id,
        name: k.name, location: k.location || '', color: k.color || 'snow-white',
        btn_tl: k.btn_tl || '', btn_tr: k.btn_tr || '', btn_bl: k.btn_bl || '', btn_br: k.btn_br || '',
        series: k.series || 'metropolitan', btn_config: Number(k.btn_config) || 4,
        has_dial: k.has_dial === undefined ? true : !!k.has_dial,
        labels: k.labels || [], led_color: k.led_color || 'warm', button_specs: k.button_specs || {},
        position_order: k.position_order || 1
      }));
      if (rows.length) await DB.createKeypads(rows);
    }
    localStorage.setItem('be_migrated', '1');
    toast('Datos migrados a Supabase');
    await loadProjects();
  } catch (e) {
    handleDbError('No se pudo migrar', e);
  }
}

/* =====================================================================
   15. ATAJOS Y ARRANQUE
   ------------------------------------------------------------------ */
/* Un campo de texto siempre tiene prioridad: los atajos no se disparan
   mientras el foco esté escribiendo (escenario del usuario: teclear espacios
   o usar el teclado dentro de "Grabado por tecla"). */
function focoEnCampoDeTexto() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = (el.tagName || '').toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
}

document.addEventListener('keydown', e => {
  const enCampo = focoEnCampoDeTexto();
  const guardar = (e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 's';
  if (enCampo && !guardar) return;            /* escribir manda */
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal:not(.hidden)').forEach(m => {
      if (m.id === 'confirmModal') return;
      m.classList.add('hidden');
    });
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    if (!$('appScreen').classList.contains('hidden')) {
      e.preventDefault();
      saveKeypad();
    }
  }
});
