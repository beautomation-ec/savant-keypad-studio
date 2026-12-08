/* ============================================================================
   5. RENDER OFICIAL — fotos de producto de savant.com + grabado en vivo
   El chasis NO se dibuja: se usa la foto/render oficial de Savant. Encima va
   una capa SVG con el grabado (texto + icono), el dial y el LED. Cuando la
   combinación serie × botones × dial × acabado no existe en foto oficial, el
   keypad se dibuja con el mismo motor de milímetros que usa el láser.
   ========================================================================== */

const LED_COLORS = [
  { k: 'warm',    n: 'Blanco cálido', c: '#FFE2B8' },
  { k: 'cool',    n: 'Blanco frío',   c: '#F2FAFF' },
  { k: 'amber',   n: 'Ámbar',         c: '#FFB43A' },
  { k: 'blue',    n: 'Azul',          c: '#4DA6FF' },
  { k: 'green',   n: 'Verde',         c: '#6CE59B' },
  { k: 'red',     n: 'Rojo',          c: '#FF6B6B' },
  { k: 'magenta', n: 'Magenta',       c: '#F07BFF' },
  { k: 'cyan',    n: 'Cian',          c: '#63D8FF' },
  { k: 'off',     n: 'Apagado (solo grabado)', c: '#8B9099' },
];

const ICONS = [
  { k: 'none',   n: 'Sin icono' },
  { k: 'sun',    n: 'Sol / Brillo' },
  { k: 'moon',   n: 'Luna / Noche' },
  { k: 'bulb',   n: 'Bombilla' },
  { k: 'music',  n: 'Música / Nota' },
  { k: 'blind',  n: 'Persiana' },
  { k: 'fan',    n: 'Ventilador' },
  { k: 'cinema', n: 'Cine / TV' },
  { k: 'lock',   n: 'Candado' },
  { k: 'power',  n: 'Power' },
];

/* miniaturas de la portada (una por familia) */
const SV_IMG = {
  ascend:       { std: 'sv_ascend.webp' },
  metropolitan: { std: 'sv_metro.webp' },
  echo:         { std: 'sv_echo.webp' },
};

/* Ventanas de teclas medidas sobre cada foto oficial: [x0, y0, x1, y1] en
   fracciones de la imagen, más el número de filas y columnas del producto. */
/* proporción real de cada render (para que las teclas caigan exactamente
   donde están en la foto, sin desfase de letterbox) */
const IMG_SIZE = {
  'asc2': [
    643,
    1000
  ],
  'asc4': [
    643,
    1000
  ],
  'asc5': [
    643,
    1000
  ],
  'echo2': [
    633,
    1000
  ],
  'echo4d': [
    641,
    1000
  ],
  'echo6': [
    643,
    1000
  ],
  'metro2': [
    633,
    1000
  ],
  'metro4d': [
    637,
    1000
  ],
  'metro6': [
    637,
    1000
  ]
};

const WIN = {
  /* ventanas medidas sobre los renders oficiales recortados (assets/p_*.webp)
     [x0, y0, x1, y1] en fracciones de la imagen · filas, columnas · alto relativo
     de cada fila (en Ascend la última fila es más baja: par subir/bajar) */
  asc2:    [0.2908, 0.2170, 0.7061, 0.7870, 2, 1, [1, 1]],
  asc4:    [0.2551, 0.3550, 0.7045, 0.7560, 4, 1, [1, 1, 1, 1]],
  asc5:    [0.2939, 0.3550, 0.7045, 0.7560, 4, 1, [1, 1, 1, 1]],
  echo6:   [0.2955, 0.2610, 0.7092, 0.7380, 5, 1, [1, 1, 1, 1, 1]],
  echo4d:  [0.3040, 0.2560, 0.7145, 0.4390, 2, 2, [1, 1]],
  echo2:   [0.2884, 0.2610, 0.7100, 0.7380, 2, 1, [1, 1]],
  metro6:  [0.2857, 0.2580, 0.7096, 0.7420, 5, 1, [1, 1, 1, 1, 1]],
  metro4d: [0.2882, 0.2530, 0.7071, 0.4290, 2, 2, [1, 1]],
  metro2:  [0.2873, 0.2570, 0.7096, 0.7390, 2, 1, [1, 1]],
};
/* estructura de filas: 1 = tecla de ancho completo · 2 = dos teclas en esa fila
   (Metropolitan no publica foto de 2/3/4 botones: se usan las filas superiores
   del render oficial de 6 botones, que es el mismo hardware) */
const ROWS = {
  asc2:    [1, 1],
  asc4:    [1, 1, 1, 1],
  asc5:    [1, 1, 1, 2],
  echo6:   [1, 1, 1, 1, 2],
  echo4d:  [2, 2],
  metro6:  [1, 1, 1, 1, 2],
  metro4d: [2, 2],
  metro2:  [1, 1],
  echo2:   [1, 1],
};

/* ---------------------------------------------------------------------------
   Geometrías oficiales de Savant (publicadas en savant.com):
     asc2 · asc4 · asc5  (Ascend: 2, 4 y 5 botones)
     metro6 · metro4d    (Metropolitan: 6 botones / 4 botones + dial)
     echo6 · echo4d      (Echo: 6 botones / 4 botones + dial)
   Cada combinación serie × botones × dial usa la geometría oficial más cercana
   y se recolorea con los 9 colores de la paleta Savant (assets/p_<geo>_<color>).
--------------------------------------------------------------------------- */
const GEO_OF = (seriesKey, cfg, dial) => {
  const k = String(seriesKey);
  if (k === 'ascend') return cfg <= 2 ? 'asc2' : cfg <= 4 ? 'asc4' : 'asc5';
  /* Savant SOLO publica estos renders de Metropolitan y Echo:
       2 botones (paddle) · 4 botones + dial · 6 botones
     El resto de configuraciones (3, 4 sin dial, 5) se dibujan a escala real
     con el mismo motor de milímetros del láser, para que el número y la
     disposición de teclas sea siempre el correcto. */
  /* Los asset *_4d que teníamos NO son la versión con perilla: son el keypad de
     5 botones con flechas ∧∨. El dial real (2 arriba + Ø30.5 + 2 abajo) se dibuja
     con el motor de milímetros, que además es el que manda al láser. */
  if (k === 'metropolitan') {
    if (dial) return null;
    if (cfg <= 2) return 'metro2';
    if (cfg >= 6) return 'metro6';
    return null;
  }
  if (dial) return null;
  if (cfg <= 2) return 'echo2';
  if (cfg >= 6) return 'echo6';
  return null;
};

function photoFor(seriesKey, cfg, dial, finishKey) {
  const geo = GEO_OF(seriesKey, cfg, dial);
  if (!geo || !WIN[geo]) return null;          /* sin render oficial: dibujo 1:1 */
  const key = geo;
  const [x0, y0, x1, y1, rows, cols, roww] = WIN[key];
  const file = `p_${key}_${finishKey}.webp`;
  return { img: file, key, x0, y0, x1, y1, rows, cols, rowStruct: ROWS[key], rowW: roww || Array(rows).fill(1), cells: rows * cols };
}

/* ---------------- iconos vectoriales minimalistas (caja 24) ---------------- */
function iconPath(kind, cx, cy, d, stroke) {
  const s = d / 24;
  const P = (x, y) => `${nf(cx + (x - 12) * s, 2)} ${nf(cy + (y - 12) * s, 2)}`;
  const A = `fill="none" stroke="${stroke}" stroke-width="${nf(d * 0.085, 2)}" stroke-linecap="round" stroke-linejoin="round"`;
  switch (kind) {
    case 'sun': {
      const rays = [[12, 3, 12, 6], [12, 18, 12, 21], [3, 12, 6, 12], [18, 12, 21, 12],
        [5.6, 5.6, 7.8, 7.8], [16.2, 16.2, 18.4, 18.4], [5.6, 18.4, 7.8, 16.2], [16.2, 7.8, 18.4, 5.6]];
      return `<path d="${rays.map(([a, b, c, e]) => `M ${P(a, b)} L ${P(c, e)}`).join(' ')}" ${A}/>`
        + `<circle cx="${nf(cx, 2)}" cy="${nf(cy, 2)}" r="${nf(d * 0.19, 2)}" ${A}/>`;
    }
    case 'moon':
      return `<path d="M ${P(16, 3.6)} A ${nf(d * 0.4, 2)} ${nf(d * 0.4, 2)} 0 1 0 ${P(16, 20.4)} A ${nf(d * 0.3, 2)} ${nf(d * 0.3, 2)} 0 1 1 ${P(16, 3.6)} Z" ${A}/>`;
    case 'bulb':
      return `<path d="M ${P(8.8, 15.2)} A ${nf(d * 0.3, 2)} ${nf(d * 0.3, 2)} 0 1 1 ${P(15.2, 15.2)}" ${A}/>`
        + `<path d="M ${P(9.8, 17.4)} L ${P(14.2, 17.4)} M ${P(10.7, 20.2)} L ${P(13.3, 20.2)}" ${A}/>`;
    case 'music':
      return `<path d="M ${P(9.6, 18)} L ${P(9.6, 6.4)} L ${P(18.8, 4.2)} L ${P(18.8, 15.4)}" ${A}/>`
        + `<circle cx="${nf(cx - d * 0.15, 2)}" cy="${nf(cy + d * 0.25, 2)}" r="${nf(d * 0.1, 2)}" ${A}/>`
        + `<circle cx="${nf(cx + d * 0.24, 2)}" cy="${nf(cy + d * 0.18, 2)}" r="${nf(d * 0.1, 2)}" ${A}/>`;
    case 'blind':
      return `<path d="M ${P(4.6, 5)} L ${P(19.4, 5)} M ${P(4.6, 9.2)} L ${P(19.4, 9.2)} M ${P(4.6, 13.4)} L ${P(19.4, 13.4)} M ${P(4.6, 17.6)} L ${P(19.4, 17.6)} M ${P(12, 17.6)} L ${P(12, 21)}" ${A}/>`;
    case 'fan':
      return `<circle cx="${nf(cx, 2)}" cy="${nf(cy, 2)}" r="${nf(d * 0.085, 2)}" ${A}/>`
        + [0, 120, 240].map(a => {
          const rad = (a - 90) * Math.PI / 180, r = d * 0.42;
          const px = cx + Math.cos(rad + 0.6) * r * 0.55, py = cy + Math.sin(rad + 0.6) * r * 0.55;
          return `<path d="M ${nf(cx, 2)} ${nf(cy, 2)} Q ${nf(px, 2)} ${nf(py, 2)} ${nf(cx + Math.cos(rad) * r, 2)} ${nf(cy + Math.sin(rad) * r, 2)}" ${A}/>`;
        }).join('');
    case 'cinema':
      return `<rect x="${nf(cx - d * 0.38, 2)}" y="${nf(cy - d * 0.3, 2)}" width="${nf(d * 0.76, 2)}" height="${nf(d * 0.48, 2)}" rx="${nf(d * 0.07, 2)}" ${A}/>`
        + `<path d="M ${P(8.4, 19.2)} L ${P(15.6, 19.2)} M ${P(12, 15.6)} L ${P(12, 19.2)}" ${A}/>`;
    case 'lock':
      return `<rect x="${nf(cx - d * 0.27, 2)}" y="${nf(cy - d * 0.02, 2)}" width="${nf(d * 0.54, 2)}" height="${nf(d * 0.36, 2)}" rx="${nf(d * 0.07, 2)}" ${A}/>`
        + `<path d="M ${P(8.6, 11)} L ${P(8.6, 8.4)} A ${nf(d * 0.16, 2)} ${nf(d * 0.16, 2)} 0 0 1 ${P(15.4, 8.4)} L ${P(15.4, 11)}" ${A}/>`;
    case 'power':
      return `<path d="M ${P(12, 3.4)} L ${P(12, 11.2)}" ${A}/>`
        + `<path d="M ${P(6.4, 6.4)} A ${nf(d * 0.34, 2)} ${nf(d * 0.34, 2)} 0 1 0 ${P(17.6, 6.4)}" ${A}/>`;
    default: return '';
  }
}

/* ---------------- grabado de una tecla (unidades del viewBox) ----------------
   Este es el SVG que se ve en pantalla y el que va a la hoja A4. Debe medir
   IGUAL que el láser: en milímetros y admitiendo 2 líneas. Antes usaba
   0.66 por carácter y volcaba "SAMMY\nON / OFF" en un solo <text>, así que la
   previa y la hoja no coincidían con lo que grababa la máquina. */
function keyArt(x, y, w, h, txt, spec, led, night, glowId) {
  const iconK = spec && spec.icon && spec.icon !== 'none' ? spec.icon : '';
  const align = (spec && spec.align) || 'center';
  const dark = spec && spec.darkFinish;
  const fill = night ? led.c : (dark ? '#EDEFF2' : '#2A2F37');
  const glow = night && led.k !== 'off' && glowId ? ` filter="url(#${glowId})"` : '';
  const padX = w * 0.10;
  const innerW = w - padX * 2;
  const cy = y + h / 2;
  const anchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
  const tx = align === 'left' ? x + padX : align === 'right' ? x + w - padX : x + w / 2;
  const FAM = 'Montserrat,Helvetica,Arial,sans-serif';

  /* líneas explícitas del usuario (máximo 2) */
  const lineas = (typeof partirLineas === 'function')
    ? partirLineas(String(txt || '').toUpperCase())
    : String(txt || '').toUpperCase().split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 2);

  /* altura de letra: la misma regla que el grabado, pero medida con el alto
     útil en unidades del viewBox (h ya viene en mm del dibujo) */
  const altoMax = iconK ? Math.min(h * 0.30, 2.9) : Math.min(h * 0.42, 3.8);
  const altoUtil = iconK ? h * 0.44 : h * 0.72;
  const medir = (t, alto) => (typeof anchoTextoMM === 'function' && typeof tieneGlifos === 'function' && tieneGlifos())
    ? anchoTextoMM(t, alto) : String(t).length * alto * 0.66;

  let fs = altoMax;
  if (!lineas.length) return iconK ? iconPath(iconK, x + w / 2, cy, Math.min(h * 0.42, 4.6), fill) : '';

  if (lineas.length > 1) {
    while (fs > 1.15 && (!lineas.every(l => medir(l, fs) <= innerW) || fs * 1.22 * 2 > altoUtil)) {
      fs = +(fs - 0.05).toFixed(2);
    }
  } else {
    while (fs > 1.15 && (medir(lineas[0], fs) > innerW || fs > altoUtil)) fs = +(fs - 0.05).toFixed(2);
  }
  /* compresión en X antes de encoger más: hasta 18 % */
  const anchoMaxLinea = Math.max(...lineas.map(l => medir(l, fs)));
  const escalaX = anchoMaxLinea > innerW ? Math.max(0.82, innerW / anchoMaxLinea) : 1;
  const textLength = escalaX < 0.995
    ? ` textLength="${nf(medir(lineas[0], fs) * escalaX, 2)}" lengthAdjust="spacingAndGlyphs"` : '';

  let out = '';
  if (iconK) {
    const iconD = Math.min(h * 0.42, 4.6);
    const bloque = fs * 1.22 * lineas.length;
    const topIcono = cy - (iconD + fs * 0.35 + bloque) / 2 + iconD / 2;
    out += iconPath(iconK, x + w / 2, topIcono, iconD, fill);
    const base0 = topIcono + iconD / 2 + fs * 0.35 + fs * 0.78;
    lineas.forEach((ln, i) => {
      const tl = escalaX < 0.995 ? ` textLength="${nf(medir(ln, fs) * escalaX, 2)}" lengthAdjust="spacingAndGlyphs"` : '';
      out += `<text x="${nf(x + w / 2, 2)}" y="${nf(base0 + i * fs * 1.22, 2)}" font-family="${FAM}" font-size="${nf(fs, 2)}" font-weight="500" letter-spacing="${nf(fs * 0.04, 2)}" fill="${fill}" text-anchor="middle"${tl}${glow}>${escapeXml(ln)}</text>`;
    });
    return out;
  }

  if (lineas.length === 1) {
    out += `<text x="${nf(tx, 2)}" y="${nf(cy, 2)}" font-family="${FAM}" font-size="${nf(fs, 2)}" font-weight="500" letter-spacing="${nf(fs * 0.04, 2)}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="middle"${textLength}${glow}>${escapeXml(lineas[0])}</text>`;
    return out;
  }

  /* dos líneas: un <text> con dos <tspan>, centrado verticalmente */
  const base0 = cy - (fs * 1.22) / 2 + fs * 0.34;
  out += `<text font-family="${FAM}" font-size="${nf(fs, 2)}" font-weight="500" letter-spacing="${nf(fs * 0.04, 2)}" fill="${fill}" text-anchor="${anchor}"${glow}>`
    + lineas.map((ln, i) => {
      const tl = escalaX < 0.995 ? ` textLength="${nf(medir(ln, fs) * escalaX, 2)}" lengthAdjust="spacingAndGlyphs"` : '';
      return `<tspan x="${nf(tx, 2)}" y="${nf(base0 + i * fs * 1.22, 2)}"${tl}>${escapeXml(ln)}</tspan>`;
    }).join('')
    + '</text>';
  return out;
}

/* ---------------- render principal ---------------- */
function productRender(kp, o = {}) {
  const seriesKey = o.series || kp?.series || 'metropolitan';
  const finishKey = o.finish || kp?.color || 'snow-white';
  const cfg = Number(o.cfg || kp?.btn_config) || 4;
  const withDial = o.dial === undefined ? kp?.has_dial : o.dial;
  const night = !!o.night;
  const led = LED_COLORS.find(c => c.k === (o.led || kp?.led_color || 'warm')) || LED_COLORS[0];
  const labels = o.labels || kpLabels({ ...kp, series: seriesKey, btn_config: cfg });
  const specs = (o.buttonSpecs || kp?.button_specs || {}) || {};
  const H = keyHits({ series: seriesKey, btn_config: cfg, has_dial: withDial });
  const W = H.envW, Hh = H.envH;
  const VH = 100 * Hh / W;                 /* alto del viewBox (ancho = 100) */
  const glowId = uid('glow');
  const photo = o.forceSvg ? null : photoFor(seriesKey, cfg, withDial, finishKey);

  /* celdas de tecla: en la foto usamos la ventana medida; si es dibujo, mm reales */
  let cells = [], hits = '';
  if (photo) {
    /* solo se usan las filas que la configuración realmente tiene: el resto del
       producto (filas de más, dial) se tapa con un velo del color del acabado */
    const allRows = [];
    photo.rowStruct.forEach((nCols, r) => allRows.push({ r, nCols }));
    const need = []; let acc = 0;
    for (const row of allRows) { if (acc >= cfg) break; need.push(row); acc += row.nCols; }
    const rw = photo.rowW || Array(photo.rowStruct.length).fill(1);
    const sumW = rw.reduce((a, b) => a + b, 0);
    const unit = (photo.y1 - photo.y0) / sumW;
    const rowTop = r => photo.y0 + rw.slice(0, r).reduce((a, b) => a + b, 0) * unit;
    const winTop = photo.y0, winBot = rowTop(need.length);
    let i = 0;
    need.forEach(({ r, nCols }) => {
      const cellW = (photo.x1 - photo.x0) / nCols;
      for (let c = 0; c < nCols; c++) {
        if (i >= cfg) break;
        const cell = { x: photo.x0 + c * cellW, y: rowTop(r), w: cellW, h: rw[r] * unit, i: i++ };
        cells.push(cell);
        hits += `<button type="button" class="render-hit" data-key="${cell.i}" style="left:${nf(cell.x * 100, 3)}%;top:${nf(cell.y * 100, 3)}%;width:${nf(cell.w * 100, 3)}%;height:${nf(cell.h * 100, 3)}%" aria-label="Botón ${cell.i + 1}"></button>`;
      }
    });
    photo._clip = { x0: photo.x0, y0: winTop, x1: photo.x1, y1: winBot };
  } else {
    H.keys.forEach(b => {
      const cell = { x: b.x / W, y: b.y / Hh, w: b.w / W, h: b.h / Hh, i: b.i };
      cells.push(cell);
      hits += `<button type="button" class="render-hit" data-key="${cell.i}" style="left:${nf(cell.x * 100, 3)}%;top:${nf(cell.y * 100, 3)}%;width:${nf(cell.w * 100, 3)}%;height:${nf(cell.h * 100, 3)}%" aria-label="Botón ${cell.i + 1}"></button>`;
    });
    if (H.dial) {
      const dx = (H.winX + H.winW / 2 - H.dialD / 2) / W, dy = (H.dialCY - H.dialD / 2) / Hh;
      hits += `<button type="button" class="render-hit dial-hit" data-key="dial" style="left:${nf(dx * 100, 3)}%;top:${nf(dy * 100, 3)}%;width:${nf(H.dialD / W * 100, 3)}%;height:${nf(H.dialD / Hh * 100, 3)}%" aria-label="Dial"></button>`;
    }
  }

  /* proporción del viewBox del grabado = la de la imagen (no la del keypad en mm) */
  const artVB = photo ? (IMG_SIZE[photo.key] ? IMG_SIZE[photo.key][1] / IMG_SIZE[photo.key][0] * 100 : VH) : VH;

  /* grabado: las celdas de la foto son fracciones; el dibujo ya viene en fracciones */
  const DARK = ['black', 'brushed-black', 'space-gray', 'brushed-bronze'];
  const isDark = DARK.includes(finishKey);
  const nReal = Math.min(cfg, cells.length);
  const keys = cells.filter(c => c.i < nReal).map(c => keyArt(c.x * 100, c.y * artVB, c.w * 100, c.h * artVB,
    labels[c.i] ?? '', { ...(specs[c.i] || {}), darkFinish: isDark }, led, night, glowId)).join('');

  const art = `<svg class="render-art" viewBox="0 0 100 ${nf(artVB, 3)}" preserveAspectRatio="none">
      <defs><filter id="${glowId}" x="-70%" y="-70%" width="240%" height="240%">
        <feGaussianBlur stdDeviation="0.3" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter></defs>
      ${keys}
    </svg>`;

  if (photo) {
    /* Si la configuración tiene menos teclas que el render oficial, el hueco
       sobrante se rellena con una muestra del propio material de la foto
       (no con un color plano), y se recorta con la forma del módulo. */
    const c = photo._clip;
    let veil = '';
    if (c && !withDial && c.y1 < photo.y1 - 0.002) {
      /* parche de material puro por promedio de una zona vacía de la placa
         (esquina inferior derecha del área de la placa, sin teclas ni dial) */
      const SW = 0.045;
      const peak = photo.sample || null;
      const bg = `#${peak || 'EDEDED'}`;
      const vx = photo.x0, vy = c.y1, vw = photo.x1 - photo.x0, vh = photo.y1 - c.y1;
      veil = `<span class="render-veil" style="left:${nf(vx * 100, 3)}%;top:${nf(vy * 100, 3)}%;width:${nf(vw * 100, 3)}%;height:${nf(vh * 100, 3)}%;background:linear-gradient(96deg, color-mix(in srgb, var(--plate) 90%, #000 10%) 0%, var(--plate) 45%, color-mix(in srgb, var(--plate) 94%, #fff 6%) 100%)"></span>`;
    }
    const sz = IMG_SIZE[photo.key] || [637, 1000];
    return `<div class="render-frame has-photo finish-${finishKey}" style="--env-w:${nf(W, 1)};--env-h:${nf(Hh, 1)};aspect-ratio:${sz[0]} / ${sz[1]}">
      <img src="${assetURL(photo.img)}" alt="Savant ${escapeHtml(seriesKey)} ${FINISH_LABEL[finishKey] || ''}" draggable="false" class="render-img">
      ${veil}
      ${art}
      <div class="render-hits">${hits}</div>
    </div>`;
  }
  return `<div class="render-frame is-drawn" style="--env-w:${nf(W, 1)};--env-h:${nf(Hh, 1)};aspect-ratio:${nf(W, 3)} / ${nf(Hh, 3)}">
    <div class="render-drawn">${padSVG({ series: seriesKey, btn_config: cfg, has_dial: withDial, color: finishKey, labels },
      { labels: false, night, series: seriesKey, finish: finishKey, cfg, dial: withDial })}</div>
    ${art}
    <div class="render-hits">${hits}</div>
  </div>`;
}

/* ---------------- resolución de assets ----------------
   En el build de un solo archivo las imágenes van incrustadas como data URI
   y window.__ASSET_URI las resuelve; si no, se sirven desde assets/. */
const ASSET_URI = (typeof window !== 'undefined' && window.__ASSET_URI) || {};
function assetURL(p) {
  const k = String(p).replace(/^assets\//, '');
  return ASSET_URI[k] || ('assets/' + k);
}

/* ---------------- tarjeta de serie ---------------- */
function seriesCard(seriesKey, o = {}) {
  const SR = seriesOf(seriesKey);
  const def = seriesKey === 'ascend' ? 4 : (seriesKey === 'echo' ? 6 : 6);
  const p = photoFor(seriesKey, o.cfg || def, o.cfg === 4, o.finish || 'snow-white');
  const img = p ? p.img : `${(seriesKey === 'ascend' ? 'p_asc4' : seriesKey === 'echo' ? 'p_echo6' : 'p_metro6')}_${o.finish || 'snow-white'}.webp`;
  return `<button type="button" class="series-card${o.active ? ' is-active' : ''}" data-series="${seriesKey}">
    <span class="series-card-img"><img src="${assetURL(img)}" alt="${escapeHtml(SR.name)}"></span>
    <span class="series-card-txt"><b>${escapeHtml(SR.name)}</b><i>${escapeHtml(o.sub || SR.note || '')}</i></span>
  </button>`;
}
