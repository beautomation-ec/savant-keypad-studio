/* =====================================================================
   BEAUTOMATION · Savant Metropolitan Keypad Studio
   app.js — núcleo de la aplicación (se inyecta en index.html)
   ===================================================================== */
'use strict';

/* ---------------------------------------------------------------------
   1. CONFIGURACIÓN
   ------------------------------------------------------------------ */
/* ---------------------------------------------------------------------
   Proyecto Supabase: "Mis Clientes Bajo Control" (kcavsuditigfalenalgn)
   Tablas: public.projects · public.keypads   RLS: auth.uid() = user_id
   La anon key es pública por diseño: la seguridad real la da el RLS.
   ------------------------------------------------------------------ */
const DEFAULT_SUPABASE_URL = 'https://kcavsuditigfalenalgn.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtjYXZzdWRpdGlnZmFsZW5hbGduIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzNzg5NjksImV4cCI6MjEwNzk1NDk2OX0.F3uOT8ccDmPJ3DPigXfmAye9bQoXrWN2HJkK1lCkCdU';

const CFG = {
  storeUrl: 'be_sb_url',
  storeKey: 'be_sb_key',
  storeLocal: 'be_local_v2',
  calibration: 'be_calibration_v1'
};

/* geometría real del hardware (milímetros) */
const FINISH_LABEL = {
  'snow-white': 'Snow White',
  'light-almond': 'Light Almond',
  'space-gray': 'Space Gray',
  'black': 'Black',
  'brushed-black': 'Brushed Black',
  'brushed-aluminum': 'Brushed Aluminum',
  'brushed-bronze': 'Brushed Bronze',
  'brushed-brass': 'Brushed Brass',
  'nickel': 'Nickel'
};

/* paleta mínima de los 6 acabados nuevos (base: black / nickel de Savant) */
const FINISH_EXTRA = {
  'space-gray': {
    win: ['#8b9199', '#767c85'], winEdge: '#5f656d',
    face: ['#a2a8b0', '#848a93'],
    recess: ['#8f959d', '#7d838b', '#6a7078'], recessEdge: '#5c626a',
    knurl: ['#a8aeb6', '#868c95', '#6b717a'],
    knurlHi: 'rgba(255,255,255,.55)', knurlLo: 'rgba(40,46,54,.45)', knurlEdge: '#5d636b',
    body: ['#a4aab2', '#8a9099', '#71777f'], bodyEdge: '#5e646c', bodyHi: 'rgba(255,255,255,.5)',
    trim: ['#9aa0a8', '#82888f'], trimEdge: '#666c74',
    btn: ['#a6acb4', '#8f959d', '#787e86'], btnEdge: '#63696f', btnHi: 'rgba(255,255,255,.55)',
    housing: ['#959ba3', '#787e86'], housingEdge: '#5c626a',
    ring: ['#a8aeb6', '#878d95', '#6d737b'], ringEdge: '#5a6068',
    cap: ['#9ea4ac', '#868c94', '#6f757d'], capEdge: '#5b6169', capHi: 'rgba(255,255,255,.5)',
    dot: '#4e545c', label: '#f2f5f8', labelHi: 'rgba(0,0,0,.35)', led: '#cfd5dd', ir: '#40474e'
  },
  'brushed-black': {
    win: ['#3b3f43', '#2a2e32'], winEdge: '#1c1f22',
    face: ['#4a4e53', '#33373b'],
    recess: ['#3c4045', '#303438', '#232629'], recessEdge: '#191c1f',
    knurl: ['#565b60', '#3a3e43', '#202326'],
    knurlHi: 'rgba(255,255,255,.18)', knurlLo: 'rgba(0,0,0,.6)', knurlEdge: '#171a1d',
    body: ['#4a4e53', '#363a3f', '#262a2e'], bodyEdge: '#171a1c', bodyHi: 'rgba(255,255,255,.14)',
    trim: ['#4d5156', '#33373b'], trimEdge: '#1c1f22',
    btn: ['#4e5358', '#3a3e43', '#2a2e32'], btnEdge: '#1a1d20', btnHi: 'rgba(255,255,255,.14)',
    housing: ['#3f4348', '#2b2f33'], housingEdge: '#1b1e21',
    ring: ['#50555a', '#393d42', '#272b2f'], ringEdge: '#171a1d',
    cap: ['#484d52', '#35393e', '#262a2e'], capEdge: '#181b1e', capHi: 'rgba(255,255,255,.14)',
    dot: '#b9bec4', label: '#e9edf1', labelHi: 'rgba(0,0,0,.4)', led: '#cfd5dd', ir: '#8f959b'
  },
  'brushed-aluminum': {
    win: ['#d7dadd', '#c2c6ca'], winEdge: '#a9aeb3',
    face: ['#dfe2e5', '#c9cdd1'],
    recess: ['#d5d8db', '#c6cacd', '#b4b8bc'], recessEdge: '#a3a8ac',
    knurl: ['#e8ebee', '#cdd0d3', '#b0b4b8'],
    knurlHi: 'rgba(255,255,255,.9)', knurlLo: 'rgba(90,96,102,.4)', knurlEdge: '#a5aaae',
    body: ['#e2e5e8', '#cfd3d6', '#b8bcc0'], bodyEdge: '#a6abaf', bodyHi: 'rgba(255,255,255,.9)',
    trim: ['#dcdcd8', '#c3c7ca'], trimEdge: '#a8adb1',
    btn: ['#e4e7ea', '#d0d4d7', '#bcc0c4'], btnEdge: '#a9aeb2', btnHi: 'rgba(255,255,255,.95)',
    housing: ['#d9dcdf', '#c2c6ca'], housingEdge: '#a7acb0',
    ring: ['#e6e9ec', '#ced2d5', '#b3b7bb'], ringEdge: '#a2a7ab',
    cap: ['#dee2e5', '#c8ccd0', '#b2b6ba'], capEdge: '#a1a6aa', capHi: 'rgba(255,255,255,.9)',
    dot: '#8b9095', label: '#4a5158', labelHi: 'rgba(255,255,255,.7)', led: '#b9bfc7', ir: '#8e949b'
  },
  'brushed-bronze': {
    win: ['#7a6350', '#64503f'], winEdge: '#4e3e30',
    face: ['#8a7159', '#6e5948'],
    recess: ['#7c6450', '#6a5645', '#574538'], recessEdge: '#4a3b2f',
    knurl: ['#8f7760', '#715c49', '#544538'],
    knurlHi: 'rgba(255,240,220,.35)', knurlLo: 'rgba(30,20,10,.5)', knurlEdge: '#4a3b2f',
    body: ['#8c735b', '#725c49', '#5a4839'], bodyEdge: '#48392c', bodyHi: 'rgba(255,240,220,.3)',
    trim: ['#87705a', '#6b5545'], trimEdge: '#4d3f31',
    btn: ['#8d745c', '#75604c', '#5f4c3c'], btnEdge: '#4b3c2e', btnHi: 'rgba(255,240,220,.32)',
    housing: ['#7d6651', '#64513f'], housingEdge: '#4a3c2f',
    ring: ['#8e7660', '#715c49', '#5a4838'], ringEdge: '#473829',
    cap: ['#86705a', '#6e5a48', '#584638'], capEdge: '#47382b', capHi: 'rgba(255,240,220,.3)',
    dot: '#e6d8c6', label: '#f6ecdf', labelHi: 'rgba(0,0,0,.4)', led: '#e8d4b8', ir: '#b8a58e'
  },
  'brushed-brass': {
    win: ['#c9ad72', '#b3975c'], winEdge: '#99804a',
    face: ['#d3b87e', '#b99e64'],
    recess: ['#ccb078', '#b89c62', '#a2884f'], recessEdge: '#8e7540',
    knurl: ['#dcc286', '#bfa367', '#9c8248'],
    knurlHi: 'rgba(255,250,235,.7)', knurlLo: 'rgba(70,55,20,.4)', knurlEdge: '#8e7540',
    body: ['#d6bb81', '#bfa366', '#a2874c'], bodyEdge: '#8b7240', bodyHi: 'rgba(255,250,235,.65)',
    trim: ['#ceb27a', '#b0955a'], trimEdge: '#8f7642',
    btn: ['#d8bd83', '#c1a568', '#a58a4e'], btnEdge: '#8c7340', btnHi: 'rgba(255,250,235,.7)',
    housing: ['#c9ae76', '#ae9358'], housingEdge: '#8b7240',
    ring: ['#dcc288', '#bfa366', '#9e8449'], ringEdge: '#8a713f',
    cap: ['#d1b67d', '#b99d61', '#9f854b'], capEdge: '#897040', capHi: 'rgba(255,250,235,.65)',
    dot: '#6d5824', label: '#3d3113', labelHi: 'rgba(255,255,255,.5)', led: '#f0dcb0', ir: '#8a713c'
  },
  'nickel': {
    win: ['#c6c2ba', '#b1ada5'], winEdge: '#99958d',
    face: ['#d0ccc4', '#b9b5ad'],
    recess: ['#c8c4bc', '#b8b4ac', '#a5a199'], recessEdge: '#94908a',
    knurl: ['#d6d2ca', '#bcb8b0', '#a09c95'],
    knurlHi: 'rgba(255,255,255,.75)', knurlLo: 'rgba(70,66,60,.4)', knurlEdge: '#96928b',
    body: ['#d2cec6', '#bdb9b1', '#a8a49c'], bodyEdge: '#96928b', bodyHi: 'rgba(255,255,255,.7)',
    trim: ['#cac6be', '#b3afa7'], trimEdge: '#97938c',
    btn: ['#d4d0c8', '#bfbbb3', '#aaa69e'], btnEdge: '#97938c', btnHi: 'rgba(255,255,255,.75)',
    housing: ['#c5c1b9', '#aeaaa2'], housingEdge: '#94908a',
    ring: ['#d8d4cc', '#bebaa2', '#a5a199'], ringEdge: '#94908a',
    cap: ['#cfcbc3', '#bab6ae', '#a6a29a'], capEdge: '#94908a', capHi: 'rgba(255,255,255,.7)',
    dot: '#7b776f', label: '#f4f2ee', labelHi: 'rgba(0,0,0,.35)', led: '#cfcbc3', ir: '#8d8982'
  }
};

const FINISH = {
  'snow-white': {
    win: ['#f7f9fc', '#eaeef4'], winEdge: '#dfe4ec',
    face: ['#ffffff', '#eef1f6'],
    recess: ['#f6f8fb', '#eef1f6', '#e2e6ec'], recessEdge: '#d9dee6',
    knurl: ['#ffffff', '#fafbfc', '#eef1f4'],
    knurlHi: 'rgba(255,255,255,.95)', knurlLo: 'rgba(120,132,148,.55)', knurlEdge: '#b7bfca',
    body: ['#fdfefe', '#f0f2f6', '#e3e7ec'], bodyEdge: '#cbd1da', bodyHi: 'rgba(255,255,255,.95)',
    trim: ['#ffffff', '#f1f4f8'], trimEdge: '#dde2e9',
    btn: ['#ffffff', '#f5f7fa', '#e6eaef'], btnEdge: '#d4dae2', btnHi: 'rgba(255,255,255,1)',
    housing: ['#fafbfd', '#eaedf2'], housingEdge: '#d5dbe3',
    ring: ['#ffffff', '#dfe5ec', '#c6cdd8'], ringEdge: '#c0c7d2',
    cap: ['#ffffff', '#fcfcfd', '#f1f3f5'], capEdge: '#e2e6ea', capHi: 'rgba(255,255,255,.95)',
    dot: '#9aa2ad', label: '#5c6572', labelHi: 'rgba(255,255,255,.9)', led: '#b7bec9', ir: '#8d95a1'
  },
  'black': {
    win: ['#22262c', '#15181c'], winEdge: '#0a0d0f',
    face: ['#3a4048', '#1d2127'],
    recess: ['#2b3037', '#202429', '#14171b'], recessEdge: '#0c0f12',
    knurl: ['#4a515b', '#262b31', '#101316'],
    knurlHi: 'rgba(255,255,255,.22)', knurlLo: 'rgba(0,0,0,.55)', knurlEdge: '#0a0d10',
    body: ['#363b43', '#20242a', '#12151a'], bodyEdge: '#0a0c0f', bodyHi: 'rgba(255,255,255,.10)',
    trim: ['#3c424a', '#23272d'], trimEdge: '#14181c',
    btn: ['#3d434b', '#2b3037', '#1d2127'], btnEdge: '#0f1216', btnHi: 'rgba(255,255,255,.10)',
    housing: ['#2e333a', '#191d22'], housingEdge: '#0d1013',
    ring: ['#3f454e', '#272c32', '#14181c'], ringEdge: '#0b0e11',
    cap: ['#353b43', '#23272d', '#161a1e'], capEdge: '#101317', capHi: 'rgba(255,255,255,.10)',
    dot: '#4c535d', label: '#d9dee5', labelHi: 'rgba(0,0,0,.4)', led: '#4d545e', ir: '#0b0e11'
  },
  'light-almond': {
    win: ['#f8f3e9', '#ebe1cf'], winEdge: '#d9cbb2',
    face: ['#fefdf9', '#ece2d2'],
    recess: ['#f8f2e7', '#eee4d3', '#ded0b8'], recessEdge: '#d3c4aa',
    knurl: ['#fffdf8', '#e6d9c3', '#c3b393'],
    knurlHi: 'rgba(255,255,255,.9)', knurlLo: 'rgba(130,112,85,.5)', knurlEdge: '#bfae8f',
    body: ['#fdfaf4', '#f1e8d7', '#e3d6c0'], bodyEdge: '#d0c2a9', bodyHi: 'rgba(255,255,255,.95)',
    trim: ['#fefcf7', '#f0e7d5'], trimEdge: '#dbcdb5',
    btn: ['#fefcf7', '#f4ebda', '#e6d9c2'], btnEdge: '#d5c6ab', btnHi: 'rgba(255,255,255,1)',
    housing: ['#fbf6ec', '#ede2cd'], housingEdge: '#d8c9b0',
    ring: ['#fefcf7', '#eee3ce', '#dbcbae'], ringEdge: '#cdbda1',
    cap: ['#fefdf9', '#f4ead7', '#e8dac1'], capEdge: '#d4c5a9', capHi: 'rgba(255,255,255,.95)',
    dot: '#c9ba9f', label: '#695e4c', labelHi: 'rgba(255,255,255,.85)', led: '#c0b096', ir: '#8a7f6c'
  }
};
/* los 6 acabados nuevos se suman al catálogo oficial */
Object.keys(FINISH_EXTRA).forEach(k => { if (!FINISH[k]) FINISH[k] = FINISH_EXTRA[k]; });


/* ---------------------------------------------------------------------
   2. ESTADO
   ------------------------------------------------------------------ */
const S = {
  sb: null,
  mode: null,            // 'cloud' | 'local'
  user: null,
  projects: [],
  currentProjectId: null,
  keypads: [],
  editingId: null,
  night: false,
  channel: null,
  ready: false
};

let idSeq = 0;
const uid = (p = 'el') => `${p}-${(++idSeq).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/* ---------------------------------------------------------------------
   3. UTILIDADES
   ------------------------------------------------------------------ */
function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
function escapeXml(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));
}
const $ = id => document.getElementById(id);
const nf = (n, d = 1) => Number(n).toFixed(d);

function toast(msg, type = 'ok', ms = 3600) {
  const host = $('toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'ok' ? 'ok' : type === 'err' ? 'err' : '');
  const icon = type === 'ok'
    ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2.4"><path d="m20 6-11 11-5-5"/></svg>'
    : type === 'err'
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.4"><path d="M18 6 6 18M6 6l12 12"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7dd3fc" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>';
  el.innerHTML = `<span class="t-icon">${icon}</span><span>${escapeHtml(msg)}</span>`;
  host.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .25s,transform .25s'; el.style.opacity = '0'; el.style.transform = 'translateX(12px)'; setTimeout(() => el.remove(), 260); }, ms);
}

function confirmDialog(text, { title = 'Confirmar', okText = 'Eliminar', danger = true } = {}) {
  return new Promise(resolve => {
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    const ok = $('confirmOk'), cancel = $('confirmCancel');
    ok.textContent = okText;
    ok.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
    const close = v => { $('confirmModal').classList.add('hidden'); ok.onclick = null; cancel.onclick = null; resolve(v); };
    ok.onclick = () => close(true);
    cancel.onclick = () => close(false);
    $('confirmModal').classList.remove('hidden');
  });
}

function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }

/* ------- auto-ajuste de etiquetas (mm) ------- */
function fitLabel(text, availW, availH, baseSize) {
  const raw = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (!raw) return { lines: [], size: baseSize };
  const CHAR = 0.585;
  const fits = (lines, size) =>
    lines.every(l => l.length * size * CHAR <= availW) && lines.length * size * 1.14 <= availH;

  const words = raw.split(' ');
  let size = baseSize;
  const one = [raw];
  while (size > 1.15 && !fits(one, size)) size = +(size - 0.05).toFixed(2);
  if (fits(one, size)) return { lines: one, size };

  let best = null;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    let s = baseSize;
    while (s > 1.15 && !fits(lines, s)) s = +(s - 0.05).toFixed(2);
    if (fits(lines, s) && (!best || s > best.size)) best = { lines, size: s };
  }
  if (best) return best;

  const maxChars = Math.max(3, Math.floor(availW / (1.15 * CHAR)));
  const flat = raw.length > maxChars ? raw.slice(0, maxChars - 1) + '…' : raw;
  return { lines: [flat], size: 1.15 };
}

function labelMetrics(text, cal) {
  const w = cal?.w || HW.BTN_W, h = cal?.h || HW.BTN_H;
  const font = parseFloat(document.getElementById('calFont')?.value) || 2.2;
  const m = fitLabel(text, w - 2.4, h - (HW.LED_H + 3.0), font);
  return { lines: m.lines.length, size: m.size };
}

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
    sku: n => `WFB-xxLV0${n}`, engraving: 'WFB-xxENGV',
    note: 'Caja 1 gang · 24V DC · 9 colores de LED'
  },
  metropolitan: {
    key: 'metropolitan', name: 'Metropolitan', style: 'Plano moderno · sin tornillos',
    W: 60.0, H: 105.0, D: 45.7, R: 6.4,
    plate: null, bodyW: 60.0, bodyH: 105.0,
    openW: 33.3, openH: 66.8, bezel: 4.0,
    btnW: 16.2, btnH: 13.0, gapX: 0.8, gapY: 0.6,
    dial: true, arc: 4.5, cols: 2,
    configs: [3, 4, 5, 6],
    btnWFor: n => 16.2,
    btnHFor: n => 13.0,
    rows: n => (n === 3 ? [[2], [1, 1]]
      : n === 4 ? [[1, 1], [1, 1]]
        : n === 5 ? [[2], [1, 1], [1, 1]]
          : [[1, 1], [1, 1], [1, 1]]),
    sku: n => `WIK-SW${n === 4 ? 'S104' : 'S105V2'}-00`, engraving: 'WIK-SWENGV-00',
    note: 'LV y Wireless 120V · 8 layouts de fábrica'
  },
  echo: {
    key: 'echo', name: 'Echo', style: 'Tradicional ergonómico · estilo Decora',
    W: 43.6, H: 105.0, D: 24.6, R: 4.2,
    plate: { W: 76.2, H: 120.7, R: 2.6 },
    bodyW: 43.6, bodyH: 105.0,
    openW: 33.3, openH: 66.8, bezel: 3.6,
    btnW: 15.4, btnH: 11.0, gapX: 0.7, gapY: 0.6,
    dial: true, arc: 4.0, cols: 2, paddle: true,
    configs: [3, 4, 5, 6],
    btnWFor: (n, dial) => (dial ? 15.4 : 31.7),
    btnHFor: (n, dial) => (dial ? 11.0 : 12.4),
    /* sin dial: paletas horizontales (6 = 4 paletas + subir/bajar).
       con dial: 2x2 clásico del Dial Keypad, máximo 4 botones */
    rows: (n, dial) => (dial
      ? (n === 3 ? [[2], [1, 1]] : [[1, 1], [1, 1]])
      : (n === 3 ? [[1], [1], [1]]
        : n === 4 ? [[1], [1], [1], [1]]
          : n === 5 ? [[1], [1], [1], [0.5, 0.5]]
            : [[1], [1], [1], [1], [0.5, 0.5]])),
    sku: n => `WPB-SWLV0${n}-00`, engraving: 'WPB-xxENGV',
    note: '10 layouts · LV y Wireless · dial clásico'
  }
};
const SERIES_KEYS = ['ascend', 'metropolitan', 'echo'];
const seriesOf = k => SERIES[k] || SERIES.metropolitan;

/* el dial no cabe en configuraciones de 6 botones (igual que en el hardware real) */
function dialAllowed(seriesKey, cfg) {
  const SR = seriesOf(seriesKey);
  if (!SR.dial) return false;
  if (SR.key === 'echo') return cfg <= 4;   // el Echo Dial Keypad es de 4 botones
  return cfg <= 5;
}

/* ---------------------------------------------------------------------
   Geometría de la cara: filas/columnas con celdas de distinto ancho
   ------------------------------------------------------------------ */
function faceGeom(seriesKey, cfg, cal, withDial) {
  const SR = seriesOf(seriesKey);
  const n = SR.configs.includes(cfg) ? cfg : SR.configs[SR.configs.length - 1];
  const dial = (withDial === undefined ? (SR.dial && dialAllowed(SR.key, n)) : !!withDial) && SR.dial;
  const w = cal?.w || SR.btnWFor(n, dial);
  const hNom = cal?.h || SR.btnHFor(n, dial);
  const gx = cal?.gapX ?? SR.gapX;
  const gy = cal?.gapY ?? SR.gapY;
  const rows = SR.rows(n, dial);

  const bezel = SR.bezel, padTop = bezel + 0.6, padBot = 0.9;
  const arcH = dial ? (SR.arc || 4.4) : 0;
  const dialD = dial ? Math.min(SR.key === 'metropolitan' ? 30.5 : 28.0, SR.openW - 1.2) : 0;
  const dialPart = dial ? (0.5 + arcH + 0.5 + dialD) : 0;

  const cellW = (sp) => (sp >= 1 ? sp * w + (sp - 1) * gx : (w - gx) / 2 * (sp * 2));
  const rowW = rows.map(r => r.reduce((a, sp) => a + cellW(sp), 0) + (r.length - 1) * gx);
  const gridW = Math.max(...rowW);
  /* el cuerpo del keypad (donde vive la ventana) puede ser más angosto que la placa */
  const bodyW = SR.bodyW || SR.W;

  /* la ventana arranca en la apertura Decora (33.3 x 66.8) y crece si el dial
     o la cantidad de filas lo exigen; nunca aplasta las teclas por debajo de
     su altura nominal */
  const winW = Math.max(SR.openW, gridW + 1.9);
  const gridHnom = rows.length * hNom + (rows.length - 1) * gy;
  const needed = padTop + gridHnom + dialPart + padBot;
  const winH = Math.min(Math.max(SR.openH, needed), SR.H - 10);
  const h = hNom;
  const gridH = gridHnom;

  const bodyH = SR.bodyH || SR.H;
  const envW = SR.plate ? Math.max(SR.plate.W, bodyW) : SR.W;
  const envH = SR.plate ? Math.max(SR.plate.H, bodyH) : SR.H;
  const bodyX = (envW - bodyW) / 2, bodyY = (envH - bodyH) / 2;
  const winX = bodyX + (bodyW - winW) / 2;
  const winY = bodyY + (bodyH - winH) / 2;
  const gridX = bodyX + (bodyW - gridW) / 2;
  const availGrid = winH - padTop - dialPart - padBot;
  const gridY = dial
    ? (winY + padTop + Math.max(0, (availGrid - gridH) * 0.15))
    : (winY + padTop + Math.max(0, (availGrid - gridH) / 2));

  const dialCY = dial ? (winY + winH - padBot - dialD / 2) : 0;
  const arcTop = dial ? (dialCY - dialD / 2 - 0.5 - arcH) : 0;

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
    const ledTop = flat ? 0 : HW.LED_H + 1.9;
    const padX = flat ? 2.2 : 1.2;
    const padBot = 1.1;
    const availW = b.w - padX * 2;
    const availH = b.h - ledTop - padBot;
    const baseFont = flat ? 2.6 : (b.h < 13 ? 2.1 : 2.4);
    const m = fitLabel(txt, availW, availH, baseFont);
    const lineH = m.size * 1.16;
    const blockH = m.lines.length * lineH;
    const top = b.y + ledTop + (availH - blockH) / 2 + m.size * 0.8;
    const cx = flat ? (b.x + b.w / 2) : (b.x + b.w / 2);
    const rx = Math.min(flat ? 0.8 : 1.0, b.w * 0.055);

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
        : `<rect x="${nf(cx - HW.LED_W / 2)}" y="${nf(b.y + 1.55)}" width="${HW.LED_W}" height="${HW.LED_H}" rx="0.5"
             fill="${ledColor}"${glowFilter} stroke="${night ? '#a9e7ff' : F.btnEdge}" stroke-width="0.07" stroke-opacity="${night ? .85 : .5}"/>
           ${night && b.h >= 14 ? `<ellipse cx="${nf(cx)}" cy="${nf(b.y + 2.05)}" rx="3.6" ry="2.1" fill="#63d8ff" opacity=".13"/>` : ''}`}
      ${showLabels ? m.lines.map((ln, k) => `<text x="${nf(flat ? cx - 1.1 : cx)}" y="${nf(top + k * lineH)}" text-anchor="middle"
            font-family="Helvetica, Arial, sans-serif" font-weight="600" font-size="${nf(m.size, 2)}"
            letter-spacing="0.02" fill="${labelFill}"${glowText}>${escapeXml(ln)}</text>`).join('') : ''}
    </g>`;
  });

  /* ---------------- dial ---------------- */
  let dialSVG = '', knurl = '', dots = '';
  if (L.dial) {
    const DCX = L.dialCX, DCY = L.dialCY;
    const R_OUT = L.dialD / 2;
    const R_BEV = R_OUT - 1.2;
    const CAP = R_OUT - 4.1;

    const TICKS = 60;
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2;
      const x1 = DCX + Math.cos(a) * (R_BEV + 0.1);
      const y1 = DCY + Math.sin(a) * (R_BEV + 0.1);
      const x2 = DCX + Math.cos(a) * (R_OUT - 0.12);
      const y2 = DCY + Math.sin(a) * (R_OUT - 0.12);
      knurl += `<path d="M${nf(x1)} ${nf(y1)}L${nf(x2)} ${nf(y2)}" stroke="${i % 2 ? F.knurlLo : F.knurlHi}" stroke-width="0.12" opacity="${night ? .8 : .95}"/>`;
    }

    const N = 6, spread = 40, arcR = R_OUT + 2.35;
    for (let i = 0; i < N; i++) {
      const a = (-spread + (2 * spread / (N - 1)) * i) * Math.PI / 180;
      const dx = DCX + Math.sin(a) * arcR;
      const dy = L.arcTop + L.arcH - 1.1 - Math.cos(a) * 1.35;
      dots += `<circle cx="${nf(dx)}" cy="${nf(dy)}" r="${night ? 0.62 : 0.5}" fill="${night ? '#d9f6ff' : F.dot}"${night ? ` filter="url(#${p}-glow)"` : ''}/>`;
    }

    dialSVG = `${dots}
  <circle cx="${nf(DCX)}" cy="${nf(DCY + 0.9)}" r="${nf(R_OUT + 2.6)}" fill="#000" opacity="${finishKey.includes('black') ? .36 : .06}"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(R_OUT)}" fill="url(#${p}-knurl)" stroke="${F.knurlEdge}" stroke-width="0.16"/>
  ${knurl}
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(R_BEV)}" fill="none" stroke="${F.knurlEdge}" stroke-width="0.16" opacity=".85"/>
  <path d="M${nf(DCX - R_OUT + 0.9)} ${nf(DCY + R_OUT * .52)} A ${nf(R_OUT - 0.9)} ${nf(R_OUT - 0.9)} 0 0 0 ${nf(DCX + R_OUT * .6)} ${nf(DCY + R_OUT * .74)}"
        fill="none" stroke="#000" stroke-width="1.5" opacity="${finishKey.includes('black') ? .32 : .05}" stroke-linecap="round"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(CAP + 0.45)}" fill="#000" opacity="${finishKey.includes('black') ? .4 : .09}"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(CAP)}" fill="url(#${p}-cap)" stroke="${F.capEdge}" stroke-width="0.15"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="${nf(CAP - 1.1)}" fill="none" stroke="${F.capEdge}" stroke-width="0.12" opacity=".5"/>
  <ellipse cx="${nf(DCX - 3.4)}" cy="${nf(DCY - 4.5)}" rx="3.6" ry="1.4" fill="#fff"
           opacity="${night ? .07 : (finishKey.includes('black') ? .05 : .45)}" transform="rotate(-28 ${nf(DCX - 3.4)} ${nf(DCY - 4.5)})"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="1.5" fill="none" stroke="${F.capEdge}" stroke-width="0.13" opacity=".6"/>
  <circle cx="${nf(DCX)}" cy="${nf(DCY)}" r="0.4" fill="${F.capEdge}" opacity=".8"/>`;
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
